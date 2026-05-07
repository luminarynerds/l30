-- SPDX-FileCopyrightText: 2026 Luminary Nerds
-- SPDX-License-Identifier: AGPL-3.0-or-later
-- Phase 14: Legal clinics and legal resources
-- Demo data for a small Ohio public library (Muskingum County)

BEGIN;

-- Reset sequences
ALTER SEQUENCE legal_topics_id_seq RESTART WITH 1;
ALTER SEQUENCE legal_glossary_terms_id_seq RESTART WITH 1;
ALTER SEQUENCE legal_service_providers_id_seq RESTART WITH 1;
ALTER SEQUENCE legal_forms_id_seq RESTART WITH 1;
ALTER SEQUENCE legal_guides_id_seq RESTART WITH 1;
ALTER SEQUENCE court_locations_id_seq RESTART WITH 1;
ALTER SEQUENCE legal_clinics_id_seq RESTART WITH 1;
ALTER SEQUENCE legal_clinic_registrations_id_seq RESTART WITH 1;

-- Clean existing data (order matters for FK constraints)
DELETE FROM legal_clinic_registrations;
DELETE FROM legal_clinics;
DELETE FROM legal_guides;
DELETE FROM legal_forms;
DELETE FROM legal_service_providers;
DELETE FROM legal_glossary_terms;
DELETE FROM court_locations;
DELETE FROM legal_topics;


-- ============================================================
-- LEGAL TOPICS (5 rows)
-- ============================================================

INSERT INTO legal_topics (id, name, slug, description, display_order, icon, is_active, is_featured, keywords, created_by_id) VALUES
(1, 'Family Law', 'family-law',
 'Divorce, custody, child support, adoption, and domestic relations matters.',
 1, 'users', true, true,
 ARRAY['divorce', 'custody', 'child support', 'adoption', 'domestic relations'],
 1),
(2, 'Housing & Tenant Rights', 'housing-tenant-rights',
 'Eviction defense, landlord-tenant disputes, fair housing, and housing assistance.',
 2, 'home', true, true,
 ARRAY['eviction', 'landlord', 'tenant', 'housing', 'lease', 'rent'],
 1),
(3, 'Employment Law', 'employment-law',
 'Wage theft, wrongful termination, workplace discrimination, and unemployment benefits.',
 3, 'briefcase', true, false,
 ARRAY['wages', 'termination', 'discrimination', 'unemployment', 'workers comp'],
 1),
(4, 'Expungement & Record Sealing', 'expungement-record-sealing',
 'Clearing criminal records, record sealing eligibility, and Ohio expungement process.',
 4, 'shield', true, true,
 ARRAY['expungement', 'record sealing', 'criminal record', 'background check'],
 1),
(5, 'Consumer Rights', 'consumer-rights',
 'Debt collection, small claims court, predatory lending, and consumer protection.',
 5, 'dollar-sign', true, false,
 ARRAY['debt', 'small claims', 'collections', 'lending', 'consumer protection'],
 1);


-- ============================================================
-- LEGAL GLOSSARY TERMS (10 rows)
-- ============================================================

INSERT INTO legal_glossary_terms (id, term, slug, definition_simple, definition_standard, definition_legal, pronunciation, usage_example, is_active) VALUES
(1, 'Arraignment', 'arraignment',
 'Your first court appearance where the judge tells you what you are charged with and you say guilty or not guilty.',
 'A court proceeding in which a criminal defendant is formally advised of the charges and asked to enter a plea.',
 'The initial proceeding before the court wherein the accused is informed of the indictment or information and enters a plea thereto.',
 'uh-RAYN-ment',
 'At her arraignment, Maria pleaded not guilty to the misdemeanor charge.',
 true),
(2, 'Plaintiff', 'plaintiff',
 'The person who starts a lawsuit by filing a complaint against someone else.',
 'The party who initiates a civil lawsuit by filing a complaint with the court.',
 'The party who commences a civil action by filing a petition or complaint seeking judicial relief.',
 'PLAYN-tiff',
 'As the plaintiff in the small claims case, John had to prove the contractor failed to complete the work.',
 true),
(3, 'Expungement', 'expungement',
 'When a court erases a criminal record so it no longer shows up on background checks.',
 'A court-ordered process that seals or destroys criminal records, making them inaccessible to the general public.',
 'The judicial destruction or sealing of a criminal record pursuant to statutory authority, rendering it unavailable through state or federal repositories.',
 'ex-PUNJ-ment',
 'After completing all requirements, Daryl applied for expungement of his 10-year-old misdemeanor conviction.',
 true),
(4, 'Defendant', 'defendant',
 'The person being sued or accused of a crime.',
 'The party against whom a lawsuit is filed or who is accused in a criminal proceeding.',
 'The party against whom relief or recovery is sought in a civil action, or the accused in a criminal prosecution.',
 'dih-FEN-dunt',
 'The defendant was served with a copy of the complaint and had 28 days to file an answer.',
 true),
(5, 'Continuance', 'continuance',
 'When a court hearing is rescheduled to a later date.',
 'A postponement of a court proceeding to a future date, granted by the judge upon request of a party or on the court''s own motion.',
 'The adjournment or postponement of an action pending in court to a subsequent day of the same or another term.',
 'kun-TIN-yoo-uns',
 'The attorney requested a continuance because a key witness was unavailable.',
 true),
(6, 'Subpoena', 'subpoena',
 'An official court order that requires you to appear in court or provide documents.',
 'A legal document ordering a person to attend court as a witness or to produce documents for a legal proceeding.',
 'A writ commanding a person designated therein to appear at a specified time and place to testify or produce documentary evidence.',
 'suh-PEE-nuh',
 'The landlord received a subpoena requiring him to bring the lease agreement to the hearing.',
 true),
(7, 'Pro Se', 'pro-se',
 'Representing yourself in court without a lawyer.',
 'A Latin term meaning "for oneself." A person who represents themselves in court without an attorney.',
 'Appearing on one''s own behalf without the assistance of counsel; a party to an action who manages the case without an attorney of record.',
 'pro SAY',
 'Unable to afford an attorney, Sarah decided to file her small claims case pro se.',
 true),
(8, 'Affidavit', 'affidavit',
 'A written statement where you swear under oath that what you wrote is true.',
 'A written statement of facts confirmed by the oath of the person making it, used as evidence in court.',
 'A voluntary declaration of facts written down and sworn to by the affiant before an officer authorized to administer oaths.',
 'AF-ih-DAY-vit',
 'The court required Marcus to submit an affidavit describing his income and expenses for the fee waiver.',
 true),
(9, 'Statute of Limitations', 'statute-of-limitations',
 'The deadline for filing a lawsuit. After this time runs out, you can no longer sue.',
 'A law that sets a maximum time period within which legal proceedings must be initiated. After this period expires, the claim cannot be brought to court.',
 'A legislative enactment prescribing the period within which a specific legal action may be brought, serving as an affirmative defense to the claim.',
 'STATCH-oot of lim-ih-TAY-shunz',
 'The statute of limitations for a breach of contract claim in Ohio is generally 6 years.',
 true),
(10, 'Garnishment', 'garnishment',
 'When money is taken directly from your paycheck or bank account to pay a debt ordered by the court.',
 'A legal process whereby a creditor can collect what a debtor owes by reaching the debtor''s property (such as wages or bank accounts) held by a third party.',
 'A statutory proceeding whereby a creditor subjects to the payment of his claim property of the debtor in the hands of a third person (the garnishee).',
 'GAR-nish-ment',
 'After losing the lawsuit, Tom''s employer received a garnishment order to withhold 25% of his wages.',
 true);


-- ============================================================
-- LEGAL SERVICE PROVIDERS (3 rows)
-- ============================================================

INSERT INTO legal_service_providers (id, name, slug, provider_type, description, services, topic_ids, eligibility_criteria, income_limits, phone, email, website, address_line1, city, state, zip_code, languages_spoken, accepts_walkins, appointment_required, wheelchair_accessible, virtual_services, is_active, is_verified, verified_at, created_by_id) VALUES
(1, 'Southeastern Ohio Legal Services', 'southeastern-ohio-legal-services',
 'legal_aid'::providertype,
 'Free civil legal assistance for low-income residents in southeastern Ohio. Handles housing, family law, public benefits, and consumer cases.',
 '["Housing and eviction defense", "Family law and custody", "Public benefits appeals", "Consumer debt issues", "Expungement assistance"]'::jsonb,
 '[1, 2, 4, 5]'::jsonb,
 'Must meet federal poverty income guidelines. Priority given to seniors, veterans, and domestic violence survivors.',
 '200% of federal poverty level',
 '(740) 453-6882', 'intake@seols.org', 'https://www.seols.org',
 '964 East Main Street', 'Zanesville', 'Ohio', '43701',
 ARRAY['English', 'Spanish'], false, true, true, true,
 true, true, CURRENT_TIMESTAMP - INTERVAL '6 months', 1),

(2, 'Ohio Domestic Violence Network Hotline', 'ohio-dv-network-hotline',
 'hotline'::providertype,
 '24/7 confidential hotline providing safety planning, legal advocacy referrals, and shelter information for survivors of domestic violence.',
 '["24/7 crisis support", "Safety planning", "Legal advocacy referrals", "Shelter placement", "Protection order assistance"]'::jsonb,
 '[1]'::jsonb,
 'No income requirements. Available to anyone experiencing domestic violence, stalking, or dating violence.',
 NULL,
 '1-800-934-9840', NULL, 'https://www.odvn.org',
 NULL, NULL, 'Ohio', NULL,
 ARRAY['English', 'Spanish'], false, false, false, true,
 true, true, CURRENT_TIMESTAMP - INTERVAL '3 months', 1),

(3, 'Muskingum County Bar Association Lawyer Referral', 'muskingum-bar-referral',
 'bar_association'::providertype,
 'Lawyer referral service connecting residents with local attorneys. Initial 30-minute consultation available at reduced rate.',
 '["Lawyer referral service", "30-minute reduced-rate consultation", "Attorney directory", "Pro bono case placement"]'::jsonb,
 '[1, 2, 3, 4, 5]'::jsonb,
 'Open to all Muskingum County residents. Pro bono referrals available for qualifying low-income individuals.',
 NULL,
 '(740) 455-7111', 'referral@muskingumbar.org', 'https://www.muskingumbar.org',
 '205 North Fifth Street', 'Zanesville', 'Ohio', '43701',
 ARRAY['English'], true, false, true, false,
 true, true, CURRENT_TIMESTAMP - INTERVAL '1 year', 1);


-- ============================================================
-- COURT LOCATIONS (2 rows)
-- ============================================================

INSERT INTO court_locations (id, name, code, court_type, jurisdiction, address_line1, city, state, zip_code, phone, phone_clerk, website, general_hours, has_self_help_center, e_filing_available, parking_info, wheelchair_accessible, is_active, created_by_id) VALUES
(1, 'Muskingum County Court of Common Pleas', 'MUSK-CP',
 'superior'::courttype,
 'Muskingum County',
 '401 Main Street', 'Zanesville', 'Ohio', '43701',
 '(740) 455-7104', '(740) 455-7104',
 'https://www.muskingumcounty.org/common-pleas-court',
 '{"monday": "8:00 AM - 4:00 PM", "tuesday": "8:00 AM - 4:00 PM", "wednesday": "8:00 AM - 4:00 PM", "thursday": "8:00 AM - 4:00 PM", "friday": "8:00 AM - 4:00 PM"}'::jsonb,
 false, true,
 'Free parking available in the county lot behind the courthouse on South Fourth Street.',
 true, true, 1),

(2, 'Zanesville Municipal Court', 'ZAN-MC',
 'municipal'::courttype,
 'City of Zanesville',
 '332 South Street', 'Zanesville', 'Ohio', '43701',
 '(740) 455-0270', '(740) 455-0270',
 'https://www.zanesvillemunicipalcourt.org',
 '{"monday": "8:00 AM - 4:30 PM", "tuesday": "8:00 AM - 4:30 PM", "wednesday": "8:00 AM - 4:30 PM", "thursday": "8:00 AM - 4:30 PM", "friday": "8:00 AM - 4:30 PM"}'::jsonb,
 false, false,
 'Metered street parking. Free lot available on Market Street, one block east.',
 true, true, 1);


-- ============================================================
-- LEGAL FORMS (5 rows)
-- ============================================================

INSERT INTO legal_forms (id, title, form_number, topic_id, category, jurisdiction, court_type, description, when_to_use, plain_language_title, url, difficulty_level, estimated_completion_time, filing_fee, notarization_required, fillable_pdf, status, languages_available, created_by_id) VALUES
(1, 'Application for Change of Name (Adult)', 'PROB-21.0',
 1, 'Name Change', 'Ohio', 'probate',
 'Application to legally change your name through the Probate Court. Requires hearing and publication.',
 'Use this form if you are an adult who wants to legally change your first, middle, or last name in Ohio.',
 'Change Your Name',
 'https://www.supremecourt.ohio.gov/JCS/CFC/DRForms/probate/21.0.pdf',
 'moderate'::formdifficulty, 45, 100.00, false, true,
 'active'::formstatus,
 ARRAY['English'], 1),

(2, 'Complaint - Small Claims', 'SC-CIV-01',
 5, 'Small Claims', 'Ohio', 'small_claims',
 'Form to initiate a small claims case for disputes involving $6,000 or less.',
 'Use this form to sue someone in small claims court for money owed, property damage, or breach of contract up to $6,000.',
 'Sue Someone in Small Claims Court',
 'https://www.supremecourt.ohio.gov/JCS/CFC/SCForms/SCComplaint.pdf',
 'easy'::formdifficulty, 30, 55.00, false, true,
 'active'::formstatus,
 ARRAY['English', 'Spanish'], 1),

(3, 'Answer to Eviction Complaint', 'EVC-ANS-01',
 2, 'Eviction Defense', 'Ohio', 'municipal',
 'Response form for tenants who have been served with an eviction complaint.',
 'Use this form if your landlord has filed an eviction case against you and you want to respond with your defenses.',
 'Respond to an Eviction',
 'https://www.supremecourt.ohio.gov/JCS/CFC/DRForms/eviction/answer.pdf',
 'moderate'::formdifficulty, 60, 0.00, false, true,
 'active'::formstatus,
 ARRAY['English', 'Spanish'], 1),

(4, 'Application to Seal Record of Conviction', 'CRA-SEAL-01',
 4, 'Expungement', 'Ohio', NULL,
 'Application to seal an eligible criminal conviction under Ohio Revised Code 2953.32.',
 'Use this form if you have a criminal conviction that is eligible for sealing and you want to apply to have it removed from public records.',
 'Seal Your Criminal Record',
 'https://www.supremecourt.ohio.gov/JCS/CFC/DRForms/criminal/sealConviction.pdf',
 'complex'::formdifficulty, 90, 50.00, false, true,
 'active'::formstatus,
 ARRAY['English'], 1),

(5, 'Fee Waiver Affidavit (Poverty Affidavit)', 'GEN-AFF-POV',
 NULL, 'General', 'Ohio', NULL,
 'Affidavit of indigency to request waiver of court filing fees for those who cannot afford them.',
 'Use this form if you cannot afford court filing fees and want to ask the court to waive them.',
 'Ask the Court to Waive Your Fees',
 'https://www.supremecourt.ohio.gov/JCS/CFC/DRForms/general/povertyAffidavit.pdf',
 'easy'::formdifficulty, 20, 0.00, true, true,
 'active'::formstatus,
 ARRAY['English', 'Spanish'], 1);


-- ============================================================
-- LEGAL GUIDES (3 rows)
-- ============================================================

INSERT INTO legal_guides (id, title, slug, topic_id, summary, content, reading_level, steps, when_need_lawyer, languages_available, is_published, is_featured, view_count, published_at, created_by_id) VALUES
(1, 'Know Your Rights: Ohio Tenant Guide', 'know-your-rights-ohio-tenant',
 2,
 'A plain-language guide to your rights as a renter in Ohio, including eviction protections, security deposits, and repair responsibilities.',
 'This guide covers the basics of Ohio landlord-tenant law. Ohio law (ORC Chapter 5321) provides tenants with specific rights regarding habitable living conditions, security deposit returns, eviction procedures, and protection against retaliation. Understanding these rights can help you advocate for yourself.',
 'high_school'::guidereadinglevel,
 '[{"step": 1, "title": "Understand your lease", "description": "Read your lease carefully. Ohio allows oral leases, but written leases provide more protection. Know your rent amount, due date, and lease term."},
   {"step": 2, "title": "Know repair responsibilities", "description": "Ohio landlords must maintain habitable conditions. Put repair requests in writing and keep copies. If repairs are not made, you may have options under ORC 5321.07."},
   {"step": 3, "title": "Security deposit rules", "description": "Landlords must return your security deposit within 30 days of move-out, minus legitimate deductions. They must provide an itemized list of any deductions."},
   {"step": 4, "title": "Eviction process", "description": "A landlord cannot evict you without going through the court. Self-help evictions (changing locks, removing belongings) are illegal in Ohio."},
   {"step": 5, "title": "Know your defenses", "description": "Common defenses include improper notice, retaliation, discrimination, and landlord failure to maintain the property."}]'::jsonb,
 'Consider consulting an attorney if you are facing eviction, your landlord is threatening you, you have been injured due to unsafe conditions, or you believe you are being discriminated against.',
 ARRAY['English'], true, true, 87,
 CURRENT_TIMESTAMP - INTERVAL '3 months', 1),

(2, 'Expungement in Ohio: Step-by-Step Guide', 'expungement-ohio-step-by-step',
 4,
 'How to determine if you are eligible to seal your criminal record in Ohio and walk through the application process.',
 'Ohio law allows certain criminal convictions to be sealed (expunged), making them invisible to most background checks. Eligibility depends on the type and number of convictions, the time elapsed, and whether all conditions of the sentence have been completed.',
 'high_school'::guidereadinglevel,
 '[{"step": 1, "title": "Check your eligibility", "description": "Ohio allows sealing of most misdemeanors and some felonies. Certain offenses (sex offenses, DUI, first/second degree felonies) cannot be sealed. Use the Ohio eligibility tool or consult with Legal Aid."},
   {"step": 2, "title": "Get your criminal record", "description": "Request your official criminal record from the Bureau of Criminal Investigation (BCI). Cost is $25 for a web check."},
   {"step": 3, "title": "Complete the application", "description": "Fill out the Application to Seal Record of Conviction form. Include your BCI report and a list of all convictions."},
   {"step": 4, "title": "File with the court", "description": "File the application in the court where you were convicted. Filing fee is $50. You can request a fee waiver if you cannot afford it."},
   {"step": 5, "title": "Attend the hearing", "description": "The court will schedule a hearing. The prosecutor may object. Be prepared to explain your rehabilitation and why sealing is in the interest of justice."}]'::jsonb,
 'Consider an attorney if you have multiple convictions, if the prosecutor objects, or if you are unsure about your eligibility.',
 ARRAY['English'], true, true, 143,
 CURRENT_TIMESTAMP - INTERVAL '2 months', 1),

(3, 'Small Claims Court in Ohio: A Practical Guide', 'small-claims-court-ohio',
 5,
 'How to file, prepare for, and present your case in Ohio small claims court for disputes up to $6,000.',
 'Ohio small claims court handles civil disputes for $6,000 or less. It is designed to be accessible to people without attorneys. Cases are heard by a magistrate and decisions are usually made the same day.',
 'middle_school'::guidereadinglevel,
 '[{"step": 1, "title": "Decide if small claims is right", "description": "Small claims court handles disputes up to $6,000. Common cases include unpaid debts, property damage, security deposit disputes, and breach of contract."},
   {"step": 2, "title": "Try to resolve it first", "description": "Send a demand letter to the other party before filing. Keep a copy. Many disputes settle without going to court."},
   {"step": 3, "title": "File your complaint", "description": "Go to the clerk of courts and file a small claims complaint. The filing fee is about $55. You can request a fee waiver."},
   {"step": 4, "title": "Prepare your evidence", "description": "Gather receipts, photos, contracts, text messages, and any written communication. Organize everything chronologically."},
   {"step": 5, "title": "Present your case", "description": "Arrive early, dress appropriately, and bring all evidence. Be brief and factual. The magistrate will ask questions and make a decision."}]'::jsonb,
 'You generally do not need a lawyer for small claims court, but consider one if the other party has an attorney or the case involves complex legal issues.',
 ARRAY['English', 'Spanish'], true, false, 62,
 CURRENT_TIMESTAMP - INTERVAL '1 month', 1);


-- ============================================================
-- LEGAL CLINICS (3 rows)
-- One past (completed), one upcoming (registration open), one scheduled
-- ============================================================

INSERT INTO legal_clinics (id, name, topic_id, description, provider_id, date, start_time, end_time, is_virtual, location, capacity, current_registrations, waitlist_capacity, current_waitlist, registration_required, registration_opens, registration_closes, status, eligibility_notes, what_to_bring, languages_available, interpreter_available, wheelchair_accessible, attorney_names, created_by_id) VALUES
(1, 'Free Legal Help Clinic - March', NULL,
 'Monthly walk-in legal clinic hosted by Southeastern Ohio Legal Services. Volunteer attorneys provide free 20-minute consultations on family law, housing, employment, and consumer issues. No appointment needed but registration recommended.',
 1,
 (CURRENT_DATE - INTERVAL '30 days')::date, '14:00', '17:00',
 false, 'Community Room A, Little Schitt Creek Public Library',
 12, 10, 5, 2, true,
 CURRENT_TIMESTAMP - INTERVAL '45 days',
 CURRENT_TIMESTAMP - INTERVAL '31 days',
 'completed'::clinicstatus,
 'Open to all Muskingum County residents. Bring ID if available but not required.',
 '["Photo ID (if available)", "Any court papers or letters you have received", "Lease, contract, or other relevant documents", "List of questions you want to ask"]'::jsonb,
 ARRAY['English', 'Spanish'], true, true,
 ARRAY['Jennifer Hartley, Esq.', 'David Chen, Esq.', 'Maria Gonzalez, Esq.'],
 2),

(2, 'Free Legal Help Clinic - April', NULL,
 'Monthly walk-in legal clinic hosted by Southeastern Ohio Legal Services. Volunteer attorneys provide free 20-minute consultations on family law, housing, employment, and consumer issues.',
 1,
 (CURRENT_DATE + INTERVAL '7 days')::date, '14:00', '17:00',
 false, 'Community Room A, Little Schitt Creek Public Library',
 12, 4, 5, 0, true,
 CURRENT_TIMESTAMP - INTERVAL '14 days',
 (CURRENT_DATE + INTERVAL '6 days')::date + TIME '17:00',
 'registration_open'::clinicstatus,
 'Open to all Muskingum County residents. Bring ID if available but not required.',
 '["Photo ID (if available)", "Any court papers or letters you have received", "Lease, contract, or other relevant documents", "List of questions you want to ask"]'::jsonb,
 ARRAY['English', 'Spanish'], true, true,
 ARRAY['Jennifer Hartley, Esq.', 'David Chen, Esq.'],
 2),

(3, 'Expungement Workshop', 4,
 'Special clinic focused on criminal record expungement. Attorneys from Southeastern Ohio Legal Services will review your eligibility and help you complete the application. BCI background checks available on-site for $25.',
 1,
 (CURRENT_DATE + INTERVAL '35 days')::date, '10:00', '14:00',
 false, 'Community Room A, Little Schitt Creek Public Library',
 20, 0, 10, 0, true,
 NULL, NULL,
 'scheduled'::clinicstatus,
 'Must be a Muskingum County resident with a criminal record you want to seal. Bring your BCI report if you have one.',
 '["Photo ID", "BCI background check (if you have one, otherwise $25 for on-site check)", "Court documents related to your conviction", "Proof of completed sentence/probation"]'::jsonb,
 ARRAY['English', 'Spanish'], true, true,
 NULL,
 2);


-- ============================================================
-- LEGAL CLINIC REGISTRATIONS (10 rows for past clinic, 4 for upcoming)
-- patron_id range: 16-210
-- ============================================================

INSERT INTO legal_clinic_registrations (id, clinic_id, patron_id, name, email, phone, preferred_contact, status, issue_description, confirmation_sent, reminder_sent, checked_in_at, follow_up_needed, feedback_rating, feedback_comments) VALUES
(1, 1, 22, 'Barbara Mitchell', 'bmitchell@email.com', '(740) 555-0134', 'email',
 'attended'::registrationstatus,
 'Landlord has not returned security deposit after 60 days.',
 true, true, CURRENT_TIMESTAMP - INTERVAL '30 days' + INTERVAL '14 hours 5 minutes',
 false, 5, 'Very helpful. The attorney explained exactly what letter to send to my landlord.'),

(2, 1, 35, 'James Thornton', 'jthornton@email.com', '(740) 555-0187', 'phone',
 'attended'::registrationstatus,
 'Need help understanding child custody modification process.',
 true, true, CURRENT_TIMESTAMP - INTERVAL '30 days' + INTERVAL '14 hours 12 minutes',
 true, 4, 'Good advice. Attorney recommended I file a motion and referred me to Legal Aid for help.'),

(3, 1, 48, 'Maria Santos', 'msantos@email.com', '(740) 555-0201', 'email',
 'attended'::registrationstatus,
 'Received wage garnishment notice, not sure if it is correct.',
 true, true, CURRENT_TIMESTAMP - INTERVAL '30 days' + INTERVAL '14 hours 20 minutes',
 false, 5, NULL),

(4, 1, 67, 'Robert Williams', NULL, '(740) 555-0223', 'phone',
 'attended'::registrationstatus,
 'Want to know if I can get a 15-year-old misdemeanor sealed.',
 true, true, CURRENT_TIMESTAMP - INTERVAL '30 days' + INTERVAL '14 hours 35 minutes',
 true, 5, 'Attorney said I am definitely eligible. Signed up for the expungement workshop.'),

(5, 1, 89, 'Linda Foster', 'lfoster@email.com', NULL, 'email',
 'attended'::registrationstatus,
 'Small claims question about a contractor who did not finish a job.',
 true, true, CURRENT_TIMESTAMP - INTERVAL '30 days' + INTERVAL '15 hours 2 minutes',
 false, 4, 'Helpful. Got advice on filing in small claims court.'),

(6, 1, 102, 'David Kowalski', 'dkowalski@email.com', '(740) 555-0256', 'email',
 'attended'::registrationstatus,
 'Divorce questions. Need to understand the process and costs.',
 true, true, CURRENT_TIMESTAMP - INTERVAL '30 days' + INTERVAL '15 hours 15 minutes',
 true, 4, NULL),

(7, 1, 118, 'Patricia Chen', 'pchen@email.com', '(740) 555-0278', 'email',
 'attended'::registrationstatus,
 'Employer owes me back wages. Quit 3 months ago and still have not been paid final check.',
 true, true, CURRENT_TIMESTAMP - INTERVAL '30 days' + INTERVAL '15 hours 30 minutes',
 false, 5, 'Excellent. Attorney helped me understand I can file a wage claim with the state.'),

(8, 1, 134, 'Thomas Greene', NULL, '(740) 555-0291', 'phone',
 'no_show'::registrationstatus,
 'Eviction notice questions.',
 true, true, NULL,
 false, NULL, NULL),

(9, 1, 156, 'Angela Reyes', 'areyes@email.com', '(740) 555-0312', 'email',
 'attended'::registrationstatus,
 'Need help with name change process after divorce.',
 true, true, CURRENT_TIMESTAMP - INTERVAL '30 days' + INTERVAL '16 hours 0 minutes',
 false, 5, 'Quick and easy. Attorney walked me through the form and the process.'),

(10, 1, 178, 'Kevin Murphy', 'kmurphy@email.com', '(740) 555-0334', 'email',
 'waitlisted'::registrationstatus,
 'Debt collector harassment - calling my workplace.',
 true, false, NULL,
 false, NULL, NULL);

-- 4 registrations for the upcoming April clinic (clinic #2)
INSERT INTO legal_clinic_registrations (id, clinic_id, patron_id, name, email, phone, preferred_contact, status, issue_description, confirmation_sent, reminder_sent) VALUES
(11, 2, 29, 'Sarah Johnson', 'sjohnson@email.com', '(740) 555-0145', 'email',
 'confirmed'::registrationstatus,
 'Need help with eviction response. Received 3-day notice.',
 true, false),
(12, 2, 53, 'Michael Reed', 'mreed@email.com', NULL, 'email',
 'confirmed'::registrationstatus,
 'Questions about expungement eligibility for two misdemeanors.',
 true, false),
(13, 2, 74, 'Denise Washington', NULL, '(740) 555-0267', 'phone',
 'confirmed'::registrationstatus,
 'Custody modification - ex-spouse moved out of state.',
 true, false),
(14, 2, 91, 'Carlos Mendez', 'cmendez@email.com', '(740) 555-0289', 'email',
 'confirmed'::registrationstatus,
 'Workplace discrimination question.',
 true, false);

COMMIT;
