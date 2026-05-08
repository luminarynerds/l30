-- SPDX-FileCopyrightText: 2026 Luminary Nerds
-- SPDX-License-Identifier: AGPL-3.0-or-later
-- Phase 2: Users + notification_preferences
-- Default password for all seeded users: Staff@LSC2026!
-- ~221 users: 15 staff + 195 patrons + 8 children + 3 homebound

BEGIN;

ALTER SEQUENCE users_id_seq RESTART WITH 1;

-- Staff (IDs 1-15)
INSERT INTO users (id, email, password_hash, first_name, last_name, role, staff_role, is_active, patron_status, card_type, notice_preference, address_status, address_line1, city, state, zip_code, country, ui_mode, library_card, phone, home_branch_id, home_library_system_id, date_of_birth, language_preference, email_verified, track_reading_history, discreet_receipts, allow_staff_access_to_history, notification_frequency, totp_enabled, totp_setup_dismissals, recovery_email_verified, security_alert_new_login, security_alert_changes, onboarding_skipped, show_tooltips, show_feature_highlights, estate_followup_required, parental_consent_given, address_returned_mail_count, reading_minutes_owed, reading_minutes_logged, failed_login_attempts, room_reservation_no_show_count) VALUES
(1, 'marlene@l30.org', '$2b$12$nTt7W3tRHZhhcoeyOjYxlOvusQprdCsQZDuxcWGn7fZ/dMWoicTJK', 'Marlene', 'Weldon', 'super_admin', 'director', true, 'active', 'staff', 'email', 'valid', '142 Main St', 'Little Schitt Creek', 'OH', '43701', 'US', 'standard', 'LSCPL-00001', '740-555-0101', 1, 1, '1985-03-12', 'en', true, true, false, true, 'daily', false, 0, false, true, true, true, false, false, false, false, 0, 0, 0, 0, 0),
(2, 'stevie.leigh@littleschitt.com', '$2b$12$nTt7W3tRHZhhcoeyOjYxlOvusQprdCsQZDuxcWGn7fZ/dMWoicTJK', 'Stevie', 'Leigh', 'admin', 'assistant_director', true, 'active', 'staff', 'email', 'valid', '88 Oak Ave', 'Little Schitt Creek', 'OH', '43701', 'US', 'standard', 'LSCPL-00002', '740-555-0102', 1, 1, '1978-07-22', 'en', true, true, false, true, 'daily', false, 0, false, true, true, true, false, false, false, false, 0, 0, 0, 0, 0),
(3, 'david.brooks@littleschitt.com', '$2b$12$nTt7W3tRHZhhcoeyOjYxlOvusQprdCsQZDuxcWGn7fZ/dMWoicTJK', 'David', 'Brooks', 'admin', 'head_circulation', true, 'active', 'staff', 'email', 'valid', '215 Elm Dr', 'Little Schitt Creek', 'OH', '43701', 'US', 'standard', 'LSCPL-00003', '740-555-0103', 1, 1, '1982-11-05', 'en', true, true, false, true, 'daily', false, 0, false, true, true, true, false, false, false, false, 0, 0, 0, 0, 0),
(4, 'lisa.patel@littleschitt.com', '$2b$12$nTt7W3tRHZhhcoeyOjYxlOvusQprdCsQZDuxcWGn7fZ/dMWoicTJK', 'Lisa', 'Patel', 'admin', 'head_tech_services', true, 'active', 'staff', 'email', 'valid', '47 Maple Ln', 'Little Schitt Creek', 'OH', '43701', 'US', 'standard', 'LSCPL-00004', '740-555-0104', 1, 1, '1980-04-18', 'en', true, true, false, true, 'daily', false, 0, false, true, true, true, false, false, false, false, 0, 0, 0, 0, 0),
(5, 'janet.ruiz@littleschitt.com', '$2b$12$nTt7W3tRHZhhcoeyOjYxlOvusQprdCsQZDuxcWGn7fZ/dMWoicTJK', 'Janet', 'Ruiz', 'staff', 'reference_librarian', true, 'active', 'staff', 'email', 'valid', '331 Church St', 'Little Schitt Creek', 'OH', '43701', 'US', 'standard', 'LSCPL-00005', '740-555-0105', 1, 1, '1975-09-30', 'en', true, true, false, true, 'daily', false, 0, false, true, true, true, false, false, false, false, 0, 0, 0, 0, 0),
(6, 'tom.nguyen@littleschitt.com', '$2b$12$nTt7W3tRHZhhcoeyOjYxlOvusQprdCsQZDuxcWGn7fZ/dMWoicTJK', 'Tom', 'Nguyen', 'staff', 'reference_librarian', true, 'active', 'staff', 'email', 'valid', '19 Walnut St', 'Little Schitt Creek', 'OH', '43701', 'US', 'standard', 'LSCPL-00006', '740-555-0106', 1, 1, '1988-01-14', 'en', true, true, false, true, 'daily', false, 0, false, true, true, true, false, false, false, false, 0, 0, 0, 0, 0),
(7, 'betty.wright@littleschitt.com', '$2b$12$nTt7W3tRHZhhcoeyOjYxlOvusQprdCsQZDuxcWGn7fZ/dMWoicTJK', 'Betty', 'Wright', 'staff', 'circulation', true, 'active', 'staff', 'email', 'valid', '502 Mill Rd', 'Little Schitt Creek', 'OH', '43701', 'US', 'standard', 'LSCPL-00007', '740-555-0107', 1, 1, '1970-06-08', 'en', true, true, false, true, 'daily', false, 0, false, true, true, true, false, false, false, false, 0, 0, 0, 0, 0),
(8, 'carlos.garcia@littleschitt.com', '$2b$12$nTt7W3tRHZhhcoeyOjYxlOvusQprdCsQZDuxcWGn7fZ/dMWoicTJK', 'Carlos', 'Garcia', 'staff', 'circulation', true, 'active', 'staff', 'email', 'valid', '77 State Route 16', 'Little Schitt Creek', 'OH', '43701', 'US', 'standard', 'LSCPL-00008', '740-555-0108', 1, 1, '1992-12-03', 'en', true, true, false, true, 'daily', false, 0, false, true, true, true, false, false, false, false, 0, 0, 0, 0, 0),
(9, 'rachel.kim@littleschitt.com', '$2b$12$nTt7W3tRHZhhcoeyOjYxlOvusQprdCsQZDuxcWGn7fZ/dMWoicTJK', 'Rachel', 'Kim', 'staff', 'childrens_librarian', true, 'active', 'staff', 'email', 'valid', '160 Cherry Ln', 'Little Schitt Creek', 'OH', '43701', 'US', 'standard', 'LSCPL-00009', '740-555-0109', 1, 1, '1986-08-25', 'en', true, true, false, true, 'daily', false, 0, false, true, true, true, false, false, false, false, 0, 0, 0, 0, 0),
(10, 'marcus.jackson@littleschitt.com', '$2b$12$nTt7W3tRHZhhcoeyOjYxlOvusQprdCsQZDuxcWGn7fZ/dMWoicTJK', 'Marcus', 'Jackson', 'staff', 'teen_librarian', true, 'active', 'staff', 'email', 'valid', '412 County Rd 12', 'Little Schitt Creek', 'OH', '43701', 'US', 'standard', 'LSCPL-00010', '740-555-0110', 1, 1, '1990-05-17', 'en', true, true, false, true, 'daily', false, 0, false, true, true, true, false, false, false, false, 0, 0, 0, 0, 0),
(11, 'kevin.murphy@littleschitt.com', '$2b$12$nTt7W3tRHZhhcoeyOjYxlOvusQprdCsQZDuxcWGn7fZ/dMWoicTJK', 'Kevin', 'Murphy', 'staff', 'it_systems', true, 'active', 'staff', 'email', 'valid', '28 Birch Ct', 'Little Schitt Creek', 'OH', '43701', 'US', 'standard', 'LSCPL-00011', '740-555-0111', 1, 1, '1987-10-21', 'en', true, true, false, true, 'daily', false, 0, false, true, true, true, false, false, false, false, 0, 0, 0, 0, 0),
(12, 'ashley.taylor@littleschitt.com', '$2b$12$nTt7W3tRHZhhcoeyOjYxlOvusQprdCsQZDuxcWGn7fZ/dMWoicTJK', 'Ashley', 'Taylor', 'staff', 'page', true, 'active', 'staff', 'email', 'valid', '95 Pine St', 'Little Schitt Creek', 'OH', '43701', 'US', 'standard', 'LSCPL-00012', '740-555-0112', 1, 1, '2004-02-28', 'en', true, false, false, true, 'weekly', false, 0, false, false, false, true, false, false, false, false, 0, 0, 0, 0, 0),
(13, 'jordan.hall@littleschitt.com', '$2b$12$nTt7W3tRHZhhcoeyOjYxlOvusQprdCsQZDuxcWGn7fZ/dMWoicTJK', 'Jordan', 'Hall', 'staff', 'page', true, 'active', 'staff', 'email', 'valid', '63 Hickory Dr', 'Little Schitt Creek', 'OH', '43701', 'US', 'standard', 'LSCPL-00013', '740-555-0113', 1, 1, '2005-06-10', 'en', true, false, false, true, 'weekly', false, 0, false, false, false, true, false, false, false, false, 0, 0, 0, 0, 0),
(14, 'frank.kovacs@littleschitt.com', '$2b$12$nTt7W3tRHZhhcoeyOjYxlOvusQprdCsQZDuxcWGn7fZ/dMWoicTJK', 'Frank', 'Kovacs', 'bookmobile', 'bookmobile_driver', true, 'active', 'staff', 'email', 'valid', '740 County Rd 8', 'Little Schitt Creek', 'OH', '43701', 'US', 'standard', 'LSCPL-00014', '740-555-0114', 2, 1, '1972-03-19', 'en', true, true, false, true, 'daily', false, 0, false, true, true, true, false, false, false, false, 0, 0, 0, 0, 0),
(15, 'diana.osei@littleschitt.com', '$2b$12$nTt7W3tRHZhhcoeyOjYxlOvusQprdCsQZDuxcWGn7fZ/dMWoicTJK', 'Diana', 'Osei', 'staff', 'outreach_coordinator', true, 'active', 'staff', 'email', 'valid', '108 Sycamore Ave', 'Little Schitt Creek', 'OH', '43701', 'US', 'standard', 'LSCPL-00015', '740-555-0115', 1, 1, '1983-12-01', 'en', true, true, false, true, 'daily', false, 0, false, true, true, true, false, false, false, false, 0, 0, 0, 0, 0);

-- Patrons (IDs 16-210) -- 195 adult patrons
INSERT INTO users (id, email, password_hash, first_name, last_name, role, is_active, patron_status, card_type, notice_preference, address_status, address_line1, city, state, zip_code, country, ui_mode, library_card, phone, home_branch_id, home_library_system_id, date_of_birth, language_preference, email_verified, track_reading_history, discreet_receipts, allow_staff_access_to_history, notification_frequency, totp_enabled, totp_setup_dismissals, recovery_email_verified, security_alert_new_login, security_alert_changes, onboarding_skipped, show_tooltips, show_feature_highlights, estate_followup_required, parental_consent_given, address_returned_mail_count, reading_minutes_owed, reading_minutes_logged, failed_login_attempts, room_reservation_no_show_count) VALUES
(16, 'margaret.hoffman@gmail.com', '$2b$12$nTt7W3tRHZhhcoeyOjYxlOvusQprdCsQZDuxcWGn7fZ/dMWoicTJK', 'Margaret', 'Hoffman', 'patron', true, 'active', 'standard', 'email', 'valid', '12 Main St', 'Little Schitt Creek', 'OH', '43701', 'US', 'standard', 'LSCPL-10001', '740-555-1001', 1, 1, '1952-04-10', 'en', true, true, false, false, 'weekly', false, 0, false, false, false, false, true, true, false, false, 0, 0, 0, 0, 0),
(17, 'robert.schneider@yahoo.com', '$2b$12$nTt7W3tRHZhhcoeyOjYxlOvusQprdCsQZDuxcWGn7fZ/dMWoicTJK', 'Robert', 'Schneider', 'patron', true, 'active', 'standard', 'email', 'valid', '45 Oak Ave', 'Little Schitt Creek', 'OH', '43701', 'US', 'standard', 'LSCPL-10002', '740-555-1002', 1, 1, '1968-09-23', 'en', true, true, false, false, 'weekly', false, 0, false, false, false, false, true, true, false, false, 0, 0, 0, 0, 0),
(18, 'patricia.weber@gmail.com', '$2b$12$nTt7W3tRHZhhcoeyOjYxlOvusQprdCsQZDuxcWGn7fZ/dMWoicTJK', 'Patricia', 'Weber', 'patron', true, 'active', 'standard', 'sms', 'valid', '78 Elm Dr', 'Little Schitt Creek', 'OH', '43701', 'US', 'standard', 'LSCPL-10003', '740-555-1003', 1, 1, '1975-01-15', 'en', true, true, false, false, 'weekly', false, 0, false, false, false, false, true, true, false, false, 0, 0, 0, 0, 0),
(19, 'james.kowalski@hotmail.com', '$2b$12$nTt7W3tRHZhhcoeyOjYxlOvusQprdCsQZDuxcWGn7fZ/dMWoicTJK', 'James', 'Kowalski', 'patron', true, 'active', 'standard', 'email', 'valid', '201 Maple Ln', 'Little Schitt Creek', 'OH', '43701', 'US', 'standard', 'LSCPL-10004', '740-555-1004', 1, 1, '1960-11-30', 'en', true, false, false, false, 'weekly', false, 0, false, false, false, false, true, true, false, false, 0, 0, 0, 0, 0),
(20, 'linda.martinez@gmail.com', '$2b$12$nTt7W3tRHZhhcoeyOjYxlOvusQprdCsQZDuxcWGn7fZ/dMWoicTJK', 'Linda', 'Martinez', 'patron', true, 'active', 'standard', 'email', 'valid', '56 Church St', 'Little Schitt Creek', 'OH', '43701', 'US', 'standard', 'LSCPL-10005', '740-555-1005', 1, 1, '1983-05-20', 'es', true, true, false, false, 'daily', false, 0, false, false, false, false, true, true, false, false, 0, 0, 0, 0, 0),
(21, 'william.thompson@yahoo.com', '$2b$12$nTt7W3tRHZhhcoeyOjYxlOvusQprdCsQZDuxcWGn7fZ/dMWoicTJK', 'William', 'Thompson', 'patron', true, 'active', 'standard', 'print', 'valid', '330 Mill Rd', 'Little Schitt Creek', 'OH', '43701', 'US', 'standard', 'LSCPL-10006', '740-555-1006', 1, 1, '1945-08-02', 'en', false, false, false, false, 'weekly', false, 0, false, false, false, false, true, true, false, false, 0, 0, 0, 0, 0),
(22, 'susan.abadi@gmail.com', '$2b$12$nTt7W3tRHZhhcoeyOjYxlOvusQprdCsQZDuxcWGn7fZ/dMWoicTJK', 'Susan', 'Abadi', 'patron', true, 'active', 'standard', 'email', 'valid', '15 County Rd 12', 'Little Schitt Creek', 'OH', '43701', 'US', 'standard', 'LSCPL-10007', '740-555-1007', 1, 1, '1990-02-14', 'en', true, true, false, false, 'weekly', false, 0, false, false, false, false, true, true, false, false, 0, 0, 0, 0, 0),
(23, 'michael.wong@gmail.com', '$2b$12$nTt7W3tRHZhhcoeyOjYxlOvusQprdCsQZDuxcWGn7fZ/dMWoicTJK', 'Michael', 'Wong', 'patron', true, 'active', 'standard', 'email', 'valid', '422 State Route 16', 'Little Schitt Creek', 'OH', '43701', 'US', 'standard', 'LSCPL-10008', '740-555-1008', 1, 1, '1987-06-11', 'en', true, true, false, false, 'weekly', false, 0, false, false, false, false, true, true, false, false, 0, 0, 0, 0, 0),
(24, 'dorothy.baker@yahoo.com', '$2b$12$nTt7W3tRHZhhcoeyOjYxlOvusQprdCsQZDuxcWGn7fZ/dMWoicTJK', 'Dorothy', 'Baker', 'patron', true, 'active', 'standard', 'print', 'valid', '67 Walnut St', 'Little Schitt Creek', 'OH', '43701', 'US', 'standard', 'LSCPL-10009', '740-555-1009', 1, 1, '1948-12-25', 'en', false, false, false, false, 'weekly', false, 0, false, false, false, false, true, true, false, false, 0, 0, 0, 0, 0),
(25, 'charles.reed@gmail.com', '$2b$12$nTt7W3tRHZhhcoeyOjYxlOvusQprdCsQZDuxcWGn7fZ/dMWoicTJK', 'Charles', 'Reed', 'patron', true, 'active', 'standard', 'email', 'valid', '89 Cherry Ln', 'Little Schitt Creek', 'OH', '43701', 'US', 'standard', 'LSCPL-10010', '740-555-1010', 1, 1, '1971-07-04', 'en', true, true, false, false, 'weekly', false, 0, false, false, false, false, true, true, false, false, 0, 0, 0, 0, 0);

-- Generate remaining patrons (IDs 26-210) via generate_series
-- Using a pattern to create diverse names
INSERT INTO users (id, email, password_hash, first_name, last_name, role, is_active, patron_status, card_type, notice_preference, address_status, address_line1, city, state, zip_code, country, ui_mode, library_card, phone, home_branch_id, home_library_system_id, email_verified, track_reading_history, discreet_receipts, allow_staff_access_to_history, notification_frequency, totp_enabled, totp_setup_dismissals, recovery_email_verified, security_alert_new_login, security_alert_changes, onboarding_skipped, show_tooltips, show_feature_highlights, estate_followup_required, parental_consent_given, address_returned_mail_count, reading_minutes_owed, reading_minutes_logged, failed_login_attempts, room_reservation_no_show_count)
SELECT
  s.id,
  'patron' || s.id || '@example.com',
  '$2b$12$nTt7W3tRHZhhcoeyOjYxlOvusQprdCsQZDuxcWGn7fZ/dMWoicTJK',
  (ARRAY['Emma','Noah','Olivia','Liam','Ava','Lucas','Sophia','Mason','Isabella','Ethan','Mia','Logan','Charlotte','Aiden','Amelia','Jackson','Harper','Sebastian','Evelyn','Mateo','Abigail','Henry','Emily','Alexander','Ella','Daniel','Elizabeth','Michael','Sofia','Benjamin','Avery','William','Scarlett','James','Victoria','Oliver','Grace','Theodore','Chloe','Elijah','Penelope','Samuel','Riley','Joseph','Layla','John','Zoey','David','Nora','Matthew','Lily','Luke','Eleanor','Andrew','Hannah','Gabriel','Addison','Anthony','Aubrey','Isaac','Stella','Dylan','Natalie','Leo','Zoe','Jaxon','Leah','Asher','Hazel','Christopher','Violet','Josiah','Aurora','Caleb','Savannah','Robert','Audrey','Thomas','Brooklyn','Nathan','Claire','Ryan','Lucy','Adrian','Anna','Miles','Paisley','Ezra','Skylar','Nolan','Genesis','Aaron','Madelyn','Jeremiah','Kennedy','Easton','Kinsley','Colton','Maya','Cameron','Willow','Carson','Naomi','Maverick','Aaliyah','Roman','Elena','Kai','Sarah','Elias','Ariana','Wesley','Allison','Axel','Gabriella','Ian','Alice','Braxton','Madeline','Jose','Cora','Justin','Ruby','Xavier','Eva','Jason','Serenity','Brandon','Autumn','Kevin','Adeline','Zachary','Hailey','Tyler','Gianna','Austin','Valentina','Christian','Isla','Landon','Eliana','Jonathan','Quinn','Cooper','Nevaeh','Dominic','Ivy','Hunter','Sadie','Lincoln','Piper','Connor','Lydia','Nicholas','Alexa','Luca','Josephine','Greyson','Emilia','Max','Clara','Owen','Vivian','Angel','Reagan','Ryder','Mackenzie','Brayden','Arianna','Jordan','Rylee','Tristan','Luna','Luis','Jasmine','Cole','Brielle','Declan','Maria','Silas','Emery','Vincent','Lila','Damian','Amy','Grayson','Phoebe','Everett','Rose','Harrison','Melody','Sawyer','Iris','Grant','Dana','Marco','June','Diego','Tessa','Tucker','Jade','Gage','Nina','Reid','Paige','River','Brooke','Finn','Catherine','Drew','Hope'])[(s.id - 25) % 200 + 1],
  (ARRAY['Smith','Johnson','Williams','Brown','Jones','Garcia','Miller','Davis','Rodriguez','Martinez','Hernandez','Lopez','Gonzalez','Wilson','Anderson','Thomas','Taylor','Moore','Jackson','Martin','Lee','Perez','Thompson','White','Harris','Sanchez','Clark','Ramirez','Lewis','Robinson','Walker','Young','Allen','King','Wright','Scott','Torres','Nguyen','Hill','Flores','Green','Adams','Nelson','Baker','Hall','Rivera','Campbell','Mitchell','Carter','Roberts','Gomez','Phillips','Evans','Turner','Diaz','Parker','Cruz','Edwards','Collins','Reyes','Stewart','Morris','Morales','Murphy','Cook','Rogers','Gutierrez','Ortiz','Morgan','Cooper','Peterson','Bailey','Reed','Kelly','Howard','Ramos','Kim','Cox','Ward','Richardson','Watson','Brooks','Chavez','Wood','James','Bennett','Gray','Mendoza','Ruiz','Hughes','Price','Alvarez','Castillo','Sanders','Patel','Myers','Long','Ross','Foster','Jimenez','Powell','Jenkins','Perry','Russell','Sullivan','Bell','Coleman','Butler','Henderson','Barnes','Gonzales','Fisher','Vasquez','Simmons','Graham','Murray','Ford','Castro','Chen','Webb','Cho','Walsh','Hunt','Hoffman','Black','Burns','Wells','Soto','Schmidt','Burke','Wolf','Schneider','Weber','Keller','Mann','Wagner','Schwartz','Fischer','Meyer','Braun','Bauer','Otto','Hartmann','Klein','Richter','Lehmann','Zimmermann','Kruger','Werner','Lange','Muller','Peters','Koch','Becker','Schulz','Abbas','Ali','Hassan','Ahmed','Singh','Patel','Kumar','Shah','Gupta','Das','Khan','Osei','Mensah','Boateng','Asante','Kofi','Ama','Kwame','Adjei','Owusu','Manu','Tanaka','Yamamoto','Sato','Suzuki','Watanabe','Ito','Nakamura','Kobayashi','Kato','Takahashi','Li','Wang','Zhang','Liu','Yang','Huang','Zhao','Wu','Zhou','Sun'])[(s.id - 25) % 200 + 1],
  'patron',
  CASE WHEN s.id IN (198, 199, 200) THEN false ELSE true END,
  (CASE WHEN s.id = 198 THEN 'suspended' WHEN s.id = 199 THEN 'suspended' WHEN s.id = 200 THEN 'blocked' ELSE 'active' END)::patronstatus,
  'standard',
  (ARRAY['email','email','email','email','sms','sms','print','email','email','email'])[(s.id % 10) + 1]::noticepreference,
  'valid'::addressstatus,
  (s.id - 15) || ' ' || (ARRAY['Main St','Oak Ave','Elm Dr','Maple Ln','Church St','Mill Rd','County Rd 12','State Route 16','Walnut St','Cherry Ln','Pine St','Hickory Dr','Birch Ct','Sycamore Ave','Cedar Rd','Poplar Way','Ash St','Spruce Ln','Willow Dr','Beech Ave'])[(s.id % 20) + 1],
  CASE WHEN s.id % 5 = 0 THEN 'Thornville' WHEN s.id % 7 = 0 THEN 'Zanesville' ELSE 'Little Schitt Creek' END,
  'OH',
  CASE WHEN s.id % 5 = 0 THEN '43076' WHEN s.id % 7 = 0 THEN '43701' ELSE '43701' END,
  'US',
  'standard',
  'LSCPL-' || LPAD((10000 + s.id)::text, 5, '0'),
  '740-555-' || LPAD((2000 + s.id)::text, 4, '0'),
  CASE WHEN s.id % 8 = 0 THEN 2 ELSE 1 END,
  1,
  true,
  CASE WHEN s.id % 3 = 0 THEN true ELSE false END,
  false,
  false,
  'weekly',
  false, 0, false, false, false, false, true, true, false, false, 0,
  CASE WHEN s.id % 15 = 0 THEN 30 ELSE 0 END,
  CASE WHEN s.id % 5 = 0 THEN (s.id * 7) % 300 ELSE 0 END,
  0, 0
FROM generate_series(26, 210) AS s(id);

-- Children (IDs 211-218)
INSERT INTO users (id, email, password_hash, first_name, last_name, role, is_active, patron_status, card_type, notice_preference, address_status, address_line1, city, state, zip_code, country, ui_mode, library_card, phone, home_branch_id, home_library_system_id, date_of_birth, parent_guardian_id, parental_consent_given, parental_consent_date, language_preference, email_verified, track_reading_history, discreet_receipts, allow_staff_access_to_history, notification_frequency, totp_enabled, totp_setup_dismissals, recovery_email_verified, security_alert_new_login, security_alert_changes, onboarding_skipped, show_tooltips, show_feature_highlights, estate_followup_required, address_returned_mail_count, reading_minutes_owed, reading_minutes_logged, failed_login_attempts, room_reservation_no_show_count) VALUES
(211, 'emma.hoffman@family.example.com', '$2b$12$nTt7W3tRHZhhcoeyOjYxlOvusQprdCsQZDuxcWGn7fZ/dMWoicTJK', 'Emma', 'Hoffman', 'child', true, 'active', 'juvenile', 'none', 'valid', '12 Main St', 'Little Schitt Creek', 'OH', '43701', 'US', 'standard', 'LSCPL-20001', null, 1, 1, '2017-03-15', 16, true, '2024-01-10 10:00:00+00', 'en', false, true, false, true, 'none', false, 0, false, false, false, true, true, true, false, 0, 0, 120, 0, 0),
(212, 'tyler.hoffman@family.example.com', '$2b$12$nTt7W3tRHZhhcoeyOjYxlOvusQprdCsQZDuxcWGn7fZ/dMWoicTJK', 'Tyler', 'Hoffman', 'child', true, 'active', 'juvenile', 'none', 'valid', '12 Main St', 'Little Schitt Creek', 'OH', '43701', 'US', 'standard', 'LSCPL-20002', null, 1, 1, '2014-08-22', 16, true, '2024-01-10 10:00:00+00', 'en', false, true, false, true, 'none', false, 0, false, false, false, true, true, true, false, 0, 0, 240, 0, 0),
(213, 'sofia.martinez@family.example.com', '$2b$12$nTt7W3tRHZhhcoeyOjYxlOvusQprdCsQZDuxcWGn7fZ/dMWoicTJK', 'Sofia', 'Martinez', 'child', true, 'active', 'juvenile', 'none', 'valid', '56 Church St', 'Little Schitt Creek', 'OH', '43701', 'US', 'standard', 'LSCPL-20003', null, 1, 1, '2018-11-05', 20, true, '2024-02-15 10:00:00+00', 'es', false, true, false, true, 'none', false, 0, false, false, false, true, true, true, false, 0, 0, 90, 0, 0),
(214, 'lucas.martinez@family.example.com', '$2b$12$nTt7W3tRHZhhcoeyOjYxlOvusQprdCsQZDuxcWGn7fZ/dMWoicTJK', 'Lucas', 'Martinez', 'child', true, 'active', 'juvenile', 'none', 'valid', '56 Church St', 'Little Schitt Creek', 'OH', '43701', 'US', 'standard', 'LSCPL-20004', null, 1, 1, '2016-06-18', 20, true, '2024-02-15 10:00:00+00', 'es', false, true, false, true, 'none', false, 0, false, false, false, true, true, true, false, 0, 0, 180, 0, 0),
(215, 'lily.wong@family.example.com', '$2b$12$nTt7W3tRHZhhcoeyOjYxlOvusQprdCsQZDuxcWGn7fZ/dMWoicTJK', 'Lily', 'Wong', 'child', true, 'active', 'juvenile', 'none', 'valid', '422 State Route 16', 'Little Schitt Creek', 'OH', '43701', 'US', 'standard', 'LSCPL-20005', null, 1, 1, '2019-01-30', 23, true, '2024-03-01 10:00:00+00', 'en', false, true, false, true, 'none', false, 0, false, false, false, true, true, true, false, 0, 0, 60, 0, 0),
(216, 'noah.reed@family.example.com', '$2b$12$nTt7W3tRHZhhcoeyOjYxlOvusQprdCsQZDuxcWGn7fZ/dMWoicTJK', 'Noah', 'Reed', 'child', true, 'active', 'juvenile', 'none', 'valid', '89 Cherry Ln', 'Little Schitt Creek', 'OH', '43701', 'US', 'standard', 'LSCPL-20006', null, 1, 1, '2015-09-12', 25, true, '2024-01-20 10:00:00+00', 'en', false, true, false, true, 'none', false, 0, false, false, false, true, true, true, false, 0, 0, 300, 0, 0),
(217, 'mia.schneider@family.example.com', '$2b$12$nTt7W3tRHZhhcoeyOjYxlOvusQprdCsQZDuxcWGn7fZ/dMWoicTJK', 'Mia', 'Schneider', 'child', true, 'active', 'juvenile', 'none', 'valid', '45 Oak Ave', 'Little Schitt Creek', 'OH', '43701', 'US', 'standard', 'LSCPL-20007', null, 1, 1, '2020-04-08', 17, true, '2024-04-01 10:00:00+00', 'en', false, true, false, true, 'none', false, 0, false, false, false, true, true, true, false, 0, 0, 45, 0, 0),
(218, 'aiden.baker@family.example.com', '$2b$12$nTt7W3tRHZhhcoeyOjYxlOvusQprdCsQZDuxcWGn7fZ/dMWoicTJK', 'Aiden', 'Baker', 'child', true, 'active', 'juvenile', 'none', 'valid', '67 Walnut St', 'Little Schitt Creek', 'OH', '43701', 'US', 'standard', 'LSCPL-20008', null, 1, 1, '2017-07-20', 24, true, '2024-02-28 10:00:00+00', 'en', false, true, false, true, 'none', false, 0, false, false, false, true, true, true, false, 0, 0, 150, 0, 0);

-- Homebound patrons (IDs 219-221)
INSERT INTO users (id, email, password_hash, first_name, last_name, role, is_active, patron_status, card_type, notice_preference, address_status, address_line1, city, state, zip_code, country, ui_mode, library_card, phone, home_branch_id, home_library_system_id, date_of_birth, language_preference, email_verified, track_reading_history, discreet_receipts, allow_staff_access_to_history, notification_frequency, totp_enabled, totp_setup_dismissals, recovery_email_verified, security_alert_new_login, security_alert_changes, onboarding_skipped, show_tooltips, show_feature_highlights, estate_followup_required, parental_consent_given, address_returned_mail_count, reading_minutes_owed, reading_minutes_logged, failed_login_attempts, room_reservation_no_show_count) VALUES
(219, 'edith.pruitt@gmail.com', '$2b$12$nTt7W3tRHZhhcoeyOjYxlOvusQprdCsQZDuxcWGn7fZ/dMWoicTJK', 'Edith', 'Pruitt', 'homebond', true, 'active', 'homebound', 'print', 'valid', '901 County Rd 5', 'Little Schitt Creek', 'OH', '43701', 'US', 'standard', 'LSCPL-30001', '740-555-3001', 1, 1, '1938-02-14', 'en', false, true, false, true, 'weekly', false, 0, false, false, false, true, true, true, false, false, 0, 0, 0, 0, 0),
(220, 'harold.estep@gmail.com', '$2b$12$nTt7W3tRHZhhcoeyOjYxlOvusQprdCsQZDuxcWGn7fZ/dMWoicTJK', 'Harold', 'Estep', 'homebond', true, 'active', 'homebound', 'print', 'valid', '44 Poplar Way', 'Little Schitt Creek', 'OH', '43701', 'US', 'standard', 'LSCPL-30002', '740-555-3002', 1, 1, '1935-10-08', 'en', false, true, false, true, 'weekly', false, 0, false, false, false, true, true, true, false, false, 0, 0, 0, 0, 0),
(221, 'ruth.adkins@gmail.com', '$2b$12$nTt7W3tRHZhhcoeyOjYxlOvusQprdCsQZDuxcWGn7fZ/dMWoicTJK', 'Ruth', 'Adkins', 'homebond', true, 'active', 'homebound', 'print', 'valid', '178 Beech Ave', 'Little Schitt Creek', 'OH', '43701', 'US', 'standard', 'LSCPL-30003', '740-555-3003', 1, 1, '1940-06-22', 'en', false, false, false, true, 'weekly', false, 0, false, false, false, true, true, true, false, false, 0, 0, 0, 0, 0);

-- Notification preferences -- all 51 NOT NULL columns
INSERT INTO notification_preferences (
  user_id,
  email_checkout_receipt, email_due_date_reminder, email_overdue_notice,
  email_hold_ready, email_hold_expiring, email_hold_cancelled, email_fine_notice,
  due_date_reminder_days, hold_expiring_reminder_days, overdue_notice_intervals,
  email_training_new_course, email_training_course_completed, email_training_milestone,
  email_training_certificate, email_training_streak_reminder, email_training_new_content,
  email_training_skill_assessment, email_training_weekly_digest, streak_reminder_days,
  sms_notifications_enabled, sms_phone_verified, sms_checkout_receipt, sms_due_date_reminder,
  sms_overdue_notice, sms_hold_ready, sms_hold_expiring, sms_hold_cancelled, sms_fine_notice,
  sms_event_reminder, sms_due_date_reminder_days, sms_event_reminder_hours,
  email_review_response,
  email_board_meeting_scheduled, email_board_agenda_published, email_board_vote_reminder,
  email_board_motion_updates, email_board_resolution_adopted, email_board_action_item_due,
  email_board_action_item_assigned, email_board_document_published,
  email_board_public_comment_received, email_board_comment_period_alerts,
  email_board_committee_appointment, email_board_committee_meeting,
  board_meeting_reminder_days, board_vote_reminder_hours, board_action_item_reminder_days,
  email_staff_daily_alert, staff_daily_alert_time, staff_daily_alert_days
)
SELECT
  u.id,
  true, true, true, true, true, false, true,
  3, 1, '[3, 7, 14]'::json,
  true, true, true, true, false, true, false, false,
  7,
  false, false, false, false, false, false, false, false, false, false,
  2, 24,
  true,
  false, false, false, false, false, false, false, false, false, false, false, false,
  3, 24, 3,
  false, '08:00', '[1,2,3,4,5]'::json
FROM users u;

-- Backfill branch manager
UPDATE branches SET branch_manager_id = 1 WHERE id = 1;
UPDATE branches SET branch_manager_id = 14 WHERE id = 2;
UPDATE regions SET manager_user_id = 1 WHERE id = 1;

SELECT setval('users_id_seq', (SELECT MAX(id) FROM users));

COMMIT;
