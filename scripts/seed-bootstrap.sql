-- Bootstrap seed script - runs once on first DB initialization
-- Insert catalog items
INSERT INTO catalog_items (title, author, item_type, status, location, barcode, cataloging_status) VALUES
('The Ministry of Time', 'Kaliane Bradley', 'book', 'available', 'Main Stacks', 'LSC001001', 'CATALOGED'),
('The Serviceberry', 'Robin Wall Kimmerer', 'book', 'available', 'Main Stacks', 'LSC001003', 'CATALOGED'),
('Unmasking Autism', 'Devon Price', 'book', 'available', 'Main Stacks', 'LSC001004', 'CATALOGED');

-- Insert events
INSERT INTO events (title, description, start_time, is_published, share_count) VALUES
('Spring Reading Challenge', 'Challenge yourself to read 5 books this spring', now(), true, 0),
('Kids Story Time', 'Weekly story time for kids age 3-7', now() + interval '3 days', true, 0),
('Author Talk: Local Writers', 'Meet and greet with local authors', now() + interval '7 days', true, 0);

-- Insert courses
INSERT INTO courses (title, description, access_level, is_published, estimated_minutes, difficulty) VALUES
('Introduction to Digital Literacy', 'Learn basic computer and internet skills', 'public', true, 120, 'beginner'),
('Resume Writing Essentials', 'Create a compelling resume for job applications', 'public', true, 150, 'intermediate'),
('Financial Wellness Basics', 'Learn budgeting and money management', 'public', true, 180, 'intermediate');

-- Insert ESL classes
INSERT INTO esl_classes (title, description, level, status, instructor_name, location, start_date, start_time, day_of_week, max_capacity, is_in_person) VALUES
('ESL Basics', 'Introductory English for absolute beginners', 'beginner', 'active', 'Maria Garcia', 'Room 101', CURRENT_DATE, '10:00', ARRAY['Monday','Wednesday','Friday'], 25, true),
('English Communication', 'Improve speaking and listening skills', 'intermediate', 'active', 'Sarah Chen', 'Room 103', CURRENT_DATE, '18:00', ARRAY['Monday','Wednesday','Friday'], 30, true);
