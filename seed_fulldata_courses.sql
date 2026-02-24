-- ============================================
-- LSC Full Data Seed: Course Content
-- Modules, Lessons, Quizzes, Enrollments
-- ============================================

-- Update stub course descriptions
UPDATE courses SET description = 'Discover all the accessibility features and services the library offers. Learn about assistive technology, sensory-friendly spaces, and how to request accommodations.', estimated_minutes = 45 WHERE id = 4;
UPDATE courses SET description = 'Master the fundamentals of web browsing, email, and online safety. Includes hands-on practice with common websites and email providers.', estimated_minutes = 90 WHERE id = 5;
UPDATE courses SET description = 'Learn to use word processors, spreadsheets, and presentation tools. Covers Google Workspace and Microsoft Office basics for everyday tasks.', estimated_minutes = 120 WHERE id = 6;
UPDATE courses SET description = 'Get oriented with our Makerspace! Learn safety rules, available equipment, booking procedures, and what you can create.', estimated_minutes = 30 WHERE id = 7;
UPDATE courses SET description = 'Hands-on training for using our 3D printers. Covers setup, slicing software, material selection, and troubleshooting common issues.', estimated_minutes = 60, difficulty = 'intermediate' WHERE id = 8;
UPDATE courses SET description = 'Learn to safely operate the laser cutter. Covers material compatibility, design software, safety protocols, and project completion.', estimated_minutes = 75, difficulty = 'intermediate' WHERE id = 9;
UPDATE courses SET description = 'Advanced training for CNC router operation. Prerequisite: Makerspace Orientation. Covers toolpath generation, material fixturing, and complex cuts.', estimated_minutes = 90, difficulty = 'advanced' WHERE id = 10;

-- =============================================
-- MODULES for courses 4-10
-- =============================================

-- Course 4: Accessibility & You
INSERT INTO modules (course_id, title, description, sort_order) VALUES
(4, 'Library Accessibility Features', 'An overview of all accessibility services and tools available at our library.', 1),
(4, 'Using Assistive Technology', 'Hands-on guide to screen readers, magnifiers, and adaptive devices available.', 2),
(4, 'Requesting Accommodations', 'How to communicate your needs and get the support you deserve.', 3);

-- Course 5: Internet & Email Essentials
INSERT INTO modules (course_id, title, description, sort_order) VALUES
(5, 'Web Browsing Fundamentals', 'Navigate the web with confidence - URLs, search engines, and tabs.', 1),
(5, 'Email Setup & Communication', 'Create and manage email accounts, compose messages, handle attachments.', 2),
(5, 'Online Safety & Privacy', 'Protect yourself from scams, create strong passwords, and browse safely.', 3);

-- Course 6: Productivity Tools
INSERT INTO modules (course_id, title, description, sort_order) VALUES
(6, 'Word Processing', 'Create, edit, and format documents using Google Docs or Microsoft Word.', 1),
(6, 'Spreadsheet Basics', 'Organize data, create simple formulas, and make charts.', 2),
(6, 'Presentations & Collaboration', 'Build slideshows and share documents with others.', 3);

-- Course 7: Makerspace Orientation
INSERT INTO modules (course_id, title, description, sort_order) VALUES
(7, 'Welcome to the Makerspace', 'Tour the space, learn the rules, and discover what you can make.', 1),
(7, 'Safety & Booking', 'Safety protocols, equipment booking, and getting started on your first project.', 2);

-- Course 8: 3D Printer Training
INSERT INTO modules (course_id, title, description, sort_order) VALUES
(8, 'Introduction to 3D Printing', 'How 3D printing works, materials, and what you can create.', 1),
(8, 'Design & Slicing', 'Using Tinkercad and Cura to design and prepare models for printing.', 2),
(8, 'Printing & Troubleshooting', 'Running your first print, common problems, and how to fix them.', 3);

-- Course 9: Laser Cutter Training
INSERT INTO modules (course_id, title, description, sort_order) VALUES
(9, 'Laser Cutter Safety', 'Essential safety training before using the laser cutter.', 1),
(9, 'Design for Laser Cutting', 'Creating vector designs and preparing files for cutting.', 2),
(9, 'Operating the Laser Cutter', 'Hands-on operation: settings, materials, and completing your project.', 3);

-- Course 10: CNC Router Advanced
INSERT INTO modules (course_id, title, description, sort_order) VALUES
(10, 'CNC Fundamentals', 'Understanding CNC routing: axes, coordinates, and toolpaths.', 1),
(10, 'CAM Software & Toolpaths', 'Generating toolpaths from designs using Carbide Create.', 2),
(10, 'Advanced Operations', 'Multi-pass cuts, material fixturing, and complex projects.', 3);

-- =============================================
-- LESSONS with rich content
-- =============================================

-- Course 4: Accessibility Lessons
INSERT INTO lessons (module_id, title, lesson_type, content, estimated_minutes, sort_order, xp_reward) VALUES
((SELECT id FROM modules WHERE course_id = 4 AND sort_order = 1), 'Our Accessibility Commitment', 'article',
'{"markdown": "# Our Accessibility Commitment\n\nThe Little Schitt Creek Library believes that every person deserves equal access to information, resources, and community spaces.\n\n## What We Offer\n\n### Physical Accessibility\n- **Wheelchair-accessible entrances** at all branches\n- **Adjustable-height desks** in computer labs\n- **Large-print signage** throughout the building\n- **Automatic door openers** on main entrances\n- **Accessible restrooms** on every floor\n\n### Sensory-Friendly Features\n- **Quiet zones** with reduced lighting and noise\n- **Sensory kits** available at the front desk (noise-canceling headphones, fidget tools)\n- **Scheduled quiet hours** every Tuesday and Thursday morning\n- **Visual schedules** for programs and events\n\n### Communication Support\n- **ASL interpretation** available with 48-hour notice\n- **Materials in multiple formats**: large print, audio, Braille (by request)\n- **Plain language guides** for all services\n- **Communication boards** at service desks\n\n## How to Request Help\nSpeak to any staff member, call us at 555-0100, or email accessibility@lsc.org. We are here to help."}'::jsonb,
10, 1, 15),

((SELECT id FROM modules WHERE course_id = 4 AND sort_order = 2), 'Screen Readers & Magnification', 'article',
'{"markdown": "# Screen Readers & Magnification Tools\n\nOur computer lab includes assistive technology on every workstation.\n\n## Available Software\n\n### JAWS Screen Reader\n- Full screen reading capability\n- Works with our catalog and databases\n- Headphones provided for privacy\n\n### ZoomText Magnifier\n- Magnifies screen content up to 36x\n- High-contrast color modes\n- Smooth font scaling\n\n### Windows Built-In Tools\n- **Narrator**: Basic screen reader (Windows key + Enter)\n- **Magnifier**: Quick zoom (Windows key + Plus)\n- **High Contrast**: Easier viewing (Alt + Left Shift + Print Screen)\n\n## How to Use Them\n\n### Starting JAWS\n1. Double-click the JAWS icon on the desktop\n2. Put on headphones (located in the desk drawer)\n3. Press **Insert + T** to hear the window title\n4. Use **Tab** to move between elements\n5. Press **Enter** to activate buttons and links\n\n### Starting ZoomText\n1. Double-click the ZoomText icon\n2. Use **Alt + Insert** to zoom in\n3. Use **Alt + Delete** to zoom out\n4. Press **Ctrl + Alt + A** to toggle AppReader\n\n## Practice Exercise\nTry searching the library catalog using the screen reader. Ask staff for help getting started."}'::jsonb,
15, 1, 20),

((SELECT id FROM modules WHERE course_id = 4 AND sort_order = 3), 'Getting the Support You Need', 'article',
'{"markdown": "# Getting the Support You Need\n\nYou never need to explain your disability to receive accommodations. Simply tell us what would help.\n\n## Ways to Request Help\n\n| Method | When to Use |\n|--------|------------|\n| In person | Immediate needs |\n| Phone (555-0100) | Before your visit |\n| Email (accessibility@lsc.org) | Non-urgent requests |\n| Online form | Program accommodations |\n\n## Common Accommodations\n\n### For Library Visits\n- Extended computer time\n- Reserved quiet seating\n- Staff assistance finding materials\n- Sensory kit checkout\n\n### For Programs & Events\n- ASL interpretation (48-hour notice)\n- Reserved accessible seating\n- Materials in advance\n- Fidget-friendly environment\n\n### For Borrowing\n- Extended loan periods\n- Home delivery service\n- Alternative format requests\n- Phone renewals\n\n## Remember\n- You do not need to prove you need an accommodation\n- All requests are confidential\n- If we cannot do exactly what you ask, we will work with you to find an alternative\n- Feedback helps us improve - tell us what works and what does not"}'::jsonb,
10, 1, 15);

-- Course 5: Internet & Email Lessons
INSERT INTO lessons (module_id, title, lesson_type, content, estimated_minutes, sort_order, xp_reward) VALUES
((SELECT id FROM modules WHERE course_id = 5 AND sort_order = 1), 'What is the Internet?', 'article',
'{"markdown": "# What is the Internet?\n\nThe internet is a global network that connects computers around the world, allowing people to share information and communicate.\n\n## Key Concepts\n\n### Websites\nA website is a collection of pages you can visit. Every website has an **address** (URL) like `www.lsc.org`.\n\n### Web Browsers\nA browser is the program you use to visit websites. Common browsers:\n- **Google Chrome** (recommended)\n- **Firefox**\n- **Microsoft Edge**\n- **Safari** (on Apple devices)\n\n### Search Engines\nWhen you do not know the exact website address, use a search engine:\n1. Open your browser\n2. Type your question in the search bar\n3. Press Enter\n4. Click on a result\n\n**Tip:** Be specific in your searches. Instead of \"books,\" try \"Little Schitt Creek Library catalog.\"\n\n## Practice\n1. Open Google Chrome (the colorful circle icon)\n2. Click the address bar at the top\n3. Type `www.lsc.org` and press Enter\n4. You should see our library website!"}'::jsonb,
15, 1, 15),

((SELECT id FROM modules WHERE course_id = 5 AND sort_order = 1), 'Navigating Websites', 'article',
'{"markdown": "# Navigating Websites\n\n## Clicking Links\nLinks are usually **blue and underlined**. Click them to go to another page. Your cursor changes to a hand when hovering over a link.\n\n## Using Tabs\nTabs let you have multiple pages open at once:\n- **Open a new tab:** Ctrl + T (or click the + next to your tabs)\n- **Close a tab:** Ctrl + W (or click the X on the tab)\n- **Switch tabs:** Click the tab you want\n\n## The Back Button\nMade a wrong click? Press the **back arrow** (top left) or press **Alt + Left Arrow** to go back.\n\n## Bookmarks\nSave your favorite websites:\n1. Visit the website\n2. Click the star icon in the address bar\n3. Click \"Done\"\n4. Find your bookmarks under the star icon anytime\n\n## Scrolling\n- **Mouse wheel**: Roll up or down\n- **Keyboard**: Press Page Up, Page Down, or arrow keys\n- **Touchpad**: Swipe with two fingers"}'::jsonb,
10, 2, 10),

((SELECT id FROM modules WHERE course_id = 5 AND sort_order = 2), 'Setting Up Email', 'article',
'{"markdown": "# Setting Up Email\n\nEmail is like sending a letter, but it arrives instantly. Let us set up a free email account.\n\n## Creating a Gmail Account\n\n### Step by Step\n1. Go to `gmail.com`\n2. Click **Create account**\n3. Choose **For my personal use**\n4. Fill in your name\n5. Choose a username (this becomes your email address)\n6. Create a strong password (write it down somewhere safe!)\n7. Add a recovery phone number (optional but recommended)\n8. Click **Next** and accept the terms\n\n### Choosing a Good Username\n- Use your name: `firstname.lastname@gmail.com`\n- Add numbers if taken: `john.smith42@gmail.com`\n- Keep it professional and easy to remember\n\n## Writing Your First Email\n1. Click the **Compose** button (top left)\n2. In the **To** field, type the recipient email address\n3. Add a **Subject** line (brief description)\n4. Write your message in the large area below\n5. Click **Send** (blue button)\n\n## Important Tips\n- Check your email regularly\n- Do not open emails from people you do not know\n- Never share your password with anyone"}'::jsonb,
15, 1, 15),

((SELECT id FROM modules WHERE course_id = 5 AND sort_order = 3), 'Staying Safe Online', 'article',
'{"markdown": "# Staying Safe Online\n\nThe internet is wonderful but requires caution. Here is how to protect yourself.\n\n## Creating Strong Passwords\n\nA strong password has:\n- At least 12 characters\n- Mix of uppercase and lowercase letters\n- Numbers and symbols\n- No personal information (birthday, pet name)\n\n**Good:** `Sunshine#Library2026!`\n**Bad:** `password123`\n\n## Recognizing Scams\n\n### Red Flags\n- \"You''ve won!\" messages you did not enter\n- Urgent requests for personal information\n- Emails with spelling errors from \"official\" sources\n- Links that look slightly wrong (`amaz0n.com` instead of `amazon.com`)\n\n### What To Do\n- **Do not click** suspicious links\n- **Do not reply** to suspicious emails\n- **Do not give** personal information (SSN, bank details)\n- **Do ask** library staff if you are unsure\n\n## Safe Browsing Tips\n- Look for the **lock icon** in the address bar (means the site is secure)\n- Log out of accounts when using public computers\n- Clear your browsing history on shared computers\n- Keep your software updated"}'::jsonb,
15, 1, 20);

-- Course 6: Productivity Tools Lessons
INSERT INTO lessons (module_id, title, lesson_type, content, estimated_minutes, sort_order, xp_reward) VALUES
((SELECT id FROM modules WHERE course_id = 6 AND sort_order = 1), 'Getting Started with Google Docs', 'article',
'{"markdown": "# Getting Started with Google Docs\n\nGoogle Docs is a free word processor that works in your web browser. Your documents save automatically.\n\n## Opening Google Docs\n1. Go to `docs.google.com`\n2. Sign in with your Google account\n3. Click **Blank** to start a new document\n\n## Basic Formatting\n\n### Text Formatting\n- **Bold**: Select text, press Ctrl + B\n- **Italic**: Select text, press Ctrl + I\n- **Underline**: Select text, press Ctrl + U\n\n### Headings\n1. Click on your text\n2. Open the **Styles** dropdown (says \"Normal text\")\n3. Choose Heading 1, 2, or 3\n\n### Lists\n- **Bullet list**: Click the bullet icon or type \"- \" at the start of a line\n- **Numbered list**: Click the number icon or type \"1. \" at the start\n\n## Saving & Sharing\nGoogle Docs saves automatically. To share:\n1. Click the blue **Share** button (top right)\n2. Type the person''s email address\n3. Choose if they can **View**, **Comment**, or **Edit**\n4. Click **Send**\n\n## Practice\nCreate a short document with a title, a paragraph, and a bullet list."}'::jsonb,
20, 1, 15),

((SELECT id FROM modules WHERE course_id = 6 AND sort_order = 2), 'Spreadsheet Basics', 'article',
'{"markdown": "# Spreadsheet Basics\n\nSpreadsheets help you organize information in rows and columns. Think of it as a smart grid.\n\n## Key Concepts\n\n### Cells, Rows, and Columns\n- A **cell** is one box in the grid (e.g., cell A1)\n- A **row** goes across (numbered 1, 2, 3...)\n- A **column** goes down (lettered A, B, C...)\n\n### Entering Data\n1. Click a cell\n2. Type your data\n3. Press Enter to move down, or Tab to move right\n\n## Simple Formulas\n\nFormulas start with an equals sign `=`\n\n| Formula | What It Does | Example |\n|---------|-------------|---------|\n| =A1+A2 | Adds two cells | =A1+A2 gives the sum |\n| =SUM(A1:A10) | Adds a range | Adds all values from A1 to A10 |\n| =AVERAGE(B1:B5) | Calculates average | Average of B1 through B5 |\n| =COUNT(A1:A20) | Counts entries | How many cells have data |\n\n## Practice Exercise\nCreate a simple budget:\n1. Column A: Category (Groceries, Rent, Utilities)\n2. Column B: Amount\n3. Use =SUM() to total your expenses"}'::jsonb,
20, 1, 15),

((SELECT id FROM modules WHERE course_id = 6 AND sort_order = 3), 'Creating Presentations', 'article',
'{"markdown": "# Creating Presentations\n\nPresentations help you share ideas visually using slides.\n\n## Getting Started with Google Slides\n1. Go to `slides.google.com`\n2. Click **Blank** for a new presentation\n3. You start with one title slide\n\n## Building Your Slides\n\n### Adding Content\n- Click text boxes to type\n- Use the **Insert** menu to add images, shapes, or charts\n- Click **+ New slide** (toolbar) or press Ctrl + M\n\n### Design Tips\n- **One idea per slide** - do not overcrowd\n- **Use large text** - at least 24pt for body, 36pt for titles\n- **Limit bullet points** to 5 or fewer per slide\n- **Use images** to illustrate points\n- **Choose readable fonts** - avoid fancy scripts\n\n### Slide Layouts\nClick the **Layout** dropdown to choose:\n- Title slide\n- Title and body\n- Two columns\n- Blank\n\n## Presenting\n1. Click the **Present** button (top right)\n2. Use arrow keys to advance slides\n3. Press **Esc** to exit\n\n## Practice\nCreate a 3-slide presentation about your favorite book."}'::jsonb,
15, 1, 15);

-- Course 7: Makerspace Orientation Lessons
INSERT INTO lessons (module_id, title, lesson_type, content, estimated_minutes, sort_order, xp_reward) VALUES
((SELECT id FROM modules WHERE course_id = 7 AND sort_order = 1), 'Welcome to the Makerspace', 'article',
'{"markdown": "# Welcome to the Makerspace\n\nThe Makerspace at Little Schitt Creek Library is a creative workshop where you can design, build, and make things using a variety of tools and technology.\n\n## What Can You Make?\n\n### Digital Fabrication\n- **3D Printed Objects**: Custom phone cases, figurines, replacement parts\n- **Laser Cut Projects**: Wooden signs, leather keychains, acrylic art\n- **Vinyl Cut Designs**: Custom stickers, t-shirt transfers, window decals\n\n### Traditional Crafts\n- **Sewing**: Repairs, alterations, and new creations\n- **Button Making**: Custom buttons and pins\n- **Laminating**: Protect documents and artwork\n\n### Technology\n- **Arduino & Raspberry Pi**: Electronics and coding projects\n- **Audio Recording**: Podcast and music recording booth\n- **Video Editing**: Workstation with editing software\n\n## Who Can Use It?\n- Library card holders age 14+\n- Under 14 with a guardian present\n- Must complete this orientation\n- Some equipment requires additional training\n\n## Hours\n- Tuesday - Saturday: 10am - 6pm\n- Closed Sunday & Monday\n- Equipment booking available up to 2 weeks in advance"}'::jsonb,
10, 1, 15),

((SELECT id FROM modules WHERE course_id = 7 AND sort_order = 2), 'Safety Rules & Equipment Booking', 'article',
'{"markdown": "# Safety Rules & Equipment Booking\n\n## Safety First\n\n### General Rules\n1. **No food or drinks** near equipment\n2. **Closed-toe shoes required** when using power tools\n3. **Safety glasses** provided and required for laser cutter and CNC\n4. **Ask before using** any equipment you have not been trained on\n5. **Report any damage or malfunction** to staff immediately\n6. **Clean up after yourself** - leave equipment as you found it\n\n### Emergency Procedures\n- **Fire**: Pull the nearest alarm, evacuate via marked exits\n- **Injury**: Alert staff immediately, first aid kit on the wall\n- **Equipment malfunction**: Press the emergency stop (red button), alert staff\n\n## How to Book Equipment\n\n### Online Booking\n1. Log into your library account at `lsc.org`\n2. Navigate to **Makerspace** > **Book Equipment**\n3. Select the equipment and time slot\n4. Confirm your booking\n\n### Walk-In Use\n- Available if equipment is not reserved\n- First-come, first-served\n- Maximum 2 hours per session\n\n### Cancellation Policy\n- Cancel at least 4 hours before your slot\n- Three no-shows result in a 30-day booking suspension\n\n## Materials\n- Basic materials (PLA filament, copy paper, vinyl) are free\n- Specialty materials available for purchase at the desk\n- You may bring your own materials (staff must approve for equipment compatibility)"}'::jsonb,
15, 1, 20);

-- Course 8: 3D Printer Training Lessons
INSERT INTO lessons (module_id, title, lesson_type, content, estimated_minutes, sort_order, xp_reward) VALUES
((SELECT id FROM modules WHERE course_id = 8 AND sort_order = 1), 'How 3D Printing Works', 'article',
'{"markdown": "# How 3D Printing Works\n\n3D printing creates physical objects from digital designs by building them layer by layer.\n\n## The Process\n\n```\nDesign (3D Model) → Slice (Generate Instructions) → Print (Layer by Layer) → Finish\n```\n\n### Step 1: Design\nCreate or download a 3D model file (.STL format)\n\n### Step 2: Slice\nSoftware converts the model into printer instructions (G-code)\n\n### Step 3: Print\nThe printer heats plastic filament and deposits it layer by layer\n\n### Step 4: Finish\nRemove supports, sand, and optionally paint your object\n\n## Our Printers\n\n| Printer | Build Size | Best For |\n|---------|-----------|----------|\n| Prusa MK4 | 250 x 210 x 220mm | General use, high quality |\n| Bambu Lab P1S | 256 x 256 x 256mm | Fast prints, larger objects |\n| Elegoo Saturn | 192 x 120 x 200mm | Detailed miniatures (resin) |\n\n## Materials Available\n- **PLA** (free): Most common, easy to print, biodegradable\n- **PETG** ($2/project): Stronger, heat resistant\n- **TPU** ($3/project): Flexible, rubber-like\n- **Resin** ($5/project): Ultra-detailed, requires Saturn printer"}'::jsonb,
15, 1, 15),

((SELECT id FROM modules WHERE course_id = 8 AND sort_order = 2), 'Designing with Tinkercad', 'article',
'{"markdown": "# Designing with Tinkercad\n\nTinkercad is a free, browser-based 3D design tool perfect for beginners.\n\n## Getting Started\n1. Go to `tinkercad.com` and create a free account\n2. Click **Create new design**\n3. You will see a blue grid (your workplane)\n\n## Basic Operations\n\n### Adding Shapes\n1. Drag shapes from the right panel onto the workplane\n2. Use the handles to resize\n3. Use the arrow on top to change height\n\n### Moving & Rotating\n- **Move**: Click and drag the shape\n- **Rotate**: Click the curved arrows around the shape\n- **Lift**: Drag the black triangle above the shape\n\n### Combining Shapes\n- **Group** (Ctrl + G): Merges selected shapes into one\n- **Hole**: Change a shape to \"Hole\" then group with another to cut away\n\n## Your First Design: A Keychain\n\n1. Drag a **Box** onto the workplane (30mm x 15mm x 3mm)\n2. Drag a **Cylinder** and place at one end (5mm diameter, 3mm tall)\n3. Make the cylinder a **Hole**\n4. Select both shapes and **Group** them\n5. Add **Text** with your name\n6. Click **Export** > **.STL**\n\nYou now have a printable keychain file!"}'::jsonb,
20, 1, 20),

((SELECT id FROM modules WHERE course_id = 8 AND sort_order = 3), 'Running Your First Print', 'article',
'{"markdown": "# Running Your First Print\n\n## Before You Start\n- [ ] Completed 3D Printer Training (this course)\n- [ ] Have your .STL file ready\n- [ ] Booked a printer time slot\n\n## Step-by-Step Printing\n\n### 1. Prepare in Cura (Slicing)\n1. Open **Cura** on the Makerspace computer\n2. Click **Open File** and select your .STL\n3. Check the recommended settings:\n   - **Layer height**: 0.2mm (standard) or 0.12mm (detailed)\n   - **Infill**: 20% (normal) or 50% (strong)\n   - **Supports**: Enable if your model has overhangs\n4. Click **Slice** to generate the print file\n5. Check the estimated time and material use\n6. Save to the SD card provided\n\n### 2. Start the Print\n1. Insert the SD card into the printer\n2. Navigate to **Print** on the printer screen\n3. Select your file\n4. Wait for the first layer to complete (watch for adhesion)\n5. If the first layer looks good, you can step away\n\n### 3. After Printing\n1. Wait for the bed to cool (do not touch the hot bed!)\n2. Gently remove your print\n3. Remove any support material\n4. Clean the build plate with isopropyl alcohol\n5. Return the SD card\n\n## Common Problems & Solutions\n\n| Problem | Cause | Fix |\n|---------|-------|-----|\n| Print not sticking | Bed not level | Ask staff to level the bed |\n| Spaghetti mess | Supports needed | Re-slice with supports enabled |\n| Rough surface | Layer height too high | Use 0.12mm layer height |\n| Warping edges | Bed adhesion issue | Use a brim in Cura settings |"}'::jsonb,
20, 1, 25);

-- Course 9: Laser Cutter Lessons
INSERT INTO lessons (module_id, title, lesson_type, content, estimated_minutes, sort_order, xp_reward) VALUES
((SELECT id FROM modules WHERE course_id = 9 AND sort_order = 1), 'Laser Safety Training', 'article',
'{"markdown": "# Laser Safety Training\n\n**This is mandatory safety training. You must pass the quiz to use the laser cutter.**\n\n## Hazards\n\n### Fire Risk\nThe laser cuts by burning material. Fire is the primary hazard.\n- **Never leave the laser unattended while cutting**\n- Keep the fire extinguisher location in mind (wall mount, left side)\n- If you see flames inside the machine, press EMERGENCY STOP\n\n### Fumes\n- The ventilation system must be ON before cutting\n- Some materials produce toxic fumes (see prohibited list)\n- If you smell unusual odors, stop cutting and alert staff\n\n### Eye Safety\n- The laser enclosure protects your eyes during normal operation\n- **Never look directly at the laser beam**\n- Do not defeat or bypass the safety interlock\n\n## Prohibited Materials\n\n**NEVER cut these materials:**\n- PVC or vinyl (releases toxic chlorine gas)\n- Polycarbonate (catches fire, produces toxic fumes)\n- ABS plastic (toxic fumes)\n- Fiberglass or carbon fiber\n- Mirrors or reflective surfaces\n- Food items\n\n## Approved Materials\n\n| Material | Cut | Engrave | Notes |\n|----------|-----|---------|-------|\n| Wood (plywood, MDF) | Yes | Yes | Up to 6mm thick |\n| Acrylic | Yes | Yes | Cast acrylic only |\n| Leather | Yes | Yes | Genuine leather only |\n| Paper/Cardboard | Yes | Yes | Watch for fire |\n| Fabric | Yes | Yes | Natural fibers best |\n| Glass | No | Yes | Engraving only |"}'::jsonb,
20, 1, 25),

((SELECT id FROM modules WHERE course_id = 9 AND sort_order = 2), 'Designing for the Laser Cutter', 'article',
'{"markdown": "# Designing for the Laser Cutter\n\nThe laser cutter reads vector files. You need to create designs in a vector editor.\n\n## Software Options\n- **Inkscape** (free, installed on Makerspace computers)\n- **Adobe Illustrator** (available on Makerspace computers)\n\n## Design Rules\n\n### Line Colors = Actions\n| Color | Action | Line Width |\n|-------|--------|------------|\n| Red (RGB: 255,0,0) | Cut through | 0.001mm (hairline) |\n| Blue (RGB: 0,0,255) | Score/etch line | 0.001mm (hairline) |\n| Black fill | Raster engrave | N/A (filled shape) |\n\n### File Format\n- Save as **.SVG** for Inkscape designs\n- Maximum cut area: **600mm x 400mm**\n- Design within the template (available on the Makerspace computer desktop)\n\n## Tips for Great Results\n- **Kerf**: The laser removes about 0.1mm of material. Account for this in tight-fitting joints\n- **Test first**: Always do a test cut on scrap material\n- **Living hinges**: Use parallel score lines to make wood bend\n- **Engrave first, cut second**: The software does this automatically"}'::jsonb,
15, 1, 20),

((SELECT id FROM modules WHERE course_id = 9 AND sort_order = 3), 'Operating the Laser Cutter', 'article',
'{"markdown": "# Operating the Laser Cutter\n\n## Pre-Flight Checklist\n- [ ] Ventilation is ON (check the switch on the wall)\n- [ ] Material is on the approved list\n- [ ] Material is flat and secured\n- [ ] Design file is loaded on the computer\n- [ ] You know where the fire extinguisher is\n\n## Step-by-Step Operation\n\n### 1. Prepare Your Material\n1. Place material on the honeycomb bed\n2. Close the lid\n3. Focus the laser using the focus tool (staff can help)\n\n### 2. Send Your Design\n1. Open your design in the laser software (RDWorks)\n2. Set power and speed for your material (reference chart on the wall)\n3. Click **Download** to send to the laser\n\n### 3. Cut\n1. Press **Start** on the laser control panel\n2. **Stay with the machine** throughout the entire cut\n3. Watch for any flame that persists longer than normal\n\n### 4. After Cutting\n1. Wait 30 seconds for fumes to clear\n2. Open the lid\n3. Remove your material and any small pieces\n4. Clean any debris from the honeycomb bed\n5. Leave the ventilation running for 2 more minutes\n\n## Recommended Settings\n\n| Material | Power (%) | Speed (mm/s) | Passes |\n|----------|-----------|--------------|--------|\n| 3mm Plywood | 60 | 15 | 1 |\n| 3mm Acrylic | 65 | 12 | 1 |\n| Leather | 25 | 50 | 1 |\n| Paper | 15 | 100 | 1 |\n| Engrave Wood | 30 | 200 | 1 |"}'::jsonb,
20, 1, 25);

-- Course 10: CNC Router Lessons
INSERT INTO lessons (module_id, title, lesson_type, content, estimated_minutes, sort_order, xp_reward) VALUES
((SELECT id FROM modules WHERE course_id = 10 AND sort_order = 1), 'CNC Router Fundamentals', 'article',
'{"markdown": "# CNC Router Fundamentals\n\nA CNC (Computer Numerical Control) router is a computer-controlled cutting machine that can carve, cut, and shape wood, plastic, and soft metals.\n\n## How It Works\n\nUnlike a laser (which burns), a CNC router uses a spinning cutting bit (like a drill) that moves in three axes:\n- **X axis**: Left and right\n- **Y axis**: Forward and back\n- **Z axis**: Up and down\n\n## Our Machine\n\n**Shapeoko Pro XXL**\n- Cutting area: 838 x 838 x 75mm\n- Spindle: 1.25 HP router\n- Materials: Wood, acrylic, aluminum, PCB\n\n## Key Terminology\n\n| Term | Definition |\n|------|------------|\n| Toolpath | The path the cutting bit follows |\n| Feed rate | How fast the bit moves horizontally |\n| Plunge rate | How fast the bit moves downward |\n| Depth of cut | How deep each pass goes |\n| Stepover | Overlap between adjacent passes |\n| Wasteboard | Sacrificial board beneath your material |\n\n## Prerequisites\n- Makerspace Orientation (Course 7) completed\n- Comfortable with basic computer operations\n- Review of this full course\n- Passing score on the CNC quiz"}'::jsonb,
20, 1, 20),

((SELECT id FROM modules WHERE course_id = 10 AND sort_order = 2), 'Creating Toolpaths in Carbide Create', 'article',
'{"markdown": "# Creating Toolpaths in Carbide Create\n\nCarbide Create is free software for designing and generating CNC toolpaths.\n\n## Setting Up Your Project\n1. Open Carbide Create\n2. Set your stock size (material dimensions)\n3. Set material thickness\n4. Choose your zero position (usually bottom-left, top of material)\n\n## Design\n- Draw shapes using the tools on the left\n- Import SVG files from other programs\n- Use boolean operations to combine/subtract shapes\n\n## Toolpath Types\n\n### Contour (Profile)\nCuts along the outline of a shape.\n- **Outside**: Cuts around the outside (for cutting parts out)\n- **Inside**: Cuts inside the line (for pockets and holes)\n- **On path**: Cuts centered on the line (for engraving)\n\n### Pocket\nRemoves all material inside a shape to a set depth.\n- Great for recesses, trays, and signs with raised letters\n\n### Drill\nPlunges straight down to create holes.\n\n## Setting Feeds and Speeds\n\nFor pine/softwood with a 1/4 inch bit:\n- Feed rate: 1000 mm/min\n- Plunge rate: 300 mm/min\n- Depth per pass: 2mm\n- Stepover: 40%\n\n**Always use the feeds and speeds chart posted at the machine.**"}'::jsonb,
25, 1, 25),

((SELECT id FROM modules WHERE course_id = 10 AND sort_order = 3), 'Advanced CNC Operations', 'article',
'{"markdown": "# Advanced CNC Operations\n\n## Workholding\n\nSecuring your material is critical for safety and accuracy.\n\n### Methods\n- **Clamps**: T-track clamps for most operations\n- **Double-sided tape**: For thin materials and engraving\n- **Screws through wasteboard**: For large pieces (screw into spoilboard)\n- **Blue painter''s tape + superglue**: Tape on both surfaces, glue together\n\n## Multi-Pass Strategies\n\n### Roughing and Finishing\n1. **Roughing pass**: Fast, removes bulk material (larger stepover, deeper cuts)\n2. **Finishing pass**: Slow, smooth surface (small stepover, light cuts)\n\n### Tabs\nSmall bridges that keep your part attached to the stock during cutting.\n- Add tabs in Carbide Create under contour toolpath settings\n- Cut tabs with a utility knife after removing from machine\n- Sand tab marks smooth\n\n## Tool Changes\n\nSome projects require multiple bits:\n1. Complete all toolpaths for Bit 1\n2. The machine will pause and prompt for a tool change\n3. Install the new bit\n4. **Re-zero the Z axis** (critical!)\n5. Continue the job\n\n## Project Ideas\n- Wooden name signs with raised letters\n- Custom cutting boards with juice grooves\n- Topographic maps from contour data\n- Wooden box joints\n- Inlay work (two-tone designs)"}'::jsonb,
25, 1, 30);


-- =============================================
-- QUIZ QUESTIONS
-- =============================================

-- Quiz for Course 1, Module 1 (Library Values)
INSERT INTO quiz_questions (lesson_id, question_text, question_type, options, explanation, sort_order) VALUES
(1, 'What is the first core value of Little Schitt Creek Library?', 'multiple_choice',
'{"choices": [{"text": "Speed of service", "correct": false}, {"text": "Accessibility first", "correct": true}, {"text": "Quantity of books", "correct": false}, {"text": "Technology focus", "correct": false}]}',
'Our first core value is Accessibility First - every decision considers accessibility.', 1),
(1, 'Neurodivergence is a problem to be solved at our library.', 'true_false',
'{"choices": [{"text": "True", "correct": false}, {"text": "False", "correct": true}]}',
'Neurodivergence is not a problem to solve - it is a valuable perspective we welcome.', 2),
(2, 'Our library provides sensory kits that include noise-canceling headphones.', 'true_false',
'{"choices": [{"text": "True", "correct": true}, {"text": "False", "correct": false}]}',
'Sensory kits are available at the front desk and include noise-canceling headphones and fidget tools.', 3);

-- Quiz for Course 7 (Makerspace)
INSERT INTO quiz_questions (lesson_id, question_text, question_type, options, explanation, sort_order)
SELECT l.id, q.question_text, q.question_type, q.options::jsonb, q.explanation, q.sort_order
FROM lessons l
CROSS JOIN (VALUES
  ('What is the minimum age to use the Makerspace independently?', 'multiple_choice',
   '{"choices": [{"text": "12", "correct": false}, {"text": "14", "correct": true}, {"text": "16", "correct": false}, {"text": "18", "correct": false}]}',
   'Library card holders age 14+ can use the Makerspace independently. Under 14 requires a guardian.', 1),
  ('Which of these is NOT allowed in the Makerspace?', 'multiple_choice',
   '{"choices": [{"text": "Closed-toe shoes", "correct": false}, {"text": "Safety glasses", "correct": false}, {"text": "Food and drinks near equipment", "correct": true}, {"text": "Bringing your own materials", "correct": false}]}',
   'No food or drinks are allowed near equipment.', 2),
  ('You can use any equipment without training as long as staff are nearby.', 'true_false',
   '{"choices": [{"text": "True", "correct": false}, {"text": "False", "correct": true}]}',
   'You must ask before using any equipment you have not been trained on.', 3),
  ('Three no-shows for equipment bookings result in a 30-day booking suspension.', 'true_false',
   '{"choices": [{"text": "True", "correct": true}, {"text": "False", "correct": false}]}',
   'Correct. Three no-shows result in a 30-day booking suspension.', 4)
) AS q(question_text, question_type, options, explanation, sort_order)
WHERE l.title = 'Safety Rules & Equipment Booking';

-- Quiz for Course 9 (Laser Safety - critical)
INSERT INTO quiz_questions (lesson_id, question_text, question_type, options, explanation, sort_order)
SELECT l.id, q.question_text, q.question_type, q.options::jsonb, q.explanation, q.sort_order
FROM lessons l
CROSS JOIN (VALUES
  ('What should you NEVER do while the laser cutter is operating?', 'multiple_choice',
   '{"choices": [{"text": "Watch through the window", "correct": false}, {"text": "Leave it unattended", "correct": true}, {"text": "Stand nearby", "correct": false}, {"text": "Check the time remaining", "correct": false}]}',
   'Never leave the laser unattended while cutting. Fire is the primary hazard.', 1),
  ('Which material is PROHIBITED in the laser cutter?', 'multiple_choice',
   '{"choices": [{"text": "Plywood", "correct": false}, {"text": "Leather", "correct": false}, {"text": "PVC/Vinyl", "correct": true}, {"text": "Acrylic", "correct": false}]}',
   'PVC or vinyl releases toxic chlorine gas when cut and must never be used.', 2),
  ('The ventilation system must be ON before cutting.', 'true_false',
   '{"choices": [{"text": "True", "correct": true}, {"text": "False", "correct": false}]}',
   'Correct. Always ensure ventilation is on before starting any cut.', 3),
  ('What color line means CUT THROUGH in your design?', 'multiple_choice',
   '{"choices": [{"text": "Blue", "correct": false}, {"text": "Black", "correct": false}, {"text": "Red", "correct": true}, {"text": "Green", "correct": false}]}',
   'Red lines (RGB: 255,0,0) indicate cut-through operations.', 4),
  ('You can engrave on glass using the laser cutter.', 'true_false',
   '{"choices": [{"text": "True", "correct": true}, {"text": "False", "correct": false}]}',
   'Correct. Glass can be engraved (but not cut) with the laser cutter.', 5),
  ('If you see persistent flames inside the laser, what should you do first?', 'multiple_choice',
   '{"choices": [{"text": "Open the lid", "correct": false}, {"text": "Press EMERGENCY STOP", "correct": true}, {"text": "Blow on the flame", "correct": false}, {"text": "Wait for it to go out", "correct": false}]}',
   'Press the EMERGENCY STOP button immediately if you see persistent flames.', 6)
) AS q(question_text, question_type, options, explanation, sort_order)
WHERE l.title = 'Laser Safety Training';

-- Quiz for Online Safety (Course 5)
INSERT INTO quiz_questions (lesson_id, question_text, question_type, options, explanation, sort_order)
SELECT l.id, q.question_text, q.question_type, q.options::jsonb, q.explanation, q.sort_order
FROM lessons l
CROSS JOIN (VALUES
  ('Which is the strongest password?', 'multiple_choice',
   '{"choices": [{"text": "password123", "correct": false}, {"text": "MyBirthday1990", "correct": false}, {"text": "Sunshine#Library2026!", "correct": true}, {"text": "abcdef", "correct": false}]}',
   'Strong passwords have 12+ characters with a mix of uppercase, lowercase, numbers, and symbols.', 1),
  ('A legitimate company will ask for your Social Security Number via email.', 'true_false',
   '{"choices": [{"text": "True", "correct": false}, {"text": "False", "correct": true}]}',
   'Legitimate companies never ask for sensitive personal information via email.', 2),
  ('What does the lock icon in your browser address bar mean?', 'multiple_choice',
   '{"choices": [{"text": "The website is popular", "correct": false}, {"text": "The connection is secure (HTTPS)", "correct": true}, {"text": "You need a password", "correct": false}, {"text": "The site is government-owned", "correct": false}]}',
   'The lock icon indicates the site uses HTTPS, meaning your connection is encrypted.', 3)
) AS q(question_text, question_type, options, explanation, sort_order)
WHERE l.title = 'Staying Safe Online';


-- =============================================
-- ENROLLMENTS (users taking courses)
-- =============================================

-- Staff enrolled in Library Essentials (completed)
INSERT INTO enrollments (user_id, course_id, enrolled_at, completed_at)
SELECT u.id, 1, NOW() - interval '60 days', NOW() - interval '55 days'
FROM users u WHERE u.role = 'STAFF' AND u.id <= 79
ON CONFLICT DO NOTHING;

-- Patrons enrolled in various courses
DO $$
DECLARE
  patron_ids INTEGER[];
  i INTEGER;
  c_id INTEGER;
  courses_for_patrons INTEGER[] := ARRAY[2, 3, 4, 5, 6, 7];
BEGIN
  SELECT ARRAY(SELECT id FROM users WHERE role = 'PATRON' AND patron_status = 'ACTIVE' ORDER BY random() LIMIT 40) INTO patron_ids;

  FOR i IN 1..array_length(patron_ids, 1) LOOP
    -- Each patron enrolled in 1-3 courses
    c_id := courses_for_patrons[1 + (i % array_length(courses_for_patrons, 1))];
    INSERT INTO enrollments (user_id, course_id, enrolled_at, completed_at)
    VALUES (patron_ids[i], c_id, NOW() - ((10 + random() * 50)::int || ' days')::interval,
      CASE WHEN random() > 0.4 THEN NOW() - ((1 + random() * 30)::int || ' days')::interval ELSE NULL END)
    ON CONFLICT DO NOTHING;

    -- Some in a second course
    IF random() > 0.5 THEN
      c_id := courses_for_patrons[1 + ((i + 3) % array_length(courses_for_patrons, 1))];
      INSERT INTO enrollments (user_id, course_id, enrolled_at, completed_at)
      VALUES (patron_ids[i], c_id, NOW() - ((5 + random() * 30)::int || ' days')::interval,
        CASE WHEN random() > 0.6 THEN NOW() - ((1 + random() * 15)::int || ' days')::interval ELSE NULL END)
      ON CONFLICT DO NOTHING;
    END IF;
  END LOOP;
END $$;

-- Makerspace training enrollments
INSERT INTO enrollments (user_id, course_id, enrolled_at, completed_at)
SELECT u.id, 8, NOW() - ((5 + random() * 30)::int || ' days')::interval,
  CASE WHEN random() > 0.3 THEN NOW() - ((1 + random() * 10)::int || ' days')::interval ELSE NULL END
FROM users u WHERE u.email IN ('james.wilson@email.com', 'ben.taylor@email.com', 'zoe.huang@email.com', 'ethan.park@email.com', 'maya.singh@email.com', 'alex.rivera@email.com', 'priya.patel@email.com', 'greg.thompson@email.com')
ON CONFLICT DO NOTHING;
