CREATE TABLE IF NOT EXISTS email_leads (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE COLLATE NOCASE,
  consent_version TEXT NOT NULL,
  consent_at TEXT NOT NULL,
  source TEXT NOT NULL,
  subscription_status TEXT NOT NULL DEFAULT 'subscribed' CHECK(subscription_status IN ('subscribed','unsubscribed')),
  notification_status TEXT NOT NULL DEFAULT 'pending' CHECK(notification_status IN ('pending','sending','sent','failed')),
  notification_attempts INTEGER NOT NULL DEFAULT 0,
  notified_at TEXT
);
CREATE INDEX IF NOT EXISTS email_leads_notification ON email_leads (notification_status, notification_attempts);
