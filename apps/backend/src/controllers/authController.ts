import { Request, Response } from 'express';
import { prisma } from '../db.js';
import { isUserAndAncestorsActive } from './userController.js';
import { verifyPassword, hashPassword, signJwt } from '../utils/auth.js';
import { getScopedUserIds } from '../utils/userScope.js';

export function determineUserLevelAndScope(user: any) {
  const isPlatformOwner = user.username === 'superadmin' || Boolean(user.isSuperAdmin) || user.role?.code === 'SUPER_ADMIN';
  if (isPlatformOwner) {
    return {
      level: 1,
      levelName: 'Platform Owner',
      roleCode: 'SUPER_ADMIN',
      badgeColor: 'purple',
      description: 'Global master control across all dealers, customers, licences & settings',
    };
  }

  const isPlatformAdmin = user.username === 'admin' && user.companyCode === 'PLT-001' && !user.createdById;
  if (isPlatformAdmin) {
    return {
      level: 1,
      levelName: 'Platform Administrator',
      roleCode: 'ADMIN',
      badgeColor: 'blue',
      description: 'System Administrator with operational management across displays & licences',
    };
  }

  const roleCodeUpper = (user.role?.code || user.roleName || '').toUpperCase();

  if (roleCodeUpper.includes('DEALER')) {
    return {
      level: 2,
      levelName: 'Dealer Admin',
      roleCode: user.role?.code || 'DEALER_ADMIN',
      badgeColor: 'blue',
      description: 'Manage own customers and assign licences within limits',
    };
  }

  if (roleCodeUpper.includes('CUSTOMER')) {
    return {
      level: 3,
      levelName: 'Customer Company Admin',
      roleCode: user.role?.code || 'CUSTOMER_ADMIN',
      badgeColor: 'emerald',
      description: 'Manage branches, store screens, and local store operators',
    };
  }

  return {
    level: 4,
    levelName: user.name?.toLowerCase().includes('store') || roleCodeUpper.includes('STORE')
      ? 'Store Administrator'
      : user.isAdmin
      ? 'Branch Administrator'
      : 'Store Staff / Operator',
    roleCode: user.role?.code || user.roleName || 'OPERATOR',
    badgeColor: 'amber',
    description: 'Screen monitoring, playlist assignment & daily store operations',
  };
}

export const login = async (req: Request, res: Response) => {
  try {
    const rawUsername = req.body.username;
    const password = req.body.password;
    const companyCode = typeof req.body.companyCode === 'string' ? req.body.companyCode.trim() : '';

    if (!rawUsername || !password || typeof rawUsername !== 'string' || typeof password !== 'string') {
      return res.status(400).json({ error: 'Username/email and password are required' });
    }

    const username = rawUsername.trim();

    // Step 1: User Login & Credential Verification
    const user = await prisma.user.findUnique({
      where: { username },
      include: { role: true },
    });

    if (!user || !verifyPassword(password, user.password)) {
      return res.status(401).json({ error: 'Invalid username/email or password' });
    }

    // Optional Company/Dealer Code Verification
    if (companyCode && user.companyCode) {
      if (user.companyCode.toLowerCase() !== companyCode.toLowerCase()) {
        return res.status(401).json({ error: 'Company / Dealer code does not match this account' });
      }
    }

    // If stored password in DB was encrypted, save it normally as plain text
    if (user.password.startsWith('scrypt:')) {
      try {
        await prisma.user.update({
          where: { id: user.id },
          data: { password },
        });
      } catch (err) {
        console.warn('Failed to save normal password in DB:', err);
      }
    }

    // Step 2: Backend Verification — Account Status (ACTIVE, INACTIVE, LOCKED)
    if (!user.isActive) {
      return res.status(403).json({ error: 'Account is INACTIVE / LOCKED. Contact Platform Owner.' });
    }

    // Check if parent creator in hierarchy is deactivated
    const isAncestryActive = await isUserAndAncestorsActive(user.id);
    if (!isAncestryActive) {
      return res.status(403).json({
        error: 'Account access is SUSPENDED because parent organization account is deactivated. Contact Administrator.',
      });
    }

    // Step 2: Backend Verification — Check Licence Status & Expiry (ACTIVE, SUSPENDED, EXPIRED, REVOKED)
    const isSuperAdmin = user.username === 'superadmin' && Boolean(user.isSuperAdmin);
    const isRootPlatformAdmin = user.username === 'admin' && user.companyCode === 'PLT-001' && !user.createdById;
    const isAdmin = Boolean(user.isAdmin) || isRootPlatformAdmin;
    let licenseStatus = 'ACTIVE';

    if (!isSuperAdmin) {
      const license = await prisma.license.findFirst({
        where: {
          OR: [
            { createdById: user.id },
            { clientName: user.name },
            { clientName: user.username },
            ...(user.createdById ? [{ createdById: user.createdById }] : []),
          ],
        },
        orderBy: { updatedAt: 'desc' },
      });

      if (license) {
        licenseStatus = license.status || 'ACTIVE';
        if (license.status === 'SUSPENDED') {
          return res.status(403).json({ error: 'Licence is SUSPENDED. Please contact your Dealer or Platform Owner.' });
        }
        if (license.status === 'REVOKED') {
          return res.status(403).json({ error: 'Licence has been REVOKED by Platform Owner.' });
        }
        if (license.status === 'EXPIRED' || (license.expiresAt && new Date(license.expiresAt) < new Date())) {
          return res.status(403).json({ error: 'Licence has EXPIRED. Please renew your subscription to access.' });
        }
      }
    }

    // Step 3: Determine User Level & Scope
    const levelInfo = determineUserLevelAndScope(user);

    let allowedMenus: string[] = [];
    try {
      allowedMenus = JSON.parse(user.allowedMenus || '[]');
    } catch (e) {
      allowedMenus = ['dashboard', 'devices', 'media', 'playlists', 'schedules'];
    }

    let roleCode = isSuperAdmin 
      ? 'SUPER_ADMIN' 
      : isRootPlatformAdmin 
      ? 'ADMIN' 
      : (user.role?.code || user.roleName || 'OPERATOR');

    let roleName = isSuperAdmin
      ? (user.role?.name || 'Main Administrator (Root)')
      : isRootPlatformAdmin
      ? 'System Administrator'
      : (user.role?.name || user.roleName || 'OPERATOR');
    let displayName = user.name;
    let roleId = user.roleId;

    // If logging in as 'admin', enforce role 'ADMIN' & update database if out-of-sync
    if (user.username === 'admin') {
      displayName = user.name === 'Main Admin (Root)' ? 'System Administrator' : user.name;
      roleCode = 'ADMIN';
      roleName = 'System Administrator';

      if (user.role?.code === 'SUPER_ADMIN' || user.isSuperAdmin || !user.roleId) {
        try {
          let adminRole = await prisma.role.findFirst({ where: { code: 'ADMIN' } });
          if (!adminRole) {
            adminRole = await prisma.role.create({
              data: {
                name: 'System Administrator',
                code: 'ADMIN',
                description: 'System Administrator with operational access',
                allowedMenus: JSON.stringify(['dashboard', 'devices', 'media', 'playlists', 'schedules', 'roles', 'users', 'licenses', 'simulator']),
                isSystem: true,
              },
            });
          }
          roleId = adminRole.id;
          await prisma.user.update({
            where: { id: user.id },
            data: {
              roleId: adminRole.id,
              roleName: adminRole.name,
              isSuperAdmin: false,
              isAdmin: true,
              name: displayName,
              createdById: null,
            },
          });
        } catch (dbSyncErr) {
          console.warn('Sync admin role in DB warning:', dbSyncErr);
        }
      }
    }

    const token = signJwt({
      userId: user.id,
      username: user.username,
      isSuperAdmin,
    });

    // Step 4: Respond with complete user level, scope, licence, and permission metadata
    res.json({
      token,
      user: {
        id: user.id,
        username: user.username,
        name: displayName,
        roleId,
        roleCode: levelInfo.roleCode,
        roleName,
        level: levelInfo.level,
        levelName: levelInfo.levelName,
        levelDescription: levelInfo.description,
        badgeColor: levelInfo.badgeColor,
        companyCode: user.companyCode || null,
        licenseStatus,
        allowedMenus,
        isSuperAdmin,
        isAdmin,
        isActive: user.isActive,
        status: user.isActive ? 'ACTIVE' : 'INACTIVE',
      },
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Authentication failed' });
  }
};

export const getMe = async (req: Request, res: Response) => {
  try {
    const scope = await getScopedUserIds(req);
    if (!scope.userId) {
      return res.status(401).json({ error: 'Unauthorized: Missing or invalid authentication token' });
    }

    const user = await prisma.user.findUnique({
      where: { id: scope.userId },
      include: { role: true },
    });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const isAncestryActive = await isUserAndAncestorsActive(user.id);
    if (!user.isActive || !isAncestryActive) {
      return res.status(403).json({
        error: 'Account is deactivated or parent Admin/Dealer account is deactivated. Contact Administrator.',
      });
    }

    let allowedMenus: string[] = [];
    try {
      allowedMenus = JSON.parse(user.allowedMenus || '[]');
    } catch (e) {
      allowedMenus = ['dashboard', 'devices', 'media', 'playlists', 'schedules'];
    }

    const isSuperAdmin = user.username === 'superadmin' && Boolean(user.isSuperAdmin);
    const isRootPlatformAdmin = user.username === 'admin' && user.companyCode === 'PLT-001' && !user.createdById;
    const isAdmin = Boolean(user.isAdmin) || isRootPlatformAdmin;

    let roleCode = isSuperAdmin 
      ? 'SUPER_ADMIN' 
      : isRootPlatformAdmin 
      ? 'ADMIN' 
      : (user.role?.code || user.roleName || 'OPERATOR');

    let roleName = isSuperAdmin
      ? (user.role?.name || 'Main Administrator (Root)')
      : isRootPlatformAdmin
      ? 'System Administrator'
      : (user.role?.name || user.roleName || 'OPERATOR');
    const displayName = isRootPlatformAdmin && user.name === 'Main Admin (Root)' ? 'System Administrator' : user.name;

    const levelInfo = determineUserLevelAndScope(user);

    res.json({
      id: user.id,
      username: user.username,
      name: displayName,
      roleId: user.roleId,
      roleCode: levelInfo.roleCode,
      roleName,
      level: levelInfo.level,
      levelName: levelInfo.levelName,
      levelDescription: levelInfo.description,
      badgeColor: levelInfo.badgeColor,
      companyCode: user.companyCode || null,
      allowedMenus,
      isSuperAdmin,
      isAdmin,
      isActive: user.isActive,
      status: user.isActive ? 'ACTIVE' : 'INACTIVE',
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch current user' });
  }
};
