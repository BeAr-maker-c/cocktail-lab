const { app, BrowserWindow, Menu, shell } = require('electron');
const path = require('path');
const fs = require('fs');

const SMOKE = process.argv.includes('--smoke');
let mainWindow = null;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 920,
    minWidth: 980,
    minHeight: 680,
    show: !SMOKE,
    backgroundColor: '#0e0c0b',
    title: 'Cocktail Lab',
    autoHideMenuBar: true,
    icon: path.join(__dirname, 'app', 'icon.ico'),
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: false
    }
  });

  Menu.setApplicationMenu(null);
  mainWindow.setMenuBarVisibility(false);
  mainWindow.loadFile(path.join(__dirname, 'app', 'index.html'));

  // 外链一律交给系统浏览器，避免在应用窗口里跳走
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:/i.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });

  if (SMOKE) {
    const done = (text) => {
      try {
        fs.writeFileSync(path.join(app.getPath('temp'), 'cocktail-smoke.txt'), text);
      } catch (e) { /* 忽略 */ }
      app.quit();
    };
    mainWindow.webContents.once('did-finish-load', () => {
      mainWindow.webContents
        .executeJavaScript("(document.querySelector('.ring-num b')||{}).textContent || 'no-score'")
        .then((score) => done('ok score=' + score + ' title=' + mainWindow.getTitle()))
        .catch((err) => done('err ' + err.message));
    });
    setTimeout(() => done('timeout'), 15000);
  }
}

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
});
