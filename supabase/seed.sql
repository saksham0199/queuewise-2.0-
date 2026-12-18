-- ============================================================================
-- QUEUEWISE 2.0 — Demonstration Seed Data
-- Clearly marked with is_demo = true for academic & classroom presentation.
-- ============================================================================

INSERT INTO organizations (id, name, slug, campus_name, status, contact_email)
VALUES
  ('11111111-1111-1111-1111-111111111111', 'Jain Campus Dining Collective', 'jain-campus-dining', 'Jain (Deemed-to-be University) — FET', 'approved', 'dining@jaincampus.demo'),
  ('22222222-2222-2222-2222-222222222222', 'Metro Bites University Franchise', 'metro-bites-uni', 'Jain Global Campus — South Block', 'approved', 'ops@metrobites.demo')
ON CONFLICT (slug) DO NOTHING;

INSERT INTO outlets (id, organization_id, name, slug, location_label, active_counters, default_service_time, break_schedule, is_active, is_public_listing)
VALUES
  ('aaaa1111-1111-1111-1111-111111111111', '11111111-1111-1111-1111-111111111111', 'Main Engineering Canteen', 'main-engineering-canteen', 'FET Block A — Ground Floor', 2, 1.8, '10:30-10:45, 13:00-13:45', true, true),
  ('aaaa2222-2222-2222-2222-222222222222', '11111111-1111-1111-1111-111111111111', 'Quick-Bite Express Kiosk', 'quick-bite-kiosk', 'Innovation Courtyard', 1, 1.2, '10:30-10:45, 13:00-13:45, 15:15-15:30', true, true),
  ('aaaa3333-3333-3333-3333-333333333333', '11111111-1111-1111-1111-111111111111', 'North Atrium Food Court', 'north-atrium-court', 'Academic Block C', 3, 2.1, '12:45-13:45', true, true),
  ('bbbb1111-1111-1111-1111-111111111111', '22222222-2222-2222-2222-222222222222', 'Metro Bites Central', 'metro-bites-central', 'South Campus Plaza', 2, 1.6, '10:30-10:50, 13:00-13:50', true, true)
ON CONFLICT (slug) DO NOTHING;
