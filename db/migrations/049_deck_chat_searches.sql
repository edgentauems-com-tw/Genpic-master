ALTER TABLE deck_chat_turns ADD COLUMN searches jsonb NOT NULL DEFAULT '[]'::jsonb;
