import { useEffect, useMemo, useState } from 'react'
import { articulate } from './engine'
import type { Articulation } from './engine'

declare global {
  interface Window {
    PromptArticulatorNative?: {
      copyText: (text: string) => void
      shareText: (text: string) => void
      checkForUpdates: () => void
    }
  }
}

type SavedPrompt = { id: string; title: string; prompt: string; createdAt: number; task?: string; clarification?: string }
const STORAGE_KEY = 'prompt-articulator.history.v1'
const MAX_REQUEST_LENGTH = 10_000
const MAX_HISTORY = 30
const APK_URL = 'https://github.com/Francois-EF-WebOps/prompt-articulator/releases/latest/download/Prompt-Articulator.apk'

function readHistory(): SavedPrompt[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]')
    if (!Array.isArray(value)) return []
    return value.filter((item): item is SavedPrompt =>
      !!item && typeof item.id === 'string' && typeof item.title === 'string' &&
      typeof item.prompt === 'string' && typeof item.createdAt === 'number' &&
      Number.isFinite(item.createdAt) && (item.task === undefined || typeof item.task === 'string') &&
      (item.clarification === undefined || typeof item.clarification === 'string') &&
      item.title.length <= 120 && item.prompt.length <= MAX_REQUEST_LENGTH * 4 &&
      (item.task === undefined || item.task.length <= MAX_REQUEST_LENGTH) &&
      (item.clarification === undefined || item.clarification.length <= MAX_REQUEST_LENGTH)
    ).slice(0, MAX_HISTORY)
  } catch { return [] }
}

function normaliseRequest(value: string) {
  return value.trim().replace(/\\s+/g, ' ').toLocaleLowerCase()
}

export default function App() {
  const [request, setRequest] = useState('')
  const [clarification, setClarification] = useState('')
  const [history, setHistory] = useState<SavedPrompt[]>(readHistory)
  const [notice, setNotice] = useState('')
  const [storageWarning, setStorageWarning] = useState(false)
  const result: Articulation = useMemo(() => articulate(request, clarification), [request, clarification])
  const prompt = result.prompt

  useEffect(() => {
    if (!notice) return
    const timer = window.setTimeout(() => setNotice(''), 2800)
    return () => window.clearTimeout(timer)
  }, [notice])

  function commitHistory(next: SavedPrompt[]) {
    setHistory(next)
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next.slice(0, MAX_HISTORY)))
      setStorageWarning(false)
      return true
    } catch { setStorageWarning(true); return false }
  }

  async function copyPrompt() {
    if (!prompt) { setNotice('Start with a few words.'); return }
    if (window.PromptArticulatorNative) {
      window.PromptArticulatorNative.copyText(prompt)
      setNotice('Copied. Your structured request is ready.')
      return
    }
    try { await navigator.clipboard.writeText(prompt); setNotice('Copied. Your structured request is ready.') }
    catch { setNotice('Copy is unavailable here. Select the prompt and copy it manually.') }
  }

  async function sharePrompt() {
    if (!prompt) { setNotice('Start with a few words.'); return }
    if (window.PromptArticulatorNative) {
      window.PromptArticulatorNative.shareText(prompt)
      setNotice('Choose an app to share your request.')
      return
    }
    if (navigator.share) {
      try { await navigator.share({ title: 'Prompt Articulator', text: prompt }) }
      catch (error) { if (error instanceof Error && error.name !== 'AbortError') setNotice('Sharing was not completed. Your draft is still here.') }
    } else {
      try { await navigator.clipboard.writeText(prompt); setNotice('Sharing is unavailable, so we copied your request instead.') }
      catch { setNotice('Sharing and copying are unavailable in this browser.') }
    }
  }

  function savePrompt() {
    const task = request.trim()
    if (!task) { setNotice('Start with a few words when you are ready.'); return }
    if (history.some(item => normaliseRequest(item.task ?? item.title) === normaliseRequest(task) && (item.clarification ?? '') === clarification.trim())) {
      setNotice('You have already saved this thought. Find it in Recent drafts.')
      return
    }
    const title = task.replace(/\\s+/g, ' ').slice(0, 54)
    const next = [{ id: crypto.randomUUID(), title, prompt, createdAt: Date.now(), task, clarification: clarification.trim() }, ...history].slice(0, MAX_HISTORY)
    setNotice(commitHistory(next) ? 'Your thought and clarification are saved on this device.' : 'This browser could not save your thought. Copy it before leaving.')
  }

  function loadPrompt(item: SavedPrompt) {
    setRequest(item.task ?? item.prompt)
    setClarification(item.clarification ?? '')
    setNotice('Your draft is back.')
    document.getElementById('request')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }

  function deletePrompt(id: string) {
    const saved = commitHistory(history.filter(item => item.id !== id))
    setNotice(saved ? 'Draft deleted from this browser.' : 'The history view was cleared, but browser storage could not be updated.')
  }

  function clearHistory() {
    if (!window.confirm('Delete all drafts saved in this browser? This cannot be undone.')) return
    setNotice(commitHistory([]) ? 'Your saved drafts have been cleared.' : 'The history view was cleared, but browser storage could not be updated.')
  }

  function clearCurrent() {
    setRequest('')
    setClarification('')
    setNotice('Start again whenever you are ready.')
  }

  return <main className="shell">
    <header className="topbar">
      <a className="brand" href="#top" aria-label="Prompt Articulator home"><span className="brand-mark">P</span><span>Prompt <b>Articulator</b></span></a>
      <div className="topbar-actions">
        {!window.PromptArticulatorNative && <a className="android-link" href={APK_URL}><span aria-hidden="true">↓</span> Get Android app</a>}
        {window.PromptArticulatorNative && <button className="update-check" onClick={() => window.PromptArticulatorNative?.checkForUpdates()}>Check for updates</button>}
        <span className="local-tag"><i /> Local-first</span>
      </div>
    </header>

    <section className="hero" id="top">
      <p className="eyebrow">FROM ROUGH THOUGHT TO CLEAR TASK</p>
      <h1>Think freely.<br/><em>Keep your meaning.</em></h1>
      <p className="intro">Write it your way. Review the proposed prompt, then copy it into the AI app of your choice.</p>
      <p className="hero-note"><span aria-hidden="true">✳</span> No account. No API key. Your drafts stay on this device.</p>
    </section>

    <div className="workspace">
      <section className="panel editor" aria-labelledby="thought-title">
        <div className="section-head"><div><span className="step">01 / YOUR THOUGHT</span><h2 id="thought-title">What are you trying to do?</h2></div><span className="counter">{request.length.toLocaleString()} / {MAX_REQUEST_LENGTH.toLocaleString()}</span></div>
        <label htmlFor="request">Write, dictate or paste your rough thought</label>
        <textarea id="request" className="task-input single-input" value={request} onChange={event => setRequest(event.target.value.slice(0, MAX_REQUEST_LENGTH))} placeholder="Start anywhere. Include what you want, what is happening, and anything that must be respected…" rows={7} maxLength={MAX_REQUEST_LENGTH}/>
        <p className="privacy-note">Private by default · Local analysis · Drafts save only when you choose.</p>
        <div className="actions"><button className="button primary" onClick={savePrompt}>Save draft</button><button className="button secondary" onClick={clearCurrent}>Clear</button></div>
        {storageWarning && <p className="storage-warning" role="status">This browser could not save changes. Your drafts may not remain after you leave.</p>}
      </section>

      <section className="panel output" aria-labelledby="prompt-title">
        <div className="section-head"><div><span className="step">02 / YOUR PROMPT</span><h2 id="prompt-title">A clearer version</h2></div><span className="live-tag"><i/> LIVE</span></div>
        <p className="output-intro">Your original meaning, organised into a prompt you can review and use.</p>
        <div className="prompt-preview" aria-live="polite">{prompt || <span className="placeholder">Your words will appear here as a structured request.</span>}</div>
        <div className="output-actions"><button className="button primary" onClick={copyPrompt}>Copy prompt</button><button className="button share" onClick={sharePrompt}>↗ Share to AI app</button></div>
        <p className="handoff-note">This step uses a local template, not an AI model. The receiving app handles what happens next.</p>
      </section>
    </div>

    {request.trim() && <section className="analysis-card analysis-lower" aria-live="polite">
      <details>
        <summary>Review local analysis</summary>
        <div className="analysis-content">
          <strong>{result.taskLabel}</strong>
          <small>{result.status === 'clarification-recommended' ? 'Clarification may help' : 'Structured draft'} · {result.confidence} confidence</small>
          {result.detectedGoals.length > 0 && <p><b>Possible goals:</b> {result.detectedGoals.join(' · ')}</p>}
          {result.detectedConstraints.length > 0 && <p><b>Detected limits:</b> {result.detectedConstraints.join(' · ')}</p>}
          {result.clarificationQuestions.length > 0 && <div className="question-list"><b>One point may need clarification</b><ul>{result.clarificationQuestions.map(question => <li key={question}>{question}</li>)}</ul></div>}
          <label htmlFor="clarification">Clarification (optional)</label>
          <textarea id="clarification" value={clarification} onChange={event => setClarification(event.target.value.slice(0, MAX_REQUEST_LENGTH))} rows={3} placeholder="Add context only if needed…"/>
        </div>
      </details>
    </section>}

    <section className="learning panel"><details><summary>How the articulator works</summary><p className="learning-intro">It classifies common task patterns, preserves the original thought, detects selected goals and constraints, and recommends clarification when its rules detect ambiguity. It cannot reliably understand every phrase or infer context like a language model.</p><ol className="learning-points"><li>Keep your original thought intact.</li><li>Check the provisional task classification.</li><li>Answer only questions that matter.</li><li>Review the structured prompt before sharing.</li></ol></details></section>

    <section className="history panel">
      <div className="section-head"><div><span className="step">03 / REUSE</span><h2>Recent drafts</h2></div><span className="counter">{history.length} / {MAX_HISTORY}</span></div>
      {history.length ? <div className="history-list">{history.map(item => <article className="history-item" key={item.id}><div><strong>{item.title}</strong><small>{new Date(item.createdAt).toLocaleString()}</small></div><div className="history-actions"><button onClick={() => loadPrompt(item)}>Load</button><button onClick={() => deletePrompt(item.id)} aria-label={`Delete ${item.title}`}>Delete</button></div></article>)}</div> : <p className="empty">Nothing saved yet. Your drafts remain on this device.</p>}
      {history.length > 0 && <button className="clear-history" onClick={clearHistory}>Clear all history</button>}
    </section>
    <footer><span>Prompt Articulator · Local-first prompt shaping</span><span>Local rules · No account · No AI API key · No tracking</span></footer>
    {notice && <div className="toast" role="status">{notice}</div>}
  </main>
}
