CREATE TABLE IF NOT EXISTS message_recipient (
    message_id UUID REFERENCES messages(id) ON DELETE CASCADE,
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    is_read BOOLEAN DEFAULT FALSE,
    delivered_at TIMESTAMPTZ,
    PRIMARY KEY (message_id, user_id)
);

