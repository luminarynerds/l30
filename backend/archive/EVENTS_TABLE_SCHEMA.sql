-- Events Table Schema for LSC v0.1
-- Supports library events, programs, book clubs, author signings, etc.
--
-- This SQL defines the events table structure and seed data.
-- Applied: 2026-02-11

CREATE TABLE IF NOT EXISTS events (
    id SERIAL PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    start_time TIMESTAMP WITH TIME ZONE NOT NULL,
    end_time TIMESTAMP WITH TIME ZONE,
    location VARCHAR(255),
    is_virtual BOOLEAN DEFAULT FALSE,
    virtual_link VARCHAR(500),
    audience VARCHAR(100),
    category VARCHAR(100),
    max_attendees INTEGER,
    registration_required BOOLEAN DEFAULT FALSE,
    image_url VARCHAR(500),
    is_published BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX ix_events_start_time ON events(start_time);
CREATE INDEX ix_events_category ON events(category);

-- Seed data: 10 sample library events
INSERT INTO events
(title, description, start_time, end_time, location, audience, category, max_attendees, registration_required, created_at, updated_at)
VALUES
('Summer Reading Kickoff', 'Join us to celebrate the start of summer reading season with book giveaways and prizes!',
 NOW() + INTERVAL '5 days', NOW() + INTERVAL '5 days 2 hours', 'Main Hall', 'All ages', 'Program', 100, FALSE, NOW(), NOW()),

('Teen Book Club Meeting', 'Monthly meeting for teens to discuss this month''s featured book and share recommendations.',
 NOW() + INTERVAL '10 days', NOW() + INTERVAL '10 days 1.5 hours', 'Meeting Room A', 'Teens', 'Book Club', 20, FALSE, NOW(), NOW()),

('Author Signing: Sarah J. Maas', 'Special appearance and book signing with bestselling author Sarah J. Maas. Get your copies signed!',
 NOW() + INTERVAL '15 days', NOW() + INTERVAL '15 days 2 hours', 'Main Hall', 'All ages', 'Author Event', 150, TRUE, NOW(), NOW()),

('Children''s Storytimes - Summer Series', 'Fun and interactive storytelling for ages 3-7. New stories every week!',
 NOW() + INTERVAL '2 days', NOW() + INTERVAL '2 days 1 hour', 'Children''s Area', 'Children', 'Storytime', 50, FALSE, NOW(), NOW()),

('Computer Basics Workshop', 'Learn essential computer skills including email, internet browsing, and word processing.',
 NOW() + INTERVAL '7 days', NOW() + INTERVAL '7 days 2 hours', 'Computer Lab', 'Adults', 'Workshop', 25, TRUE, NOW(), NOW()),

('Graphic Novels Discussion Group', 'Explore visual storytelling through graphic novels. All experience levels welcome!',
 NOW() + INTERVAL '12 days', NOW() + INTERVAL '12 days 1.5 hours', 'Meeting Room B', 'Teens and Adults', 'Book Club', 15, FALSE, NOW(), NOW()),

('Family Game Night', 'Bring your family for an evening of board games, card games, and fun activities!',
 NOW() + INTERVAL '8 days', NOW() + INTERVAL '8 days 2 hours', 'Main Hall', 'Families', 'Program', 80, FALSE, NOW(), NOW()),

('Book Donation Drive', 'Help us build our collection! Bring gently used books to donate. All genres welcome.',
 NOW() + INTERVAL '3 days', NOW() + INTERVAL '3 days 4 hours', 'Front Entrance', 'All ages', 'Community', 999, FALSE, NOW(), NOW()),

('Adult Literacy Tutoring Sessions', 'One-on-one tutoring to help adults improve reading and writing skills.',
 NOW() + INTERVAL '6 days', NOW() + INTERVAL '6 days 1.5 hours', 'Quiet Study Room', 'Adults', 'Workshop', 10, TRUE, NOW(), NOW()),

('Movie Screening: Citizen Kane', 'Classic cinema appreciation night. Join us for a screening of this timeless masterpiece.',
 NOW() + INTERVAL '20 days', NOW() + INTERVAL '20 days 2.5 hours', 'Meeting Room C', 'Adults', 'Screening', 60, FALSE, NOW(), NOW());
