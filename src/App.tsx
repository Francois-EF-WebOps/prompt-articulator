import { useEffect, useMemo, useState } from 'react'

type SavedPrompt = { id: string; title: string; prompt: string; createdAt: number; task?: string; context?: string; audience?: string; format?: string; constraints?: string }
const STORAGE_KEY = 'prompt-articulator.history.v1'

function readHistory(): SavedPrompt[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]')
    return Array.isArray(value) ? value.filter((item): item is SavedPrompt =>
      !!item && typeof item.id === 'string' && typeof item.title === 'string' && typeof item.prompt === 'string' && typeof item.createdAt === 'number') : []
  } catch { return [] }
}

function buildPrompt(input: { task: string; context: string; audience: string; format: string; constraints: string }) {
  const lines = [
    `## Objective\n${input.task.trim()}`,
    input.context.trim() ? `## Context\n${input.context.trim()}` : '',
    input.audience.trim() ? `## Audience\n${input.audience.trim()}` : '',
    `## Desired output\n${input.format}`,
    input.constraints.trim() ? `## Constraints and preferences\n${input.constraints.trim()}` : '',
    '## Instructions\n- Identify important missing information before making assumptions.\n- Be accurate; distinguish facts, assumptions and uncertainty.\n- Follow the requested format and constraints.\n- If the task cannot be completed as stated, explain why and propose the smallest useful next step.',
  ].filter(Boolean)
  return lines.join('\n\n')
}

export default function App() {
  const [task, setTask] = useState('')
  const [context, setContext] = useState('')
  const [audience, setAudience] = useState('')
  const [format, setFormat] = useState('A clear, structured answer with actionable steps')
  const [constraints, setConstraints] = useState('')
  const [history, setHistory] = useState<SavedPrompt[]>(readHistory)
  const [notice, setNotice] = useState('')
  const prompt = useMemo(() => buildPrompt({ task, context, audience, format, constraints }), [task, context, audience, format, constraints])
  const quality = [task.trim().length > 12, context.trim().length > 0, audience.trim().length > 0, constraints.trim().length > 0].filter(Boolean).length

  useEffect(() => { localStorage.setItem(STORAGE_KEY, JSON.stringify(history.slice(0, 30))) }, [history])
  useEffect(() => { if (!notice) return; const timer = window.setTimeout(() => setNotice(''), 2600); return () => window.clearTimeout(timer) }, [notice])

  async function copyPrompt() {
    try { await navigator.clipboard.writeText(prompt); setNotice('Prompt copied') }
    catch { setNotice('Copy is unavailable in this browser. Select the prompt and copy it manually.') }
  }
  async function sharePrompt() {
    if (navigator.share) {
      try { await navigator.share({ title: 'Prompt Articulator', text: prompt }) }
      catch (error) { if (error instanceof Error && error.name !== 'AbortError') setNotice('Sharing was not completed') }
    } else { await copyPrompt(); setNotice('Sharing is not supported here. Prompt copied instead.') }
  }
  function savePrompt() {
    if (!task.trim()) { setNotice('Add an objective before saving'); return }
    const title = task.trim().replace(/\s+/g, ' ').slice(0, 54)
    setHistory(current => [{ id: crypto.randomUUID(), title, prompt, createdAt: Date.now(), task, context, audience, format, constraints }, ...current].slice(0, 30))
    setNotice('Saved on this device')
  }
  function loadPrompt(item: SavedPrompt) { setTask(item.task ?? item.title); setContext(item.context ?? ''); setAudience(item.audience ?? ''); setConstraints(item.constraints ?? ''); setFormat(item.format ?? 'A clear, structured answer with actionable steps'); setNotice('Saved prompt loaded. Review and adjust the fields.') }

  return <main className="shell">
    <header className="topbar"><a className="brand" href="#top"><span className="brand-mark">P</span><span>Prompt <b>Articulator</b></span></a><span className="local-tag"><i /> Local-first</span></header>
    <section className="hero" id="top"><p className="eyebrow">THINK CLEARER. ASK BETTER.</p><h1>Turn a rough idea<br/><em>into a useful prompt.</em></h1><p className="intro">Shape what you mean before handing it to an AI assistant. Your drafts stay in this browser.</p></section>
    <div className="workspace">
      <section className="panel editor">
        <div className="section-head"><div><span className="step">01 / ARTICULATE</span><h2>What are you trying to do?</h2></div><span className="counter">{quality}/4 details</span></div>
        <label htmlFor="task">Your objective <span className="required">Required</span></label>
        <textarea id="task" className="task-input" value={task} onChange={e => setTask(e.target.value)} placeholder="I need to compare two ways of doing…" rows={3}/>
        <label htmlFor="context">Background and context <span className="optional">Optional</span></label>
        <textarea id="context" value={context} onChange={e => setContext(e.target.value)} placeholder="What should the AI know before answering?" rows={3}/>
        <div className="two-col"><div><label htmlFor="audience">Who is this for? <span className="optional">Optional</span></label><input id="audience" value={audience} onChange={e => setAudience(e.target.value)} placeholder="e.g. A technical team"/></div><div><label htmlFor="format">Output style</label><select id="format" value={format} onChange={e => setFormat(e.target.value)}><option>A clear, structured answer with actionable steps</option><option>A concise executive summary</option><option>A detailed technical explanation</option><option>A comparison table with trade-offs</option><option>A step-by-step implementation plan</option><option>Ask clarifying questions before answering</option></select></div></div>
        <label htmlFor="constraints">Constraints and preferences <span className="optional">Optional</span></label>
        <textarea id="constraints" value={constraints} onChange={e => setConstraints(e.target.value)} placeholder="Budget, tools, time limits, things to avoid…" rows={2}/>
        <div className="actions"><button className="button primary" onClick={savePrompt}>Save draft</button><button className="button secondary" onClick={() => { setTask(''); setContext(''); setAudience(''); setConstraints(''); setNotice('Fields cleared') }}>Clear</button></div>
        <p className="privacy-note"><span>◇</span> Drafts are stored locally on this device. Nothing is sent to an AI provider.</p>
      </section>
      <section className="panel output">
        <div className="section-head"><div><span className="step">02 / REVIEW</span><h2>Your articulated prompt</h2></div><span className="preview-label">LIVE PREVIEW</span></div>
        <div className="prompt-preview">{task.trim() ? prompt : <span className="placeholder">Your structured prompt will appear here as you fill in the fields…</span>}</div>
        <div className="output-actions"><button className="button primary" onClick={copyPrompt}>Copy prompt</button><button className="button share" onClick={sharePrompt}>↗ Share to AI app</button></div>
        <p className="handoff-note">Sharing opens Android's available share targets. The receiving app must support text sharing. This does not create an automatic agent connection.</p>
      </section>
    </div>
    <section className="history panel"><div className="section-head"><div><span className="step">03 / REUSE</span><h2>Recent drafts</h2></div><span className="counter">{history.length} / 30</span></div>
      {history.length ? <div className="history-list">{history.map(item => <article className="history-item" key={item.id}><div><strong>{item.title}</strong><small>{new Date(item.createdAt).toLocaleString()}</small></div><div className="history-actions"><button onClick={() => loadPrompt(item)}>Load</button><button onClick={() => setHistory(current => current.filter(x => x.id !== item.id))} aria-label={`Delete ${item.title}`}>Delete</button></div></article>)}</div> : <p className="empty">No saved drafts yet. Save a prompt to keep it on this device.</p>}
      {history.length > 0 && <button className="clear-history" onClick={() => { if (window.confirm('Delete all locally saved drafts?')) setHistory([]) }}>Clear all history</button>}
    </section>
    <footer><span>Prompt Articulator · Early prototype</span><span>No account · No API key · No tracking</span></footer>
    {notice && <div className="toast" role="status">{notice}</div>}
  </main>
}
