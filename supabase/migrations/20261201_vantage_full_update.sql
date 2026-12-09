-- =============================================================================
-- VANTAGE ENTERPRISE PLATFORM — FULL BACKEND SQL UPDATE MIGRATION
-- Target: Supabase PostgreSQL 15+ (Run in Supabase SQL Editor)
-- Idempotent: Safe to execute on an existing Vantage schema.
-- Covers:
--   1. Privilege-escalation hardening on handle_new_user() & security_audit_logs RLS
--   2. AI Industrial Alignment & African/Global Youth Labor Market schema fields
--   3. Commercial Intake & B2B Invoices RLS + status-integrity guards
--   4. Verified Vantage Success Badges registry & public verification RPC
--   5. PCI-DSS Masked Visa Developer Gateway transactions & key rotation ledger
--   6. Missing assessment sections seed & performance indexes
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. EXTENSIONS & ENUM HARDENING
-- -----------------------------------------------------------------------------
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";
CREATE EXTENSION IF NOT EXISTS "citext";

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'visa_endpoint_group') THEN
    CREATE TYPE visa_endpoint_group AS ENUM (
      'account_wallet',
      'visa_direct',
      'card_validation',
      'b2b_vpa_pop'
    );
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'visa_tx_status') THEN
    CREATE TYPE visa_tx_status AS ENUM (
      'SUCCESS',
      'UPSTREAM_ERROR',
      'UNCONFIGURED'
    );
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'visa_key_slot') THEN
    CREATE TYPE visa_key_slot AS ENUM ('primary', 'secondary');
  END IF;
END $$;

-- -----------------------------------------------------------------------------
-- 2. SCHEMA UPGRADES ON EXISTING TABLES (IDEMPOTENT)
-- -----------------------------------------------------------------------------

-- Profiles: multi-language defaults (EN, FR, PT)
ALTER TABLE public.profiles
  ALTER COLUMN preferred_languages SET DEFAULT ARRAY['en', 'fr', 'pt']::TEXT[];

-- Assessment Results: Norm groups, Emotional Competencies, Harmonic Forecast & AI Alignment
ALTER TABLE public.assessment_results
  ADD COLUMN IF NOT EXISTS norm_group_id TEXT,
  ADD COLUMN IF NOT EXISTS assessed_categories TEXT[] DEFAULT ARRAY[]::TEXT[],
  ADD COLUMN IF NOT EXISTS emotional_competencies JSONB DEFAULT '{}'::JSONB,
  ADD COLUMN IF NOT EXISTS harmonic_forecast JSONB DEFAULT '{}'::JSONB,
  ADD COLUMN IF NOT EXISTS ai_industrial_alignment JSONB DEFAULT '{}'::JSONB;

-- Occupations: Fix enum default + add AI Industrial Exposure & African Youth Market context
ALTER TABLE public.occupations
  ALTER COLUMN transition_difficulty SET DEFAULT 'Entry / Direct'::transition_difficulty;

ALTER TABLE public.occupations
  ADD COLUMN IF NOT EXISTS ai_resilience_tier TEXT DEFAULT 'AI-Augmented Specialist',
  ADD COLUMN IF NOT EXISTS ai_automation_exposure NUMERIC(5,2) DEFAULT 25.00,
  ADD COLUMN IF NOT EXISTS ai_augmentation_opportunity TEXT,
  ADD COLUMN IF NOT EXISTS youth_employment_outlook TEXT,
  ADD COLUMN IF NOT EXISTS regional_macro_context JSONB DEFAULT '{}'::JSONB;

-- Government Workforce Indicators: Youth unemployment & AI shift metrics
ALTER TABLE public.government_workforce_indicators
  ADD COLUMN IF NOT EXISTS youth_unemployment_rate NUMERIC(5,2),
  ADD COLUMN IF NOT EXISTS ai_disruption_index JSONB DEFAULT '{}'::JSONB;

-- -----------------------------------------------------------------------------
-- 3. VERIFIED VANTAGE SUCCESS BADGES
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.verified_badges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  verification_id TEXT UNIQUE NOT NULL,
  verification_url TEXT NOT NULL,
  digest TEXT NOT NULL,
  user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  candidate_name TEXT NOT NULL,
  country TEXT NOT NULL DEFAULT 'Ghana',
  language TEXT NOT NULL DEFAULT 'en',
  holland_code TEXT NOT NULL,
  expression_archetype TEXT,
  dominant_trait TEXT,
  dominant_sten NUMERIC(4,2),
  cognitive_percentile NUMERIC(5,2),
  ipq_score NUMERIC(5,2),
  emotional_pct NUMERIC(5,2),
  top_career_title TEXT,
  completed_modules_count INTEGER NOT NULL DEFAULT 6,
  success_title TEXT NOT NULL,
  success_description TEXT NOT NULL,
  social_post_copy TEXT NOT NULL,
  competency_highlights JSONB NOT NULL DEFAULT '[]'::JSONB,
  ai_alignment_summary JSONB DEFAULT '{}'::JSONB,
  issued_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- -----------------------------------------------------------------------------
-- 4. VISA GATEWAY AUDIT LEDGER & KEY ROTATION STATE (PCI-DSS MASKED)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.visa_gateway_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  organization_id UUID REFERENCES public.organizations(id) ON DELETE SET NULL,
  endpoint_group visa_endpoint_group NOT NULL,
  operation_id TEXT NOT NULL,
  http_method TEXT NOT NULL CHECK (http_method IN ('GET', 'POST')),
  upstream_path TEXT NOT NULL,
  actor_email CITEXT NOT NULL,
  actor_role TEXT NOT NULL,
  status visa_tx_status NOT NULL,
  http_status INTEGER NOT NULL,
  correlation_id TEXT NOT NULL,
  key_slot visa_key_slot NOT NULL DEFAULT 'primary',
  masked_summary TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.visa_key_rotation_state (
  id TEXT PRIMARY KEY DEFAULT 'default',
  active_slot visa_key_slot NOT NULL DEFAULT 'primary',
  effective_slot visa_key_slot NOT NULL DEFAULT 'primary',
  active_fingerprint TEXT,
  secondary_fingerprint TEXT,
  rotation_count INTEGER NOT NULL DEFAULT 0,
  last_rotated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  last_rotated_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO public.visa_key_rotation_state (id, active_slot, effective_slot, rotation_count)
VALUES ('default', 'primary', 'primary', 0)
ON CONFLICT (id) DO NOTHING;

-- -----------------------------------------------------------------------------
-- 5. TRIGGERS & SECURITY FUNCTION HARDENING
-- -----------------------------------------------------------------------------

DROP TRIGGER IF EXISTS tr_commercial_intake_updated ON public.commercial_intake_requests;
CREATE TRIGGER tr_commercial_intake_updated
  BEFORE UPDATE ON public.commercial_intake_requests
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS tr_visa_rotation_updated ON public.visa_key_rotation_state;
CREATE TRIGGER tr_visa_rotation_updated
  BEFORE UPDATE ON public.visa_key_rotation_state
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- Harden handle_new_user(): block client signup metadata from granting platform_superadmin
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
  default_role user_role := 'individual';
  raw_role TEXT;
  assigned_name TEXT;
BEGIN
  raw_role := LOWER(COALESCE(NEW.raw_user_meta_data->>'role', 'individual'));
  IF raw_role IN ('individual', 'institution_admin', 'government_analyst') THEN
    default_role := raw_role::user_role;
  ELSE
    default_role := 'individual';
  END IF;

  assigned_name := COALESCE(
    NEW.raw_user_meta_data->>'full_name',
    NEW.raw_user_meta_data->>'name',
    split_part(NEW.email, '@', 1)
  );

  INSERT INTO public.profiles (
    id,
    role,
    full_name,
    email,
    country,
    consent_accepted,
    consent_date
  ) VALUES (
    NEW.id,
    default_role,
    assigned_name,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'country', 'Ghana'),
    TRUE,
    NOW()
  )
  ON CONFLICT (id) DO UPDATE SET
    email = EXCLUDED.email,
    full_name = COALESCE(EXCLUDED.full_name, profiles.full_name);

  INSERT INTO public.security_audit_logs (
    user_id,
    actor,
    event_type,
    target_entity,
    status
  ) VALUES (
    NEW.id,
    'auth.provisioning',
    'USER_REGISTERED',
    'profiles/' || NEW.id::text,
    'SUCCESS'
  );

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Safe public badge verification lookup RPC
CREATE OR REPLACE FUNCTION public.verify_success_badge(p_verification_id TEXT)
RETURNS TABLE (
  verification_id TEXT,
  verification_url TEXT,
  digest TEXT,
  candidate_name TEXT,
  country TEXT,
  language TEXT,
  holland_code TEXT,
  expression_archetype TEXT,
  dominant_trait TEXT,
  dominant_sten NUMERIC,
  cognitive_percentile NUMERIC,
  ipq_score NUMERIC,
  emotional_pct NUMERIC,
  top_career_title TEXT,
  completed_modules_count INTEGER,
  success_title TEXT,
  success_description TEXT,
  social_post_copy TEXT,
  competency_highlights JSONB,
  ai_alignment_summary JSONB,
  issued_at TIMESTAMPTZ
) AS $$
  SELECT
    vb.verification_id,
    vb.verification_url,
    vb.digest,
    vb.candidate_name,
    vb.country,
    vb.language,
    vb.holland_code,
    vb.expression_archetype,
    vb.dominant_trait,
    vb.dominant_sten,
    vb.cognitive_percentile,
    vb.ipq_score,
    vb.emotional_pct,
    vb.top_career_title,
    vb.completed_modules_count,
    vb.success_title,
    vb.success_description,
    vb.social_post_copy,
    vb.competency_highlights,
    vb.ai_alignment_summary,
    vb.issued_at
  FROM public.verified_badges vb
  WHERE UPPER(vb.verification_id) = UPPER(TRIM(p_verification_id))
  LIMIT 1;
$$ LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public;

-- -----------------------------------------------------------------------------
-- 6. ROW LEVEL SECURITY (RLS) FOR NEW & EXISTING TABLES
-- -----------------------------------------------------------------------------

ALTER TABLE public.commercial_intake_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.verified_badges ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.visa_gateway_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.visa_key_rotation_state ENABLE ROW LEVEL SECURITY;

-- Commercial Intake & Invoices RLS
DROP POLICY IF EXISTS "Users can view own commercial requests" ON public.commercial_intake_requests;
CREATE POLICY "Users can view own commercial requests"
  ON public.commercial_intake_requests FOR SELECT
  TO authenticated
  USING (user_id = auth.uid() OR public.is_superadmin());

DROP POLICY IF EXISTS "Authenticated users can submit commercial requests" ON public.commercial_intake_requests;
CREATE POLICY "Authenticated users can submit commercial requests"
  ON public.commercial_intake_requests FOR INSERT
  TO authenticated
  WITH CHECK (
    (user_id IS NULL OR user_id = auth.uid())
    AND status IN ('new', 'in_review')
    AND COALESCE(payment_status, 'pending') = 'pending'
  );

DROP POLICY IF EXISTS "Superadmin can manage all commercial requests" ON public.commercial_intake_requests;
CREATE POLICY "Superadmin can manage all commercial requests"
  ON public.commercial_intake_requests FOR ALL
  TO authenticated
  USING (public.is_superadmin())
  WITH CHECK (public.is_superadmin());

-- Verified Badges RLS
DROP POLICY IF EXISTS "Public can verify issued badges" ON public.verified_badges;
CREATE POLICY "Public can verify issued badges"
  ON public.verified_badges FOR SELECT
  TO authenticated, anon
  USING (TRUE);

DROP POLICY IF EXISTS "Users can insert own verified badges" ON public.verified_badges;
CREATE POLICY "Users can insert own verified badges"
  ON public.verified_badges FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid() OR public.is_superadmin());

DROP POLICY IF EXISTS "Superadmin can manage verified badges" ON public.verified_badges;
CREATE POLICY "Superadmin can manage verified badges"
  ON public.verified_badges FOR ALL
  TO authenticated
  USING (public.is_superadmin())
  WITH CHECK (public.is_superadmin());

-- Visa Gateway Transactions RLS (Strict tenant + role isolation)
DROP POLICY IF EXISTS "Authorized users view scoped visa transactions" ON public.visa_gateway_transactions;
CREATE POLICY "Authorized users view scoped visa transactions"
  ON public.visa_gateway_transactions FOR SELECT
  TO authenticated
  USING (
    public.is_superadmin()
    OR user_id = auth.uid()
    OR (
      public.get_current_user_role() = 'institution_admin'
      AND organization_id IS NOT NULL
      AND organization_id = public.get_current_user_org_id()
    )
  );

DROP POLICY IF EXISTS "Authenticated callers log own visa transactions" ON public.visa_gateway_transactions;
CREATE POLICY "Authenticated callers log own visa transactions"
  ON public.visa_gateway_transactions FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid() OR public.is_superadmin());

-- Visa Key Rotation State RLS (Superadmin only)
DROP POLICY IF EXISTS "Superadmin manages visa key rotation state" ON public.visa_key_rotation_state;
CREATE POLICY "Superadmin manages visa key rotation state"
  ON public.visa_key_rotation_state FOR ALL
  TO authenticated
  USING (public.is_superadmin())
  WITH CHECK (public.is_superadmin());

-- Enterprise Campaigns: allow server-bridged organization_name & nullable created_by
ALTER TABLE public.enterprise_campaigns
  ADD COLUMN IF NOT EXISTS organization_name TEXT;
ALTER TABLE public.enterprise_campaigns
  ALTER COLUMN created_by DROP NOT NULL;

-- Campaign Invitations RLS (Org admins can manage, candidates can view own)
ALTER TABLE public.campaign_invitations ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Org admins can manage invitations" ON public.campaign_invitations;
CREATE POLICY "Org admins can manage invitations"
  ON public.campaign_invitations FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.enterprise_campaigns
      WHERE enterprise_campaigns.id = campaign_invitations.campaign_id
        AND enterprise_campaigns.organization_id = public.get_current_user_org_id()
    ) OR public.is_superadmin()
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.enterprise_campaigns
      WHERE enterprise_campaigns.id = campaign_invitations.campaign_id
        AND enterprise_campaigns.organization_id = public.get_current_user_org_id()
    ) OR public.is_superadmin()
  );

-- Harden security_audit_logs insert policy
DROP POLICY IF EXISTS "System can append audit logs" ON public.security_audit_logs;
CREATE POLICY "System can append audit logs"
  ON public.security_audit_logs FOR INSERT
  TO authenticated
  WITH CHECK (user_id IS NULL OR user_id = auth.uid() OR public.is_superadmin());

-- -----------------------------------------------------------------------------
-- 7. PERFORMANCE INDEXES
-- -----------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_verified_badges_verification_id
  ON public.verified_badges (UPPER(verification_id));
CREATE INDEX IF NOT EXISTS idx_verified_badges_user
  ON public.verified_badges (user_id);
CREATE INDEX IF NOT EXISTS idx_visa_tx_org_created
  ON public.visa_gateway_transactions (organization_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_visa_tx_user_created
  ON public.visa_gateway_transactions (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_visa_tx_correlation
  ON public.visa_gateway_transactions (correlation_id);
CREATE INDEX IF NOT EXISTS idx_commercial_intake_ref
  ON public.commercial_intake_requests (reference_id);
CREATE INDEX IF NOT EXISTS idx_commercial_intake_user
  ON public.commercial_intake_requests (user_id);

-- -----------------------------------------------------------------------------
-- 8. SEED REMAINING ASSESSMENT SECTIONS (IDEMPOTENT)
-- -----------------------------------------------------------------------------
INSERT INTO public.assessment_sections (id, title, category, description, scientific_foundation, instructions, estimated_minutes, is_timed, total_time_seconds)
VALUES
(
  'sec_skills',
  'Applied Workplace & Digital Competencies',
  'workplace_skills',
  'Assesses practical proficiency across digital engineering, leadership, communication, and AI-augmented workflows.',
  'O*NET Work Styles & ISCO-08 Digital Transformation Competency Matrix',
  'Rate your applied execution capability and select authentic behavioral responses.',
  6,
  FALSE,
  NULL
),
(
  'sec_values',
  'Core Career Motivators & Work Values',
  'career_values',
  'Identifies intrinsic and extrinsic drivers including Autonomy, Social Impact, Innovation, and Stability.',
  'Super Work Values Inventory & Self-Determination Theory',
  'Indicate how important each workplace value is to your long-term career satisfaction.',
  5,
  FALSE,
  NULL
),
(
  'sec_emotional',
  'Emotional Intelligence & Interpersonal Resilience',
  'emotional_competencies',
  'Evaluates self-awareness, emotional regulation, empathy, and collaborative leadership in high-velocity teams.',
  'Mayer-Salovey-Caruso Four-Branch Emotional Intelligence Model',
  'Select the response that best reflects your typical interpersonal approach.',
  6,
  FALSE,
  NULL
)
ON CONFLICT (id) DO NOTHING;
