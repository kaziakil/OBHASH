/**
 * Database Type Definitions
 * Represents the PostgreSQL schema in Supabase for OBHASH (Phases 1, 2 & 3).
 */

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          email: string;
          display_name: string | null;
          full_name: string | null;
          bio: string | null;
          avatar_url: string | null;
          target_age_group: string | null;
          interests: string[];
          growth_intentions: string[];
          onboarding_completed: boolean;
          preferred_language: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          email: string;
          display_name?: string | null;
          full_name?: string | null;
          bio?: string | null;
          avatar_url?: string | null;
          target_age_group?: string | null;
          interests?: string[];
          growth_intentions?: string[];
          onboarding_completed?: boolean;
          preferred_language?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          email?: string;
          display_name?: string | null;
          full_name?: string | null;
          bio?: string | null;
          avatar_url?: string | null;
          target_age_group?: string | null;
          interests?: string[];
          growth_intentions?: string[];
          onboarding_completed?: boolean;
          preferred_language?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      capabilities: {
        Row: {
          id: string;
          slug: string;
          name: string;
          description: string;
          is_active: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          slug: string;
          name: string;
          description: string;
          is_active?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          slug?: string;
          name?: string;
          description?: string;
          is_active?: boolean;
          created_at?: string;
        };
        Relationships: [];
      };
      audit_logs: {
        Row: {
          id: string;
          user_id: string | null;
          action: string;
          resource: string;
          metadata: Json | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string | null;
          action: string;
          resource: string;
          metadata?: Json | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string | null;
          action?: string;
          resource?: string;
          metadata?: Json | null;
          created_at?: string;
        };
        Relationships: [];
      };
      assessment_modules: {
        Row: {
          id: string;
          slug: string;
          name: string;
          description: string;
          capability_key: string;
          estimated_minutes: number;
          version: string;
          is_active: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          slug: string;
          name: string;
          description: string;
          capability_key: string;
          estimated_minutes?: number;
          version?: string;
          is_active?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          slug?: string;
          name?: string;
          description?: string;
          capability_key?: string;
          estimated_minutes?: number;
          version?: string;
          is_active?: boolean;
          created_at?: string;
        };
        Relationships: [];
      };
      assessment_dimensions: {
        Row: {
          id: string;
          module_id: string;
          slug: string;
          name: string;
          description: string;
          rubric_version: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          module_id: string;
          slug: string;
          name: string;
          description: string;
          rubric_version?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          module_id?: string;
          slug?: string;
          name?: string;
          description?: string;
          rubric_version?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      assessment_items: {
        Row: {
          id: string;
          module_id: string;
          dimension_id: string | null;
          activity_type: string;
          title: string;
          scenario: string;
          instructions: string;
          response_type: string;
          options: Json | null;
          rubric: Json;
          order_index: number;
          version: string;
          is_active: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          module_id: string;
          dimension_id?: string | null;
          activity_type: string;
          title: string;
          scenario: string;
          instructions: string;
          response_type: string;
          options?: Json | null;
          rubric: Json;
          order_index?: number;
          version?: string;
          is_active?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          module_id?: string;
          dimension_id?: string | null;
          activity_type?: string;
          title?: string;
          scenario?: string;
          instructions?: string;
          response_type?: string;
          options?: Json | null;
          rubric?: Json;
          order_index?: number;
          version?: string;
          is_active?: boolean;
          created_at?: string;
        };
        Relationships: [];
      };
      assessment_attempts: {
        Row: {
          id: string;
          user_id: string;
          module_id: string;
          assessment_version: string;
          status: string;
          evaluation_status: string;
          started_at: string;
          completed_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          module_id: string;
          assessment_version?: string;
          status?: string;
          evaluation_status?: string;
          started_at?: string;
          completed_at?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          module_id?: string;
          assessment_version?: string;
          status?: string;
          evaluation_status?: string;
          started_at?: string;
          completed_at?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      assessment_responses: {
        Row: {
          id: string;
          attempt_id: string;
          item_id: string;
          response_data: Json;
          submitted_at: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          attempt_id: string;
          item_id: string;
          response_data: Json;
          submitted_at?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          attempt_id?: string;
          item_id?: string;
          response_data?: Json;
          submitted_at?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      assessment_evaluations: {
        Row: {
          id: string;
          attempt_id: string;
          response_id: string;
          dimension_id: string | null;
          score: number;
          performance_level: string;
          evidence: string;
          strengths: string[];
          development_opportunities: string[];
          confidence: number;
          evaluator_type: string;
          evaluator_version: string;
          rubric_version: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          attempt_id: string;
          response_id: string;
          dimension_id?: string | null;
          score: number;
          performance_level: string;
          evidence: string;
          strengths?: string[];
          development_opportunities?: string[];
          confidence?: number;
          evaluator_type?: string;
          evaluator_version?: string;
          rubric_version?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          attempt_id?: string;
          response_id?: string;
          dimension_id?: string | null;
          score?: number;
          performance_level?: string;
          evidence?: string;
          strengths?: string[];
          development_opportunities?: string[];
          confidence?: number;
          evaluator_type?: string;
          evaluator_version?: string;
          rubric_version?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      capability_profiles: {
        Row: {
          id: string;
          user_id: string;
          attempt_id: string | null;
          capability_key: string;
          overall_score: number;
          performance_level: string;
          dimension_results: Json;
          evidence_summary: string[];
          strengths_summary: string[];
          opportunities_summary: string[];
          baseline_version: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          attempt_id?: string | null;
          capability_key: string;
          overall_score: number;
          performance_level: string;
          dimension_results: Json;
          evidence_summary?: string[];
          strengths_summary?: string[];
          opportunities_summary?: string[];
          baseline_version?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          attempt_id?: string | null;
          capability_key?: string;
          overall_score?: number;
          performance_level?: string;
          dimension_results?: Json;
          evidence_summary?: string[];
          strengths_summary?: string[];
          opportunities_summary?: string[];
          baseline_version?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      growth_journeys: {
        Row: {
          id: string;
          user_id: string;
          assessment_attempt_id: string | null;
          title: string;
          description: string;
          status: string;
          target_duration: string;
          weekly_commitment_hours: string;
          capability_keys: string[];
          primary_priorities: string[];
          personalization_snapshot: Json;
          created_at: string;
          updated_at: string;
          completed_at: string | null;
        };
        Insert: {
          id?: string;
          user_id: string;
          assessment_attempt_id?: string | null;
          title: string;
          description: string;
          status?: string;
          target_duration?: string;
          weekly_commitment_hours?: string;
          capability_keys?: string[];
          primary_priorities?: string[];
          personalization_snapshot?: Json;
          created_at?: string;
          updated_at?: string;
          completed_at?: string | null;
        };
        Update: {
          id?: string;
          user_id?: string;
          assessment_attempt_id?: string | null;
          title?: string;
          description?: string;
          status?: string;
          target_duration?: string;
          weekly_commitment_hours?: string;
          capability_keys?: string[];
          primary_priorities?: string[];
          personalization_snapshot?: Json;
          created_at?: string;
          updated_at?: string;
          completed_at?: string | null;
        };
        Relationships: [];
      };
      journey_capability_focus_areas: {
        Row: {
          id: string;
          journey_id: string;
          capability_key: string;
          capability_name: string;
          rationale: string;
          selected_dimensions: string[];
          intended_outcomes: string[];
          priority: number;
          status: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          journey_id: string;
          capability_key: string;
          capability_name: string;
          rationale: string;
          selected_dimensions?: string[];
          intended_outcomes?: string[];
          priority?: number;
          status?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          journey_id?: string;
          capability_key?: string;
          capability_name?: string;
          rationale?: string;
          selected_dimensions?: string[];
          intended_outcomes?: string[];
          priority?: number;
          status?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      development_goals: {
        Row: {
          id: string;
          journey_id: string;
          focus_area_id: string | null;
          capability_key: string;
          dimension_slug: string | null;
          title: string;
          description: string;
          reason_for_recommendation: string;
          expected_outcome: string;
          priority: string;
          target_date: string | null;
          status: string;
          order_index: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          journey_id: string;
          focus_area_id?: string | null;
          capability_key: string;
          dimension_slug?: string | null;
          title: string;
          description: string;
          reason_for_recommendation: string;
          expected_outcome: string;
          priority?: string;
          target_date?: string | null;
          status?: string;
          order_index?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          journey_id?: string;
          focus_area_id?: string | null;
          capability_key?: string;
          dimension_slug?: string | null;
          title?: string;
          description?: string;
          reason_for_recommendation?: string;
          expected_outcome?: string;
          priority?: string;
          target_date?: string | null;
          status?: string;
          order_index?: number;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      journey_milestones: {
        Row: {
          id: string;
          journey_id: string;
          goal_id: string;
          title: string;
          description: string;
          expected_outcome: string;
          suggested_period: string;
          status: string;
          order_index: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          journey_id: string;
          goal_id: string;
          title: string;
          description: string;
          expected_outcome: string;
          suggested_period?: string;
          status?: string;
          order_index?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          journey_id?: string;
          goal_id?: string;
          title?: string;
          description?: string;
          expected_outcome?: string;
          suggested_period?: string;
          status?: string;
          order_index?: number;
          created_at?: string;
        };
        Relationships: [];
      };
      planned_activities: {
        Row: {
          id: string;
          journey_id: string;
          goal_id: string;
          milestone_id: string | null;
          capability_key: string;
          title: string;
          description: string;
          purpose: string;
          estimated_minutes: number;
          suggested_order: number;
          status: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          journey_id: string;
          goal_id: string;
          milestone_id?: string | null;
          capability_key: string;
          title: string;
          description: string;
          purpose: string;
          estimated_minutes?: number;
          suggested_order?: number;
          status?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          journey_id?: string;
          goal_id?: string;
          milestone_id?: string | null;
          capability_key?: string;
          title?: string;
          description?: string;
          purpose?: string;
          estimated_minutes?: number;
          suggested_order?: number;
          status?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      journey_generation_records: {
        Row: {
          id: string;
          journey_id: string | null;
          user_id: string;
          provider: string;
          model_name: string;
          generation_type: string;
          prompt_tokens: number | null;
          completion_tokens: number | null;
          input_snapshot: Json;
          created_at: string;
        };
        Insert: {
          id?: string;
          journey_id?: string | null;
          user_id: string;
          provider: string;
          model_name: string;
          generation_type: string;
          prompt_tokens?: number | null;
          completion_tokens?: number | null;
          input_snapshot?: Json;
          created_at?: string;
        };
        Update: {
          id?: string;
          journey_id?: string | null;
          user_id?: string;
          provider?: string;
          model_name?: string;
          generation_type?: string;
          prompt_tokens?: number | null;
          completion_tokens?: number | null;
          input_snapshot?: Json;
          created_at?: string;
        };
        Relationships: [];
      };
      coaching_sessions: {
        Row: {
          id: string;
          user_id: string;
          title: string;
          capability_key: string;
          journey_id: string | null;
          goal_id: string | null;
          status: string;
          current_hint_level: number;
          instruction_version: string;
          created_at: string;
          updated_at: string;
          last_message_at: string;
          completed_at: string | null;
        };
        Insert: {
          id?: string;
          user_id: string;
          title?: string;
          capability_key: string;
          journey_id?: string | null;
          goal_id?: string | null;
          status?: string;
          current_hint_level?: number;
          instruction_version?: string;
          created_at?: string;
          updated_at?: string;
          last_message_at?: string;
          completed_at?: string | null;
        };
        Update: {
          id?: string;
          user_id?: string;
          title?: string;
          capability_key?: string;
          journey_id?: string | null;
          goal_id?: string | null;
          status?: string;
          current_hint_level?: number;
          instruction_version?: string;
          created_at?: string;
          updated_at?: string;
          last_message_at?: string;
          completed_at?: string | null;
        };
        Relationships: [];
      };
      coaching_messages: {
        Row: {
          id: string;
          session_id: string;
          role: string;
          content: string;
          response_type: string;
          hint_level: number | null;
          metadata: Json;
          created_at: string;
        };
        Insert: {
          id?: string;
          session_id: string;
          role: string;
          content: string;
          response_type?: string;
          hint_level?: number | null;
          metadata?: Json;
          created_at?: string;
        };
        Update: {
          id?: string;
          session_id?: string;
          role?: string;
          content?: string;
          response_type?: string;
          hint_level?: number | null;
          metadata?: Json;
          created_at?: string;
        };
        Relationships: [];
      };
      coaching_session_summaries: {
        Row: {
          id: string;
          session_id: string;
          explored_topics: string[];
          key_questions_considered: string[];
          perspectives_developed: string[];
          reasoning_demonstrated: string;
          growth_frontiers: string[];
          recommended_next_steps: string[];
          created_at: string;
        };
        Insert: {
          id?: string;
          session_id: string;
          explored_topics?: string[];
          key_questions_considered?: string[];
          perspectives_developed?: string[];
          reasoning_demonstrated: string;
          growth_frontiers?: string[];
          recommended_next_steps?: string[];
          created_at?: string;
        };
        Update: {
          id?: string;
          session_id?: string;
          explored_topics?: string[];
          key_questions_considered?: string[];
          perspectives_developed?: string[];
          reasoning_demonstrated?: string;
          growth_frontiers?: string[];
          recommended_next_steps?: string[];
          created_at?: string;
        };
        Relationships: [];
      };
      coaching_session_context_snapshots: {
        Row: {
          id: string;
          session_id: string;
          assessment_summary: Json;
          journey_goal_summary: Json;
          user_interests: string[];
          created_at: string;
        };
        Insert: {
          id?: string;
          session_id: string;
          assessment_summary?: Json;
          journey_goal_summary?: Json;
          user_interests?: string[];
          created_at?: string;
        };
        Update: {
          id?: string;
          session_id?: string;
          assessment_summary?: Json;
          journey_goal_summary?: Json;
          user_interests?: string[];
          created_at?: string;
        };
        Relationships: [];
      };
      challenges: {
        Row: {
          id: string;
          title: string;
          slug: string;
          short_description: string;
          detailed_instructions: string;
          capability_category: string;
          relevant_dimensions: string[];
          difficulty: string;
          estimated_completion_time: string;
          learning_objective: string;
          scenario: string;
          required_deliverables: Json;
          suggested_thinking_steps: string[];
          optional_resources: Json;
          reflection_prompts: string[];
          version: number;
          is_published: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          title: string;
          slug: string;
          short_description: string;
          detailed_instructions: string;
          capability_category: string;
          relevant_dimensions?: string[];
          difficulty: string;
          estimated_completion_time: string;
          learning_objective: string;
          scenario: string;
          required_deliverables?: Json;
          suggested_thinking_steps?: string[];
          optional_resources?: Json;
          reflection_prompts?: string[];
          version?: number;
          is_published?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          title?: string;
          slug?: string;
          short_description?: string;
          detailed_instructions?: string;
          capability_category?: string;
          relevant_dimensions?: string[];
          difficulty?: string;
          estimated_completion_time?: string;
          learning_objective?: string;
          scenario?: string;
          required_deliverables?: Json;
          suggested_thinking_steps?: string[];
          optional_resources?: Json;
          reflection_prompts?: string[];
          version?: number;
          is_published?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      challenge_versions: {
        Row: {
          id: string;
          challenge_id: string;
          version: number;
          snapshot: Json;
          created_at: string;
        };
        Insert: {
          id?: string;
          challenge_id: string;
          version: number;
          snapshot: Json;
          created_at?: string;
        };
        Update: {
          id?: string;
          challenge_id?: string;
          version?: number;
          snapshot?: Json;
          created_at?: string;
        };
        Relationships: [];
      };
      challenge_attempts: {
        Row: {
          id: string;
          user_id: string;
          challenge_id: string;
          challenge_version: number;
          status: string;
          journey_activity_id: string | null;
          started_at: string;
          submitted_at: string | null;
          completed_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          user_id: string;
          challenge_id: string;
          challenge_version?: number;
          status?: string;
          journey_activity_id?: string | null;
          started_at?: string;
          submitted_at?: string | null;
          completed_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          challenge_id?: string;
          challenge_version?: number;
          status?: string;
          journey_activity_id?: string | null;
          started_at?: string;
          submitted_at?: string | null;
          completed_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      challenge_drafts: {
        Row: {
          id: string;
          attempt_id: string;
          user_id: string;
          notes: string;
          deliverables: Json;
          last_saved_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          attempt_id: string;
          user_id: string;
          notes?: string;
          deliverables?: Json;
          last_saved_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          attempt_id?: string;
          user_id?: string;
          notes?: string;
          deliverables?: Json;
          last_saved_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      challenge_submissions: {
        Row: {
          id: string;
          attempt_id: string;
          user_id: string;
          challenge_id: string;
          challenge_version: number;
          notes_snapshot: string;
          deliverables_snapshot: Json;
          submission_number: number;
          submitted_at: string;
        };
        Insert: {
          id?: string;
          attempt_id: string;
          user_id: string;
          challenge_id: string;
          challenge_version?: number;
          notes_snapshot?: string;
          deliverables_snapshot?: Json;
          submission_number?: number;
          submitted_at?: string;
        };
        Update: {
          id?: string;
          attempt_id?: string;
          user_id?: string;
          challenge_id?: string;
          challenge_version?: number;
          notes_snapshot?: string;
          deliverables_snapshot?: Json;
          submission_number?: number;
          submitted_at?: string;
        };
        Relationships: [];
      };
      challenge_evaluations: {
        Row: {
          id: string;
          submission_id: string;
          attempt_id: string;
          user_id: string;
          evaluator_type: string;
          evaluator_version: string;
          strengths: Json;
          growth_opportunities: Json;
          evidence_citations: Json;
          alternative_perspectives: Json;
          recommended_next_steps: Json;
          dimension_evaluations: Json;
          confidence_score: number;
          evidence_sufficiency: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          submission_id: string;
          attempt_id: string;
          user_id: string;
          evaluator_type?: string;
          evaluator_version?: string;
          strengths?: Json;
          growth_opportunities?: Json;
          evidence_citations?: Json;
          alternative_perspectives?: Json;
          recommended_next_steps?: Json;
          dimension_evaluations?: Json;
          confidence_score?: number;
          evidence_sufficiency?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          submission_id?: string;
          attempt_id?: string;
          user_id?: string;
          evaluator_type?: string;
          evaluator_version?: string;
          strengths?: Json;
          growth_opportunities?: Json;
          evidence_citations?: Json;
          alternative_perspectives?: Json;
          recommended_next_steps?: Json;
          dimension_evaluations?: Json;
          confidence_score?: number;
          evidence_sufficiency?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      challenge_reflections: {
        Row: {
          id: string;
          attempt_id: string;
          user_id: string;
          challenge_id: string;
          responses: Json;
          is_submitted: boolean;
          submitted_at: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          attempt_id: string;
          user_id: string;
          challenge_id: string;
          responses?: Json;
          is_submitted?: boolean;
          submitted_at?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          attempt_id?: string;
          user_id?: string;
          challenge_id?: string;
          responses?: Json;
          is_submitted?: boolean;
          submitted_at?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      challenge_bookmarks: {
        Row: {
          id: string;
          user_id: string;
          challenge_id: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          challenge_id: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          challenge_id?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      challenge_ai_assistance_records: {
        Row: {
          id: string;
          attempt_id: string;
          user_id: string;
          coaching_session_id: string | null;
          queries_count: number;
          hint_levels_used: number[];
          action_types_used: string[];
          assistance_summary: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          attempt_id: string;
          user_id: string;
          coaching_session_id?: string | null;
          queries_count?: number;
          hint_levels_used?: number[];
          action_types_used?: string[];
          assistance_summary?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          attempt_id?: string;
          user_id?: string;
          coaching_session_id?: string | null;
          queries_count?: number;
          hint_levels_used?: number[];
          action_types_used?: string[];
          assistance_summary?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      independence_framework_versions: {
        Row: {
          id: string;
          version_code: string;
          name: string;
          description: string | null;
          is_active: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          version_code: string;
          name: string;
          description?: string | null;
          is_active?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          version_code?: string;
          name?: string;
          description?: string | null;
          is_active?: boolean;
          created_at?: string;
        };
        Relationships: [];
      };
      independence_dimensions: {
        Row: {
          id: string;
          framework_version_id: string;
          dimension_key: string;
          title: string;
          description: string;
          observable_behavior_indicators: Json;
          order_index: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          framework_version_id: string;
          dimension_key: string;
          title: string;
          description: string;
          observable_behavior_indicators?: Json;
          order_index?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          framework_version_id?: string;
          dimension_key?: string;
          title?: string;
          description?: string;
          observable_behavior_indicators?: Json;
          order_index?: number;
          created_at?: string;
        };
        Relationships: [];
      };
      independence_observations: {
        Row: {
          id: string;
          user_id: string;
          dimension_key: string;
          behavior_key: string;
          behavior_description: string;
          source_type: string;
          source_record_id: string;
          source_title: string;
          evidence_quote: string | null;
          evidence_analysis: string | null;
          ai_assistance_classification: string;
          ai_assistance_notes: string | null;
          confidence_score: number;
          observed_at: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          dimension_key: string;
          behavior_key: string;
          behavior_description: string;
          source_type: string;
          source_record_id: string;
          source_title: string;
          evidence_quote?: string | null;
          evidence_analysis?: string | null;
          ai_assistance_classification?: string;
          ai_assistance_notes?: string | null;
          confidence_score?: number;
          observed_at?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          dimension_key?: string;
          behavior_key?: string;
          behavior_description?: string;
          source_type?: string;
          source_record_id?: string;
          source_title?: string;
          evidence_quote?: string | null;
          evidence_analysis?: string | null;
          ai_assistance_classification?: string;
          ai_assistance_notes?: string | null;
          confidence_score?: number;
          observed_at?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      independence_measurement_snapshots: {
        Row: {
          id: string;
          user_id: string;
          framework_version: string;
          dimension_snapshots: Json;
          ai_assistance_breakdown: Json;
          development_narrative: string;
          limitations_notice: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          framework_version?: string;
          dimension_snapshots?: Json;
          ai_assistance_breakdown?: Json;
          development_narrative: string;
          limitations_notice: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          framework_version?: string;
          dimension_snapshots?: Json;
          ai_assistance_breakdown?: Json;
          development_narrative?: string;
          limitations_notice?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      portfolios: {
        Row: {
          id: string;
          user_id: string;
          public_slug: string;
          display_name: string;
          headline: string | null;
          personal_introduction: string | null;
          learning_philosophy: string | null;
          areas_of_interest: string[];
          is_published: boolean;
          visibility: string;
          published_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          public_slug: string;
          display_name: string;
          headline?: string | null;
          personal_introduction?: string | null;
          learning_philosophy?: string | null;
          areas_of_interest?: string[];
          is_published?: boolean;
          visibility?: string;
          published_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          public_slug?: string;
          display_name?: string;
          headline?: string | null;
          personal_introduction?: string | null;
          learning_philosophy?: string | null;
          areas_of_interest?: string[];
          is_published?: boolean;
          visibility?: string;
          published_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      portfolio_sections: {
        Row: {
          id: string;
          portfolio_id: string;
          section_type: string;
          title: string;
          subtitle: string | null;
          is_visible: boolean;
          order_index: number;
          custom_notes: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          portfolio_id: string;
          section_type: string;
          title: string;
          subtitle?: string | null;
          is_visible?: boolean;
          order_index?: number;
          custom_notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          portfolio_id?: string;
          section_type?: string;
          title?: string;
          subtitle?: string | null;
          is_visible?: boolean;
          order_index?: number;
          custom_notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      portfolio_items: {
        Row: {
          id: string;
          portfolio_id: string;
          section_id: string;
          source_type: string;
          source_record_id: string | null;
          title: string;
          description: string;
          capability_key: string | null;
          dimensions: string[];
          user_reflection: string | null;
          ai_assistance_level: string;
          ai_assistance_disclosure: string | null;
          artifacts: Json;
          order_index: number;
          is_featured: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          portfolio_id: string;
          section_id: string;
          source_type: string;
          source_record_id?: string | null;
          title: string;
          description: string;
          capability_key?: string | null;
          dimensions?: string[];
          user_reflection?: string | null;
          ai_assistance_level?: string;
          ai_assistance_disclosure?: string | null;
          artifacts?: Json;
          order_index?: number;
          is_featured?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          portfolio_id?: string;
          section_id?: string;
          source_type?: string;
          source_record_id?: string | null;
          title?: string;
          description?: string;
          capability_key?: string | null;
          dimensions?: string[];
          user_reflection?: string | null;
          ai_assistance_level?: string;
          ai_assistance_disclosure?: string | null;
          artifacts?: Json;
          order_index?: number;
          is_featured?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      portfolio_publication_settings: {
        Row: {
          id: string;
          portfolio_id: string;
          allow_search_indexing: boolean;
          show_capability_badges: boolean;
          show_ai_disclosures: boolean;
          show_reflections: boolean;
          show_journey_timeline: boolean;
          custom_share_message: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          portfolio_id: string;
          allow_search_indexing?: boolean;
          show_capability_badges?: boolean;
          show_ai_disclosures?: boolean;
          show_reflections?: boolean;
          show_journey_timeline?: boolean;
          custom_share_message?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          portfolio_id?: string;
          allow_search_indexing?: boolean;
          show_capability_badges?: boolean;
          show_ai_disclosures?: boolean;
          show_reflections?: boolean;
          show_journey_timeline?: boolean;
          custom_share_message?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      applications: {
        Row: {
          id: string;
          slug: string;
          name_en: string;
          name_bn: string;
          description_en: string;
          description_bn: string;
          is_active: boolean;
          sort_order: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          slug: string;
          name_en: string;
          name_bn: string;
          description_en: string;
          description_bn: string;
          is_active?: boolean;
          sort_order?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          slug?: string;
          name_en?: string;
          name_bn?: string;
          description_en?: string;
          description_bn?: string;
          is_active?: boolean;
          sort_order?: number;
          created_at?: string;
        };
        Relationships: [];
      };
      competency_frameworks: {
        Row: {
          id: string;
          version: string;
          title: string;
          proficiency_levels: Json;
          is_active: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          version: string;
          title: string;
          proficiency_levels?: Json;
          is_active?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          version?: string;
          title?: string;
          proficiency_levels?: Json;
          is_active?: boolean;
          created_at?: string;
        };
        Relationships: [];
      };
      competencies: {
        Row: {
          id: string;
          framework_id: string | null;
          slug: string;
          application_slug: string;
          name_en: string;
          name_bn: string;
          definition_en: string;
          definition_bn: string;
          behavioral_indicators: Json;
          related_competencies: string[];
          created_at: string;
        };
        Insert: {
          id?: string;
          framework_id?: string | null;
          slug: string;
          application_slug: string;
          name_en: string;
          name_bn: string;
          definition_en: string;
          definition_bn: string;
          behavioral_indicators?: Json;
          related_competencies?: string[];
          created_at?: string;
        };
        Update: {
          id?: string;
          framework_id?: string | null;
          slug?: string;
          application_slug?: string;
          name_en?: string;
          name_bn?: string;
          definition_en?: string;
          definition_bn?: string;
          behavioral_indicators?: Json;
          related_competencies?: string[];
          created_at?: string;
        };
        Relationships: [];
      };
      user_competency_profiles: {
        Row: {
          id: string;
          user_id: string;
          competency_slug: string;
          proficiency_level: string;
          independent_score: number | null;
          ai_assisted_score: number | null;
          evidence_count: number;
          last_assessed_at: string | null;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          competency_slug: string;
          proficiency_level?: string;
          independent_score?: number | null;
          ai_assisted_score?: number | null;
          evidence_count?: number;
          last_assessed_at?: string | null;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          competency_slug?: string;
          proficiency_level?: string;
          independent_score?: number | null;
          ai_assisted_score?: number | null;
          evidence_count?: number;
          last_assessed_at?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      evidence_records: {
        Row: {
          id: string;
          user_id: string;
          application_slug: string;
          competency_slug: string;
          source_type: string;
          source_id: string;
          assistance_mode: string;
          condition_notes: string | null;
          title: string;
          summary: string;
          proficiency_demonstrated: string | null;
          score: number | null;
          provenance: Json;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          application_slug: string;
          competency_slug: string;
          source_type: string;
          source_id: string;
          assistance_mode: string;
          condition_notes?: string | null;
          title: string;
          summary: string;
          proficiency_demonstrated?: string | null;
          score?: number | null;
          provenance?: Json;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          application_slug?: string;
          competency_slug?: string;
          source_type?: string;
          source_id?: string;
          assistance_mode?: string;
          condition_notes?: string | null;
          title?: string;
          summary?: string;
          proficiency_demonstrated?: string | null;
          score?: number | null;
          provenance?: Json;
          created_at?: string;
        };
        Relationships: [];
      };
      ai_usage_logs: {
        Row: {
          id: string;
          user_id: string | null;
          application_slug: string | null;
          workflow: string;
          provider: string;
          model: string;
          mode: string;
          prompt_tokens: number | null;
          completion_tokens: number | null;
          total_tokens: number | null;
          estimated_cost_usd: number | null;
          duration_ms: number | null;
          status: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string | null;
          application_slug?: string | null;
          workflow: string;
          provider: string;
          model: string;
          mode: string;
          prompt_tokens?: number | null;
          completion_tokens?: number | null;
          total_tokens?: number | null;
          estimated_cost_usd?: number | null;
          duration_ms?: number | null;
          status?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string | null;
          application_slug?: string | null;
          workflow?: string;
          provider?: string;
          model?: string;
          mode?: string;
          prompt_tokens?: number | null;
          completion_tokens?: number | null;
          total_tokens?: number | null;
          estimated_cost_usd?: number | null;
          duration_ms?: number | null;
          status?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      notifications: {
        Row: {
          id: string;
          user_id: string;
          title: string;
          message: string;
          category: string;
          action_url: string | null;
          is_read: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          title: string;
          message: string;
          category?: string;
          action_url?: string | null;
          is_read?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          title?: string;
          message?: string;
          category?: string;
          action_url?: string | null;
          is_read?: boolean;
          created_at?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      [_ in never]: never;
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
}

export type Profile = Database["public"]["Tables"]["profiles"]["Row"];
