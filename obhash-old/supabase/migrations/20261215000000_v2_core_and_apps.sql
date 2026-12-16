-- ==============================================================================
-- OBHASH v2.0.0 — Core Engines & Five-Application Platform Migration
-- Additive, non-destructive migration extending existing v1 tables.
-- ==============================================================================

-- 1. Applications Registry (Five First-Class Applications)
CREATE TABLE IF NOT EXISTS public.applications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE CHECK (slug IN (
    'career-readiness',
    'personal-development',
    'critical-thinking',
    'lifelong-learning',
    'creative-development'
  )),
  name_en text NOT NULL,
  name_bn text NOT NULL,
  description_en text NOT NULL,
  description_bn text NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.applications ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can view active applications"
  ON public.applications FOR SELECT
  USING (is_active = true);

-- 2. Competency Frameworks & Competencies (Engine 1: Human Capability Engine)
CREATE TABLE IF NOT EXISTS public.competency_frameworks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  version text NOT NULL UNIQUE,
  title text NOT NULL,
  proficiency_levels jsonb NOT NULL DEFAULT '["Emerging","Developing","Capable","Proficient","Advanced"]'::jsonb,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.competency_frameworks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can view active competency frameworks"
  ON public.competency_frameworks FOR SELECT
  USING (is_active = true);

CREATE TABLE IF NOT EXISTS public.competencies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  framework_id uuid REFERENCES public.competency_frameworks(id) ON DELETE CASCADE,
  slug text NOT NULL UNIQUE,
  application_slug text NOT NULL REFERENCES public.applications(slug) ON DELETE CASCADE,
  name_en text NOT NULL,
  name_bn text NOT NULL,
  definition_en text NOT NULL,
  definition_bn text NOT NULL,
  behavioral_indicators jsonb NOT NULL DEFAULT '{}'::jsonb,
  related_competencies text[] NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.competencies ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can view competencies"
  ON public.competencies FOR SELECT
  USING (true);

-- 3. User Competency Profiles (5-Level Proficiency + Independent vs AI-Assisted)
CREATE TABLE IF NOT EXISTS public.user_competency_profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  competency_slug text NOT NULL REFERENCES public.competencies(slug) ON DELETE CASCADE,
  proficiency_level text NOT NULL DEFAULT 'Emerging' CHECK (proficiency_level IN (
    'Emerging', 'Developing', 'Capable', 'Proficient', 'Advanced'
  )),
  independent_score numeric(4,2) DEFAULT 0,
  ai_assisted_score numeric(4,2) DEFAULT 0,
  evidence_count integer NOT NULL DEFAULT 0,
  last_assessed_at timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, competency_slug)
);

ALTER TABLE public.user_competency_profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage own competency profiles"
  ON public.user_competency_profiles FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- 4. Unified Evidence Records (Engine 6: Evidence & Analytics Engine)
CREATE TABLE IF NOT EXISTS public.evidence_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  application_slug text NOT NULL REFERENCES public.applications(slug) ON DELETE CASCADE,
  competency_slug text NOT NULL REFERENCES public.competencies(slug) ON DELETE CASCADE,
  source_type text NOT NULL CHECK (source_type IN (
    'assessment', 'challenge', 'reflection', 'prototype', 'interview_prep', 'retention_check'
  )),
  source_id text NOT NULL,
  assistance_mode text NOT NULL CHECK (assistance_mode IN ('independent', 'ai_assisted')),
  condition_notes text,
  title text NOT NULL,
  summary text NOT NULL,
  proficiency_demonstrated text CHECK (proficiency_demonstrated IN (
    'Emerging', 'Developing', 'Capable', 'Proficient', 'Advanced'
  )),
  score numeric(4,2),
  provenance jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.evidence_records ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage own evidence records"
  ON public.evidence_records FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- 5. AI Usage & Cost Logs (Engine 2: AI Intelligence Engine)
CREATE TABLE IF NOT EXISTS public.ai_usage_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  application_slug text,
  workflow text NOT NULL,
  provider text NOT NULL,
  model text NOT NULL,
  mode text NOT NULL CHECK (mode IN ('live', 'simulated')),
  prompt_tokens integer DEFAULT 0,
  completion_tokens integer DEFAULT 0,
  total_tokens integer DEFAULT 0,
  estimated_cost_usd numeric(10,6) DEFAULT 0,
  duration_ms integer DEFAULT 0,
  status text NOT NULL DEFAULT 'success',
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.ai_usage_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view own AI usage logs"
  ON public.ai_usage_logs FOR SELECT
  USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own AI usage logs"
  ON public.ai_usage_logs FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- 6. Platform Notifications
CREATE TABLE IF NOT EXISTS public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL,
  message text NOT NULL,
  category text NOT NULL DEFAULT 'system',
  action_url text,
  is_read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage own notifications"
  ON public.notifications FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Indexes for query performance
CREATE INDEX IF NOT EXISTS idx_user_competency_profiles_user
  ON public.user_competency_profiles (user_id);
CREATE INDEX IF NOT EXISTS idx_evidence_records_user_app
  ON public.evidence_records (user_id, application_slug, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_ai_usage_logs_user
  ON public.ai_usage_logs (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_notifications_user_read
  ON public.notifications (user_id, is_read, created_at DESC);

-- Seed the 5 official OBHASH v2.0.0 applications idempotently
INSERT INTO public.applications (slug, name_en, name_bn, description_en, description_bn, sort_order)
VALUES
  ('career-readiness', 'Career Readiness', 'ক্যারিয়ার প্রস্তুতি', 'Develop professional competencies, prepare for interviews, and demonstrate job readiness.', 'পেশাগত দক্ষতা অর্জন, ইন্টারভিউ প্রস্তুতি এবং চাকরির উপযোগিতা প্রমাণ করুন।', 1),
  ('personal-development', 'Personal Development', 'ব্যক্তিগত বিকাশ', 'Strengthen communication, workplace soft skills, self-awareness, and resilience.', 'যোগাযোগ দক্ষতা, কর্মক্ষেত্রের সফট স্কিল, আত্মসচেতনতা ও দৃঢ়তা গড়ে তুলুন।', 2),
  ('critical-thinking', 'Critical Thinking', 'সমালোচনামূলক চিন্তা', 'Reason independently, evaluate evidence, and recognize bias and misinformation.', 'স্বাধীনভাবে যুক্তি বিশ্লেষণ, প্রমাণ যাচাই এবং বিভ্রান্তি শনাক্ত করতে শিখুন।', 3),
  ('lifelong-learning', 'Lifelong Learning', 'আজীবন শিক্ষা', 'Become an effective independent learner who can acquire, retain, and apply knowledge.', 'স্বাধীনভাবে জ্ঞান অর্জন, ধরে রাখা এবং বাস্তবে প্রয়োগ করার দক্ষতা বাড়ান।', 4),
  ('creative-development', 'Creative Development', 'সৃজনশীল বিকাশ', 'Generate original ideas, solve open-ended problems, and build tangible prototypes.', 'মৌলিক ধারণা তৈরি, উন্মুক্ত সমস্যার সমাধান এবং প্রোটোটাইপ নির্মাণ করুন।', 5)
ON CONFLICT (slug) DO NOTHING;

-- Seed Competency Framework & Core Competencies idempotently
INSERT INTO public.competency_frameworks (version, title, is_active)
VALUES ('v2.0.0-mvp', 'OBHASH Human Capability Framework v2.0.0 MVP', true)
ON CONFLICT (version) DO NOTHING;

INSERT INTO public.competencies (framework_id, slug, application_slug, name_en, name_bn, definition_en, definition_bn, related_competencies)
SELECT fw.id, c.slug, c.app_slug, c.name_en, c.name_bn, c.def_en, c.def_bn, c.related
FROM public.competency_frameworks fw
CROSS JOIN (
  VALUES
    ('role-readiness-articulation', 'career-readiness', 'Role Readiness & Competency Articulation', 'পেশাগত প্রস্তুতি ও দক্ষতা উপস্থাপন', 'Map personal skills to target roles and articulate concrete evidence.', 'নিজের দক্ষতাকে নির্দিষ্ট চাকরির সাথে মিলিয়ে প্রমাণসহ উপস্থাপন করার ক্ষমতা।', ARRAY['structured-communication','argument-evidence-evaluation']),
    ('interview-problem-solving', 'career-readiness', 'Structured Interview & Viva Problem Solving', 'ইন্টারভিউ ও ভাইভা সমস্যা সমাধান', 'Break down technical, case, or viva questions calmly and reason aloud.', 'টেকনিক্যাল, কেস বা ভাইভা প্রশ্ন ধাপে ধাপে বিশ্লেষণ করে ব্যাখ্যা করার ক্ষমতা।', ARRAY['argument-evidence-evaluation','structured-communication']),
    ('structured-communication', 'personal-development', 'Workplace Writing & Spoken Clarity', 'কর্মক্ষেত্রের লেখা ও স্পষ্ট যোগাযোগ', 'Communicate ideas clearly in English and Bangla for interviews and teams.', 'ইন্টারভিউ ও দলীয় কাজের জন্য ইংরেজি ও বাংলায় স্পষ্ট যোগাযোগের দক্ষতা।', ARRAY['role-readiness-articulation','feedback-resilience']),
    ('feedback-resilience', 'personal-development', 'Ownership, Feedback & Self-Regulation', 'দায়িত্ববোধ, ফিডব্যাক গ্রহণ ও আত্ম-নিয়ন্ত্রণ', 'Practice ownership, receive feedback constructively, and set realistic goals.', 'দলে দায়িত্ব নেওয়া, গঠনমূলক সমালোচনা গ্রহণ এবং ব্যক্তিগত লক্ষ্য নির্ধারণ।', ARRAY['self-directed-learning','role-readiness-articulation']),
    ('argument-evidence-evaluation', 'critical-thinking', 'Argument Analysis & Evidence Evaluation', 'যুক্তি বিশ্লেষণ ও প্রমাণ যাচাই', 'Distinguish claims from evidence, spot fallacies, and weigh explanations.', 'দাবি ও প্রমাণের পার্থক্য করা এবং যুক্তির ত্রুটি শনাক্তের দক্ষতা।', ARRAY['ai-media-literacy','interview-problem-solving']),
    ('ai-media-literacy', 'critical-thinking', 'AI & Information Literacy', 'এআই ও তথ্য সাক্ষরতা', 'Verify AI outputs, recognize hallucinations, and use AI responsibly.', 'এআই-এর উত্তর যাচাই, ভুল তথ্য শনাক্ত এবং দায়িত্বশীল এআই ব্যবহার।', ARRAY['argument-evidence-evaluation','self-directed-learning']),
    ('self-directed-learning', 'lifelong-learning', 'Self-Directed Study & Knowledge Retention', 'স্বাধীন অধ্যয়ন ও জ্ঞান ধারণ', 'Plan study/reskilling pathways, test recall actively, and apply concepts.', 'অধ্যয়ন ও রিস্কিলিং পরিকল্পনা এবং সক্রিয় অনুশীলনের মাধ্যমে জ্ঞান ধারণ।', ARRAY['ai-media-literacy','feedback-resilience']),
    ('creative-concept-prototyping', 'creative-development', 'Problem Discovery & Concept Prototyping', 'সমস্যা অনুসন্ধান ও প্রোটোটাইপ নির্মাণ', 'Frame open-ended problems, generate original alternatives, and iterate prototypes.', 'উন্মুক্ত সমস্যা চিহ্নিত করা এবং পরীক্ষামূলক প্রোটোটাইপ নির্মাণের দক্ষতা।', ARRAY['argument-evidence-evaluation','role-readiness-articulation'])
) AS c(slug, app_slug, name_en, name_bn, def_en, def_bn, related)
WHERE fw.version = 'v2.0.0-mvp'
ON CONFLICT (slug) DO NOTHING;
