import { exec, execFile } from 'child_process'
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'fs'
import { tmpdir } from 'os'
import { dirname, join, posix } from 'path'
import { promisify } from 'util'

export type Theme = { colors: string[]; font: string }
export type Change = { file: string; before: string | null; after: string }
const TOKENS = 'src/bildby-ui/tokens.css'
const names = ['primary', 'accent', 'surface', 'ink']

const git = async (repo: string, ...args: string[]): Promise<string> =>
  (await promisify(execFile)('git', args, { cwd: repo })).stdout.trim()

const full = (hex: string): string =>
  (hex.length === 4 ? '#' + [...hex.slice(1)].map((c) => c + c).join('') : hex).toLowerCase()

function roles(text: string): Map<string, string> {
  const count = new Map<string, number>()
  for (const hex of text.match(/#(?:[0-9a-f]{6}|[0-9a-f]{3})\b/gi) ?? [])
    count.set(full(hex), (count.get(full(hex)) ?? 0) + 1)
  const sorted = [...count].sort((a, b) => b[1] - a[1]).map(([hex]) => hex)
  const info = (hex: string): { sat: number; light: number } => {
    const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
    const max = Math.max(...c)
    const min = Math.min(...c)
    return { sat: max > 60 ? (max - min) / max : 0, light: (max + min) / 2 }
  }
  const vivid = sorted.filter((h) => info(h).sat > 0.35)
  const picks = [
    vivid[0],
    vivid[1],
    sorted.find((h) => info(h).sat <= 0.35 && info(h).light > 200 && info(h).light < 251),
    sorted.find((h) => info(h).sat <= 0.35 && info(h).light < 60)
  ]
  return new Map(picks.flatMap((hex, i) => (hex ? [[hex, names[i]] as [string, string]] : [])))
}

export async function plan(repo: string, theme: Theme): Promise<Change[]> {
  const read = (f: string): string => readFileSync(join(repo, f), 'utf8')
  const tracked = (await git(repo, 'ls-files', '*.css')).split('\n').filter(Boolean)
  const tokens =
    ':root {\n' +
    names.map((n, i) => `  --bb-${n}: ${theme.colors[i]};\n`).join('') +
    `  --bb-font: '${theme.font}', sans-serif;\n}\n`
  const exists = existsSync(join(repo, TOKENS))
  const changes: Change[] = [{ file: TOKENS, before: exists ? read(TOKENS) : null, after: tokens }]
  if (exists) return changes[0].before === tokens ? [] : changes

  const files = tracked.filter((f) => f.startsWith('src/'))
  const map = roles(files.map(read).join('\n'))
  for (const file of files) {
    const before = read(file)
    let after = before.replace(/#(?:[0-9a-f]{6}|[0-9a-f]{3})\b/gi, (hex) => {
      const role = map.get(full(hex))
      return role ? `var(--bb-${role})` : hex
    })
    if (!before.includes('@font-face'))
      after = after.replace(/font-family\s*:\s*[^;}!\n]+/g, (m) =>
        /inherit|mono/i.test(m) ? m : 'font-family: var(--bb-font)'
      )
    if (after === before) continue
    let path = posix.relative(posix.dirname(file), TOKENS)
    if (!path.startsWith('.')) path = './' + path
    changes.push({ file, before, after: `@import '${path}';\n${after}` })
  }
  // Without a stylesheet to import it, the tokens file would do nothing
  return changes.length > 1 ? changes : []
}

export async function apply(repo: string, changes: Change[]): Promise<{ base: string; branch: string }> {
  if (await git(repo, 'status', '--porcelain', '--untracked-files=no'))
    throw new Error('Commit or stash your changes first.')
  const base = await git(repo, 'branch', '--show-current')
  if (!base) throw new Error('Check out a branch first.')
  if (changes.some((c) => c.before !== null && readFileSync(join(repo, c.file), 'utf8') !== c.before))
    throw new Error('Files changed after the preview. Preview again.')
  const branch = `bildby/${Date.now()}`
  await git(repo, 'checkout', '-b', branch)
  try {
    for (const c of changes) {
      mkdirSync(dirname(join(repo, c.file)), { recursive: true })
      writeFileSync(join(repo, c.file), c.after)
    }
    const out = join(tmpdir(), 'bildby-build')
    await promisify(exec)(`npx --no-install vite build --outDir "${out}" --emptyOutDir`, { cwd: repo })
    await git(repo, 'add', '--', ...changes.map((c) => c.file))
    await git(repo, 'commit', '-m', 'bildbyme: apply theme')
  } catch (error) {
    for (const c of changes) {
      if (c.before === null) rmSync(join(repo, c.file), { force: true })
      else writeFileSync(join(repo, c.file), c.before)
    }
    await git(repo, 'reset', '-q')
    await git(repo, 'checkout', base)
    await git(repo, 'branch', '-D', branch)
    throw new Error(`Nothing was changed. ${(error as Error).message.slice(0, 300)}`)
  }
  return { base, branch }
}

export async function finish(repo: string, base: string, branch: string, keep: boolean): Promise<void> {
  await git(repo, 'checkout', base)
  if (keep) await git(repo, 'merge', '--ff-only', branch)
  await git(repo, 'branch', '-D', branch)
}
