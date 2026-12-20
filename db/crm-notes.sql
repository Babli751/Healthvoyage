-- SAFE additive migration: timestamped contact-history log for CRM leads.
-- Apply on the box BEFORE the build:
--   PGPASSWORD=hvpass2026 psql -h localhost -U hv_user -d healthvoyage -f db/crm-notes.sql

CREATE TABLE IF NOT EXISTS inquiry_notes (
  id          SERIAL PRIMARY KEY,
  inquiry_id  INT NOT NULL REFERENCES inquiries(id) ON DELETE CASCADE,
  author      TEXT,                       -- manager who wrote it (optional)
  body        TEXT NOT NULL,              -- what happened: "Called, sent pricing…"
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_inquiry_notes_inquiry ON inquiry_notes(inquiry_id, created_at DESC);
