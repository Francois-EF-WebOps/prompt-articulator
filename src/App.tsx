import { useEffect, useMemo, useState } from 'react'

type SavedPrompt = { id: string; title: string; prompt: string; createdAt: number; task?: string }
const STORAGE_KEY = 'prompt-articulator.history.v1'
const MAX_REQUEST_LENGTH = 10_000
const MAX_HISTORY = 30

function readHistory(): SavedPrompt[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]')
    if (!Array.isArray(value)) return []
    return value.filter((item): item is SavedPrompt =>
      !!item &&
      typeof item.id === 'string' &&
      typeof item.title === 'string' &&
      typeof item.prompt === 'string' &&
      typeof item.createdAt === 'number' &&
      Number.isFinite(item.createdAt) &&
      (item.task === undefined || typeof item.task === 'string') &&
      item.title.length <= 120 &&
      item.prompt.length <= MAX_REQUEST_LENGTH * 2 &&
      (item.task === undefined || item.task.length <= MAX_REQUEST_LENGTH)
    ).slice(0, MAX_HISTORY)
  } catch {
    return []
  }
}

function articulatePrompt(request: string) {
  const originalRequest = request.trim()
  if (!originalRequest) return ''
  return [
    'Help me with the request below. The original wording is the source of truth. Do not silently replace, correct, or reinterpret it:',
    'ORIGINAL WORDS:',
    originalRequest,
    'CLARITY BEFORE ANSWERING:',
    '- Keep the original wording visible and preserve its meaning, priorities, and stated limits.',
    '- If spelling, grammar, phrasing, or voice-dictation errors may obscure the meaning, provide a separate, clearly labelled suggested clarification.',
    '- Treat any clarification as a proposal, not as a replacement for the original words.',
    '- If there is one highly likely interpretation and the correction does not change the substance, state it briefly and proceed.',
    '- If multiple meanings are plausible, or a correction could materially change the request, ask the smallest number of useful confirmation questions before acting.',
    '- Never invent facts, requirements, resources, or preferences to make the request sound clearer.',
    'THEN RESPOND:',
    '- Address the intended outcome, not a different or broader task.',
    '- Give a clear, practical response in a format suited to the request.',
    '- Distinguish verified facts from estimates, assumptions, and uncertainty.',
    '- Keep the clarification and the answer separate so the user can review what was inferred.',
  ].join('\n\n')
}

function normaliseRequest(value: string) {
  return value.trim().replace(/\s+/g, ' ').toLocaleLowerCase()
}

export default function App() {
  const [request, setRequest] = useState('')
  const [history, setHistory] = useState<SavedPrompt[]>(readHistory)
  const [notice, setNotice] = useState('')
  const [storageWarning, setStorageWarning] = useState(false)
  const prompt = useMemo(() => articulatePrompt(request), [request])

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
    } catch {
      setStorageWarning(true)
      return false
    }
  }

  async function copyPrompt() {
    if (!prompt) {
      setNotice('Start with a few words. We can shape them together.')
      return
    }
    try {
      await navigator.clipboard.writeText(prompt)
      setNotice('Copied. Your prompt is ready to use.')
    } catch {
      setNotice('Copy is unavailable here. Select the prompt and copy it manually.')
    }
  }

  async function sharePrompt() {
    if (!prompt) {
      setNotice('Start with a few words. We can shape them together.')
      return
    }
    if (navigator.share) {
      try {
        await navigator.share({ title: 'Prompt Articulator', text: prompt })
        setNotice('Your prompt was handed to the sharing options.')
      } catch (error) {
        if (error instanceof Error && error.name !== 'AbortError') setNotice('Sharing was not completed. Your draft is still here.')
      }
    } else {
      try {
        await navigator.clipboard.writeText(prompt)
        setNotice('Sharing is not available here, so we copied your prompt instead.')
      } catch {
        setNotice('Sharing and copying are unavailable in this browser.')
      }
    }
  }

  function savePrompt() {
    const task = request.trim()
    if (!task) {
      setNotice('Whenever you are ready, start with a few words.')
      return
    }
    const duplicate = history.some(item => normaliseRequest(item.task ?? item.title) === normaliseRequest(task))
    if (duplicate) {
      setNotice('You have already saved this idea. You can find it in Recent drafts.')
      return
    }
    const title = task.replace(/\s+/g, ' ').slice(0, 54)
    const next = [{ id: crypto.randomUUID(), title, prompt, createdAt: Date.now(), task }, ...history].slice(0, MAX_HISTORY)
    const saved = commitHistory(next)
    setNotice(saved ? 'Your idea is saved on this device.' : 'This browser could not save your idea. Keep a copy before leaving.')
  }

  function loadPrompt(item: SavedPrompt) {
    setRequest(item.task ?? item.prompt)
    setNotice('Your draft is back. You can keep shaping it.')
  }

  function deletePrompt(id: string) {
    const next = history.filter(item => item.id !== id)
    const saved = commitHistory(next)
    setNotice(saved ? 'Draft deleted from this browser.' : 'The draft was removed from this view, but browser storage could not be updated.')
  }

  function clearHistory() {
    if (!window.confirm('Delete all drafts saved in this browser? This cannot be undone.')) return
    const saved = commitHistory([])
    setNotice(saved ? 'Your saved drafts have been cleared.' : 'The history view was cleared, but browser storage could not be updated.')
  }

  return <main className="shell">
    <header className="topbar">
      <a className="brand" href="#top"><span className="brand-mark">P</span><span>Prompt <b>Articulator</b></span></a>
      <span className="local-tag"><i /> Local-first</span>
    </header>

    <section className="hero" id="top">
      <p className="eyebrow">ONE THOUGHT. A CLEARER PROMPT.</p>
      <h1>Think freely.<br/><em>Express clearly.</em></h1>
      <p className="intro">You do not need perfect words to get started. Tell us what is on your mind. We will help you organise it into a prompt you can review, copy, or share with an AI assistant.</p>
    </section>

    <div className="workspace">
      <section className="panel editor">
        <div className="section-head">
          <div><span className="step">01 / YOUR THOUGHT</span><h2>What is on your mind?</h2></div>
          <span className="counter">{request.length.toLocaleString()} / {MAX_REQUEST_LENGTH.toLocaleString()}</span>
        </div>
        <label htmlFor="request">Start anywhere. A few words are enough.</label>
        <textarea
          id="request"
          className="task-input single-input"
          value={request}
          onChange={event => setRequest(event.target.value.slice(0, MAX_REQUEST_LENGTH))}
          placeholder="Write what you are thinking, what you want to do, or where you feel stuck. You can type or use your phone keyboard's microphone…"
          rows={7}
          maxLength={MAX_REQUEST_LENGTH}
          aria-describedby="input-help privacy-note"
        />
        <p className="input-help" id="input-help">No need to get it perfect. You can add details later.</p>
        <p className="privacy-note" id="privacy-note"><span>◇</span> Your text is kept in this browser when you save a draft. Voice dictation is handled by your keyboard and may use its own online service.</p>
        <div className="actions">
          <button className="button primary" onClick={savePrompt}>Save draft</button>
          <button className="button secondary" onClick={() => { setRequest(''); setNotice('Start again whenever you are ready.') }}>Clear</button>
        </div>
        {storageWarning && <p className="storage-warning" role="status">This browser could not save changes. Your drafts may not remain after you leave.</p>}
      </section>

      <section className="panel output">
        <div className="section-head">
          <div><span className="step">02 / YOUR PROMPT</span><h2>Original words + clearer meaning</h2></div>
          <span className="preview-label">LIVE RESULT</span>
        </div>
        <p className="companion-message">{prompt ? 'Your original words stay intact. The AI you share with is asked to suggest a clearer reading separately, and to check with you if the meaning is uncertain.' : 'When you are ready, your prompt will take shape here. You stay in control of every word.'}</p>
        <div className="prompt-preview">{prompt || <span className="placeholder">Your words will appear here as a prompt you can review before sharing.</span>}</div>
        <div className="output-actions">
          <button className="button primary" onClick={copyPrompt}>Copy prompt</button>
          <button className="button share" onClick={sharePrompt}>↗ Share to AI app</button>
        </div>
        <p className="handoff-note">This step uses a local template, not an AI model. It carries your original words and asks the receiving AI to keep any suggested clarification separate. Sharing sends the text to the app you choose.</p>
      </section>
    </div>

    <section className="learning panel">
      <details>
        <summary>A small tip for your next request</summary>
        <p className="learning-intro">You can add detail whenever it feels useful. These simple reminders may help:</p>
        <ol className="learning-points">
          <li>Start with what you want to achieve.</li>
          <li>Add context that helps explain your situation.</li>
          <li>Mention important limits, such as time or budget.</li>
          <li>Say what kind of result would help you.</li>
          <li>Review your words before sharing.</li>
        </ol>
      </details>
    </section>

    <section className="history panel">
      <div className="section-head"><div><span className="step">03 / REUSE</span><h2>Recent drafts</h2></div><span className="counter">{history.length} / {MAX_HISTORY}</span></div>
      {history.length ? <div className="history-list">{history.map(item => <article className="history-item" key={item.id}>
        <div><strong>{item.title}</strong><small>{new Date(item.createdAt).toLocaleString()}</small></div>
        <div className="history-actions"><button onClick={() => loadPrompt(item)}>Load</button><button onClick={() => deletePrompt(item.id)} aria-label={`Delete ${item.title}`}>Delete</button></div>
      </article>)}</div> : <p className="empty">Nothing saved yet. When you save an idea, you can come back to it here.</p>}
      {history.length > 0 && <button className="clear-history" onClick={clearHistory}>Clear all history</button>}
    </section>

    <footer><span>Prompt Articulator · Early prototype</span><span>No account · No API key · No tracking</span></footer>
    {notice && <div className="toast" role="status">{notice}</div>}
  </main>
}
