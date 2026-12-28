import { electronAPI } from '@electron-toolkit/preload'
import { contextBridge, ipcRenderer } from 'electron'

const api = {
  pickRepo: () => ipcRenderer.invoke('pick-repo'),
  scanRepo: (repo: string) => ipcRenderer.invoke('scan-repo', repo),
  plan: (repo: string, theme: { colors: string[]; font: string }) =>
    ipcRenderer.invoke('plan', repo, theme),
  apply: () => ipcRenderer.invoke('apply'),
  finish: (keep: boolean) => ipcRenderer.invoke('finish', keep)
}

// Use `contextBridge` APIs to expose Electron APIs to
// renderer only if context isolation is enabled, otherwise
// just add to the DOM global.
if (process.contextIsolated) {
  try {
    contextBridge.exposeInMainWorld('electron', electronAPI)
    contextBridge.exposeInMainWorld('api', api)
  } catch (error) {
    console.error(error)
  }
} else {
  // @ts-ignore (define in dts)
  window.electron = electronAPI
  // @ts-ignore (define in dts)
  window.api = api
}
