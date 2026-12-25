# Articulation engine

## Purpose

The engine turns a rough user thought into a reviewable task brief while preserving the original wording. It is deterministic and runs locally. It is not a language model and must not claim to understand intent with human-level reliability.

## Processing stages

1. Preserve the trimmed original request verbatim.
2. Apply transparent keyword/rule patterns to suggest a task category.
3. Detect a limited set of goal concepts and explicit constraint phrases.
4. Recommend clarification for selected high-impact ambiguity patterns.
5. Add task-specific quality instructions to a structured prompt.
6. Keep any user-supplied clarification separate from the original thought.

## Supported categories

- Fitness and wellbeing
- Software and technical work
- Research and investigation
- Writing and communication
- Planning and execution
- Troubleshooting
- Creative production
- General / unclassified

## Safety and correctness boundaries

- Classification is provisional. It must never be presented as a confirmed interpretation.
- Original wording remains in the output.
- A missing constraint is not evidence that no constraint exists.
- The engine does not silently correct spelling, expand abbreviations, or infer personal facts.
- Rule-based goal and constraint detection is intentionally narrow and can miss synonyms, negation, sarcasm, multilingual expressions and context.
- Clarification is recommended only for selected patterns. The absence of a question does not prove that the request is unambiguous.
- The user reviews the generated prompt before sharing it with another application.

## Regression tests

Run:

```sh
npm test
npm run build
```

The test suite covers empty input, preservation of original wording, fitness/burnout ambiguity, clarification, constraints, and task-specific guidance for software, research, writing, troubleshooting and creative work.

## Next quality gate

Before adding a provider-backed semantic mode, build a reviewed benchmark from real user examples. Record the original input, intended interpretation, acceptable clarification, forbidden assumptions and expected output properties. Do not put private customer text into a public test corpus without explicit permission and redaction.

## Feedback governance

Every user-reported issue should retain its original statement, source, affected workflow, impact, reproducibility, decision, rationale and release reference. Group duplicate reports into themes without treating duplicate posts as independent users. Publish whether feedback was accepted, deferred or declined and why. Never collect drafts or keystrokes silently.
