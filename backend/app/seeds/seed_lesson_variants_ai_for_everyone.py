# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Seed lesson_variants rows for the AI literacy intro course.

The original task referred to "AI for Everyone (course id=6)". No course by
that title exists in the seed data; the best face-value match in the
existing AI Sovereignty curriculum is "AI for the Exhausted" (the entry
course in seed_ai_curriculum.py). This seed targets that course by title
lookup -- course IDs are auto-assigned and not stable across environments.

Variant types use the production-aligned values `audio` and `visual`, which
match:
  - frontend/src/components/learning/lesson-types.ts (VARIANT_ICONS)
  - frontend/src/components/training/FormatPicker.tsx (ContentFormat)
  - frontend/src/contexts/PreferencesContext.tsx (preferred_content_variant)

The task brief used `audio_first`/`visual_first`. Those values exist nowhere
in the shipped code, so seeding them would leave the variant system as dark
as it was. The intent is preserved: `audio` carries the transcript-style
rewrite, `visual` carries the structured outline.

Every variant body is marked `# DRAFT: Sam to review before activation` --
these are author-judgment rewrites, not generated content, and Sam should
read each before flipping the variant system live for patrons.

Idempotent: each variant insert checks NOT EXISTS on (lesson_id, variant_type).

Usage:
    docker exec l30-backend python -c "
    import asyncio
    from app.seeds.seed_lesson_variants_ai_for_everyone import seed_lesson_variants_ai_for_everyone
    asyncio.run(seed_lesson_variants_ai_for_everyone())
    "
"""
import json
import logging
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

logger = logging.getLogger(__name__)

COURSE_TITLE = "AI for the Exhausted"

# Hand-authored variant bodies keyed by lesson title. Every lesson title is
# unique within the target course, so title is a safe key. Lessons without
# entries here (e.g. the quiz lesson "Session 2 Assessment") are skipped --
# quiz bodies have no narrative to recast.
#
# Voice rules:
#   - Plain language, short paragraphs (2-4 sentences).
#   - No em dashes, no AI-tells ("delve", "tapestry", "navigate the landscape").
#   - No emojis in audio bodies. Visual bodies use a single 🔍 marker
#     on "Key idea:" callouts, which fit a visual-scaffolding purpose.
#   - Audio: flowing prose, clear transitions, suitable for read-aloud.
#   - Visual: heavy structure, headings, lists, tables, key-idea callouts.

VARIANTS: dict[str, dict[str, str]] = {
    "The Sticky Note Exercise": {
        "audio": """# DRAFT: Sam to review before activation

Here is the sticky note exercise.

Everyone gets one sticky note and one marker.

Write down one task you hate doing at work. Not the hardest task. Not the most important. The one task that makes you groan when it lands on your plate.

People in past sessions wrote things like writing social media posts for programs, drafting the monthly newsletter blurb, summarizing meeting notes, writing catalog descriptions for new materials, or composing emails to community partners.

Once everyone has written their note, stick it on the wall. Then group the notes by similarity. Writing tasks together. Scheduling tasks together. Data entry. Communication.

Each person gets one dot sticker. Place your dot on the category you most want to solve today.

Here is the frame for what comes next. We are not learning AI today. We are firing a vendor called tedious work.
""",
        "visual": """# DRAFT: Sam to review before activation

## The Sticky Note Exercise

### Materials
- One sticky note per person
- One marker per person
- One dot sticker per person

### Step 1: Write
Write down one task you hate doing at work.

- Not the hardest task
- Not the most important task
- The one that makes you groan

### Examples From Past Sessions
| Category | Example |
|----------|---------|
| Writing | Social media posts, newsletter blurbs, catalog descriptions |
| Scheduling | Calendars, room bookings, program planning |
| Data entry | Statistics, reports, forms |
| Communication | Emails, phone scripts, signage |

### Step 2: Group
Stick notes on the wall. Cluster them by theme.

### Step 3: Vote
Each person places one dot on the category they most want to solve today.

> 🔍 **Key idea:** We are not learning AI today. We are firing a vendor called tedious work.
""",
    },

    "The Demo: One Prompt, One Task": {
        "audio": """# DRAFT: Sam to review before activation

This is the demo.

The facilitator opens the local language model. No setup, no logins, no accounts. The tool is already running.

First, type one prompt. Use this exact text. Write five Facebook posts for next week's storytime program. The theme is ocean animals. Our library is open Tuesday through Saturday. Storytime is Wednesday at ten thirty in the morning for ages three to five.

Next, watch what happens. The AI generates five posts in seconds. Display the raw output on screen. Do not edit it. Do not clean it up. Show it exactly as it comes out.

Now notice a few things together. How fast was that? Does it sound like your library? What did the tool get right? What sounds like a robot wrote it?

Finally, here is the key point. This is starting material, not the finished product. Nobody is posting this as-is.
""",
        "visual": """# DRAFT: Sam to review before activation

## The Demo: One Prompt, One Task

### The Setup
- Local LLM is already running
- No setup, no logins, no accounts

### One Prompt
> Write 5 Facebook posts for next week's storytime program. The theme is ocean animals. Our library is open Tuesday-Saturday. Storytime is Wednesday at 10:30 AM for ages 3-5.

### What to Watch For
| Observation | Question |
|-------------|----------|
| Speed | How fast was that? |
| Voice | Does it sound like your library? |
| Accuracy | What did it get right? |
| Tone | What sounds like a robot wrote it? |

> 🔍 **Key idea:** This is starting material, not the finished product. Nobody is posting this as-is.
""",
    },

    "The Comparison: Human vs. Machine": {
        "audio": """# DRAFT: Sam to review before activation

Now compare your work to the AI's work.

First, take five minutes. Write your own version of the same task the AI just did. Use whatever the group voted on. Social media posts, newsletter blurbs, emails, whatever it was. Set a timer. Five minutes. Go.

Next, put your version next to the AI's version. Look at them side by side. Compare accuracy: does each version have the right details? Compare voice: does each one sound like your library? Compare tone: would a patron recognize this as yours? And compare time: how long did each take?

Then talk about it. What did the AI get right that surprised you? What did it miss that seems obvious to you? What sounds like a robot wrote it? Would you be comfortable posting the AI version, and why or why not?

This is the honest part. There is no right answer. The point is to see what each approach actually delivers.
""",
        "visual": """# DRAFT: Sam to review before activation

## The Comparison: Human vs. Machine

### Step 1: Your Version (5 minutes)
Write your own version of the same task the AI did.
Set a timer. Five minutes.

### Step 2: Side by Side (10 minutes)

| Criteria | Your Version | AI Version |
|----------|-------------|------------|
| **Accuracy** | Right details? | Right details? |
| **Voice** | Sounds like your library? | Sounds like your library? |
| **Tone** | Would a patron recognize it? | Would a patron recognize it? |
| **Time** | How long did it take? | How long did it take? |

### Discussion Prompts
- What did the AI get right that surprised you?
- What did it miss that seems obvious to you?
- What sounds like a robot wrote it?
- Would you be comfortable posting the AI version?

> 🔍 **Key idea:** There is no right answer. The point is to see what each approach actually delivers.
""",
    },

    "The Edit: Shaping the Clay": {
        "audio": """# DRAFT: Sam to review before activation

Here is the edit exercise.

First, find the AI's worst draft. The one that sounds the most robotic. The most generic. The least like you.

Next, rewrite it in your voice. Keep what works. Fix what does not. Add what is missing. Take ten minutes.

While you edit, notice a few things. How much did you change? A few words? Whole sentences? Everything? What did you keep? What was actually useful? Was it faster to edit the AI's draft than to write from scratch?

Then share one rewrite with the group. Read it aloud, or pass it to a neighbor if reading aloud is not your thing. Say one sentence about what you changed and why.

Here is the key insight. The AI is not replacing you. It is giving you clay to shape. You are still the potter. The AI just saved you the trip to dig up the clay.
""",
        "visual": """# DRAFT: Sam to review before activation

## The Edit: Shaping the Clay

### The Task
Take the AI's **worst** draft. Rewrite it in your voice.

- Keep what works
- Fix what does not
- Add what is missing

### Time
10 minutes for rewriting. Then share one rewrite.

### What to Notice While Editing
| Question | Observation |
|----------|-------------|
| How much did you change? | A few words / whole sentences / everything |
| What did you keep? | What was actually useful |
| Faster than writing from scratch? | Yes / No / About the same |

### Share
- Read aloud, or pass to a neighbor
- One sentence on what you changed and why

> 🔍 **Key idea:** The AI is not replacing you. It is giving you clay to shape. You are still the potter.
""",
    },

    "The Expansion: Iteration Is Instant": {
        "audio": """# DRAFT: Sam to review before activation

Now try the same task with different angles.

First, here are five variations to try with the same base prompt. Ask the AI to make it funnier. Does humor help or hurt? Ask it to make it shorter, maximum two sentences. Can it be concise? Ask it to write the post for grandparents, not parents. Can it shift audience? Ask it to add a call to action about library card signups. Can it layer in goals? Ask it to write the post in Spanish. Does it handle translation?

Next, notice the realization. Iteration is instant. No staring at a blank page. No saying let me think about this and come back tomorrow. You can generate ten variations in the time it would take to write one.

Then try your own variation. What would actually help your work? Type it in. See what happens.

Remember: bad output is fine here. You are exploring, not publishing.
""",
        "visual": """# DRAFT: Sam to review before activation

## The Expansion: Iteration Is Instant

### Variations to Try
| Variation | What It Tests |
|-----------|--------------|
| "Make it funnier." | Does humor help or hurt? |
| "Maximum 2 sentences." | Can it be concise? |
| "Write for grandparents, not parents." | Can it shift audience? |
| "Add a CTA about library cards." | Can it layer in goals? |
| "Write it in Spanish." | Does it handle translation? |

### The Realization
- No staring at a blank page
- No "let me come back tomorrow"
- 10 variations in the time it would take to write one

### Your Turn
Type your own variation. What would help your actual work?

> 🔍 **Key idea:** Bad output is fine here. You are exploring, not publishing.
""",
    },

    "The Three Questions": {
        "audio": """# DRAFT: Sam to review before activation

This is private reflection.

Write your answers down. You will not be asked to share these unless you volunteer.

First question. What was easier than you expected? Maybe the tool was simpler than you thought. Maybe the output was better than you feared. Maybe editing was faster than writing from scratch. Whatever it was, name it.

Next question. What would you never let AI touch? This is not a trick question. There are things AI should not do for your library. Name them. Be specific. People in past sessions named things like responding to a patron complaint, writing a letter of recommendation for a colleague, deciding which programs to cut, or talking to a kid who is upset.

Final question. What surprised you? Good or bad. Something you did not expect going into today.

Keep your answers. They are yours. Bring them to Session Two if you want. Or do not. No pressure.
""",
        "visual": """# DRAFT: Sam to review before activation

## The Three Questions

> Private reflection. Write down your answers. No required sharing.

### Question 1
**What was easier than you expected?**

Possible angles:
- The tool was simpler than you thought
- The output was better than you feared
- Editing was faster than writing from scratch

### Question 2
**What would you never let AI touch?**

Examples from past sessions:
- Responding to a patron complaint
- Writing a letter of recommendation for a colleague
- Deciding which programs to cut
- Talking to a kid who is upset

### Question 3
**What surprised you?**

Good or bad. Anything you did not expect.

> 🔍 **Key idea:** Your answers are yours. Bring them to Session 2 if you want. Or do not.
""",
    },

    "The 'Never' List": {
        "audio": """# DRAFT: Sam to review before activation

This is the Never List exercise.

It is a group activity built from Question Two of the reflection.

First, here is how it works. Anyone who wants to share their never items writes them on sticky notes. One item per note. Post them on the wall. Then group them by theme.

Next, look at the themes that usually come up. Patron privacy, meaning anything involving patron data, reading history, or personal information. Creative work, meaning original programming ideas, collection philosophy, community voice. Crisis response, meaning patron emergencies, difficult conversations, safety decisions. Legal matters, meaning policy interpretation, ADA compliance, personnel issues. And relationships, meaning partner communications that require trust, board interactions, advocacy.

Then notice the frame. This is not resistance. This is judgment. This is exactly what we need.

Skepticism is not a problem to overcome. It is professional expertise in action. The Never List is the most important thing we build today.

Finally, keep this list. It comes back in Session Two. It becomes the foundation of your AI use policy.
""",
        "visual": """# DRAFT: Sam to review before activation

## The "Never" List

Group activity built from Question 2.

### How It Works
1. Write each "never" item on a sticky note (one per note)
2. Post on the wall
3. Group by theme

### Common Themes
| Theme | What It Covers |
|-------|---------------|
| Patron privacy | Patron data, reading history, personal info |
| Creative work | Programming ideas, collection philosophy, community voice |
| Crisis response | Emergencies, difficult conversations, safety decisions |
| Legal matters | Policy interpretation, ADA compliance, personnel |
| Relationships | Partner trust, board interactions, advocacy |

> 🔍 **Key idea:** This is not resistance. This is professional judgment. The "Never" list is the most important thing we build today.

### What Happens Next
This list returns in Session 2 as the foundation of your AI use policy.
""",
    },

    "Homework: The Real Test": {
        "audio": """# DRAFT: Sam to review before activation

Here is your homework before Session Two.

Use the local language model for one real task at work. Not a test. Not practice. A real thing you actually need to do.

First, document three things. Document what you asked for, meaning the actual prompt you typed. Document what you got, meaning the AI's output. Screenshot it or copy paste it. And document what you changed, meaning your edits before using the result.

Next, follow these rules. No required sharing. This is for your observation only. If it does not work, that is useful data. Document the failure. If you do not use it at all, that is also useful data. Write down why.

Here is the promise for next session. We start with your real experiences. Not theory. Not demos. Your actual work.

See you at Session Two.
""",
        "visual": """# DRAFT: Sam to review before activation

## Homework: The Real Test

### The Assignment
Use the local LLM for **one real task** at work.

- Not a test
- Not practice
- A real thing you actually need to do

### Document Three Things
| What | Notes |
|------|-------|
| What you asked for | The exact prompt you typed |
| What you got | Screenshot or copy-paste of the output |
| What you changed | Your edits before using it |

### Rules
- No required sharing
- Failures are useful data. Document them.
- If you do not use it at all, write down why

> 🔍 **Key idea:** Next session starts with your real experiences. Not theory. Not demos. Your actual work.
""",
    },

    "The Check-In Round": {
        "audio": """# DRAFT: Sam to review before activation

Welcome back. We start with the check-in round.

First, here is how it works. Volunteer sharing only. We can go around the room, or popcorn style, whichever the group prefers.

Share what task you tried. What worked. What bombed. What surprised you.

Next, here are the facilitator rules. No correcting. If someone says I could not figure out the prompt, do not say you should have tried X. Just ask: what did you try? No judgment. If someone did not use it at all, that is fine. Ask: what held you back? Just curiosity. Tell me more about that is always the right response.

Then capture what you hear on the shared board. Two columns. Worked, and did not work. Add to it as people share.

That board feeds the next activity.
""",
        "visual": """# DRAFT: Sam to review before activation

## The Check-In Round

### How It Works
- **Volunteer sharing only.** Around the room or popcorn-style.

### Share
- What task did you try?
- What worked?
- What bombed?
- What surprised you?

### Facilitator Rules
| Rule | What It Looks Like |
|------|--------------------|
| No correcting | "What did you try?" not "You should have tried X" |
| No judgment | "What held you back?" not "Why didn't you use it?" |
| Just curiosity | "Tell me more about that" is always the right move |

### Capture
| Worked | Didn't Work |
|--------|-------------|
| (add as people share) | (add as people share) |

> 🔍 **Key idea:** This board feeds the next activity. It is the data.
""",
    },

    "The Pattern Hunt": {
        "audio": """# DRAFT: Sam to review before activation

Now look at the shared board. What patterns emerge?

First, the tasks that worked well for AI. Usually first drafts of anything. Formatting and restructuring existing text. Brainstorming ideas and variations. Repetitive communication like similar emails and recurring posts. Summarizing long documents. Translating tone from formal to casual, or adult to kid-friendly.

Next, the tasks that failed. Usually anything requiring emotional intelligence. Anything requiring community context, meaning our patrons, our neighborhood. Crisis judgment calls. Nuanced policy interpretation. And anything where being wrong has real consequences.

Then the mixed cases. These usually required heavy editing but saved some time. Needed fact-checking before use. Got the structure right but the voice wrong. Or were a good starting point that needed local details added.

Here is the insight. AI is a first-draft machine. It is fast but generic. Your job is everything that makes it specific, accurate, and human.

Finally, document all three lists on the wall. They become the foundation of your policy.
""",
        "visual": """# DRAFT: Sam to review before activation

## The Pattern Hunt

Look at the shared board. What patterns emerge?

### What Worked
- First drafts of anything
- Formatting and restructuring text
- Brainstorming ideas and variations
- Repetitive communication
- Summarizing long documents
- Translating tone (formal → casual, adult → kid)

### What Failed
- Anything requiring emotional intelligence
- Anything requiring community context
- Crisis judgment calls
- Nuanced policy interpretation
- Anything where being wrong has real consequences

### What Was Mixed
- Required heavy editing but saved some time
- Needed fact-checking before use
- Got the structure right but the voice wrong
- Good start, needed local details added

> 🔍 **Key idea:** AI is a first-draft machine. Fast but generic. Your job is everything that makes it specific, accurate, and human.

### Deliverable
Three lists on the wall. They become the policy foundation.
""",
    },

    "Drafting AI Use Guidelines": {
        "audio": """# DRAFT: Sam to review before activation

Now you draft AI Use Guidelines for your library.

Work in pairs. Twenty minutes. Cover four sections.

First section: what AI can do. Base it on today's evidence. Examples include generating first drafts of social media posts, newsletters, and program descriptions. Brainstorming program ideas and themes. Reformatting existing documents. Translating text between languages with human review. And summarizing long documents or reports.

Second section: what AI cannot do. Base this on your Never List. Examples include making final decisions about patron services. Generating patron-facing content without staff review. Handling crisis response or safety situations. Interpreting legal or policy questions. And replacing professional judgment about collections or programming.

Third section: what staff must always do. Fact-check AI output before using it. Add your voice and local context. Take responsibility for the final product. Review for accuracy, tone, and appropriateness. And never share patron data with AI tools.

Fourth section: how to explain AI use to patrons. A simple, honest script. I used a tool to help draft this, then reviewed and edited it to make sure it is accurate and sounds like us.

Twenty minutes to draft. Then we merge into a single document.
""",
        "visual": """# DRAFT: Sam to review before activation

## Drafting AI Use Guidelines

### The Exercise
In pairs, draft "AI Use Guidelines" for your library. 20 minutes.

### Required Sections

#### 1. What AI Can Do
- Generate first drafts (posts, newsletters, descriptions)
- Brainstorm program ideas and themes
- Reformat or restructure documents
- Translate between languages (with human review)
- Summarize long documents

#### 2. What AI Cannot Do
- Make final decisions about patron services
- Generate patron-facing content without staff review
- Handle crisis response or safety situations
- Interpret legal or policy questions
- Replace professional judgment

#### 3. What Staff Must Always Do
- Fact-check before using
- Add your voice and local context
- Take responsibility for the final product
- Review for accuracy, tone, appropriateness
- Never share patron data with AI tools

#### 4. How to Explain AI Use to Patrons
> "I used a tool to help draft this, then reviewed and edited it to make sure it is accurate and sounds like us."

> 🔍 **Key idea:** Build the policy on evidence from your own experience, not theory.
""",
    },

    "The Merge: Building Shared Policy": {
        "audio": """# DRAFT: Sam to review before activation

Time to merge the drafts into shared policy.

First, each pair shares their draft with the full group. The facilitator captures common themes and synthesizes everything into a single document in real time on a shared screen.

Next, here is the vote. Each person gets three dot stickers. Place them on the guidelines you feel strongest about. The ones that absolutely must stay.

Then look at the result. You have a staff-authored, staff-approved AI use policy. Not handed down from administration. Not copied from another library. Not written by a consultant. Written by the people who will use it.

Here is what makes this different. It is based on evidence from your own experience, not theory. It includes your professional judgment about boundaries. It will be posted, referenced, and updated by the people who wrote it. And it is a living document. You can change it when reality proves it wrong.
""",
        "visual": """# DRAFT: Sam to review before activation

## The Merge: Building Shared Policy

### How It Works
1. Each pair shares their draft with the full group
2. Facilitator captures themes and synthesizes in real time
3. Result: one consolidated document on the shared screen

### The Vote
Each person gets **3 dot stickers**.
Place them on the guidelines you feel strongest about. The ones that must stay.

### What You End Up With
| Source | This Policy |
|--------|-------------|
| Handed down from administration | ❌ |
| Copied from another library | ❌ |
| Written by a consultant | ❌ |
| Written by people who will use it | ✅ |

### What Makes This Different
- Based on evidence from your own experience
- Includes your professional judgment about boundaries
- Posted, referenced, and updated by its authors
- Living document. Change it when reality proves it wrong.

> 🔍 **Key idea:** It is a living document. Change it when reality proves it wrong.
""",
    },

    "The Commitment and Next Steps": {
        "audio": """# DRAFT: Sam to review before activation

Here is the commitment.

First, where the policy goes. Post it in the break room. At service desks. In the staff manual. Share it with anyone who asks: does the library use AI?

Next, here is what makes this work. This policy was not imposed from above. It was co-created, co-owned, and co-maintained by the people it affects.

Then comes the maintenance plan. Review it quarterly. Ask: is it still accurate? Has anything changed? Update it when someone finds a new use case or a new boundary. New staff read it during onboarding and add their input.

Finally, here is the invitation. This was Course One. Course Two is for when you are ready to prove the AI cannot do your real job. No pressure. You are in charge of your pace.

Course Two is called The Reference Interview versus The Chatbot. It runs six hours over three sessions. It tests AI against your actual reference skills. Spoiler: you win, but you will understand exactly why. Available when you are ready. No rush.
""",
        "visual": """# DRAFT: Sam to review before activation

## The Commitment and Next Steps

### Where the Policy Goes
- Break room
- Service desks
- Staff manual
- Shared with anyone who asks "does the library use AI?"

### What Makes This Work
> Not imposed from above. Co-created, co-owned, co-maintained by the people it affects.

### Maintenance Plan
| Cadence | Action |
|---------|--------|
| Quarterly | Review for accuracy. Has anything changed? |
| As needed | Update when staff find a new use case or boundary |
| Onboarding | New staff read it and add input |

### Course 2 Invitation
**The Reference Interview vs. The Chatbot**

- 6 hours over 3 sessions
- Tests AI against your actual reference skills
- Spoiler: you win. You will understand exactly why.
- Available when you are ready

> 🔍 **Key idea:** You are in charge of your pace. Always.
""",
    },
}


async def seed_lesson_variants_ai_for_everyone(session: AsyncSession = None):
    """Seed lesson_variants for the AI literacy intro course. Idempotent."""
    from app.core.database import async_session_maker

    if session is None:
        async with async_session_maker() as session:
            return await _do_seed(session)
    return await _do_seed(session)


async def _do_seed(db: AsyncSession):
    course_row = await db.execute(
        text("SELECT id FROM courses WHERE title = :t"),
        {"t": COURSE_TITLE},
    )
    course_id = course_row.scalar()
    if course_id is None:
        logger.warning(
            "Course %r not found; run seed_ai_curriculum first. Skipping.",
            COURSE_TITLE,
        )
        return

    lessons = await db.execute(
        text(
            """
            SELECT l.id, l.title
            FROM lessons l
            JOIN modules m ON m.id = l.module_id
            WHERE m.course_id = :cid
            ORDER BY m.sort_order, l.sort_order
            """
        ),
        {"cid": course_id},
    )

    inserted = 0
    skipped_existing = 0
    skipped_no_draft = 0

    for lesson_id, lesson_title in lessons.all():
        drafts = VARIANTS.get(lesson_title)
        if drafts is None:
            # Quiz lessons + anything not hand-authored: leave alone.
            skipped_no_draft += 1
            continue

        for variant_type, body in drafts.items():
            existing = await db.execute(
                text(
                    """
                    SELECT 1 FROM lesson_variants
                    WHERE lesson_id = :lid AND variant_type = :vt
                    LIMIT 1
                    """
                ),
                {"lid": lesson_id, "vt": variant_type},
            )
            if existing.scalar() is not None:
                skipped_existing += 1
                continue

            await db.execute(
                text(
                    """
                    INSERT INTO lesson_variants (lesson_id, variant_type, content)
                    VALUES (:lid, :vt, CAST(:c AS jsonb))
                    """
                ),
                {
                    "lid": lesson_id,
                    "vt": variant_type,
                    "c": json.dumps({"body": body}),
                },
            )
            inserted += 1

    await db.commit()
    logger.info(
        "Lesson variants seeded for %r: inserted=%d skipped_existing=%d skipped_no_draft=%d",
        COURSE_TITLE,
        inserted,
        skipped_existing,
        skipped_no_draft,
    )
