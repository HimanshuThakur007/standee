import { Request, Response } from 'express';
import { prisma } from '../db.js';
import { getScopedUserIds } from '../utils/userScope.js';

export const logPlayback = async (req: Request, res: Response) => {
  try {
    const { deviceId, mediaId, duration } = req.body;

    if (!deviceId || !mediaId) {
      return res.status(400).json({ error: 'Missing deviceId or mediaId' });
    }

    const log = await prisma.playLog.create({
      data: {
        deviceId,
        mediaId,
        duration: Number(duration) || 10,
      },
    });

    res.status(201).json({ success: true, log });
  } catch (error) {
    res.status(500).json({ error: 'Failed to record play log' });
  }
};

export const getAnalyticsStats = async (req: Request, res: Response) => {
  try {
    const scope = await getScopedUserIds(req);
    if (!scope.userId) {
      return res.status(401).json({ error: 'Unauthorized: Authentication required' });
    }

    const whereClause = scope.isSuperAdmin
      ? {}
      : {
          device: {
            createdById: { in: scope.allowedUserIds },
          },
        };

    const totalLogs = await prisma.playLog.count({ where: whereClause });
    const recentLogs = await prisma.playLog.findMany({
      where: whereClause,
      take: 10,
      orderBy: { playedAt: 'desc' },
      include: {
        device: true,
        media: true,
      },
    });

    res.json({
      totalLogs,
      recentLogs,
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch analytics' });
  }
};
