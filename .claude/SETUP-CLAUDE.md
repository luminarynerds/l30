# Claude Code Setup for L30 Administrators

If you use [Claude Code](https://claude.com/code) — or any other AI coding assistant — to administer your L30 deployment, these recommendations help you get good defaults from day one.

L30 is built to be operated by library workers, not just engineers. AI assistants can help with the engineering side (deploys, troubleshooting) AND the library-work side (patron complaints, board packets, policy drafting). The setup below covers both.

## What ships with L30 (automatic)

L30's repo includes:

- `.claude/CLAUDE.md` — stack overview and conventions, auto-loaded by Claude Code in `/opt/l30/`
- `.claude/DEPLOYMENT.md` — deploy workflows
- `.claude/agents/l30-ops.md` — operations agent for deploys, troubleshooting, and common L30 issues

These activate whenever Claude Code is opened in `/opt/l30/`. No setup needed.

## What you should install separately

The **samchada/library-skills** plugin pack (https://github.com/samchada/library-skills) ships 19 skills for public-library work — book challenges, public records, board packets, policy drafting, collection development, programs, reporting, library tech. ALA-aligned defaults that a general LLM doesn't bring by default.

**Install in Claude Code:**

```
/plugin marketplace add samchada/library-skills
/plugin install public-library-skills
/reload-plugins
```

These install at the Claude Code user level (not the L30 project level), so anyone using Claude Code on your team gets them.

You can also run `bash scripts/setup-claude-skills.sh` for a printable copy of these instructions.

## Customize for your library

L30 includes a template file at `.claude/library-context.example.md`. Copy it and fill in your library's specifics:

```bash
cd /opt/l30
cp .claude/library-context.example.md .claude/library-context.md
$EDITOR .claude/library-context.md
```

The `library-context.md` file is gitignored — it's per-library config, not part of L30 itself. The `l30-ops` agent reads it when answering library-policy questions, so drafts will use:

- Your library's actual name, town, state
- Your specific policy titles (Collection Development Policy, Code of Conduct, etc.)
- Your state's library-confidentiality, OMA, and public-records statutes (not just Ohio defaults)
- Your reconsideration process and timeline
- Your community context (languages, demographics, recent incidents)
- Your voice notes (formal? warm? neighborhood?)

Without `library-context.md`, the skills still work — they just produce generic placeholder drafts that need more hand-editing.

## Voice and values

The samchada library-skills inherit a `library-worker-voice` meta-skill — constructive practitioner, anti-corporate, anti-cop, equity-default, ALA-aligned. If a draft comes back sounding apologetic, corporate, or moralizing, that's a bug. Tell Claude "use library-worker-voice" explicitly to fix.

## What this doesn't replace

- **Librarian judgment** on complex challenges, FOIA requests, or accommodation disputes
- **Legal counsel** on anything involving subpoena, lawsuit, or board governance
- **ALA Office for Intellectual Freedom** on high-stakes book challenges (oif@ala.org)
- **State library agency** consultation on state-law questions
- **Your director, board, and community** on values calls

These skills are starter defaults. They are not a replacement for professional consultation, and they will be wrong sometimes. Spot-check before sending.

## Reporting issues

If a skill misfires or produces bad defaults on real library work, file an issue at https://github.com/samchada/library-skills/issues. Real-use feedback is how the skills get better — and how state-specific adaptations get contributed back.

## For other AI assistants

The samchada/library-skills repo includes install paths for Codex, Cursor, Copilot CLI, Gemini CLI, and others. See its README.
