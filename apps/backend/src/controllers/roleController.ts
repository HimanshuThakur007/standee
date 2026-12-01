import { Request, Response } from 'express';
import { Prisma } from '@prisma/client';
import { prisma } from '../db.js';
import { getScopedUserIds } from '../utils/userScope.js';

/**
 * Traverses parent creator hierarchy to fetch all ancestor user IDs
 */
async function getAncestorUserIds(userId: string): Promise<string[]> {
  const ancestorIds: string[] = [];
  let currentId: string | null = userId;
  const visited = new Set<string>();

  while (currentId && !visited.has(currentId)) {
    visited.add(currentId);
    const u: { createdById: string | null } | null = await prisma.user.findUnique({
      where: { id: currentId },
      select: { createdById: true },
    });
    if (u?.createdById) {
      ancestorIds.push(u.createdById);
      currentId = u.createdById;
    } else {
      break;
    }
  }
  return ancestorIds;
}

export const getPermissions = async (req: Request, res: Response) => {
  try {
    const scope = await getScopedUserIds(req);
    if (!scope.userId) {
      return res.status(401).json({ error: 'Unauthorized: Authentication required' });
    }

    const permissions = await prisma.permission.findMany({
      orderBy: { category: 'asc' },
    });
    res.json(permissions);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch permissions' });
  }
};

export const getRoles = async (req: Request, res: Response) => {
  try {
    const scope = await getScopedUserIds(req);
    if (!scope.userId) {
      return res.status(401).json({ error: 'Unauthorized: Authentication required' });
    }

    let whereClause: Prisma.RoleWhereInput = {};

    if (scope.isSuperAdmin) {
      // Super admin can see all roles across system and tenants
      whereClause = {};
    } else {
      // Non-superadmin:
      // 1. Hide SUPER_ADMIN system role
      // 2. Allow system roles (isSystem: true)
      // 3. Allow custom roles created by themselves, their descendant tree, or their ancestors
      const ancestors = await getAncestorUserIds(scope.userId);
      const visibleUserIds = Array.from(new Set([...scope.allowedUserIds, ...ancestors]));

      whereClause = {
        AND: [
          { code: { not: 'SUPER_ADMIN' } },
          {
            OR: [
              { isSystem: true },
              { createdById: { in: visibleUserIds } },
            ],
          },
        ],
      };
    }

    const roles = await prisma.role.findMany({
      where: whereClause,
      include: {
        _count: {
          select: { users: true },
        },
        createdBy: {
          select: {
            id: true,
            username: true,
            name: true,
            companyCode: true,
          },
        },
      },
      orderBy: [
        { isSystem: 'desc' },
        { createdAt: 'asc' },
      ],
    });

    const parsedRoles = roles.map((r) => {
      let menus = [];
      try {
        menus = JSON.parse(r.allowedMenus || '[]');
      } catch (e) {
        menus = [];
      }
      return {
        ...r,
        allowedMenus: menus,
        userCount: r._count.users,
      };
    });

    res.json(parsedRoles);
  } catch (error) {
    console.error('Fetch roles error:', error);
    res.status(500).json({ error: 'Failed to fetch roles' });
  }
};

export const createRole = async (req: Request, res: Response) => {
  try {
    const scope = await getScopedUserIds(req);
    if (!scope.userId) {
      return res.status(401).json({ error: 'Unauthorized: Authentication required' });
    }

    // Every authenticated tenant/user can create their own custom roles
    const { name, code, description, allowedMenus } = req.body;

    if (!name || !code) {
      return res.status(400).json({ error: 'Role name and role code are required' });
    }

    const cleanCode = code.toUpperCase().replace(/\s+/g, '_');

    if (cleanCode === 'SUPER_ADMIN') {
      return res.status(400).json({ error: 'Cannot create duplicate SUPER_ADMIN system role' });
    }

    // Role uniqueness check within the user's workspace & system roles
    const existing = await prisma.role.findFirst({
      where: {
        OR: [
          { isSystem: true, OR: [{ name }, { code: cleanCode }] },
          { createdById: scope.userId, OR: [{ name }, { code: cleanCode }] },
        ],
      },
    });

    if (existing) {
      return res.status(400).json({
        error: `A role with name "${name}" or code "${cleanCode}" already exists in your workspace.`,
      });
    }

    const role = await prisma.role.create({
      data: {
        name,
        code: cleanCode,
        description: description || '',
        allowedMenus: JSON.stringify(allowedMenus || []),
        isSystem: false,
        createdById: scope.userId,
      },
      include: {
        createdBy: {
          select: {
            id: true,
            username: true,
            name: true,
            companyCode: true,
          },
        },
      },
    });

    res.status(201).json({
      ...role,
      allowedMenus: allowedMenus || [],
      userCount: 0,
    });
  } catch (error) {
    console.error('Create role error:', error);
    res.status(500).json({ error: 'Failed to create role master entry' });
  }
};

export const updateRole = async (req: Request, res: Response) => {
  try {
    const scope = await getScopedUserIds(req);
    if (!scope.userId) {
      return res.status(401).json({ error: 'Unauthorized: Authentication required' });
    }

    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const { name, description, allowedMenus } = req.body;

    const existing = await prisma.role.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ error: 'Role not found' });
    }

    if (existing.code === 'SUPER_ADMIN') {
      return res.status(403).json({ error: 'Super Administrator system role cannot be modified' });
    }

    // System roles can only be modified by SuperAdmin or Platform Admin
    if (existing.isSystem && !scope.isSuperAdmin && !scope.isAdmin) {
      return res.status(403).json({ error: 'Permission denied: System default roles can only be modified by Platform Administrators' });
    }

    // Custom roles: can be modified by SuperAdmin OR the user who created it (or in their descendant organization)
    if (!existing.isSystem && !scope.isSuperAdmin) {
      const isCreator = existing.createdById === scope.userId;
      const isOrgCreator = existing.createdById && scope.allowedUserIds.includes(existing.createdById);
      if (!isCreator && !isOrgCreator) {
        return res.status(403).json({ error: 'Permission denied: You can only modify roles created by your organization' });
      }
    }

    const updated = await prisma.role.update({
      where: { id },
      data: {
        ...(name && { name }),
        ...(description !== undefined && { description }),
        ...(allowedMenus !== undefined && { allowedMenus: JSON.stringify(allowedMenus) }),
      },
      include: {
        createdBy: {
          select: {
            id: true,
            username: true,
            name: true,
            companyCode: true,
          },
        },
      },
    });

    // If role permissions are updated, update default allowedMenus for all users assigned to this role!
    if (allowedMenus !== undefined) {
      await prisma.user.updateMany({
        where: { roleId: id },
        data: {
          allowedMenus: JSON.stringify(allowedMenus),
          roleName: updated.name,
        },
      });
    }

    let parsedMenus = [];
    try {
      parsedMenus = JSON.parse(updated.allowedMenus || '[]');
    } catch (e) {
      parsedMenus = [];
    }

    res.json({
      ...updated,
      allowedMenus: parsedMenus,
    });
  } catch (error) {
    console.error('Update role error:', error);
    res.status(500).json({ error: 'Failed to update role' });
  }
};

export const deleteRole = async (req: Request, res: Response) => {
  try {
    const scope = await getScopedUserIds(req);
    if (!scope.userId) {
      return res.status(401).json({ error: 'Unauthorized: Authentication required' });
    }

    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;

    const role = await prisma.role.findUnique({
      where: { id },
      include: { _count: { select: { users: true } } },
    });

    if (!role) {
      return res.status(404).json({ error: 'Role not found' });
    }

    if (role.code === 'SUPER_ADMIN') {
      return res.status(403).json({ error: 'Super Administrator system role cannot be deleted' });
    }

    if (role.isSystem) {
      return res.status(400).json({ error: 'System default roles cannot be deleted' });
    }

    // Custom roles: can be deleted by SuperAdmin OR the user who created it (or in their descendant organization)
    if (!scope.isSuperAdmin) {
      const isCreator = role.createdById === scope.userId;
      const isOrgCreator = role.createdById && scope.allowedUserIds.includes(role.createdById);
      if (!isCreator && !isOrgCreator) {
        return res.status(403).json({ error: 'Permission denied: You can only delete roles created by your organization' });
      }
    }

    if (role._count.users > 0) {
      return res.status(400).json({
        error: `Cannot delete role '${role.name}' because ${role._count.users} user(s) are currently assigned to it.`,
      });
    }

    await prisma.role.delete({ where: { id } });
    res.json({ success: true, id });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete role' });
  }
};
