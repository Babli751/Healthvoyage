-- SAFE, additive migration: CRM + B2B fields on the inquiries table.
-- Non-destructive (ADD COLUMN IF NOT EXISTS). Apply on the box BEFORE the build:
--   PGPASSWORD=hvpass2026 psql -h localhost -U hv_user -d healthvoyage -f db/crm-b2b-columns.sql

ALTER TABLE inquiries
  ADD COLUMN IF NOT EXISTS inquiry_type TEXT NOT NULL DEFAULT 'individual', -- individual | b2b
  ADD COLUMN IF NOT EXISTS org_name    TEXT,   -- B2B: company / agency / clinic name
  ADD COLUMN IF NOT EXISTS org_type    TEXT,   -- B2B: travel-agency | tour-operator | medical | other
  ADD COLUMN IF NOT EXISTS interest    TEXT,   -- which destination / direction they're interested in
  ADD COLUMN IF NOT EXISTS assigned_to TEXT,   -- CRM: manager handling this lead
  ADD COLUMN IF NOT EXISTS notes       TEXT,   -- CRM: free-text contact history / notes
  ADD COLUMN IF NOT EXISTS outcome     TEXT;   -- CRM: pending | won | lost

CREATE INDEX IF NOT EXISTS idx_inquiries_type ON inquiries(inquiry_type, created_at DESC);
