# LSC Library Seed Data Audit

## Seed Scripts Available (26 total)

### Primary Comprehensive Seeder
- **seed_comprehensive.py** - Main seeder with:
  - 12+ catalog items (books, audiobooks, DVDs, graphic novels)
  - 8+ events (workshops, socials, book clubs) - NOW WITH Sports Cards & WNBA! 
  - Announcements (3)
  - AI Tools (2)
  - Staff Bios (3)

### Feature-Specific Seeders
- **seed_reading_programs.py** - Reading programs
- **seed_reading_lists.py** - Public reading lists
- **seed_indie_reading_lists.py** - Indie author reading lists
- **seed_patron_courses.py** - Patron courses
- **seed_learning_paths.py** - Learning paths
- **seed_staff_training.py** - Staff training modules
- **seed_library_agents.py** - Library agents/staff

### Content Seeders
- **seed_cannabis_strains.py** - Cannabis collection
- **seed_cannabis_strains_direct.py** - Direct cannabis seeding
- **seed_book_challenges.py** - Book challenges
- **seed_featured_books.py** - Featured books spotlight
- **seed_catalog_only.py** - Basic catalog items only
- **seed_collections.py** - Library collections

### Legal & Community
- **seed_legal_resources.py** - Legal resources
- **seed_database_subscriptions.py** - Database subscriptions
- **seed_databases_new.py** - Digital databases

### Admin & Access
- **seed_permissions_and_roles.py** - User roles and permissions
- **seed_test_accounts.py** - Test patron/staff accounts

### Community Features
- **seed_board_members.py** - Board of directors
- **seed_board_meetings.py** - Board meeting records
- **seed_author_follows.py** - Author follow relationships
- **seed_indie_ebook_files.py** - Indie ebook files
- **seed_lsc_features.py** - Feature flags/settings
- **seed_tech_help.py** - Tech help/support content

### Helper & Utilities
- **seed_helpers.py** - Utility functions for other seeders

## Key Data Now Seeded (Recent Addition)
✅ Sports Cards events (Collectors Meetup, Grading Workshop)
✅ WNBA events (Watch Party, Trivia Night)

## Gap Analysis - What Still Needs Seeding

### High Priority (Visible Features)
- [ ] Homebound services (events/programs) - homebound.py model exists
- [ ] Makerspace equipment/bookings - makerspace.py model exists
- [ ] Equipment rentals/tracking
- [ ] Room/space bookings
- [ ] SMS templates/messages - sms.py model exists
- [ ] Print notices/receipts

### Medium Priority (Feature Complete)
- [ ] Content flags/moderation items
- [ ] Review responses/management
- [ ] Link health monitoring data
- [ ] Weeding/deaccessioning records
- [ ] Lost/damaged item tracking
- [ ] Fine system data
- [ ] Social sharing templates
- [ ] Patron communication templates

### Low Priority (Admin/Settings)
- [ ] CIPA compliance records
- [ ] State compliance data
- [ ] Strategic planning documents
- [ ] Overdrive integration settings
- [ ] Cataloging workflows
- [ ] Notification templates
- [ ] Marketing materials/campaigns

## Recommendations

1. **Run Comprehensive Seeder First**
   ```bash
   python backend/scripts/seed_comprehensive.py
   ```
   This now includes Sports Cards & WNBA events!

2. **Run Feature-Specific Seeders as Needed**
   - For testing specific features, run their dedicated seeder
   - Most important: reading_programs, learning_paths, patron_courses

3. **Add Missing Seeders**
   - Would be useful: seed_homebound.py, seed_makerspace.py, seed_equipment.py
   - These features exist in code but have no seeding

4. **Consider Migration**
   - Many seed scripts use raw SQL via text()
   - Consider migrating to SQLAlchemy ORM for consistency
   - Update seed scripts to use proper category mapping (already fixed in seed_comprehensive.py)

## Event Categories Now Supported
- Business
- Makerspace
- Workshop
- Storytime
- Book Club
- Tech Class
- Community
- Reading
- **Sports Cards** ✅ (NEW)
- **WNBA** ✅ (NEW)
- Other

All events in seed_comprehensive.py are properly categorized and published!
