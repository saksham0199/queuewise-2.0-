-- ============================================================================
-- QUEUEWISE 2.0 — Multi-Tenant PostgreSQL Schema & Row Level Security (RLS)
-- University Project: Jain (Deemed-to-be University) — IPS 25ESCS01
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Enumerations
CREATE TYPE app_role AS ENUM (
  'student',
  'canteen_manager',
  'franchise_owner',
  'platform_admin'
);

CREATE TYPE org_status AS ENUM ('pending', 'approved', 'suspended');
CREATE TYPE queue_category AS ENUM ('LOW', 'MODERATE', 'HIGH');
CREATE TYPE break_session AS ENUM ('morning', 'afternoon', 'evening');

-- 1. Organizations (Franchises / Campuses)
CREATE TABLE organizations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  campus_name TEXT NOT NULL,
  status org_status NOT NULL DEFAULT 'pending',
  contact_email TEXT,
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_organizations_status ON organizations(status);

-- 2. Outlets (Canteen Branches)
CREATE TABLE outlets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  location_label TEXT NOT NULL,
  active_counters INTEGER NOT NULL DEFAULT 1 CHECK (active_counters > 0),
  default_service_time NUMERIC(6,2) NOT NULL DEFAULT 2.0 CHECK (default_service_time > 0),
  break_schedule TEXT NOT NULL DEFAULT '10:30-10:45, 13:00-13:45',
  is_active BOOLEAN NOT NULL DEFAULT true,
  is_public_listing BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_outlets_org ON outlets(organization_id);
CREATE INDEX idx_outlets_slug ON outlets(slug);

-- 3. User Profiles
-- NOTE: platform_admin cannot be self-assigned via client registration.
-- Any signup attempt requesting 'platform_admin' is rejected by trigger/RPC.
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT UNIQUE NOT NULL,
  full_name TEXT NOT NULL,
  primary_role app_role NOT NULL DEFAULT 'student',
  avatar_url TEXT,
  theme_preference TEXT NOT NULL DEFAULT 'dark',
  notifications_enabled BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 4. Memberships (Role Assignments scoped to Organization & optional Outlet)
CREATE TABLE memberships (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  outlet_id UUID REFERENCES outlets(id) ON DELETE SET NULL,
  role app_role NOT NULL CHECK (role IN ('canteen_manager', 'franchise_owner', 'student')),
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, organization_id, outlet_id)
);

CREATE INDEX idx_memberships_user ON memberships(user_id);
CREATE INDEX idx_memberships_org ON memberships(organization_id);

-- 5. Queue Observations (Measured field / operator entries)
CREATE TABLE queue_observations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  outlet_id UUID NOT NULL REFERENCES outlets(id) ON DELETE CASCADE,
  recorded_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
  observed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  break_session break_session NOT NULL DEFAULT 'morning',
  break_duration_minutes NUMERIC(6,2) NOT NULL DEFAULT 15 CHECK (break_duration_minutes > 0),
  students_arriving INTEGER NOT NULL DEFAULT 0 CHECK (students_arriving >= 0),
  students_ahead INTEGER NOT NULL DEFAULT 0 CHECK (students_ahead >= 0),
  ordering_duration_minutes NUMERIC(6,2) NOT NULL DEFAULT 0.7 CHECK (ordering_duration_minutes >= 0),
  payment_duration_minutes NUMERIC(6,2) NOT NULL DEFAULT 0.5 CHECK (payment_duration_minutes >= 0),
  avg_service_time_minutes NUMERIC(6,2) NOT NULL CHECK (avg_service_time_minutes > 0),
  active_counters INTEGER NOT NULL CHECK (active_counters > 0),
  orders_completed INTEGER NOT NULL DEFAULT 0 CHECK (orders_completed >= 0),
  notes TEXT,
  is_demo BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_observations_org_outlet_time ON queue_observations(organization_id, outlet_id, observed_at DESC);

-- 6. Queue Estimates (Calculated IPS Approach A & B snapshots)
CREATE TABLE queue_estimates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  outlet_id UUID NOT NULL REFERENCES outlets(id) ON DELETE CASCADE,
  observation_id UUID REFERENCES queue_observations(id) ON DELETE SET NULL,
  students_ahead INTEGER NOT NULL CHECK (students_ahead >= 0),
  service_time_minutes NUMERIC(6,2) NOT NULL CHECK (service_time_minutes > 0),
  active_counters INTEGER NOT NULL CHECK (active_counters > 0),
  estimated_wait_minutes NUMERIC(8,2) NOT NULL,
  category queue_category NOT NULL,
  arrival_rate NUMERIC(8,3),
  service_rate NUMERIC(8,3),
  calculated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_estimates_outlet_time ON queue_estimates(outlet_id, calculated_at DESC);

-- 7. AI Recommendations (QueueWise Intelligence outputs)
CREATE TABLE ai_recommendations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  outlet_id UUID NOT NULL REFERENCES outlets(id) ON DELETE CASCADE,
  requested_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
  provider TEXT NOT NULL, -- 'openai' | 'gemini' | 'rule-based-fallback'
  prompt_summary TEXT NOT NULL,
  identified_problem TEXT NOT NULL,
  supporting_data TEXT NOT NULL,
  suggested_action TEXT NOT NULL,
  expected_impact TEXT NOT NULL,
  confidence_level TEXT NOT NULL,
  measurement_plan TEXT NOT NULL,
  is_fallback BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_ai_recs_org_outlet ON ai_recommendations(organization_id, outlet_id, created_at DESC);

-- 8. Notifications
CREATE TABLE notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
  outlet_id UUID REFERENCES outlets(id) ON DELETE CASCADE,
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL,
  severity TEXT NOT NULL DEFAULT 'info',
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  is_read BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_notifications_user_org ON notifications(user_id, organization_id, created_at DESC);

-- 9. Audit Logs
CREATE TABLE audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID REFERENCES organizations(id) ON DELETE SET NULL,
  actor_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
  actor_role app_role,
  action TEXT NOT NULL,
  resource_type TEXT NOT NULL,
  resource_id TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_audit_org_time ON audit_logs(organization_id, created_at DESC);

-- ============================================================================
-- SECURITY HELPER FUNCTIONS
-- ============================================================================

CREATE OR REPLACE FUNCTION is_platform_admin()
RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER
AS $$
  SELECT EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid() AND primary_role = 'platform_admin'
  );
$$;

CREATE OR REPLACE FUNCTION belongs_to_org(target_org UUID)
RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER
AS $$
  SELECT EXISTS (
    SELECT 1 FROM memberships
    WHERE user_id = auth.uid()
      AND organization_id = target_org
      AND is_active = true
  );
$$;

CREATE OR REPLACE FUNCTION has_org_role(target_org UUID, allowed_roles app_role[])
RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER
AS $$
  SELECT EXISTS (
    SELECT 1 FROM memberships
    WHERE user_id = auth.uid()
      AND organization_id = target_org
      AND is_active = true
      AND role = ANY(allowed_roles)
  );
$$;

-- Prevent public self-registration as platform_admin
CREATE OR REPLACE FUNCTION prevent_public_admin_role()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.primary_role = 'platform_admin' AND current_setting('role', true) <> 'service_role' THEN
    RAISE EXCEPTION 'Platform administrator accounts cannot be created via public self-registration.';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_prevent_public_admin
BEFORE INSERT OR UPDATE OF primary_role ON profiles
FOR EACH ROW EXECUTE FUNCTION prevent_public_admin_role();

-- ============================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================================================

ALTER TABLE organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE outlets ENABLE ROW LEVEL SECURITY;
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE queue_observations ENABLE ROW LEVEL SECURITY;
ALTER TABLE queue_estimates ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_recommendations ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;

-- Organizations
CREATE POLICY "Public can view approved organizations" ON organizations
  FOR SELECT USING (status = 'approved' OR belongs_to_org(id) OR is_platform_admin());

CREATE POLICY "Franchise owners can register pending orgs" ON organizations
  FOR INSERT WITH CHECK (auth.uid() IS NOT NULL AND status = 'pending');

CREATE POLICY "Owners update own org or admin updates any" ON organizations
  FOR UPDATE USING (
    has_org_role(id, ARRAY['franchise_owner']::app_role[]) OR is_platform_admin()
  );

-- Outlets
CREATE POLICY "Public can view active public outlets of approved orgs" ON outlets
  FOR SELECT USING (
    (is_public_listing = true AND is_active = true AND EXISTS (
      SELECT 1 FROM organizations o WHERE o.id = organization_id AND o.status = 'approved'
    ))
    OR belongs_to_org(organization_id)
    OR is_platform_admin()
  );

CREATE POLICY "Franchise owners manage outlets in own org" ON outlets
  FOR ALL USING (
    has_org_role(organization_id, ARRAY['franchise_owner']::app_role[]) OR is_platform_admin()
  );

-- Profiles
CREATE POLICY "Users read own profile or admin reads all" ON profiles
  FOR SELECT USING (id = auth.uid() OR is_platform_admin());

CREATE POLICY "Users update own profile without escalating to admin" ON profiles
  FOR UPDATE USING (id = auth.uid())
  WITH CHECK (id = auth.uid() AND primary_role <> 'platform_admin');

-- Memberships
CREATE POLICY "Members see own memberships or org owner sees org members" ON memberships
  FOR SELECT USING (
    user_id = auth.uid()
    OR has_org_role(organization_id, ARRAY['franchise_owner']::app_role[])
    OR is_platform_admin()
  );

CREATE POLICY "Franchise owners manage org memberships" ON memberships
  FOR ALL USING (
    has_org_role(organization_id, ARRAY['franchise_owner']::app_role[]) OR is_platform_admin()
  );

-- Queue Observations (Private to org staff & admins; students cannot access raw business rows)
CREATE POLICY "Org staff and admins view own org observations" ON queue_observations
  FOR SELECT USING (
    has_org_role(organization_id, ARRAY['canteen_manager', 'franchise_owner']::app_role[])
    OR is_platform_admin()
  );

CREATE POLICY "Managers and owners insert/update own org observations" ON queue_observations
  FOR ALL USING (
    has_org_role(organization_id, ARRAY['canteen_manager', 'franchise_owner']::app_role[])
    OR is_platform_admin()
  );

-- Queue Estimates (Public wait summaries readable by students; full management by org staff)
CREATE POLICY "Public wait estimates readable for public outlets" ON queue_estimates
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM outlets ot WHERE ot.id = outlet_id AND ot.is_public_listing = true AND ot.is_active = true)
    OR belongs_to_org(organization_id)
    OR is_platform_admin()
  );

CREATE POLICY "Org staff write queue estimates" ON queue_estimates
  FOR INSERT WITH CHECK (
    has_org_role(organization_id, ARRAY['canteen_manager', 'franchise_owner']::app_role[])
    OR is_platform_admin()
  );

-- AI Recommendations (Strictly scoped to authorized org staff, never students)
CREATE POLICY "Authorized org staff read/write AI recommendations" ON ai_recommendations
  FOR ALL USING (
    has_org_role(organization_id, ARRAY['canteen_manager', 'franchise_owner']::app_role[])
    OR is_platform_admin()
  );

-- Notifications
CREATE POLICY "Users read own or org notifications" ON notifications
  FOR SELECT USING (
    user_id = auth.uid()
    OR (organization_id IS NOT NULL AND belongs_to_org(organization_id))
    OR is_platform_admin()
  );

-- Audit Logs
CREATE POLICY "Owners read own org audit logs; admins read all" ON audit_logs
  FOR SELECT USING (
    (organization_id IS NOT NULL AND has_org_role(organization_id, ARRAY['franchise_owner']::app_role[]))
    OR is_platform_admin()
  );
