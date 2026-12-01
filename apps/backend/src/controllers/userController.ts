import { Request, Response } from 'express';
import { prisma } from '../db.js';
import { getScopedUserIds } from '../utils/userScope.js';
import { hashPassword } from '../utils/auth.js';

// Helper function to recursively find all downstream descendant user IDs
export async function getDescendantUserIds(parentId: string): Promise<string[]> {
  const children = await prisma.user.findMany({
    where: { createdById: parentId },
    select: { id: true },
  });

  let allIds: string[] = children.map((c) => c.id);

  for (const child of children) {
    const subDescendants = await getDescendantUserIds(child.id);
    allIds = allIds.concat(subDescendants);
  }

  return allIds;
}

// Helper function to verify if user and ALL parent creators up the tree are active
export async function isUserAndAncestorsActive(userId: string | null | undefined): Promise<boolean> {
  if (!userId) return true;
  let currentId: string | null = userId;

  while (currentId) {
    const u: { id: string; isActive: boolean; createdById: string | null } | null = await prisma.user.findUnique({
      where: { id: currentId },
      select: { id: true, isActive: true, createdById: true },
    });

    if (!u || !u.isActive) {
      return false;
    }
    currentId = u.createdById;
  }

  return true;
}

export const getUsers = async (req: Request, res: Response) => {
  try {
    const scope = await getScopedUserIds(req);
    if (!scope.userId) {
      return res.status(401).json({ error: 'Unauthorized: Authentication required' });
    }

    let whereClause: any = {};

    if (scope.isSuperAdmin) {
      // Main Admin / Super Admin sees ALL users in system
      whereClause = {};
    } else if (scope.isAdmin) {
      // System Administrator sees all accounts EXCEPT superadmin
      whereClause = {
        isSuperAdmin: false,
        username: { not: 'superadmin' },
        role: {
          code: { not: 'SUPER_ADMIN' },
        },
      };
    } else {
      // Dealer / Customer sees ONLY themselves + ALL recursive sub-users down their branch!
      // NEVER show Super Admin / Main Admin to Dealers or Customers!
      whereClause = {
        id: { in: scope.allowedUserIds },
        isSuperAdmin: false,
        username: { not: 'superadmin' },
        role: {
          code: { not: 'SUPER_ADMIN' },
        },
      };
    }

    const users = await prisma.user.findMany({
      where: whereClause,
      orderBy: { createdAt: 'desc' },
      include: {
        role: true,
        createdBy: {
          select: { id: true, name: true, username: true },
        },
      },
    });

    const parsedUsers = users.map((u) => {
      let menus = [];
      try {
        menus = JSON.parse(u.allowedMenus || '[]');
      } catch (e) {
        menus = [];
      }
      return {
        id: u.id,
        username: u.username,
        name: u.name,
        roleId: u.roleId,
        roleCode: u.role?.code || u.roleName,
        roleName: u.role?.name || u.roleName || 'OPERATOR',
        allowedMenus: menus,
        isSuperAdmin: u.isSuperAdmin,
        isAdmin: Boolean(u.isAdmin) || u.role?.code === 'ADMIN' || u.username === 'admin',
        companyCode: u.companyCode || null,
        createdById: u.createdById,
        creatorName:
          u.createdById && u.createdBy?.name && u.createdBy.username !== 'superadmin'
            ? u.createdBy.name
            : 'System Administrator',
        isActive: u.isActive,
        createdAt: u.createdAt,
        updatedAt: u.updatedAt,
      };
    });

    res.json(parsedUsers);
  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({ error: 'Failed to fetch users' });
  }
};

export const createUser = async (req: Request, res: Response) => {
  try {
    const scope = await getScopedUserIds(req);
    if (!scope.userId) {
      return res.status(401).json({ error: 'Unauthorized: Authentication required' });
    }

    const { username, password, name, roleId } = req.body;

    if (!username || !password || !name) {
      return res.status(400).json({ error: 'Username, password, and name are required' });
    }

    const existing = await prisma.user.findUnique({ where: { username } });
    if (existing) {
      return res.status(400).json({ error: 'Username already exists' });
    }

    // Fetch target Role from Database Role Master
    let roleObj = null;
    if (roleId) {
      roleObj = await prisma.role.findUnique({ where: { id: roleId } });
    } else {
      roleObj = await prisma.role.findFirst({ where: { code: 'OPERATOR' } });
    }

    if (!roleObj) {
      return res.status(400).json({ error: 'Selected Role Master entry does not exist in database' });
    }

    // Disallow non-SuperAdmins from creating SuperAdmin role users
    if (roleObj.code === 'SUPER_ADMIN' && !scope.isSuperAdmin) {
      return res.status(403).json({ error: 'Only Main Super Admin can create other Super Admin accounts' });
    }

    // Save password normally as plaintext
    const plainPassword = password;

    const isUserSuperAdmin = roleObj.code === 'SUPER_ADMIN';
    const isUserAdmin = !isUserSuperAdmin && (Boolean(req.body.isAdmin) || roleObj.code === 'ADMIN' || username === 'admin');

    // Automatically generate unique Company / Dealer code (no manual entry required)
    const randNum = Math.floor(1000 + Math.random() * 9000);
    let autoCompanyCode: string | null = null;
    if (roleObj.code === 'DEALER') {
      autoCompanyCode = `DLR-${randNum}`;
    } else if (roleObj.code === 'CUSTOMER') {
      autoCompanyCode = `CUST-${randNum}`;
    } else if (roleObj.code === 'SUPER_ADMIN') {
      autoCompanyCode = 'PLT-001';
    } else {
      const parentUser = scope.userId ? await prisma.user.findUnique({ where: { id: scope.userId } }) : null;
      autoCompanyCode = parentUser?.companyCode ? `${parentUser.companyCode}-B${Math.floor(10 + Math.random() * 90)}` : `BRN-${randNum}`;
    }

    const user = await prisma.user.create({
      data: {
        username,
        password: plainPassword,
        name,
        roleId: roleObj.id,
        roleName: roleObj.name,
        allowedMenus: roleObj.allowedMenus || '[]', // Inherited strictly from Role Master table!
        isSuperAdmin: isUserSuperAdmin,
        isAdmin: isUserAdmin,
        companyCode: autoCompanyCode,
        createdById: scope.userId,
        isActive: true,
      },
      include: { role: true, createdBy: true },
    });

    let menus = [];
    try {
      menus = JSON.parse(user.allowedMenus || '[]');
    } catch (e) {
      menus = [];
    }

    res.status(201).json({
      id: user.id,
      username: user.username,
      name: user.name,
      roleId: user.roleId,
      roleCode: user.role?.code,
      roleName: user.role?.name,
      allowedMenus: menus,
      isSuperAdmin: user.isSuperAdmin,
      isAdmin: user.isAdmin,
      companyCode: user.companyCode,
      createdById: user.createdById,
      creatorName: user.createdBy?.name || 'Main Admin',
      isActive: user.isActive,
    });
  } catch (error) {
    console.error('Create user error:', error);
    res.status(500).json({ error: 'Failed to create user' });
  }
};

export const updateUser = async (req: Request, res: Response) => {
  try {
    const scope = await getScopedUserIds(req);
    if (!scope.userId) {
      return res.status(401).json({ error: 'Unauthorized: Authentication required' });
    }

    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const { name, password, roleId, isActive } = req.body;

    const existingUser = await prisma.user.findUnique({
      where: { id },
      include: { role: true },
    });
    if (!existingUser) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Protection: Cannot modify or deactivate Super Admin accounts
    if (existingUser.isSuperAdmin || existingUser.username === 'superadmin' || existingUser.role?.code === 'SUPER_ADMIN') {
      if (!scope.isSuperAdmin) {
        return res.status(403).json({ error: 'Permission denied: Cannot modify Super Admin account' });
      }
      if (existingUser.username === 'superadmin' && isActive === false) {
        return res.status(400).json({ error: 'Root Super Admin account cannot be deactivated' });
      }
    }

    // Non-SuperAdmin protection:
    // If not superadmin and not admin, can only manage users within their allowed hierarchy branch
    if (!scope.isSuperAdmin && !scope.isAdmin) {
      if (!scope.allowedUserIds.includes(id)) {
        return res.status(403).json({ error: 'Permission denied: You can only manage users within your organization' });
      }
    }

    // If reactivating account, verify parent creator is active first!
    if (isActive === true && existingUser.createdById) {
      const parentActive = await isUserAndAncestorsActive(existingUser.createdById);
      if (!parentActive) {
        return res.status(400).json({
          error: 'Cannot activate this account because its parent Creator / Dealer account is deactivated.',
        });
      }
    }

    const dataToUpdate: any = {};
    if (name !== undefined) dataToUpdate.name = name;
    if (password) dataToUpdate.password = password; // Save password normally as plaintext
    if (isActive !== undefined) dataToUpdate.isActive = isActive;
    if (req.body.isAdmin !== undefined) dataToUpdate.isAdmin = Boolean(req.body.isAdmin);

    if (roleId) {
      const roleObj = await prisma.role.findUnique({ where: { id: roleId } });
      if (roleObj) {
        if (roleObj.code === 'SUPER_ADMIN' && !scope.isSuperAdmin) {
          return res.status(403).json({ error: 'Permission denied: Cannot assign Super Admin role' });
        }
        dataToUpdate.roleId = roleObj.id;
        dataToUpdate.roleName = roleObj.name;
        dataToUpdate.allowedMenus = roleObj.allowedMenus || '[]';
        dataToUpdate.isSuperAdmin = roleObj.code === 'SUPER_ADMIN';
        if (req.body.isAdmin === undefined) {
          dataToUpdate.isAdmin = !dataToUpdate.isSuperAdmin && (roleObj.code === 'ADMIN' || existingUser.username === 'admin');
        }
      }
    }

    const updated = await prisma.user.update({
      where: { id },
      data: dataToUpdate,
      include: { role: true, createdBy: true },
    });

    // CASCADING RECURSIVE DEACTIVATION:
    // If user is deactivated, automatically deactivate ALL downstream sub-users / customers / operators!
    if (isActive === false) {
      const descendantIds = await getDescendantUserIds(id);
      if (descendantIds.length > 0) {
        await prisma.user.updateMany({
          where: { id: { in: descendantIds } },
          data: { isActive: false },
        });
      }
    } else if (isActive === true) {
      // If parent user is reactivated, reactivate downstream sub-users as well
      const descendantIds = await getDescendantUserIds(id);
      if (descendantIds.length > 0) {
        await prisma.user.updateMany({
          where: { id: { in: descendantIds } },
          data: { isActive: true },
        });
      }
    }

    let menus = [];
    try {
      menus = JSON.parse(updated.allowedMenus || '[]');
    } catch (e) {
      menus = [];
    }

    res.json({
      id: updated.id,
      username: updated.username,
      name: updated.name,
      roleId: updated.roleId,
      roleCode: updated.role?.code,
      roleName: updated.role?.name,
      allowedMenus: menus,
      isSuperAdmin: updated.isSuperAdmin,
      isAdmin: updated.isAdmin,
      companyCode: updated.companyCode,
      createdById: updated.createdById,
      creatorName: updated.createdBy?.name || 'Main Admin',
      isActive: updated.isActive,
    });
  } catch (error) {
    console.error('Update user error:', error);
    res.status(500).json({ error: 'Failed to update user' });
  }
};

export const deleteUser = async (req: Request, res: Response) => {
  try {
    const scope = await getScopedUserIds(req);
    if (!scope.userId) {
      return res.status(401).json({ error: 'Unauthorized: Authentication required' });
    }

    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;

    const userToDelete = await prisma.user.findUnique({
      where: { id },
      include: { role: true },
    });
    if (!userToDelete) {
      return res.status(404).json({ error: 'User not found' });
    }

    if (userToDelete.username === 'superadmin' || (userToDelete.isSuperAdmin && !scope.isSuperAdmin)) {
      return res.status(403).json({ error: 'Root Main Admin account cannot be deleted' });
    }

    if ((userToDelete.role?.code === 'SUPER_ADMIN' || userToDelete.isSuperAdmin) && !scope.isSuperAdmin) {
      return res.status(403).json({ error: 'Permission denied: Cannot delete Super Admin accounts' });
    }

    if (id === scope.userId) {
      return res.status(400).json({ error: 'Cannot delete your own account' });
    }

    if (!scope.isSuperAdmin && !scope.isAdmin) {
      if (!scope.allowedUserIds.includes(id)) {
        return res.status(403).json({ error: 'Permission denied: You can only delete sub-users within your organization' });
      }
    }

    await prisma.user.delete({ where: { id } });
    res.json({ success: true, id });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete user' });
  }
};
