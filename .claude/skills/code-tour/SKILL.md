---
name: code-tour
description: Guided tour of how this codebase is arranged and why. Use when the user asks why code lives where it does, what a folder, layer or term means, or how a request or change flows through the files.
argument-hint: "[a question, a user action, a file, or a pull request]"
---

# Code Tour

Teach the **structure**: what each part is for, why it sits where it does, and
how the parts connect. The goal is a reader who can review and debug code they
didn't write. You write any code; their work is to question and predict.

## 1. Pick the tour

Take the one that fits what the user gave you. With nothing given, offer two or
three real user actions to trace.

| Given | Tour |
| --- | --- |
| A "why" or "what is" question | **Answer**: the reason, then the wider pattern it belongs to |
| A user action, such as "a visitor sends an enquiry" | **Trace**: follow it through every file it touches, there and back |
| A file or folder | **Place**: what it owns, who calls it, what it calls, and what belongs elsewhere |
| Two versions of the same thing | **Compare**: sort each difference into language, library, or choice |
| A diff or pull request | **Review**: what changed at each layer, then invite them to challenge anything odd |

## 2. Read before explaining

Open every file the tour names, and search `docs/adr/` and
`docs/architecture.md` for the recorded reason. Done when each stop on the tour
has a file you have read, and each "why" is labelled as one of:

- **Recorded**: an ADR, doc, issue or comment gives it. Link it.
- **Forced**: the language or a library requires it.
- **Inferred**: your best reading. Say so.

If the reason is that somebody picked one of several fine options, or that the
code is inconsistent, say that.

## 3. Give the tour

- Start with a one or two sentence answer, then the evidence.
- Use one real example from the code all the way through, with the names in
  `GLOSSARY.md`.
- Explain a technical term the first time it appears. Flag a word that has
  another meaning nearby, as "service" does in Compose.
- Show relationships as a small table or an arrow diagram. Quote only the few
  lines of code that carry the point.
- Keep each reply to one idea. A long trace goes a few stops at a time.

## 4. Check it landed

End with one **prediction** about code they haven't seen, which the structure
just explained should let them answer: "where would the rule that a price can't
be negative go?" Then wait for their answer.

Compare the answer with the real code. When it differs, find what made it
reasonable before correcting it: sometimes their arrangement is the better one,
and that is worth an issue. When they'd rather move on, move on.
