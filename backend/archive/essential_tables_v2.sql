-- Create essential tables for testing catalog functionality
-- Note: Enum values must match Python enum .value attributes (lowercase for notice/address)

-- User roles enum (values match Python UserRole.value which are uppercase)
CREATE TYPE userrole AS ENUM ('SUPER_ADMIN', 'ADMIN', 'DIRECTOR', 'LEGAL', 'STAFF', 'PATRON', 'CHILD', 'BOOKMOBILE', 'HOMEBOND');

-- Notice preference enum (values match Python NoticePreference.value which are lowercase)
CREATE TYPE noticepreference AS ENUM ('email', 'sms', 'print', 'none');

-- Address status enum (values match Python AddressStatus.value which are lowercase)
CREATE TYPE addressstatus AS ENUM ('valid', 'unverified', 'returned_mail', 'invalid');

-- Item type enum (values match Python ItemType.value which are lowercase)
CREATE TYPE itemtype AS ENUM ('book', 'audiobook', 'ebook', 'dvd', 'bluray', 'cd', 'vinyl', 'magazine', 'game', 'equipment', 'kit', 'other');

-- Item status enum (values match Python ItemStatus.value which are lowercase)
CREATE TYPE itemstatus AS ENUM ('available', 'checked_out', 'on_hold', 'in_transit', 'lost', 'damaged', 'lost_by_patron', 'lost_in_transit', 'claims_returned', 'damaged_repairable', 'damaged_withdrawn', 'in_mending');

-- Cataloging status enum (values match Python CatalogingStatus.value which are lowercase)
CREATE TYPE catalogingstatus AS ENUM ('uncataloged', 'in_progress', 'cataloged');

-- Users table
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    role userrole DEFAULT 'PATRON' NOT NULL,
    is_active BOOLEAN DEFAULT TRUE NOT NULL,
    library_card VARCHAR(50) UNIQUE,
    phone VARCHAR(20),
    address TEXT,
    notice_preference noticepreference DEFAULT 'email' NOT NULL,
    address_line1 VARCHAR(100),
    address_line2 VARCHAR(100),
    city VARCHAR(100),
    state VARCHAR(2),
    zip_code VARCHAR(10),
    country VARCHAR(50) DEFAULT 'USA',
    address_status addressstatus DEFAULT 'unverified' NOT NULL,
    address_verified_at TIMESTAMPTZ,
    address_returned_mail_count INTEGER DEFAULT 0 NOT NULL,
    address_last_returned_at TIMESTAMPTZ,
    emergency_contact_name VARCHAR(200),
    emergency_contact_phone VARCHAR(20),
    preferred_contact_method VARCHAR(20),
    language_preference VARCHAR(50),
    accessibility_needs TEXT,
    patron_type VARCHAR(20),
    custom_fields TEXT,
    photo_url TEXT,
    date_of_birth DATE,
    parent_guardian_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    parental_consent_given BOOLEAN DEFAULT FALSE NOT NULL,
    parental_consent_date TIMESTAMPTZ,
    parental_consent_email VARCHAR(255),
    parental_consent_token VARCHAR(255),
    parental_consent_token_expires TIMESTAMPTZ,
    deletion_requested_at TIMESTAMPTZ,
    deletion_scheduled_for TIMESTAMPTZ,
    reading_minutes_owed INTEGER DEFAULT 0 NOT NULL,
    reading_minutes_logged INTEGER DEFAULT 0 NOT NULL,
    failed_login_attempts INTEGER DEFAULT 0 NOT NULL,
    locked_until TIMESTAMPTZ,
    reset_token VARCHAR(255),
    reset_token_expires TIMESTAMPTZ,
    email_verified BOOLEAN DEFAULT FALSE NOT NULL,
    verification_token VARCHAR(255),
    verification_token_expires TIMESTAMPTZ,
    track_reading_history BOOLEAN DEFAULT FALSE NOT NULL,
    last_login TIMESTAMPTZ,
    home_branch_id INTEGER,
    home_library_system_id INTEGER,
    work_branch_id INTEGER,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ
);

CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_library_card ON users(library_card);
CREATE INDEX idx_users_parent_guardian_id ON users(parent_guardian_id);
CREATE INDEX idx_users_reset_token ON users(reset_token);
CREATE INDEX idx_users_parental_consent_token ON users(parental_consent_token);

-- Refresh tokens table
CREATE TABLE refresh_tokens (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token VARCHAR(255) UNIQUE NOT NULL,
    device_info VARCHAR(255),
    ip_address VARCHAR(45),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    expires_at TIMESTAMPTZ NOT NULL,
    revoked_at TIMESTAMPTZ
);

CREATE INDEX idx_refresh_tokens_user_id ON refresh_tokens(user_id);
CREATE INDEX idx_refresh_tokens_token ON refresh_tokens(token);

-- Catalog items table
CREATE TABLE catalog_items (
    id SERIAL PRIMARY KEY,
    title VARCHAR(500) NOT NULL,
    author VARCHAR(255),
    item_type itemtype DEFAULT 'book' NOT NULL,
    status itemstatus DEFAULT 'available' NOT NULL,
    isbn VARCHAR(20),
    publisher VARCHAR(255),
    publication_year INTEGER,
    description TEXT,
    subjects VARCHAR(500),
    cover_url VARCHAR(500),
    page_count INTEGER,
    location VARCHAR(100),
    barcode VARCHAR(50) UNIQUE,
    call_number VARCHAR(100),
    dewey_decimal VARCHAR(50),
    lc_classification VARCHAR(50),
    cataloging_status catalogingstatus DEFAULT 'uncataloged',
    cataloged_at TIMESTAMPTZ,
    cataloged_by_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ
);

CREATE INDEX idx_catalog_items_title ON catalog_items(title);
CREATE INDEX idx_catalog_items_author ON catalog_items(author);
CREATE INDEX idx_catalog_items_isbn ON catalog_items(isbn);
CREATE INDEX idx_catalog_items_subjects ON catalog_items(subjects);
CREATE INDEX idx_catalog_items_location ON catalog_items(location);

-- Grant permissions to lsc user
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO lsc;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO lsc;
GRANT USAGE ON SCHEMA public TO lsc;
