/**
 * AI Literacy for Libraries - Course Seed Data
 * Adapted from CivilSpark's Evidence-Based AI Education methodology
 */

export const aiLiteracyCourse = {
  title: "AI Literacy for Library Professionals",
  slug: "ai-literacy-libraries",
  description: "Learn evidence-based methods for implementing AI literacy education in library settings. This course covers adult learning principles, curriculum design, facilitation techniques, and program evaluation using research-backed methodologies.",
  category: "Professional Development",
  difficulty: "beginner" as const,
  durationMinutes: 240,
  isPublished: true,
  isFeatured: true,
  tags: ["AI", "libraries", "education", "adult learning", "digital literacy"],
};

export const aiLiteracyModules = [
  {
    title: "Research Foundations",
    description: "Understanding the educational research that underpins effective AI literacy programs",
    order: 0,
  },
  {
    title: "Phase 1: Community Assessment & Goal Setting",
    description: "Learn to identify your community's specific AI literacy needs and existing knowledge levels",
    order: 1,
  },
  {
    title: "Phase 2: Curriculum Design & Adaptation",
    description: "Design effective AI literacy curriculum that fits your community context",
    order: 2,
  },
  {
    title: "Phase 3: Implementation & Facilitation",
    description: "Successfully facilitate AI literacy education using best practices for adult learning",
    order: 3,
  },
  {
    title: "Phase 4: Assessment & Continuous Improvement",
    description: "Evaluate program effectiveness and plan for long-term sustainability",
    order: 4,
  },
  {
    title: "Demo Lab: Sensory Support",
    description: "Hands-on reference scenarios showcasing adaptive lesson surfacing for demos",
    order: 5,
  },
];

export const aiLiteracyLessons = {
  // Module 0: Research Foundations
  "Research Foundations": [
    {
      title: "Adult Learning Theory",
      type: "article" as const,
      order: 0,
      durationMinutes: 15,
      estimatedReadTime: 8,
      summary: "Most adults learn best when they know why something matters, can connect it to their own lives, and don’t feel talked down to. This lesson translates that into everyday AI conversations at your desk.",
      sensoryNotes: "Low to medium sensory load. Plan for one short pause halfway through, especially if folks are coming straight from work. Offer the option to read quietly, listen to narration, or just talk it out. No pressure to make eye contact or speak out loud.",
      preferredBreakInterval: 7,
      audioNarrationUrl: "https://cdn.liblearn.com/audio/adult-learning-theory.mp3",
      visualAidUrl: "https://cdn.liblearn.com/visuals/adult-learning-mindmap.png",
      content: `# Adult Learning Theory, Library Edition

This isn’t a theory class. It’s about why some sessions feel alive and others feel like everyone is watching the clock.

Think about the last time you had to sit through a training you didn’t ask for. You probably thought:

- Why am I here?
- Does this actually connect to my job or my life?
- Is this person talking at me or with me?

Adult learning theory basically says: most adults feel exactly like that. So let’s build our AI sessions in a way that respects that reality.

---

## 1. Grown-ups need a reason, not a lecture

Adults don’t show up thinking: “Teach me everything about AI.”
They show up thinking: “I have a full life. Why should I spend my energy on this?”

At the start of any AI lesson or workshop, try something like:

> “By the end of this, you’ll be able to spot when AI is probably fine for basic tasks, and when you should slow down and double‑check. We’ll use examples that actually show up in this branch.”

No slides yet. No definitions. Just a clear “why this matters here.”

---

## 2. People bring a whole life with them

Adults walk in with years of experience: jobs, caregiving, disability, language barriers, racism, burnout, all of it.

Instead of acting like a blank slate class, you can say:

> “Before we talk about AI, I’m curious what you’ve already run into. Has anyone used chatbots, translation tools, or anything that ‘auto‑writes’ for you?”

Then actually listen. Don’t rush to correct. Let their stories shape where you go next.

This is especially important when people talk about harm:

- Police or courts using algorithms
- Immigration or benefits systems
- Biased hiring tools
- Creepy “this tool knows too much about me” moments

If someone shares a heavy story, it’s okay to say:

> “That sounds awful. We’re not going to pretend AI is neutral today. Part of this training is naming those harms and talking about what we can and can’t do from the library side.”

---

## 3. Real problems beat abstract topics

Adults usually don’t want a “unit on AI.”
They want help with specific problems, like:

- “I need a safer way to explain AI to a teen without scaring them.”
- “I want to help patrons use tools without exposing their private info.”
- “My board wants ‘AI literacy’ but my staff is already exhausted.”

So structure sessions around real questions:

- “How do we help patrons fact‑check AI answers?”
- “What do we say when AI gets something wrong about someone’s identity?”
- “Where do we draw the line and say: ‘We’re not using AI for that here’?”

You can keep theory in your back pocket, but the session should feel like working through actual situations, not covering a syllabus.

---

## 4. Control, not surprise

A lot of us – especially neurodivergent folks and people who’ve been burned by institutions – need to know the shape of the session.

At the start, give a simple map:

> “Here’s the plan: about 10 minutes talking together, 10 minutes with a short example, a quick stretch break, then a few minutes to write or sketch your own ideas. You can pass on speaking out loud any time.”

This gives people some control. It also tells their nervous system: nothing sneaky is coming.

You can also:

- Offer written prompts as an alternative to group discussion.
- Let people sit where they want, with cameras off if it’s online.
- Say out loud that it’s fine to stim, take notes, or doodle while listening.

---

## 5. Internal motivation over carrots and sticks

Most adults in libraries are not here for stickers and badges. They care about:

- Serving their community with less harm.
- Protecting patrons from predatory tools.
- Keeping their own job somewhat sane.

You can tap into that by saying things like:

> “My goal isn’t to make you love AI. My goal is to help you spot when it’s useful, when it’s risky, and how to keep people safer when they ask us about it.”

That honesty builds trust. People don’t feel “sold to.” They feel like you’re on their side.

---

## Quick recap you can reuse

When you design or run any AI session, ask:

- **Why would a tired adult care about this today?**
- **Where can their lived experience lead the conversation?**
- **What real problems are we solving, not just topics we’re covering?**
- **How can I give them control over pace and participation?**
- **Am I being honest about both the uses and the harms?**

If you can answer those in plain language, you’re already using adult learning theory – without ever quoting a textbook.
`,
      resources: [
        {
          title: "Adult Learning Reflection Prompts",
          description: "Printable worksheet with guided questions for neurodivergent journaling.",
          type: "reflection",
          url: "https://cdn.liblearn.com/resources/adult-learning-reflection.pdf",
        },
        {
          title: "Workshop Checklist",
          description: "Step-by-step checklist to prepare a quiet, sensory-friendly session.",
          type: "checklist",
          url: "https://cdn.liblearn.com/resources/adult-learning-checklist.pdf",
        },
      ],
      variants: [
        {
          type: "summary",
          title: "Quick Scan Highlights",
          content: `- Adults need a real reason to care today\n- Let their stories and harms shape the session\n- Focus on actual desk problems, not abstract AI`,
        },
        {
          type: "script",
          title: "Facilitator Script (Real Talk)",
          content: `Thanks for making time for this. I know you're busy and maybe a little tired of hearing about \"AI\".\n\nWe're not here to turn you into AI evangelists. We're here to get honest about what shows up at the desk, where these tools can actually help, and where they cause harm—especially for our most marginalized patrons.\n\nIf anything feels too fast, confusing, or just \"off\", say so. You can also pass on speaking out loud at any point. This is practice, not a performance.`,
        },
      ],
    },
    {
      title: "Community Education Frameworks",
      type: "article" as const,
      order: 1,
      durationMinutes: 12,
      estimatedReadTime: 6,
      summary: "Freire reminds us that AI conversations should sound like a real dialogue, not a tech lecture. This lesson shows how to sit beside your community and ask questions together, especially when power and bias are in the room.",
      sensoryNotes: "Medium sensory load. Use high-contrast slides and captions. Name up front that examples will mention racism, class, immigration, and disability, and offer people the option to listen only or step out if they need.",
      preferredBreakInterval: 6,
      audioNarrationUrl: "https://cdn.liblearn.com/audio/community-education.mp3",
      visualAidUrl: "https://cdn.liblearn.com/visuals/community-dialogue-map.png",
      content: `# Community Education Frameworks (Freire at the Desk)

This lesson is about talking with people, not at them. Freire called it dialogical education. In our world, that means we don't treat AI like a magic product to sell or a scary monster to lecture about. We sit next to people and ask questions together.

---

## Start with real lives, not abstractions

Before you do anything else, make space for what people are already carrying. You might say:

> “I'm not here to convince you that AI is good or bad. I'm here to hear how it's already touching your life, and then we'll pick it apart together.”

Invite examples from different angles:

- A Black teen worried about facial recognition.
- A disabled elder who keeps getting stuck in automated phone menus.
- A new immigrant who isn't sure if translation tools are safe to trust.

Write their examples down where everyone can see them. Those stories are now the curriculum.

---

## Turn AI into questions, not answers

Freire talked about “problem‑posing education.” Instead of dropping facts, you throw real questions on the table, like:

- “Who gets helped by this tool? Who gets left out or watched more closely?”
- “What happens if this system gets you wrong, and who has the power to fix it?”
- “If we tried this in our branch, who might be put at risk?”

Let people answer from their own experience. Your job is to keep asking, “Who else? What else?” not to wrap everything up neatly.

---

## Reflection plus action (praxis)

A good AI conversation doesn't end with “interesting.” It should point toward small, concrete actions. For example:

- Staff decide they won't paste patron names or immigration details into AI tools.
- You add a line to a class flyer: “We'll talk about both the uses and the harms of AI. It's okay to be skeptical.”
- The group identifies one local org to refer people to when an AI system has hurt them (legal aid, tenant union, disability rights group).

Ask:

> “What's one thing we could change in this building, based on what we just named?”

Write those ideas down and actually bring them to whoever can approve them.

---

## The library as a real, not neutral, space

Libraries are often described as “neutral,” but people's experiences tell a more complicated story. Some patrons feel deeply safe with us. Others have been followed around, doubted, or turned away. AI can make that better or worse.

Instead of pretending to be neutral, try naming your commitments plainly:

- “We want this library to be safer for Black, brown, disabled, immigrant, queer, and low‑income community members.”
- “We won't use AI in ways that increase surveillance or put people at risk with police, immigration, or child welfare.”

Then show how that shapes your choices about tools, prompts, and policies.

---

## Quick questions to keep you honest

When you plan an AI program or conversation, ask:

- Have we asked the community what they're already seeing and feeling about AI?
- Did we name who is most at risk from bad AI decisions here?
- Is there at least one concrete action we're willing to take after this session?
- Are we speaking in plain language, or hiding behind buzzwords?

If you can answer those with real examples from your branch, you're already using Freire's ideas in a way that matters.
`,
      resources: [
        {
          title: "Dialogue Starter Cards",
          description: "Printable prompts to spark patron conversations about AI.",
          type: "focus-tool",
          url: "https://cdn.liblearn.com/resources/dialogue-cards.pdf",
        },
      ],
      variants: [
        {
          type: "summary",
          title: "Essential Takeaways",
          content: `- Let patron stories become the lesson plan\n- Always ask who is helped, who is harmed, and who is watched\n- End with at least one small action inside your library`,
        },
        {
          type: "visual",
          title: "Conversation Flow Map",
          description: "Mind-map of a dialogical AI workshop.",
          content: "https://cdn.liblearn.com/visuals/dialogue-flow.svg",
        },
      ],
    },
    {
      title: "Digital Literacy Standards",
      type: "article" as const,
      order: 2,
      durationMinutes: 10,
      estimatedReadTime: 5,
      summary: "This lesson connects AI literacy to existing digital literacy work, so when leadership or funders ask why it matters you have concrete language that doesn't erase equity or real life.",
      sensoryNotes: "Medium cognitive load because of lists and comparisons. Offer a quick verbal overview first, then let people choose: skim the table, listen to a summary, or just talk through one example.",
      preferredBreakInterval: 5,
      audioNarrationUrl: "https://cdn.liblearn.com/audio/digital-literacy-standards.mp3",
      content: `# Digital Literacy, Without the Buzzwords

Most libraries are already doing digital literacy work. You teach people how to search, fact‑check, fill out forms, and stay safer online. AI literacy doesn't replace that. It grows from it.

This lesson is about putting AI in language your director, board, or funder understands—without losing the nuance about harm and equity.

---

## Start from what you already do

Instead of memorizing standards, try mapping from your real programs:

- Job search help
- Homework support
- Device help at the desk
- New patron “how to use the computers” tours

Ask:

> “Where are people already asking about AI here? Where could AI quietly show up, even if we never mention the word?”

Now connect those moments to simple ideas:

- "Checking if information is solid" (information literacy)
- "Staying safer online" (privacy and security)
- "Using tools to create things" (digital creation)

AI literacy just adds questions like:

- Who made this model?
- What did it learn from?
- What happens if it gets you wrong?

---

## Talking to leadership in their language

When someone higher up asks, “Why do we need AI literacy?” you don't have to give a TED talk. You can say things like:

- “It's an update to the digital literacy work we already do—search, evaluation, privacy—but with tools our patrons are already using.”
- “We're focusing on safety, equity, and practical skills, not just shiny features.”
- “We want staff to know when to say yes to AI, when to say ‘let's double‑check,’ and when to say ‘we won't use AI for that here.’”

You can still tuck ISTE, ALA, or state standards into grant applications, but your day‑to‑day language can stay human.

---

## A simple mapping you can reuse

Here's a plain‑language crosswalk you can adapt:

- **Evaluating websites** → **Evaluating AI answers**
  - Does this sound plausible, or can we verify it elsewhere?
  - Who might be harmed if we believe this without checking?

- **Using search engines** → **Talking to AI tools**
  - How do I ask better questions without oversharing private details?

- **Creating digital content** → **AI‑assisted creation**
  - When is it okay to use AI to draft something, and when do we need to write it ourselves (legal forms, sensitive stories, community statements)?

- **Protecting personal data** → **Thinking about training data**
  - What happens to text and images once they go into AI systems?

---

## One small step from here

Pick one existing program—maybe job search help, digital skills class, or teen media lab—and ask:

- Where does AI already show up, even quietly?
- What one sentence could we add to name it and keep people safer?

Write that sentence down. That's AI literacy in practice.
`,
      resources: [
        {
          title: "Standards Crosswalk Spreadsheet",
          description: "Editable sheet aligning AI activities to ISTE/ALA competencies.",
          type: "spreadsheet",
          url: "https://cdn.liblearn.com/resources/ai-literacy-crosswalk.xlsx",
        },
      ],
      variants: [
        {
          type: "summary",
          title: "At-a-Glance Map",
          content: `You're not starting from scratch.\n- Wherever you teach search and fact‑checking, add AI.\n- Wherever you teach privacy, talk about what happens to data in AI tools.\n- Wherever you help people create, name when AI is helpful and when it's not safe.`,
        },
      ],
    },
    {
      title: "Assessment Methods",
      type: "article" as const,
      order: 3,
      durationMinutes: 12,
      estimatedReadTime: 6,
      content: `# How Do We Know This Helped Anyone?

Most of us have sat through “evaluation” talks that felt like paperwork, not care. This version is about finding out whether your AI sessions are actually helping real people, without turning staff into data machines.

---

## Start with feelings and safety, not scores

Instead of “Did you enjoy this?”, try questions that matter:

- “Did you feel respected during this session?”
- “Did anything feel unsafe, confusing, or too fast?”
- “Is there something you wish we had done differently?”

You can collect this in quick ways:

- One-minute exit slips on paper.
- A few sticky notes on a wall: “Keep / Change / Stop.”
- Quiet conversations after the session, especially with folks who don't speak up in the group.

These answers tell you whether the space itself is working, especially for people who are usually pushed to the margins.

---

## Notice what people can do now

Next, look for small, concrete shifts:

- Can someone point out a place AI might be risky for a patron in your community?
- Can they list two questions to ask before trusting an AI answer?
- Do they know at least one situation where your branch has chosen *not* to use AI?

You don't need fancy tests. You can:

- Ask people to circle statements that feel true now but didn't before.
- Run a simple “before / after” checklist at the start and end.
- Listen to how staff explain AI to each other in the days after.

---

## Watch for behavior in the wild

Over the next few weeks, pay attention to what actually changes:

- Do staff start saying “Let's double‑check that” more often when AI is involved?
- Are they setting clearer boundaries with patrons around what they can and can't do with AI?
- Does anyone bring up AI harms or safety questions in meetings who never would have before?

You can jot these down as short stories, not spreadsheets. One strong story can be more honest than a dozen vague metrics.

---

## Keep it humane with leadership

When you talk to directors, boards, or funders about “results,” don't promise miracles. Try something like:

- “Staff are more comfortable saying no when a tool feels unsafe, and more confident explaining why.”
- “We're hearing patrons name specific AI worries, which means they trust us enough to bring them up.”
- “We've made small policy changes—like not pasting sensitive text into AI tools—that reduce risk for our community.”

These are real outcomes. They show that you're protecting people, not just running trendy programs.

---

## One question to come back to

After each AI-related program, ask yourself and your team:

> “If someone from our most marginalized patron group had been in the room, would this have helped them, ignored them, or made things worse?”

If the honest answer is “ignored” or “worse,” that's not a failure—it's a signal. Adjust the next session, and keep going.
`,
    },
    {
      title: "Research Foundations Quiz",
      type: "quiz" as const,
      order: 4,
      durationMinutes: 10,
      quizConfig: {
        passingScore: 70,
        shuffleQuestions: false,
        showCorrectAnswers: true,
        questions: [
          {
            id: "rf-1",
            type: "multiple-choice",
            question: "According to Knowles' adult learning theory, adults are primarily motivated by:",
            options: [
              "External rewards like certificates",
              "Internal factors like personal growth and job satisfaction",
              "Competition with peers",
              "Fear of falling behind"
            ],
            correctAnswer: 1,
            explanation: "Adults are primarily motivated by internal factors—personal growth, job satisfaction, and quality of life improvements."
          },
          {
            id: "rf-2",
            type: "multiple-choice",
            question: "Freire's concept of 'problem-posing education' suggests that AI literacy should:",
            options: [
              "Present AI as a series of facts to memorize",
              "Focus only on technical skills",
              "Explore AI through questions and dialogue",
              "Avoid discussing AI limitations"
            ],
            correctAnswer: 2,
            explanation: "Problem-posing education presents learning as a set of questions to explore together, not a one-way transfer of information."
          },
          {
            id: "rf-3",
            type: "multiple-choice",
            question: "In Kirkpatrick's model, measuring whether learners can identify AI-generated content is an example of:",
            options: [
              "Level 1: Reaction",
              "Level 2: Learning",
              "Level 3: Behavior",
              "Level 4: Results"
            ],
            correctAnswer: 1,
            explanation: "Level 2 (Learning) measures whether learners gained knowledge or skills from the training."
          },
          {
            id: "rf-4",
            type: "true-false",
            question: "Adult learners prefer subject-centered learning over problem-centered learning.",
            correctAnswer: false,
            explanation: "Adults are problem-centered rather than subject-centered. They prefer learning that helps them solve real-life challenges."
          },
          {
            id: "rf-5",
            type: "multiple-choice",
            question: "Which is NOT one of the ALA digital literacy competencies mentioned?",
            options: [
              "Information Literacy",
              "Digital Creation",
              "Coding Proficiency",
              "Privacy & Security"
            ],
            correctAnswer: 2,
            explanation: "The ALA emphasizes Information Literacy, Digital Creation, Privacy & Security, and Civic Engagement. Coding is not a core competency."
          }
        ]
      }
    }
  ],

  // Module 1: Community Assessment
  "Phase 1: Community Assessment & Goal Setting": [
    {
      title: "Understanding Your Learning Community",
      type: "article" as const,
      order: 0,
      durationMinutes: 15,
      estimatedReadTime: 8,
      summary: "Assess current AI exposure, confidence levels, and preferred modalities before designing instruction.",
      sensoryNotes: "Includes brainstorming prompts; encourage quiet spaces and scheduled check-ins every few minutes.",
      preferredBreakInterval: 8,
      audioNarrationUrl: "https://cdn.liblearn.com/audio/learning-community.mp3",
      content: `# Understanding Your Learning Community

## Learning Objective
Identify your community's specific AI literacy needs and existing knowledge levels.

## Why Assessment Matters

Every effective educational program begins with understanding learners. Without assessment, you risk:
- Teaching content learners already know
- Skipping foundational concepts they need
- Missing the topics most relevant to your community
- Creating programs that don't match learning preferences

## Assessment Methods

### 1. Surveys
Gather quantitative data on:
- Current AI awareness and usage
- Comfort levels with technology
- Topics of interest
- Preferred learning formats
- Scheduling availability

**Sample Survey Questions:**
- Have you used any AI tools like ChatGPT, Siri, or Alexa? (Yes/No/Unsure)
- On a scale of 1-5, how confident are you in evaluating whether content was created by AI?
- Which topics interest you most? (Check all that apply)

### 2. Interviews
Gather qualitative insights through:
- One-on-one conversations with community members
- Focus groups with specific populations
- Informal conversations at the reference desk

**Sample Interview Questions:**
- What have you heard about AI in the news?
- What concerns or excites you about AI?
- How do you currently use technology in your daily life?

### 3. Observation
Notice patterns in:
- Questions patrons ask about technology
- Types of assistance requested
- Resources already being used
- Pain points with existing technology

## Avoiding Common Pitfalls

- **Don't assume low awareness**: Many adults have used AI without recognizing it
- **Don't survey only existing library users**: Reach out to underserved populations
- **Don't just ask what people want to learn**: Also assess what they need
`,
      resources: [
        {
          title: "Community Survey Template",
          description: "Editable survey with inclusive language and ND-friendly pacing tips.",
          type: "document",
          url: "https://cdn.liblearn.com/resources/community-survey-template.docx",
        },
        {
          title: "Focus Group Script (Sensory-Friendly)",
          description: "Script with built-in pauses, fidget suggestions, and grounding prompts.",
          type: "script",
          url: "https://cdn.liblearn.com/resources/focus-group-script.pdf",
        },
      ],
      variants: [
        {
          type: "summary",
          title: "Quick Checklist",
          content: `1. Send survey\n2. Host ND-friendly focus group\n3. Observe tech questions`,
        },
        {
          type: "reflection",
          title: "Journal Prompt",
          content: "Recall a time a patron's need surprised you. How would this assessment plan surface that earlier?",
        },
      ],
    },
    {
      title: "Institutional Readiness Evaluation",
      type: "article" as const,
      order: 1,
      durationMinutes: 12,
      estimatedReadTime: 6,
      summary: "Score staff capacity, technology, funding, and partnerships to see whether you're ready for AI literacy pilots or need more prep.",
      sensoryNotes: "Includes checklist/table content; provide high-contrast mode and encourage note-taking breaks.",
      preferredBreakInterval: 6,
      audioNarrationUrl: "https://cdn.liblearn.com/audio/institutional-readiness.mp3",
      visualAidUrl: "https://cdn.liblearn.com/visuals/readiness-radar.png",
      content: `# Institutional Readiness Evaluation

## Learning Objective
Assess your library's capacity for delivering AI literacy programming.

## Staff Readiness

### Knowledge Assessment
- What do staff members currently know about AI?
- Who has experience with AI tools?
- What training gaps exist?

### Comfort Levels
- Are staff comfortable discussing AI?
- Can they answer basic patron questions?
- Are they willing to learn alongside patrons?

### Time & Capacity
- Who can dedicate time to program development?
- What existing responsibilities might need adjustment?
- Is there budget for professional development?

## Resource Assessment

### Technology
- What devices are available for programming?
- Is internet bandwidth sufficient?
- Are there private spaces for sensitive discussions?

### Budget
- Is there funding for materials?
- Can you partner with others for resources?
- Are there grants available?

### Partnerships
- Which community organizations share this goal?
- Are there local experts who could assist?
- What consortial resources are available?

## Organizational Support

### Leadership Buy-In
- Does administration support AI literacy programming?
- How does this align with strategic priorities?
- What metrics will demonstrate success?

### Policy Considerations
- Are there policies about AI tool usage?
- How will you handle misinformation concerns?
- What privacy considerations exist?

## Readiness Checklist

Rate your library on each dimension (1-5):

| Dimension | Score |
|-----------|-------|
| Staff AI knowledge | ___ |
| Staff comfort with topic | ___ |
| Time availability | ___ |
| Technology resources | ___ |
| Budget/funding | ___ |
| Leadership support | ___ |
| Community partnerships | ___ |

**Total: ___/35**

- 28-35: Ready for comprehensive programming
- 20-27: Ready for pilot programs with some preparation
- Below 20: Focus on staff development and resource building first
`,
      resources: [
        {
          title: "Readiness Scorecard",
          description: "Google Sheet template with conditional formatting and ND-friendly pacing cues.",
          type: "spreadsheet",
          url: "https://cdn.liblearn.com/resources/ai-readiness-scorecard.xlsx",
        },
        {
          title: "Leadership Brief Template",
          description: "Scripted one-pager for briefing directors, including sensory-safe messaging.",
          type: "document",
          url: "https://cdn.liblearn.com/resources/leadership-brief-template.docx",
        },
      ],
      variants: [
        {
          type: "summary",
          title: "Snapshot View",
          content: `Rate staff, tech, funding, leadership, partnerships. 28+ = ready, 20-27 = pilot, <20 = prep.`,
        },
        {
          type: "script",
          title: "Facilitator Talking Points",
          content: "Introduce the scorecard, pause after each domain, invite sensations check-ins, and normalize taking time.",
        },
      ],
    },
    {
      title: "Asset Mapping",
      type: "tutorial" as const,
      order: 2,
      durationMinutes: 20,
      summary: "A guided tutorial to document internal and community assets, surface gaps, and create a shareable map for AI programming.",
      sensoryNotes: "Hands-on activity with optional drawing—offer tactile tools and prompt breaks between steps.",
      preferredBreakInterval: 5,
      audioNarrationUrl: "https://cdn.liblearn.com/audio/asset-mapping.mp3",
      tutorialSteps: [
        {
          step: 1,
          title: "Identify Internal Assets",
          instruction: "List the strengths, skills, and resources already present within your library.",
          hint: "Consider staff expertise, existing programs, physical spaces, technology, and collections.",
          content: `Start by documenting what you already have:

**Staff Assets:**
- Technology-comfortable staff members
- Staff with teaching/training experience
- Subject matter experts in related areas
- Bilingual or multilingual staff

**Program Assets:**
- Existing digital literacy programs
- Technology help sessions
- Book clubs or discussion groups
- Partnerships already in place

**Physical Assets:**
- Computer labs or learning spaces
- Private rooms for sensitive discussions
- Accessible facilities
- Equipment for demonstrations`,
        },
        {
          step: 2,
          title: "Map Community Assets",
          instruction: "Identify resources and expertise in your broader community.",
          hint: "Think about local businesses, educational institutions, community organizations, and individual experts.",
          content: `Look beyond your library walls:

**Educational Partners:**
- Local colleges and universities
- K-12 schools with technology programs
- Adult education centers
- Continuing education providers

**Business & Industry:**
- Tech companies willing to volunteer
- Local businesses using AI
- Professional associations
- Chambers of commerce

**Community Organizations:**
- Senior centers
- Workforce development agencies
- Immigrant/refugee services
- Disability advocacy groups

**Individual Experts:**
- Retired tech professionals
- Academic researchers
- Enthusiastic hobbyists
- Community members with AI experience`,
        },
        {
          step: 3,
          title: "Identify Gaps and Opportunities",
          instruction: "Compare your assets to your community needs to find gaps and opportunities.",
          hint: "Where do assets not meet needs? Where are there unexpected strengths?",
          content: `Create a simple gap analysis:

| Community Need | Available Assets | Gap? |
|---------------|-----------------|------|
| Basic AI awareness | Existing tech programs | No |
| Job-related AI skills | No current offering | Yes |
| AI safety for seniors | Senior center partnership | Potential |
| Bilingual instruction | Spanish-speaking staff | Partial |

**Questions to Consider:**
- What needs are not being met by any community organization?
- Where could partnerships multiply your impact?
- What unique role can the library play?
- What assets are underutilized?`,
        },
        {
          step: 4,
          title: "Document and Share",
          instruction: "Create a shareable asset map for your team and stakeholders.",
          hint: "Visual formats often work better than long documents.",
          content: `Your asset map should be:

**Accessible**: Easy for all staff to find and reference
**Updated**: Reviewed and revised regularly
**Actionable**: Connected to specific program opportunities
**Visual**: Consider a diagram or infographic

**Sample Format:**
Create a simple spreadsheet or visual map with:
- Asset name/description
- Contact person
- How it could support AI literacy
- Current relationship status
- Next steps

This becomes a living document that guides partnership development and program planning.`,
        }
      ],
      resources: [
        {
          title: "Asset Mapping Canvas",
          description: "Printable/poster-size canvas with color-safe regions.",
          type: "image",
          url: "https://cdn.liblearn.com/resources/asset-canvas.png",
        },
        {
          title: "Template Spreadsheet",
          description: "Prebuilt sheet for tracking assets, contacts, and sensory considerations.",
          type: "spreadsheet",
          url: "https://cdn.liblearn.com/resources/asset-map.xlsx",
        },
        {
          title: "Breathing Prompt Audio",
          description: "60-second grounding audio to use between tutorial steps.",
          type: "focus-tool",
          url: "https://cdn.liblearn.com/audio/focus-breathing.mp3",
        },
      ],
      variants: [
        {
          type: "summary",
          title: "4-Step Cue Card",
          content: `1. List internal assets\n2. List community assets\n3. Spot gaps\n4. Share visually`,
        },
        {
          type: "interactive",
          title: "Miro Board Template",
          payload: { url: "https://miro.com/app/board/asset-map-template" },
          description: "Collaborative board for remote teams.",
        },
      ],
    },
    {
      title: "Learning Goal Development",
      type: "article" as const,
      order: 3,
      durationMinutes: 12,
      estimatedReadTime: 6,
      summary: "Translate assessment data into SMART learning goals aligned with library priorities.",
      sensoryNotes: "Concept-dense; surface Quick Scan mode and provide scratch space for goal drafts.",
      preferredBreakInterval: 6,
      audioNarrationUrl: "https://cdn.liblearn.com/audio/learning-goals.mp3",
      content: `# Learning Goal Development

## Learning Objective
Create learning goals aligned with your library's mission and community needs.

## From Needs to Goals

Transform your assessment findings into clear, actionable learning goals.

### The SMART Framework

**Specific**: What exactly will learners be able to do?
- Weak: "Understand AI"
- Strong: "Identify three ways AI is used in everyday life"

**Measurable**: How will you know they achieved it?
- Weak: "Appreciate AI risks"
- Strong: "Evaluate an AI-generated article for accuracy using a checklist"

**Achievable**: Is this realistic for your learners and resources?
- Consider: Time available, starting knowledge, support resources

**Relevant**: Does this matter to your community?
- Connect to: Daily life, work needs, civic participation

**Time-bound**: By when?
- "By the end of this 90-minute session..."
- "After completing this 4-week series..."

## Sample Learning Goals by Level

### Awareness Level
- Recognize when AI is being used in everyday tools and services
- Describe three common applications of AI in daily life
- Explain the difference between AI and traditional software

### Practical Skills Level
- Use an AI chatbot to accomplish a specific task
- Evaluate AI-generated content for accuracy and bias
- Adjust AI tool settings to improve results

### Critical Thinking Level
- Analyze the potential benefits and risks of AI in specific contexts
- Develop personal guidelines for AI tool usage
- Advocate for responsible AI practices in their community

## Aligning with Mission

Connect your goals to your library's strategic priorities:

| Library Priority | AI Literacy Goal |
|-----------------|------------------|
| Digital equity | Ensure all community members can access and use AI tools |
| Workforce development | Prepare job seekers for AI-enhanced workplaces |
| Civic engagement | Enable informed participation in AI policy discussions |
| Lifelong learning | Build foundation for ongoing AI skill development |

## Reflection
Write 2-3 SMART learning goals for your first AI literacy program.
`,
      resources: [
        {
          title: "SMART Goal Worksheet",
          description: "Fillable PDF with prompts plus pacing reminders.",
          type: "pdf",
          url: "https://cdn.liblearn.com/resources/smart-goal-worksheet.pdf",
        },
        {
          title: "Goal Examples Deck",
          description: "Slides with library-specific SMART goals for inspiration.",
          type: "presentation",
          url: "https://cdn.liblearn.com/resources/goal-examples-slides.pdf",
        },
      ],
      variants: [
        {
          type: "summary",
          title: "SMART Acronym Card",
          content: `Specific - Measurable - Achievable - Relevant - Time-bound.`,
        },
        {
          type: "reflection",
          title: "Goal Journal",
          content: "Describe one learner persona and craft a SMART goal tailored to them, noting sensory needs.",
        },
      ],
    },
    {
      title: "Phase 1 Self-Assessment",
      type: "quiz" as const,
      order: 4,
      durationMinutes: 8,
      quizConfig: {
        passingScore: 80,
        shuffleQuestions: false,
        showCorrectAnswers: true,
        questions: [
          {
            id: "p1-1",
            type: "multiple-choice",
            question: "Which assessment method is best for gathering in-depth qualitative insights about community AI concerns?",
            options: [
              "Online surveys",
              "One-on-one interviews",
              "Usage statistics",
              "Pre/post tests"
            ],
            correctAnswer: 1,
            explanation: "Interviews allow for open-ended exploration of concerns, experiences, and needs that surveys might miss."
          },
          {
            id: "p1-2",
            type: "true-false",
            question: "When assessing community needs, you should only survey existing library users.",
            correctAnswer: false,
            explanation: "You should also reach out to underserved populations who may not currently use the library but could benefit from AI literacy programming."
          },
          {
            id: "p1-3",
            type: "multiple-choice",
            question: "A SMART learning goal must be all of the following EXCEPT:",
            options: [
              "Specific and Measurable",
              "Achievable and Relevant",
              "Time-bound",
              "Technology-dependent"
            ],
            correctAnswer: 3,
            explanation: "SMART stands for Specific, Measurable, Achievable, Relevant, and Time-bound. Technology-dependence is not a SMART criterion."
          },
          {
            id: "p1-4",
            type: "multiple-choice",
            question: "Asset mapping should include:",
            options: [
              "Only internal library resources",
              "Only external community partners",
              "Both internal and external resources",
              "Only technology resources"
            ],
            correctAnswer: 2,
            explanation: "Effective asset mapping identifies both internal library strengths and external community resources that can support programming."
          }
        ]
      }
    }
  ],

  // Module 2: Curriculum Design
  "Phase 2: Curriculum Design & Adaptation": [
    {
      title: "Learning Pathway Development",
      type: "article" as const,
      order: 0,
      durationMinutes: 15,
      estimatedReadTime: 8,
      content: `# Learning Pathway Development

## Learning Objective
Design learning progressions that move from basic to advanced AI literacy concepts.

## Scaffolded Learning

Effective AI literacy education builds skills progressively. Each level prepares learners for the next.

### Level 1: AI Awareness
*"What is AI and where do I encounter it?"*

**Topics:**
- AI in everyday life (voice assistants, recommendations, autocomplete)
- Brief history and current state of AI
- Common misconceptions about AI
- AI vs. automation vs. algorithms

**Activities:**
- "AI Safari": Identify AI in daily routines
- Discussion: Experiences with AI tools
- Demo: Compare AI and non-AI tools

### Level 2: AI Exploration
*"How do AI tools work and what can they do?"*

**Topics:**
- Types of AI (generative, predictive, classification)
- How AI "learns" (simplified)
- Capabilities and limitations
- Introduction to prompting

**Activities:**
- Hands-on: Using ChatGPT or similar tools
- Experiment: Same prompt, different results
- Create: AI-assisted projects (art, writing)

### Level 3: Critical AI Literacy
*"How do I evaluate and use AI responsibly?"*

**Topics:**
- Evaluating AI outputs for accuracy
- Bias in AI systems
- Privacy and data considerations
- Ethical implications

**Activities:**
- Analyze: Compare AI outputs to verified sources
- Case studies: AI failures and successes
- Develop: Personal AI usage guidelines

### Level 4: AI Fluency
*"How do I integrate AI effectively into my life and work?"*

**Topics:**
- Advanced prompting techniques
- AI for specific domains (work, creativity, research)
- Staying current with AI developments
- Contributing to AI policy discussions

**Activities:**
- Project: Solve a real problem using AI
- Teach: Share knowledge with others
- Advocate: Engage with AI policy

## Flexible Pathways

Not everyone starts at Level 1. Use assessment to place learners appropriately.

Create multiple entry points:
- Quick-start sessions for tech-comfortable learners
- Extended foundations for those new to technology
- Topic-specific workshops (AI for job seekers, AI for creatives)
`,
    },
    {
      title: "Activity Design Principles",
      type: "article" as const,
      order: 1,
      durationMinutes: 12,
      estimatedReadTime: 6,
      content: `# Activity Design Principles

## Learning Objective
Apply active learning principles to create engaging AI literacy activities.

## Active Learning Essentials

Research consistently shows that active learning outperforms passive lecture. For AI literacy, this is especially important because:

- AI tools require hands-on practice
- Understanding comes through experimentation
- Learners retain more when they teach others
- Critical thinking develops through discussion

## The 10-2 Principle

For every 10 minutes of content, include 2 minutes of learner activity.

**10 minutes**: Introduction to AI image generation
**2 minutes**: Turn to a partner and share one thing that surprised you

**10 minutes**: How to write effective prompts
**2 minutes**: Try writing a prompt for a simple task

## Activity Types for AI Literacy

### Demonstrations
Instructor shows AI tools in action while narrating thought process.
- Show real-time prompting and results
- Model evaluation of outputs
- Demonstrate recovery from poor results

### Guided Practice
Learners follow along with structured exercises.
- Step-by-step tutorials with clear outcomes
- Troubleshooting checkpoints
- Partner support encouraged

### Exploratory Practice
Learners experiment within defined parameters.
- "Try to get the AI to..."
- Compare results with peers
- Discover through trial and error

### Discussion & Reflection
Learners process experiences together.
- What worked? What didn't?
- Ethical dilemmas and scenarios
- Connections to personal contexts

### Creation Projects
Learners apply skills to meaningful tasks.
- AI-assisted writing or art
- Problem-solving challenges
- Teach-back presentations

## Inclusive Design

Design activities that work for diverse learners:
- Multiple ways to participate (verbal, written, visual)
- Varied group sizes (solo, pairs, small groups)
- Adjustable difficulty levels
- Alternative formats for accessibility
`,
    },
    {
      title: "Assessment Planning",
      type: "article" as const,
      order: 2,
      durationMinutes: 10,
      estimatedReadTime: 5,
      content: `# Assessment Planning

## Learning Objective
Design assessments that measure knowledge, skills, and behavior change.

## Assessment Types

### Formative Assessment (During Learning)
Check understanding as you go to adjust instruction.

**Examples:**
- Quick polls: "Thumbs up/down if you're following"
- Exit tickets: "One thing you learned, one question you have"
- Practice exercises with immediate feedback
- Observation of hands-on activities

### Summative Assessment (After Learning)
Measure achievement of learning objectives.

**Examples:**
- Skills demonstrations
- Quizzes or knowledge checks
- Project completion
- Self-assessment rubrics

## Measuring AI Literacy

### Knowledge Indicators
- Can define AI in simple terms
- Can identify AI in everyday tools
- Can explain AI limitations
- Can describe ethical considerations

### Skill Indicators
- Can use an AI tool for a specific task
- Can write effective prompts
- Can evaluate AI output accuracy
- Can adjust approach based on results

### Behavior Indicators
- Uses AI tools appropriately
- Applies critical evaluation habits
- Shares knowledge with others
- Engages in ongoing learning

## Practical Assessment Tools

### Quick Knowledge Check
5-question quiz covering:
1. AI definition/recognition
2. Capabilities and limitations
3. Evaluation strategies
4. Ethical considerations
5. Practical application

### Skills Rubric
Rate 1-4 on:
- Prompt writing quality
- Output evaluation accuracy
- Tool selection appropriateness
- Problem-solving approach

### Behavior Survey (30-day follow-up)
- Frequency of AI tool use
- Types of tasks attempted
- Challenges encountered
- Resources accessed for continued learning
`,
    },
    {
      title: "Resource Selection",
      type: "tutorial" as const,
      order: 3,
      durationMinutes: 20,
      tutorialSteps: [
        {
          step: 1,
          title: "Evaluate AI Tools for Education",
          instruction: "Assess AI tools for appropriateness in library settings.",
          hint: "Consider accessibility, cost, privacy, and learning value.",
          content: `When selecting AI tools for educational use, evaluate:

**Accessibility**
- Free or low-cost options available?
- Works without account creation?
- Accessible on library computers?
- Screen reader compatible?

**Privacy**
- What data is collected?
- Is data used for training?
- Age restrictions?
- Appropriate for public settings?

**Educational Value**
- Demonstrates core AI concepts?
- Appropriate difficulty level?
- Results suitable for discussion?
- Engaging for adult learners?

**Practical Considerations**
- Reliable availability?
- Reasonable speed?
- Helpful error messages?
- Consistent behavior?`,
        },
        {
          step: 2,
          title: "Curate Supporting Materials",
          instruction: "Gather resources that support learning without requiring AI access.",
          hint: "Include handouts, guides, video resources, and discussion materials.",
          content: `Not all learning requires live AI access. Create/curate:

**Reference Materials**
- Glossary of AI terms
- Comparison charts of AI tools
- FAQ documents
- Quick reference guides

**Visual Aids**
- Infographics on AI concepts
- Flowcharts for decision-making
- Screenshots of common interfaces
- Before/after examples

**Discussion Prompts**
- Scenario cards for ethical discussions
- Case studies of AI use
- Debate topics
- Reflection questions

**Take-Home Resources**
- Practice exercise guides
- Recommended resources list
- Local support contact info
- Next steps pathways`,
        },
        {
          step: 3,
          title: "Plan for Technology Failures",
          instruction: "Create backup plans for when technology doesn't cooperate.",
          hint: "Every session should be deliverable without live AI access.",
          content: `Technology will fail. Be prepared:

**Pre-Session**
- Test all tools on library equipment
- Prepare screenshots/recordings as backups
- Have offline activities ready
- Know your escalation contacts

**Common Issues & Solutions**

| Problem | Backup Plan |
|---------|-------------|
| AI tool down | Use screenshots + discussion |
| Slow internet | Pre-recorded demonstrations |
| Too many users | Pair/group activities |
| Unexpected outputs | Teaching moment about unpredictability |

**Alternative Activities**
- Discussion-based learning
- Paper-based evaluations
- Video demonstrations
- Peer teaching exercises

**Communicating Issues**
- Acknowledge the problem
- Explain what's happening
- Pivot smoothly to backup
- Follow up after session`,
        },
        {
          step: 4,
          title: "Adapt for Your Context",
          instruction: "Customize resources for your specific community.",
          hint: "Generic resources need local adaptation to be effective.",
          content: `Make resources relevant to your community:

**Language & Reading Level**
- Simplify jargon
- Translate key materials
- Use familiar examples
- Test with representative learners

**Cultural Relevance**
- Local examples and references
- Diverse representation
- Culturally sensitive topics
- Community-specific concerns

**Accessibility**
- Large print versions
- Audio alternatives
- Visual descriptions
- Multiple formats

**Local Context**
- Library-specific procedures
- Local resource recommendations
- Community partner information
- Follow-up opportunities

**Feedback Loop**
After each session:
- What worked?
- What needs revision?
- What should be added?
- Update for next time`,
        }
      ],
    },
    {
      title: "Phase 2 Knowledge Check",
      type: "quiz" as const,
      order: 4,
      durationMinutes: 8,
      quizConfig: {
        passingScore: 75,
        shuffleQuestions: false,
        showCorrectAnswers: true,
        questions: [
          {
            id: "p2-1",
            type: "multiple-choice",
            question: "The 10-2 principle suggests:",
            options: [
              "Sessions should be 10-2 hours long",
              "For every 10 minutes of content, include 2 minutes of learner activity",
              "Limit groups to 10 learners with 2 instructors",
              "Repeat concepts 10 times for 2% better retention"
            ],
            correctAnswer: 1,
            explanation: "The 10-2 principle balances content delivery with active learner engagement to improve retention."
          },
          {
            id: "p2-2",
            type: "multiple-choice",
            question: "Which is an example of formative assessment?",
            options: [
              "Final project presentation",
              "Exit ticket asking 'one thing you learned'",
              "Course completion certificate",
              "30-day follow-up survey"
            ],
            correctAnswer: 1,
            explanation: "Formative assessment checks understanding during learning. Exit tickets provide immediate feedback to adjust instruction."
          },
          {
            id: "p2-3",
            type: "true-false",
            question: "Every AI literacy session should have a backup plan that works without live AI access.",
            correctAnswer: true,
            explanation: "Technology will fail. Prepared instructors have offline alternatives ready for any session."
          },
          {
            id: "p2-4",
            type: "multiple-choice",
            question: "When adapting resources for your community, you should consider all EXCEPT:",
            options: [
              "Language and reading level",
              "Cultural relevance",
              "Making content more complex to impress learners",
              "Local context and examples"
            ],
            correctAnswer: 2,
            explanation: "Adaptation should make content more accessible and relevant, not more complex. Simplify jargon and use familiar examples."
          }
        ]
      }
    }
  ],

  // Module 3: Implementation
  "Phase 3: Implementation & Facilitation": [
    {
      title: "Staff Preparation",
      type: "article" as const,
      order: 0,
      durationMinutes: 12,
      estimatedReadTime: 6,
      content: `# Staff Preparation

## Learning Objective
Prepare staff to confidently facilitate AI literacy sessions.

## Building Staff Confidence

Staff don't need to be AI experts to teach AI literacy. They need:
- Basic familiarity with key tools
- Comfort saying "I don't know, let's find out together"
- Understanding of educational goals
- Practice with likely questions

## Preparation Strategies

### Knowledge Building
- Complete the same training you'll offer patrons
- Explore AI tools independently
- Read/watch curated resources
- Discuss with colleagues

### Practice Sessions
- Run mock sessions with staff as learners
- Practice responding to common questions
- Role-play difficult scenarios
- Time your segments

### Ongoing Support
- Designated support person during sessions
- Debrief after each session
- Regular skill refreshers
- Community of practice with peers

## Handling "I Don't Know"

It's okay not to know everything. Model good learning behavior:

**Instead of...** | **Try...**
"I don't know" | "Great question. Let's explore that together."
"That's too advanced" | "That's beyond today's scope, but here's a resource..."
"AI can't do that" | "I'm not sure—let's test it and see."
"You're wrong about AI" | "Interesting perspective. What makes you think that?"

## Question Preparation

Common questions to prepare for:
- "Is AI going to take my job?"
- "Is AI dangerous?"
- "How do I know if something is AI-generated?"
- "Can AI really [specific capability]?"
- "What about privacy?"

Develop talking points, not scripts. Authenticity matters more than perfect answers.
`,
    },
    {
      title: "Creating Inclusive Learning Environments",
      type: "article" as const,
      order: 1,
      durationMinutes: 15,
      estimatedReadTime: 8,
      content: `# Creating Inclusive Learning Environments

## Learning Objective
Design and facilitate AI literacy sessions that welcome diverse learners.

## Physical Environment

### Space Setup
- Arrange seating for visibility and participation
- Ensure accessible paths and seating options
- Position screens for all to see
- Check lighting and acoustics

### Technology Access
- Test equipment before sessions
- Have backup devices available
- Ensure assistive technology compatibility
- Provide headphones if needed

### Materials
- Large print handouts available
- Digital copies for screen readers
- Visual supports for verbal content
- Fidget tools and comfort items welcome

## Psychological Safety

### Setting Expectations
- "There are no stupid questions"
- "We're all learning together"
- "It's okay to not know"
- "Your experiences matter"

### Inclusive Language
- Avoid jargon or define it immediately
- Use "we" not "you should know this"
- Acknowledge diverse perspectives
- Avoid assumptions about prior knowledge

### Responding to Mistakes
- Normalize errors as part of learning
- Celebrate productive struggle
- Provide private feedback when possible
- Model recovery from your own mistakes

## Addressing Diverse Learners

### Technology Comfort Varies
- Pair tech-comfortable with less comfortable
- Allow self-pacing when possible
- Provide extra support without singling out
- Celebrate all levels of progress

### Learning Styles Differ
- Combine verbal, visual, and hands-on
- Offer multiple ways to participate
- Allow thinking time before discussion
- Vary activity types throughout

### Life Experiences Matter
- Some may have negative tech experiences
- Some may fear AI for valid reasons
- Some may have encountered AI bias
- Some may have professional AI experience

### Specific Populations

**Seniors**:
- Larger fonts and clear visuals
- Patience with pace
- Connect to familiar experiences
- Address relevant concerns (scams, privacy)

**Job Seekers**:
- Focus on practical applications
- Discuss workplace AI honestly
- Build transferable skills
- Provide take-away resources

**Non-Native Speakers**:
- Speak clearly and moderate pace
- Visual supports essential
- Translate key materials if possible
- Pair with bilingual buddies

**People with Disabilities**:
- Follow accessibility best practices
- Ask about needed accommodations
- Flexible participation options
- Don't make assumptions
`,
    },
    {
      title: "Facilitation Techniques",
      type: "article" as const,
      order: 2,
      durationMinutes: 15,
      estimatedReadTime: 8,
      content: `# Facilitation Techniques

## Learning Objective
Apply effective facilitation strategies for adult AI literacy education.

## Opening Strong

The first five minutes set the tone.

**Welcome & Orientation**
- Greet participants warmly
- Explain logistics (restrooms, breaks, wifi)
- State objectives clearly
- Connect to their interests/needs

**Activator Activity**
Start with something that:
- Gets everyone participating
- Surfaces prior knowledge
- Creates curiosity
- Builds community

**Example Openers:**
- "What's one AI tool you've used, even accidentally?"
- "Quick poll: Is AI mostly helpful, mostly harmful, or somewhere in between?"
- "Turn to a neighbor and share one thing you're curious about with AI."

## Managing Discussions

### Encouraging Participation
- Wait 10 seconds after questions
- Use think-pair-share structure
- Call on volunteers, not victims
- Validate all contributions

### Handling Dominant Voices
- "Let's hear from someone who hasn't spoken yet"
- Use small group discussions
- Provide written response options
- Redirect gently: "Thanks, [name]. Who else has thoughts?"

### Managing Tangents
- Acknowledge: "That's an interesting point..."
- Park it: "Let's add that to our 'parking lot' for later"
- Redirect: "For now, let's focus on..."
- Connect: "That relates to our next topic..."

### Addressing Misconceptions
- Don't embarrass the learner
- Ask clarifying questions first
- Offer alternative perspectives
- Use evidence, not authority

## Pacing & Energy

### Reading the Room
Signs of engagement:
- Eye contact, nodding
- Questions and comments
- Active note-taking
- Laughter and reactions

Signs of disengagement:
- Checking phones
- Side conversations
- Glazed expressions
- Restlessness

### Adjustments
- Insert stretch breaks
- Switch activity types
- Increase interaction
- Check for confusion
- Speed up or slow down

## Closing Well

**Summarize Key Points**
- Return to learning objectives
- Highlight what was covered
- Preview what comes next

**Enable Action**
- Specific next steps
- Resources to take home
- How to get help
- Opportunities to continue

**Gather Feedback**
- Brief exit survey
- What worked? What didn't?
- Topics for future sessions
- General reactions
`,
    },
    {
      title: "Handling Difficult Situations",
      type: "interactive" as const,
      order: 3,
      durationMinutes: 20,
      interactiveConfig: {
        type: "scenarios",
        title: "Facilitation Challenges",
        description: "Practice responding to common difficult situations in AI literacy sessions.",
        scenarios: [
          {
            id: "scenario-1",
            title: "The AI Skeptic",
            situation: "A participant interrupts frequently to express that AI is 'just hype' and 'will never work properly.' Others seem uncomfortable.",
            options: [
              {
                response: "Dismiss their concerns and ask them to keep comments to themselves",
                feedback: "This approach could make the participant feel unwelcome and shut down valuable discussion."
              },
              {
                response: "Acknowledge their perspective and redirect to specific examples",
                feedback: "Good approach! Validating concerns while refocusing on evidence helps maintain productive discussion.",
                correct: true
              },
              {
                response: "Argue with specific counterexamples to prove them wrong",
                feedback: "Debates can escalate and derail the session. Acknowledge, redirect, and move on."
              }
            ],
            reflection: "Skepticism can be healthy. Acknowledge it, but don't let one voice dominate the room."
          },
          {
            id: "scenario-2",
            title: "Technology Failure",
            situation: "You're about to demonstrate an AI tool and it's not loading. Participants are waiting.",
            options: [
              {
                response: "Keep trying to fix it while participants wait in silence",
                feedback: "Extended troubleshooting is frustrating for participants and wastes valuable time."
              },
              {
                response: "Apologize profusely and end the session early",
                feedback: "This abandons the learning opportunity. Technology issues are common—work around them."
              },
              {
                response: "Pivot to backup: discussion with screenshots or alternative activity",
                feedback: "Prepared facilitators have backups ready. Transition smoothly and keep learning happening.",
                correct: true
              }
            ],
            reflection: "Technology will fail. Your calm response models resilience and keeps learning on track."
          },
          {
            id: "scenario-3",
            title: "Inappropriate Content",
            situation: "During a hands-on exercise, a participant's AI generates inappropriate content. Others can see their screen.",
            options: [
              {
                response: "Ignore it and hope no one noticed",
                feedback: "Others likely noticed. Addressing it shows you maintain a safe learning environment."
              },
              {
                response: "Loudly announce what happened to warn others",
                feedback: "This embarrasses the participant and may create more disruption than necessary."
              },
              {
                response: "Quietly help them clear it, then use it as a teaching moment about AI limitations",
                feedback: "Discreet intervention protects dignity while turning the incident into learning.",
                correct: true
              }
            ],
            reflection: "AI tools can produce unexpected outputs. Handle discreetly and use as teaching opportunities about limitations."
          }
        ]
      }
    },
    {
      title: "Phase 3 Facilitation Check",
      type: "quiz" as const,
      order: 4,
      durationMinutes: 8,
      quizConfig: {
        passingScore: 75,
        shuffleQuestions: false,
        showCorrectAnswers: true,
        questions: [
          {
            id: "p3-1",
            type: "multiple-choice",
            question: "When a participant asks a question you don't know the answer to, the best response is:",
            options: [
              "Say 'I don't know' and move on",
              "Make up an answer to maintain credibility",
              "Say 'Great question. Let's explore that together' and investigate",
              "Tell them to look it up themselves later"
            ],
            correctAnswer: 2,
            explanation: "Modeling curiosity and collaborative learning is more valuable than having all the answers."
          },
          {
            id: "p3-2",
            type: "true-false",
            question: "The first five minutes of a session have little impact on overall session success.",
            correctAnswer: false,
            explanation: "The opening sets the tone, establishes safety, and builds engagement for the entire session."
          },
          {
            id: "p3-3",
            type: "multiple-choice",
            question: "Signs of participant disengagement include all of the following EXCEPT:",
            options: [
              "Checking phones frequently",
              "Asking clarifying questions",
              "Side conversations",
              "Glazed expressions"
            ],
            correctAnswer: 1,
            explanation: "Asking questions is a sign of engagement. Phone use, side conversations, and glazed expressions indicate disengagement."
          },
          {
            id: "p3-4",
            type: "multiple-choice",
            question: "When a dominant participant takes over discussion, an effective response is:",
            options: [
              "Let them continue—they're clearly engaged",
              "Publicly ask them to stop talking",
              "Use small groups and say 'Let's hear from someone new'",
              "End the discussion entirely"
            ],
            correctAnswer: 2,
            explanation: "Redirecting without embarrassing maintains relationships while creating space for other voices."
          }
        ]
      }
    }
  ],

  // Module 4: Assessment & Sustainability
  "Phase 4: Assessment & Continuous Improvement": [
    {
      title: "Measuring Learning Outcomes",
      type: "article" as const,
      order: 0,
      durationMinutes: 15,
      estimatedReadTime: 8,
      content: `# Measuring Learning Outcomes

## Learning Objective
Implement effective evaluation strategies for AI literacy programs.

## Evaluation Framework

Use Kirkpatrick's model to measure impact at multiple levels:

### Level 1: Reaction (Immediate)
*Did participants have a positive experience?*

**Methods:**
- Post-session satisfaction surveys
- Net Promoter Score (NPS)
- Informal feedback
- Observation of engagement

**Sample Questions:**
- "On a scale of 1-10, how valuable was this session?"
- "Would you recommend this to a friend or colleague?"
- "What was most useful? What could be improved?"
- "Did the session meet your expectations?"

**Interpreting Results:**
- High satisfaction ≠ high learning
- Look for patterns across sessions
- Act on specific, actionable feedback
- Track trends over time

### Level 2: Learning (Short-term)
*Did participants gain knowledge and skills?*

**Methods:**
- Pre/post knowledge assessments
- Skills demonstrations
- Discussion quality observation
- Self-reported confidence changes

**Sample Assessments:**
- Quiz on AI concepts
- Prompt writing exercise
- AI output evaluation task
- Confidence rating scale

**Interpreting Results:**
- Compare pre to post scores
- Note which concepts are challenging
- Identify gaps for future sessions
- Celebrate progress

### Level 3: Behavior (Medium-term)
*Are participants applying what they learned?*

**Methods:**
- 30/60/90-day follow-up surveys
- Usage statistics (if available)
- Self-reported behavior changes
- Observation in other contexts

**Sample Questions:**
- "Have you used AI tools since the session?"
- "How often do you evaluate AI outputs for accuracy?"
- "Have you helped others learn about AI?"
- "What challenges have you encountered?"

**Interpreting Results:**
- Behavior change takes time
- Multiple factors affect behavior
- Look for patterns, not perfection
- Identify support needs

### Level 4: Results (Long-term)
*What community impact has occurred?*

**Methods:**
- Program reach and demographics
- Community feedback
- Staff capacity measures
- External recognition

**Metrics:**
- Number of participants served
- Demographics reached
- Repeat participation rates
- Staff confidence improvements
- Partnership development
- Grant funding secured
- Media coverage or awards

## Practical Evaluation Planning

### Start Simple
For new programs:
1. Always do Level 1 (reaction)
2. Add basic Level 2 (learning) when ready
3. Build toward Level 3 (behavior) over time
4. Level 4 (results) for mature programs

### Be Realistic
- Evaluation takes time and resources
- Focus on what you'll actually use
- Imperfect data beats no data
- Build evaluation into program design

### Use Results
Evaluation is only valuable if it leads to action:
- Review results promptly
- Share findings with stakeholders
- Make specific improvements
- Document changes and rationale
`,
    },
    {
      title: "Continuous Improvement",
      type: "article" as const,
      order: 1,
      durationMinutes: 12,
      estimatedReadTime: 6,
      content: `# Continuous Improvement

## Learning Objective
Establish systems for ongoing program refinement based on feedback and data.

## The Improvement Cycle

### Plan
- Set clear objectives
- Design evaluation methods
- Anticipate challenges
- Prepare contingencies

### Do
- Implement program
- Collect data
- Document observations
- Note surprises

### Study
- Analyze results
- Compare to objectives
- Identify patterns
- Seek root causes

### Act
- Make improvements
- Test changes
- Document decisions
- Share learnings

## Building Feedback Loops

### Immediate Feedback
- Post-session debriefs with co-facilitators
- Same-day reflection notes
- Quick participant conversations
- Observation notes

### Short-term Feedback
- Weekly team discussions
- Monthly data review
- Quarterly program assessment
- Participant follow-ups

### Long-term Feedback
- Annual program evaluation
- Multi-year trend analysis
- Strategic planning integration
- Community needs reassessment

## Making Changes Systematically

### Small Tweaks (Implement Immediately)
- Clarifying confusing instructions
- Adjusting timing
- Improving handouts
- Fixing technology issues

### Medium Changes (Test First)
- New activities or content
- Different sequencing
- Alternative tools
- Expanded scope

### Large Changes (Plan Carefully)
- Complete curriculum redesign
- New target audiences
- Staff role changes
- Partnership restructuring

## Documentation Practices

### What to Document
- Session observations
- Participant feedback
- Attendance and demographics
- What worked and what didn't
- Changes made and why
- Ideas for future

### How to Store
- Shared drive accessible to team
- Consistent naming conventions
- Regular organization
- Searchable format

### When to Review
- After each session: quick notes
- Weekly: patterns across sessions
- Monthly: data trends
- Annually: comprehensive review
`,
    },
    {
      title: "Sustainability Planning",
      type: "article" as const,
      order: 2,
      durationMinutes: 15,
      estimatedReadTime: 8,
      content: `# Sustainability Planning

## Learning Objective
Develop strategies for long-term AI literacy program success.

## Sustainability Dimensions

### Financial Sustainability
How will the program continue to be funded?

**Strategies:**
- Build into regular operating budget
- Pursue grant funding
- Develop fee-based advanced offerings
- Partner with funded organizations
- Demonstrate ROI to funders

**Evidence to Gather:**
- Cost per participant
- Outcomes achieved
- Community demand
- Comparison to alternatives

### Staff Sustainability
How will you maintain staff capacity?

**Strategies:**
- Cross-train multiple staff
- Build professional development into workflow
- Create knowledge documentation
- Develop train-the-trainer programs
- Connect to professional networks

**Watch For:**
- Single points of failure
- Burnout indicators
- Skill gaps emerging
- Succession planning needs

### Program Sustainability
How will content stay current and relevant?

**Strategies:**
- Regular curriculum review (at least annual)
- Track AI developments
- Maintain community partnerships
- Gather ongoing feedback
- Build flexible frameworks vs. rigid content

**Plan For:**
- AI tools will change
- Community needs will evolve
- Best practices will improve
- New topics will emerge

### Community Sustainability
How will you maintain community engagement?

**Strategies:**
- Build participant community
- Create advancement opportunities
- Celebrate successes publicly
- Respond to emerging needs
- Maintain accessibility focus

## Sustainability Checklist

| Dimension | Question | Status |
|-----------|----------|--------|
| Financial | Is program in regular budget? | |
| Financial | Are alternative funding sources identified? | |
| Staff | Are multiple people trained? | |
| Staff | Is knowledge documented? | |
| Program | Is curriculum review scheduled? | |
| Program | Are feedback systems active? | |
| Community | Are participants engaged beyond single sessions? | |
| Community | Are community needs regularly assessed? | |

## Long-term Vision

**Year 1**: Launch and learn
- Pilot programs
- Build basic capacity
- Gather initial data
- Establish partnerships

**Years 2-3**: Grow and refine
- Expand offerings
- Deepen staff expertise
- Build community of practice
- Demonstrate impact

**Years 4+**: Sustain and lead
- Integrated core service
- Regional resource/model
- Staff as experts
- Community hub for AI literacy
`,
    },
    {
      title: "Knowledge Sharing",
      type: "article" as const,
      order: 3,
      durationMinutes: 10,
      estimatedReadTime: 5,
      content: `# Knowledge Sharing

## Learning Objective
Contribute to the broader library AI literacy community.

## Why Share?

- Accelerates learning across the field
- Prevents duplication of effort
- Builds professional reputation
- Attracts partners and resources
- Improves your own practice through reflection

## What to Share

### Program Materials
- Curricula and lesson plans (with adaptations allowed)
- Handouts and resources
- Assessment tools
- Activity designs

### Implementation Insights
- What worked and what didn't
- Adaptation strategies
- Audience-specific tips
- Technology recommendations

### Evaluation Findings
- Outcomes achieved
- Measurement methods
- Challenges encountered
- Lessons learned

### Process Documentation
- How you got started
- Stakeholder engagement strategies
- Partnership development
- Sustainability approaches

## Where to Share

### Professional Networks
- Library conference presentations
- Webinars and workshops
- Professional association publications
- Email lists and forums

### Open Resources
- Institutional repositories
- Open educational resource platforms
- Library websites
- Collaborative documents

### Direct Outreach
- Neighboring libraries
- State library agencies
- Library consortia
- Regional networks

### Social & Informal
- Professional social media
- Blog posts
- Conversations at events
- Mentoring relationships

## How to Share Effectively

### Make It Usable
- Provide context for adaptation
- Use accessible formats
- Include contact information
- Allow remixing with attribution

### Be Honest
- Share failures alongside successes
- Acknowledge limitations
- Provide realistic expectations
- Update as you learn more

### Be Generous
- Respond to questions
- Offer to consult
- Celebrate others' work
- Build on shared resources

## Starting Small

Don't wait until everything is perfect:
- Share a single successful activity
- Present at a local meeting
- Write a short blog post
- Email a colleague who might benefit
- Post in a professional forum

Every contribution helps build the field.
`,
    },
    {
      title: "Final Assessment",
      type: "quiz" as const,
      order: 4,
      durationMinutes: 15,
      quizConfig: {
        passingScore: 80,
        shuffleQuestions: true,
        showCorrectAnswers: true,
        questions: [
          {
            id: "final-1",
            type: "multiple-choice",
            question: "Kirkpatrick Level 3 evaluation measures:",
            options: [
              "Whether participants enjoyed the session",
              "Whether participants learned new knowledge",
              "Whether participants changed their behavior",
              "Whether the organization achieved its goals"
            ],
            correctAnswer: 2,
            explanation: "Level 3 measures behavior change—whether participants are applying what they learned in real contexts."
          },
          {
            id: "final-2",
            type: "multiple-choice",
            question: "The Plan-Do-Study-Act cycle is used for:",
            options: [
              "Hiring new staff",
              "Continuous program improvement",
              "Financial budgeting",
              "Marketing programs"
            ],
            correctAnswer: 1,
            explanation: "PDSA is a continuous improvement methodology for refining programs based on data and feedback."
          },
          {
            id: "final-3",
            type: "true-false",
            question: "You should wait until your program is perfect before sharing with other libraries.",
            correctAnswer: false,
            explanation: "Share early and often. Imperfect insights help others, and sharing improves your own practice through reflection."
          },
          {
            id: "final-4",
            type: "multiple-choice",
            question: "Staff sustainability includes all EXCEPT:",
            options: [
              "Cross-training multiple staff members",
              "Creating knowledge documentation",
              "Keeping program knowledge with one expert",
              "Connecting to professional networks"
            ],
            correctAnswer: 2,
            explanation: "Single points of failure threaten sustainability. Cross-train and document to ensure continuity."
          },
          {
            id: "final-5",
            type: "multiple-choice",
            question: "According to adult learning theory, adults learn best when:",
            options: [
              "Content is delivered in lecture format",
              "Learning is connected to real-life problems they face",
              "They compete with peers for high scores",
              "Material is presented in abstract, theoretical terms"
            ],
            correctAnswer: 1,
            explanation: "Adults are problem-centered learners who engage best when content connects to real-life situations."
          },
          {
            id: "final-6",
            type: "true-false",
            question: "Every AI literacy session should have a backup plan that works without live AI access.",
            correctAnswer: true,
            explanation: "Technology will fail. Prepared facilitators have offline alternatives ready."
          },
          {
            id: "final-7",
            type: "multiple-choice",
            question: "Asset mapping should identify:",
            options: [
              "Only the library's internal resources",
              "Only external community partners",
              "Both internal and external resources and connections",
              "Only technology resources"
            ],
            correctAnswer: 2,
            explanation: "Comprehensive asset mapping includes both internal strengths and external community resources."
          },
          {
            id: "final-8",
            type: "multiple-choice",
            question: "When a dominant participant takes over discussion, an effective response is:",
            options: [
              "Let them continue since they're engaged",
              "Publicly tell them to be quiet",
              "Use small groups and redirect to new voices",
              "End the discussion immediately"
            ],
            correctAnswer: 2,
            explanation: "Structural changes (like small groups) and gentle redirection maintain relationships while creating space for others."
          }
        ]
      }
    },
    {
      title: "Course Completion & Next Steps",
      type: "article" as const,
      order: 5,
      durationMinutes: 5,
      estimatedReadTime: 3,
      content: `# Congratulations! 🎓

## You've Completed AI Literacy for Library Professionals

You now have a foundation in evidence-based methods for implementing AI literacy education in library settings.

## Key Takeaways

1. **Ground programs in research**: Adult learning theory, community education principles, and established frameworks
2. **Start with assessment**: Understand your community before designing programs
3. **Design for active learning**: Engage learners through hands-on activities
4. **Prepare thoroughly**: Staff readiness and backup plans matter
5. **Evaluate continuously**: Measure impact and improve based on data
6. **Plan for sustainability**: Build capacity for long-term success
7. **Share generously**: Contribute to the broader library community

## Your Next Steps

### Immediate Actions
- [ ] Complete a community needs assessment
- [ ] Evaluate your library's readiness
- [ ] Identify one pilot program opportunity
- [ ] Connect with a colleague interested in AI literacy

### Short-term Goals
- [ ] Design a pilot AI literacy session
- [ ] Prepare staff facilitators
- [ ] Create evaluation plan
- [ ] Secure needed resources

### Long-term Vision
- [ ] Build sustainable AI literacy programming
- [ ] Develop staff expertise
- [ ] Share learnings with other libraries
- [ ] Become a community resource for AI education

## Resources for Continued Learning

- ALA Digital Literacy Resources
- ISTE Standards for Educators
- AI for Anyone (Coursera/edX courses)
- Your state library's professional development offerings

## Stay Connected

Continue your learning journey:
- Join professional communities focused on library technology
- Attend conferences and webinars
- Follow AI developments through trusted sources
- Connect with other libraries doing this work

---

*Thank you for investing in your professional development and your community's AI literacy.*
`
    }
  ],
  "Demo Lab: Sensory Support": [
    {
      title: "Calm Tech Service Desk Blueprint",
      type: "article" as const,
      order: 0,
      durationMinutes: 18,
      estimatedReadTime: 9,
      summary: "A fully-authored reference lesson that exercises summaries, scripts, sensory notes, and visual aids in one place.",
      sensoryNotes: "Medium sensory load. Encourage learners to enable dyslexia font or ambient audio as needed. Prompt micro-break after each sensory vignette.",
      preferredBreakInterval: 6,
      audioNarrationUrl: "https://cdn.liblearn.com/audio/service-desk-blueprint.mp3",
      visualAidUrl: "https://cdn.liblearn.com/visuals/calm-desk-layout.png",
      content: `# Calm Tech Service Desk Blueprint

## Learning Objective
Model how to translate AI literacy content into a sensory-aware reference encounter.

### Three Sensory Zones
1. **Grounding** – greet patrons, offer choice of pace, identify preferred input (text, audio, visual).
2. **Processing** – mix narration, quick scan summaries, and full text depending on cues.
3. **Closure** – recap key points, confirm emotional state, offer next micro-step.

### Patron Personas
- Amelia (autistic adult, prefers written summaries first)
- Malik (ADHD teen, benefits from timer prompts and scripts)
- Thomas (newcomer to library tech, needs calm sensory descriptions)

### Facilitator Checklist
- Preview lesson summary aloud
- Keep sand timer visible or run background rain
- Surface script variant for role-play
- Offer downloadable visual when finishing

## Reflection
Which cues tell you it is time to switch tabs in the Lesson Experience?`,
      resources: [
        {
          title: "Focus Bubble Prompts",
          description: "Cards that remind staff to check sensory load mid-lesson.",
          type: "focus-tool",
          url: "https://cdn.liblearn.com/resources/focus-bubbles.pdf",
        },
        {
          title: "Grounding Script",
          description: "Print-ready script with optional pauses.",
          type: "script",
          url: "https://cdn.liblearn.com/resources/calm-desk-script.pdf",
        },
        {
          title: "5 Minute Reset Checklist",
          description: "Step-by-step checklist to reset the space between patrons.",
          type: "checklist",
          url: "https://cdn.liblearn.com/resources/reset-checklist.pdf",
        },
        {
          title: "Reflection Journal Page",
          description: "Guided reflection for neurodivergent staff after demos.",
          type: "reflection",
          url: "https://cdn.liblearn.com/resources/demo-reflection.pdf",
        },
      ],
      variants: [
        {
          type: "summary",
          title: "Quick Scan Demo",
          content: "- Offer sensory choices on arrival\n- Rotate between Quick Scan and Deep Dive tabs\n- Close with script + download links",
        },
        {
          type: "script",
          title: "Service Desk Opening",
          content: "Hi there! Take a breath with me. We can skim the summary together or dive deep—what feels best?",
        },
        {
          type: "visual",
          title: "Sensory Layout",
          description: "Illustrated layout for the Calm Tech desk.",
          content: "https://cdn.liblearn.com/visuals/calm-desk-map.svg",
        },
      ],
    },
    {
      title: "Live Coaching Simulation",
      type: "interactive" as const,
      order: 1,
      durationMinutes: 20,
      sensoryNotes: "Use timers + breathing gifs. Provide captions for every coaching clip.",
      preferredBreakInterval: 5,
      interactiveConfig: {
        type: "scenarios",
        title: "AI Coach Sidebar Walkthrough",
        description: "Practice choosing the right Lesson Coach prompt and variant for each patron cue.",
        scenarios: [
          {
            id: "coach-1",
            title: "Rapid Recap Needed",
            situation: "A branch manager is five minutes from a board meeting and asks for a one-sentence recap.",
            options: [
              {
                response: "Send the full Deep Dive article link",
                feedback: "Too long. Help them tap the Quick Scan or summary variant first.",
              },
              {
                response: "Use Lesson Coach quick action 'Summarize lesson' and paste result",
                feedback: "Best fit—use the AI Coach to generate a tight recap grounded in the lesson summary.",
                correct: true,
              },
              {
                response: "Ask them to schedule a longer meeting later",
                feedback: "Offer an immediate accommodation before deferring.",
              },
            ],
            reflection: "Match Lesson Coach prompts to the energy + stakes in front of you.",
          },
          {
            id: "coach-2",
            title: "Patron Role-play",
            situation: "A staff trainee wants to rehearse a script for a sensory-sensitive patron.",
            options: [
              {
                response: "Stay in Quick Scan mode and re-read the summary",
                feedback: "Summaries help but the script variant plus Lesson Coach patron prompt is stronger.",
              },
              {
                response: "Open the Lesson Variants panel and launch the script variant, then ask the Coach for \"patron script\"",
                feedback: "Exactly! Variants + AI prompts create layered coaching.",
                correct: true,
              },
              {
                response: "Skip to the resources list",
                feedback: "Resources are great for follow-up, but practice live first.",
              },
            ],
            reflection: "Sequence: Variant -> Coach -> Debrief.",
          },
        ],
      },
      resources: [
        {
          title: "Coach Prompt Bank",
          description: "CSV of prompts we demo (import into sandbox).",
          type: "download",
          url: "https://cdn.liblearn.com/downloads/coach-prompts.csv",
        },
        {
          title: "Patron Persona Slides",
          description: "Presentation with persona cards for live training.",
          type: "presentation",
          url: "https://cdn.liblearn.com/presentations/demo-personas.pptx",
        },
      ],
      variants: [
        {
          type: "summary",
          title: "Simulation Flow",
          content: "1) Surface right tab 2) Choose Coach quick action 3) Capture script + next step",
        },
        {
          type: "reflection",
          title: "Coach Retro",
          content: "What prompt unlocked the most helpful response? When would you switch prompts?",
        },
      ],
    },
  ],
};

// Type definitions for easier use
export type QuizQuestion = {
  id: string;
  type: "multiple-choice" | "true-false";
  question: string;
  options?: string[];
  correctAnswer: number | boolean;
  explanation: string;
};

export type QuizConfig = {
  passingScore: number;
  shuffleQuestions: boolean;
  showCorrectAnswers: boolean;
  questions: QuizQuestion[];
};

export type TutorialStep = {
  step: number;
  title: string;
  instruction: string;
  hint: string;
  content: string;
};

export type InteractiveScenario = {
  id: string;
  title: string;
  situation: string;
  options: {
    response: string;
    feedback: string;
    correct?: boolean;
  }[];
  reflection: string;
};

export type InteractiveConfig = {
  type: "scenarios";
  title: string;
  description: string;
  scenarios: InteractiveScenario[];
};
