#!/bin/bash
# Set up recommended Claude Code skills for L30 library administrators.
# Prints install instructions; the /plugin commands are interactive,
# so they must be run inside Claude Code itself.

set -e

cat <<'EOF'
==> L30 Claude Code setup

This script tells you how to install the recommended skill pack.
It does NOT install automatically because /plugin commands are interactive.

If you use Claude Code, run these inside a Claude session:

    /plugin marketplace add samchada/library-skills
    /plugin install public-library-skills
    /reload-plugins

Then copy the library-context template and fill it in:

    cd /opt/l30
    cp .claude/library-context.example.md .claude/library-context.md
    $EDITOR .claude/library-context.md

The l30-ops agent and library-skills will pick up your library's context
automatically.

==> What you'll get

The skill pack adds 19 skills covering:
- Book challenges and patron complaints
- Public records (Sunshine / FOIA) responses
- Board packets and trustee onboarding
- Policy drafting (collection, conduct, fines/fees, privacy)
- Annual reporting (Ohio PLS, IMLS PLS)
- Grant narratives (IMLS, state library)
- Collection work (weeding, RA, gap audit)
- Programs (storytime, equity-default design)
- Library tech (MARC/BIBFRAME import, patron-data handling)

Source / docs / contributing:
  https://github.com/samchada/library-skills

==> If you use a different AI assistant

These skills also work with Codex, Cursor, Copilot CLI, Gemini CLI, OpenCode,
and others. See the README at github.com/samchada/library-skills for
install paths.

EOF
