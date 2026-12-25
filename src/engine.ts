export type TaskType = 'fitness' | 'coding' | 'research' | 'writing' | 'planning' | 'troubleshooting' | 'creative' | 'general'
export type Articulation = {
  original: string
  taskType: TaskType
  taskLabel: string
  confidence: 'high' | 'medium' | 'low'
  detectedGoals: string[]
  detectedConstraints: string[]
  clarificationQuestions: string[]
  clarification: string
  status: 'ready' | 'clarification-recommended'
  prompt: string
}

const patterns: Array<{ type: TaskType; label: string; terms: RegExp }> = [
  { type: 'fitness', label: 'Fitness and wellbeing', terms: /\b(fitness|workout|workouts|exercise|training|gym|running|run program|burnout|recovery|sleep|nutrition|weight loss|strength)\b/i },
  { type: 'troubleshooting', label: 'Troubleshooting', terms: /\b(error|fail(?:ed|ure|ing)?|broken|not working|issue|problem|fix|troubleshoot|diagnos)\b/i },
  { type: 'coding', label: 'Software and technical work', terms: /\b(code|coding|program|software|app|application|bug|api|database|deploy|build|debug|script|repository|github|android)\b/i },
  { type: 'research', label: 'Research and investigation', terms: /\b(research|investigate|evidence|sources|compare|historical|study|analyse|analyze|verify|fact.?check)\b/i },
  { type: 'writing', label: 'Writing and communication', terms: /\b(write|rewrite|draft|email|message|translate|translation|proofread|summari[sz]e|copywriting)\b/i },
  { type: 'planning', label: 'Planning and execution', terms: /\b(plan|planning|roadmap|schedule|organise|organize|steps|strategy|programme|program)\b/i },
  { type: 'creative', label: 'Creative production', terms: /\b(song|music|track|lyrics|video|image|design|story|character|creative|artwork)\b/i },
]

const goalTerms: Array<{ label: string; terms: RegExp }> = [
  { label: 'fitness or physical training', terms: /\b(fitness|workout|exercise|training|gym|running|strength|weight loss)\b/i },
  { label: 'burnout or recovery', terms: /\b(burnout|exhaustion|overwhelm|recovery|stress|fatigue)\b/i },
  { label: 'career or employment', terms: /\b(job|career|employment|work|interview|cv|resume)\b/i },
  { label: 'business or income', terms: /\b(business|sell|sales|income|revenue|customer|client|store|shop)\b/i },
  { label: 'research or evidence', terms: /\b(research|investigate|evidence|sources|historical|study)\b/i },
  { label: 'software delivery', terms: /\b(app|application|software|code|repository|deploy|build|api)\b/i },
]

const constraintPatterns = [
  /\b(?:under|below|less than|maximum|max)\s+[^,.;\n]{1,50}/gi,
  /\b(?:within|in the next|by)\s+\d+\s*(?:hours?|days?|weeks?|months?)\b/gi,
  /\b(?:budget|cost|price)\s*(?:of|:)?\s*[$€£฿]?\s*\d[\d,.]*/gi,
  /\b(?:free|offline|on-device|android|iphone|no subscription|no api key|no account)\b/gi,
  /\b(?:must|must not|don't|do not|without|only)\s+[^,.;\n]{2,70}/gi,
]

function unique(values: string[]) {
  return [...new Set(values.map(value => value.trim()).filter(Boolean))]
}
function detectGoals(text: string) {
  return goalTerms.filter(item => item.terms.test(text)).map(item => item.label)
}
function detectConstraints(text: string) {
  return unique(constraintPatterns.flatMap(pattern => text.match(pattern) ?? []))
}
function detectQuestions(text: string, taskType: TaskType, goals: string[]) {
  const questions: string[] = []
  const hasFitness = goals.includes('fitness or physical training')
  const hasBurnout = goals.includes('burnout or recovery')
  if (hasFitness && hasBurnout) {
    questions.push('How should fitness and burnout/recovery relate: one combined programme, two separate plans, or a fitness plan adapted around recovery?')
  } else if (taskType === 'fitness' && !/\b(goal|aim|target|improve|build|lose|gain|train for)\b/i.test(text)) {
    questions.push('What is the main outcome you want from the fitness or wellbeing programme?')
  }
  if (taskType === 'coding' && !/\b(build|create|fix|change|implement|debug|review|deploy)\b/i.test(text)) {
    questions.push('What action should be taken on the software or technical item?')
  }
  if (taskType === 'research' && !/\b(compare|investigate|establish|identify|trace|verify|explain|document)\b/i.test(text)) {
    questions.push('What specific question should the research answer?')
  }
  if (taskType === 'planning' && !/\b(goal|outcome|deliver|complete|achieve)\b/i.test(text)) {
    questions.push('What concrete outcome should this plan achieve?')
  }
  if (taskType === 'general' && text.split(/\s+/).length < 7) {
    questions.push('What would a useful result look like?')
  }
  return unique(questions).slice(0, 2)
}
function taskGuidance(taskType: TaskType) {
  const guidance: Record<TaskType, string> = {
    fitness: 'Treat health, training capacity, recovery and safety as relevant constraints. Do not prescribe an intense programme without establishing the user’s goals, current baseline, limitations and recovery needs. Distinguish general information from medical advice.',
    coding: 'Clarify expected behaviour, current behaviour, environment and acceptance criteria. Inspect existing code before proposing changes. Preserve working behaviour and avoid unrelated rewrites.',
    research: 'Separate primary evidence, secondary sources, disputed claims and inference. Cite sources, state uncertainty and do not present absence of evidence as proof.',
    writing: 'Preserve the author’s meaning, intended audience and tone. Do not add facts, commitments or claims that were not supplied.',
    planning: 'Turn the stated outcome into sequenced actions, dependencies, realistic milestones and explicit assumptions. Prioritise the next actionable step.',
    troubleshooting: 'Establish symptoms, environment, reproduction steps and recent changes. Separate confirmed causes from hypotheses; propose reversible checks before risky changes.',
    creative: 'Preserve the supplied creative direction, identity and constraints throughout the entire output. Check consistency from beginning to end, not only the opening.',
    general: 'First establish the requested outcome and the kind of help required. Do not force the request into a category that does not fit.',
  }
  return guidance[taskType]
}

export function articulate(request: string, clarification = ''): Articulation {
  const original = request.trim()
  const clarificationText = clarification.trim()
  if (!original) return { original, taskType: 'general', taskLabel: 'General request', confidence: 'low', detectedGoals: [], detectedConstraints: [], clarificationQuestions: [], clarification: clarificationText, status: 'ready', prompt: '' }

  const matches = patterns.filter(item => item.terms.test(original))
  const distinctTypes = unique(matches.map(item => item.type))
  const selected = matches.find(item => item.type === 'troubleshooting') ?? matches[0]
  const taskType = selected?.type ?? 'general'
  const goals = detectGoals(original)
  const constraints = detectConstraints(original)
  const questions = detectQuestions(original, taskType, goals)
  const confidence = distinctTypes.length > 1 ? 'medium' : selected ? 'medium' : 'low'
  const status = questions.length && !clarificationText ? 'clarification-recommended' : 'ready'

  const sections = [
    'Help me accomplish the request below. Treat my original wording as the source of truth.',
    '## Original request',
    original,
    clarificationText ? '## User clarification\n' + clarificationText : '',
    '## Working interpretation',
    'The request appears to concern: ' + (selected?.label ?? 'a task that needs to be identified') + '. This is a provisional classification, not a confirmed fact.',
    goals.length ? 'Potential goals detected from the wording: ' + goals.join('; ') + '.' : '',
    constraints.length ? 'Constraints explicitly detected in the wording: ' + constraints.join('; ') + '.' : 'No explicit constraints were confidently detected. Do not assume that none exist.',
    questions.length && !clarificationText ? '## Clarify before committing\n' + questions.map(question => '- ' + question).join('\n') : '',
    '## Instructions',
    '- Preserve the user’s intended outcome, priorities, wording and stated limits.',
    '- Distinguish what the user explicitly stated from interpretations and assumptions.',
    '- Do not silently correct uncertain terms or resolve ambiguity by guessing.',
    '- Ask only the smallest number of questions that materially affect the answer.',
    '- Do not invent facts, resources, preferences, deadlines or commitments.',
    '- If information is missing but not essential, proceed with clearly labelled assumptions and explain how they affect the result.',
    '- Provide a practical response appropriate to the task, including concrete next steps where useful.',
    '## Task-specific quality requirements',
    taskGuidance(taskType),
    '## Final validation',
    'Before answering, check that the proposed response still addresses the original request and has not dropped or changed any stated constraint.',
  ].filter(Boolean)

  return { original, taskType, taskLabel: selected?.label ?? 'General request', confidence, detectedGoals: goals, detectedConstraints: constraints, clarificationQuestions: questions, clarification: clarificationText, status, prompt: sections.join('\n\n') }
}
