-- Initialize pgvector extension as superuser
-- This script runs as the postgres user when the container starts
CREATE EXTENSION IF NOT EXISTS vector;
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE EXTENSION IF NOT EXISTS btree_gin;
