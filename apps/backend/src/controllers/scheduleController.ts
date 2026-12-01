import { Request, Response } from 'express';
import { prisma } from '../db.js';
import { getScopedUserIds } from '../utils/userScope.js';

export const getSchedules = async (req: Request, res: Response) => {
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

    const schedules = await prisma.schedule.findMany({
      where: whereClause,
      include: {
        playlist: true,
        device: true,
        createdBy: {
          select: { id: true, name: true, username: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
    res.json(schedules);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch schedules' });
  }
};

export const createSchedule = async (req: Request, res: Response) => {
  try {
    const scope = await getScopedUserIds(req);
    if (!scope.userId) {
      return res.status(401).json({ error: 'Unauthorized: Authentication required' });
    }

    const { name, playlistId, deviceId, startTime, endTime, daysOfWeek, isActive } = req.body;

    const schedule = await prisma.schedule.create({
      data: {
        name,
        playlistId,
        deviceId: deviceId || null,
        startTime: startTime || '08:00',
        endTime: endTime || '18:00',
        daysOfWeek: Array.isArray(daysOfWeek) ? JSON.stringify(daysOfWeek) : JSON.stringify([0, 1, 2, 3, 4, 5, 6]),
        isActive: isActive !== undefined ? Boolean(isActive) : true,
        createdById: scope.userId,
      },
      include: {
        playlist: true,
        device: true,
        createdBy: { select: { id: true, name: true, username: true } },
      },
    });

    res.status(201).json(schedule);
  } catch (error) {
    res.status(500).json({ error: 'Failed to create schedule' });
  }
};

export const deleteSchedule = async (req: Request, res: Response) => {
  try {
    const scope = await getScopedUserIds(req);
    if (!scope.userId) {
      return res.status(401).json({ error: 'Unauthorized: Authentication required' });
    }

    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;

    const existing = await prisma.schedule.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ error: 'Schedule not found' });
    }

    if (!scope.isSuperAdmin && !scope.isAdmin) {
      if (!existing.createdById || !scope.allowedUserIds.includes(existing.createdById)) {
        return res.status(403).json({ error: 'Permission denied: You cannot delete this schedule' });
      }
    }

    await prisma.schedule.delete({ where: { id } });
    res.json({ success: true, id });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete schedule' });
  }
};
