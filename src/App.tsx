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

function articulatePrompt(request: string) {
  const cleanRequest = request.trim()
  if (!cleanRequest) return ''
  return [
    'Help me achieve the following request. Treat the text below as the source of truth for what I want:',
    cleanRequest,
    'Work through the request carefully:',
    '- Identify the intended outcome and address the actual request, not a different or broader task.',
    '- Preserve the meaning, priorities, and constraints expressed in the request.',
    '- Do not invent facts, requirements, resources, or user preferences.',
    '- If essential information is missing, ask the smallest number of clear questions before proceeding. Otherwise, state any necessary assumptions.',
    '- Give a clear, useful answer in a format suited to the request, with concrete next steps where relevant.',
    '- Distinguish verified facts from estimates, assumptions, and uncertainty.',
  ].join('\n\n')
}

export default function App() {
  const [request, setRequest] = useState('')
  const [history, setHistory] = useState<SavedPrompt[]>(readHistory)
  const [notice, setNotice] = useState('')
  const prompt = useMemo(() => articulatePrompt(request), [request])

  useEffect(() => { localStorage.setItem(STORAGE_KEY, JSON.stringify(history.slice(0, 30))) }, [history])
  useEffect(() => { if (!notice) return; const timer = window.setTimeout(() => setNotice(''), 2600); return () => window.clearTimeout(timer) }, [notice])

  async function copyPrompt() {
    if (!prompt) { setNotice('Describe what you want to do first'); return }
    try { await navigator.clipboard.writeText(prompt); setNotice('Articulated prompt copied') }
    catch { setNotice('Copy is unavailable in this browser. Select the result and copy it manually.') }
  }
  async function sharePrompt() {
    if (!prompt) { setNotice('Describe what you want to do first'); return }
    if (navigator.share) {
      try { await navigator.share({ title: 'Prompt Articulator', text: prompt }) }
      catch (error) { if (error instanceof Error && error.name !== 'AbortError') setNotice('Sharing was not completed') }
    } else { await copyPrompt(); setNotice('Sharing is not supported here. Prompt copied instead.') }
  }
  function savePrompt() {
    if (!request.trim()) { setNotice('Write or dictate a request before saving'); return }
    const title = request.trim().replace(/\s+/g, ' ').slice(0, 54)
    setHistory(current => [{ id: crypto.randomUUID(), title, prompt, createdAt: Date.now(), task: request }, ...current].slice(0, 30))
    setNotice('Saved on this device')
  }
  function loadPrompt(item: SavedPrompt) {
    setRequest(item.task ?? item.prompt)
    setNotice('Draft loaded')
  }

  return <main className="shell">
    <header className="topbar"><a className="brand" href="#top"><span className="brand-mark">P</span><span>Prompt <b>Articulator</b></span></a><span className="local-tag"><i /> Local-first</span></header>
    <section className="hero" id="top"><p className="eyebrow">ONE THOUGHT. A CLEARER PROMPT.</p><h1>Say what you mean.<br/><em>We shape the prompt.</em></h1><p className="intro">Write or dictate what you want to achieve. Prompt Articulator turns your single input into a clearer prompt you can review, copy, or share with an AI assistant.</p></section>
    <div className="workspace">
      <section className="panel editor">
        <div className="section-head"><div><span className="step">01 / YOUR REQUEST</span><h2>What do you want to do?</h2></div><span className="counter">{request.trim().length} characters</span></div>
        <label htmlFor="request">Write or dictate your request</label>
        <textarea id="request" className="task-input single-input" value={request} onChange={e => setRequest(e.target.value)} placeholder="Describe what you want in your own words. You can type, or tap the microphone on your phone keyboard to dictate…" rows={7}/>
        <p className="privacy-note"><span>◇</span> Use your keyboard's microphone for voice dictation. No separate speech permission is needed. Your draft stays in this browser.</p>
        <div className="actions"><button className="button primary" onClick={savePrompt}>Save draft</button><button className="button secondary" onClick={() => { setRequest(''); setNotice('Input cleared') }}>Clear</button></div>
      </section>
      <section className="panel output">
        <div className="section-head"><div><span className="step">02 / ARTICULATED PROMPT</span><h2>Ready for your AI assistant</h2></div><span className="preview-label">LIVE RESULT</span></div>
        <div className="prompt-preview">{prompt || <span className="placeholder">Your articulated prompt will appear here as you type or dictate your request…</span>}</div>
        <div className="output-actions"><button className="button primary" onClick={copyPrompt}>Copy prompt</button><button className="button share" onClick={sharePrompt}>↗ Share to AI app</button></div>
        <p className="handoff-note">This version is shaped locally using a prompt template; it does not call an AI model. Sharing opens Android's available text-sharing targets. The receiving app must support text sharing.</p>
      </section>
    </div>
    <section className="learning panel" aria-labelledby="learning-title">
      <div className="learning-heading"><span className="step">A QUICK GUIDE</span><h2 id="learning-title">Five ways to get better AI results</h2><p>Use these habits to make your next request clearer.</p></div>
      <ol className="learning-points">
        <li><span>01</span><p>Start with the outcome you want to achieve.</p></li>
        <li><span>02</span><p>Add context that helps the assistant understand your situation.</p></li>
        <li><span>03</span><p>State your limits: budget, time, tools, or location.</p></li>
        <li><span>04</span><p>Describe the result and format you expect.</p></li>
        <li><span>05</span><p>Review the prompt; remove sensitive details before sharing.</p></li>
      </ol>
    </section>
    <section className="history panel"><div className="section-head"><div><span className="step">03 / REUSE</span><h2>Recent drafts</h2></div><span className="counter">{history.length} / 30</span></div>
      {history.length ? <div className="history-list">{history.map(item => <article className="history-item" key={item.id}><div><strong>{item.title}</strong><small>{new Date(item.createdAt).toLocaleString()}</small></div><div className="history-actions"><button onClick={() => loadPrompt(item)}>Load</button><button onClick={() => setHistory(current => current.filter(x => x.id !== item.id))} aria-label={`Delete ${item.title}`}>Delete</button></div></article>)}</div> : <p className="empty">No saved drafts yet. Save a request to keep it on this device.</p>}
      {history.length > 0 && <button className="clear-history" onClick={() => { if (window.confirm('Delete all locally saved drafts?')) setHistory([]) }}>Clear all history</button>}
    </section>
    <footer><span>Prompt Articulator · Early prototype</span><span>No account · No API key · No tracking</span></footer>
    {notice && <div className="toast" role="status">{notice}</div>}
  </main>
}
