import type { Plan, Confidence } from './domain';
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];
type Table<Row> = { Row: Row; Insert: Partial<Row>; Update: Partial<Row>; Relationships: [] };
type Stamp = { id: string; is_demo: boolean; created_at: string };
export type DbChannel = Stamp & {
  youtube_channel_id: string;
  title: string;
  subscriber_count: number | null;
  video_count: number;
  is_authoritative: boolean;
  updated_at: string;
};
export type DbVideo = Stamp & {
  youtube_video_id: string;
  channel_id: string;
  title: string;
  description: string;
  published_at: string;
  thumbnail_url: string | null;
  duration: string;
  discovered_at: string;
  updated_at: string;
};
export type DbSignal = Stamp & {
  topic_id: string;
  opportunity_score: number;
  velocity_score: number;
  breakout_score: number;
  competition_score: number;
  freshness_score: number;
  confidence_score: number;
  explanation: Json;
  analytics: Json;
};
export type DbProfile = Stamp & {
  user_id: string;
  name: string;
  channel_url: string | null;
  subscriber_range: string | null;
  content_type: 'Long-form' | 'Shorts' | 'Both';
  upload_frequency: string | null;
  topics_of_interest: string[];
  onboarding_completed: boolean;
};
export type DbSubscription = {
  user_id: string;
  provider: string;
  provider_customer_id: string | null;
  provider_subscription_id: string | null;
  plan: Plan;
  status: string;
  current_period_end: string | null;
  cancel_at_period_end: boolean;
  event_occurred_at: string | null;
  is_demo: boolean;
  updated_at: string;
};
export type Database = {
  public: {
    Tables: {
      request_limit_buckets: Table<{ key: string; hits: number; expires_at: string }>;
      policy_acceptances: Table<{
        user_id: string;
        terms_version: string;
        privacy_version: string;
        accepted_at: string;
      }>;
      users: Table<Stamp>;
      profiles: Table<DbProfile>;
      games: Table<{ id: string; slug: string; name: string; active: boolean; is_demo: boolean }>;
      search_queries: Table<{
        id: string;
        game_id: string;
        query: string;
        enabled: boolean;
        last_searched_at: string | null;
        is_demo: boolean;
      }>;
      channels: Table<DbChannel>;
      videos: Table<DbVideo>;
      video_snapshots: Table<{
        id: number;
        video_id: string;
        views: number;
        likes: number | null;
        comments: number | null;
        captured_at: string;
        is_demo: boolean;
      }>;
      topics: Table<
        Stamp & {
          game_id: string;
          slug: string;
          name: string;
          summary: string;
          confidence: Confidence;
          official_evidence_url: string | null;
          updated_at: string;
        }
      >;
      topic_videos: Table<{
        topic_id: string;
        video_id: string;
        relevance_score: number;
        is_demo: boolean;
      }>;
      topic_snapshots: Table<{
        id: number;
        topic_id: string;
        video_count: number;
        views_gained: number;
        velocity: number;
        breakout_score: number;
        competition_score: number;
        captured_at: string;
        is_demo: boolean;
      }>;
      signals: Table<DbSignal>;
      tracked_channels: Table<{
        user_id: string;
        channel_id: string;
        created_at: string;
        is_demo: boolean;
      }>;
      watchlists: Table<{
        user_id: string;
        topic_id: string;
        created_at: string;
        is_demo: boolean;
      }>;
      alerts: Table<{
        id: string;
        user_id: string;
        topic_id: string | null;
        enabled: boolean;
        threshold: number;
        last_sent_at: string | null;
        is_demo: boolean;
      }>;
      content_generations: Table<
        Stamp & {
          user_id: string;
          topic_id: string | null;
          generation_type: string;
          input_context: Json;
          output: Json;
          model: string;
          token_usage: number;
        }
      >;
      subscriptions: Table<DbSubscription>;
      usage_events: Table<Stamp & { user_id: string | null; event_type: string; metadata: Json }>;
      generation_reservations: Table<{
        id: string;
        user_id: string;
        request_id: string;
        period_start: string;
        status: 'pending' | 'complete' | 'failed';
        created_at: string;
      }>;
      billing_checkouts: Table<{
        id: string;
        user_id: string;
        transaction_id: string | null;
        customer_id: string | null;
        plan: string;
        price_id: string;
        is_founding: boolean;
        completed: boolean;
        request_status: 'new' | 'creating' | 'ready' | 'unknown' | 'canceled';
        expires_at: string;
        created_at: string;
      }>;
      webhook_events: Table<{
        event_id: string;
        event_type: string;
        occurred_at: string;
        processed_at: string;
      }>;
      job_runs: Table<{
        id: string;
        job_type: string;
        status: string;
        started_at: string;
        finished_at: string | null;
        search_calls: number;
        read_calls: number;
        error: string | null;
        metadata: Json;
      }>;
      clustering_cache: Table<{
        normalized_title: string;
        topic_slug: string;
        topic_name: string;
        relevance: number;
        method: string;
        version: number;
        updated_at: string;
      }>;
      app_config: Table<{ key: string; value: Json; updated_at: string }>;
      daily_signal_access: Table<{ user_id: string; day: string; topic_ids: string[] }>;
      plan_change_quotes: Table<{
        id: string;
        user_id: string;
        subscription_id: string;
        price_id: string;
        plan: string;
        preview: Json;
        status: string;
        expires_at: string;
        created_at: string;
      }>;
    };
    Views: Record<string, never>;
    Functions: {
      consume_request_limit: {
        Args: { p_key: string; p_limit: number; p_seconds: number };
        Returns: boolean;
      };
      daily_topics: {
        Args: { p_user: string; p_day: string; p_candidates: string[]; p_limit: number };
        Returns: string[];
      };
      complete_generation: {
        Args: {
          p_reservation: string;
          p_user: string;
          p_topic: string;
          p_context: Json;
          p_output: Json;
          p_model: string;
          p_tokens: number;
        };
        Returns: string;
      };
      create_creator_profile: {
        Args: { p_user: string; p_name: string; p_limit: number };
        Returns: string;
      };
      reserve_generation: {
        Args: { p_user: string; p_request: string; p_period: string; p_limit: number };
        Returns: string;
      };
      add_competitor: {
        Args: { p_user: string; p_channel: string; p_limit: number };
        Returns: undefined;
      };
      reserve_founding: { Args: { p_user: string; p_price: string }; Returns: string };
      reserve_billing_checkout: {
        Args: { p_user: string; p_customer: string; p_plan: string; p_price: string };
        Returns: Json;
      };
      sync_subscription: {
        Args: {
          p_event: string;
          p_type: string;
          p_occurred: string;
          p_user: string;
          p_customer: string;
          p_subscription: string;
          p_plan: string;
          p_status: string;
          p_period: string | null;
          p_cancel: boolean;
        };
        Returns: boolean;
      };
      apply_subscription_event: {
        Args: Database['public']['Functions']['sync_subscription']['Args'] & {
          p_transaction: string | null;
          p_checkout: string | null;
        };
        Returns: boolean;
      };
      complete_paid_checkout: {
        Args: { p_user: string; p_customer: string; p_transaction: string };
        Returns: boolean;
      };
      latest_signals: { Args: Record<string, never>; Returns: DbSignal[] };
      retain_youtube_data: { Args: Record<string, never>; Returns: undefined };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
