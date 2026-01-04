const { app, BrowserWindow, ipcMain, session } = require('electron');
const path = require('path');

let mainWindow;

function createWindow() {
	mainWindow = new BrowserWindow({
		width: 1200,
		height: 800,
		minWidth: 800,
		minHeight: 600,
		webPreferences: {
			nodeIntegration: false,
			contextIsolation: true,
			preload: path.join(__dirname, 'preload.js')
		},
		icon: path.join(__dirname, '../public/icon.ico'),
		frame: true,
		show: false
	});

	// Load the app
	if (process.env.NODE_ENV === 'development' || !app.isPackaged) {
		mainWindow.loadURL('http://localhost:5173');
		mainWindow.webContents.openDevTools();
	} else {
		mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
	}

	mainWindow.once('ready-to-show', () => {
		mainWindow.show();
	});

	mainWindow.on('closed', () => {
		mainWindow = null;
	});
}

function setupIpcHandlers() {
	ipcMain.handle('enter-fullscreen', () => {
		if (mainWindow) {
			mainWindow.setFullScreen(true);
			mainWindow.setMenuBarVisibility(false);
		}
	});

	ipcMain.handle('exit-fullscreen', () => {
		if (mainWindow) {
			mainWindow.setFullScreen(false);
			mainWindow.setMenuBarVisibility(true);
		}
	});

	ipcMain.handle('is-fullscreen', () => {
		return mainWindow ? mainWindow.isFullScreen() : false;
	});
}

function setupMediaPermissions() {
	// Grant media permissions (camera)
	session.defaultSession.setPermissionRequestHandler((webContents, permission, callback) => {
		if (permission === 'media') {
			callback(true);
			return;
		}
		callback(true);
	});

	session.defaultSession.setPermissionCheckHandler(() => true);
	session.defaultSession.setDevicePermissionHandler(() => true);
}

app.whenReady().then(() => {
	setupMediaPermissions();
	setupIpcHandlers();
	createWindow();
});

app.on('window-all-closed', () => {
	if (process.platform !== 'darwin') {
		app.quit();
	}
});

app.on('activate', () => {
	if (BrowserWindow.getAllWindows().length === 0) {
		createWindow();
	}
});
