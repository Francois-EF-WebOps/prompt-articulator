import test from 'node:test'
import assert from 'node:assert/strict'
import { articulate } from '../src/engine.ts'

test('empty input produces no prompt', () => assert.equal(articulate('').prompt, ''))

test('original wording is preserved in the generated request', () => {
  const input = 'Run program for fitness and burnout'
  const result = articulate(input)
  assert.ok(result.prompt.includes(input))
  assert.equal(result.original, input)
})

test('fitness and burnout are detected as potentially related but ambiguous goals', () => {
  const result = articulate('Run program for fitness and burnout')
  assert.equal(result.taskType, 'fitness')
  assert.ok(result.detectedGoals.includes('fitness or physical training'))
  assert.ok(result.detectedGoals.includes('burnout or recovery'))
  assert.equal(result.status, 'clarification-recommended')
  assert.match(result.clarificationQuestions[0], /How should fitness and burnout/i)
})

test('a supplied clarification is included and resolves the clarification gate', () => {
  const result = articulate('Run program for fitness and burnout', 'One combined programme that prioritises recovery.')
  assert.equal(result.status, 'ready')
  assert.ok(result.prompt.includes('One combined programme that prioritises recovery.'))
})

test('explicit constraints are surfaced without replacing the original', () => {
  const input = 'Create an offline Android app with no subscription and a budget under 500 baht'
  const result = articulate(input)
  assert.ok(result.detectedConstraints.some(item => /offline/i.test(item)))
  assert.ok(result.detectedConstraints.some(item => /under 500 baht/i.test(item)))
  assert.ok(result.prompt.includes(input))
})

test('software requests receive technical acceptance guidance', () => {
  const result = articulate('Implement a new Android app with an offline first screen')
  assert.equal(result.taskType, 'coding')
  assert.match(result.prompt, /acceptance criteria/i)
})

test('research requests receive evidence-quality guidance', () => {
  const result = articulate('Research the maritime history and verify the sources')
  assert.equal(result.taskType, 'research')
  assert.match(result.prompt, /primary evidence/i)
})

test('writing requests preserve audience and tone', () => {
  const result = articulate('Rewrite this email in a concise professional tone')
  assert.equal(result.taskType, 'writing')
  assert.match(result.prompt, /audience and tone/i)
})

test('troubleshooting requests separate causes from hypotheses', () => {
  const result = articulate('My deployment is failing. Help me troubleshoot the error.')
  assert.equal(result.taskType, 'troubleshooting')
  assert.match(result.prompt, /hypotheses/i)
})

test('creative requests check consistency throughout the output', () => {
  const result = articulate('Help me produce a song and keep its musical identity consistent')
  assert.equal(result.taskType, 'creative')
  assert.match(result.prompt, /beginning to end/i)
})

test('short unclassified requests recommend a useful outcome clarification', () => {
  const result = articulate('Help me')
  assert.equal(result.taskType, 'general')
  assert.equal(result.status, 'clarification-recommended')
  assert.match(result.clarificationQuestions[0], /useful result/i)
})

test('the engine does not silently correct spelling or invent missing constraints', () => {
  const input = 'I need a programe for fitnes'
  const result = articulate(input)
  assert.ok(result.prompt.includes(input))
  assert.doesNotMatch(result.prompt, /corrected request:/i)
  assert.deepEqual(result.detectedConstraints, [])
})
