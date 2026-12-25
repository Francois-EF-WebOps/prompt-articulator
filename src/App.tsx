import { useEffect, useMemo, useState } from 'react'

declare global {
  interface Window {
    PromptArticulatorNative?: {
      copyText: (text: string) => void
      shareText: (text: string) => void
    }
  }
}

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
  const cleanRequest = request.trim()
  if (!cleanRequest) return ''
  return [
    'Help me with the request below. Treat my words as the source of truth for what I want:',
    cleanRequest,
    'Please:',
    '- Focus on the outcome I am asking for, not a different or broader task.',
    '- Keep my meaning, priorities, and stated limits.',
    '- Do not invent facts, requirements, resources, or preferences.',
    '- If something essential is unclear, ask me the smallest number of useful questions. Otherwise, state any assumptions.',
    '- Give me a clear, practical response in a format that suits my request.',
    '- Distinguish verified facts from estimates, assumptions, and uncertainty.',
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
    if (window.PromptArticulatorNative) {
      window.PromptArticulatorNative.copyText(prompt)
      setNotice('Copied. Your prompt is ready to use.')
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
    if (window.PromptArticulatorNative) {
      window.PromptArticulatorNative.shareText(prompt)
      setNotice('Choose an app to share your prompt.')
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

    {!window.PromptArticulatorNative && <section className="download-card" aria-labelledby="download-title">
      <div className="download-copy">
        <span className="step">TAKE IT WITH YOU</span>
        <h2 id="download-title">Use Prompt Articulator on Android</h2>
        <p>Install the standalone app and keep articulating prompts offline. Your drafts stay on this device.</p>
        <small>Android APK · Free · No account or AI API key required</small>
      </div>
      <a className="button download-button" href="https://github.com/Francois-EF-WebOps/prompt-articulator/releases/latest/download/Prompt-Articulator.apk">
        <span aria-hidden="true">↓</span> Download for Android
      </a>
    </section>}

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
          <div><span className="step">02 / YOUR PROMPT</span><h2>Here is a structured version</h2></div>
          <span className="preview-label">LIVE RESULT</span>
        </div>
        <p className="companion-message">{prompt ? 'I have kept your original words and added a little structure. Read through it and make sure it still says what you mean.' : 'When you are ready, your prompt will take shape here. You stay in control of every word.'}</p>
        <div className="prompt-preview">{prompt || <span className="placeholder">Your words will appear here as a prompt you can review before sharing.</span>}</div>
        <div className="output-actions">
          <button className="button primary" onClick={copyPrompt}>Copy prompt</button>
          <button className="button share" onClick={sharePrompt}>↗ Share to AI app</button>
        </div>
        <p className="handoff-note">This step uses a local template, not an AI model. Sharing sends the text to the app you choose. The receiving app handles what happens next.</p>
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
