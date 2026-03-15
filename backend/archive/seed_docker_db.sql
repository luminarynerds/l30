-- Clear existing test data
DELETE FROM catalog_items WHERE title = 'Test Book';
DELETE FROM events WHERE title = 'Test Event';

-- Seed catalog items
INSERT INTO catalog_items (title, author, isbn, publisher, publication_year, item_type, status, location, description, cataloging_status, created_at, updated_at)
VALUES
('The Great Gatsby', 'F. Scott Fitzgerald', '9780743273565', 'Scribner', 1925, 'book'::itemtype, 'available'::itemstatus, 'Main Library', 'A classic novel set in the Jazz Age.', 'CATALOGED'::catalogingstatus, NOW(), NOW()),
('To Kill a Mockingbird', 'Harper Lee', '9780061120084', 'J.B. Lippincott', 1960, 'book'::itemtype, 'available'::itemstatus, 'Main Library', 'A gripping tale of race and injustice in the American South.', 'CATALOGED'::catalogingstatus, NOW(), NOW()),
('1984', 'George Orwell', '9780451524935', 'Signet Classics', 1949, 'book'::itemtype, 'available'::itemstatus, 'Main Library', 'A dystopian social science fiction novel.', 'CATALOGED'::catalogingstatus, NOW(), NOW()),
('Pride and Prejudice', 'Jane Austen', '9780141439518', 'Penguin Classics', 1813, 'book'::itemtype, 'available'::itemstatus, 'Main Library', 'A romantic novel of manners and marriage.', 'CATALOGED'::catalogingstatus, NOW(), NOW()),
('The Catcher in the Rye', 'J.D. Salinger', '9780316769174', 'Little, Brown and Company', 1951, 'book'::itemtype, 'available'::itemstatus, 'Young Adult Section', 'The story of Holden Caulfield experiences in New York.', 'CATALOGED'::catalogingstatus, NOW(), NOW()),
('Brave New World', 'Aldous Huxley', '9780060085254', 'Harper Perennial', 1932, 'book'::itemtype, 'checked_out'::itemstatus, 'Main Library', 'A futuristic novel exploring society and individuality.', 'CATALOGED'::catalogingstatus, NOW(), NOW()),
('The Hobbit', 'J.R.R. Tolkien', '9780547928227', 'Houghton Mifflin Harcourt', 1937, 'book'::itemtype, 'available'::itemstatus, 'Fantasy Section', 'An adventure fantasy novel about a hobbit quest.', 'CATALOGED'::catalogingstatus, NOW(), NOW()),
('Jane Eyre', 'Charlotte Brontë', '9780141441146', 'Penguin Classics', 1847, 'book'::itemtype, 'available'::itemstatus, 'Main Library', 'A gothic romance novel about a woman independence.', 'CATALOGED'::catalogingstatus, NOW(), NOW());

-- Seed events
INSERT INTO events (title, description, start_time, end_time, location, audience, category, max_attendees, registration_required, created_at, updated_at)
VALUES
('Summer Reading Kickoff', 'Join us to celebrate the start of summer reading season with book giveaways and prizes!', NOW() + INTERVAL '5 days', NOW() + INTERVAL '5 days 2 hours', 'Main Hall', 'All ages', 'Program', 100, FALSE, NOW(), NOW()),
('Teen Book Club Meeting', 'Monthly meeting for teens to discuss this month featured book and share recommendations.', NOW() + INTERVAL '10 days', NOW() + INTERVAL '10 days 1.5 hours', 'Meeting Room A', 'Teens', 'Book Club', 20, FALSE, NOW(), NOW()),
('Author Signing: Sarah J. Maas', 'Special appearance and book signing with bestselling author Sarah J. Maas. Get your copies signed!', NOW() + INTERVAL '15 days', NOW() + INTERVAL '15 days 2 hours', 'Main Hall', 'All ages', 'Author Event', 150, TRUE, NOW(), NOW()),
('Children Storytimes - Summer Series', 'Fun and interactive storytelling for ages 3-7. New stories every week!', NOW() + INTERVAL '2 days', NOW() + INTERVAL '2 days 1 hour', 'Children Area', 'Children', 'Storytime', 50, FALSE, NOW(), NOW()),
('Computer Basics Workshop', 'Learn essential computer skills including email, internet browsing, and word processing.', NOW() + INTERVAL '7 days', NOW() + INTERVAL '7 days 2 hours', 'Computer Lab', 'Adults', 'Workshop', 25, TRUE, NOW(), NOW()),
('Graphic Novels Discussion Group', 'Explore visual storytelling through graphic novels. All experience levels welcome!', NOW() + INTERVAL '12 days', NOW() + INTERVAL '12 days 1.5 hours', 'Meeting Room B', 'Teens and Adults', 'Book Club', 15, FALSE, NOW(), NOW()),
('Family Game Night', 'Bring your family for an evening of board games, card games, and fun activities!', NOW() + INTERVAL '8 days', NOW() + INTERVAL '8 days 2 hours', 'Main Hall', 'Families', 'Program', 80, FALSE, NOW(), NOW()),
('Book Donation Drive', 'Help us build our collection! Bring gently used books to donate. All genres welcome.', NOW() + INTERVAL '3 days', NOW() + INTERVAL '3 days 4 hours', 'Front Entrance', 'All ages', 'Community', 999, FALSE, NOW(), NOW()),
('Adult Literacy Tutoring Sessions', 'One-on-one tutoring to help adults improve reading and writing skills.', NOW() + INTERVAL '6 days', NOW() + INTERVAL '6 days 1.5 hours', 'Quiet Study Room', 'Adults', 'Workshop', 10, TRUE, NOW(), NOW()),
('Movie Screening: Citizen Kane', 'Classic cinema appreciation night. Join us for a screening of this timeless masterpiece.', NOW() + INTERVAL '20 days', NOW() + INTERVAL '20 days 2.5 hours', 'Meeting Room C', 'Adults', 'Screening', 60, FALSE, NOW(), NOW());

-- Verify counts
SELECT COUNT(*) as catalog_items FROM catalog_items WHERE title != 'Test Book';
SELECT COUNT(*) as events FROM events WHERE title != 'Test Event';
