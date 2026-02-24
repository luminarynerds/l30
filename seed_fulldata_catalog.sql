-- ============================================
-- LSC Full Data Seed: Catalog Items & Copies
-- Books, audiobooks, DVDs, CDs, games, etc.
-- ============================================

-- Temporarily set defaults for NOT NULL columns without defaults
ALTER TABLE catalog_items ALTER COLUMN share_count SET DEFAULT 0;
ALTER TABLE catalog_items ALTER COLUMN sensitivity_level SET DEFAULT 'PUBLIC';
ALTER TABLE catalog_items ALTER COLUMN is_large_print SET DEFAULT false;

INSERT INTO catalog_items (title, author, item_type, status, isbn, publisher, publication_year, description, subjects, call_number, dewey_decimal, page_count, cataloging_status, total_checkouts, cover_url, series_name, series_number)
VALUES
-- Fiction bestsellers
('Intermezzo', 'Sally Rooney', 'book', 'available', '9780374602635', 'Farrar, Straus and Giroux', 2024, 'A deeply moving novel about two brothers navigating grief, love, and the tangled web of family relationships.', 'Fiction, Contemporary, Family', 'FIC ROO', '823.914', 448, 'CATALOGED', 12, NULL, NULL, NULL),
('James', 'Percival Everett', 'book', 'available', '9780385550369', 'Doubleday', 2024, 'A reimagining of Adventures of Huckleberry Finn from the perspective of the enslaved Jim.', 'Fiction, Historical, Literary', 'FIC EVE', '813.54', 320, 'CATALOGED', 18, NULL, NULL, NULL),
('The God of the Woods', 'Liz Moore', 'book', 'available', '9780593418987', 'Riverhead Books', 2024, 'An atmospheric literary thriller set in the Adirondacks about a missing girl and family secrets.', 'Fiction, Mystery, Thriller', 'FIC MOO', '813.6', 496, 'CATALOGED', 15, NULL, NULL, NULL),
('Orbital', 'Samantha Harvey', 'book', 'available', '9780802162878', 'Grove Press', 2024, 'Six astronauts orbit the Earth as the world below faces a massive storm. Winner of the Booker Prize.', 'Fiction, Literary, Science', 'FIC HAR', '823.92', 272, 'CATALOGED', 8, NULL, NULL, NULL),
('Holly', 'Stephen King', 'book', 'available', '9781668016138', 'Scribner', 2023, 'Holly Gibney, one of Stephen King''s most compelling characters, must face a terrifying pair of adversaries.', 'Fiction, Horror, Mystery', 'FIC KIN', '813.54', 464, 'CATALOGED', 22, NULL, NULL, NULL),
('Fourth Wing', 'Rebecca Yarros', 'book', 'available', '9781649374042', 'Red Tower Books', 2023, 'Twenty-year-old Violet Sorrengail joins a war college for dragon riders in this fantasy epic.', 'Fiction, Fantasy, Romance', 'FIC YAR', '813.6', 528, 'CATALOGED', 35, NULL, 'The Empyrean', 'Book 1'),
('Iron Flame', 'Rebecca Yarros', 'book', 'available', '9781649374172', 'Red Tower Books', 2023, 'The sequel continues Violet''s journey at Basgiath War College.', 'Fiction, Fantasy, Romance', 'FIC YAR', '813.6', 640, 'CATALOGED', 28, NULL, 'The Empyrean', 'Book 2'),
('The Heaven & Earth Grocery Store', 'James McBride', 'book', 'available', '9780593422946', 'Riverhead Books', 2023, 'In 1925 small-town Pennsylvania, diverse residents protect a disabled boy from institutional cruelty.', 'Fiction, Historical, Community', 'FIC MCB', '813.54', 400, 'CATALOGED', 14, NULL, NULL, NULL),
('The Covenant of Water', 'Abraham Verghese', 'book', 'available', '9780802162175', 'Grove Press', 2023, 'An epic spanning three generations of a family in Kerala, India.', 'Fiction, Literary, Historical', 'FIC VER', '813.54', 736, 'CATALOGED', 10, NULL, NULL, NULL),
('Yellowface', 'R.F. Kuang', 'book', 'available', '9780063250833', 'William Morrow', 2023, 'A razor-sharp satire about identity theft, cultural appropriation, and publishing.', 'Fiction, Satire, Contemporary', 'FIC KUA', '813.6', 336, 'CATALOGED', 19, NULL, NULL, NULL),
-- Non-fiction
('Atomic Habits', 'James Clear', 'book', 'available', '9780735211292', 'Avery', 2018, 'An easy & proven way to build good habits & break bad ones.', 'Non-Fiction, Self-Help, Psychology', '158.1 CLE', '158.1', 320, 'CATALOGED', 45, NULL, NULL, NULL),
('Educated', 'Tara Westover', 'book', 'available', '9780399590504', 'Random House', 2018, 'A memoir about growing up in a survivalist family and finding education.', 'Non-Fiction, Memoir, Education', '371.822 WES', '371.822', 352, 'CATALOGED', 30, NULL, NULL, NULL),
('Braiding Sweetgrass', 'Robin Wall Kimmerer', 'book', 'available', '9781571313560', 'Milkweed Editions', 2013, 'Indigenous wisdom, scientific knowledge, and the teachings of plants.', 'Non-Fiction, Nature, Indigenous', '581.63 KIM', '581.63', 408, 'CATALOGED', 25, NULL, NULL, NULL),
('Sapiens', 'Yuval Noah Harari', 'book', 'available', '9780062316097', 'Harper', 2015, 'A brief history of humankind from the Stone Age to the Silicon Age.', 'Non-Fiction, History, Anthropology', '909 HAR', '909', 464, 'CATALOGED', 33, NULL, NULL, NULL),
('Becoming', 'Michelle Obama', 'book', 'available', '9781524763138', 'Crown', 2018, 'The former First Lady''s intimate memoir about her roots and life.', 'Non-Fiction, Memoir, Politics', '973.932 OBA', '973.932', 448, 'CATALOGED', 27, NULL, NULL, NULL),
('The Body Keeps the Score', 'Bessel van der Kolk', 'book', 'available', '9780143127741', 'Penguin Books', 2015, 'Brain, mind, and body in the healing of trauma.', 'Non-Fiction, Psychology, Health', '616.8521 VAN', '616.8521', 464, 'CATALOGED', 38, NULL, NULL, NULL),
-- Children''s books
('Dog Man: The Scarlet Shedder', 'Dav Pilkey', 'book', 'available', '9781338896435', 'Graphix', 2024, 'The latest adventure of the half-dog, half-police officer hero.', 'Children, Graphic Novel, Humor', 'J GN PIL', '741.5', 240, 'CATALOGED', 42, NULL, 'Dog Man', 'Book 12'),
('Diary of a Wimpy Kid: Hot Mess', 'Jeff Kinney', 'book', 'available', '9781419766954', 'Amulet Books', 2024, 'Greg Heffley''s family goes on a road trip to visit relatives.', 'Children, Fiction, Humor', 'J FIC KIN', '813.6', 224, 'CATALOGED', 38, NULL, 'Diary of a Wimpy Kid', 'Book 19'),
('The Wild Robot', 'Peter Brown', 'book', 'available', '9780316382007', 'Little Brown', 2016, 'Roz the robot discovers she is alone on a remote wilderness island.', 'Children, Fiction, Science Fiction', 'J FIC BRO', '813.6', 288, 'CATALOGED', 20, NULL, 'The Wild Robot', 'Book 1'),
('Percy Jackson: The Lightning Thief', 'Rick Riordan', 'book', 'available', '9780786838653', 'Disney Hyperion', 2005, 'A dyslexic 12-year-old discovers he is the son of Poseidon.', 'Children, Fantasy, Mythology', 'J FIC RIO', '813.54', 377, 'CATALOGED', 55, NULL, 'Percy Jackson', 'Book 1'),
('Wings of Fire: The Dragonet Prophecy', 'Tui T. Sutherland', 'book', 'available', '9780545349239', 'Scholastic', 2012, 'Five young dragons raised in hiding fulfill an ancient prophecy.', 'Children, Fantasy, Adventure', 'J FIC SUT', '813.6', 336, 'CATALOGED', 31, NULL, 'Wings of Fire', 'Book 1'),
('The One and Only Ivan', 'Katherine Applegate', 'book', 'available', '9780061992254', 'HarperCollins', 2012, 'A gorilla named Ivan tells his story through art. Newbery Medal winner.', 'Children, Fiction, Animals', 'J FIC APP', '813.54', 320, 'CATALOGED', 24, NULL, NULL, NULL),
-- YA
('The Hunger Games', 'Suzanne Collins', 'book', 'available', '9780439023481', 'Scholastic', 2008, 'In a dystopian future, Katniss Everdeen fights for survival in a televised death match.', 'Young Adult, Dystopian, Action', 'YA FIC COL', '813.6', 374, 'CATALOGED', 60, NULL, 'The Hunger Games', 'Book 1'),
('Sunrise on the Reaping', 'Suzanne Collins', 'book', 'available', '9781338835113', 'Scholastic', 2025, 'The story of the 50th Hunger Games from the perspective of Haymitch Abernathy.', 'Young Adult, Dystopian, Action', 'YA FIC COL', '813.6', 400, 'CATALOGED', 15, NULL, 'The Hunger Games', 'Book 5'),
-- Audiobooks
('Atomic Habits', 'James Clear', 'audiobook', 'available', '9780593394717', 'Random House Audio', 2018, 'Audiobook edition read by the author.', 'Non-Fiction, Self-Help', 'AB 158.1 CLE', '158.1', NULL, 'CATALOGED', 20, NULL, NULL, NULL),
('Fourth Wing', 'Rebecca Yarros', 'audiobook', 'available', '9781705084656', 'Recorded Books', 2023, 'Audiobook narrated by Rebecca Soler and Teddy Hamilton.', 'Fiction, Fantasy, Romance', 'AB FIC YAR', '813.6', NULL, 'CATALOGED', 25, NULL, 'The Empyrean', 'Book 1'),
('The Wild Robot', 'Peter Brown', 'audiobook', 'available', '9781478956167', 'Hachette Audio', 2016, 'Audiobook narrated by Kate Atwater.', 'Children, Fiction', 'AB J FIC BRO', '813.6', NULL, 'CATALOGED', 12, NULL, 'The Wild Robot', 'Book 1'),
-- DVDs & Blu-rays
('Dune: Part Two', NULL, 'dvd', 'available', NULL, 'Warner Bros', 2024, 'Paul Atreides unites the Fremen to take on the Harkonnens. Directed by Denis Villeneuve.', 'Science Fiction, Action, Adventure', 'DVD DUN', NULL, NULL, 'CATALOGED', 18, NULL, NULL, NULL),
('Inside Out 2', NULL, 'dvd', 'available', NULL, 'Disney/Pixar', 2024, 'Riley enters puberty and a host of new emotions take over.', 'Animation, Family, Comedy', 'DVD INS', NULL, NULL, 'CATALOGED', 30, NULL, NULL, NULL),
('The Holdovers', NULL, 'dvd', 'available', NULL, 'Focus Features', 2023, 'A cranky teacher and a troubled student bond over Christmas break. Academy Award winner.', 'Drama, Comedy', 'DVD HOL', NULL, NULL, 'CATALOGED', 14, NULL, NULL, NULL),
('Oppenheimer', NULL, 'bluray', 'available', NULL, 'Universal Pictures', 2023, 'The story of J. Robert Oppenheimer and the Manhattan Project. Best Picture winner.', 'Drama, Biography, History', 'BD OPP', NULL, NULL, 'CATALOGED', 22, NULL, NULL, NULL),
('Moana 2', NULL, 'dvd', 'available', NULL, 'Disney', 2024, 'Moana journeys to the far seas of Oceania on an expansive new voyage.', 'Animation, Family, Musical', 'DVD MOA', NULL, NULL, 'CATALOGED', 25, NULL, NULL, NULL),
('Wicked', NULL, 'dvd', 'available', NULL, 'Universal Pictures', 2024, 'The untold story of the witches of Oz, starring Ariana Grande and Cynthia Erivo.', 'Musical, Fantasy, Drama', 'DVD WIC', NULL, NULL, 'CATALOGED', 20, NULL, NULL, NULL),
-- Music CDs
('Hit Me Hard and Soft', 'Billie Eilish', 'cd', 'available', NULL, 'Interscope', 2024, 'Third studio album featuring an evolution in sound and storytelling.', 'Music, Pop, Alternative', 'CD EIL', NULL, NULL, 'CATALOGED', 8, NULL, NULL, NULL),
('Cowboy Carter', 'Beyonce', 'cd', 'available', NULL, 'Parkwood/Columbia', 2024, 'A groundbreaking country album exploring American musical roots.', 'Music, Country, R&B', 'CD BEY', NULL, NULL, 'CATALOGED', 15, NULL, NULL, NULL),
('The Tortured Poets Department', 'Taylor Swift', 'cd', 'available', NULL, 'Republic Records', 2024, 'Swift''s eleventh studio album, a deeply personal collection.', 'Music, Pop, Folk', 'CD SWI', NULL, NULL, 'CATALOGED', 22, NULL, NULL, NULL),
('Short n'' Sweet', 'Sabrina Carpenter', 'cd', 'available', NULL, 'Island Records', 2024, 'Carpenter''s breakthrough pop album.', 'Music, Pop', 'CD CAR', NULL, NULL, 'CATALOGED', 10, NULL, NULL, NULL),
-- Games
('The Legend of Zelda: Tears of the Kingdom', NULL, 'game', 'available', NULL, 'Nintendo', 2023, 'Explore Hyrule''s skies, surface, and depths in this open-world adventure.', 'Video Games, Adventure, RPG', 'GAME ZEL', NULL, NULL, 'CATALOGED', 16, NULL, NULL, NULL),
('Baldur''s Gate 3', NULL, 'game', 'available', NULL, 'Larian Studios', 2023, 'A sprawling RPG set in the Dungeons & Dragons universe.', 'Video Games, RPG, Strategy', 'GAME BAL', NULL, NULL, 'CATALOGED', 12, NULL, NULL, NULL),
-- Large print
('James (Large Print)', 'Percival Everett', 'book', 'available', '9780593863305', 'Random House Large Print', 2024, 'Large print edition.', 'Fiction, Historical, Large Print', 'LP FIC EVE', '813.54', 480, 'CATALOGED', 5, NULL, NULL, NULL),
('Holly (Large Print)', 'Stephen King', 'book', 'available', '9781668016145', 'Scribner Large Print', 2023, 'Large print edition.', 'Fiction, Horror, Large Print', 'LP FIC KIN', '813.54', 560, 'CATALOGED', 4, NULL, NULL, NULL),
-- Equipment & Kits
('Raspberry Pi Starter Kit', NULL, 'kit', 'available', NULL, 'CanaKit', 2024, 'Complete starter kit with Raspberry Pi 5, case, power supply, and SD card.', 'Technology, STEM, Making', 'KIT RAS', NULL, NULL, 'CATALOGED', 8, NULL, NULL, NULL),
('Canon EOS Rebel T7 Camera Kit', NULL, 'equipment', 'available', NULL, 'Canon', 2023, 'DSLR camera with 18-55mm lens, bag, and SD card. Available for 7-day checkout.', 'Photography, Equipment', 'EQ CAN', NULL, NULL, 'CATALOGED', 6, NULL, NULL, NULL),
('Cricut Maker 3', NULL, 'equipment', 'available', NULL, 'Cricut', 2023, 'Cutting machine for paper, fabric, and more. Includes mat and blade set.', 'Crafts, Making, Equipment', 'EQ CRI', NULL, NULL, 'CATALOGED', 4, NULL, NULL, NULL),
('Board Game: Ticket to Ride', NULL, 'game', 'available', NULL, 'Days of Wonder', 2004, 'Cross-country train adventure board game for 2-5 players.', 'Board Games, Family, Strategy', 'GAME TIC', NULL, NULL, 'CATALOGED', 10, NULL, NULL, NULL),
('Board Game: Pandemic', NULL, 'game', 'available', NULL, 'Z-Man Games', 2008, 'Cooperative board game where players work together to stop global outbreaks.', 'Board Games, Cooperative, Strategy', 'GAME PAN', NULL, NULL, 'CATALOGED', 9, NULL, NULL, NULL),
-- Magazines
('National Geographic - Feb 2026', NULL, 'magazine', 'available', NULL, 'National Geographic Society', 2026, 'February 2026 issue featuring underwater archaeology.', 'Magazine, Science, Geography', 'MAG NAT', NULL, NULL, 'CATALOGED', 3, NULL, NULL, NULL),
('Scientific American - Feb 2026', NULL, 'magazine', 'available', NULL, 'Springer Nature', 2026, 'February 2026 issue on AI and climate modeling.', 'Magazine, Science, Technology', 'MAG SCI', NULL, NULL, 'CATALOGED', 2, NULL, NULL, NULL),
('People Magazine - Feb 2026', NULL, 'magazine', 'available', NULL, 'Dotdash Meredith', 2026, 'February 2026 issue.', 'Magazine, Entertainment, Culture', 'MAG PEO', NULL, NULL, 'CATALOGED', 5, NULL, NULL, NULL);

-- Set defaults for item_copies NOT NULL columns
ALTER TABLE item_copies ALTER COLUMN is_fragile SET DEFAULT false;

-- Now add item copies for all new catalog items
DO $$
DECLARE
  start_id INTEGER;
  i INTEGER;
BEGIN
  SELECT MIN(id) INTO start_id FROM catalog_items WHERE title = 'Intermezzo';

  IF start_id IS NOT NULL THEN
    -- For each new catalog item, create 2-4 copies across branches
    FOR i IN 0..49 LOOP
      -- Copy 1 at Main Library (branch 5)
      INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, acquisition_source)
      VALUES (start_id + i, 'LSC-' || LPAD((start_id + i)::text, 4, '0') || '-01', 1, 'GOOD', CURRENT_DATE - (random() * 365)::int, 'Main Stacks', (15 + random() * 30)::numeric(10,2), 'PURCHASE');

      -- Copy 2 at Downtown Branch (branch 6) for popular items
      IF i < 30 THEN
        INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, acquisition_source)
        VALUES (start_id + i, 'LSC-' || LPAD((start_id + i)::text, 4, '0') || '-02', 2, 'GOOD', CURRENT_DATE - (random() * 365)::int, 'Branch Stacks', (15 + random() * 30)::numeric(10,2), 'PURCHASE');
      END IF;

      -- Copy 3 at Elmdale (branch 7) for very popular items
      IF i < 15 THEN
        INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, acquisition_source)
        VALUES (start_id + i, 'LSC-' || LPAD((start_id + i)::text, 4, '0') || '-03', 3, 'NEW', CURRENT_DATE - (random() * 180)::int, 'Branch Stacks', (15 + random() * 30)::numeric(10,2), 'PURCHASE');
      END IF;
    END LOOP;
  END IF;
END $$;
