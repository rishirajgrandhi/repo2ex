-- =============================================================================
-- Bronze layer — test seed data (RAW MemberInformation records)
-- =============================================================================
-- Intentionally "dirty": mixed casing, blank fields, an obviously bad date, a
-- non-numeric card number, and a duplicate account. Bronze lands it all as-is;
-- cleaning/validation is Silver's job. This is what makes it a useful *test*
-- fixture for the downstream layers.
-- =============================================================================

INSERT INTO bronze_member_information (
    _bronze_id, _source_system, _source_endpoint, _source_file, _batch_id,
    _ingested_at_utc, _record_hash, _raw_payload,
    account_id, fb_member_id, fb_card_number, name,
    address_name, address_line1, address_line2, address_line3, address_line4,
    post_code, email, phone_number, issue_date, season_id, area, row, seat
) VALUES
-- Clean, well-formed record
(1, 'fortress_crm', 'MemberInformation', 'MemberInformation_2026-07-27_p1.xml',
 'batch_20260727T0900Z', '2026-07-27T09:00:12Z', 'a1f0c2',
 '{"AccountID":"CIN-1001","FBMemberID":"FGB-500001","FBCardNumber":"70012345","Name":"Jane Doe"}',
 'CIN-1001', 'FGB-500001', '70012345', 'Jane Doe',
 'Riverside House', '100 Main St', 'Cincinnati', 'Ohio', 'USA',
 '45202', 'jane.doe@example.com', '+1-513-555-0100', '2021-03-14T10:22:00', '2026', 'A', '12', '7'),

-- Missing optional fields (blanks kept as-is, NOT nulled or defaulted)
(2, 'fortress_crm', 'MemberInformation', 'MemberInformation_2026-07-27_p1.xml',
 'batch_20260727T0900Z', '2026-07-27T09:00:12Z', 'b2e1d3',
 '{"AccountID":"CIN-1002","FBMemberID":"FGB-500002","FBCardNumber":"70012346","Name":"john  smith"}',
 'CIN-1002', 'FGB-500002', '70012346', 'john  smith',
 '', '', '', '', 'USA',
 '', 'JOHN.SMITH@EXAMPLE.COM', '', '2019-11-01T08:00:00', '2026', 'B', '3', '15'),

-- Malformed source data (bad date, non-numeric card) — Bronze does NOT reject it
(3, 'fortress_crm', 'MemberInformation', 'MemberInformation_2026-07-27_p1.xml',
 'batch_20260727T0900Z', '2026-07-27T09:00:12Z', 'c3d0e4',
 '{"AccountID":"CIN-1003","FBMemberID":"FGB-500003","FBCardNumber":"N/A","Name":""}',
 'CIN-1003', 'FGB-500003', 'N/A', '',
 NULL, '55 Oak Ave', 'Cincinnati', 'OH', 'United States',
 '45203', 'not-an-email', '5135550199', '14/03/2021', '2026', 'C', 'X', '99'),

-- Duplicate AccountID from a later page (dedupe is a Silver concern, keep both)
(4, 'fortress_crm', 'MemberInformation', 'MemberInformation_2026-07-27_p2.xml',
 'batch_20260727T0900Z', '2026-07-27T09:00:45Z', 'a1f0c2',
 '{"AccountID":"CIN-1001","FBMemberID":"FGB-500001","FBCardNumber":"70012345","Name":"Jane Doe"}',
 'CIN-1001', 'FGB-500001', '70012345', 'Jane Doe',
 'Riverside House', '100 Main St', 'Cincinnati', 'Ohio', 'USA',
 '45202', 'jane.doe@example.com', '+1-513-555-0100', '2021-03-14T10:22:00', '2026', 'A', '12', '7');
