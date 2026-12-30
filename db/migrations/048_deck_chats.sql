CREATE TABLE deck_chats (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  is_current boolean NOT NULL DEFAULT true,
  revision integer NOT NULL DEFAULT 0,
  proposal jsonb,
  version_id uuid REFERENCES deck_generation_jobs(id) ON DELETE SET NULL
);

CREATE UNIQUE INDEX deck_chats_current_idx
  ON deck_chats (tenant_id, user_id) WHERE is_current;

CREATE TABLE deck_chat_turns (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  chat_id uuid NOT NULL REFERENCES deck_chats(id) ON DELETE CASCADE,
  request_id uuid NOT NULL,
  request jsonb NOT NULL,
  status text NOT NULL DEFAULT 'queued'
    CHECK (status IN ('queued', 'processing', 'succeeded', 'failed')),
  reply text,
  error_message text,
  job_id uuid REFERENCES deck_generation_jobs(id) ON DELETE SET NULL,
  attempts integer NOT NULL DEFAULT 0,
  lock_version integer NOT NULL DEFAULT 0,
  locked_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (chat_id, request_id)
);

CREATE UNIQUE INDEX deck_chat_turn_active_idx ON deck_chat_turns (chat_id)
  WHERE status IN ('queued', 'processing');
CREATE INDEX deck_chat_turn_queue_idx ON deck_chat_turns (created_at)
  WHERE status IN ('queued', 'processing');

ALTER TABLE deck_generation_jobs
  ADD COLUMN chat_id uuid REFERENCES deck_chats(id) ON DELETE CASCADE,
  ADD COLUMN base_version_id uuid,
  ADD COLUMN request_id uuid,
  ADD COLUMN proposal_id uuid,
  ADD COLUMN snapshot jsonb,
  ADD COLUMN design_system jsonb,
  ADD COLUMN assets jsonb,
  ADD COLUMN lock_version integer NOT NULL DEFAULT 0;

CREATE UNIQUE INDEX deck_jobs_chat_request_idx
  ON deck_generation_jobs (chat_id, request_id);
CREATE UNIQUE INDEX deck_jobs_chat_active_idx ON deck_generation_jobs (chat_id)
  WHERE chat_id IS NOT NULL AND status IN ('queued', 'processing');
CREATE INDEX deck_jobs_chat_versions_idx ON deck_generation_jobs (chat_id, created_at DESC)
  WHERE status = 'succeeded';

ALTER TABLE deck_slide_previews ADD COLUMN slide_id uuid;
