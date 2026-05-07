-- SPDX-FileCopyrightText: 2026 Luminary Nerds
-- SPDX-License-Identifier: AGPL-3.0-or-later
-- Phase 19: Genealogy research projects, persons, relationships, documents, timeline events, notes, inquiries
-- Demo data for a small Ohio public library's local history & genealogy collection

BEGIN;

-- Reset sequences
ALTER SEQUENCE genealogy_research_projects_id_seq RESTART WITH 1;
ALTER SEQUENCE genealogy_persons_id_seq RESTART WITH 1;
ALTER SEQUENCE genealogy_family_relationships_id_seq RESTART WITH 1;
ALTER SEQUENCE genealogy_documents_id_seq RESTART WITH 1;
ALTER SEQUENCE genealogy_person_document_links_id_seq RESTART WITH 1;
ALTER SEQUENCE genealogy_timeline_events_id_seq RESTART WITH 1;
ALTER SEQUENCE genealogy_research_notes_id_seq RESTART WITH 1;
ALTER SEQUENCE genealogy_inquiries_id_seq RESTART WITH 1;

-- Clean existing data (reverse dependency order)
DELETE FROM genealogy_person_document_links;
DELETE FROM genealogy_timeline_events;
DELETE FROM genealogy_research_notes;
DELETE FROM genealogy_inquiries;
DELETE FROM genealogy_family_relationships;
DELETE FROM genealogy_documents;
DELETE FROM genealogy_persons;
DELETE FROM genealogy_research_projects;

-- ============================================================
-- RESEARCH PROJECTS (3 rows)
-- ============================================================
-- patron 16 = Margaret Hoffman, patron 19 = James Kowalski, patron 24 = Dorothy Baker

INSERT INTO genealogy_research_projects (id, name, description, owner_id, is_public, allow_join_requests, default_license, person_count, document_count, generation_count) VALUES
(1, 'Hoffman Family History',
 'Tracing the Hoffman family from their arrival in Ohio in the 1860s through present day. Focus on the branch that settled in Schitt Creek township.',
 16, true, true, 'CC-BY-4.0', 8, 3, 5),
(2, 'Little Schitt Creek Founders',
 'Collaborative research into the founding families of Little Schitt Creek, Ohio. Covers the period 1850-1920 including original land grants, township formation, and early civic records.',
 24, true, true, 'CC-BY-SA-4.0', 5, 2, 3),
(3, 'Kowalski Immigration Records',
 'Documenting the Kowalski family immigration from Galicia (modern-day Poland) through Ellis Island to the coal towns of eastern Ohio, 1890-1910.',
 19, false, false, NULL, 5, 3, 3);

-- ============================================================
-- PERSONS (18 rows)
-- ============================================================

INSERT INTO genealogy_persons (id, project_id, created_by, given_names, surname, maiden_name, suffix, prefix, nickname, birth_date, birth_date_normalized, birth_place, death_date, death_date_normalized, death_place, gender, is_living, occupation, religion, nationality, biography, confidence_level, is_verified, notes) VALUES

-- === Project 1: Hoffman Family (8 persons, 5 generations) ===
(1, 1, 16, 'Friedrich', 'Hoffman', NULL, NULL, NULL, 'Fritz',
 'abt 1832', '1832-06-15', 'Wurttemberg, Germany',
 '12 Mar 1899', '1899-03-12', 'Schitt Creek, Ohio',
 'male'::persongender, false, 'Farmer', 'Lutheran', 'German',
 'Emigrated from Wurttemberg around 1862. Purchased 80 acres in Schitt Creek township. Active in the German Lutheran congregation.',
 4, true, 'Immigration date uncertain -- no passenger list found yet.'),

(2, 1, 16, 'Anna Maria', 'Hoffman', 'Brandt', NULL, NULL, NULL,
 '1836', '1836-01-01', 'Wurttemberg, Germany',
 '1905', '1905-01-01', 'Schitt Creek, Ohio',
 'female'::persongender, false, 'Homemaker', 'Lutheran', 'German',
 'Born Anna Maria Brandt. Married Friedrich Hoffman before emigration.',
 3, false, 'Birth and death years approximate. No stone found in cemetery survey.'),

(3, 1, 16, 'Heinrich', 'Hoffman', NULL, NULL, NULL, 'Henry',
 '15 Aug 1860', '1860-08-15', 'Wurttemberg, Germany',
 '22 Nov 1934', '1934-11-22', 'Schitt Creek, Ohio',
 'male'::persongender, false, 'Farmer / Township Trustee', 'Lutheran', 'American',
 'Eldest son of Friedrich and Anna Maria. Born in Germany, arrived in Ohio as a toddler. Served as township trustee 1902-1910.',
 5, true, 'Well-documented in township records and local newspaper.'),

(4, 1, 16, 'Elsa', 'Hoffman', 'Schneider', NULL, NULL, NULL,
 '1865', '1865-01-01', 'Schitt Creek, Ohio',
 '3 Feb 1942', '1942-02-03', 'Schitt Creek, Ohio',
 'female'::persongender, false, 'Homemaker / Midwife', 'Lutheran', 'American',
 'Born Elsa Schneider. Married Heinrich Hoffman in 1885. Known locally as a midwife.',
 4, true, NULL),

(5, 1, 16, 'Walter', 'Hoffman', NULL, NULL, NULL, NULL,
 '11 Jun 1888', '1888-06-11', 'Schitt Creek, Ohio',
 '1918', '1918-11-01', 'Meuse-Argonne, France',
 'male'::persongender, false, 'Farmer', 'Lutheran', 'American',
 'Son of Heinrich and Elsa. Killed in action during the Meuse-Argonne Offensive, WWI.',
 5, true, 'Grave marker at Meuse-Argonne American Cemetery. Memorial plaque in LSC town hall.'),

(6, 1, 16, 'Ruth', 'Hoffman', 'Hoffman', NULL, NULL, NULL,
 '22 Apr 1892', '1892-04-22', 'Schitt Creek, Ohio',
 '17 Sep 1971', '1971-09-17', 'Schitt Creek, Ohio',
 'female'::persongender, false, 'Teacher', 'Lutheran', 'American',
 'Daughter of Heinrich and Elsa. Taught at the one-room schoolhouse on County Road 12 for 35 years.',
 4, true, NULL),

(7, 1, 16, 'Robert', 'Hoffman', NULL, NULL, NULL, 'Bob',
 '3 Mar 1920', '1920-03-03', 'Schitt Creek, Ohio',
 '14 Aug 1998', '1998-08-14', 'Schitt Creek, Ohio',
 'male'::persongender, false, 'Hardware Store Owner', 'Lutheran', 'American',
 'Son of a cousin branch. Owned Hoffman Hardware on Main Street from 1952-1988.',
 4, true, 'Need to clarify exact parentage -- possibly son of Heinrich''s brother Karl.'),

(8, 1, 16, 'Margaret', 'Hoffman', NULL, NULL, NULL, 'Peggy',
 '1958', '1958-01-01', 'Schitt Creek, Ohio',
 NULL, NULL, NULL,
 'female'::persongender, true, 'Retired Teacher', 'Lutheran', 'American',
 'Granddaughter of Robert Hoffman. Current family historian and library patron.',
 5, true, 'This is the project owner -- patron #16.'),

-- === Project 2: Little Schitt Creek Founders (5 persons) ===
(9, 2, 24, 'Josiah', 'Creek', NULL, NULL, NULL, NULL,
 'abt 1815', '1815-01-01', 'Virginia',
 '1878', '1878-01-01', 'Little Schitt Creek, Ohio',
 'male'::persongender, false, 'Surveyor / Farmer', NULL, 'American',
 'One of the earliest settlers. Surveyed and platted the original township in 1852.',
 3, false, 'Name appears on 1852 plat map in county archives.'),

(10, 2, 24, 'Abigail', 'Creek', 'Parsons', NULL, NULL, NULL,
 'abt 1820', '1820-01-01', 'Virginia',
 '1891', '1891-01-01', 'Little Schitt Creek, Ohio',
 'female'::persongender, false, 'Homemaker', NULL, 'American',
 'Wife of Josiah Creek. Her diary (1855-1870) is held in the library special collections.',
 3, false, 'Diary transcription in progress.'),

(11, 2, 24, 'Ezekiel', 'Baker', NULL, NULL, 'Rev.', 'Zeke',
 '1822', '1822-01-01', 'Pennsylvania',
 '1889', '1889-01-01', 'Little Schitt Creek, Ohio',
 'male'::persongender, false, 'Minister / Farmer', 'Methodist', 'American',
 'Founded the First Methodist Church of Little Schitt Creek in 1858. Dorothy Baker (patron #24) is a descendant.',
 4, true, NULL),

(12, 2, 24, 'Thomas', 'Whitfield', NULL, NULL, NULL, NULL,
 '1828', '1828-01-01', 'Connecticut',
 '1903', '1903-01-01', 'Little Schitt Creek, Ohio',
 'male'::persongender, false, 'Mill Owner', NULL, 'American',
 'Built the first grist mill on Schitt Creek in 1856. The mill foundation stones are still visible at Creekside Park.',
 3, false, 'Mill referenced in 1870 county business directory.'),

(13, 2, 24, 'Mary Jane', 'Whitfield', 'Creek', NULL, NULL, NULL,
 '1845', '1845-01-01', 'Little Schitt Creek, Ohio',
 '1920', '1920-01-01', 'Little Schitt Creek, Ohio',
 'female'::persongender, false, 'Homemaker / Postmistress', NULL, 'American',
 'Daughter of Josiah Creek. Married Thomas Whitfield. Served as postmistress 1885-1900.',
 4, true, 'Postmaster appointment records confirmed via NARA.'),

-- === Project 3: Kowalski Immigration (5 persons) ===
(14, 3, 19, 'Stanislaw', 'Kowalski', NULL, NULL, NULL, NULL,
 '1868', '1868-01-01', 'Nowy Sacz, Galicia, Austria-Hungary',
 '1932', '1932-01-01', 'Bellaire, Ohio',
 'male'::persongender, false, 'Coal Miner', 'Roman Catholic', 'Polish',
 'Emigrated from Galicia in 1895. Worked in the coal mines near Bellaire, Belmont County.',
 4, true, NULL),

(15, 3, 19, 'Katarzyna', 'Kowalski', 'Nowak', NULL, NULL, 'Katie',
 '1872', '1872-01-01', 'Nowy Sacz, Galicia, Austria-Hungary',
 '1948', '1948-01-01', 'Bellaire, Ohio',
 'female'::persongender, false, 'Homemaker', 'Roman Catholic', 'Polish',
 'Born Katarzyna Nowak. Joined husband in Ohio in 1897 with two children.',
 4, true, 'Passenger list found -- SS Noordland, arrived Philadelphia 1897.'),

(16, 3, 19, 'Jan', 'Kowalski', NULL, NULL, NULL, 'John',
 '1893', '1893-01-01', 'Nowy Sacz, Galicia, Austria-Hungary',
 '1965', '1965-01-01', 'Bellaire, Ohio',
 'male'::persongender, false, 'Coal Miner / Steelworker', 'Roman Catholic', 'American',
 'Eldest son. Came to US as a small child. Later worked at Wheeling Steel.',
 4, true, NULL),

(17, 3, 19, 'Anna', 'Kowalski', NULL, NULL, NULL, NULL,
 '1895', '1895-01-01', 'Nowy Sacz, Galicia, Austria-Hungary',
 '1978', '1978-01-01', 'Columbus, Ohio',
 'female'::persongender, false, 'Seamstress', 'Roman Catholic', 'American',
 'Youngest daughter. Moved to Columbus after marriage.',
 3, false, 'Need to find marriage record.'),

(18, 3, 19, 'Tadeusz', 'Kowalski', NULL, NULL, NULL, 'Ted',
 '1900', '1900-01-01', 'Bellaire, Ohio',
 '1944', '1944-06-06', 'Normandy, France',
 'male'::persongender, false, 'Steelworker', 'Roman Catholic', 'American',
 'First American-born Kowalski. Killed on D-Day, June 6, 1944.',
 5, true, 'Military records confirmed via NARA. Buried at Normandy American Cemetery.');

-- ============================================================
-- FAMILY RELATIONSHIPS (12 rows)
-- ============================================================

INSERT INTO genealogy_family_relationships (id, project_id, person1_id, person2_id, relationship_type, marriage_date, marriage_place, is_current, source_citation, confidence_level, created_by) VALUES
-- Hoffman family
(1,  1, 1, 2, 'spouse'::relationshiptype,       'abt 1858', 'Wurttemberg, Germany', false, 'Family bible record', 3, 16),
(2,  1, 1, 3, 'parent_child'::relationshiptype,  NULL, NULL, false, 'Birth record, Schitt Creek township', 5, 16),
(3,  1, 3, 4, 'spouse'::relationshiptype,        '1885', 'Schitt Creek, Ohio', false, 'Marriage record, county courthouse', 5, 16),
(4,  1, 3, 5, 'parent_child'::relationshiptype,  NULL, NULL, false, 'Birth record', 5, 16),
(5,  1, 3, 6, 'parent_child'::relationshiptype,  NULL, NULL, false, 'Birth record', 5, 16),
(6,  1, 2, 3, 'parent_child'::relationshiptype,  NULL, NULL, false, 'Family bible record', 3, 16),

-- Founders
(7,  2, 9,  10, 'spouse'::relationshiptype,      'abt 1842', 'Virginia', false, 'Family tradition', 2, 24),
(8,  2, 9,  13, 'parent_child'::relationshiptype, NULL, NULL, false, '1860 Census, Schitt Creek Twp', 4, 24),
(9,  2, 12, 13, 'spouse'::relationshiptype,       '1863', 'Little Schitt Creek, Ohio', false, 'Church marriage register', 4, 24),

-- Kowalski family
(10, 3, 14, 15, 'spouse'::relationshiptype,       'abt 1892', 'Nowy Sacz, Galicia', false, 'Church record (unverified)', 3, 19),
(11, 3, 14, 16, 'parent_child'::relationshiptype, NULL, NULL, false, 'Passenger manifest, 1897', 4, 19),
(12, 3, 14, 18, 'parent_child'::relationshiptype, NULL, NULL, false, 'Birth certificate, Belmont County', 5, 19);

-- ============================================================
-- DOCUMENTS (8 rows)
-- ============================================================

INSERT INTO genealogy_documents (id, project_id, uploaded_by, title, description, document_type, source_repository, source_citation, file_url, file_type, document_date, document_date_normalized, document_location, status, tags) VALUES
-- Hoffman
(1, 1, 16, '1870 Federal Census - Schitt Creek Township',
 'Page listing Friedrich Hoffman household. Shows Friedrich (38), Anna M. (34), Henry (10), and two younger children.',
 'census_record'::documenttype, 'National Archives via Ancestry.com',
 '1870 U.S. Federal Census, Schitt Creek Twp, Ohio, p. 12, dwelling 87, family 91.',
 NULL, 'image/jpeg', '1870', '1870-06-01', 'Schitt Creek Township, Ohio',
 'verified'::documentstatus, 'census,1870,hoffman,schitt creek'),

(2, 1, 16, 'Heinrich Hoffman Death Certificate',
 'State of Ohio death certificate for Heinrich "Henry" Hoffman, died November 22, 1934.',
 'death_certificate'::documenttype, 'Ohio Department of Health',
 'Ohio Death Certificate No. 72341, 1934.',
 NULL, 'application/pdf', '22 Nov 1934', '1934-11-22', 'Schitt Creek, Ohio',
 'verified'::documentstatus, 'death,hoffman,1934'),

(3, 1, 16, 'Walter Hoffman Military Service Record',
 'WWI service record for Pvt. Walter Hoffman, 166th Infantry Regiment, 42nd "Rainbow" Division.',
 'military_record'::documenttype, 'National Archives (NARA)',
 'NARA, RG 92, Office of the Quartermaster General.',
 NULL, 'application/pdf', '1917-1918', '1917-06-01', NULL,
 'reviewed'::documentstatus, 'military,wwi,hoffman,rainbow division'),

-- Founders
(4, 2, 24, '1852 Township Plat Map',
 'Original survey and plat of Little Schitt Creek Township showing land grants to founding families.',
 'land_record'::documenttype, 'County Recorder Office',
 'Schitt Creek County Recorder, Plat Book A, p. 3.',
 NULL, 'image/tiff', '1852', '1852-01-01', 'Little Schitt Creek, Ohio',
 'verified'::documentstatus, 'plat,map,founders,1852'),

(5, 2, 24, 'Abigail Creek Diary (1855-1870)',
 'Handwritten diary of Abigail Creek describing daily life, weather, and community events in the early settlement period.',
 'diary'::documenttype, 'Little Schitt Creek Public Library, Special Collections',
 'LSCPL Special Collections, MS-003.',
 NULL, 'image/jpeg', '1855-1870', '1855-01-01', 'Little Schitt Creek, Ohio',
 'ocr_complete'::documentstatus, 'diary,creek,pioneer,special collections'),

-- Kowalski
(6, 3, 19, 'SS Noordland Passenger Manifest - 1897',
 'Passenger list showing Katarzyna Kowalski (age 25) with children Jan (4) and Anna (2), departed Antwerp, arrived Philadelphia.',
 'passenger_list'::documenttype, 'National Archives via FamilySearch',
 'Philadelphia Passenger Lists, 1897, SS Noordland, Line 14.',
 NULL, 'image/jpeg', '15 Oct 1897', '1897-10-15', 'Philadelphia, Pennsylvania',
 'verified'::documentstatus, 'immigration,passenger list,kowalski,1897,philadelphia'),

(7, 3, 19, 'Tadeusz Kowalski WWII Casualty Record',
 'War Department casualty notification and service summary for Pfc. Tadeusz "Ted" Kowalski, KIA June 6, 1944.',
 'military_record'::documenttype, 'National Archives (NARA)',
 'NARA, RG 92, WWII Casualty File.',
 NULL, 'application/pdf', '1944', '1944-06-06', NULL,
 'verified'::documentstatus, 'military,wwii,kowalski,d-day,casualty'),

(8, 3, 19, 'St. Stanislaus Church Baptismal Register Extract',
 'Baptismal record for Tadeusz Kowalski, born 1900, baptized at St. Stanislaus Roman Catholic Church, Bellaire, Ohio.',
 'church_record'::documenttype, 'St. Stanislaus Parish Archives',
 'St. Stanislaus RC Church, Bellaire, OH, Baptismal Register, Vol. 2, p. 44.',
 NULL, 'application/pdf', '1900', '1900-03-15', 'Bellaire, Ohio',
 'reviewed'::documentstatus, 'baptism,church,kowalski,bellaire');

-- ============================================================
-- PERSON-DOCUMENT LINKS (14 rows)
-- ============================================================

INSERT INTO genealogy_person_document_links (id, person_id, document_id, role_in_document, page_number, excerpt, notes, created_by) VALUES
-- 1870 Census (doc 1) -> Friedrich, Anna Maria, Heinrich
(1,  1, 1, 'head of household', 12, 'Hoffman, Frederick, 38, M, Farmer, Wurttemberg', NULL, 16),
(2,  2, 1, 'wife', 12, 'Hoffman, Anna M., 34, F, Keeping House, Wurttemberg', NULL, 16),
(3,  3, 1, 'son', 12, 'Hoffman, Henry, 10, M, At School, Wurttemberg', 'Listed as born in Wurttemberg -- emigrated as toddler', 16),

-- Heinrich death cert (doc 2) -> Heinrich
(4,  3, 2, 'subject', 1, 'Full name: Heinrich Hoffman, Age: 74, Cause: Pneumonia', NULL, 16),

-- Walter military record (doc 3) -> Walter
(5,  5, 3, 'subject', NULL, 'Pvt. Walter Hoffman, Co. B, 166th Inf., 42nd Div.', NULL, 16),

-- Plat map (doc 4) -> Josiah Creek, Thomas Whitfield
(6,  9,  4, 'landowner', 3, 'Lot 12 - J. Creek, 160 acres', NULL, 24),
(7,  12, 4, 'landowner', 3, 'Lot 8 - T. Whitfield, 80 acres, mill site', NULL, 24),

-- Abigail diary (doc 5) -> Abigail Creek
(8,  10, 5, 'author', NULL, NULL, 'Diary covers 15 years of daily entries', 24),

-- Passenger manifest (doc 6) -> Katarzyna, Jan, Anna
(9,  15, 6, 'passenger', NULL, 'Kowalska, Katarzyna, 25, F, wife, Nowy Sacz', 'Surname in feminine form on manifest', 19),
(10, 16, 6, 'passenger', NULL, 'Kowalski, Jan, 4, M, child', NULL, 19),
(11, 17, 6, 'passenger', NULL, 'Kowalska, Anna, 2, F, child', NULL, 19),

-- Tadeusz military record (doc 7) -> Tadeusz
(12, 18, 7, 'subject', NULL, 'Pfc. Tadeusz Kowalski, KIA 6 June 1944, Omaha Beach', NULL, 19),

-- Baptismal register (doc 8) -> Tadeusz
(13, 18, 8, 'subject', 44, 'Baptized: Tadeusz, son of Stanislaw and Katarzyna Kowalski', NULL, 19),

-- Also link parents to baptism as witnesses
(14, 14, 8, 'parent/sponsor', 44, 'Father: Stanislaw Kowalski, coal miner', NULL, 19);

-- ============================================================
-- TIMELINE EVENTS (15 rows)
-- ============================================================

INSERT INTO genealogy_timeline_events (id, project_id, person_id, event_type, title, description, event_date, event_date_normalized, end_date, end_date_normalized, location, source_document_id, source_citation, confidence_level, created_by) VALUES
-- Hoffman family
(1,  1, 1,  'immigration'::timelineeventtype, 'Friedrich Hoffman emigrates to Ohio',
 'Friedrich and family departed Wurttemberg for Ohio, settling in Schitt Creek township.',
 'abt 1862', '1862-06-01', NULL, NULL, 'Schitt Creek, Ohio', NULL,
 'Family tradition; no passenger list located', 2, 16),

(2,  1, 3,  'birth'::timelineeventtype, 'Birth of Heinrich Hoffman',
 'Born in Wurttemberg shortly before family emigration.',
 '15 Aug 1860', '1860-08-15', NULL, NULL, 'Wurttemberg, Germany', NULL,
 'Death certificate lists birthdate', 4, 16),

(3,  1, 3,  'marriage'::timelineeventtype, 'Heinrich Hoffman marries Elsa Schneider',
 'Married at the German Lutheran Church, Schitt Creek.',
 '1885', '1885-06-01', NULL, NULL, 'Schitt Creek, Ohio', NULL,
 'County marriage record', 5, 16),

(4,  1, 3,  'occupation'::timelineeventtype, 'Heinrich serves as Township Trustee',
 'Elected township trustee. Served two terms.',
 '1902', '1902-01-01', '1910', '1910-12-31', 'Schitt Creek Township, Ohio', NULL,
 'Township minutes, Schitt Creek Twp archives', 5, 16),

(5,  1, 5,  'military_service'::timelineeventtype, 'Walter Hoffman serves in WWI',
 'Enlisted in the U.S. Army. Assigned to 166th Infantry Regiment, 42nd "Rainbow" Division.',
 '1917', '1917-06-01', 'Nov 1918', '1918-11-01', 'France', 3,
 'Military service record, NARA', 5, 16),

(6,  1, 5,  'death'::timelineeventtype, 'Walter Hoffman killed in action',
 'Killed during the Meuse-Argonne Offensive, one of the final major battles of WWI.',
 'Nov 1918', '1918-11-01', NULL, NULL, 'Meuse-Argonne, France', 3,
 'Military casualty record', 5, 16),

(7,  1, 3,  'death'::timelineeventtype, 'Death of Heinrich Hoffman',
 'Died of pneumonia at age 74.',
 '22 Nov 1934', '1934-11-22', NULL, NULL, 'Schitt Creek, Ohio', 2,
 'Ohio Death Certificate No. 72341', 5, 16),

-- Founders
(8,  2, 9,  'residence'::timelineeventtype, 'Josiah Creek settles in Ohio',
 'Among the first wave of settlers in what would become Little Schitt Creek Township.',
 'abt 1850', '1850-01-01', NULL, NULL, 'Little Schitt Creek, Ohio', NULL,
 'County history, 1880 edition', 3, 24),

(9,  2, 9,  'achievement'::timelineeventtype, 'Josiah Creek surveys and plats the township',
 'Josiah Creek completed the original survey and plat of Little Schitt Creek Township.',
 '1852', '1852-01-01', NULL, NULL, 'Little Schitt Creek, Ohio', 4,
 'Plat Book A, County Recorder', 4, 24),

(10, 2, 11, 'religious'::timelineeventtype, 'Rev. Baker founds First Methodist Church',
 'Ezekiel Baker organized the First Methodist Church congregation and built the original frame church.',
 '1858', '1858-01-01', NULL, NULL, 'Little Schitt Creek, Ohio', NULL,
 'Church history pamphlet, 1958 centennial', 4, 24),

(11, 2, 13, 'occupation'::timelineeventtype, 'Mary Jane Whitfield appointed Postmistress',
 'Appointed postmistress of Little Schitt Creek post office, serving until 1900.',
 '1885', '1885-01-01', '1900', '1900-12-31', 'Little Schitt Creek, Ohio', NULL,
 'NARA, Record of Appointment of Postmasters', 5, 24),

-- Kowalski family
(12, 3, 14, 'immigration'::timelineeventtype, 'Stanislaw Kowalski emigrates to Ohio',
 'Left Galicia for the United States, arriving at an unknown port. Settled in Bellaire to work in coal mines.',
 '1895', '1895-01-01', NULL, NULL, 'Bellaire, Ohio', NULL,
 'Family records; port of arrival unknown', 3, 19),

(13, 3, 15, 'immigration'::timelineeventtype, 'Katarzyna Kowalski arrives in Philadelphia',
 'Arrived aboard SS Noordland with children Jan and Anna. Traveled to Bellaire to join husband.',
 '15 Oct 1897', '1897-10-15', NULL, NULL, 'Philadelphia, Pennsylvania', 6,
 'Philadelphia Passenger Lists, SS Noordland', 5, 19),

(14, 3, 18, 'birth'::timelineeventtype, 'Birth of Tadeusz Kowalski',
 'First American-born member of the Kowalski family. Born in Bellaire, Belmont County.',
 '1900', '1900-01-01', NULL, NULL, 'Bellaire, Ohio', 8,
 'St. Stanislaus baptismal register', 5, 19),

(15, 3, 18, 'death'::timelineeventtype, 'Tadeusz Kowalski killed on D-Day',
 'Killed in action on Omaha Beach during the Normandy landings.',
 '6 Jun 1944', '1944-06-06', NULL, NULL, 'Normandy, France', 7,
 'NARA WWII Casualty File', 5, 19);

-- ============================================================
-- RESEARCH NOTES (5 rows)
-- ============================================================

INSERT INTO genealogy_research_notes (id, project_id, author_id, title, content, note_type, person_id, document_id, sources, is_resolved, is_pinned, priority, tags) VALUES
(1, 1, 16, 'Missing passenger list for Friedrich Hoffman',
 'Have searched Ancestry, FamilySearch, and Castle Garden records for any Hoffman departing from Bremen or Hamburg 1858-1865. No match found. Possible the name was recorded differently (Hoffmann, Hofman). Next step: check Hamburg emigration lists directly via German archives.',
 'brick_wall'::researchnotetype, 1, NULL,
 'Ancestry.com passenger lists; FamilySearch; CastleGarden.org', false, true, 1, 'immigration,brick wall,germany'),

(2, 1, 16, 'Walter Hoffman - Rainbow Division confirmed',
 'Found Walter in the 166th Infantry Regiment roster. His unit was part of the 42nd "Rainbow" Division. Casualty records confirm KIA during Meuse-Argonne. This matches the family story passed down through Robert Hoffman.',
 'breakthrough'::researchnotetype, 5, 3,
 'NARA RG 92; 42nd Division historical records', true, false, 3, 'military,wwi,confirmed'),

(3, 2, 24, 'Creek family connection to Virginia',
 'Josiah Creek likely came from the Shenandoah Valley area of Virginia based on naming patterns and migration routes. Several Creek families appear in Augusta County, VA records in the 1830s-1840s. Need to check Augusta County deed books.',
 'hypothesis'::researchnotetype, 9, NULL,
 'Augusta County, VA deed index; migration pattern studies', false, false, 2, 'virginia,migration,creek'),

(4, 3, 19, 'Galician parish records availability',
 'The Nowy Sacz parish records for St. Margaret Church are available on microfilm through the Polish State Archives. FamilySearch has some digitized rolls. Planning to request specific years (1865-1900) to find baptismal and marriage records for the Kowalski and Nowak families.',
 'methodology'::researchnotetype, NULL, NULL,
 'Polish State Archives catalog; FamilySearch microfilm catalog', false, false, 2, 'poland,galicia,parish records,methodology'),

(5, 2, 24, 'Whitfield mill site archaeological notes',
 'Visited Creekside Park with the county historical society on 2024-09-14. Foundation stones still visible near the creek bend. Measured approximately 20x30 feet. County engineer confirmed this matches the mill footprint shown on the 1852 plat. Photos uploaded to shared drive.',
 'observation'::researchnotetype, 12, 4,
 'Site visit 2024-09-14; County Engineer office; 1852 plat map', true, false, 3, 'mill,archaeology,whitfield,site visit');

-- ============================================================
-- INQUIRIES (3 rows)
-- ============================================================

INSERT INTO genealogy_inquiries (id, user_id, first_name, last_name, email, phone, preferred_contact, research_topic, description, current_challenges, status, response_from_genealogist, responded_by, responded_at, created_at) VALUES
(1, 16, 'Margaret', 'Hoffman', 'mhoffman@email.com', '740-555-0142', 'email',
 'vital-records'::researchtopics,
 'Looking for the death record of Anna Maria Hoffman (nee Brandt), who died around 1905 in Schitt Creek. I have checked the Ohio Death Index but records from that era are incomplete for our county.',
 'Ohio death records before 1908 are not consistently indexed. County courthouse had a fire in 1921 that destroyed some early vital records.',
 'in_progress', NULL, NULL, NULL, CURRENT_TIMESTAMP - INTERVAL '12 days'),

(2, NULL, 'David', 'Creek', 'dcreek@email.com', NULL, 'email',
 'local-resources'::researchtopics,
 'I believe I am a descendant of Josiah Creek who helped found Little Schitt Creek. I live in Oregon and am planning a research trip to Ohio. What local resources does the library have for Creek family research?',
 'Living far away and unable to visit frequently. Not sure what records survive from the 1850s era.',
 'responded', 'We have several resources that may help. Our Special Collections holds the Abigail Creek diary (1855-1870) and we have microfilm of the local newspaper from 1868 onward. The county recorder office next door has the original plat maps. I would also recommend contacting Dorothy Baker, who manages our Founders research project and may be willing to share her findings. We can schedule a research appointment -- please give us at least two weeks notice before your visit.',
 24, CURRENT_TIMESTAMP - INTERVAL '5 days', CURRENT_TIMESTAMP - INTERVAL '30 days'),

(3, 19, 'James', 'Kowalski', 'jkowalski@email.com', '740-555-0198', 'phone',
 'immigration'::researchtopics,
 'I found my great-grandmother Katarzyna on a passenger list arriving in Philadelphia in 1897, but I cannot find any record of my great-grandfather Stanislaw arriving. Is it possible he came through a different port? What other records should I check?',
 'Searched Ellis Island and Philadelphia passenger lists on Ancestry and FamilySearch. No match for Stanislaw/Stanislaus Kowalski arriving 1890-1900.',
 'responded', 'Great find on Katarzyna! For Stanislaw, I would suggest: (1) Check Baltimore passenger lists -- many Galician immigrants came through Baltimore. (2) Try alternate spellings: Kowalsky, Kovalski, even just "Stanley" as some clerks anglicized names. (3) Check Canadian ports (Halifax, Quebec) as some immigrants entered the US via Canada. (4) The Polish Genealogical Society of America has volunteers who can help search Polish-language records. We have a subscription to Geneteka which indexes Polish parish records -- stop by and we can search together.',
 24, CURRENT_TIMESTAMP - INTERVAL '2 days', CURRENT_TIMESTAMP - INTERVAL '8 days');

COMMIT;
