import { Request } from 'express';
import { prisma } from '../db.js';
import { verifyJwt } from './auth.js';

export interface UserScopeResult {
  isSuperAdmin: boolean;
  isAdmin: boolean;
  userId: string | null;
  allowedUserIds: string[];
}

export async function getScopedUserIds(req: Request): Promise<UserScopeResult> {
  let currentUserId: string | null = null;

  // 1. Try Bearer Token in Authorization header first
  const authHeader = req.headers['authorization'];
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.substring(7).trim();
    const payload = verifyJwt(token);
    if (payload?.userId) {
      currentUserId = payload.userId;
    }
  }

  // 2. Fallback to x-user-id header if Bearer token was not present or valid
  if (!currentUserId) {
    const headerUserId = req.headers['x-user-id'] as string;
    if (headerUserId && typeof headerUserId === 'string' && headerUserId.trim()) {
      currentUserId = headerUserId.trim();
    }
  }

  // Security: Unauthenticated requests MUST NOT be given rights
  if (!currentUserId) {
    return { isSuperAdmin: false, isAdmin: false, userId: null, allowedUserIds: [] };
  }

  const currentUser = await prisma.user.findUnique({
    where: { id: currentUserId },
    include: { role: true },
  });

  // User does not exist or has been deactivated
  if (!currentUser || !currentUser.isActive) {
    return { isSuperAdmin: false, isAdmin: false, userId: null, allowedUserIds: [] };
  }

  // 1. Root Super Admin: Strictly user 'superadmin' AND isSuperAdmin is truthy in DB
  const isSuperAdmin = currentUser.username === 'superadmin' && Boolean(currentUser.isSuperAdmin);

  if (isSuperAdmin) {
    return { isSuperAdmin: true, isAdmin: false, userId: currentUser.id, allowedUserIds: [] };
  }

  // 2. Root Platform Administrator: ONLY a root platform user (username 'admin' with companyCode 'PLT-001' and no parent tenant creator)
  const isPlatformAdmin = 
    currentUser.username === 'admin' && 
    currentUser.companyCode === 'PLT-001' && 
    !currentUser.createdById;

  if (isPlatformAdmin) {
    return { isSuperAdmin: false, isAdmin: true, userId: currentUser.id, allowedUserIds: [] };
  }

  // 3. All other accounts (Dealers, Customers, Stores, Operators, Staff)
  // MUST ALWAYS be strictly scoped to their own branch hierarchy (allowedUserIds)
  // and MUST NEVER be granted global system administration rights across other tenants!
  const allowedUserIds: string[] = [currentUser.id];

  const collectSubUserIds = async (parentIds: string[]) => {
    if (parentIds.length === 0) return;
    const subs = await prisma.user.findMany({
      where: { createdById: { in: parentIds } },
      select: { id: true },
    });
    const subIds = subs.map((s) => s.id);
    if (subIds.length > 0) {
      allowedUserIds.push(...subIds);
      await collectSubUserIds(subIds);
    }
  };

  await collectSubUserIds([currentUser.id]);

  return { isSuperAdmin: false, isAdmin: false, userId: currentUser.id, allowedUserIds };
}
