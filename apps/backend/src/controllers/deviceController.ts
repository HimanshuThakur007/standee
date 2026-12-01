import { Request, Response } from 'express';
import { prisma } from '../db.js';
import { getScopedUserIds } from '../utils/userScope.js';
import { isUserAndAncestorsActive } from './userController.js';

// Helper function to check if a device's license is active & valid
export async function checkDeviceLicense(createdById: string | null): Promise<{ isValid: boolean; reason?: string }> {
  // 1. If device belongs to a user, check if user and all parent creators up the tree are active
  if (createdById) {
    const parentActive = await isUserAndAncestorsActive(createdById);
    if (!parentActive) {
      return { isValid: false, reason: 'User account or parent creator is deactivated.' };
    }
  }

  // 2. Check if a REVOKED license exists for this user/system
  let userScopeIds: string[] = [];
  if (createdById) {
    userScopeIds = [createdById];
    const userObj = await prisma.user.findUnique({ where: { id: createdById } });
    if (userObj && userObj.createdById) {
      userScopeIds.push(userObj.createdById);
    }
  }

  const revokedLicense = await prisma.license.findFirst({
    where: {
      status: 'REVOKED',
      ...(userScopeIds.length > 0
        ? { OR: [{ createdById: { in: userScopeIds } }, { createdById: null }] }
        : {}),
    },
  });

  if (revokedLicense) {
    return {
      isValid: false,
      reason: `License (${revokedLicense.licenseKey}) for "${revokedLicense.clientName}" has been REVOKED.`,
    };
  }

  return { isValid: true };
}

export const getDevices = async (req: Request, res: Response) => {
  try {
    const scope = await getScopedUserIds(req);
    if (!scope.userId) {
      return res.status(401).json({ error: 'Unauthorized: Authentication required' });
    }

    const whereClause = (scope.isSuperAdmin || scope.isAdmin)
      ? {}
      : {
          createdById: { in: scope.allowedUserIds },
        };

    const devices = await prisma.device.findMany({
      where: whereClause,
      include: {
        activePlaylist: true,
        createdBy: {
          select: { id: true, name: true, username: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    // Check license status for each device
    const devicesWithLicenseStatus = await Promise.all(
      devices.map(async (d) => {
        const licCheck = await checkDeviceLicense(d.createdById);
        return {
          ...d,
          isLicenseValid: licCheck.isValid,
          licenseReason: licCheck.reason || null,
        };
      })
    );

    res.json(devicesWithLicenseStatus);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch devices' });
  }
};

export const getDeviceById = async (req: Request, res: Response) => {
  try {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const device = await prisma.device.findUnique({
      where: { id },
      include: {
        createdBy: {
          select: { id: true, name: true, username: true },
        },
        activePlaylist: {
          include: {
            items: {
              include: { media: true },
              orderBy: { orderIndex: 'asc' },
            },
          },
        },
      },
    });

    if (!device) {
      return res.status(404).json({ error: 'Device not found' });
    }

    // Check if license is revoked
    const licCheck = await checkDeviceLicense(device.createdById);

    res.json({
      ...device,
      isLicenseValid: licCheck.isValid,
      licenseRevoked: !licCheck.isValid,
      licenseReason: licCheck.reason || null,
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch device' });
  }
};

export const registerDevice = async (req: Request, res: Response) => {
  try {
    const scope = await getScopedUserIds(req);
    if (!scope.userId) {
      return res.status(401).json({ error: 'Unauthorized: Authentication required' });
    }

    // License Device Limit Enforcement
    const licenseWhereClause = (scope.isSuperAdmin || scope.isAdmin)
      ? { status: 'ACTIVE' }
      : {
          status: 'ACTIVE',
          createdById: { in: scope.allowedUserIds },
        };

    const activeLicenses = await prisma.license.findMany({
      where: licenseWhereClause,
    });

    const maxAllowedDevices = activeLicenses.reduce((sum, l) => sum + (l.maxDevices || 1), 0);

    const currentDeviceWhere = (scope.isSuperAdmin || scope.isAdmin)
      ? {}
      : {
          createdById: { in: scope.allowedUserIds },
        };

    const currentDeviceCount = await prisma.device.count({
      where: currentDeviceWhere,
    });

    if (activeLicenses.length > 0 && currentDeviceCount >= maxAllowedDevices) {
      return res.status(403).json({
        error: `License Limit Reached! Active licenses allow a maximum of ${maxAllowedDevices} device(s). You currently have ${currentDeviceCount} registered device(s). Please upgrade your license to add more Standee displays.`,
      });
    }

    const { name, location, orientation, resolution, platform, appVersion } = req.body;

    const randomChars = () => Math.random().toString(36).substring(2, 6).toUpperCase();
    const pairingCode = `${randomChars()}-${randomChars()}`;

    const device = await prisma.device.create({
      data: {
        name: name || 'New Standee Display',
        location: location || 'General Area',
        orientation: orientation || 'PORTRAIT',
        resolution: resolution || '1080x1920',
        platform: platform || 'ANDROID',
        appVersion: appVersion || '2.6.0',
        pairingCode,
        isPaired: false,
        status: 'OFFLINE',
        createdById: scope.userId,
      },
      include: {
        createdBy: {
          select: { id: true, name: true, username: true },
        },
      },
    });

    res.status(201).json(device);
  } catch (error) {
    console.error('Device registration error:', error);
    res.status(500).json({ error: 'Failed to register device' });
  }
};

export const deleteDevice = async (req: Request, res: Response) => {
  try {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const scope = await getScopedUserIds(req);
    if (!scope.userId) {
      return res.status(401).json({ error: 'Unauthorized: Authentication required' });
    }

    const device = await prisma.device.findUnique({ where: { id } });
    if (!device) {
      return res.status(404).json({ error: 'Device not found' });
    }

    if (!scope.isSuperAdmin && !scope.isAdmin) {
      if (!device.createdById || !scope.allowedUserIds.includes(device.createdById)) {
        return res.status(403).json({ error: 'Permission denied: You cannot delete this device' });
      }
    }

    await prisma.device.delete({ where: { id } });
    res.json({ success: true, id });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete device' });
  }
};

export const pairDevice = async (req: Request, res: Response) => {
  try {
    const { pairingCode } = req.body;
    const device = await prisma.device.findUnique({
      where: { pairingCode },
    });

    if (!device) {
      return res.status(404).json({ error: 'Invalid pairing code' });
    }

    const licCheck = await checkDeviceLicense(device.createdById);
    if (!licCheck.isValid) {
      return res.status(403).json({
        error: `Cannot pair Standee display: ${licCheck.reason}`,
      });
    }

    const updated = await prisma.device.update({
      where: { id: device.id },
      data: {
        isPaired: true,
        status: 'ONLINE',
        lastSeenAt: new Date(),
      },
    });

    res.json({ success: true, device: updated });
  } catch (error) {
    res.status(500).json({ error: 'Pairing failed' });
  }
};

export const handleHeartbeat = async (req: Request, res: Response) => {
  try {
    const { deviceId, storageUsedMb, storageTotalMb, appVersion, ipAddress } = req.body;

    if (!deviceId) {
      return res.status(400).json({ error: 'Missing deviceId' });
    }

    const device = await prisma.device.findUnique({
      where: { id: deviceId },
      include: { activePlaylist: true },
    });

    if (!device) {
      return res.status(404).json({ error: 'Device not found' });
    }

    const licCheck = await checkDeviceLicense(device.createdById);
    let command = device.remoteCommand || 'NONE';

    if (!licCheck.isValid) {
      command = 'LICENSE_REVOKED';
    }

    if (command !== 'NONE' && command !== 'LICENSE_REVOKED') {
      await prisma.device.update({
        where: { id: deviceId },
        data: { remoteCommand: 'NONE' },
      });
    }

    await prisma.device.update({
      where: { id: deviceId },
      data: {
        status: licCheck.isValid ? 'ONLINE' : 'OFFLINE',
        lastSeenAt: new Date(),
        storageUsedMb: storageUsedMb || device.storageUsedMb,
        storageTotalMb: storageTotalMb || device.storageTotalMb,
        appVersion: appVersion || device.appVersion,
        ipAddress: ipAddress || device.ipAddress,
      },
    });

    res.json({
      success: licCheck.isValid,
      isLicenseValid: licCheck.isValid,
      licenseRevoked: !licCheck.isValid,
      licenseReason: licCheck.reason || null,
      serverTime: new Date().toISOString(),
      command,
      emergencyMessage: device.emergencyMessage || null,
      playlistUpdated: false,
      activePlaylistId: device.activePlaylistId,
    });
  } catch (error) {
    res.status(500).json({ error: 'Heartbeat processing failed' });
  }
};

export const sendRemoteCommand = async (req: Request, res: Response) => {
  try {
    const scope = await getScopedUserIds(req);
    if (!scope.userId) {
      return res.status(401).json({ error: 'Unauthorized: Authentication required' });
    }

    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const { command } = req.body;

    const device = await prisma.device.findUnique({ where: { id } });
    if (!device) {
      return res.status(404).json({ error: 'Device not found' });
    }

    if (!scope.isSuperAdmin && !scope.isAdmin) {
      if (!device.createdById || !scope.allowedUserIds.includes(device.createdById)) {
        return res.status(403).json({ error: 'Permission denied: You cannot control this device' });
      }
    }

    const updated = await prisma.device.update({
      where: { id },
      data: { remoteCommand: command },
    });

    res.json({ success: true, deviceId: id, command: updated.remoteCommand });
  } catch (error) {
    res.status(500).json({ error: 'Failed to send remote command' });
  }
};

export const triggerEmergencyAlert = async (req: Request, res: Response) => {
  try {
    const scope = await getScopedUserIds(req);
    if (!scope.userId) {
      return res.status(401).json({ error: 'Unauthorized: Authentication required' });
    }

    const { message } = req.body;

    const whereClause = (scope.isSuperAdmin || scope.isAdmin)
      ? {}
      : {
          createdById: { in: scope.allowedUserIds },
        };

    await prisma.device.updateMany({
      where: whereClause,
      data: { emergencyMessage: message || null },
    });

    res.json({ success: true, emergencyMessage: message || null });
  } catch (error) {
    res.status(500).json({ error: 'Failed to trigger emergency alert' });
  }
};

export const updateDevicePlaylist = async (req: Request, res: Response) => {
  try {
    const scope = await getScopedUserIds(req);
    if (!scope.userId) {
      return res.status(401).json({ error: 'Unauthorized: Authentication required' });
    }

    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const { playlistId } = req.body;

    const device = await prisma.device.findUnique({ where: { id } });
    if (!device) {
      return res.status(404).json({ error: 'Device not found' });
    }

    if (!scope.isSuperAdmin && !scope.isAdmin) {
      if (!device.createdById || !scope.allowedUserIds.includes(device.createdById)) {
        return res.status(403).json({ error: 'Permission denied: You cannot assign playlists to this device' });
      }
    }

    const updated = await prisma.device.update({
      where: { id },
      data: { activePlaylistId: playlistId },
      include: { activePlaylist: true },
    });

    res.json(updated);
  } catch (error) {
    res.status(500).json({ error: 'Failed to assign playlist to device' });
  }
};
