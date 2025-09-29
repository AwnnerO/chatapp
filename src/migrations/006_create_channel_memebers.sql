CREATE  TABLE IF NOT EXISTS channel_memebers (
	channel_id UUID REFERENCES channels(id) ON DELETE CASCADE,
	user_id UUID REFERENCES users(id) ON DELETE CASCADE,
	joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
	PRIMARY KEY (channel_id, user_id)
)
