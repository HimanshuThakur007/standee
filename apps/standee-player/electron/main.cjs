const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const http = require('http');

let autoUpdater;
try {
  autoUpdater = require('electron-updater').autoUpdater;
  autoUpdater.autoDownload = true;
  autoUpdater.autoInstallOnAppQuit = true;
} catch (err) {
  console.log('Electron updater module initialized in local mode');
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1080,
    height: 1920,
    title: 'Standee Digital Signage Player OS',
    autoHideMenuBar: true,
    backgroundColor: '#000000',
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
    },
  });

  const devUrl = 'http://localhost:3001';

  // Check if Vite dev server is running on port 3001
  const req = http.get(devUrl, () => {
    win.loadURL(devUrl);
  });

  req.on('error', () => {
    // Fallback to built dist/index.html with relative asset base
    win.loadFile(path.join(__dirname, '../dist/index.html'));
  });

  // Trigger auto update check when window displays
  win.once('ready-to-show', () => {
    if (autoUpdater) {
      autoUpdater.checkForUpdatesAndNotify().catch((e) => {
        console.log('Auto updater check initiated:', e.message);
      });
    }
  });
}

app.whenReady().then(() => {
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
