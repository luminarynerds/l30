# Fun Tech Training & Labs Guide

A beginner-friendly curriculum for kids and non-tech learners.

---

## Part 1: Unplugged Activities (No Computer Needed)

Start here for ALL learners. These build the mental model before adding tools.

### Activity 1: The PB&J Algorithm (30 min)

**Objective:** Understand that computers follow instructions literally.

**Materials:** Bread, peanut butter, jelly, knife, plate

**Instructions:**
1. Ask participants to write step-by-step instructions for making a PB&J sandwich
2. Follow their instructions EXACTLY (be intentionally literal)
   - "Put peanut butter on bread" → place the whole jar on the loaf
   - "Open the jar" → but they didn't say which jar!
3. Discuss: What went wrong? How could we be more precise?
4. Rewrite instructions together with better detail

**Key Takeaway:** Computers need explicit, ordered instructions.

---

### Activity 2: Human Robot (20 min)

**Objective:** Practice giving precise commands and debugging.

**Materials:** Blindfold (optional), obstacles (chairs, cups)

**Instructions:**
1. One person is the "robot" (follows commands exactly)
2. One person is the "programmer" (gives verbal commands)
3. Robot must navigate from point A to point B
4. Commands allowed: "step forward," "turn left," "turn right," "stop"
5. If robot hits obstacle, discuss what went wrong and retry

**Variations:**
- Add "loops": "step forward 3 times"
- Add "conditionals": "if you feel something, stop"

**Key Takeaway:** Programming is about breaking tasks into small steps.

---

### Activity 3: Draw the Code (25 min)

**Objective:** Understand sequence and loops visually.

**Materials:** Graph paper, colored pencils

**Instructions:**
1. Give participants "code" to follow:
   ```
   START at square (1,1)
   DRAW right 3 squares
   DRAW down 3 squares
   DRAW left 3 squares
   DRAW up 3 squares
   ```
2. They should end up with a square!
3. Introduce loops:
   ```
   REPEAT 4 times:
       DRAW right 2 squares
       TURN right 90 degrees
   ```

**Challenge:** Have them write code for a partner to draw a secret shape.

**Key Takeaway:** Loops reduce repetition.

---

### Activity 4: Debugging Detective (20 min)

**Objective:** Learn that errors are normal and fixable.

**Materials:** Printed "buggy" instructions

**Instructions:**
1. Provide instructions with intentional errors:
   ```
   How to brush your teeth:
   1. Pick up toothbrush
   2. Put toothbrush in mouth
   3. Put toothpaste on toothbrush  ← Wrong order!
   4. Brush for 2 minutes
   5. Rinse mouth
   6. Rinse toothbrush
   ```
2. Participants find and fix the bugs
3. Discuss: How did you know something was wrong?

**Key Takeaway:** Debugging is just problem-solving.

---

## Part 2: Kids Curriculum (Scratch)

### Week 1: First Steps (45 min)

**Goal:** Make a character move and talk.

**Activities:**
1. Create Scratch account at https://scratch.mit.edu
2. Explore the interface together (5 min)
3. Drag blocks to make the cat:
   - Say "Hello!"
   - Move 10 steps
   - Play a sound
4. Challenge: Make the cat introduce itself with name and age

**Homework:** Explore 3 projects in the Scratch community.

---

### Week 2: Interactive Stories (45 min)

**Goal:** Use events and sequences.

**Activities:**
1. Review: What did you find in the community?
2. Learn "when green flag clicked" and "when key pressed"
3. Build a 3-scene story:
   - Scene 1: Character appears and talks
   - Scene 2: Press space to change background
   - Scene 3: Another character joins
4. Add sound effects

**Homework:** Add 2 more scenes to your story.

---

### Week 3: Simple Game - Maze (60 min)

**Goal:** Combine movement, conditionals, and collision detection.

**Activities:**
1. Draw a simple maze as the backdrop
2. Make character move with arrow keys
3. Add "if touching color" to detect walls
4. Add a goal sprite - "if touching goal, say You Win!"
5. Add a timer for challenge

**Code Blocks Introduced:**
- `if...then`
- `forever` loop
- `touching color?`

**Homework:** Make the maze harder, add obstacles that move.

---

### Week 4: Catch Game (60 min)

**Goal:** Create a complete game with scoring.

**Activities:**
1. Create a "catcher" sprite that follows mouse
2. Create falling objects (clone them!)
3. Add score variable: +1 when caught
4. Add "game over" when object hits bottom
5. Add levels: objects fall faster as score increases

**Code Blocks Introduced:**
- Variables
- Clones
- `pick random`

**Celebration:** Play each other's games!

---

## Part 3: Non-Tech Adults Curriculum (Spreadsheets)

Use Google Sheets (free) or Excel.

### Session 1: Formula Fundamentals (45 min)

**Goal:** Replace manual calculations with formulas.

**Activities:**
1. Basic arithmetic: `=A1+B1`, `=A1*B1`
2. Essential functions:
   - `=SUM(A1:A10)` - add a range
   - `=AVERAGE(A1:A10)` - find the mean
   - `=COUNT(A1:A10)` - count numbers
   - `=MAX(A1:A10)` / `=MIN(A1:A10)`
3. Practice: Enter a week of expenses, calculate total

**Key Insight:** "The spreadsheet updates automatically when data changes!"

---

### Session 2: Build a Budget Tracker (60 min)

**Goal:** Create something immediately useful.

**Structure:**
```
| Date | Category | Description | Amount | Running Total |
|------|----------|-------------|--------|---------------|
| 1/15 | Food     | Groceries   | 45.00  | =SUM($D$2:D2) |
```

**Features to Add:**
1. Categories: Food, Transport, Entertainment, Bills, Other
2. Running total column
3. Summary section with totals per category using `=SUMIF()`
4. Monthly budget vs. actual comparison

**Template provided, participants customize for their life.**

---

### Session 3: Conditional Logic & Formatting (45 min)

**Goal:** Make spreadsheets smart and visual.

**Activities:**
1. IF statements:
   - `=IF(D2>100, "Big expense", "Normal")`
   - `=IF(E2>Budget, "Over budget!", "On track")`
2. Conditional formatting:
   - Red for negative numbers
   - Green for under budget
   - Yellow for approaching limit
3. Data validation: Create dropdown lists for categories

**Practice:** Add visual indicators to budget tracker.

---

### Session 4: Lookups & Dashboard (60 min)

**Goal:** Connect data and create a visual summary.

**Activities:**
1. VLOOKUP basics:
   - Create a category reference table with budgets
   - Look up budget amounts automatically
2. Build a simple dashboard:
   - Total spent this month
   - Biggest category
   - Days until budget runs out (at current pace)
3. Basic charts: Pie chart of spending by category

**Bonus:** Introduction to Google Sheets functions like `=SPARKLINE()`

---

## Part 4: Quick Fun Labs (Any Skill Level)

### Lab A: Chatbot Basics (30 min)

**Tool:** ChatGPT, Claude, or similar

**Activities:**
1. Write a prompt to get a recipe
2. Write a prompt to explain something complex simply
3. Write a prompt to help brainstorm ideas
4. Discuss: What makes a good prompt?

**Key Skills:** Clear instructions, providing context, iterating.

---

### Lab B: Website in 30 Minutes

**Tool:** Canva, Carrd, or Google Sites

**Activities:**
1. Pick a topic (hobby, pet, favorite book)
2. Add a header, image, and 3 sections of text
3. Publish and share the link

**Key Insight:** You don't need to code to create on the web.

---

### Lab C: Automate Something Boring

**Tool:** Zapier (free tier) or IFTTT

**Activities:**
1. Browse available triggers and actions
2. Create one automation:
   - "When I get an email with attachment, save it to Google Drive"
   - "When it's 9am, send me a motivational quote"
3. Discuss: What else could we automate?

---

## Tips for Facilitators

### Do's
- Celebrate every small win
- Let them struggle a little before helping (productive struggle)
- Relate everything to real life examples
- Take breaks - learning to code is tiring!
- Encourage "I don't know yet" instead of "I don't know"

### Don'ts
- Don't take over their keyboard
- Don't rush through - understanding beats completion
- Don't use jargon without explaining it
- Don't skip the unplugged activities (they really help!)

### Handling Frustration
- Normalize it: "Errors are how we learn"
- Rubber duck debugging: Explain the problem out loud
- Take a break and come back
- Pair up - two heads are better than one

---

## Resources

### For Kids
- [Scratch](https://scratch.mit.edu) - Free, browser-based
- [Code.org](https://code.org) - Hour of Code activities
- [Tynker](https://www.tynker.com) - Game-based learning

### For Adults
- [Google Sheets Training](https://support.google.com/a/users/answer/9282959)
- [Excel Easy](https://www.excel-easy.com) - Free tutorials
- [Zapier Learning Center](https://zapier.com/learn)

### Books
- "Hello Ruby" by Linda Liukas (kids)
- "Lifelong Kindergarten" by Mitchel Resnick (philosophy)
- "Automate the Boring Stuff with Python" (adults ready for more)

---

## Sample Schedule: 4-Week Program

| Week | Kids (1 hr) | Adults (1 hr) |
|------|-------------|---------------|
| 1 | Unplugged: PB&J + Human Robot | Unplugged: PB&J + Spreadsheet Basics |
| 2 | Scratch: Movement & Stories | Budget Tracker Build |
| 3 | Scratch: Maze Game | Conditional Logic & Formatting |
| 4 | Scratch: Catch Game + Showcase | Dashboard + Automation Intro |

---

*Created for fun, beginner-friendly tech learning. Feel free to adapt!*
