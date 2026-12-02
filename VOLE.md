# Claude Code: Steps, Diagrams, and Workflow

A generic, practical checklist for using Claude Code. The diagrams use Mermaid
and render in GitHub and other Markdown viewers that support Mermaid.

Claude Code commands, permission modes, and model names can change by version.
If an option described here is unavailable, check the installed version's help
and use the equivalent supported setting.

## Overview: the agentic loop

Give Claude a goal. It gathers context, acts, and verifies until the check
passes; you review the result and decide what happens next.

```mermaid
flowchart LR
    A["You: give a goal / prompt"] --> B["Gather context<br/>(files, search, connectors)"]
    B --> C["Take action<br/>(edit files, run commands)"]
    C --> D{"Verify<br/>(tests, visual check, script)"}
    D -- "Fails" --> B
    D -- "Passes" --> E["Summary back to you"]
    E --> F["You review and decide"]
    X["Esc = interrupt at any time"] -.-> C
```

## End-to-end workflow: from task to merged change

```mermaid
flowchart TD
    S1["1. Open project<br/>(under version control)"] --> S2["2. Choose permission mode<br/>and model / effort"]
    S2 --> S3{"New to the code base<br/>or risky change?"}
    S3 -- "Yes" --> P["Plan mode:<br/>review and adjust the plan"]
    S3 -- "No" --> W["Write precise prompt"]
    P --> W
    W --> L["Claude runs the loop<br/>(gather - act - verify)"]
    L --> R["Review the diff"]
    R --> Q{"Happy with result?"}
    Q -- "No" --> U["Refine prompt or /rewind"]
    U --> L
    Q -- "Yes" --> C["Commit"]
    C --> PR["Open draft pull request"]
    PR --> M["You review and merge"]
    M --> CL["/clear before next task"]
```

## A. Set up your session

1. Open Claude Code in the project folder. Use the desktop app, terminal, or
   IDE extension.
2. Make sure the project is under version control, such as Git.
3. Use **Shift+Tab** to choose a permission mode: Manual, Accept edits, Plan,
   or Auto.
4. Start in **Plan mode** while learning the workflow; move to **Auto mode**
   only when you trust the safeguards.
5. Pick a model for the task: Haiku for simple work, Sonnet for everyday work,
   Opus for complex reasoning, or Fable for the hardest tasks when available.
6. Choose an effort level. Medium or high suits many tasks; try a stronger
   model before raising effort to extra high or maximum.

### Permission modes at a glance

| Mode | Typical behavior |
| --- | --- |
| Manual | Read and search; ask before edits or commands. |
| Accept edits | Edit files; ask before most commands. |
| Plan | Explore and prepare a plan without editing until approval. |
| Auto | Perform actions judged safe; block or flag risky actions. |

```mermaid
flowchart LR
    M1["Manual<br/>asks before edits<br/>and commands"] --> M2["Accept edits<br/>edits files,<br/>asks for commands"]
    M2 --> M3["Plan<br/>no edits until<br/>plan approved"]
    M3 --> M4["Auto<br/>safe actions run,<br/>risky ones blocked"]
```

More control is generally on the left and more autonomy on the right. Plan mode
is a review step, not simply another rung on the permission ladder.

### Model choice

```mermaid
flowchart TD
    T{"How hard is the task?"}
    T -- "Simple, well defined" --> H["Haiku<br/>fast and economical"]
    T -- "Everyday work" --> SN["Sonnet<br/>balanced"]
    T -- "Complex reasoning or features" --> O["Opus"]
    T -- "Hardest, longest tasks" --> F["Fable<br/>when available"]
```

Model availability and naming may change over time.

## B. Give Claude project context

1. Run `/init` to draft a `CLAUDE.md` file from the code base.
2. Remove information Claude can discover on its own, such as the language,
   folder layout, and general principles.
3. Keep short, specific rules and gotchas: formatting rules, data conventions,
   and things that must not be done.
4. Write commands exactly, such as "run the test command before committing,"
   rather than using vague instructions.
5. Move rarely needed instructions out of `CLAUDE.md` and into skills.
6. Add nested `CLAUDE.md` files for area-specific rules when needed.
7. Review instructions regularly for outdated or conflicting guidance. Use
   `/doctor` for a prompt audit where supported; otherwise run an instruction
   audit with an appropriate prompt or tool.

### What loads into context

```mermaid
flowchart TD
    subgraph Start["Loaded at session start"]
        A1["System prompt"]
        A2["Tool definitions"]
        A3["Environment information"]
        A4["CLAUDE.md files<br/>(managed, personal, project)"]
        A5["Skill descriptions and<br/>connector tool names"]
    end
    subgraph Grow["Added as you work"]
        B1["Files Claude reads"]
        B2["Command and test output"]
        B3["Messages"]
    end
    Start --> CW["Context window"]
    Grow --> CW
    N["Nested CLAUDE.md loads only when<br/>Claude works in that folder"] -.-> CW
```

## C. Write the prompt

1. State the **symptom** or goal.
2. Describe what a **correct result** looks like.
3. Point to relevant files with `@filename` if known.
4. Say **how to verify** the result: tests, a visual check, or a script.
5. Send the prompt and let Claude gather, act, and verify.
6. Press **Esc** if Claude heads in the wrong direction, then add context or
   revise the prompt.

```mermaid
flowchart LR
    G["Goal / symptom"] --> P["Precise prompt"]
    E["Expected result"] --> P
    F["Files (@file)"] --> P
    V["How to verify"] --> P
    P --> OK["Clear task and success criteria"]
```

## D. Plan before risky changes

1. Switch to Plan mode.
2. Describe the feature or change.
3. Read the proposed plan.
4. Ask for adjustments until the plan matches your intent.
5. Approve the plan, with or without per-edit confirmation, so implementation
   can begin.

```mermaid
sequenceDiagram
    participant You
    participant Claude
    You->>Claude: Describe the change in Plan mode
    Claude->>Claude: Read code without editing
    Claude-->>You: Proposed plan
    You->>Claude: Request adjustments
    Claude-->>You: Updated plan
    You->>Claude: Approve
    Claude->>Claude: Implement and run tests
    Claude-->>You: Summary
```

## E. Verify the work

1. Run the relevant tests after changes.
2. For UI work, add a visual check with browser tooling or screenshots.
3. Point Claude to an existing script or test suite that defines "working."
4. Review the diff and confirm what changed.

A successful command that ran zero tests is not evidence that the feature
passed tests.

## F. Ship it

1. Ask Claude to commit the change when it is ready.
2. Ask it to open a draft pull request when appropriate. This may require Git
   and the GitHub CLI.
3. Review the pull request yourself.
4. Merge only when you are satisfied with the changes and checks.

## G. Undo and recover

1. Press **Esc** twice or run `/rewind` to open earlier checkpoints.
2. Choose whether to restore code, conversation context, or both, or summarize
   from a checkpoint.
3. Keep Git as the main safety net.

## H. Manage context

1. Run `/context` to see what is using context space.
2. Run `/clear` before starting an unrelated task.
3. Run `/compact` to preserve a summary when the next task is related.
4. Keep sessions focused.

```mermaid
flowchart TD
    D["Task finished"] --> Q{"Is the next task<br/>related?"}
    Q -- "No" --> CL["/clear<br/>start fresh"]
    Q -- "Yes" --> Z{"Context getting large?"}
    Z -- "Yes" --> CO["/compact<br/>keep a summary"]
    Z -- "No" --> KEEP["Continue as is"]
```

## I. Extend Claude Code

1. **Skills:** define a name, description, and steps for a repeatable workflow.
   Store project skills in `.claude` or share them through a plugin.
2. **Subagents:** delegate bounded, noisy, or parallel searches; each works in
   its own context and returns a summary.
3. **MCP connectors:** connect tools such as issue trackers, documentation,
   and databases using `mcp add` or `/mcp`, where supported. Refer to connected
   items by ID in prompts when useful.

```mermaid
flowchart TD
    MAIN["Main Claude Code session"]
    MAIN --> SK["Skills<br/>repeatable workflows,<br/>loaded on demand"]
    MAIN --> SA["Subagents<br/>own context window,<br/>return summaries"]
    MAIN --> MCP["MCP connectors"]
    SA --> SA1["Agent 1: folder A"]
    SA --> SA2["Agent 2: folder B"]
    SA --> SA3["Agent 3: folder C"]
    MCP --> T1["Issue tracker"]
    MCP --> T2["Docs / knowledge base"]
    MCP --> T3["Database / monitoring"]
```

## Quick commands

| Command or key | Purpose |
| --- | --- |
| `Shift+Tab` | Switch permission mode. |
| `Esc` | Interrupt the current operation. |
| `Esc Esc` / `/rewind` | Return to an earlier checkpoint. |
| `/init` | Generate a `CLAUDE.md` draft. |
| `/context` | Inspect context usage. |
| `/clear` | Reset context for an unrelated task. |
| `/compact` | Summarize context and continue a related task. |
| `@file` | Load a file into context. |
| `/mcp` | Manage MCP connectors. |
