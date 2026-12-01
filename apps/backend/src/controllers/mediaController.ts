import fs from 'node:fs';
import path from 'node:path';
import multer from 'multer';
import { Request, Response } from 'express';
import { prisma } from '../db.js';
import { getScopedUserIds } from '../utils/userScope.js';

const uploadDir = path.resolve(__dirname, '../../uploads');

export const getUploadDir = (): string => {
  if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
  }
  return uploadDir;
};

/**
 * Resolves the 4-level directory structure for uploads based on the logged-in user:
 * Level 1: Platform / SuperAdmin -> platform/<username>
 * Level 2: Dealer               -> dealers/<dealer_username_or_code>
 * Level 3: Customer             -> dealers/<dealer>/customers/<customer>
 * Level 4: Store / Staff / User -> dealers/<dealer>/customers/<customer>/stores/<store_or_user>
 */
export async function getUserUploadSubdir(userId: string): Promise<string> {
  const sanitize = (s: string) => s.replace(/[^a-zA-Z0-9_-]/g, '_');

  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: { role: true },
  });

  if (!user) {
    return 'general';
  }

  // Level 1: Platform Owner / Super Admin
  if (user.username === 'superadmin' || user.isSuperAdmin || user.role?.code === 'SUPER_ADMIN') {
    return path.join('platform', sanitize(user.username));
  }

  // Level 1: Root Platform Admin (username 'admin' with PLT-001 and no parent)
  if (user.username === 'admin' && !user.createdById) {
    return path.join('platform', 'admin');
  }

  // Build the complete ancestry chain from root to this user:
  const chain: any[] = [user];
  let current = user;
  const visited = new Set<string>([user.id]);

  while (current.createdById && !visited.has(current.createdById)) {
    visited.add(current.createdById);
    const parent = await prisma.user.findUnique({
      where: { id: current.createdById },
      include: { role: true },
    });
    if (!parent) break;
    chain.push(parent);
    current = parent;
  }

  // Reverse so chain goes: [root, ..., dealer, customer, store/user]
  const hierarchy = chain.reverse();

  // If root of chain is superadmin, remove superadmin so tenantChain starts at Dealer level
  const tenantChain = hierarchy.filter(
    (u) => u.username !== 'superadmin' && u.role?.code !== 'SUPER_ADMIN'
  );

  if (tenantChain.length === 0) {
    return path.join('platform', sanitize(user.username));
  }

  // Level 2: Dealer
  const dealerUser = tenantChain[0];
  const dealerFolder = sanitize(dealerUser.username || dealerUser.companyCode || 'dealer');

  if (tenantChain.length === 1) {
    // Current user IS the Dealer
    return path.join('dealers', dealerFolder);
  }

  // Level 3: Customer
  const customerUser = tenantChain[1];
  const customerFolder = sanitize(customerUser.username || customerUser.companyCode || 'customer');

  if (tenantChain.length === 2) {
    // Current user IS the Customer
    return path.join('dealers', dealerFolder, 'customers', customerFolder);
  }

  // Level 4: Store / Branch / User
  const storeUser = tenantChain[2];
  const storeFolder = sanitize(storeUser.username || storeUser.companyCode || 'store');

  if (tenantChain.length === 3) {
    // Current user IS the Store
    return path.join('dealers', dealerFolder, 'customers', customerFolder, 'stores', storeFolder);
  }

  // Any further sub-users under Store
  const endUser = tenantChain[tenantChain.length - 1];
  return path.join(
    'dealers',
    dealerFolder,
    'customers',
    customerFolder,
    'stores',
    storeFolder,
    'users',
    sanitize(endUser.username)
  );
}

const getJsonStorePath = (): string => path.join(getUploadDir(), 'media_store.json');

const loadJsonStore = (): any[] => {
  try {
    const storePath = getJsonStorePath();
    if (fs.existsSync(storePath)) {
      return JSON.parse(fs.readFileSync(storePath, 'utf8'));
    }
  } catch (err) {
    console.error('Failed to read JSON media store:', err);
  }
  return [];
};

const saveJsonStore = (items: any[]): void => {
  try {
    fs.writeFileSync(getJsonStorePath(), JSON.stringify(items, null, 2), 'utf8');
  } catch (err) {
    console.error('Failed to write JSON media store:', err);
  }
};

const storage = multer.diskStorage({
  destination: async (req, _file, cb) => {
    try {
      const scope = await getScopedUserIds(req);
      const subDir = scope.userId ? await getUserUploadSubdir(scope.userId) : 'general';
      const targetDir = path.join(getUploadDir(), subDir);
      if (!fs.existsSync(targetDir)) {
        fs.mkdirSync(targetDir, { recursive: true });
      }
      (req as any).uploadSubDir = subDir;
      cb(null, targetDir);
    } catch (err) {
      cb(err as any, getUploadDir());
    }
  },
  filename: (_req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    const ext = path.extname(file.originalname);
    cb(null, `media-${uniqueSuffix}${ext}`);
  },
});

export const uploadSingleMedia = multer({
  storage,
  limits: { fileSize: 200 * 1024 * 1024 },
}).single('file');

export const getMediaItems = async (req: Request, res: Response) => {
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

    const items = await prisma.mediaItem.findMany({
      where: whereClause,
      include: {
        createdBy: {
          select: {
            id: true,
            name: true,
            username: true,
            companyCode: true,
            roleName: true,
            role: { select: { id: true, name: true, code: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    const enriched = items.map((item) => {
      let folderPath = '';
      if (item.url) {
        const cleaned = item.url.split('?')[0].replace(/^\/uploads\//, '');
        const dirname = path.dirname(cleaned);
        folderPath = dirname === '.' ? 'uploads/' : `uploads/${dirname}/`;
      }

      const roleCodeUpper = (item.createdBy?.role?.code || item.createdBy?.roleName || '').toUpperCase();
      let levelLabel = 'Store / User';
      if (item.createdBy?.username === 'superadmin' || item.createdBy?.role?.code === 'SUPER_ADMIN') {
        levelLabel = 'Platform Owner';
      } else if (item.createdBy?.username === 'admin') {
        levelLabel = 'Platform Admin';
      } else if (roleCodeUpper.includes('DEALER')) {
        levelLabel = 'Dealer';
      } else if (roleCodeUpper.includes('CUSTOMER')) {
        levelLabel = 'Customer';
      }

      return {
        ...item,
        folderPath,
        uploader: {
          id: item.createdBy?.id || item.createdById || 'system',
          name: item.createdBy?.name || 'Main System Admin',
          username: item.createdBy?.username || 'admin',
          roleName: item.createdBy?.role?.name || item.createdBy?.roleName || 'Operator',
          roleCode: item.createdBy?.role?.code || 'OPERATOR',
          companyCode: item.createdBy?.companyCode || null,
          levelLabel,
        },
      };
    });

    return res.json(enriched);
  } catch (error) {
    console.warn('⚠️ Database unavailable, serving media from local JSON file store fallback');
    const fallbackItems = loadJsonStore();
    return res.json(fallbackItems);
  }
};

export const uploadMediaFile = async (req: Request, res: Response) => {
  try {
    const scope = await getScopedUserIds(req);
    if (!scope.userId) {
      return res.status(401).json({ error: 'Unauthorized: Authentication required' });
    }

    if (!req.file) {
      return res.status(400).json({ error: 'No file was uploaded' });
    }

    const file = req.file;
    const { name, durationSeconds, tags } = req.body;

    const subDir = ((req as any).uploadSubDir || '').replace(/\\/g, '/');
    const relativeUrlPath = subDir ? path.posix.join(subDir, file.filename) : file.filename;
    const fileUrl = `/uploads/${relativeUrlPath}`;

    const isVideo = file.mimetype.startsWith('video/');
    const mediaType = isVideo ? 'VIDEO' : 'IMAGE';

    let parsedTags = ['uploaded', mediaType.toLowerCase()];
    if (tags) {
      try {
        parsedTags = typeof tags === 'string' ? JSON.parse(tags) : tags;
      } catch {
        parsedTags = [tags];
      }
    }

    const mediaData = {
      id: 'media-' + Date.now() + '-' + Math.random().toString(36).substring(2, 7),
      name: name || file.originalname,
      type: mediaType,
      url: fileUrl,
      thumbnailUrl: fileUrl,
      sizeBytes: file.size,
      durationSeconds: Number(durationSeconds) || (isVideo ? 15 : 10),
      tags: JSON.stringify(parsedTags),
      createdById: scope.userId,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    try {
      const item = await prisma.mediaItem.create({
        data: {
          name: mediaData.name,
          type: mediaType as any,
          url: mediaData.url,
          thumbnailUrl: mediaData.thumbnailUrl,
          sizeBytes: mediaData.sizeBytes,
          durationSeconds: mediaData.durationSeconds,
          tags: mediaData.tags,
          createdById: scope.userId,
        },
        include: {
          createdBy: {
            select: {
              id: true,
              name: true,
              username: true,
              companyCode: true,
              roleName: true,
              role: { select: { id: true, name: true, code: true } },
            },
          },
        },
      });

      const folderPath = subDir ? `uploads/${subDir}/` : 'uploads/';
      const roleCodeUpper = (item.createdBy?.role?.code || item.createdBy?.roleName || '').toUpperCase();
      let levelLabel = 'Store / User';
      if (item.createdBy?.username === 'superadmin' || item.createdBy?.role?.code === 'SUPER_ADMIN') {
        levelLabel = 'Platform Owner';
      } else if (item.createdBy?.username === 'admin') {
        levelLabel = 'Platform Admin';
      } else if (roleCodeUpper.includes('DEALER')) {
        levelLabel = 'Dealer';
      } else if (roleCodeUpper.includes('CUSTOMER')) {
        levelLabel = 'Customer';
      }

      return res.status(201).json({
        ...item,
        folderPath,
        uploader: {
          id: item.createdBy?.id || item.createdById || 'system',
          name: item.createdBy?.name || 'Main System Admin',
          username: item.createdBy?.username || 'admin',
          roleName: item.createdBy?.role?.name || item.createdBy?.roleName || 'Operator',
          roleCode: item.createdBy?.role?.code || 'OPERATOR',
          companyCode: item.createdBy?.companyCode || null,
          levelLabel,
        },
      });
    } catch (dbErr) {
      console.warn('⚠️ Database insert failed, writing upload to local JSON store fallback...');
      const items = loadJsonStore();
      items.unshift(mediaData);
      saveJsonStore(items);
      return res.status(201).json(mediaData);
    }
  } catch (error) {
    console.error('Failed to upload media file:', error);
    return res.status(500).json({ error: 'Failed to upload media file' });
  }
};

export const createMediaItem = async (req: Request, res: Response) => {
  try {
    const scope = await getScopedUserIds(req);
    if (!scope.userId) {
      return res.status(401).json({ error: 'Unauthorized: Authentication required' });
    }

    const { name, type, url, sizeBytes, durationSeconds, tags } = req.body;

    if (!name || !url) {
      return res.status(400).json({ error: 'Media name and URL are required' });
    }

    const mediaData = {
      id: 'media-' + Date.now() + '-' + Math.random().toString(36).substring(2, 7),
      name,
      type: type || 'IMAGE',
      url,
      thumbnailUrl: url,
      sizeBytes: sizeBytes || 1024 * 1024,
      durationSeconds: durationSeconds || 10,
      tags: JSON.stringify(tags || []),
      createdById: scope.userId,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    try {
      const item = await prisma.mediaItem.create({
        data: {
          name: mediaData.name,
          type: mediaData.type as any,
          url: mediaData.url,
          thumbnailUrl: mediaData.thumbnailUrl,
          sizeBytes: mediaData.sizeBytes,
          durationSeconds: mediaData.durationSeconds,
          tags: mediaData.tags,
          createdById: scope.userId,
        },
        include: {
          createdBy: { select: { id: true, name: true, username: true } },
        },
      });
      return res.status(201).json(item);
    } catch (dbErr) {
      console.warn('⚠️ Database unavailable, saving to local JSON file store fallback');
      const items = loadJsonStore();
      items.unshift(mediaData);
      saveJsonStore(items);
      return res.status(201).json(mediaData);
    }
  } catch (error) {
    return res.status(500).json({ error: 'Failed to create media item' });
  }
};

export const deleteMediaItem = async (req: Request, res: Response) => {
  try {
    const scope = await getScopedUserIds(req);
    if (!scope.userId) {
      return res.status(401).json({ error: 'Unauthorized: Authentication required' });
    }

    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;

    // Helper to safely locate and delete physical file from backend uploads directory
    const deletePhysicalFile = (rawUrl?: string | null) => {
      if (!rawUrl) return;
      try {
        let relativePath = '';
        if (rawUrl.startsWith('http://') || rawUrl.startsWith('https://')) {
          const parsedUrl = new URL(rawUrl);
          relativePath = parsedUrl.pathname.replace(/^\/uploads\//, '');
        } else {
          relativePath = rawUrl.split('?')[0].replace(/^\/uploads\//, '');
        }

        if (relativePath && relativePath !== 'uploads') {
          const normalizedPath = path.normalize(relativePath);
          if (!normalizedPath.startsWith('..')) {
            const filePath = path.join(getUploadDir(), normalizedPath);
            if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
              fs.unlinkSync(filePath);
              console.log(`🗑️ Deleted physical file from uploads: ${filePath}`);
            }
          }
        }
      } catch (err) {
        console.error('Failed to remove physical file:', err);
      }
    };

    // Check Database record first
    const dbItem = await prisma.mediaItem.findUnique({ where: { id } });
    if (dbItem) {
      if (!scope.isSuperAdmin && !scope.isAdmin) {
        if (!dbItem.createdById || !scope.allowedUserIds.includes(dbItem.createdById)) {
          return res.status(403).json({ error: 'Permission denied: You cannot delete this media asset' });
        }
      }

      deletePhysicalFile(dbItem.url);
      deletePhysicalFile(dbItem.thumbnailUrl);

      // Delete dependent playlist items and analytics logs first to satisfy MSSQL foreign key rules
      await prisma.playlistItem.deleteMany({ where: { mediaId: id } });
      await prisma.playLog.deleteMany({ where: { mediaId: id } });

      await prisma.mediaItem.delete({ where: { id } });
    }

    // Also remove from fallback store if present
    const jsonItems = loadJsonStore();
    const jsonItem = jsonItems.find((m) => m.id === id);
    if (jsonItem) {
      if (!scope.isSuperAdmin && !scope.isAdmin && dbItem === null) {
        if (!jsonItem.createdById || !scope.allowedUserIds.includes(jsonItem.createdById)) {
          return res.status(403).json({ error: 'Permission denied: You cannot delete this media asset' });
        }
      }
      deletePhysicalFile(jsonItem.url);
      deletePhysicalFile(jsonItem.thumbnailUrl);
      const filtered = jsonItems.filter((m) => m.id !== id);
      saveJsonStore(filtered);
    }

    return res.json({ success: true, id });
  } catch (error) {
    console.error('Failed to delete media item:', error);
    return res.status(500).json({ error: 'Failed to delete media item' });
  }
};
