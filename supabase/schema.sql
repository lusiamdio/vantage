-- =============================================================================
-- VANTAGE ENTERPRISE PSYCHOMETRIC & CAREER INTELLIGENCE PLATFORM
-- PRODUCTION SUPABASE POSTGRESQL BACKEND SCHEMA & RLS SUITE
-- =============================================================================
-- Features:
--   - Full role separation: individual, institution_admin, government_analyst, platform_superadmin
--   - Integrates with Supabase Auth (auth.users)
--   - 100% Row Level Security (RLS) enforcement across all tables
--   - 2PL-IRT psychometric instrument registry & candidate item response telemetry
--   - Differential Item Functioning (DIF) invariance audits & bias tracking
--   - High-throughput ISCO-08 occupational matching & personalized career roadmaps
--   - Institutional cohort talent analytics with strict k-anonymity (k >= 5) safeguards
--   - Sub-Saharan national labor intelligence indicators (B2G)
--   - FIPS 180-4 SHA-256 cryptographic audit logs & statutory compliance trail (POPIA, NDPA, GDPR)
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. EXTENSIONS
-- -----------------------------------------------------------------------------
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";
CREATE EXTENSION IF NOT EXISTS "citext";

-- -----------------------------------------------------------------------------
-- 2. CUSTOM TYPES & ENUMS
-- -----------------------------------------------------------------------------
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'user_role') THEN
    CREATE TYPE user_role AS ENUM (
      'individual',
      'institution_admin',
      'government_analyst',
      'platform_superadmin'
    );
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'assessment_category') THEN
    CREATE TYPE assessment_category AS ENUM (
      'personality_big_five',
      'career_interests_riasec',
      'cognitive_aptitude',
      'workplace_skills',
      'career_values',
      'emotional_competencies'
    );
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'question_format') THEN
    CREATE TYPE question_format AS ENUM (
      'likert_5',
      'likert_7',
      'multiple_choice',
      'scenario_judgement',
      'numerical_problem',
      'abstract_pattern',
      'ranking'
    );
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'difficulty_level') THEN
    CREATE TYPE difficulty_level AS ENUM ('easy', 'moderate', 'advanced');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'session_status') THEN
    CREATE TYPE session_status AS ENUM ('in_progress', 'completed', 'abandoned');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'sten_band') THEN
    CREATE TYPE sten_band AS ENUM ('Low', 'Moderate', 'High', 'Very High');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'cognitive_band') THEN
    CREATE TYPE cognitive_band AS ENUM ('Superior', 'Above Average', 'Average', 'Developing');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'demand_tier') THEN
    CREATE TYPE demand_tier AS ENUM (
      'Exponential Growth',
      'High National Demand',
      'Stable Professional',
      'Transformational'
    );
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'transition_difficulty') THEN
    CREATE TYPE transition_difficulty AS ENUM (
      'Entry / Direct',
      'Moderate Bridge Needed',
      'Specialized Degree Required'
    );
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'organization_type') THEN
    CREATE TYPE organization_type AS ENUM (
      'University',
      'Enterprise HR',
      'Vocational Academy',
      'Government Agency'
    );
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'campaign_status') THEN
    CREATE TYPE campaign_status AS ENUM ('Draft', 'Active', 'Paused', 'Completed', 'Archived');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'invitation_status') THEN
    CREATE TYPE invitation_status AS ENUM ('pending', 'started', 'completed', 'expired');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'visa_endpoint_group') THEN
    CREATE TYPE visa_endpoint_group AS ENUM (
      'account_wallet',
      'visa_direct',
      'card_validation',
      'b2b_vpa_pop'
    );
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'visa_tx_status') THEN
    CREATE TYPE visa_tx_status AS ENUM ('SUCCESS', 'UPSTREAM_ERROR', 'UNCONFIGURED');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'visa_key_slot') THEN
    CREATE TYPE visa_key_slot AS ENUM ('primary', 'secondary');
  END IF;
END $$;

-- -----------------------------------------------------------------------------
-- 3. ORGANIZATIONS & TENANTS (B2B / B2G)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.organizations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  type organization_type NOT NULL DEFAULT 'University',
  slug TEXT UNIQUE NOT NULL,
  domain TEXT,
  country TEXT NOT NULL DEFAULT 'Ghana',
  city TEXT,
  verified BOOLEAN NOT NULL DEFAULT FALSE,
  license_tier TEXT NOT NULL DEFAULT 'Institutional Standard',
  max_cohort_seats INTEGER NOT NULL DEFAULT 500,
  active_cohort_seats INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- -----------------------------------------------------------------------------
-- 4. USER PROFILES (1:1 with auth.users)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role user_role NOT NULL DEFAULT 'individual',
  full_name TEXT NOT NULL,
  email CITEXT NOT NULL,
  country TEXT NOT NULL DEFAULT 'Ghana',
  city TEXT NOT NULL DEFAULT 'Accra',
  age_band TEXT NOT NULL DEFAULT '19-24 (University/Grad)',
  current_status TEXT NOT NULL DEFAULT 'University Student',
  educational_background TEXT DEFAULT 'BSc Undergraduate',
  target_industries TEXT[] DEFAULT ARRAY['Technology & Cloud Infrastructure'],
  preferred_languages TEXT[] DEFAULT ARRAY['en', 'fr', 'pt'],
  extracted_skills TEXT[] DEFAULT ARRAY[]::TEXT[],
  settings JSONB DEFAULT '{}'::JSONB,
  organization_id UUID REFERENCES public.organizations(id) ON DELETE SET NULL,
  consent_accepted BOOLEAN NOT NULL DEFAULT TRUE,
  consent_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Organization Memberships (Multi-Tenant Access)
CREATE TABLE IF NOT EXISTS public.organization_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role_in_org TEXT NOT NULL DEFAULT 'member', -- 'owner', 'admin', 'evaluator', 'member'
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(organization_id, user_id)
);

-- -----------------------------------------------------------------------------
-- 5. PSYCHOMETRIC INSTRUMENTS, SECTIONS & ITEMS
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.assessment_sections (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  category assessment_category NOT NULL,
  description TEXT NOT NULL,
  scientific_foundation TEXT NOT NULL,
  instructions TEXT NOT NULL,
  estimated_minutes INTEGER NOT NULL DEFAULT 6,
  is_timed BOOLEAN NOT NULL DEFAULT FALSE,
  total_time_seconds INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.assessment_questions (
  id TEXT PRIMARY KEY,
  section_id TEXT NOT NULL REFERENCES public.assessment_sections(id) ON DELETE CASCADE,
  category assessment_category NOT NULL,
  dimension TEXT NOT NULL,
  facet TEXT,
  prompt TEXT NOT NULL,
  format question_format NOT NULL DEFAULT 'likert_5',
  options JSONB NOT NULL DEFAULT '[]'::JSONB,
  is_reverse_scored BOOLEAN NOT NULL DEFAULT FALSE,
  time_limit_seconds INTEGER,
  difficulty_level difficulty_level DEFAULT 'moderate',
  scenario_context TEXT,
  pattern_svg_data TEXT,
  irt_discrimination_a NUMERIC(4,2) DEFAULT 1.20,
  irt_difficulty_b NUMERIC(4,2) DEFAULT 0.00,
  dif_status TEXT DEFAULT 'Invariant (Zero Bias)',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- -----------------------------------------------------------------------------
-- 6. ASSESSMENT SESSIONS & CANDIDATE ITEM RESPONSES
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.assessment_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  organization_id UUID REFERENCES public.organizations(id) ON DELETE SET NULL,
  campaign_id UUID,
  status session_status NOT NULL DEFAULT 'in_progress',
  current_section_id TEXT REFERENCES public.assessment_sections(id),
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at TIMESTAMPTZ,
  total_duration_ms INTEGER DEFAULT 0,
  client_metadata JSONB DEFAULT '{}'::JSONB
);

CREATE TABLE IF NOT EXISTS public.candidate_responses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL REFERENCES public.assessment_sessions(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  question_id TEXT NOT NULL REFERENCES public.assessment_questions(id) ON DELETE RESTRICT,
  category assessment_category NOT NULL,
  dimension TEXT NOT NULL,
  selected_option_id TEXT NOT NULL,
  numeric_value NUMERIC(6,2),
  reaction_time_ms INTEGER NOT NULL DEFAULT 0,
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(session_id, question_id)
);

-- -----------------------------------------------------------------------------
-- 7. COMPUTED PSYCHOMETRIC DOSSIERS & RESULTS
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.assessment_results (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID UNIQUE NOT NULL REFERENCES public.assessment_sessions(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  assessment_version TEXT NOT NULL DEFAULT 'v2.4-SubSaharanNorms',
  norm_group_id TEXT,
  assessed_categories TEXT[] DEFAULT ARRAY[]::TEXT[],
  validity JSONB NOT NULL,
  big_five JSONB NOT NULL,
  riasec JSONB NOT NULL,
  cognitive JSONB NOT NULL,
  career_values JSONB NOT NULL DEFAULT '[]'::JSONB,
  skills JSONB NOT NULL DEFAULT '[]'::JSONB,
  emotional_competencies JSONB DEFAULT '{}'::JSONB,
  harmonic_forecast JSONB DEFAULT '{}'::JSONB,
  ai_industrial_alignment JSONB DEFAULT '{}'::JSONB,
  sha256_checksum TEXT NOT NULL,
  completed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- -----------------------------------------------------------------------------
-- 8. OCCUPATIONS & LABOUR TAXONOMY (ISCO-08 MAPPED)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.occupations (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  isco_code TEXT NOT NULL,
  industry TEXT NOT NULL,
  riasec_code TEXT NOT NULL,
  demand_tier demand_tier NOT NULL DEFAULT 'High National Demand',
  salary_estimates JSONB NOT NULL,
  job_description TEXT NOT NULL,
  key_responsibilities TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  essential_skills TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  recommended_qualifications TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  african_academic_hubs TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  global_certifications TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  psychometric_evidence_explanation TEXT NOT NULL,
  growth_pathway TEXT NOT NULL,
  transition_difficulty transition_difficulty NOT NULL DEFAULT 'Entry / Direct',
  ideal_riasec_weights JSONB NOT NULL DEFAULT '{}'::JSONB,
  ideal_big_five_stens JSONB NOT NULL DEFAULT '{}'::JSONB,
  min_cognitive_percentile NUMERIC(5,2) DEFAULT 50.0,
  ai_resilience_tier TEXT DEFAULT 'AI-Augmented Specialist',
  ai_automation_exposure NUMERIC(5,2) DEFAULT 25.00,
  ai_augmentation_opportunity TEXT,
  youth_employment_outlook TEXT,
  regional_macro_context JSONB DEFAULT '{}'::JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- -----------------------------------------------------------------------------
-- 9. CAREER RECOMMENDATIONS & MILESTONE ROADMAPS
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.career_recommendations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  result_id UUID NOT NULL REFERENCES public.assessment_results(id) ON DELETE CASCADE,
  occupation_id TEXT NOT NULL REFERENCES public.occupations(id) ON DELETE CASCADE,
  overall_match_score NUMERIC(5,2) NOT NULL,
  riasec_congruence_pct NUMERIC(5,2) NOT NULL,
  personality_fit_pct NUMERIC(5,2) NOT NULL,
  cognitive_suitability_pct NUMERIC(5,2) NOT NULL,
  skills_readiness_pct NUMERIC(5,2) NOT NULL,
  rank_order INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(result_id, occupation_id)
);

CREATE TABLE IF NOT EXISTS public.career_roadmaps (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  occupation_id TEXT NOT NULL REFERENCES public.occupations(id) ON DELETE CASCADE,
  phase TEXT NOT NULL, -- e.g. '0-3 Months (Immediate Skills)'
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  category TEXT NOT NULL, -- 'Skill Acquisition', 'Academic / Degree', 'Certification', etc.
  completed BOOLEAN NOT NULL DEFAULT FALSE,
  completed_at TIMESTAMPTZ,
  resource_link TEXT,
  order_index INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- -----------------------------------------------------------------------------
-- 10. ENTERPRISE CAMPAIGNS & INVITATIONS (B2B)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.enterprise_campaigns (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  organization_name TEXT,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  target_role TEXT NOT NULL DEFAULT 'Software Engineers & Data Analysts',
  candidates_invited INTEGER NOT NULL DEFAULT 0,
  completed_count INTEGER NOT NULL DEFAULT 0,
  cut_off_sten NUMERIC(3,1) NOT NULL DEFAULT 7.0,
  deadline DATE NOT NULL,
  status campaign_status NOT NULL DEFAULT 'Active',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Add foreign key back to assessment_sessions
ALTER TABLE public.assessment_sessions
  DROP CONSTRAINT IF EXISTS fk_sessions_campaign,
  ADD CONSTRAINT fk_sessions_campaign
  FOREIGN KEY (campaign_id) REFERENCES public.enterprise_campaigns(id) ON DELETE SET NULL;

CREATE TABLE IF NOT EXISTS public.campaign_invitations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id UUID NOT NULL REFERENCES public.enterprise_campaigns(id) ON DELETE CASCADE,
  candidate_email CITEXT NOT NULL,
  candidate_user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  token TEXT UNIQUE NOT NULL DEFAULT encode(gen_random_bytes(24), 'hex'),
  status invitation_status NOT NULL DEFAULT 'pending',
  invited_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at TIMESTAMPTZ,
  UNIQUE(campaign_id, candidate_email)
);

-- -----------------------------------------------------------------------------
-- 11. NATIONAL WORKFORCE TELEMETRY (B2G LABOUR INTELLIGENCE)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.government_workforce_indicators (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  country_code TEXT NOT NULL, -- 'kenya', 'south_africa', 'nigeria', 'ghana', 'rwanda'
  country_name TEXT NOT NULL,
  reporting_year INTEGER NOT NULL DEFAULT 2026,
  reporting_quarter INTEGER NOT NULL DEFAULT 4,
  active_labor_surveys INTEGER NOT NULL DEFAULT 0,
  total_youth_assessed INTEGER NOT NULL DEFAULT 0,
  regions JSONB NOT NULL DEFAULT '[]'::JSONB,
  critical_shortage_occupations JSONB NOT NULL DEFAULT '[]'::JSONB,
  youth_vs_market_demand JSONB NOT NULL DEFAULT '[]'::JSONB,
  youth_unemployment_rate NUMERIC(5,2),
  ai_disruption_index JSONB DEFAULT '{}'::JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(country_code, reporting_year, reporting_quarter)
);

-- -----------------------------------------------------------------------------
-- 12. DIFFERENTIAL ITEM FUNCTIONING (DIF) & FAIRNESS AUDITS
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.dif_calibration_audits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  item_id TEXT NOT NULL REFERENCES public.assessment_questions(id) ON DELETE CASCADE,
  focal_group TEXT NOT NULL, -- e.g. 'Francophone West Africa', 'Rural Sub-group'
  reference_group TEXT NOT NULL DEFAULT 'Urban Benchmark Sample',
  mantel_haenszel_chi_sq NUMERIC(6,3) NOT NULL,
  delta_dif_metric NUMERIC(6,3) NOT NULL,
  classification TEXT NOT NULL DEFAULT 'A (Negligible DIF)', -- ETS A, B, C standard
  invariance_confirmed BOOLEAN NOT NULL DEFAULT TRUE,
  auditor_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  audit_timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  notes TEXT
);

-- -----------------------------------------------------------------------------
-- 13. STATUTORY SECURITY AUDIT LOGS (POPIA / NDPA / GDPR / OWASP)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.security_audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  actor TEXT NOT NULL,
  event_type TEXT NOT NULL, -- e.g. 'AUTH_SSO_LOGIN', 'CALC_RECORD_CHECKSUM', 'RIGHT_TO_ERASURE', 'COHORT_BATCH_QUERY'
  target_entity TEXT NOT NULL,
  record_digest TEXT, -- SHA-256 hash of accessed or modified record
  ip_address INET,
  user_agent TEXT,
  statutory_basis TEXT DEFAULT 'POPIA Section 11 & GDPR Article 22',
  status TEXT NOT NULL DEFAULT 'SUCCESS',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- -----------------------------------------------------------------------------
-- 13B. COMMERCIAL INTAKE, INVOICES & ERASURE QUEUE
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.commercial_intake_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  intake_type TEXT NOT NULL, -- 'b2b_rfp', 'b2g_consultation', 'b2b_invoice', 'erasure_request'
  reference_id TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  contact_name TEXT NOT NULL,
  contact_email CITEXT NOT NULL,
  organization_name TEXT NOT NULL,
  organization_id UUID REFERENCES public.organizations(id) ON DELETE SET NULL,
  country TEXT,
  volume_or_tier TEXT,
  pending_max_seats INTEGER,
  pending_license_tier TEXT,
  amount NUMERIC(12,2),
  expected_amount_usd NUMERIC(12,2),
  currency TEXT,
  payment_method TEXT,
  payment_status TEXT DEFAULT 'pending',
  status TEXT NOT NULL DEFAULT 'new',
  tremendous_invoice_id TEXT,
  gateway_settlement_id TEXT,
  settled_at TIMESTAMPTZ,
  user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.commercial_intake_requests
  ADD COLUMN IF NOT EXISTS organization_id UUID REFERENCES public.organizations(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS pending_max_seats INTEGER,
  ADD COLUMN IF NOT EXISTS pending_license_tier TEXT,
  ADD COLUMN IF NOT EXISTS expected_amount_usd NUMERIC(12,2),
  ADD COLUMN IF NOT EXISTS tremendous_invoice_id TEXT,
  ADD COLUMN IF NOT EXISTS stripe_session_id TEXT,
  ADD COLUMN IF NOT EXISTS stripe_invoice_id TEXT,
  ADD COLUMN IF NOT EXISTS gateway_settlement_id TEXT,
  ADD COLUMN IF NOT EXISTS settled_at TIMESTAMPTZ;

-- -----------------------------------------------------------------------------
-- 13B-2. STRIPE & INSTITUTIONAL TENANT PAYOUT LEDGER (SERVER SERVICE ROLE ONLY)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.tremendous_payout_ledger (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID REFERENCES public.organizations(id) ON DELETE SET NULL,
  invoice_reference_id TEXT,
  tremendous_order_id TEXT,
  tremendous_reward_id TEXT,
  recipient_email CITEXT NOT NULL,
  recipient_name TEXT NOT NULL,
  amount NUMERIC(12,2) NOT NULL CHECK (amount > 0),
  currency_code TEXT NOT NULL DEFAULT 'USD',
  amount_usd NUMERIC(12,2) NOT NULL CHECK (amount_usd > 0),
  status TEXT NOT NULL DEFAULT 'reserved' CHECK (status IN ('reserved', 'disbursed', 'canceled', 'failed')),
  correlation_id TEXT UNIQUE NOT NULL,
  actor_user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  actor_email CITEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.tremendous_payout_ledger
  ADD COLUMN IF NOT EXISTS stripe_transfer_id TEXT,
  ADD COLUMN IF NOT EXISTS stripe_payout_id TEXT;

-- -----------------------------------------------------------------------------
-- 13B-3. SHARED DISTRIBUTED RATE LIMIT BUCKETS (SERVER SERVICE ROLE ONLY)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.rate_limit_buckets (
  bucket_key TEXT PRIMARY KEY,
  request_count INTEGER NOT NULL DEFAULT 1,
  reset_at TIMESTAMPTZ NOT NULL
);

-- -----------------------------------------------------------------------------
-- 13C. VERIFIED VANTAGE SUCCESS BADGES & CREDENTIAL VERIFICATION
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
-- 13D. VISA GATEWAY TRANSACTIONS & KEY ROTATION LEDGER (PCI-DSS MASKED)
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

-- -----------------------------------------------------------------------------
-- 14. HELPER FUNCTIONS & TRIGGERS
-- -----------------------------------------------------------------------------

-- Trigger function: Automatically set updated_at
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply updated_at trigger across relevant tables
DROP TRIGGER IF EXISTS tr_organizations_updated ON public.organizations;
CREATE TRIGGER tr_organizations_updated
  BEFORE UPDATE ON public.organizations
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS tr_profiles_updated ON public.profiles;
CREATE TRIGGER tr_profiles_updated
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS tr_career_roadmaps_updated ON public.career_roadmaps;
CREATE TRIGGER tr_career_roadmaps_updated
  BEFORE UPDATE ON public.career_roadmaps
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS tr_enterprise_campaigns_updated ON public.enterprise_campaigns;
CREATE TRIGGER tr_enterprise_campaigns_updated
  BEFORE UPDATE ON public.enterprise_campaigns
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS tr_government_workforce_updated ON public.government_workforce_indicators;
CREATE TRIGGER tr_government_workforce_updated
  BEFORE UPDATE ON public.government_workforce_indicators
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS tr_commercial_intake_updated ON public.commercial_intake_requests;
CREATE TRIGGER tr_commercial_intake_updated
  BEFORE UPDATE ON public.commercial_intake_requests
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS tr_visa_rotation_updated ON public.visa_key_rotation_state;
CREATE TRIGGER tr_visa_rotation_updated
  BEFORE UPDATE ON public.visa_key_rotation_state
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- Trigger function: Synchronize profile on new auth.users signup (strictly defaults to lowest role)
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
  default_role public.user_role := 'individual';
  assigned_name TEXT;
  assigned_email TEXT;
  assigned_country TEXT;
BEGIN
  -- Security: Never honor client-supplied role or organization claims in raw_user_meta_data.
  -- All self-registered accounts start as 'individual' with no organization tenant.
  assigned_email := COALESCE(NULLIF(TRIM(NEW.email), ''), NEW.id::TEXT || '@pending.invalid');
  assigned_name := COALESCE(
    NULLIF(TRIM(NEW.raw_user_meta_data->>'full_name'), ''),
    NULLIF(TRIM(NEW.raw_user_meta_data->>'name'), ''),
    NULLIF(split_part(assigned_email, '@', 1), ''),
    'Vantage Member'
  );
  assigned_country := COALESCE(NULLIF(TRIM(NEW.raw_user_meta_data->>'country'), ''), 'Ghana');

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
    assigned_email,
    assigned_country,
    TRUE,
    NOW()
  )
  ON CONFLICT (id) DO UPDATE SET
    email = EXCLUDED.email,
    full_name = COALESCE(NULLIF(TRIM(EXCLUDED.full_name), ''), public.profiles.full_name);

  -- Log audit record without blocking account provisioning if audit logging warns
  BEGIN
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
      'profiles/' || NEW.id::TEXT,
      'SUCCESS'
    );
  EXCEPTION WHEN OTHERS THEN
    RAISE WARNING 'handle_new_user audit log skipped: %', SQLERRM;
  END;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions;

-- Wire auth.users trigger
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Trigger function: Prevent non-superadmin / non-service-role users from escalating role or changing organization_id
CREATE OR REPLACE FUNCTION public.protect_profile_privileges()
RETURNS TRIGGER AS $$
DECLARE
  jwt_role TEXT := COALESCE(current_setting('request.jwt.claim.role', true), '');
BEGIN
  IF current_user NOT IN ('postgres', 'supabase_admin')
     AND jwt_role <> 'service_role'
     AND NOT public.is_superadmin() THEN
    IF NEW.role IS DISTINCT FROM OLD.role THEN
      RAISE EXCEPTION 'Forbidden: role changes require administrator or service-role authorization.';
    END IF;
    IF NEW.organization_id IS DISTINCT FROM OLD.organization_id THEN
      RAISE EXCEPTION 'Forbidden: organization membership must be granted by a verified organization administrator.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions;

DROP TRIGGER IF EXISTS tr_profiles_protect_privileged_cols ON public.profiles;
CREATE TRIGGER tr_profiles_protect_privileged_cols
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.protect_profile_privileges();

-- Trigger function: Preserve server HMAC-SHA256 digest when supplied; fallback SHA-256 only if empty
CREATE OR REPLACE FUNCTION public.compute_result_sha256()
RETURNS TRIGGER AS $$
DECLARE
  canonical_payload TEXT;
BEGIN
  IF NEW.sha256_checksum IS NULL OR LENGTH(TRIM(NEW.sha256_checksum)) < 32 THEN
    canonical_payload := NEW.id::TEXT || ':' || NEW.user_id::TEXT || ':' ||
                         COALESCE(NEW.riasec->>'hollandCode', '') || ':' ||
                         COALESCE(NEW.cognitive->>'overallPercentile', '0') || ':' ||
                         NEW.completed_at::TEXT;
    NEW.sha256_checksum := encode(digest(canonical_payload, 'sha256'), 'hex');
  END IF;

  INSERT INTO public.security_audit_logs (
    user_id,
    actor,
    event_type,
    target_entity,
    record_digest,
    status
  ) VALUES (
    NEW.user_id,
    'scoringEngine.hmac',
    'ASSESSMENT_COMPLETED',
    'assessment_results/' || NEW.id::TEXT,
    LEFT(NEW.sha256_checksum, 16),
    'SUCCESS'
  );

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public, extensions;

DROP TRIGGER IF EXISTS tr_assessment_results_sha256 ON public.assessment_results;
CREATE TRIGGER tr_assessment_results_sha256
  BEFORE INSERT OR UPDATE OF riasec, cognitive, big_five ON public.assessment_results
  FOR EACH ROW EXECUTE FUNCTION public.compute_result_sha256();

-- Security Helper Functions for RLS
CREATE OR REPLACE FUNCTION public.get_current_user_role()
RETURNS public.user_role AS $$
  SELECT role FROM public.profiles WHERE id = auth.uid();
$$ LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, extensions;

CREATE OR REPLACE FUNCTION public.get_current_user_org_id()
RETURNS UUID AS $$
  SELECT organization_id FROM public.profiles WHERE id = auth.uid();
$$ LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, extensions;

CREATE OR REPLACE FUNCTION public.is_superadmin()
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE id = auth.uid() AND role = 'platform_superadmin'
  );
$$ LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, extensions;

CREATE OR REPLACE FUNCTION public.is_verified_org_admin(target_org_id UUID)
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.organization_members om
    JOIN public.organizations o ON o.id = om.organization_id
    WHERE om.organization_id = target_org_id
      AND om.user_id = auth.uid()
      AND om.role_in_org IN ('owner', 'admin')
      AND o.verified = TRUE
  );
$$ LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, extensions;

-- Stored Procedure: Aggregated Cohort Analytics with k-anonymity (k >= 5)
CREATE OR REPLACE FUNCTION public.get_cohort_analytics(
  target_org_id UUID,
  min_k INTEGER DEFAULT 5
)
RETURNS JSONB AS $$
DECLARE
  total_count INTEGER;
  result JSONB;
BEGIN
  IF NOT (
    public.is_superadmin() OR
    public.is_verified_org_admin(target_org_id)
  ) THEN
    RAISE EXCEPTION 'Access denied: caller does not have verified administrative privileges for this organization.';
  END IF;

  SELECT COUNT(*) INTO total_count
  FROM public.assessment_sessions
  WHERE organization_id = target_org_id AND status = 'completed';

  IF total_count < min_k THEN
    RETURN jsonb_build_object(
      'status', 'ANONYMITY_THRESHOLD_NOT_MET',
      'min_required', min_k,
      'current_count', total_count,
      'message', 'Cohort analytics suppressed to safeguard candidate privacy (POPIA/NDPA minimum group size rule).'
    );
  END IF;

  SELECT jsonb_build_object(
    'organization_id', target_org_id,
    'total_candidates', total_count,
    'avg_cognitive_percentile', ROUND(AVG((r.cognitive->>'overallPercentile')::NUMERIC), 2),
    'generated_at', NOW()
  ) INTO result
  FROM public.assessment_sessions s
  JOIN public.assessment_results r ON r.session_id = s.id
  WHERE s.organization_id = target_org_id AND s.status = 'completed';

  RETURN result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Restrict direct RPC badge inspection exclusively to service_role (verified with HMAC on API)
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

REVOKE ALL ON FUNCTION public.verify_success_badge(TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.verify_success_badge(TEXT) TO service_role;

-- -----------------------------------------------------------------------------
-- 15. ROW LEVEL SECURITY (RLS) POLICIES
-- -----------------------------------------------------------------------------

ALTER TABLE public.organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organization_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assessment_sections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assessment_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assessment_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.candidate_responses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assessment_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.occupations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.career_recommendations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.career_roadmaps ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.enterprise_campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.campaign_invitations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.government_workforce_indicators ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.dif_calibration_audits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.security_audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.commercial_intake_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.verified_badges ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.visa_gateway_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.visa_key_rotation_state ENABLE ROW LEVEL SECURITY;

-- Organizations Policies
DROP POLICY IF EXISTS "Public or members can read organizations" ON public.organizations;
CREATE POLICY "Public or members can read organizations"
  ON public.organizations FOR SELECT
  TO authenticated, anon
  USING (
    verified = TRUE OR
    public.is_superadmin() OR
    EXISTS (
      SELECT 1 FROM public.organization_members
      WHERE organization_id = organizations.id AND user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Org admins or superadmin can update organization" ON public.organizations;
CREATE POLICY "Org admins or superadmin can update organization"
  ON public.organizations FOR UPDATE
  TO authenticated
  USING (
    public.is_superadmin() OR
    public.is_verified_org_admin(organizations.id)
  )
  WITH CHECK (
    public.is_superadmin() OR
    (public.is_verified_org_admin(organizations.id) AND verified = TRUE)
  );

-- Profiles Policies
DROP POLICY IF EXISTS "Users can read own profile" ON public.profiles;
CREATE POLICY "Users can read own profile"
  ON public.profiles FOR SELECT
  TO authenticated
  USING (
    id = auth.uid() OR
    public.is_superadmin() OR
    (
      public.get_current_user_role() = 'institution_admin' AND
      profiles.organization_id IS NOT NULL AND
      public.is_verified_org_admin(profiles.organization_id)
    )
  );

DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING (id = auth.uid() OR public.is_superadmin())
  WITH CHECK (id = auth.uid() OR public.is_superadmin());

-- Organization Members Policies
DROP POLICY IF EXISTS "Members can view membership" ON public.organization_members;
CREATE POLICY "Members can view membership"
  ON public.organization_members FOR SELECT
  TO authenticated
  USING (
    user_id = auth.uid() OR
    public.is_superadmin() OR
    public.is_verified_org_admin(organization_members.organization_id)
  );

DROP POLICY IF EXISTS "Verified org admins can manage membership" ON public.organization_members;
CREATE POLICY "Verified org admins can manage membership"
  ON public.organization_members FOR ALL
  TO authenticated
  USING (
    public.is_superadmin() OR
    public.is_verified_org_admin(organization_members.organization_id)
  )
  WITH CHECK (
    public.is_superadmin() OR
    public.is_verified_org_admin(organization_members.organization_id)
  );

-- Assessment Sections & Questions (Public read, Superadmin write)
DROP POLICY IF EXISTS "Anyone can view assessment sections" ON public.assessment_sections;
CREATE POLICY "Anyone can view assessment sections"
  ON public.assessment_sections FOR SELECT
  TO authenticated, anon
  USING (TRUE);

DROP POLICY IF EXISTS "Superadmin can manage assessment sections" ON public.assessment_sections;
CREATE POLICY "Superadmin can manage assessment sections"
  ON public.assessment_sections FOR ALL
  TO authenticated
  USING (public.is_superadmin());

DROP POLICY IF EXISTS "Anyone can view assessment questions" ON public.assessment_questions;
CREATE POLICY "Anyone can view assessment questions"
  ON public.assessment_questions FOR SELECT
  TO authenticated, anon
  USING (TRUE);

DROP POLICY IF EXISTS "Superadmin can manage assessment questions" ON public.assessment_questions;
CREATE POLICY "Superadmin can manage assessment questions"
  ON public.assessment_questions FOR ALL
  TO authenticated
  USING (public.is_superadmin());

-- Assessment Sessions Policies
DROP POLICY IF EXISTS "Users can manage own sessions" ON public.assessment_sessions;
CREATE POLICY "Users can manage own sessions"
  ON public.assessment_sessions FOR ALL
  TO authenticated
  USING (user_id = auth.uid() OR public.is_superadmin())
  WITH CHECK (user_id = auth.uid() OR public.is_superadmin());

-- Candidate Responses Policies (High privacy: individual candidate only)
DROP POLICY IF EXISTS "Users can insert own responses" ON public.candidate_responses;
CREATE POLICY "Users can insert own responses"
  ON public.candidate_responses FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "Users can read own responses" ON public.candidate_responses;
CREATE POLICY "Users can read own responses"
  ON public.candidate_responses FOR SELECT
  TO authenticated
  USING (user_id = auth.uid() OR public.is_superadmin());

-- Assessment Results Policies (Read-only for candidates; writes strictly via server service role / superadmin)
DROP POLICY IF EXISTS "Users can view own results" ON public.assessment_results;
CREATE POLICY "Users can view own results"
  ON public.assessment_results FOR SELECT
  TO authenticated
  USING (
    user_id = auth.uid() OR
    public.is_superadmin()
  );

DROP POLICY IF EXISTS "Users can insert own results" ON public.assessment_results;

DROP POLICY IF EXISTS "Superadmin can manage assessment results" ON public.assessment_results;
CREATE POLICY "Superadmin can manage assessment results"
  ON public.assessment_results FOR ALL
  TO authenticated
  USING (public.is_superadmin())
  WITH CHECK (public.is_superadmin());

-- Occupations Taxonomy (Public read, Superadmin write)
DROP POLICY IF EXISTS "Anyone can view occupations" ON public.occupations;
CREATE POLICY "Anyone can view occupations"
  ON public.occupations FOR SELECT
  TO authenticated, anon
  USING (TRUE);

DROP POLICY IF EXISTS "Superadmin can manage occupations" ON public.occupations;
CREATE POLICY "Superadmin can manage occupations"
  ON public.occupations FOR ALL
  TO authenticated
  USING (public.is_superadmin());

-- Career Recommendations Policies (Read-only for candidates; writes strictly via service role / superadmin)
DROP POLICY IF EXISTS "Users can view own career recommendations" ON public.career_recommendations;
CREATE POLICY "Users can view own career recommendations"
  ON public.career_recommendations FOR SELECT
  TO authenticated
  USING (user_id = auth.uid() OR public.is_superadmin());

DROP POLICY IF EXISTS "Users can insert own recommendations" ON public.career_recommendations;

DROP POLICY IF EXISTS "Superadmin can manage career recommendations" ON public.career_recommendations;
CREATE POLICY "Superadmin can manage career recommendations"
  ON public.career_recommendations FOR ALL
  TO authenticated
  USING (public.is_superadmin())
  WITH CHECK (public.is_superadmin());

-- Career Roadmaps Policies
DROP POLICY IF EXISTS "Users can manage own roadmaps" ON public.career_roadmaps;
CREATE POLICY "Users can manage own roadmaps"
  ON public.career_roadmaps FOR ALL
  TO authenticated
  USING (user_id = auth.uid() OR public.is_superadmin())
  WITH CHECK (user_id = auth.uid() OR public.is_superadmin());

-- Enterprise Campaigns Policies (Requires verified org admin membership)
DROP POLICY IF EXISTS "Org admins can manage campaigns" ON public.enterprise_campaigns;
CREATE POLICY "Org admins can manage campaigns"
  ON public.enterprise_campaigns FOR ALL
  TO authenticated
  USING (
    public.is_superadmin() OR
    public.is_verified_org_admin(enterprise_campaigns.organization_id)
  )
  WITH CHECK (
    public.is_superadmin() OR
    public.is_verified_org_admin(enterprise_campaigns.organization_id)
  );

-- Campaign Invitations Policies
DROP POLICY IF EXISTS "Org admins can view invitations" ON public.campaign_invitations;
CREATE POLICY "Org admins can view invitations"
  ON public.campaign_invitations FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.enterprise_campaigns ec
      WHERE ec.id = campaign_invitations.campaign_id
        AND public.is_verified_org_admin(ec.organization_id)
    ) OR
    candidate_user_id = auth.uid() OR
    public.is_superadmin()
  );

DROP POLICY IF EXISTS "Org admins can manage invitations" ON public.campaign_invitations;
CREATE POLICY "Org admins can manage invitations"
  ON public.campaign_invitations FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.enterprise_campaigns ec
      WHERE ec.id = campaign_invitations.campaign_id
        AND public.is_verified_org_admin(ec.organization_id)
    ) OR public.is_superadmin()
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.enterprise_campaigns ec
      WHERE ec.id = campaign_invitations.campaign_id
        AND public.is_verified_org_admin(ec.organization_id)
    ) OR public.is_superadmin()
  );

-- Government Workforce Indicators Policies (B2G Analysts & Superadmin)
DROP POLICY IF EXISTS "Government analysts can read workforce indicators" ON public.government_workforce_indicators;
CREATE POLICY "Government analysts can read workforce indicators"
  ON public.government_workforce_indicators FOR SELECT
  TO authenticated
  USING (
    public.get_current_user_role() IN ('government_analyst', 'platform_superadmin')
  );

DROP POLICY IF EXISTS "Superadmin can manage workforce indicators" ON public.government_workforce_indicators;
CREATE POLICY "Superadmin can manage workforce indicators"
  ON public.government_workforce_indicators FOR ALL
  TO authenticated
  USING (public.is_superadmin());

-- DIF Calibration Audits Policies (Governance & Superadmin only)
DROP POLICY IF EXISTS "Governance team can read DIF audits" ON public.dif_calibration_audits;
CREATE POLICY "Governance team can read DIF audits"
  ON public.dif_calibration_audits FOR SELECT
  TO authenticated
  USING (public.is_superadmin());

DROP POLICY IF EXISTS "Superadmin can insert DIF audits" ON public.dif_calibration_audits;
CREATE POLICY "Superadmin can insert DIF audits"
  ON public.dif_calibration_audits FOR INSERT
  TO authenticated
  WITH CHECK (public.is_superadmin());

-- Security Audit Logs Policies (Append-only for system, viewable by Superadmin)
DROP POLICY IF EXISTS "Superadmin can view audit logs" ON public.security_audit_logs;
CREATE POLICY "Superadmin can view audit logs"
  ON public.security_audit_logs FOR SELECT
  TO authenticated
  USING (public.is_superadmin());

DROP POLICY IF EXISTS "System can append audit logs" ON public.security_audit_logs;
CREATE POLICY "System can append audit logs"
  ON public.security_audit_logs FOR INSERT
  TO authenticated
  WITH CHECK (user_id IS NULL OR user_id = auth.uid() OR public.is_superadmin());

-- Commercial Intake & Invoices Policies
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

-- Verified Badges Policies (No public SELECT dump; no client INSERT — server service role + HMAC verify only)
DROP POLICY IF EXISTS "Public can verify issued badges" ON public.verified_badges;
DROP POLICY IF EXISTS "Users can insert own verified badges" ON public.verified_badges;

DROP POLICY IF EXISTS "Users can read own verified badges" ON public.verified_badges;
CREATE POLICY "Users can read own verified badges"
  ON public.verified_badges FOR SELECT
  TO authenticated
  USING (user_id = auth.uid() OR public.is_superadmin());

DROP POLICY IF EXISTS "Superadmin can manage verified badges" ON public.verified_badges;
CREATE POLICY "Superadmin can manage verified badges"
  ON public.verified_badges FOR ALL
  TO authenticated
  USING (public.is_superadmin())
  WITH CHECK (public.is_superadmin());

-- Visa Gateway Transactions Policies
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
      AND public.is_verified_org_admin(organization_id)
    )
  );

DROP POLICY IF EXISTS "Authenticated callers log own visa transactions" ON public.visa_gateway_transactions;
CREATE POLICY "Authenticated callers log own visa transactions"
  ON public.visa_gateway_transactions FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid() OR public.is_superadmin());

-- Visa Key Rotation State Policies (Superadmin only)
DROP POLICY IF EXISTS "Superadmin manages visa key rotation state" ON public.visa_key_rotation_state;
CREATE POLICY "Superadmin manages visa key rotation state"
  ON public.visa_key_rotation_state FOR ALL
  TO authenticated
  USING (public.is_superadmin())
  WITH CHECK (public.is_superadmin());

-- Tremendous Payout Ledger Policies (Read scoped to verified org admin / superadmin; writes strictly via service role)
ALTER TABLE public.tremendous_payout_ledger ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Verified org admins read own payout ledger" ON public.tremendous_payout_ledger;
CREATE POLICY "Verified org admins read own payout ledger"
  ON public.tremendous_payout_ledger FOR SELECT
  TO authenticated
  USING (
    public.is_superadmin()
    OR (
      organization_id IS NOT NULL
      AND public.get_current_user_role() = 'institution_admin'
      AND public.is_verified_org_admin(organization_id)
    )
  );

DROP POLICY IF EXISTS "Superadmin manages payout ledger" ON public.tremendous_payout_ledger;
CREATE POLICY "Superadmin manages payout ledger"
  ON public.tremendous_payout_ledger FOR ALL
  TO authenticated
  USING (public.is_superadmin())
  WITH CHECK (public.is_superadmin());

ALTER TABLE public.rate_limit_buckets ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Service role only rate limit buckets" ON public.rate_limit_buckets;
CREATE POLICY "Service role only rate limit buckets"
  ON public.rate_limit_buckets FOR ALL
  TO service_role
  USING (TRUE)
  WITH CHECK (TRUE);

CREATE OR REPLACE FUNCTION public.consume_rate_limit(
  p_bucket_key TEXT,
  p_max_requests INTEGER,
  p_window_ms BIGINT
)
RETURNS TABLE(allowed BOOLEAN, remaining INTEGER, retry_after_seconds INTEGER)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_now TIMESTAMPTZ := NOW();
  v_reset_at TIMESTAMPTZ;
  v_count INTEGER;
BEGIN
  DELETE FROM public.rate_limit_buckets
  WHERE reset_at < v_now - INTERVAL '1 hour'
  AND ctid IN (
    SELECT ctid FROM public.rate_limit_buckets
    WHERE reset_at < v_now - INTERVAL '1 hour'
    LIMIT 200
  );

  INSERT INTO public.rate_limit_buckets AS b (bucket_key, request_count, reset_at)
  VALUES (
    p_bucket_key,
    1,
    v_now + (GREATEST(1000, p_window_ms)::DOUBLE PRECISION / 1000.0) * INTERVAL '1 second'
  )
  ON CONFLICT (bucket_key) DO UPDATE SET
    request_count = CASE
      WHEN b.reset_at <= v_now THEN 1
      ELSE b.request_count + 1
    END,
    reset_at = CASE
      WHEN b.reset_at <= v_now THEN v_now + (GREATEST(1000, p_window_ms)::DOUBLE PRECISION / 1000.0) * INTERVAL '1 second'
      ELSE b.reset_at
    END
  RETURNING b.request_count, b.reset_at INTO v_count, v_reset_at;

  IF v_count > p_max_requests THEN
    allowed := FALSE;
    remaining := 0;
    retry_after_seconds := GREATEST(1, CEIL(EXTRACT(EPOCH FROM (v_reset_at - v_now)))::INTEGER);
  ELSE
    allowed := TRUE;
    remaining := GREATEST(0, p_max_requests - v_count);
    retry_after_seconds := 0;
  END IF;
  RETURN NEXT;
END;
$$;

REVOKE ALL ON FUNCTION public.consume_rate_limit(TEXT, INTEGER, BIGINT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.consume_rate_limit(TEXT, INTEGER, BIGINT) TO service_role;

-- -----------------------------------------------------------------------------
-- 16. PERFORMANCE INDEXES
-- -----------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_profiles_role ON public.profiles(role);
CREATE INDEX IF NOT EXISTS idx_profiles_org ON public.profiles(organization_id);
CREATE INDEX IF NOT EXISTS idx_questions_section ON public.assessment_questions(section_id);
CREATE INDEX IF NOT EXISTS idx_questions_category_dim ON public.assessment_questions(category, dimension);
CREATE INDEX IF NOT EXISTS idx_sessions_user ON public.assessment_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_sessions_org ON public.assessment_sessions(organization_id);
CREATE INDEX IF NOT EXISTS idx_responses_session ON public.candidate_responses(session_id);
CREATE INDEX IF NOT EXISTS idx_results_user ON public.assessment_results(user_id);
CREATE INDEX IF NOT EXISTS idx_occupations_isco ON public.occupations(isco_code);
CREATE INDEX IF NOT EXISTS idx_occupations_riasec ON public.occupations(riasec_code);
CREATE INDEX IF NOT EXISTS idx_occupations_title_trgm ON public.occupations USING gin (title gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_recommendations_user ON public.career_recommendations(user_id);
CREATE INDEX IF NOT EXISTS idx_roadmaps_user ON public.career_roadmaps(user_id);
CREATE INDEX IF NOT EXISTS idx_campaigns_org ON public.enterprise_campaigns(organization_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_user ON public.security_audit_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_event ON public.security_audit_logs(event_type);
CREATE INDEX IF NOT EXISTS idx_verified_badges_verification_id ON public.verified_badges(UPPER(verification_id));
CREATE INDEX IF NOT EXISTS idx_verified_badges_user ON public.verified_badges(user_id);
CREATE INDEX IF NOT EXISTS idx_visa_tx_org_created ON public.visa_gateway_transactions(organization_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_visa_tx_user_created ON public.visa_gateway_transactions(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_visa_tx_correlation ON public.visa_gateway_transactions(correlation_id);
CREATE INDEX IF NOT EXISTS idx_commercial_intake_ref ON public.commercial_intake_requests(reference_id);
CREATE INDEX IF NOT EXISTS idx_payout_ledger_org_created ON public.tremendous_payout_ledger(organization_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_payout_ledger_reward ON public.tremendous_payout_ledger(tremendous_reward_id);
CREATE INDEX IF NOT EXISTS idx_rate_limit_reset ON public.rate_limit_buckets(reset_at);

-- -----------------------------------------------------------------------------
-- 17. BASELINE SEED DATA
-- -----------------------------------------------------------------------------

-- Seed Psychometric Assessment Sections
INSERT INTO public.assessment_sections (id, title, category, description, scientific_foundation, instructions, estimated_minutes, is_timed, total_time_seconds)
VALUES 
(
  'sec_big_five',
  'Workplace Personality (Big Five / Five-Factor Model)',
  'personality_big_five',
  'Measures standard behavioural traits across Openness, Conscientiousness, Extraversion, Agreeableness, and Emotional Stability.',
  'Costa & McCrae Five-Factor Model (NEO-PI-R normative baseline calibrated for African vocational cohorts)',
  'Read each behavioral prompt and select how accurately it describes your natural approach in professional and academic settings.',
  8,
  FALSE,
  NULL
),
(
  'sec_riasec',
  'Vocational Interests & Occupational Alignments (Holland RIASEC)',
  'career_interests_riasec',
  'Evaluates affinity across Realistic, Investigative, Artistic, Social, Enterprising, and Conventional vocational themes.',
  'John L. Holland Theory of Vocational Personalities and Work Environments (Hexagonal Congruence Model)',
  'Indicate your level of enthusiasm for each occupational activity, regardless of your current skillset.',
  8,
  FALSE,
  NULL
),
(
  'sec_cognitive',
  'General Cognitive Aptitude Battery (GCAT)',
  'cognitive_aptitude',
  'Adaptive problem-solving battery evaluating numerical reasoning, verbal deductions, abstract pattern discernment, and logic.',
  'Carroll-Horn-Cattell (CHC) Theory of Cognitive Abilities & 2PL Item Response Theory (IRT)',
  'Solve each problem within the allocated time window. Accuracy and speed are evaluated.',
  9,
  TRUE,
  540
),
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

INSERT INTO public.visa_key_rotation_state (id, active_slot, effective_slot, rotation_count)
VALUES ('default', 'primary', 'primary', 0)
ON CONFLICT (id) DO NOTHING;

-- Occupations and Government Workforce Indicators are intentionally unseeded at initialization
-- so real institutional, governmental, and administrative records populate the schema cleanly.

