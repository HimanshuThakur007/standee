import { Request, Response } from 'express';
import { prisma } from '../db.js';
import { getScopedUserIds } from '../utils/userScope.js';

export const getPlaylists = async (req: Request, res: Response) => {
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

    const playlists = await prisma.playlist.findMany({
      where: whereClause,
      include: {
        items: {
          include: { media: true },
          orderBy: { orderIndex: 'asc' },
        },
        devices: true,
        createdBy: {
          select: { id: true, name: true, username: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
    res.json(playlists);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch playlists' });
  }
};

export const getPlaylistById = async (req: Request, res: Response) => {
  try {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const scope = await getScopedUserIds(req);

    const playlist = await prisma.playlist.findUnique({
      where: { id },
      include: {
        items: {
          include: { media: true },
          orderBy: { orderIndex: 'asc' },
        },
        createdBy: {
          select: { id: true, name: true, username: true },
        },
      },
    });

    if (!playlist) {
      return res.status(404).json({ error: 'Playlist not found' });
    }

    if (scope.userId && !scope.isSuperAdmin && !scope.isAdmin) {
      if (!playlist.createdById || !scope.allowedUserIds.includes(playlist.createdById)) {
        return res.status(403).json({ error: 'Permission denied: Cannot access this playlist' });
      }
    }

    res.json(playlist);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch playlist' });
  }
};

export const createPlaylist = async (req: Request, res: Response) => {
  try {
    const scope = await getScopedUserIds(req);
    if (!scope.userId) {
      return res.status(401).json({ error: 'Unauthorized: Authentication required' });
    }

    const { name, description, layout, tickerText, items } = req.body;

    const playlist = await prisma.playlist.create({
      data: {
        name,
        description,
        layout: layout || 'FULLSCREEN',
        tickerText,
        createdById: scope.userId,
        items: {
          create: (items || []).map((item: any, idx: number) => ({
            mediaId: item.mediaId,
            orderIndex: idx,
            durationSeconds: Number(item.durationSeconds) || 10,
            transition: item.transition || 'FADE',
          })),
        },
      },
      include: {
        items: { include: { media: true } },
        createdBy: { select: { id: true, name: true, username: true } },
      },
    });

    res.status(201).json(playlist);
  } catch (error) {
    console.error('Create playlist error:', error);
    res.status(500).json({ error: 'Failed to create playlist' });
  }
};

export const updatePlaylist = async (req: Request, res: Response) => {
  try {
    const scope = await getScopedUserIds(req);
    if (!scope.userId) {
      return res.status(401).json({ error: 'Unauthorized: Authentication required' });
    }

    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const { name, description, layout, tickerText, items } = req.body;

    const existing = await prisma.playlist.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ error: 'Playlist not found' });
    }

    if (!scope.isSuperAdmin && !scope.isAdmin) {
      if (!existing.createdById || !scope.allowedUserIds.includes(existing.createdById)) {
        return res.status(403).json({ error: 'Permission denied: You cannot modify this playlist' });
      }
    }

    if (items && Array.isArray(items)) {
      await prisma.playlistItem.deleteMany({
        where: { playlistId: id },
      });
    }

    const playlist = await prisma.playlist.update({
      where: { id },
      data: {
        ...(name !== undefined && { name }),
        ...(description !== undefined && { description }),
        ...(layout !== undefined && { layout }),
        ...(tickerText !== undefined && { tickerText }),
        ...(items && Array.isArray(items) && {
          items: {
            create: items.map((item: any, idx: number) => ({
              mediaId: item.mediaId,
              orderIndex: idx,
              durationSeconds: Number(item.durationSeconds) || 10,
              transition: item.transition || 'FADE',
            })),
          },
        }),
      },
      include: {
        items: {
          include: { media: true },
          orderBy: { orderIndex: 'asc' },
        },
        devices: true,
        createdBy: { select: { id: true, name: true, username: true } },
      },
    });

    res.json(playlist);
  } catch (error) {
    console.error('Update playlist error:', error);
    res.status(500).json({ error: 'Failed to update playlist' });
  }
};

export const deletePlaylist = async (req: Request, res: Response) => {
  try {
    const scope = await getScopedUserIds(req);
    if (!scope.userId) {
      return res.status(401).json({ error: 'Unauthorized: Authentication required' });
    }

    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;

    const existing = await prisma.playlist.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ error: 'Playlist not found' });
    }

    if (!scope.isSuperAdmin && !scope.isAdmin) {
      if (!existing.createdById || !scope.allowedUserIds.includes(existing.createdById)) {
        return res.status(403).json({ error: 'Permission denied: You cannot delete this playlist' });
      }
    }

    // Clean up items first before deleting playlist
    await prisma.playlistItem.deleteMany({ where: { playlistId: id } });
    await prisma.playlist.delete({ where: { id } });
    res.json({ success: true, id });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete playlist' });
  }
};
