const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
	enterFullscreen: () => ipcRenderer.invoke('enter-fullscreen'),
	exitFullscreen: () => ipcRenderer.invoke('exit-fullscreen'),
	isFullscreen: () => ipcRenderer.invoke('is-fullscreen')
});
