import { PrismaClient } from '@prisma/client';
import { hashPassword } from '../src/utils/auth.js';

const prisma = new PrismaClient();

async function main() {
  console.log('🧹 Purging database and creating clean master setup (No dummy data)...');

  // Clean existing tables
  await prisma.playLog.deleteMany();
  await prisma.schedule.deleteMany();
  await prisma.playlistItem.deleteMany();
  await prisma.device.deleteMany();
  await prisma.playlist.deleteMany();
  await prisma.mediaItem.deleteMany();
  await prisma.user.deleteMany();
  await prisma.license.deleteMany();
  await prisma.role.deleteMany();
  await prisma.permission.deleteMany();

  // 1. System Permissions Master
  await prisma.permission.createMany({
    data: [
      { key: 'dashboard', name: 'Dashboard Overview', description: 'View system analytics & broadcast metrics', category: 'General' },
      { key: 'devices', name: 'Standee Devices', description: 'Manage physical screens & send reboot commands', category: 'Hardware' },
      { key: 'media', name: 'Media Library', description: 'Upload images & motion 4K video assets', category: 'Content' },
      { key: 'playlists', name: 'Playlists & Sequence Editor', description: 'Create, edit loops, set slide timing & transitions', category: 'Content' },
      { key: 'schedules', name: 'Schedules', description: 'Dayparting & time window automated playback', category: 'Content' },
      { key: 'roles', name: 'Role & Permission Master', description: 'Manage dynamic database roles and custom rights', category: 'Security' },
      { key: 'users', name: 'User Management', description: 'Manage admin accounts & team access', category: 'Security' },
      { key: 'licenses', name: 'Desktop App Licensing', description: 'Issue and revoke standalone desktop licenses', category: 'Licensing' },
      { key: 'simulator', name: 'Live Display Simulator', description: 'Virtual 4K standee screen preview', category: 'Tools' },
    ],
  });

  // 2. System Role Master (Only Super Admin root role)
  const roleMainAdmin = await prisma.role.create({
    data: {
      name: 'Main Administrator (Root)',
      code: 'SUPER_ADMIN',
      description: 'Master Admin with full visibility across ALL dealers, customers, sub-users & system settings',
      allowedMenus: JSON.stringify(['dashboard', 'devices', 'media', 'playlists', 'schedules', 'roles', 'users', 'licenses', 'simulator']),
      isSystem: true,
    },
  });

  // 3. Main System Administrator Account (Root Owner)
  await prisma.user.create({
    data: {
      username: 'superadmin',
      password: 'superadmin123',
      name: 'Main System Administrator',
      roleId: roleMainAdmin.id,
      roleName: roleMainAdmin.name,
      allowedMenus: roleMainAdmin.allowedMenus,
      isSuperAdmin: true,
      isAdmin: false,
      isActive: true,
    },
  });

  console.log('✅ MS SQL Server Database reset cleanly! Only Super Admin initialized (superadmin / superadmin123).');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
