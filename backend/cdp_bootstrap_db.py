# cdp_bootstrap_db.py
import os
from sqlalchemy import (
    create_engine, MetaData, Table, Column, text,
    Integer, BigInteger, SmallInteger, String, Text, Boolean, Date, DateTime,
    Numeric, ForeignKey, CheckConstraint, UniqueConstraint
)

DB_URL = os.getenv("CLIMATEHUB_DB_URL")
engine = create_engine(DB_URL, future=True, connect_args={"options": "-csearch_path=cdp,public"})
md = MetaData(schema="cdp")

def pct_ck(colname: str, name: str):
    return CheckConstraint(f'("{colname}" IS NULL) OR ("{colname}" >= 0 AND "{colname}" <= 100)', name=name)

# --- core holder (minimal) ---
reporting_sets = Table("reporting_sets", md,
    Column("reporting_set_id", BigInteger, primary_key=True),
    Column("org_name", String(255), nullable=False),
    Column("reporting_year", SmallInteger, nullable=False),
    Column("currency_code", String(3), nullable=False),  # e.g., USD
    Column("consolidation_approach", String(64)),        # equity_share|operational_control|financial_control|other
    UniqueConstraint("org_name", "reporting_year", name="uk_reporting_set"),
)

# --- 1) commodity metrics + Soy rule ---
commodity_metrics = Table("commodity_metrics", md,
    Column("commodity_id", BigInteger, primary_key=True),
    Column("reporting_set_id", ForeignKey("cdp.reporting_sets.reporting_set_id", ondelete="CASCADE"), nullable=False),
    Column("commodity_code", String(64), nullable=False),   # e.g., 'Soy', 'Palm oil', 'Timber'
    Column("total_volume_tonnes", Numeric(20,6)),           # if provided, must be >= direct+embedded (for Soy rule)
    Column("direct_volume_tonnes", Numeric(20,6)),
    Column("embedded_volume_tonnes", Numeric(20,6)),
    Column("notes", Text),

    # Soy rule: for commodity 'Soy', require at least one of direct/embedded; if total is present, direct+embedded <= total
    CheckConstraint("""
      CASE WHEN lower(commodity_code) = 'soy'
           THEN (
              (direct_volume_tonnes IS NOT NULL OR embedded_volume_tonnes IS NOT NULL)
              AND (
                   total_volume_tonnes IS NULL
                OR (COALESCE(direct_volume_tonnes,0) + COALESCE(embedded_volume_tonnes,0)) <= total_volume_tonnes
              )
           )
           ELSE TRUE
      END
    """, name="chk_soy_sum"),
)

# --- 2) conversion meta for commodities (links to commodity_metrics) ---
commodity_conversion_meta = Table("commodity_conversion_meta", md,
    Column("conversion_id", BigInteger, primary_key=True),
    Column("commodity_id", ForeignKey("cdp.commodity_metrics.commodity_id", ondelete="CASCADE"), nullable=False),
    Column("original_unit", String(64), nullable=False),           # e.g., gallons, short_ton, m3
    Column("conversion_methodology", Text, nullable=False),        # narrative: method & factors used
    Column("conversion_factor_source", String(255)),               # e.g., FAO, EPA, internal calc doc
    UniqueConstraint("commodity_id", name="uk_conversion_per_commodity") # at most one record per commodity row
)

# --- 3) value chain mapping (tiers + coverage) ---
value_chain_mapping = Table("value_chain_mapping", md,
    Column("mapping_id", BigInteger, primary_key=True),
    Column("reporting_set_id", ForeignKey("cdp.reporting_sets.reporting_set_id", ondelete="CASCADE"), nullable=False),
    Column("commodity_code", String(64), nullable=False),
    Column("highest_tier_mapped", SmallInteger),  # 1..n
    Column("highest_tier_known_not_mapped", SmallInteger),
    CheckConstraint("(highest_tier_mapped IS NULL OR highest_tier_mapped >= 1)", name="ck_highest_tier_mapped_min"),
    CheckConstraint("(highest_tier_known_not_mapped IS NULL OR highest_tier_known_not_mapped >= 1)", name="ck_highest_tier_known_min"),
    UniqueConstraint("reporting_set_id", "commodity_code", name="uk_vcmap_per_commodity")
)

value_chain_tier_coverage = Table("value_chain_tier_coverage", md,
    Column("coverage_id", BigInteger, primary_key=True),
    Column("mapping_id", ForeignKey("cdp.value_chain_mapping.mapping_id", ondelete="CASCADE"), nullable=False),
    Column("tier_number", SmallInteger, nullable=False),  # 1,2,3,4,5...
    Column("coverage_pct_suppliers", Numeric(5,2)),       # % suppliers mapped at this tier
    Column("coverage_pct_volume", Numeric(5,2)),          # optional: % volume mapped
    pct_ck("coverage_pct_suppliers", "ck_cov_suppliers_pct"),
    pct_ck("coverage_pct_volume", "ck_cov_volume_pct"),
    UniqueConstraint("mapping_id", "tier_number", name="uk_one_row_per_tier")
)

# --- 4) external reports + content elements (with new fields) ---
external_reports = Table("external_reports", md,
    Column("report_id", BigInteger, primary_key=True),
    Column("reporting_set_id", ForeignKey("cdp.reporting_sets.reporting_set_id", ondelete="CASCADE"), nullable=False),
    Column("title", String(255), nullable=False),
    Column("report_url", String(1024)),
    Column("framework", String(64)),              # e.g., CDP, GRI, TCFD, ESRS, IFRS
    Column("publication_status", String(64)),     # 'Complete' | 'Underway – previous year attached' | 'Underway – first year' | 'Not published'
    Column("year_of_report", SmallInteger),
    CheckConstraint("""
      publication_status IS NULL OR publication_status IN (
        'Complete',
        'Underway – previous year attached',
        'Underway – first year',
        'Not published'
      )
    """, name="ck_publication_status"),
    CheckConstraint("(year_of_report IS NULL OR (year_of_report BETWEEN 1990 AND 2100))", name="ck_year_of_report")
)

report_content_elements = Table("report_content_elements", md,
    Column("content_id", BigInteger, primary_key=True),
    Column("report_id", ForeignKey("cdp.external_reports.report_id", ondelete="CASCADE"), nullable=False),
    Column("content_element", String(128), nullable=False),  # e.g., Governance, Risks, Emissions targets, Water metrics
    Column("is_included", Boolean, nullable=False, default=True),
    Column("page_section_ref", String(255)),                # NEW: specific page/section (e.g., "pp. 14–18; Annex B")
    UniqueConstraint("report_id", "content_element", name="uk_report_content")
)

# --- 5) policy engagement / trade associations (alignment + funding type/precision) ---
trade_association_engagements = Table("trade_association_engagements", md,
    Column("engagement_id", BigInteger, primary_key=True),
    Column("reporting_set_id", ForeignKey("cdp.reporting_sets.reporting_set_id", ondelete="CASCADE"), nullable=False),
    Column("association_name", String(255), nullable=False),
    Column("engagement_type", String(128)),  # e.g., member, board seat, ad-hoc dialogue
    Column("position_alignment", String(16)),# must be one of: Aligned|Mixed|Inconsistent|Unknown
    Column("funding_amount", Numeric(20,2)), # financial precision
    Column("funding_currency", String(3)),   # ISO code
    Column("notes", Text),
    CheckConstraint("position_alignment IS NULL OR position_alignment IN ('Aligned','Mixed','Inconsistent','Unknown')", name="ck_position_alignment"),
    CheckConstraint("(funding_amount IS NULL OR funding_amount >= 0)", name="ck_funding_nonneg"),
)

# --- OPTIONAL: small helper to demonstrate % constraints elsewhere (add more tables later as needed) ---
internal_pricing = Table("internal_pricing", md,
    Column("pricing_id", BigInteger, primary_key=True),
    Column("reporting_set_id", ForeignKey("cdp.reporting_sets.reporting_set_id", ondelete="CASCADE"), nullable=False),
    Column("price_type", String(32), nullable=False),        # Shadow | Internal fee | Internal trading
    Column("applies_to_scope1", Boolean, default=False),
    Column("applies_to_scope2", Boolean, default=False),
    Column("applies_to_scope3", Boolean, default=False),
    Column("is_uniform_price", Boolean, default=True),
    Column("current_price_per_tco2e", Numeric(20,2)),
    Column("expected_annual_change_pct", Numeric(5,2)),      # % change per year
    pct_ck("expected_annual_change_pct", "ck_expected_change_pct")
)

with engine.begin() as cxn:
    # Ensure schema exists and session search_path is set, without touching DB default
    cxn.execute(text("CREATE SCHEMA IF NOT EXISTS cdp"))
    cxn.execute(text("SET search_path TO cdp, public"))
    print("✓ Using schema: cdp")

    # Create all tables idempotently
    md.create_all(cxn)
    print("✓ Tables created/verified in cdp schema")

    # --- QA view: flag commodity rows with tonnes but missing conversion metadata ---
    cxn.execute(text("""
    CREATE OR REPLACE VIEW cdp.v_missing_conversion_meta AS
    SELECT cm.commodity_id, cm.reporting_set_id, cm.commodity_code, cm.total_volume_tonnes
    FROM cdp.commodity_metrics cm
    LEFT JOIN cdp.commodity_conversion_meta ccm ON ccm.commodity_id = cm.commodity_id
    WHERE cm.total_volume_tonnes IS NOT NULL
      AND ccm.conversion_id IS NULL;
    """))
    print("✓ QA view created: cdp.v_missing_conversion_meta")

print("\n============================================================")
print("✅ CDP Phase-1.6 delta installed (new cdp schema).")
print("   • Percentage range checks enforced")
print("   • Soy commodity integrity check enforced")
print("   • Trade association alignment constrained")
print("   • Financial amounts set to NUMERIC(20,2) with non-neg checks")
print("   • Value-chain mapping & tier coverage created")
print("   • Commodity conversion metadata created")
print("   • External reports updated with publication status & year")
print("   • Report content elements include page/section ref")
print("   • QA view cdp.v_missing_conversion_meta available")
print("============================================================")
