import { Router } from 'express';
import {
  getDevices,
  getDeviceById,
  registerDevice,
  deleteDevice,
  pairDevice,
  handleHeartbeat,
  updateDevicePlaylist,
  sendRemoteCommand,
  triggerEmergencyAlert,
} from '../controllers/deviceController.js';
import {
  getMediaItems,
  createMediaItem,
  uploadSingleMedia,
  uploadMediaFile,
  deleteMediaItem,
} from '../controllers/mediaController.js';
import {
  getPlaylists,
  getPlaylistById,
  createPlaylist,
  updatePlaylist,
  deletePlaylist,
} from '../controllers/playlistController.js';
import {
  getSchedules,
  createSchedule,
  deleteSchedule,
} from '../controllers/scheduleController.js';
import { getSystemStats } from '../controllers/statsController.js';
import { logPlayback, getAnalyticsStats } from '../controllers/analyticsController.js';
import { login, getMe } from '../controllers/authController.js';
import { getUsers, createUser, updateUser, deleteUser } from '../controllers/userController.js';
import {
  getLicenses,
  createLicense,
  validateLicense,
  updateLicense,
  deleteLicense,
} from '../controllers/licenseController.js';
import {
  getPermissions,
  getRoles,
  createRole,
  updateRole,
  deleteRole,
} from '../controllers/roleController.js';

const router = Router();

// Auth Routes
router.post('/auth/login', login);
router.get('/auth/me', getMe);

// Master of Roles & Permissions Routes
router.get('/permissions', getPermissions);
router.get('/roles', getRoles);
router.post('/roles', createRole);
router.put('/roles/:id', updateRole);
router.delete('/roles/:id', deleteRole);

// User Management Routes (RBAC)
router.get('/users', getUsers);
router.post('/users', createUser);
router.put('/users/:id', updateUser);
router.delete('/users/:id', deleteUser);

// Desktop / Standee License Routes
router.get('/licenses', getLicenses);
router.post('/licenses', createLicense);
router.post('/licenses/validate', validateLicense);
router.put('/licenses/:id', updateLicense);
router.delete('/licenses/:id', deleteLicense);

// Stats & Analytics
router.get('/stats', getSystemStats);
router.get('/analytics/stats', getAnalyticsStats);
router.post('/analytics/log', logPlayback);

// Devices & Remote Commands
router.get('/devices', getDevices);
router.get('/devices/:id', getDeviceById);
router.post('/devices/register', registerDevice);
router.delete('/devices/:id', deleteDevice);
router.post('/devices/pair', pairDevice);
router.post('/devices/heartbeat', handleHeartbeat);
router.post('/devices/:id/command', sendRemoteCommand);
router.post('/emergency', triggerEmergencyAlert);
router.patch('/devices/:id/playlist', updateDevicePlaylist);

// Media
router.get('/media', getMediaItems);
router.post('/media', createMediaItem);
router.post('/media/upload', uploadSingleMedia, uploadMediaFile);
router.delete('/media/:id', deleteMediaItem);

// Playlists
router.get('/playlists', getPlaylists);
router.get('/playlists/:id', getPlaylistById);
router.post('/playlists', createPlaylist);
router.put('/playlists/:id', updatePlaylist);
router.patch('/playlists/:id', updatePlaylist);
router.delete('/playlists/:id', deletePlaylist);

// Schedules
router.get('/schedules', getSchedules);
router.post('/schedules', createSchedule);
router.delete('/schedules/:id', deleteSchedule);

export default router;
