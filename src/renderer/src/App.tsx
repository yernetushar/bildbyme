import { useEffect, useState, type JSX } from 'react'
import './ui.css'

type Item = { element: string; file: string; line: number }
type Project = { id: number; name: string; port: string; items: Item[]; context: string; repo?: string }

const palettes = [
  { name: 'Harbor', colors: ['#1d4e89', '#0f766e', '#eef3f8', '#14213d'] },
  { name: 'Orchard', colors: ['#2f6b3a', '#a84812', '#f3f6ee', '#1f2a1c'] },
  { name: 'Studio', colors: ['#5b3fd1', '#be185d', '#f4f2fc', '#1e1a33'] }
]
const fonts = ['Segoe UI', 'Georgia', 'Trebuchet MS']
// Sample suggestions until the AI engine is connected
const samples = [
  { name: 'Button', problem: 'Buttons are styled in different ways', reason: 'One style makes actions easy to spot', before: 'Separate styles per page', after: 'Shared Button from @/bildby-ui' },
  { name: 'Input', problem: 'Inputs may lack labels and focus state', reason: 'Keyboard and screen reader users need both', before: 'Placeholder only', after: 'Label and visible focus ring' },
  { name: 'Card', problem: 'Card corners and borders vary', reason: 'Consistent containers make lists easier to scan', before: 'Mixed radius', after: 'One radius and border' },
  { name: 'Modal', problem: 'Dialogs may not handle the keyboard', reason: 'Users must be able to close and tab through them', before: 'Custom overlay', after: 'Shared accessible Modal' }
]
const questions = ['What does the business do?', 'Who are the users?', 'Mostly mobile or desktop?', 'Brand colors?', 'What should it feel like?', 'Main action a user should take?']

function load(): Project[] {
  try {
    return JSON.parse(localStorage.getItem('projects') || '[]')
  } catch {
    return []
  }
}

export default function App(): JSX.Element {
  const [projects, setProjects] = useState<Project[]>(load)
  const [activeId, setActiveId] = useState(projects[0]?.id)
  const [name, setName] = useState<string | null>(null)
  const [url, setUrl] = useState('')
  const [mobile, setMobile] = useState(false)
  const [chat, setChat] = useState(false)
  const [tab, setTab] = useState<'Suggestions' | 'Code'>('Suggestions')
  const [palette, setPalette] = useState(0)
  const [font, setFont] = useState(fonts[0])
  const [picked, setPicked] = useState<string[]>([])
  const [dialog, setDialog] = useState<'diff' | 'context' | null>(null)
  const [answers, setAnswers] = useState<string[]>([])
  const [status, setStatus] = useState('Ready')
  const [changes, setChanges] = useState<{ file: string; before: string | null; after: string }[]>([])
  const [pending, setPending] = useState(false)
  const [busy, setBusy] = useState(false)
  const project = projects.find((p) => p.id === activeId)

  useEffect(() => localStorage.setItem('projects', JSON.stringify(projects)), [projects])

  const update = (id: number, patch: Partial<Project>): void =>
    setProjects((all) => all.map((p) => (p.id === id ? { ...p, ...patch } : p)))

  function open(id: number): void {
    if (pending || busy) return
    setActiveId(id)
    setUrl('')
    setPicked([])
    setStatus('Ready')
  }
  async function run(label: string, task: () => Promise<string>): Promise<void> {
    setBusy(true)
    setStatus(label)
    try {
      setStatus(await task())
    } catch (error) {
      setStatus((error as Error).message.replace(/^Error invoking remote method '.*?': (Error: )?/, ''))
    }
    setBusy(false)
  }
  const scan = (id: number, saved?: string): Promise<void> =>
    run('Scanning', async () => {
      const repo = saved || (await window.api.pickRepo())
      if (!repo) return 'Scan cancelled'
      const items = await window.api.scanRepo(repo)
      update(id, { repo, items })
      return `Scan complete: ${items.length} items in ${repo}`
    })
  const previewDiff = (): Promise<void> =>
    run('Preparing diff', async () => {
      if (!project?.repo) return 'Scan a repo first'
      const next = await window.api.plan(project.repo, { colors: palettes[palette].colors, font })
      setChanges(next)
      setDialog('diff')
      return next.length ? `${next.length} files will change` : 'No theme changes found in tracked CSS files'
    })
  const applyTheme = (): Promise<void> => {
    setDialog(null)
    return run('Applying and building', async () => {
      const branch = await window.api.apply()
      setPending(true)
      return `Build passed on ${branch}. Check the preview, then keep or roll back.`
    })
  }
  const finish = (keep: boolean): Promise<void> =>
    run('Updating Git', async () => {
      await window.api.finish(keep)
      setPending(false)
      return keep ? 'Changes kept' : 'Rolled back'
    })
  function add(): void {
    if (!name?.trim()) return
    const id = Date.now()
    setProjects([...projects, { id, name: name.trim(), port: '5174', items: [], context: '' }])
    setName(null)
    open(id)
    scan(id)
  }
  // Projects stay locked while a change waits for Keep or Roll back
  function preview(): void {
    if (!project) return
    if (project.port === window.location.port) return setStatus('That port is bildbyme itself. Use your app’s port.')
    setUrl(`http://localhost:${project.port}`)
    setStatus('Preview requested')
  }
  function saveContext(text: string): void {
    if (project) update(project.id, { context: text })
    setDialog(null)
  }
  const toggle = (n: string): void =>
    setPicked(picked.includes(n) ? picked.filter((x) => x !== n) : [...picked, n])

  return (
    <div className="app">
      <aside className="side">
        <div className="head">
          <h2>Projects</h2>
          <button disabled={pending || busy} onClick={() => setName('')} title="Add project">+</button>
        </div>
        {name !== null && (
          <input autoFocus placeholder="Project name, then Enter" value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => (e.key === 'Enter' ? add() : e.key === 'Escape' && setName(null))} />
        )}
        {projects.map((p) => (
          <button key={p.id} className={p.id === activeId ? 'nav on' : 'nav'} onClick={() => open(p.id)}>{p.name}</button>
        ))}
        {project && (
          <button className="nav foot" onClick={() => setDialog('context')}>
            business.md <small>{project.context ? 'Added' : 'Missing'}</small>
          </button>
        )}
      </aside>

      {!project ? (
        <main className="empty">
          <h1>Add your first project</h1>
          <p>Choose a React + Vite repo. bildbyme reads it and lists what can be improved.</p>
          <button className="primary" onClick={() => setName('')}>Add project</button>
        </main>
      ) : (
        <>
          <main>
            <div className="bar">
              <label>localhost:<input className="port" value={project.port}
                onChange={(e) => update(project.id, { port: e.target.value.replace(/\D/g, '') })} /></label>
              <button onClick={preview}>Load</button>
              <button className="primary" disabled={busy} onClick={() => scan(project.id, project.repo)}>Scan</button>
              <button disabled={busy || pending} onClick={() => scan(project.id)}>Change repo</button>
              <span className="grow" />
              <div className="seg">
                <button className={mobile ? '' : 'on'} onClick={() => setMobile(false)}>Desktop</button>
                <button className={mobile ? 'on' : ''} onClick={() => setMobile(true)}>Mobile</button>
              </div>
            </div>
            <div className="stage">
              {url ? <iframe title="Live preview" src={url} style={{ width: mobile ? 390 : '100%' }} />
                : <p>Start your app, enter its port and choose Load.</p>}
            </div>
            <button className="chathead" onClick={() => setChat(!chat)}>Chat {chat ? '▾' : '▴'}</button>
            {chat && (
              <div className="chat">
                <p>Chat will use your scan and business.md. The AI is not connected yet.</p>
                <input disabled placeholder="Ask about your design" />
              </div>
            )}
          </main>

          <aside className="panel">
            <div className="tabs">
              {(['Suggestions', 'Code'] as const).map((t) => (
                <button key={t} className={t === tab ? 'on' : ''} onClick={() => setTab(t)}>{t}</button>
              ))}
            </div>
            <div className="scroll">
              {tab === 'Code' ? (
                project.items.length ? project.items.map((i, n) => (
                  <p key={n} className="code"><b>{i.element}</b><small>{i.file}:{i.line}</small></p>
                )) : <p>No elements yet. Run a scan.</p>
              ) : (
                <>
                  <p className="note">Palette and font can be applied. Component suggestions are samples.</p>
                  <h3>Palette</h3>
                  {palettes.map((p, i) => (
                    <button key={p.name} className={i === palette ? 'nav on swatch' : 'nav swatch'} onClick={() => setPalette(i)}>
                      {p.name}<span>{p.colors.map((c) => <i key={c} style={{ background: c }} />)}</span>
                    </button>
                  ))}
                  <h3>Typography</h3>
                  <select value={font} onChange={(e) => setFont(e.target.value)}>
                    {fonts.map((f) => <option key={f}>{f}</option>)}
                  </select>
                  <p className="type" style={{ fontFamily: font, color: palettes[palette].colors[3] }}>Style that speaks for itself. 0123456789</p>
                  <h3>Components</h3>
                  {samples.map((s) => (
                    <div key={s.name} className="item">
                      <label><input type="checkbox" checked={picked.includes(s.name)} onChange={() => toggle(s.name)} /> {s.name}</label>
                      <small>{s.problem}</small>
                      <details>
                        <summary>Why and what changes</summary>
                        <small>{s.reason}</small>
                        <small>Before: {s.before}</small>
                        <small>After: {s.after}</small>
                        <small>Source: sample, design knowledge base not connected</small>
                      </details>
                    </div>
                  ))}
                </>
              )}
            </div>
            <div className="actions">
              {pending ? (
                <>
                  <button disabled={busy} onClick={() => finish(false)}>Roll back</button>
                  <button className="primary" disabled={busy} onClick={() => finish(true)}>Keep changes</button>
                </>
              ) : (
                <button className="primary" disabled={busy} onClick={previewDiff}>Preview diff</button>
              )}
            </div>
          </aside>
        </>
      )}

      <footer>{status}</footer>

      {dialog && project && (
        <div className="overlay">
          <div className="dialog" role="dialog" aria-modal="true">
            {dialog === 'diff' ? (
              <>
                <h2>Planned changes</h2>
                <p>Theme only. Component changes are not applied yet.</p>
                {!changes.length && <p>Nothing to change in tracked CSS files under src.</p>}
                {changes.map((c) => {
                  const old = c.before?.split('\n') ?? []
                  const lines = c.after.split('\n')
                  const extra = c.before !== null && lines[0].startsWith('@import') ? 1 : 0
                  return (
                    <div key={c.file}>
                      <h3>{c.file}</h3>
                      <pre>{lines.map((l, i) => (i < extra ? `+ ${l}\n` : l === old[i - extra] ? '' : `${old[i - extra] === undefined ? '' : `- ${old[i - extra]}\n`}+ ${l}\n`)).join('')}</pre>
                    </div>
                  )
                })}
                <div className="actions">
                  <button onClick={() => setDialog(null)}>Cancel</button>
                  <button className="primary" disabled={!changes.length} onClick={applyTheme}>Apply</button>
                </div>
              </>
            ) : (
              <>
                <h2>Business context</h2>
                {questions.map((q, i) => (
                  <label key={q}>{q}<input value={answers[i] || ''}
                    onChange={(e) => { const a = [...answers]; a[i] = e.target.value; setAnswers(a) }} /></label>
                ))}
                <label>Or import an existing business.md
                  <input type="file" accept=".md" onChange={async (e) => { const f = e.target.files?.[0]; if (f) saveContext(await f.text()) }} />
                </label>
                <div className="actions">
                  <button onClick={() => setDialog(null)}>Cancel</button>
                  <button className="primary" disabled={!answers.some((a) => a?.trim())}
                    onClick={() => saveContext(questions.map((q, i) => `## ${q}\n${answers[i] || ''}`).join('\n\n'))}>Save context</button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
