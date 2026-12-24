# AI-Assisted QA Workflow

This guide keeps Claude Code and ChatGPT usage efficient while preserving test
correctness and evidence quality.

## Keep prompts focused

State the exact goal, files or test command in scope, safety constraints, and
the required output. Ask for concise results. Example:

> Run `HLD-8384-012.spec.ts` (`--project=task-tests`), report only pass/fail/blocked,
> console/API errors, and evidence paths. Do not change application code or data.

## Reuse repository context

- Inspect `git status`, the current branch, the test config, and the relevant
  Page Object before doing work.
- Do not rescan the whole repository after every prompt; reuse the findings from
  the current task.
- Read only the Page Objects, fixtures, tests, and documentation directly
  related to the requested scope.
- Prefer existing helpers and locators over new selectors or duplicate actions.

## Run in small, safe increments

1. Compile or list the targeted test.
2. Run the smallest relevant test file and browser project.
3. Run related read-only suites.
4. Run the complete suite only when the targeted checks are stable and the
   environment can support it.

Separate application assertion failures from browser, network, timeout, or
artifact-process failures. Preserve screenshots, traces, and report paths for
anything that is not a clean pass.

## Avoid unnecessary changes and tool calls

- Do not rewrite working code to make an AI-generated result look different.
- Do not create a new document when an existing README or QA document is the
  correct destination.
- Batch related reads and edits.
- Do not modify backend code, production data, credentials, or unrelated user
  changes.
- Request only the permissions needed for the current task.

## Claude Code context management

- Use `/compact` when the conversation is long but the same task and repository
  context remain valid; keep the current objective, changed files, test command,
  and blockers in the compacted summary.
- Use `/clear` when starting a genuinely separate task or when stale context
  could cause unrelated files or assumptions to be reused.
- After either command, restate only the essential repository path, scope,
  safety constraints, and the next targeted action.

## ChatGPT/Codex workflow

- Keep the repository path and acceptance criteria in the prompt.
- Ask the agent to inspect before editing and to preserve unrelated changes.
- Prefer a targeted test command before a full suite.
- Require actual results and exact blocker messages; never accept a claimed pass
  without a command result or attached evidence.
- Ask for a concise final report with changed files, tests, defects, evidence,
  commit hash, and push status.
