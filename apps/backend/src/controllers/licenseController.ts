import { Request, Response } from 'express';
import { prisma } from '../db.js';
import { getScopedUserIds } from '../utils/userScope.js';

export const getLicenses = async (req: Request, res: Response) => {
  try {
    const scope = await getScopedUserIds(req);
    if (!scope.userId) {
      return res.status(401).json({ error: 'Unauthorized: Authentication required' });
    }

    // Super Admin & Admin see all licenses. Non-super admin sees only their own + sub-users' licenses.
    const whereClause = (scope.isSuperAdmin || scope.isAdmin)
      ? {}
      : {
          createdById: { in: scope.allowedUserIds },
        };

    const licenses = await prisma.license.findMany({
      where: whereClause,
      include: {
        createdBy: {
          select: { id: true, name: true, username: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
    res.json(licenses);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch licenses' });
  }
};

export const createLicense = async (req: Request, res: Response) => {
  try {
    const scope = await getScopedUserIds(req);
    if (!scope.userId) {
      return res.status(401).json({ error: 'Unauthorized: Authentication required' });
    }

    const { clientName, maxDevices, expiresAt, notes } = req.body;

    if (!clientName) {
      return res.status(400).json({ error: 'Client name is required' });
    }

    const randomHex = () => Math.random().toString(36).substring(2, 6).toUpperCase();
    const licenseKey = `STANDEE-${randomHex()}-${randomHex()}-${randomHex()}`;

    const license = await prisma.license.create({
      data: {
        licenseKey,
        clientName,
        maxDevices: Number(maxDevices) || 1,
        expiresAt: expiresAt ? new Date(expiresAt) : null,
        notes: notes || null,
        status: 'ACTIVE',
        createdById: scope.userId,
      },
      include: {
        createdBy: { select: { id: true, name: true, username: true } },
      },
    });

    res.status(201).json(license);
  } catch (error) {
    console.error('Create license error:', error);
    res.status(500).json({ error: 'Failed to create license' });
  }
};

export const validateLicense = async (req: Request, res: Response) => {
  try {
    const { licenseKey, hardwareId } = req.body;

    if (!licenseKey) {
      return res.status(400).json({ valid: false, message: 'License key required' });
    }

    const license = await prisma.license.findUnique({
      where: { licenseKey },
    });

    if (!license) {
      return res.status(404).json({ valid: false, message: 'License key not found' });
    }

    if (license.status !== 'ACTIVE') {
      return res.status(403).json({ valid: false, message: `License is ${license.status}` });
    }

    if (license.expiresAt && new Date(license.expiresAt) < new Date()) {
      await prisma.license.update({
        where: { id: license.id },
        data: { status: 'EXPIRED' },
      });
      return res.status(403).json({ valid: false, message: 'License has expired' });
    }

    if (hardwareId && !license.hardwareId) {
      await prisma.license.update({
        where: { id: license.id },
        data: { hardwareId },
      });
    }

    res.json({
      valid: true,
      license: {
        id: license.id,
        licenseKey: license.licenseKey,
        clientName: license.clientName,
        status: license.status,
        maxDevices: license.maxDevices,
        hardwareId: license.hardwareId || hardwareId,
        expiresAt: license.expiresAt,
      },
    });
  } catch (error) {
    res.status(500).json({ valid: false, message: 'License verification error' });
  }
};

export const updateLicense = async (req: Request, res: Response) => {
  try {
    const scope = await getScopedUserIds(req);
    if (!scope.userId) {
      return res.status(401).json({ error: 'Unauthorized: Authentication required' });
    }

    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const { clientName, maxDevices, status, expiresAt, notes } = req.body;

    const existing = await prisma.license.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ error: 'License not found' });
    }

    // Permission Check: Non-SuperAdmin can only manage licenses created within their scope
    if (!scope.isSuperAdmin && !scope.isAdmin) {
      if (!existing.createdById || !scope.allowedUserIds.includes(existing.createdById)) {
        return res.status(403).json({ error: 'Permission denied: You do not have permission to modify this license' });
      }
    }

    const updated = await prisma.license.update({
      where: { id },
      data: {
        ...(clientName && { clientName }),
        ...(maxDevices !== undefined && { maxDevices: Number(maxDevices) }),
        ...(status && { status }),
        ...(expiresAt !== undefined && { expiresAt: expiresAt ? new Date(expiresAt) : null }),
        ...(notes !== undefined && { notes }),
      },
      include: {
        createdBy: { select: { id: true, name: true, username: true } },
      },
    });

    res.json(updated);
  } catch (error) {
    res.status(500).json({ error: 'Failed to update license' });
  }
};

export const deleteLicense = async (req: Request, res: Response) => {
  try {
    const scope = await getScopedUserIds(req);
    if (!scope.userId) {
      return res.status(401).json({ error: 'Unauthorized: Authentication required' });
    }

    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;

    const existing = await prisma.license.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ error: 'License not found' });
    }

    // Permission Check: Non-SuperAdmin can only delete licenses created within their scope
    if (!scope.isSuperAdmin && !scope.isAdmin) {
      if (!existing.createdById || !scope.allowedUserIds.includes(existing.createdById)) {
        return res.status(403).json({ error: 'Permission denied: You do not have permission to delete this license' });
      }
    }

    await prisma.license.delete({ where: { id } });
    res.json({ success: true, id });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete license' });
  }
};
