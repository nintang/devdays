#!/usr/bin/env python3
"""
mini_emissions_noargs.py
------------------------
No-args version for a tiny LDEQ/CDP demo database.

What it does (in order):
  1) Connects to Postgres (see CONFIG below).
  2) Creates schema/table/views if missing (idempotent).
  3) Seeds a few short dummy rows.
  4) Exports two short CSVs:
       - mini.export_ldeq  -> OUT_LDEQ
       - mini.export_cdp   -> OUT_CDP
"""

import os
import sys
import psycopg2
from psycopg2.extras import DictCursor

# ============================================
# CONFIG — change these if needed
# ============================================
PGHOST     = os.getenv("PGHOST", "127.0.0.1")
PGPORT     = int(os.getenv("PGPORT", "5432"))
PGDBNAME   = os.getenv("PGDATABASE", "mini_emissions")   # you said you've created/connected this DB
PGUSER     = os.getenv("PGUSER", "postgres")
PGPASSWORD = os.getenv("PGPASSWORD", "postgres")

# Toggle steps (True/False)
DO_INIT   = True
DO_SEED   = True
DO_EXPORT = True      # exports both LDEQ and CDP views when True

# Export settings
EXPORT_YEAR = 2024    # set to None to export all years
OUT_LDEQ    = "ldeq_2024.csv"
OUT_CDP     = "cdp_2024.csv"
# ============================================

def get_conn():
    try:
        conn = psycopg2.connect(
            host=PGHOST,
            port=PGPORT,
            dbname=PGDBNAME,
            user=PGUSER,
            password=PGPASSWORD,
        )
        conn.autocommit = False
        return conn
    except Exception as e:
        print(f"[ERR] Unable to connect to Postgres: {e}", file=sys.stderr)
        sys.exit(2)

SQL_INIT = """
-- keep things tidy in a schema
CREATE SCHEMA IF NOT EXISTS mini;
SET search_path TO mini, public;

-- (Re)create minimal table if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema='mini' AND table_name='emission_min'
  ) THEN
    CREATE TABLE mini.emission_min (
      id             SERIAL PRIMARY KEY,
      facility_code  VARCHAR(40)  NOT NULL,              -- shared
      org_name       VARCHAR(120),                       -- CDP-only
      ldeq_ai_id     VARCHAR(40),                        -- LDEQ-only
      year           INT NOT NULL,                       -- shared (annual base)
      pollutant      VARCHAR(16) NOT NULL,               -- e.g., 'CO2'
      mass_t         NUMERIC(12,3) NOT NULL,             -- metric tonnes
      scope          VARCHAR(40),                        -- CDP-only
      source_type    VARCHAR(20),                        -- LDEQ-only
      method         VARCHAR(40),                        -- shared
      verified       BOOLEAN NOT NULL DEFAULT FALSE,     -- shared
      CONSTRAINT chk_year_reasonable CHECK (year BETWEEN 1990 AND 2100),
      CONSTRAINT chk_mass_nonneg    CHECK (mass_t >= 0),
      CONSTRAINT chk_scope_known CHECK (
        scope IS NULL OR scope IN ('Scope 1','Scope 2 (Location-based)','Scope 2 (Market-based)')
      ),
      CONSTRAINT chk_source_type_known CHECK (
        source_type IS NULL OR source_type IN ('Point','Area','Fugitive','Vented','Flared','Mobile')
      )
    );
    CREATE INDEX IF NOT EXISTS ix_emission_min_year     ON mini.emission_min (year);
    CREATE INDEX IF NOT EXISTS ix_emission_min_facility ON mini.emission_min (facility_code);
    CREATE INDEX IF NOT EXISTS ix_emission_min_ldeq_ai  ON mini.emission_min (ldeq_ai_id);
    CREATE INDEX IF NOT EXISTS ix_emission_min_org_name ON mini.emission_min (org_name);
    COMMENT ON TABLE mini.emission_min IS
    'Minimal canonical table for dummy CSVs (intersection + LDEQ-only + CDP-only).';
    COMMENT ON COLUMN mini.emission_min.mass_t IS
    'Metric tonnes (t). For CDP export in this demo, we treat as MT CO2e.';
  END IF;
END $$;

-- Views are (re)created idempotently
DROP VIEW IF EXISTS mini.export_ldeq;
CREATE VIEW mini.export_ldeq AS
SELECT
  ldeq_ai_id,
  year,
  facility_code,
  pollutant,
  ROUND(mass_t / 0.907185, 3) AS mass_tons_short,  -- t -> short tons
  source_type,
  method,
  verified
FROM mini.emission_min
WHERE ldeq_ai_id IS NOT NULL;

COMMENT ON VIEW mini.export_ldeq IS
'Short LDEQ-style export. mass_t converted to short tons.';

DROP VIEW IF EXISTS mini.export_cdp;
CREATE VIEW mini.export_cdp AS
SELECT
  org_name,
  year,
  scope AS reporting_scope,
  pollutant,
  mass_t AS emissions_mt_co2e,                      -- treat as MT CO2e for demo
  verified
FROM mini.emission_min
WHERE org_name IS NOT NULL
  AND scope    IS NOT NULL;

COMMENT ON VIEW mini.export_cdp IS
'CDP-style export (annual). Emits mass_t as MT CO2e with scope column.';
"""

SQL_SEED = """
-- very small dataset to keep CSVs short
INSERT INTO mini.emission_min
(facility_code, org_name, ldeq_ai_id, year, pollutant, mass_t, scope,                      source_type, method,    verified)
VALUES
('ACME-LA-01','Acme Corp','AI-123456',2024,'CO2',1250.000,'Scope 1',                       'Point',     'Measured', true),
('ACME-LA-01','Acme Corp','AI-123456',2024,'CO2', 400.000,'Scope 2 (Location-based)',      'Point',     'Estimated',false),
('BAYOU-PLANT','Bayou Energy','AI-654321',2024,'CO2',  90.000, NULL,                       'Fugitive',  'Estimated',false)
ON CONFLICT DO NOTHING;
"""

def init_schema(conn):
    with conn.cursor() as cur:
        cur.execute(SQL_INIT)
    conn.commit()
    print("[OK] init: schema/table/views ready.")

def seed_data(conn):
    with conn.cursor() as cur:
        cur.execute("SET search_path TO mini, public;")
        cur.execute(SQL_SEED)
    conn.commit()
    print("[OK] seed: inserted a few short rows (or already present).")

def export_view_to_csv(conn, view_name: str, out_path: str, year: int | None):
    query = f"SELECT * FROM mini.{view_name}"
    if year is not None:
        query += f" WHERE year = {int(year)}"  # safe int cast

    sql_copy = f"COPY ({query}) TO STDOUT WITH CSV HEADER"
    with conn.cursor(cursor_factory=DictCursor) as cur, open(out_path, "w", encoding="utf-8", newline="") as fh:
        cur.copy_expert(sql_copy, fh)
    conn.commit()
    print(f"[OK] export: mini.{view_name} -> {out_path}")

def main():
    conn = get_conn()
    try:
        if DO_INIT:
            init_schema(conn)
        if DO_SEED:
            seed_data(conn)
        if DO_EXPORT:
            # LDEQ
            export_view_to_csv(conn, "export_ldeq", OUT_LDEQ, EXPORT_YEAR)
            # CDP
            export_view_to_csv(conn, "export_cdp",  OUT_CDP,  EXPORT_YEAR)
    except Exception as e:
        conn.rollback()
        print(f"[ERR] script failed: {e}", file=sys.stderr)
        sys.exit(3)
    finally:
        conn.close()
        print("[DONE] all steps finished.")

if __name__ == "__main__":
    main()
