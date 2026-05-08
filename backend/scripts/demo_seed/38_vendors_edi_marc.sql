-- SPDX-FileCopyrightText: 2026 Luminary Nerds
-- SPDX-License-Identifier: AGPL-3.0-or-later
-- Phase 38: Vendors, EDI profiles, purchase orders, EDI transactions, MARC batch jobs
-- Depends on: 02_users.sql (staff 1=Marlene Weldon, 4=Lisa Patel),
--             01_foundation.sql (organization_id=1),
--             03_catalog.sql (catalog_items 1-115),
--             funds (1=General, 2=Friends, 3=Grant)

BEGIN;

-- Reset sequences
ALTER SEQUENCE vendors_id_seq RESTART WITH 1;
ALTER SEQUENCE vendor_edi_profiles_id_seq RESTART WITH 1;
ALTER SEQUENCE purchase_orders_id_seq RESTART WITH 1;
ALTER SEQUENCE purchase_order_items_id_seq RESTART WITH 1;
ALTER SEQUENCE edi_transactions_id_seq RESTART WITH 1;
ALTER SEQUENCE edi_order_responses_id_seq RESTART WITH 1;
ALTER SEQUENCE edi_shipment_notices_id_seq RESTART WITH 1;
ALTER SEQUENCE edi_invoices_id_seq RESTART WITH 1;
ALTER SEQUENCE marc_batch_jobs_id_seq RESTART WITH 1;

-- Clean existing data (child tables first)
DELETE FROM edi_invoices;
DELETE FROM edi_shipment_notices;
DELETE FROM edi_order_responses;
DELETE FROM edi_transactions;
DELETE FROM marc_batch_jobs;
DELETE FROM purchase_order_items;
DELETE FROM purchase_orders;
DELETE FROM vendor_edi_profiles;
DELETE FROM vendors;

-- ============================================================================
-- VENDORS (5)
-- Real library material vendors used by small/medium public libraries
-- ============================================================================

INSERT INTO vendors (
    id, name, contact_name, email, phone, address,
    account_number, notes, is_active, created_at, updated_at
) VALUES
(1, 'Baker & Taylor',
 'Regional Sales Rep', 'orders@baker-taylor.com', '800-775-1800',
 '2550 West Tyvola Road, Suite 300, Charlotte, NC 28217',
 'BT-OH-047821',
 'Primary book distributor. Weekly standing order for new releases. Contact regional rep for rush orders.',
 true, '2025-07-01 09:00:00-04', '2026-01-15 10:30:00-05'),

(2, 'Midwest Tape',
 'Library Services Dept', 'library.services@midwesttape.com', '800-875-2785',
 '6500 Emerald Parkway, Dublin, OH 43016',
 'MT-2847',
 'AV materials supplier, also parent company of Hoopla digital. Good turnaround on DVD/Blu-ray orders.',
 true, '2025-07-01 09:00:00-04', '2026-02-20 14:15:00-05'),

(3, 'EBSCO Information Services',
 'Serials Account Manager', 'serialscs@ebsco.com', '800-633-4604',
 '5724 Highway 280 East, Birmingham, AL 35242',
 'EB-12-44910',
 'Database subscriptions and serial renewals. Annual renewal cycle in October. Contact for trial database access.',
 true, '2025-07-01 09:00:00-04', '2025-10-15 11:00:00-04'),

(4, 'Demco',
 'Customer Service', 'customerservice@demco.com', '800-356-1200',
 '4810 Forest Run Road, Madison, WI 53704',
 'DM-893321',
 'Library supplies and furniture. Good source for processing supplies, display fixtures, and signage.',
 true, '2025-07-01 09:00:00-04', '2026-03-10 09:45:00-04'),

(5, 'Ingram Library Services',
 'ipage Support', 'ilibrary.support@ingramcontent.com', '800-937-8200',
 'One Ingram Boulevard, La Vergne, TN 37086',
 'ING-OH-90124',
 'Secondary book distributor. Strong backlist availability. ipage platform for online ordering and MARC records.',
 true, '2025-07-01 09:00:00-04', '2026-04-01 16:20:00-04');

-- ============================================================================
-- VENDOR EDI PROFILES (3)
-- EDI connections for the three ordering vendors
-- SAN-based sender/receiver IDs, SFTP transport
-- ============================================================================

INSERT INTO vendor_edi_profiles (
    id, vendor_id, is_enabled, edi_standard,
    sender_id, sender_qualifier, receiver_id, receiver_qualifier,
    transport_protocol, transport_host, transport_port,
    transport_username, transport_password,
    transport_directory_outbound, transport_directory_inbound,
    vendor_settings,
    supports_orders, supports_ordrsp, supports_desadv, supports_invoic,
    max_retries, retry_interval_minutes,
    auto_send_orders, auto_process_responses, auto_approve_invoices,
    invoice_tolerance_percent, is_test_mode,
    last_transmission_at, last_successful_transmission_at
) VALUES
(1, 1, true, 'EDIFACT',
 '2047821', '91', '1556150', '91',
 'SFTP', 'edi.baker-taylor.com', 22,
 'lscpl_edi', 'demo_credential',
 '/outbound/orders', '/inbound/responses',
 NULL,
 true, true, true, true,
 3, 30,
 true, true, false,
 5.00, false,
 '2026-04-18 06:15:00-04', '2026-04-18 06:15:00-04'),

(2, 2, true, 'EDIFACT',
 '2002847', '91', '0618223', '91',
 'SFTP', 'edi.midwesttape.com', 22,
 'lscpl_mt', 'demo_credential',
 '/outgoing', '/incoming',
 NULL,
 true, true, true, true,
 3, 30,
 true, true, false,
 5.00, false,
 '2026-04-10 06:00:00-04', '2026-04-10 06:00:00-04'),

(3, 5, true, 'EDIFACT',
 '2090124', '91', '1697978', '91',
 'SFTP', 'edi.ingramcontent.com', 22,
 'lscpl_ingram', 'demo_credential',
 '/orders/outbound', '/orders/inbound',
 NULL,
 true, true, true, true,
 3, 60,
 false, true, false,
 3.00, false,
 '2026-04-15 06:30:00-04', '2026-04-15 06:30:00-04');

-- ============================================================================
-- PURCHASE ORDERS (8)
-- Recent acquisitions activity, Jan-Apr 2026
-- ============================================================================

INSERT INTO purchase_orders (
    id, po_number, vendor_id, fund_id, order_date, expected_delivery,
    actual_delivery, status, total_amount, notes,
    approved_by_id, approved_at, rejection_notes,
    created_by_id, created_at, updated_at
) VALUES
-- Fully received orders
(1, 'PO-2026-001', 1, 1, '2026-01-10', '2026-01-24',
 '2026-01-22', 'received', 487.50, 'January new releases - adult fiction',
 1, '2026-01-10 14:30:00-05', NULL,
 4, '2026-01-10 09:15:00-05', '2026-01-22 11:00:00-05'),

(2, 'PO-2026-002', 2, 1, '2026-01-15', '2026-01-29',
 '2026-01-28', 'received', 312.85, 'January DVD order - new releases and replacements',
 1, '2026-01-15 10:00:00-05', NULL,
 4, '2026-01-15 08:45:00-05', '2026-01-28 14:30:00-05'),

(3, 'PO-2026-003', 5, 2, '2026-02-05', '2026-02-19',
 '2026-02-18', 'received', 623.40, 'February order - Friends-funded children''s books',
 1, '2026-02-05 11:15:00-05', NULL,
 4, '2026-02-05 09:00:00-05', '2026-02-18 10:45:00-05'),

(4, 'PO-2026-004', 1, 1, '2026-02-20', '2026-03-06',
 '2026-03-04', 'received', 891.20, 'February new releases - mixed adult/YA fiction and nonfiction',
 1, '2026-02-20 15:00:00-05', NULL,
 4, '2026-02-20 10:30:00-05', '2026-03-04 09:15:00-05'),

-- Shipped, not yet received
(5, 'PO-2026-005', 1, 3, '2026-03-15', '2026-03-29',
 NULL, 'shipped', 1245.60, 'Grant-funded STEM collection expansion',
 1, '2026-03-15 13:45:00-04', NULL,
 4, '2026-03-15 09:00:00-04', '2026-03-22 06:15:00-04'),

(6, 'PO-2026-006', 2, 1, '2026-03-28', '2026-04-11',
 NULL, 'shipped', 278.50, 'Spring DVD order - documentaries',
 1, '2026-03-28 14:00:00-04', NULL,
 4, '2026-03-28 10:15:00-04', '2026-04-05 06:00:00-04'),

-- Ordered, awaiting shipment
(7, 'PO-2026-007', 5, 1, '2026-04-08', '2026-04-22',
 NULL, 'ordered', 534.75, 'April order - summer reading program prep',
 1, '2026-04-08 11:30:00-04', NULL,
 4, '2026-04-08 08:30:00-04', '2026-04-10 06:30:00-04'),

-- Pending approval
(8, 'PO-2026-008', 1, 2, '2026-04-20', '2026-05-04',
 NULL, 'pending_approval', 1876.30, 'Friends-funded large print collection expansion - needs board approval for amount over $1500',
 NULL, NULL, NULL,
 4, '2026-04-20 14:00:00-04', '2026-04-20 14:00:00-04');

-- ============================================================================
-- PURCHASE ORDER ITEMS (24)
-- Line items for the purchase orders above
-- ============================================================================

INSERT INTO purchase_order_items (
    id, purchase_order_id, title, author, isbn,
    quantity, unit_price, received_quantity, notes,
    catalog_item_id, created_at, updated_at
) VALUES
-- PO-2026-001: January adult fiction (Baker & Taylor) - received
(1,  1, 'Intermezzo', 'Sally Rooney', '978-0-374-60247-2',
 2, 28.00, 2, NULL, 5, '2026-01-10 09:15:00-05', '2026-01-22 11:00:00-05'),
(2,  1, 'James', 'Percival Everett', '978-0-385-55037-5',
 1, 28.00, 1, NULL, 12, '2026-01-10 09:15:00-05', '2026-01-22 11:00:00-05'),
(3,  1, 'The Women', 'Kristin Hannah', '978-1-250-17881-4',
 2, 29.99, 2, NULL, 18, '2026-01-10 09:15:00-05', '2026-01-22 11:00:00-05'),
(4,  1, 'All Fours', 'Miranda July', '978-0-593-53496-8',
 1, 28.00, 1, NULL, NULL, '2026-01-10 09:15:00-05', '2026-01-22 11:00:00-05'),
(5,  1, 'Orbital', 'Samantha Harvey', '978-0-8021-6329-5',
 1, 26.00, 1, 'Booker Prize winner', NULL, '2026-01-10 09:15:00-05', '2026-01-22 11:00:00-05'),

-- PO-2026-002: January DVDs (Midwest Tape) - received
(6,  2, 'Dune: Part Two', NULL, NULL,
 2, 29.95, 2, 'Blu-ray', 45, '2026-01-15 08:45:00-05', '2026-01-28 14:30:00-05'),
(7,  2, 'The Fall Guy', NULL, NULL,
 1, 24.95, 1, 'DVD', NULL, '2026-01-15 08:45:00-05', '2026-01-28 14:30:00-05'),
(8,  2, 'Inside Out 2', NULL, NULL,
 2, 29.95, 2, 'Blu-ray - high demand juvenile title', 50, '2026-01-15 08:45:00-05', '2026-01-28 14:30:00-05'),

-- PO-2026-003: Children's books (Ingram, Friends fund) - received
(9,  3, 'The Wild Robot Protects', 'Peter Brown', '978-0-316-38291-0',
 2, 18.99, 2, NULL, 62, '2026-02-05 09:00:00-05', '2026-02-18 10:45:00-05'),
(10, 3, 'Diary of a Wimpy Kid: Hot Mess', 'Jeff Kinney', '978-1-4197-6691-8',
 3, 14.99, 3, 'High demand series', 65, '2026-02-05 09:00:00-05', '2026-02-18 10:45:00-05'),
(11, 3, 'Wings of Fire: The Flames of Hope', 'Tui T. Sutherland', '978-1-338-21452-1',
 2, 16.99, 2, NULL, NULL, '2026-02-05 09:00:00-05', '2026-02-18 10:45:00-05'),
(12, 3, 'Dog Man: The Scarlet Shedder', 'Dav Pilkey', '978-1-338-89668-3',
 3, 14.99, 3, 'Graphic novel - always high circ', 70, '2026-02-05 09:00:00-05', '2026-02-18 10:45:00-05'),

-- PO-2026-004: Mixed adult/YA (Baker & Taylor) - received
(13, 4, 'The God of the Woods', 'Liz Moore', '978-0-593-59123-7',
 1, 29.00, 1, NULL, NULL, '2026-02-20 10:30:00-05', '2026-03-04 09:15:00-05'),
(14, 4, 'Onyx Storm', 'Rebecca Yarros', '978-1-649-37622-4',
 3, 30.00, 3, 'Fourth Wing series - holds queue', 22, '2026-02-20 10:30:00-05', '2026-03-04 09:15:00-05'),
(15, 4, 'The Boyfriend', 'Freida McFadden', '978-1-728-29618-2',
 2, 17.99, 2, NULL, NULL, '2026-02-20 10:30:00-05', '2026-03-04 09:15:00-05'),

-- PO-2026-005: STEM collection (Baker & Taylor, grant) - shipped
(16, 5, 'Fundamentals: Ten Keys to Reality', 'Frank Wilczek', '978-0-735-22372-3',
 1, 27.00, NULL, NULL, NULL, '2026-03-15 09:00:00-04', '2026-03-22 06:15:00-04'),
(17, 5, 'The Code Breaker', 'Walter Isaacson', '978-1-982-11537-2',
 2, 35.00, NULL, NULL, NULL, '2026-03-15 09:00:00-04', '2026-03-22 06:15:00-04'),
(18, 5, 'A Short History of Nearly Everything', 'Bill Bryson', '978-0-767-90818-4',
 2, 18.00, NULL, 'Replacement copies - worn', NULL, '2026-03-15 09:00:00-04', '2026-03-22 06:15:00-04'),

-- PO-2026-006: Documentary DVDs (Midwest Tape) - shipped
(19, 6, 'Ken Burns: The American Buffalo', NULL, NULL,
 1, 34.95, NULL, 'DVD 2-disc set', NULL, '2026-03-28 10:15:00-04', '2026-04-05 06:00:00-04'),

-- PO-2026-007: Summer reading prep (Ingram) - ordered
(20, 7, 'Percy Jackson and the Olympians: The Chalice of the Gods', 'Rick Riordan', '978-1-368-09854-4',
 2, 19.99, NULL, 'Summer reading list title', NULL, '2026-04-08 08:30:00-04', '2026-04-10 06:30:00-04'),
(21, 7, 'The One and Only Bob', 'Katherine Applegate', '978-0-062-99122-0',
 2, 17.99, NULL, NULL, NULL, '2026-04-08 08:30:00-04', '2026-04-10 06:30:00-04'),
(22, 7, 'Hatchet', 'Gary Paulsen', '978-1-416-93634-9',
 3, 8.99, NULL, 'Replacement copies for summer reading', NULL, '2026-04-08 08:30:00-04', '2026-04-10 06:30:00-04'),

-- PO-2026-008: Large print (Baker & Taylor, Friends fund) - pending approval
(23, 8, 'Intermezzo (Large Print)', 'Sally Rooney', '978-0-593-86343-1',
 1, 31.00, NULL, 'Large print edition', NULL, '2026-04-20 14:00:00-04', '2026-04-20 14:00:00-04'),
(24, 8, 'All the Light We Cannot See (Large Print)', 'Anthony Doerr', '978-1-594-13780-4',
 1, 28.00, NULL, 'Replacement - LP edition worn', NULL, '2026-04-20 14:00:00-04', '2026-04-20 14:00:00-04');

-- ============================================================================
-- EDI TRANSACTIONS (12)
-- Message log for EDI exchanges - tells the acquisitions workflow story
-- ============================================================================

INSERT INTO edi_transactions (
    id, vendor_edi_profile_id, purchase_order_id,
    message_type, direction, interchange_control_number,
    message_reference_number, status,
    raw_message, parsed_data, filename, file_path,
    retry_count, next_retry_at, last_error,
    sent_at, received_at, processed_at
) VALUES
-- PO-001 outbound order to Baker & Taylor
(1, 1, 1, 'ORDERS', 'outbound', '000000001', 'MSG000001', 'sent',
 NULL, NULL, 'PO-2026-001_ORDERS.edi', '/edi/outbound/2026/01/PO-2026-001_ORDERS.edi',
 0, NULL, NULL,
 '2026-01-10 14:35:00-05', NULL, NULL),

-- PO-001 order response from Baker & Taylor
(2, 1, 1, 'ORDRSP', 'inbound', '000000101', 'MSG000101', 'processed',
 NULL, NULL, 'BT_ORDRSP_20260112.edi', '/edi/inbound/2026/01/BT_ORDRSP_20260112.edi',
 0, NULL, NULL,
 NULL, '2026-01-12 06:15:00-05', '2026-01-12 06:20:00-05'),

-- PO-001 shipment notice from Baker & Taylor
(3, 1, 1, 'DESADV', 'inbound', '000000102', 'MSG000102', 'processed',
 NULL, NULL, 'BT_DESADV_20260118.edi', '/edi/inbound/2026/01/BT_DESADV_20260118.edi',
 0, NULL, NULL,
 NULL, '2026-01-18 06:15:00-05', '2026-01-18 06:20:00-05'),

-- PO-001 invoice from Baker & Taylor
(4, 1, 1, 'INVOIC', 'inbound', '000000103', 'MSG000103', 'processed',
 NULL, NULL, 'BT_INVOIC_20260122.edi', '/edi/inbound/2026/01/BT_INVOIC_20260122.edi',
 0, NULL, NULL,
 NULL, '2026-01-22 06:15:00-05', '2026-01-22 06:25:00-05'),

-- PO-002 outbound order to Midwest Tape
(5, 2, 2, 'ORDERS', 'outbound', '000000002', 'MSG000002', 'sent',
 NULL, NULL, 'PO-2026-002_ORDERS.edi', '/edi/outbound/2026/01/PO-2026-002_ORDERS.edi',
 0, NULL, NULL,
 '2026-01-15 10:05:00-05', NULL, NULL),

-- PO-002 order response from Midwest Tape
(6, 2, 2, 'ORDRSP', 'inbound', '000000201', 'MSG000201', 'processed',
 NULL, NULL, 'MT_ORDRSP_20260117.edi', '/edi/inbound/2026/01/MT_ORDRSP_20260117.edi',
 0, NULL, NULL,
 NULL, '2026-01-17 06:00:00-05', '2026-01-17 06:05:00-05'),

-- PO-004 outbound order to Baker & Taylor
(7, 1, 4, 'ORDERS', 'outbound', '000000004', 'MSG000004', 'sent',
 NULL, NULL, 'PO-2026-004_ORDERS.edi', '/edi/outbound/2026/02/PO-2026-004_ORDERS.edi',
 0, NULL, NULL,
 '2026-02-20 15:05:00-05', NULL, NULL),

-- PO-004 order response from Baker & Taylor
(8, 1, 4, 'ORDRSP', 'inbound', '000000104', 'MSG000104', 'processed',
 NULL, NULL, 'BT_ORDRSP_20260222.edi', '/edi/inbound/2026/02/BT_ORDRSP_20260222.edi',
 0, NULL, NULL,
 NULL, '2026-02-22 06:15:00-05', '2026-02-22 06:20:00-05'),

-- PO-005 outbound order to Baker & Taylor (shipped PO)
(9, 1, 5, 'ORDERS', 'outbound', '000000005', 'MSG000005', 'sent',
 NULL, NULL, 'PO-2026-005_ORDERS.edi', '/edi/outbound/2026/03/PO-2026-005_ORDERS.edi',
 0, NULL, NULL,
 '2026-03-15 13:50:00-04', NULL, NULL),

-- PO-005 order response from Baker & Taylor
(10, 1, 5, 'ORDRSP', 'inbound', '000000105', 'MSG000105', 'processed',
 NULL, NULL, 'BT_ORDRSP_20260317.edi', '/edi/inbound/2026/03/BT_ORDRSP_20260317.edi',
 0, NULL, NULL,
 NULL, '2026-03-17 06:15:00-04', '2026-03-17 06:20:00-04'),

-- PO-007 outbound order to Ingram (failed first attempt)
(11, 3, 7, 'ORDERS', 'outbound', '000000007', 'MSG000007', 'failed',
 NULL, NULL, 'PO-2026-007_ORDERS.edi', '/edi/outbound/2026/04/PO-2026-007_ORDERS.edi',
 2, NULL, 'SFTP connection timed out after 30s - host unreachable',
 '2026-04-08 11:35:00-04', NULL, NULL),

-- PO-007 retry - successful
(12, 3, 7, 'ORDERS', 'outbound', '000000008', 'MSG000008', 'sent',
 NULL, NULL, 'PO-2026-007_ORDERS_retry.edi', '/edi/outbound/2026/04/PO-2026-007_ORDERS_retry.edi',
 0, NULL, NULL,
 '2026-04-10 06:30:00-04', NULL, NULL);

-- ============================================================================
-- EDI ORDER RESPONSES (5)
-- Vendor confirmations for purchase orders
-- ============================================================================

INSERT INTO edi_order_responses (
    id, edi_transaction_id, purchase_order_id, vendor_id,
    vendor_order_number, response_date, response_code, response_description,
    items_accepted, items_rejected, items_backordered, items_substituted,
    expected_ship_date, expected_delivery_date,
    line_items, is_processed, processed_at
) VALUES
(1, 2, 1, 1,
 'BT-2026-100145', '2026-01-12 06:15:00-05', '29', 'Accepted',
 5, 0, 0, 0,
 '2026-01-16 00:00:00-05', '2026-01-22 00:00:00-05',
 NULL, true, '2026-01-12 06:20:00-05'),

(2, 6, 2, 2,
 'MT-440218', '2026-01-17 06:00:00-05', '29', 'Accepted',
 3, 0, 0, 0,
 '2026-01-22 00:00:00-05', '2026-01-28 00:00:00-05',
 NULL, true, '2026-01-17 06:05:00-05'),

(3, 8, 4, 1,
 'BT-2026-100289', '2026-02-22 06:15:00-05', '29', 'Accepted with backorder',
 3, 0, 1, 0,
 '2026-02-26 00:00:00-05', '2026-03-04 00:00:00-05',
 NULL, true, '2026-02-22 06:20:00-05'),

(4, 10, 5, 1,
 'BT-2026-100412', '2026-03-17 06:15:00-04', '29', 'Accepted',
 3, 0, 0, 0,
 '2026-03-20 00:00:00-04', '2026-03-26 00:00:00-04',
 NULL, true, '2026-03-17 06:20:00-04'),

(5, 12, 7, 5,
 'ING-2026-77401', '2026-04-11 06:30:00-04', '29', 'Accepted',
 3, 0, 0, 0,
 '2026-04-15 00:00:00-04', '2026-04-22 00:00:00-04',
 NULL, false, NULL);

-- ============================================================================
-- EDI SHIPMENT NOTICES (4)
-- Shipment notifications from vendors
-- ============================================================================

INSERT INTO edi_shipment_notices (
    id, edi_transaction_id, purchase_order_id, vendor_id,
    shipment_number, ship_date, expected_delivery_date,
    carrier_name, carrier_code, tracking_number,
    package_count, total_weight, weight_unit,
    shipped_items, total_items_shipped,
    is_processed, processed_at
) VALUES
(1, 3, 1, 1,
 'BT-SHP-2026-8891', '2026-01-18 14:00:00-05', '2026-01-22 00:00:00-05',
 'UPS Ground', 'UPS', '1Z999AA10123456784',
 1, 8.50, 'LB',
 NULL, 7,
 true, '2026-01-18 06:20:00-05'),

(2, NULL, 2, 2,
 'MT-SHP-440218-A', '2026-01-24 10:00:00-05', '2026-01-28 00:00:00-05',
 'USPS Media Mail', 'USPS', '9400111899223100345892',
 1, 4.20, 'LB',
 NULL, 5,
 true, '2026-01-25 06:00:00-05'),

(3, NULL, 4, 1,
 'BT-SHP-2026-9102', '2026-02-28 14:00:00-05', '2026-03-04 00:00:00-05',
 'UPS Ground', 'UPS', '1Z999AA10198765432',
 1, 12.30, 'LB',
 NULL, 6,
 true, '2026-03-01 06:15:00-05'),

(4, NULL, 5, 1,
 'BT-SHP-2026-9445', '2026-03-22 14:00:00-04', '2026-03-26 00:00:00-04',
 'UPS Ground', 'UPS', '1Z999AA10234567891',
 2, 15.60, 'LB',
 NULL, 5,
 true, '2026-03-22 06:15:00-04');

-- ============================================================================
-- EDI INVOICES (4)
-- Vendor invoices with amounts close to PO totals
-- ============================================================================

INSERT INTO edi_invoices (
    id, edi_transaction_id, purchase_order_id, vendor_id,
    invoice_number, invoice_date, due_date,
    subtotal, tax_amount, shipping_amount, discount_amount, total_amount,
    currency_code, status,
    po_total, variance_amount, variance_reason,
    matched_line_items, total_line_items,
    approved_by_id, approved_at, rejection_reason, notes,
    line_items, created_at, updated_at
) VALUES
(1, 4, 1, 1,
 'INV-BT-2026-22041', '2026-01-22 00:00:00-05', '2026-02-21 00:00:00-05',
 487.50, 0.00, 8.95, 0.00, 496.45,
 'USD', 'paid',
 487.50, 8.95, 'Shipping charge',
 5, 5,
 1, '2026-01-25 10:00:00-05', NULL, 'Paid via check #4412',
 NULL, '2026-01-22 06:25:00-05', '2026-01-25 10:00:00-05'),

(2, NULL, 2, 2,
 'INV-MT-440218', '2026-01-28 00:00:00-05', '2026-02-27 00:00:00-05',
 312.85, 0.00, 5.50, 0.00, 318.35,
 'USD', 'paid',
 312.85, 5.50, 'Shipping charge',
 3, 3,
 1, '2026-02-01 14:00:00-05', NULL, 'Paid via check #4418',
 NULL, '2026-01-29 06:00:00-05', '2026-02-01 14:00:00-05'),

(3, NULL, 4, 1,
 'INV-BT-2026-22198', '2026-03-04 00:00:00-05', '2026-04-03 00:00:00-04',
 891.20, 0.00, 12.50, 0.00, 903.70,
 'USD', 'approved',
 891.20, 12.50, 'Shipping charge',
 3, 3,
 1, '2026-03-08 09:30:00-05', NULL, 'Approved - awaiting payment processing',
 NULL, '2026-03-05 06:15:00-05', '2026-03-08 09:30:00-05'),

(4, NULL, 3, 5,
 'INV-ING-2026-55102', '2026-02-18 00:00:00-05', '2026-03-20 00:00:00-04',
 623.40, 0.00, 0.00, 12.47, 610.93,
 'USD', 'pending',
 623.40, -12.47, 'Library discount applied',
 4, 4,
 NULL, NULL, NULL, 'Ingram applied 2% library discount - verify against agreement',
 NULL, '2026-02-19 06:30:00-05', '2026-02-19 06:30:00-05');

-- ============================================================================
-- MARC BATCH JOBS (6)
-- MARC record import/export activity
-- ============================================================================

INSERT INTO marc_batch_jobs (
    id, job_type, status, file_name, file_format,
    total_records, processed, created_count, updated_count, skipped,
    errors, filter_criteria,
    completed_at, created_by_id, created_at, updated_at
) VALUES
(1, 'import', 'completed', 'bakertaylor_20260122_weekly.mrc', 'MARC21',
 87, 87, 72, 12, 3,
 '[]'::jsonb, '{"vendor": "Baker & Taylor", "date_range": "2026-01-15 to 2026-01-22"}'::jsonb,
 '2026-01-22 14:35:00-05', 4, '2026-01-22 14:20:00-05', '2026-01-22 14:35:00-05'),

(2, 'import', 'completed', 'ingram_20260218_order.mrc', 'MARC21',
 52, 52, 48, 4, 0,
 '[]'::jsonb, '{"vendor": "Ingram", "purchase_order": "PO-2026-003"}'::jsonb,
 '2026-02-18 15:10:00-05', 4, '2026-02-18 15:00:00-05', '2026-02-18 15:10:00-05'),

(3, 'import', 'completed', 'bakertaylor_20260304_weekly.mrc', 'MARC21',
 124, 124, 98, 22, 4,
 '[]'::jsonb, '{"vendor": "Baker & Taylor", "date_range": "2026-02-25 to 2026-03-04"}'::jsonb,
 '2026-03-04 13:45:00-05', 4, '2026-03-04 13:20:00-05', '2026-03-04 13:45:00-05'),

(4, 'import', 'completed', 'bakertaylor_20260322_weekly.mrc', 'MARC21',
 156, 156, 130, 20, 6,
 '[]'::jsonb, '{"vendor": "Baker & Taylor", "date_range": "2026-03-15 to 2026-03-22"}'::jsonb,
 '2026-03-22 14:55:00-04', 4, '2026-03-22 14:30:00-04', '2026-03-22 14:55:00-04'),

(5, 'export', 'completed', 'lscpl_catalog_export_20260401.mrc', 'MARC21',
 2847, 2847, 0, 0, 0,
 '[]'::jsonb, '{"export_scope": "full_catalog", "purpose": "state_library_annual_report"}'::jsonb,
 '2026-04-01 22:45:00-04', 4, '2026-04-01 22:00:00-04', '2026-04-01 22:45:00-04'),

(6, 'import', 'failed', 'ingram_20260415_order.mrc', 'MARC21',
 68, 23, 18, 5, 0,
 '[{"record": 24, "field": "245", "error": "Missing subfield $a (title proper)", "raw_data": "00945cam a2200265 a 4500"}, {"record": 24, "error": "Record skipped due to mandatory field error"}, {"record": 41, "field": "008", "error": "Invalid date1 value: 0000", "raw_data": "260415s0000    ohu           000 0 eng d"}, {"record": 41, "error": "Record skipped due to fixed field validation error"}]'::jsonb,
 '{"vendor": "Ingram", "purchase_order": "PO-2026-007"}'::jsonb,
 NULL, 4, '2026-04-15 10:00:00-04', '2026-04-15 10:12:00-04');

-- Set sequences to next available value
SELECT setval('vendors_id_seq', 5);
SELECT setval('vendor_edi_profiles_id_seq', 3);
SELECT setval('purchase_orders_id_seq', 8);
SELECT setval('purchase_order_items_id_seq', 24);
SELECT setval('edi_transactions_id_seq', 12);
SELECT setval('edi_order_responses_id_seq', 5);
SELECT setval('edi_shipment_notices_id_seq', 4);
SELECT setval('edi_invoices_id_seq', 4);
SELECT setval('marc_batch_jobs_id_seq', 6);

COMMIT;
