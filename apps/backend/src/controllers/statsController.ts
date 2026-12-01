import { Request, Response } from 'express';
import { prisma } from '../db.js';
import { getScopedUserIds } from '../utils/userScope.js';

export const getSystemStats = async (req: Request, res: Response) => {
  try {
    const scope = await getScopedUserIds(req);
    if (!scope.userId) {
      return res.status(401).json({ error: 'Unauthorized: Authentication required' });
    }

    const whereClause = scope.isSuperAdmin
      ? {}
      : {
          createdById: { in: scope.allowedUserIds },
        };

    const totalDevices = await prisma.device.count({ where: whereClause });
    const onlineDevices = await prisma.device.count({ where: { ...whereClause, status: 'ONLINE' } });
    const offlineDevices = await prisma.device.count({ where: { ...whereClause, status: 'OFFLINE' } });
    const syncingDevices = await prisma.device.count({ where: { ...whereClause, status: 'SYNCING' } });
    
    const totalMedia = await prisma.mediaItem.count({ where: whereClause });
    const totalPlaylists = await prisma.playlist.count({ where: whereClause });
    const totalSchedules = await prisma.schedule.count({ where: whereClause });

    const devices = await prisma.device.findMany({ where: whereClause });
    const totalStorageMb = devices.reduce((sum, d) => sum + d.storageTotalMb, 0);
    const usedStorageMb = devices.reduce((sum, d) => sum + d.storageUsedMb, 0);

    res.json({
      devices: {
        total: totalDevices,
        online: onlineDevices,
        offline: offlineDevices,
        syncing: syncingDevices,
      },
      media: {
        total: totalMedia,
      },
      playlists: {
        total: totalPlaylists,
      },
      schedules: {
        total: totalSchedules,
      },
      storage: {
        totalMb: totalStorageMb,
        usedMb: usedStorageMb,
        freeMb: Math.max(0, totalStorageMb - usedStorageMb),
      },
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch system stats' });
  }
};
