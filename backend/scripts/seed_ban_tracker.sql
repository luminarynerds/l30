-- SPDX-FileCopyrightText: 2026 Luminary Nerds
-- SPDX-License-Identifier: AGPL-3.0-or-later
-- ============================================================================
-- BAN TRACKER SEED: Real-world banned book data for demo
-- Based on ALA and PEN America most-challenged lists 2023-2025
-- ============================================================================

BEGIN;

-- ============================================================================
-- BAN REPORTS: National book bans from across the country
-- ============================================================================

INSERT INTO ban_reports (title, author, isbn, state, county, district, institution, ban_type, reason, reason_category, source, source_url, date_reported, date_enacted, catalog_match_id, matched_at, notes) VALUES

-- Gender Queer — #1 most banned book multiple years running (MATCHES CATALOG id=12)
('Gender Queer: A Memoir', 'Maia Kobabe', '9781549303005', 'TX', 'Keller', 'Keller ISD', 'Keller ISD Libraries', 'BANNED', 'Removed from all school libraries after parent complaint about sexual content and LGBTQ+ themes', 'LGBTQ+ Content', 'PEN_AMERICA', 'https://pen.org/report/banned-in-the-usa-state-laws-supercharge-book-suppression-in-schools/', '2023-08-15', '2023-09-01', 12, NOW(), 'One of the most challenged books in American history. Won Alex Award from ALA.'),

('Gender Queer: A Memoir', 'Maia Kobabe', '9781549303005', 'FL', 'Clay County', 'Clay County School District', 'Orange Park High School', 'BANNED', 'Removed under HB 1069 provisions for sexual content in school materials', 'Sexual Content', 'PEN_AMERICA', NULL, '2023-10-01', '2023-10-15', 12, NOW(), NULL),

('Gender Queer: A Memoir', 'Maia Kobabe', '9781549303005', 'VA', 'Fairfax County', 'Fairfax County Public Schools', 'Multiple FCPS Libraries', 'CHALLENGED', 'Challenged by parents group; retained after committee review', 'LGBTQ+ Content', 'ALA', NULL, '2024-01-10', NULL, 12, NOW(), 'Challenge unsuccessful — book retained in all locations'),

('Gender Queer: A Memoir', 'Maia Kobabe', '9781549303005', 'UT', 'Davis County', 'Davis School District', 'Davis School District Libraries', 'RESTRICTED', 'Moved to restricted access requiring parental permission', 'Sexual Content', 'NEWS', 'https://www.sltrib.com/news/education/2023/05/davis-school-district-book-bans/', '2023-05-20', '2023-06-01', 12, NOW(), NULL),

-- The Poet X (MATCHES CATALOG id=18)
('The Poet X', 'Elizabeth Acevedo', '9780062662804', 'TX', 'Granbury', 'Granbury ISD', 'Granbury ISD Libraries', 'BANNED', 'Removed for profanity and sexual references', 'Language', 'PEN_AMERICA', NULL, '2023-01-20', '2023-02-01', 18, NOW(), 'National Book Award winner. Carnegie Medal winner.'),

('The Poet X', 'Elizabeth Acevedo', '9780062662804', 'FL', 'Escambia County', 'Escambia County School District', 'Multiple schools', 'BANNED', 'Removed under state review process for age-inappropriate content', 'Age Inappropriate', 'PEN_AMERICA', NULL, '2023-09-15', '2023-10-01', 18, NOW(), NULL),

-- All Boys Aren't Blue — frequently challenged memoir
('All Boys Aren''t Blue', 'George M. Johnson', '9780593111505', 'SC', 'Beaufort County', 'Beaufort County School District', 'District-wide', 'BANNED', 'Removed from all school libraries for explicit sexual content', 'Sexual Content', 'PEN_AMERICA', NULL, '2023-03-10', '2023-04-01', NULL, NULL, NULL),

('All Boys Aren''t Blue', 'George M. Johnson', '9780593111505', 'MO', 'Wentzville', 'Wentzville School District', 'Wentzville Schools', 'BANNED', 'Board voted to remove; later reinstated after ACLU pressure', 'LGBTQ+ Content', 'ALA', NULL, '2023-06-15', '2023-07-01', NULL, NULL, 'Reinstated 3 months after removal'),

-- Flamer
('Flamer', 'Mike Curato', '9781250756145', 'IA', 'Urbandale', 'Urbandale Community School District', 'Urbandale High School', 'BANNED', 'Removed after parent complaint about LGBTQ+ themes and sexual content in graphic novel', 'LGBTQ+ Content', 'PEN_AMERICA', NULL, '2023-11-01', '2023-11-15', NULL, NULL, NULL),

-- This Book Is Gay
('This Book Is Gay', 'Juno Dawson', '9781492617839', 'TX', 'Granbury', 'Granbury ISD', 'Granbury Middle School', 'BANNED', 'Removed from middle school library for sexual education content', 'Sexual Content', 'PEN_AMERICA', NULL, '2023-01-20', '2023-02-01', NULL, NULL, 'Removed alongside 130+ other titles'),

-- Lawn Boy
('Lawn Boy', 'Jonathan Evison', '9780525534365', 'TX', 'Leander', 'Leander ISD', 'Leander ISD Libraries', 'BANNED', 'Removed for depictions of sexual activity involving minors', 'Sexual Content', 'ALA', NULL, '2022-12-01', '2023-01-15', NULL, NULL, NULL),

('Lawn Boy', 'Jonathan Evison', '9780525534365', 'VA', 'Spotsylvania County', 'Spotsylvania County Schools', 'Spotsylvania County Libraries', 'CHALLENGED', 'Two board members called for book burning; motion failed', 'Sexual Content', 'NEWS', 'https://www.washingtonpost.com/education/2021/11/10/spotsylvania-school-books-burn/', '2021-11-10', NULL, NULL, NULL, 'Board members called for burning books. National news coverage.'),

-- The Bluest Eye
('The Bluest Eye', 'Toni Morrison', '9780307278463', 'FL', 'Brevard County', 'Brevard Public Schools', 'Multiple high schools', 'RESTRICTED', 'Restricted to high school only after challenge for sexual violence depiction', 'Sexual Content', 'ALA', NULL, '2023-04-01', '2023-04-15', NULL, NULL, 'Nobel Prize winning author'),

-- The Hate U Give
('The Hate U Give', 'Angie Thomas', '9780062498533', 'TX', 'Katy', 'Katy ISD', 'Katy ISD Libraries', 'CHALLENGED', 'Challenged for anti-police messaging and language; retained', 'Political Viewpoint', 'ALA', NULL, '2023-02-15', NULL, NULL, NULL, 'Challenge unsuccessful'),

-- Drama (Raina Telgemeier)
('Drama', 'Raina Telgemeier', '9780545326995', 'TX', 'Keller', 'Keller ISD', 'Elementary school libraries', 'BANNED', 'Removed from elementary libraries for LGBTQ+ themes inappropriate for age group', 'LGBTQ+ Content', 'PEN_AMERICA', NULL, '2023-08-15', '2023-09-01', NULL, NULL, NULL),

-- Beyond Magenta
('Beyond Magenta: Transgender Teens Speak Out', 'Susan Kuklin', '9780763673680', 'FL', 'Duval County', 'Duval County Public Schools', 'Multiple schools', 'BANNED', 'Removed under Florida HB 1557 (Don''t Say Gay) provisions', 'LGBTQ+ Content', 'PEN_AMERICA', NULL, '2023-07-01', '2023-07-15', NULL, NULL, NULL),

-- Lucky
('Lucky', 'Alice Sebold', '9781501171581', 'PA', 'Central Bucks', 'Central Bucks School District', 'High school libraries', 'RESTRICTED', 'Restricted after challenge for graphic depiction of sexual assault', 'Sexual Content', 'NEWS', NULL, '2023-03-20', '2023-04-01', NULL, NULL, NULL),

-- Stamped
('Stamped: Racism, Antiracism, and You', 'Jason Reynolds & Ibram X. Kendi', '9780316453691', 'TN', 'Williamson County', 'Williamson County Schools', 'Multiple schools', 'CHALLENGED', 'Challenged for critical race theory content; retained with parental opt-out', 'Political Viewpoint', 'ALA', NULL, '2023-09-01', NULL, NULL, NULL, 'Parents given opt-out option'),

-- Me and Earl and the Dying Girl
('Me and Earl and the Dying Girl', 'Jesse Andrews', '9780142414927', 'UT', 'Alpine', 'Alpine School District', 'Alpine District Libraries', 'RESTRICTED', 'Restricted to high school only for language and sexual references', 'Language', 'STAFF_ENTRY', NULL, '2024-02-10', '2024-02-28', NULL, NULL, NULL),

-- Recent 2024-2025 entries
('Let''s Talk About It', 'Erika Moen & Matthew Nolan', '9781620106440', 'FL', 'Indian River County', 'Indian River County School District', 'Vero Beach High School', 'BANNED', 'Removed for comprehensive sex education content deemed inappropriate', 'Sexual Content', 'PEN_AMERICA', NULL, '2024-03-01', '2024-03-15', NULL, NULL, NULL),

('The Perks of Being a Wallflower', 'Stephen Chbosky', '9781451696196', 'KS', 'Blue Valley', 'Blue Valley USD 229', 'Blue Valley High Schools', 'CHALLENGED', 'Challenged for drug use, sexual content, and LGBTQ+ themes; retained', 'Sexual Content', 'ALA', NULL, '2024-05-01', NULL, NULL, NULL, 'Challenge unsuccessful — retained'),

('Fun Home: A Family Tragicomic', 'Alison Bechdel', '9780618871711', 'SC', 'Horry County', 'Horry County Schools', 'Multiple high schools', 'RESTRICTED', 'Restricted access for graphic sexual content in memoir', 'Sexual Content', 'PEN_AMERICA', NULL, '2024-06-15', '2024-07-01', NULL, NULL, 'MacArthur Fellowship recipient'),

('And Tango Makes Three', 'Peter Parnell & Justin Richardson', '9781416968948', 'FL', 'Lake County', 'Lake County Schools', 'Elementary libraries', 'BANNED', 'Removed from elementary libraries for depicting same-sex penguin parents', 'LGBTQ+ Content', 'PEN_AMERICA', NULL, '2024-09-01', '2024-09-15', NULL, NULL, 'Based on true story of Central Park Zoo penguins'),

('Tricks', 'Ellen Hopkins', '9781416950073', 'GA', 'Forsyth County', 'Forsyth County Schools', 'Middle and high schools', 'BANNED', 'Removed for sexual content, drug use, and prostitution themes', 'Sexual Content', 'STAFF_ENTRY', NULL, '2024-11-01', '2024-11-15', NULL, NULL, NULL),

('The Absolutely True Diary of a Part-Time Indian', 'Sherman Alexie', '9780316013680', 'ID', 'Meridian', 'West Ada School District', 'Elementary/middle schools', 'RESTRICTED', 'Restricted to high school only after parent group challenge', 'Language', 'ALA', NULL, '2025-01-10', '2025-01-25', NULL, NULL, 'National Book Award winner');

-- ============================================================================
-- ADVOCACY LETTER TEMPLATES
-- ============================================================================

INSERT INTO advocacy_letter_templates (title, subject_line, body_template, target_level, is_active) VALUES

('Support Intellectual Freedom in Schools',
 'Protecting Students'' Right to Read',
 'Dear [Representative Name],

I am writing as a constituent and library professional to express my concern about the increasing number of book bans and challenges in our schools and public libraries.

In 2023 alone, the American Library Association documented 4,240 unique book titles targeted for censorship — the highest number ever recorded. Many of these books represent the voices and experiences of marginalized communities, including LGBTQ+ youth, people of color, and individuals with disabilities.

As a library director, I see firsthand how access to diverse books helps young people develop empathy, critical thinking skills, and a sense of belonging. When books are removed, we send a message to the students who see themselves in those stories that their experiences don''t matter.

I urge you to:
• Oppose legislation that restricts access to books in schools and libraries
• Support funding for school and public library programs
• Trust trained librarians and educators to make collection decisions

Libraries are cornerstones of democracy. Please stand with us in protecting every citizen''s right to read.

Sincerely,
[Your Name]
[Your Title]
[Library Name]',
 'state',
 true),

('Oppose Book Ban Legislation',
 'Please Vote No on [Bill Number] — Protect Library Collections',
 'Dear [Representative Name],

I am writing to urge you to vote NO on [Bill Number], which would [restrict/remove/ban] books from [school/public] libraries based on [content challenges/parental complaints/political pressure].

As the director of [Library Name], I want to share what this means for our community:

**Impact on Students:** Our library serves [X] students annually. Restricting access to books means restricting access to knowledge, diverse perspectives, and stories that help young people understand the world.

**Professional Standards Already Exist:** Librarians follow established professional standards (ALA''s Library Bill of Rights, Collection Development Policies) to select age-appropriate, educational materials. Additional legislative restrictions undermine professional expertise.

**Chilling Effect:** Even the threat of book bans causes self-censorship. Librarians across the state report avoiding purchases of award-winning literature to avoid potential complaints.

**First Amendment Concerns:** The Supreme Court ruled in Board of Education v. Pico (1982) that school officials cannot remove books from libraries simply because they disagree with the ideas in them.

I respectfully request a meeting to discuss how this legislation would affect libraries in our district.

Sincerely,
[Your Name]',
 'state',
 true),

('Thank Representative for Supporting Libraries',
 'Thank You for Supporting Intellectual Freedom',
 'Dear [Representative Name],

Thank you for your recent [vote/statement/action] in support of intellectual freedom and library funding.

Your leadership matters. In a time when book bans are at historic highs, having elected officials who understand the vital role libraries play in our democracy is more important than ever.

At [Library Name], your support translates directly into:
• Access to [X] books, databases, and digital resources for our community
• [X] programs serving children, teens, and adults annually
• A safe space where every community member can explore ideas freely

We are grateful for your continued support and would welcome the opportunity to host you at our library.

With appreciation,
[Your Name]
[Your Title]
[Library Name]',
 'any',
 true),

('Community Letter: Why We Don''t Ban Books',
 'Our Library''s Commitment to Intellectual Freedom',
 'Dear Community Members,

You may have seen recent news about book challenges and bans at libraries across the country. We want to share our library''s approach and commitment to serving all members of our community.

**Our Policy:** We follow the American Library Association''s Library Bill of Rights, which states that materials should not be excluded because of the origin, background, or views of those contributing to their creation.

**Our Process:** When a community member has concerns about a library item, we have a formal reconsideration process. A committee of librarians, educators, and community members reviews the item in its entirety — not just isolated passages — and makes a recommendation.

**Our Results:** Over the past [X] years, we have received [X] formal challenges. After thorough review, [X]% of challenged items were retained in our collection because they met our selection criteria and served our community''s diverse needs.

**Your Role:** We encourage you to:
• Explore our collection and talk to your librarian about reading recommendations
• Use our online reconsideration form if you have concerns about specific materials
• Attend our next board meeting to learn more about our policies

Every reader deserves to find themselves in a book. Every community deserves a library that serves everyone.

Sincerely,
[Library Director Name]
[Library Name]',
 'local',
 true);

COMMIT;
