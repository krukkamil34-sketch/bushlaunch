const { contextBridge, ipcRenderer } = require('electron');
const inv = (c, ...a) => ipcRenderer.invoke(c, ...a);
contextBridge.exposeInMainWorld('bush', {
  getState: () => inv('state:get'),
  setSettings: (p) => inv('settings:set', p),
  versions: () => inv('versions:list'),
  loginMicrosoft: () => inv('auth:microsoft'),
  logout: () => inv('auth:logout'),
  launch: (v) => inv('game:launch', v),
  openFolder: (w) => inv('folder:open', w),
  pickFolder: () => inv('dialog:folder'),
  pickJava: () => inv('dialog:java'),
  mods: () => inv('mods:list'),
  news: () => inv('news:get'),
  win: {
    min: () => ipcRenderer.send('win:min'),
    max: () => ipcRenderer.send('win:max'),
    close: () => ipcRenderer.send('win:close')
  },
  on: (ch, cb) => {
    const f = (_e, p) => cb(p);
    ipcRenderer.on(ch, f);
    return () => ipcRenderer.removeListener(ch, f);
  }
});
