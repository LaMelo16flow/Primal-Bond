// Primal Bond — Windows desktop app (Electron). Serves the game files from inside the app.
const { app, BrowserWindow, protocol, net, Menu } = require('electron');
const path = require('path');
const { pathToFileURL } = require('url');
protocol.registerSchemesAsPrivileged([{ scheme: 'game', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } }]);
const ROOT = path.join(__dirname, 'game');
// Use the real graphics card: Chromium blocklists some GPUs/drivers and then draws everything in software (very slow),
// and laptops may pick the weak built-in GPU. These switches force hardware rendering on the fast GPU.
app.commandLine.appendSwitch('ignore-gpu-blocklist');
app.commandLine.appendSwitch('enable-gpu-rasterization');
app.commandLine.appendSwitch('enable-zero-copy');
app.commandLine.appendSwitch('force_high_performance_gpu');
app.commandLine.appendSwitch('disable-renderer-backgrounding');
app.whenReady().then(() => {
  protocol.handle('game', req => {
    let p = decodeURIComponent(new URL(req.url).pathname); if (p === '/') p = '/index.html';
    const file = path.normalize(path.join(ROOT, p));
    if (!file.startsWith(ROOT)) return new Response('no', { status: 403 });
    return net.fetch(pathToFileURL(file).toString());
  });
  Menu.setApplicationMenu(null);
  const win = new BrowserWindow({ width: 1600, height: 900, minWidth: 960, minHeight: 540, backgroundColor: '#14101e', title: 'Primal Bond', autoHideMenuBar: true, webPreferences: { contextIsolation: true, backgroundThrottling: false, autoplayPolicy: 'no-user-gesture-required' } });
  win.loadURL('game://app/index.html');
  win.webContents.on('before-input-event', (e, i) => { if (i.type === 'keyDown' && i.key === 'F11') { win.setFullScreen(!win.isFullScreen()); e.preventDefault(); } });
});
app.on('window-all-closed', () => app.quit());
