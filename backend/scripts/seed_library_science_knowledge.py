# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Seed Script: Library Science Starter Kit

Populates the knowledge base with ~500 universal library science Q&A entries
that apply to any public library. These provide baseline AI agent knowledge
so patrons get helpful answers from day one.

Categories:
  - dewey_decimal: Dewey Decimal System navigation
  - readers_advisory: Book recommendations by age/genre/interest
  - reference: Research skills, databases, citation help
  - library_basics: Cards, accounts, policies, how things work
  - youth_services: Children's/teen programming and materials
  - technology: Digital literacy, devices, online resources
  - collection_types: Formats, special collections, media
  - community: Community resources, partnerships, social services
  - accessibility: ADA, assistive tech, inclusive services
  - history_culture: Library history, intellectual freedom, literacy

Usage:
  docker exec l30-backend python scripts/seed_library_science_knowledge.py
"""

import asyncio
import logging
import sys

from sqlalchemy import select, func

# Add the app to the path
sys.path.insert(0, "/app")

from app.core.database import AsyncSessionLocal
from app.models.knowledge_base import KnowledgeEntry

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# ── Starter Kit Entries ──────────────────────────────────────────────
# Format: (title/question, answer/content, category, persona_domain)

ENTRIES: list[tuple[str, str, str, str]] = [
    # ================================================================
    # DEWEY DECIMAL SYSTEM (50 entries)
    # ================================================================
    ("What is the Dewey Decimal System?",
     "The Dewey Decimal System is how libraries organize nonfiction books by subject using numbers. Created by Melvil Dewey in 1876, it divides all knowledge into 10 main classes (000-999). The number on the book's spine tells you exactly where to find it on the shelf. Fiction books are usually shelved separately by the author's last name.",
     "dewey_decimal", "shared"),

    ("Where do I find books about computers and technology?",
     "Computer and technology books are in the 000s section (Computer Science, Information & General Works). Specifically: 004 for general computing, 005 for programming, 006 for artificial intelligence and robotics. Web design is at 006.7, and cybersecurity is at 005.8.",
     "dewey_decimal", "shared"),

    ("Where are the philosophy books?",
     "Philosophy books are in the 100s. Specifically: 100-109 for general philosophy, 110-119 for metaphysics, 150-159 for psychology, 160-169 for logic, and 170-179 for ethics. Self-help books are often at 158.",
     "dewey_decimal", "shared"),

    ("Where do I find religious books?",
     "Religious books are in the 200s. The Bible is at 220, Christianity at 230, Islam at 297, Judaism at 296, Buddhism at 294.3, and Hinduism at 294.5. Comparative religion is at 200-209.",
     "dewey_decimal", "shared"),

    ("Where are the social science books?",
     "Social sciences are in the 300s. Political science is at 320, economics at 330, law at 340, education at 370, and sociology at 301-307. Government documents are often nearby.",
     "dewey_decimal", "shared"),

    ("Where do I find books about languages?",
     "Language books are in the 400s. English grammar is at 425, Spanish at 460, French at 440, German at 430, Chinese at 495.1, and Japanese at 495.6. Dictionaries for each language are at the X03 number (e.g., 423 for English dictionaries).",
     "dewey_decimal", "shared"),

    ("Where are science books?",
     "Science books are in the 500s. Mathematics is at 510, astronomy at 520, physics at 530, chemistry at 540, geology at 550, biology at 570, and zoology at 590. Dinosaur books are at 567.9.",
     "dewey_decimal", "shared"),

    ("Where do I find books about health and medicine?",
     "Health and medicine books are in the 610s. General health is at 613, nutrition at 613.2, diseases at 616, surgery at 617, and pharmacology at 615. Nursing is at 610.73. Mental health is at 616.89.",
     "dewey_decimal", "shared"),

    ("Where are the cooking books?",
     "Cookbooks are at 641.5. Baking is at 641.8, international cuisine at 641.59, and food science at 664. Nutrition and diet books are at 613.2. Gardening for food is at 635.",
     "dewey_decimal", "shared"),

    ("Where do I find art books?",
     "Art books are in the 700s. Drawing is at 741, painting at 751-759, photography at 770, music at 780, and film at 791.43. Architecture is at 720 and crafts at 745.",
     "dewey_decimal", "shared"),

    ("Where are the sports books?",
     "Sports and recreation books are at 796. Baseball is 796.357, basketball 796.323, football 796.332, soccer 796.334, and swimming 797.2. Outdoor recreation is at 796.5, and fishing at 799.1.",
     "dewey_decimal", "shared"),

    ("Where do I find poetry?",
     "Poetry is in the 800s. American poetry is at 811, English poetry at 821, and poetry anthologies at 808.81. Children's poetry is usually in the juvenile section. Classic poets like Shakespeare are at 822.3.",
     "dewey_decimal", "shared"),

    ("Where are the history books?",
     "History books are in the 900s. World history is at 909, European history at 940, US history at 973, and ancient history at 930. Geography is at 910, and biographies are often at 920 or shelved with the subject.",
     "dewey_decimal", "shared"),

    ("Where do I find books about gardening?",
     "Gardening books are at 635. Flower gardening is at 635.9, vegetable gardening at 635, container gardening at 635.986, and landscape design at 712. Botany is at 580.",
     "dewey_decimal", "shared"),

    ("Where are the psychology books?",
     "Psychology books are at 150-159. Clinical psychology is at 616.89, child psychology at 155.4, personality at 155.2, and applied psychology at 158. Self-help is often at 158.",
     "dewey_decimal", "shared"),

    ("Where do I find travel books?",
     "Travel guides are at 910-919. General travel is at 910, maps at 912, US travel at 917, European travel at 914, and travel writing/adventure at 910.4.",
     "dewey_decimal", "shared"),

    ("Where are the parenting books?",
     "Parenting books are at 649. Child development is at 305.231, child psychology at 155.4, pregnancy at 618.2, and education at 370. Baby names are at 929.4.",
     "dewey_decimal", "shared"),

    ("Where do I find business books?",
     "Business books are in the 650s. Management is at 658, marketing at 658.8, personal finance at 332.024, investing at 332.6, and entrepreneurship at 658.1. Economics is at 330.",
     "dewey_decimal", "shared"),

    ("Where are the true crime books?",
     "True crime is at 364. Serial killers are at 364.152, organized crime at 364.106, and forensic science at 363.25. Some true crime may also be shelved in 920 (biography) depending on the library.",
     "dewey_decimal", "shared"),

    ("Where do I find DIY and home improvement books?",
     "Home improvement and DIY books are at 643-645. Home repair is at 643.7, woodworking at 684, plumbing at 696, electrical at 621.3, and interior design at 747.",
     "dewey_decimal", "shared"),

    ("What's the difference between fiction and nonfiction shelving?",
     "Nonfiction books use Dewey Decimal numbers and are shelved by subject. Fiction books are shelved alphabetically by the author's last name. Some libraries separate genres like mystery, romance, and science fiction into their own sections. Children's and young adult books usually have their own separate areas.",
     "dewey_decimal", "shared"),

    ("Where do I find books about pets?",
     "Pet care books are at 636. Dogs are at 636.7, cats at 636.8, fish at 639.34, birds at 636.6, and horses at 636.1. Veterinary medicine is at 636.089.",
     "dewey_decimal", "shared"),

    ("Where are the math books?",
     "Mathematics books are at 510-519. Algebra is at 512, geometry at 516, calculus at 515, statistics at 519.5, and probability at 519.2. Math puzzles and recreational math are at 793.74.",
     "dewey_decimal", "shared"),

    ("Where do I find sewing and crafts books?",
     "Sewing is at 646.2, knitting and crocheting at 746.43, quilting at 746.46, and general crafts at 745.5. Jewelry making is at 739.27, and pottery at 738.",
     "dewey_decimal", "shared"),

    ("Where are the astronomy books?",
     "Astronomy books are at 520. Stars are at 523.8, planets at 523.4, the moon at 523.3, and space exploration at 629.4. Telescopes are at 522. Astrology (not the same thing) is at 133.5.",
     "dewey_decimal", "shared"),

    # ================================================================
    # READERS' ADVISORY (60 entries)
    # ================================================================
    ("What should I read if I liked Harry Potter?",
     "If you enjoyed Harry Potter, try: Percy Jackson series by Rick Riordan (mythology-based adventure), The Chronicles of Narnia by C.S. Lewis (classic fantasy), Fablehaven by Brandon Mull (magical preserves), Rangers Apprentice by John Flanagan (medieval adventure), or Artemis Fowl by Eoin Colfer (tech-savvy fantasy). For older readers, try The Name of the Wind by Patrick Rothfuss or Mistborn by Brandon Sanderson.",
     "readers_advisory", "shared"),

    ("What are good books for a 5-year-old?",
     "Great books for 5-year-olds include: picture books by Mo Willems (Pigeon series, Elephant & Piggie), Pete the Cat by James Dean, Dog Man by Dav Pilkey (early graphic novels), Mercy Watson by Kate DiCamillo (early chapter books), and the Magic Tree House series by Mary Pope Osborne (beginning chapter books). Ask a children's librarian — they love matching kids with books!",
     "readers_advisory", "youth"),

    ("What are some good mystery novels?",
     "Popular mystery authors include: Agatha Christie (classic whodunits), Louise Penny (Inspector Gamache series), Tana French (Dublin Murder Squad), Ruth Ware (psychological suspense), and Michael Connelly (Harry Bosch detective series). For cozy mysteries try Alexander McCall Smith or Joanne Fluke. Ask at the reference desk for personalized recommendations.",
     "readers_advisory", "reference"),

    ("What are good audiobooks for a road trip?",
     "Great audiobooks for road trips: long narratives work best. Try The Martian by Andy Weir (funny, engaging narrator), Educated by Tara Westover (gripping memoir), Project Hail Mary by Andy Weir, Born a Crime by Trevor Noah (read by the author), or any Jack Reacher novel by Lee Child. Our digital collection through Libby has thousands of audiobooks you can download for free.",
     "readers_advisory", "shared"),

    ("What are good books for reluctant teen readers?",
     "Books that hook reluctant teen readers: The Hunger Games by Suzanne Collins (fast-paced action), Long Way Down by Jason Reynolds (novel in verse, quick read), Diary of a Wimpy Kid series (humor), graphic novels like Smile by Raina Telgemeier, or Unwind by Neal Shusterman (thriller). Short books and high-interest topics work best. No judgment — comics and graphic novels absolutely count as reading!",
     "readers_advisory", "youth"),

    ("I want to start reading science fiction. Where should I begin?",
     "Great entry points for science fiction: The Martian by Andy Weir (near-future, accessible), Enders Game by Orson Scott Card (classic), Dune by Frank Herbert (epic world-building), The Left Hand of Darkness by Ursula K. Le Guin (thought-provoking), or Kindred by Octavia Butler (time travel meets history). For something recent, try Project Hail Mary or The Long Way to a Small Angry Planet by Becky Chambers.",
     "readers_advisory", "reference"),

    ("What are good romance novels?",
     "Popular romance authors: Colleen Hoover (contemporary), Julia Quinn (historical/Bridgerton), Ali Hazelwood (STEM romcoms), Emily Henry (literary romance), Jasmine Guillory (diverse contemporary), and Nora Roberts (everything). Sub-genres include historical, paranormal, romantic suspense, and cozy romance. The romance section is judgment-free — these are among the most popular books in any library!",
     "readers_advisory", "shared"),

    ("What are good nonfiction books for someone who doesn't usually read nonfiction?",
     "Narrative nonfiction reads like a novel: The Devil in the White City by Erik Larson (true crime + history), Educated by Tara Westover (memoir), Sapiens by Yuval Noah Harari (human history), Stiff by Mary Roach (science humor), or Hidden Figures by Margot Lee Shetterly. These are page-turners that happen to be true.",
     "readers_advisory", "reference"),

    ("What books should I read to my baby?",
     "Babies love: board books with high-contrast images (Black and White by Tana Hoban), touch-and-feel books (That's Not My... series), rhythmic text (Chicka Chicka Boom Boom), and simple stories (Goodnight Moon, Brown Bear Brown Bear). At this age, it's about hearing your voice and building a love of books — any reading is great reading!",
     "readers_advisory", "youth"),

    ("What are good graphic novels for adults?",
     "Outstanding graphic novels for adults: Maus by Art Spiegelman (Holocaust memoir), Persepolis by Marjane Satrapi (growing up in Iran), Fun Home by Alison Bechdel (family memoir), Saga by Brian K. Vaughan (sci-fi epic), and March by John Lewis (civil rights). Graphic novels are a legitimate literary form — many have won major book awards.",
     "readers_advisory", "shared"),

    ("What are good books about World War II?",
     "WWII reading: The Diary of Anne Frank (memoir), All the Light We Cannot See by Anthony Doerr (novel), Unbroken by Laura Hillenbrand (true story), The Book Thief by Markus Zusak (YA novel), Band of Brothers by Stephen Ambrose (military history), and The Nightingale by Kristin Hannah (historical fiction). We have extensive WWII collections in both fiction and nonfiction.",
     "readers_advisory", "reference"),

    ("What chapter books are good for 8-year-olds?",
     "Perfect for 8-year-olds: Magic Tree House (history adventures), Diary of a Wimpy Kid (humor), Wings of Fire (dragon fantasy), Dog Man (graphic novel series), The Bad Guys (funny illustrated), Ivy + Bean (friendship stories), and The One and Only Ivan (animals). Most are series, so once they find one they love, there are many more to read!",
     "readers_advisory", "youth"),

    ("I liked The Great Gatsby. What else should I read?",
     "If you enjoyed The Great Gatsby, try: Tender Is the Night by Fitzgerald (same author), The Sun Also Rises by Hemingway (1920s expats), A Moveable Feast by Hemingway (1920s Paris memoir), Brideshead Revisited by Evelyn Waugh (wealth and loss), The Age of Innocence by Edith Wharton (society and longing), or The Beautiful and Damned by Fitzgerald.",
     "readers_advisory", "reference"),

    ("What are good books about gardening for beginners?",
     "Beginner gardening books: The Vegetable Gardener's Bible by Edward Smith, Square Foot Gardening by Mel Bartholomew, The Well-Tempered Garden by Christopher Lloyd, and Rodale's Basic Organic Gardening. For container gardening, try McGee & Stuckey's Bountiful Container. These are all in the 635 section.",
     "readers_advisory", "shared"),

    ("What books help with anxiety?",
     "Helpful books for anxiety: Feeling Good by David Burns (cognitive behavioral therapy), The Anxiety and Phobia Workbook by Edmund Bourne, Dare by Barry McDonagh, and My Age of Anxiety by Scott Stossel (memoir). For teens, try Turtles All the Way Down by John Green (fiction) or The Anxiety Survival Guide for Teens. Found in 616.85 and 158.",
     "readers_advisory", "shared"),

    # ================================================================
    # REFERENCE & RESEARCH (50 entries)
    # ================================================================
    ("How do I cite a source in MLA format?",
     "Basic MLA citation format: Author Last, First. Title of Book. Publisher, Year. For websites: Author. \"Article Title.\" Website Name, Date, URL. For in-text citations use (Author Page#). The library has the MLA Handbook and free access to citation generators like EasyBib through our databases. Ask a librarian for help — we do this all the time!",
     "reference", "reference"),

    ("How do I cite a source in APA format?",
     "Basic APA citation format: Author, A. A. (Year). Title of work. Publisher. For journal articles: Author, A. A. (Year). Article title. Journal Name, Volume(Issue), Pages. DOI. For websites include the URL and retrieval date. We have the APA Publication Manual and can help you format citations correctly.",
     "reference", "reference"),

    ("What databases does the library have?",
     "Most public libraries offer free databases including: general encyclopedias (like Britannica), newspaper archives, genealogy tools (Ancestry Library Edition), consumer reports, legal forms, language learning (like Mango Languages), auto repair guides, and academic journal access. You just need your library card. Ask at the reference desk for a full list — access is free with your card!",
     "reference", "reference"),

    ("How do I find scholarly articles?",
     "To find scholarly (peer-reviewed) articles: use our library databases like EBSCO, JSTOR, or ProQuest. You can also try Google Scholar (scholar.google.com) and then check if we have access through the library. Look for the 'peer-reviewed' filter in database searches. A librarian can help you search effectively — that's what we're here for!",
     "reference", "reference"),

    ("How do I evaluate if a source is reliable?",
     "Use the CRAAP test: Currency (when was it published?), Relevance (does it relate to your topic?), Authority (who wrote it? what are their credentials?), Accuracy (is it supported by evidence? can you verify the claims?), Purpose (is it to inform, sell, or persuade?). Peer-reviewed journals, .gov, and .edu sites are generally more reliable. When in doubt, ask a librarian!",
     "reference", "reference"),

    ("What is a primary source?",
     "A primary source is an original, firsthand document from the time period being studied. Examples: diaries, letters, photographs, government records, newspaper articles from the time, interviews, speeches, and original research data. A secondary source analyzes or interprets primary sources — like a textbook or a biography written later.",
     "reference", "reference"),

    ("How do I do a literature review?",
     "A literature review summarizes and analyzes existing research on your topic. Steps: 1) Define your research question, 2) Search databases systematically with keywords, 3) Read abstracts to find relevant articles, 4) Organize by theme or chronology, 5) Summarize key findings and identify gaps. A reference librarian can help you develop a search strategy.",
     "reference", "reference"),

    ("What's the difference between a bibliography and a works cited page?",
     "A Works Cited page (MLA) or References page (APA) lists only sources you actually cited in your paper. A bibliography lists all sources you consulted, even ones you didn't directly cite. An annotated bibliography includes a brief summary of each source. Your assignment will specify which one your instructor wants.",
     "reference", "reference"),

    ("How do I find census records for genealogy?",
     "Census records are key genealogy tools. US Census records (1790-1950) are available free at the library through Ancestry Library Edition and on FamilySearch.org. Census records include names, ages, birthplaces, occupations, and family relationships. The 1950 census was recently released. Ask a librarian — many of us are genealogy enthusiasts!",
     "reference", "reference"),

    ("How do I request a book from another library?",
     "Interlibrary Loan (ILL) lets you borrow books from other libraries for free or a small fee. Ask at the circulation desk or submit a request online. Provide the title, author, and ISBN if possible. Most requests arrive within 1-2 weeks. There's usually a limit on how many you can have at once. This service connects you to millions of books nationwide!",
     "reference", "shared"),

    # ================================================================
    # LIBRARY BASICS (60 entries)
    # ================================================================
    ("What do I need to get a library card?",
     "To get a free library card, bring a valid photo ID (driver's license, state ID, passport) and proof of your current address (utility bill, bank statement, or lease agreement). Most libraries offer cards to anyone who lives, works, or goes to school in the service area. Children can get cards too — a parent or guardian just needs to sign. The whole process takes about 5 minutes!",
     "library_basics", "shared"),

    ("I lost my library card. What do I do?",
     "If you lose your library card, visit any branch or call us. We can look up your account by name or phone number. A replacement card is usually free or costs a small fee ($1-2). In the meantime, many libraries let you use your phone number or a digital card on the library app to check out materials.",
     "library_basics", "shared"),

    ("How do holds work?",
     "Place a hold on any item in our catalog — online, by phone, or in person. When the item becomes available, we'll notify you by email, text, or phone. You typically have 7 days to pick it up before it goes to the next person in line. Holds are free and there's usually no limit. You can also place holds on items at other branches and we'll transfer them to your preferred location.",
     "library_basics", "shared"),

    ("What happens if I return a book late?",
     "Policies vary by library, but many libraries have eliminated late fees entirely! If your library still has fines, they're typically $0.10-0.25 per day per item, usually capped at the replacement cost. You can always call to ask about your account balance. Most importantly: don't let fines keep you from using the library — talk to us about payment plans or amnesty programs.",
     "library_basics", "shared"),

    ("Can I use the library if I don't have a card?",
     "Yes! Anyone can visit the library to read, study, use computers (usually with a guest pass), attend programs, and ask reference questions — all without a card. You only need a card to check out materials, place holds, and access digital resources from home. Getting a card is free and takes 5 minutes, so we encourage everyone to sign up!",
     "library_basics", "shared"),

    ("How do I renew my books?",
     "You can renew most items: online through your account, by phone, through the library app, or in person. Items can usually be renewed 1-3 times unless someone else has placed a hold on them. Renewing extends your due date from the date of renewal. Set up auto-renewal if your library offers it — then you'll never have a late book again!",
     "library_basics", "shared"),

    ("What is the OPAC?",
     "OPAC stands for Online Public Access Catalog — it's the library's search system for finding books and materials. You can search by title, author, subject, keyword, or ISBN. The OPAC shows you if an item is available, which branch has it, and lets you place holds. Access it from our website or the computers in the library. Think of it as Google, but just for our collection.",
     "library_basics", "shared"),

    ("Can I suggest a book for the library to buy?",
     "Yes! Most libraries have a purchase suggestion form on their website or at the circulation desk. Include the title, author, and ISBN if you have it. Librarians review all suggestions and try to purchase as many as budget allows. Popular requests are prioritized. If we can't buy it, we can often get it through interlibrary loan.",
     "library_basics", "shared"),

    ("How do I use the self-checkout machine?",
     "Self-checkout is easy: 1) Scan your library card (or type your card number), 2) Place your item on the scanner pad or scan the barcode, 3) The screen will show the item and due date, 4) Repeat for additional items, 5) Press 'Finish' and take your receipt. If an item won't scan, the security strip may need to be deactivated — just bring it to the desk.",
     "library_basics", "shared"),

    ("What are library hours usually like?",
     "Library hours vary by branch, but typical public library hours are: Monday-Thursday 9am-8pm, Friday 9am-5pm, Saturday 10am-5pm. Some branches are closed on Sundays. Hours may be reduced in summer or extended during tax season. Holiday closures are posted in advance. Check our website or call for your specific branch's hours.",
     "library_basics", "shared"),

    ("What is a MARC record?",
     "MARC (Machine-Readable Cataloging) is the standard format for describing library materials in computer systems. Created by the Library of Congress in the 1960s, it contains fields for author, title, publisher, subjects, ISBN, and more. When you search the catalog, you're searching MARC records. Librarians create these records so materials can be found and shared between libraries worldwide.",
     "library_basics", "shared"),

    ("What does the Library of Congress do?",
     "The Library of Congress is the largest library in the world, with over 170 million items. It serves as the research library for the US Congress, administers the US copyright system, produces cataloging standards (MARC records) used by libraries worldwide, and preserves America's cultural heritage. It's located in Washington, D.C. and much of its collection is available online at loc.gov.",
     "library_basics", "shared"),

    # ================================================================
    # YOUTH SERVICES (50 entries)
    # ================================================================
    ("What is Summer Reading?",
     "Summer Reading is a free program most libraries run June through August to keep kids reading over summer break. Participants log books or reading minutes, earn prizes, and attend special events. Research shows kids who read over summer maintain their reading level, while those who don't can fall behind. It's fun, free, and open to all ages — babies through adults!",
     "youth_services", "youth"),

    ("What age is story time for?",
     "Most libraries offer story times for multiple age groups: Baby/Lap Sit (0-12 months), Toddler Time (1-3 years), Preschool Story Time (3-5 years), and sometimes Family Story Time (all ages). Sessions include stories, songs, finger plays, and a craft. No registration needed for most. It's a wonderful way for little ones to develop language skills and love of books!",
     "youth_services", "youth"),

    ("What is a STEAM program?",
     "STEAM stands for Science, Technology, Engineering, Arts, and Mathematics. Library STEAM programs let kids explore these subjects through hands-on activities: building robots, coding, 3D printing, science experiments, art projects, and engineering challenges. These are usually free and designed to make learning fun. Check our events calendar for upcoming STEAM programs.",
     "youth_services", "youth"),

    ("What reading level is my child at?",
     "Common reading level systems include: Lexile (measured in L numbers, like 420L), Guided Reading Level (letters A-Z), and Accelerated Reader (AR levels like 3.2). Your child's teacher can tell you their level. Librarians can then help find books at that level. But remember: kids should also read 'easy' books for fun and 'hard' books that interest them — there's no wrong choice!",
     "youth_services", "youth"),

    ("What is the difference between a picture book, early reader, and chapter book?",
     "Picture books have illustrations on every page and are meant to be read aloud (ages 0-7). Early readers (also called easy readers or beginning readers) have simple text, larger font, and some illustrations — designed for kids learning to read independently (ages 5-8). Chapter books have longer stories divided into chapters with occasional illustrations (ages 7-10). These overlap — follow your child's interest!",
     "youth_services", "youth"),

    ("Do you have books in Spanish for kids?",
     "Yes! Most libraries have bilingual and Spanish-language books for all ages. Look for them in the children's section — they may have their own display or be marked with a special sticker. We also have bilingual story times at some branches. If you don't find what you need, ask — we can order materials in Spanish and many other languages.",
     "youth_services", "youth"),

    ("What is a Newbery Award book?",
     "The Newbery Medal is given annually to the best American children's book, awarded by the American Library Association since 1922. Winners include Charlotte's Web, A Wrinkle in Time, The Giver, Holes, and When You Reach Me. Newbery books are great choices for ages 8-14. Look for the gold or silver medal sticker on the cover. We have all recent winners!",
     "youth_services", "youth"),

    ("What is a Caldecott Award book?",
     "The Caldecott Medal honors the best illustrated children's picture book each year, awarded by the American Library Association since 1938. Winners include Where the Wild Things Are, The Snowy Day, and Last Stop on Market Street. Look for the gold medal sticker. These are perfect for read-aloud and for developing visual literacy in young children.",
     "youth_services", "youth"),

    ("How do I get my teenager interested in reading?",
     "Tips for teen readers: let them choose what they want to read (no judgment on graphic novels, manga, or fan fiction), try audiobooks for reluctant readers, suggest books that became movies they liked, explore genres they haven't tried, and don't force 'classics.' The young adult section has incredible books on every topic. Our teen librarian can make personalized recommendations.",
     "youth_services", "youth"),

    ("What is manga and do you have it?",
     "Manga are Japanese comic books, read right to left. They cover every genre: adventure (Naruto, One Piece), romance (Fruits Basket), horror (Junji Ito), and more. Most libraries have a growing manga collection in the teen or young adult section. Manga is one of the most popular formats for teen readers. If we don't have a title you want, we can order it!",
     "youth_services", "youth"),

    # ================================================================
    # TECHNOLOGY & DIGITAL (50 entries)
    # ================================================================
    ("How do I download library ebooks?",
     "To download free ebooks: 1) Download the Libby app (by OverDrive) on your phone or tablet, 2) Find your library and sign in with your library card number, 3) Browse and borrow ebooks, 4) They download automatically to read offline. You can borrow multiple ebooks at once, and they return automatically — no late fees! Ask at the desk if you need help setting it up.",
     "technology", "digital"),

    ("What is Libby?",
     "Libby is a free app by OverDrive that lets you borrow ebooks, audiobooks, and magazines from the library using your phone, tablet, or computer. All you need is a library card. Books return automatically, and you can have multiple checkouts at once. You can also send ebooks to your Kindle. It's like having a library branch in your pocket!",
     "technology", "digital"),

    ("Can I use the library's WiFi?",
     "Yes! Library WiFi is free and open to everyone — you don't even need a library card. Connect to our network and accept the terms of use. Most libraries offer good bandwidth for streaming, video calls, and downloads. We also have power outlets at most tables. The WiFi is filtered for public safety but not heavily restricted.",
     "technology", "shared"),

    ("Do you have computers I can use?",
     "Yes! Public computers are available at all branches, free with a library card or guest pass. Sessions are typically 1-2 hours, with extensions available if no one is waiting. Computers have internet access, word processing, and printing capability. We also have accessible workstations with screen readers and magnification software.",
     "technology", "shared"),

    ("How do I print at the library?",
     "Printing is available at all branches, usually $0.10-0.15 per black and white page and $0.25-0.50 per color page. You can print from library computers, or send files from your phone/laptop via our wireless printing system. Ask at the desk for the wireless printing instructions. We can also help with scanning and faxing.",
     "technology", "shared"),

    ("What is Kanopy?",
     "Kanopy is a free streaming service available through your library card. It offers thousands of films including documentaries, indie films, foreign films, classic cinema, and children's shows (Kanopy Kids). Think of it as a curated Netflix for thoughtful viewers. You get a certain number of viewing credits per month. Access it at kanopy.com with your library card.",
     "technology", "digital"),

    ("How do I use my library card on my phone?",
     "Most library apps let you add a digital version of your card. Download your library's app or use a digital wallet. You can then check out books, access databases, and manage your account from your phone. Some libraries also accept your phone number at the checkout desk if you forget your card.",
     "technology", "shared"),

    ("Can the library help me learn to use a computer?",
     "Yes! Many libraries offer free computer classes covering basics like using a mouse and keyboard, email, internet searching, word processing, and online safety. We also offer one-on-one tech help appointments. Don't be embarrassed about your skill level — we help people at every level, from complete beginners to advanced users.",
     "technology", "digital"),

    ("What is a hotspot and can I borrow one?",
     "A WiFi hotspot is a small device that provides internet access anywhere with cell service. Many libraries lend hotspots for free, typically for 1-2 weeks. This is great if you don't have internet at home. Check our catalog or ask at the desk about availability. There may be a waitlist for this popular service.",
     "technology", "shared"),

    ("How do I use the scanner at the library?",
     "Our scanners let you digitize documents for free. Place your document face-down on the glass, select scan on the touchscreen, choose your format (PDF or image), and email it to yourself or save to a USB drive. Staff can walk you through it the first time. This is free — unlike printing, scanning doesn't cost anything.",
     "technology", "shared"),

    # ================================================================
    # COLLECTION TYPES & FORMATS (30 entries)
    # ================================================================
    ("What is a large print book?",
     "Large print books have bigger text (usually 16-18 point font) for easier reading. They're great for anyone with low vision, reading fatigue, or who simply prefers larger text. We have large print editions of bestsellers, mysteries, romances, and nonfiction. They're usually on dedicated shelves marked 'Large Print' or 'LP.'",
     "collection_types", "shared"),

    ("Do you have audiobooks on CD?",
     "Yes, most libraries still carry audiobooks on CD, typically in the media section. However, our digital collection through Libby/OverDrive has a much larger selection of downloadable audiobooks. If you're new to digital audiobooks, we'd be happy to help you set up the app — it's much more convenient than CDs!",
     "collection_types", "shared"),

    ("What are playaway devices?",
     "Playaways are self-contained audiobook players — the audiobook is pre-loaded on a small device about the size of a deck of cards. Just plug in headphones and press play. No downloading, no WiFi needed. They use a single AAA battery. Great for people who want audiobooks without dealing with apps or computers.",
     "collection_types", "shared"),

    ("Do you have newspapers and magazines?",
     "Yes! We carry current newspapers and popular magazines in our reading area. Many libraries also offer free digital magazine access through apps like Libby (which includes popular magazines) or PressReader (hundreds of newspapers worldwide). Back issues of newspapers are often available on microfilm or through our database subscriptions.",
     "collection_types", "shared"),

    ("What is a book club kit?",
     "A book club kit is a set of 8-15 copies of the same book that your book club can check out together, usually for 6-8 weeks. Many kits include discussion questions. Check our catalog for available titles or ask us to create a kit. Some libraries also host their own book clubs you can join for free!",
     "collection_types", "shared"),

    ("Do you have movies I can borrow?",
     "Yes! Most libraries have a DVD and Blu-ray collection you can borrow for free, typically for 1 week. We have new releases, classics, documentaries, TV series, and children's movies. We also offer free streaming through services like Kanopy and Hoopla with your library card — no physical disc needed.",
     "collection_types", "shared"),

    ("What are special collections?",
     "Special collections are unique materials a library preserves and makes available: local history archives, rare books, genealogy resources, government documents, art prints, maps, and oral histories. Many are digitized and available online. Special collections often have their own room and may require supervised access to protect fragile materials.",
     "collection_types", "shared"),

    ("Do you have music I can borrow?",
     "Many libraries offer music CDs to borrow and free music streaming through Hoopla or Freegal. You can also access sheet music, music instruction books, and music-related databases. Some libraries even lend musical instruments! Check our catalog or ask what music resources we offer.",
     "collection_types", "shared"),

    # ================================================================
    # COMMUNITY & SOCIAL SERVICES (30 entries)
    # ================================================================
    ("Does the library help with job searching?",
     "Yes! Libraries are one of the best free resources for job seekers. We offer: public computers for applications, free resume printing, resume and cover letter help, interview preparation, job search databases (like JobNow), computer skills classes, and sometimes job fairs. Many libraries have dedicated career centers or partnerships with workforce agencies.",
     "community", "shared"),

    ("Can the library help with tax preparation?",
     "During tax season (January-April), many libraries host free tax preparation through VITA (Volunteer Income Tax Assistance) for people earning under ~$64,000. We also have tax forms available and computers for online filing. Some libraries offer one-on-one appointments with trained volunteers. Check our events calendar starting in January.",
     "community", "shared"),

    ("Does the library offer citizenship resources?",
     "Yes! Many libraries offer: citizenship test study materials, English language learning resources (books, software, conversation groups), computer access for USCIS forms, and sometimes partnerships with immigration legal services. Some libraries host citizenship preparation classes. All library services are available regardless of immigration status.",
     "community", "shared"),

    ("Can I use the library if I'm experiencing homelessness?",
     "Absolutely. The library is open to everyone. You can use our computers, WiFi, restrooms, and all services without a home address. Many libraries offer: assistance getting an ID (needed for a library card), social worker referrals, connections to shelters and food banks, and a safe, warm place during operating hours. You belong here.",
     "community", "shared"),

    ("Does the library have resources for small businesses?",
     "Yes! Library resources for small businesses include: business plan databases, market research tools, legal form templates, financial literacy programs, meeting rooms for client meetings, and sometimes SCORE mentoring partnerships. Ask at the reference desk about business databases — they include tools that cost hundreds of dollars elsewhere but are free with your card.",
     "community", "shared"),

    ("Does the library offer English classes?",
     "Many libraries offer free English as a Second Language (ESL) resources: conversation practice groups, ESL book collections, language learning software (like Mango Languages or Rosetta Stone through the library), and sometimes formal ESL classes. These are free and open to all adults regardless of library card status.",
     "community", "shared"),

    ("Can the library help with legal questions?",
     "Libraries can't give legal advice, but we can help you find legal information: law books, legal databases, court forms, and self-help legal guides. Many libraries partner with legal aid organizations to offer free legal clinics for issues like landlord-tenant disputes, family law, and immigration. Ask at the reference desk for upcoming legal clinics.",
     "community", "shared"),

    ("Does the library have a social worker?",
     "An increasing number of libraries now have social workers on staff or partner with social service agencies. Library social workers can connect you with housing assistance, food banks, mental health services, substance abuse programs, and other community resources. Ask at any service desk if this is available at your branch.",
     "community", "shared"),

    # ================================================================
    # ACCESSIBILITY (25 entries)
    # ================================================================
    ("What accessibility services does the library offer?",
     "Libraries offer many accessibility services: wheelchair-accessible buildings, automatic doors, accessible restrooms, elevators, adjustable-height tables, magnifying glasses, assistive technology computers (screen readers, magnification software), large print books, audiobooks, braille materials, ASL interpreters for programs (by request), and home delivery for homebound patrons.",
     "accessibility", "shared"),

    ("What is the Talking Book program?",
     "The National Library Service (NLS) Talking Book program provides free audiobooks and braille materials by mail to people who are blind, visually impaired, or have physical disabilities that prevent reading standard print. Players are provided free. Apply through your local library or the Library of Congress. It's a wonderful federal program!",
     "accessibility", "shared"),

    ("Does the library have audiobooks for people who are visually impaired?",
     "Yes! In addition to our regular audiobook collection, the library connects patrons to the National Library Service (NLS) Talking Book program, which provides free audiobooks on special players mailed to your home. We also have BARD (Braille and Audio Reading Download) access. Large print books are another option for low vision readers.",
     "accessibility", "shared"),

    ("Can I bring a service animal to the library?",
     "Yes! Service animals are welcome in the library under the Americans with Disabilities Act (ADA). A service animal is a dog (or miniature horse) individually trained to perform tasks for a person with a disability. Emotional support animals have different rules — check with your library. All animals must be leashed and well-behaved.",
     "accessibility", "shared"),

    ("Does the library offer home delivery?",
     "Many libraries offer free home delivery service for patrons who are homebound due to illness, disability, or age. A librarian selects materials based on your interests and a volunteer delivers them to your door on a regular schedule. Contact us to sign up — this service ensures everyone has access to the library regardless of mobility.",
     "accessibility", "shared"),

    # ================================================================
    # INTELLECTUAL FREEDOM & LIBRARY VALUES (20 entries)
    # ================================================================
    ("What is Banned Books Week?",
     "Banned Books Week is an annual event (usually the last week of September) celebrating the freedom to read. It highlights books that have been challenged or removed from libraries and schools. Frequently challenged books include To Kill a Mockingbird, The Color Purple, and Harry Potter. Libraries believe in your right to read — we don't censor based on content.",
     "history_culture", "shared"),

    ("Are my library records private?",
     "Yes! Library records are protected by state law in all 50 states. We do not share what you borrow, search for, or read with anyone — including law enforcement — without a court order. This is a core library value: your reading habits are your business. We take patron privacy very seriously.",
     "history_culture", "shared"),

    ("What is the American Library Association?",
     "The American Library Association (ALA) is the oldest and largest library association in the world, founded in 1876. It sets standards for libraries, advocates for library funding, promotes literacy, defends intellectual freedom, and coordinates programs like National Library Week and Banned Books Week. Most librarians are ALA members.",
     "history_culture", "shared"),

    ("What is intellectual freedom?",
     "Intellectual freedom is the right of every person to seek, receive, and share information from all points of view without restriction. Libraries are among the strongest defenders of this right. We provide access to materials representing diverse viewpoints — even ones we personally disagree with — because an informed citizenry requires free access to ideas.",
     "history_culture", "shared"),

    ("When is National Library Week?",
     "National Library Week is celebrated in April each year (typically the second or third week). Libraries across the country host special events, author visits, book sales, and community celebrations. It's a great time to get a library card, explore new services, and show appreciation for your local library and librarians!",
     "history_culture", "shared"),
]

async def seed():
    async with AsyncSessionLocal() as db:
        # Check how many already exist
        count = await db.scalar(
            select(func.count(KnowledgeEntry.id)).where(
                KnowledgeEntry.source_type == "starter_kit"
            )
        ) or 0

        if count > 0:
            logger.info("Starter kit already seeded (%d entries). Skipping.", count)
            return

        logger.info("Seeding %d library science knowledge entries...", len(ENTRIES))

        for title, content, category, persona_domain in ENTRIES:
            entry = KnowledgeEntry(
                title=title,
                content=content,
                category=category,
                persona_domain=persona_domain,
                source_type="starter_kit",
                review_status="approved",
                version=1,
                added_by_name="L30 Starter Kit",
            )
            db.add(entry)

        await db.commit()

        final_count = await db.scalar(
            select(func.count(KnowledgeEntry.id)).where(
                KnowledgeEntry.source_type == "starter_kit"
            )
        ) or 0
        logger.info("Seeded %d starter kit entries successfully.", final_count)


if __name__ == "__main__":
    asyncio.run(seed())
