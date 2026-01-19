const { contextBridge, ipcRenderer, webUtils } = require('electron');

contextBridge.exposeInMainWorld('api', {
    processPmx: (args) => ipcRenderer.invoke('process-pmx', args),
    selectFile: (options) => ipcRenderer.invoke('select-file', options),
    getPathForFile: (file) => webUtils.getPathForFile(file),
});
