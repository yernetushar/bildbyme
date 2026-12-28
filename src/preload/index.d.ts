import { ElectronAPI } from '@electron-toolkit/preload'

declare global {
  interface Window {
    electron: ElectronAPI
    api: {
      pickRepo: () => Promise<string | null>
      scanRepo: (repo: string) => Promise<{ element: string; file: string; line: number }[]>
      plan: (
        repo: string,
        theme: { colors: string[]; font: string }
      ) => Promise<{ file: string; before: string | null; after: string }[]>
      apply: () => Promise<string>
      finish: (keep: boolean) => Promise<void>
    }
  }
}
