const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');

// Speed up startup
app.commandLine.appendSwitch('disable-renderer-backgrounding');
app.commandLine.appendSwitch('disable-background-timer-throttling');
app.commandLine.appendSwitch('js-flags', '--max-old-space-size=256');

// Permanent Shadow Backup Location
const BACKUP_DIR = 'C:/F5_Cafe_Backups';
const BACKUP_FILE = path.join(BACKUP_DIR, 'backup_data.json');

function ensureBackupDir() {
  if (!fs.existsSync(BACKUP_DIR)) {
    fs.mkdirSync(BACKUP_DIR, { recursive: true });
  }
}

function createSplash() {
  const splash = new BrowserWindow({
    width: 400,
    height: 300,
    frame: false,
    transparent: true,
    alwaysOnTop: true,
    resizable: false,
    center: true,
    skipTaskbar: true,
    webPreferences: { nodeIntegration: false }
  });

  // Inline splash HTML - no file needed
  const splashHTML = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body {
          width: 400px; height: 300px;
          background: linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%);
          border-radius: 16px;
          display: flex; flex-direction: column;
          align-items: center; justify-content: center;
          font-family: 'Segoe UI', sans-serif;
          color: white;
          border: 1px solid rgba(255,165,0,0.3);
          box-shadow: 0 20px 60px rgba(0,0,0,0.8);
          overflow: hidden;
        }
        .logo-box {
          width: 72px; height: 72px;
          background: linear-gradient(135deg, #f59e0b, #d97706);
          border-radius: 16px;
          display: flex; align-items: center; justify-content: center;
          font-size: 2rem; font-weight: 900;
          color: white; margin-bottom: 1rem;
          box-shadow: 0 8px 24px rgba(245,158,11,0.4);
        }
        h1 { font-size: 1.5rem; font-weight: 700; letter-spacing: 1px; }
        p { font-size: 0.8rem; opacity: 0.6; margin-top: 0.25rem; margin-bottom: 1.5rem; }
        .bar-bg {
          width: 200px; height: 4px;
          background: rgba(255,255,255,0.1);
          border-radius: 4px; overflow: hidden;
        }
        .bar {
          height: 100%; width: 0%;
          background: linear-gradient(90deg, #f59e0b, #fbbf24);
          border-radius: 4px;
          animation: load 1.8s ease forwards;
        }
        @keyframes load {
          0%   { width: 0%; }
          40%  { width: 55%; }
          80%  { width: 85%; }
          100% { width: 100%; }
        }
        .version { position: absolute; bottom: 16px; font-size: 0.7rem; opacity: 0.4; }
      </style>
    </head>
    <body>
      <div class="logo-box">F5</div>
      <h1>Cafe Billing</h1>
      <p>by Blueidealteck</p>
      <div class="bar-bg"><div class="bar"></div></div>
      <span class="version">v1.0.0</span>
    </body>
    </html>
  `;

  splash.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(splashHTML));
  return splash;
}

function createWindow(splash) {
  const win = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 900,
    minHeight: 600,
    title: 'F5 Cafe Billing Engine',
    autoHideMenuBar: true,
    show: false, // Hidden until fully loaded
    backgroundColor: '#0d0d14', // Matches app dark background
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js'),
      spellcheck: false,
      enableWebSQL: false
    }
  });

  // Allow text selection and input in packaged app
  win.webContents.on('before-input-event', (event, input) => {
    // Allow all keyboard input — do not block anything
  });

  win.loadFile(path.join(__dirname, 'index.html'));

  // Show window only when fully ready — no white flash
  win.once('ready-to-show', () => {
    // Keep splash visible for at least 1.8s (matches animation)
    const elapsed = Date.now() - startTime;
    const delay = Math.max(0, 1800 - elapsed);
    setTimeout(() => {
      if (splash && !splash.isDestroyed()) splash.close();
      win.show();
      win.focus();
    }, delay);
  });

  return win;
}

let startTime = Date.now();

// IPC Backup Handlers
ipcMain.handle('save-backup', async (event, data) => {
  try {
    ensureBackupDir();
    fs.writeFileSync(BACKUP_FILE, JSON.stringify(data, null, 2));
    return { success: true };
  } catch (err) {
    console.error('Backup failed:', err);
    return { success: false, error: err.message };
  }
});

ipcMain.handle('load-backup', async () => {
  try {
    if (fs.existsSync(BACKUP_FILE)) {
      const data = fs.readFileSync(BACKUP_FILE, 'utf8');
      return JSON.parse(data);
    }
    return null;
  } catch (err) {
    console.error('Loading backup failed:', err);
    return null;
  }
});

ipcMain.handle('clear-backup', async () => {
  try {
    if (fs.existsSync(BACKUP_FILE)) fs.unlinkSync(BACKUP_FILE);
    return { success: true };
  } catch (err) {
    return { success: false };
  }
});

app.whenReady().then(() => {
  ensureBackupDir();
  startTime = Date.now();
  const splash = createSplash();
  createWindow(splash);

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow(null);
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
