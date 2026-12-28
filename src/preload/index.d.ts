import { ElectronAPI } from '@electron-toolkit/preload'

declare global {
  interface Window {
    electron: ElectronAPI
    api: {
      scanRepo: () => Promise<{ element: string; file: string; line: number }[] | null>
    }
  }
}