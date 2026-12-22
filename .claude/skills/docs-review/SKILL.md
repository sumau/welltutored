---
name: docs-review
description: Check docs for statements the code no longer supports and for contradictions between docs.
disable-model-invocation: true
argument-hint: "[doc paths]"
---

# Docs Review

Call the Skill tool for "technical-documentation:technical-documentation". If
it isn't available, stop and point to "Claude Code skills" in
`CONTRIBUTING.md`, which says how to install it.

Audit the docs named in the arguments, or ask which if there are none. Judge
correctness only, and report without editing. From that skill, use only its
fact-checking: read each doc cold, then check every command, flag, parameter
and behavior against the code. Skip its scoring, its style rules and its audit
output format. Then do the cross-check and use the output format below.

## Cross-check the other docs

For each rule, instruction, or behavior the doc states, search the project's
other docs for the same subject: its key terms, its glossary words, the files
it names.

- A disagreement between two docs is a blocking finding even when the code
  can't say which is right: quote both sides and ask which is correct.
- Agreement between docs is not evidence: a statement the other docs repeat
  still needs its check against the code.

## Output

One block per doc. A location is the heading path plus the line number.

```
# Facts Audit: [path]
**Shippable:** yes | no   **Checked:** [N statements; M checked against other docs]
**Findings:**
| # | Location | Kind (wrong | contradiction | unverifiable) | Statement, quoted | Evidence (file:line) | Suggested |
```

Any finding makes the doc not shippable. With none, write "none" in place of
the table.

## Source

Builds on `technical-documentation` from
[wondelai/skills](https://github.com/wondelai/skills), at the commit pinned in
`.claude/settings.json`. When upgrading that commit, check that its
fact-checking step is still there.
