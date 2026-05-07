-- SPDX-FileCopyrightText: 2026 Luminary Nerds
-- SPDX-License-Identifier: AGPL-3.0-or-later
-- Reference only: tables are auto-created from SQLAlchemy models. This file is for documentation.
-- Book Challenge tracking tables for intellectual freedom documentation

CREATE TABLE IF NOT EXISTS book_challenges (
    id SERIAL PRIMARY KEY,
    catalog_item_id INTEGER REFERENCES catalog_items(id) ON DELETE SET NULL,
    title VARCHAR(500) NOT NULL,
    author VARCHAR(255),
    isbn VARCHAR(20),
    status VARCHAR(20) NOT NULL DEFAULT 'RECEIVED',
    primary_reason VARCHAR(30) NOT NULL,
    additional_reasons TEXT,
    challenger_complaint TEXT,
    challenger_name VARCHAR(255),
    challenger_is_patron BOOLEAN DEFAULT TRUE,
    challenger_contact VARCHAR(255),
    date_received TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
    date_resolved TIMESTAMP WITH TIME ZONE,
    outcome VARCHAR(25) NOT NULL DEFAULT 'PENDING',
    resolution_summary TEXT,
    committee_notes TEXT,
    is_public BOOLEAN DEFAULT FALSE,
    public_title VARCHAR(255),
    public_summary TEXT,
    lessons_learned TEXT,
    assigned_staff_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    resolved_by_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL
);

CREATE TABLE IF NOT EXISTS book_challenge_notes (
    id SERIAL PRIMARY KEY,
    challenge_id INTEGER NOT NULL REFERENCES book_challenges(id) ON DELETE CASCADE,
    note TEXT NOT NULL,
    is_internal BOOLEAN DEFAULT TRUE,
    created_by_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL
);

CREATE TABLE IF NOT EXISTS intellectual_freedom_resources (
    id SERIAL PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    content TEXT,
    url VARCHAR(500),
    resource_type VARCHAR(50) NOT NULL,
    display_order INTEGER DEFAULT 0,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_book_challenges_catalog_item ON book_challenges(catalog_item_id);
CREATE INDEX IF NOT EXISTS idx_book_challenges_status ON book_challenges(status);
CREATE INDEX IF NOT EXISTS idx_book_challenges_is_public ON book_challenges(is_public);
CREATE INDEX IF NOT EXISTS idx_book_challenge_notes_challenge ON book_challenge_notes(challenge_id);
CREATE INDEX IF NOT EXISTS idx_intellectual_freedom_resources_active ON intellectual_freedom_resources(is_active);
