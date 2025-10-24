import os
from sqlalchemy import (
    create_engine, MetaData, Table, Column,
    Integer, BigInteger, SmallInteger, String, Text, Boolean, Date, DateTime,
    Numeric, ForeignKey, CheckConstraint, UniqueConstraint
)
from sqlalchemy.sql import text

# DB_URL = os.getenv("DATABASE_URL", "postgresql+psycopg2://postgres:postgres@localhost:5432/eric_v4")
DB_URL = os.getenv("CLIMATEHUB_DB_URL")
# print(DB_URL)
engine = create_engine(DB_URL, future=True,  connect_args={"options": "-csearch_path=ldeq,public"})
with engine.connect() as conn:
    print("search_path:", conn.exec_driver_sql("SHOW search_path").scalar())
md = MetaData(schema="ldeq")

# =========================
# LOOKUPS / REFERENCE LISTS
# =========================

# inventory status lifecycle
inventory_statuses = Table("inventory_statuses", md,
    Column("inventory_status_id", SmallInteger, primary_key=True),
    Column("code", String(24), unique=True, nullable=False),  # Editing, Submitted, Revised, Certified
    Column("is_active", Boolean, nullable=False, default=True),
)

# statuses for facility/source/process/release_point (Active, Idle, Permanently Shutdown, Permitted not built, etc.)
statuses = Table("statuses", md,
    Column("status_id", SmallInteger, primary_key=True),
    Column("domain", String(24), nullable=False),             # facility|source|process|release_point
    Column("code", String(32), nullable=False),
    Column("is_active", Boolean, nullable=False, default=True),
    UniqueConstraint("domain", "code", name="statuses_domain_code_uk"),
)

# estimation methods (e.g., CEMS, Emission_Factor, Mass_Balance)
estimation_methods = Table("estimation_methods", md,
    Column("method_id", SmallInteger, primary_key=True),
    Column("code", String(64), unique=True, nullable=False),
    Column("name", String(256), nullable=False),
    Column("is_active", Boolean, nullable=False, default=True),
)

# horizontal coordinate collection methods (e.g., GPS, Survey)
horizontal_collection_methods = Table("horizontal_collection_methods", md,
    Column("method_id", SmallInteger, primary_key=True),
    Column("name", String(128), unique=True, nullable=False),
)

# control device types
control_device_types = Table("control_device_types", md,
    Column("device_type_id", SmallInteger, primary_key=True),
    Column("name", String(128), unique=True, nullable=False),
)

# pollutants
pollutants = Table("pollutants", md,
    Column("pollutant_id", SmallInteger, primary_key=True),
    Column("code", String(32), unique=True, nullable=False),   # e.g., PM10, PM2_5, VOC
    Column("name", String(128), nullable=False),
    # drives unit rules: CRITERIA, HRVOC (criteria units), TOXIC
    Column("regulatory_class", String(16), nullable=False),
    Column("is_voc", Boolean, nullable=False, default=False),
    Column("is_voc_tap", Boolean, nullable=False, default=False),
    CheckConstraint("regulatory_class IN ('CRITERIA','HRVOC','TOXIC')", name="poll_regclass_ck"),
)

# source categories (to allow conditional process_id)
source_categories = Table("source_categories", md,
    Column("category_id", SmallInteger, primary_key=True),
    Column("name", String(64), unique=True, nullable=False),  # e.g., "Standard", "Fugitive Emissions", "Insignificant Activities", "GCXVII Emissions"
)

# =========================
# INVENTORY / CONTACTS
# =========================

inventories = Table("inventories", md,
    Column("inventory_id", BigInteger, primary_key=True),
    Column("inventory_status_id", ForeignKey("inventory_statuses.inventory_status_id"), nullable=False),
    Column("ai_id", String(32), nullable=False),  # Agency Interest
    Column("year", Integer, nullable=False),
    Column("inventory_type", String(24), nullable=False),      # CRITERIA | TOXIC | CRITERIA_AND_TOXIC
    Column("start_date", Date),
    Column("end_date", Date),
    Column("ozone_nonattainment", Boolean, nullable=False, default=False),
    CheckConstraint("inventory_type IN ('CRITERIA','TOXIC','CRITERIA_AND_TOXIC')", name="inv_type_ck"),
)

contacts = Table("contacts", md,
    Column("contact_id", BigInteger, primary_key=True),
    Column("title", String(128)),                                  # REQUIRED by ERIC
    Column("first_name", String(100), nullable=False),
    Column("last_name", String(100), nullable=False),
    Column("email", String(256), nullable=False),
    Column("phone", String(50), nullable=False),
    # full address (all required for Facility Contact & Billing Party)
    Column("address1", String(255), nullable=False),
    Column("address2", String(255)),
    Column("address3", String(255)),
    Column("city", String(100), nullable=False),
    Column("state", String(2), nullable=False),
    Column("zip_code", String(20), nullable=False),
    Column("company", String(256)),
)

inventory_contacts = Table("inventory_contacts", md,
    Column("inventory_id", ForeignKey("inventories.inventory_id", ondelete="CASCADE"), primary_key=True),
    Column("contact_id", ForeignKey("contacts.contact_id", ondelete="CASCADE"), primary_key=True),
    Column("contact_type", String(32), nullable=False),  # 'EI Facility Contact' | 'EI Billing Party' | 'EI Consultant' | 'Other'
    CheckConstraint("contact_type IN ('EI Facility Contact','EI Billing Party','EI Consultant','Other')", name="inv_contact_type_ck"),
    # exactly one Billing Party per inventory
    UniqueConstraint("inventory_id", "contact_type", name="inv_one_billing_party_uk", deferrable=True, initially="DEFERRED"),
)

# =========================
# FACILITY / LOCATION
# =========================

facilities = Table("facilities", md,
    Column("facility_id", BigInteger, primary_key=True),
    Column("inventory_id", ForeignKey("inventories.inventory_id", ondelete="CASCADE"), nullable=False),
    Column("status_id", ForeignKey("statuses.status_id"), nullable=False),
    Column("name", String(255), nullable=False),
    Column("is_portable", Boolean, nullable=False, default=False),

    # physical address (distinct from owner mailing)
    Column("fac_addr1", String(255), nullable=False),
    Column("fac_addr2", String(255)),
    Column("fac_addr3", String(255)),
    Column("fac_city", String(100), nullable=False),
    Column("fac_state", String(2), nullable=False),
    Column("fac_zip", String(20), nullable=False),

    # owner/operator snippets (TEMPO-sourced)
    Column("owner_name", String(255)),
    Column("owner_addr1", String(255)),
    Column("owner_city", String(100)),
    Column("owner_state", String(2)),
    Column("owner_zip", String(20)),
    Column("owner_phone", String(50)),

    # business codes (TEMPO)
    Column("sic_primary", String(4)),
    Column("naics_primary", String(6)),

    # ownership dates (TEMPO) used to validate inventory dates
    Column("ownership_start_date", Date),
    Column("ownership_end_date", Date),

    # front-gate coordinates (precision limits!)
    Column("latitude", Numeric(8,5)),      # max 5 decimal places
    Column("longitude", Numeric(8,5)),     # max 5 decimal places
    Column("utm_easting_m", Numeric(12,1)), # max 1 decimal place
    Column("utm_northing_m", Numeric(12,1)),
    Column("utm_zone", SmallInteger),
    Column("coord_datum", String(16), default="NAD83"),
    Column("horiz_accuracy_m", Integer),    # integer meters only
    Column("horiz_collect_method_id", ForeignKey("horizontal_collection_methods.method_id")),

    CheckConstraint("(coord_datum IS NULL) OR (coord_datum = 'NAD83')", name="facility_datum_nad83_ck"),
)

portable_source_locations = Table("portable_source_locations", md,
    Column("portable_loc_id", BigInteger, primary_key=True),
    Column("facility_id", ForeignKey("facilities.facility_id", ondelete="CASCADE"), nullable=False),
    Column("location_id", String(6), nullable=False),  # <= 6 chars, REQUIRED
    Column("parish", String(64), nullable=False),      # REQUIRED
    Column("start_date", Date, nullable=False),
    Column("end_date", Date),
    Column("latitude", Numeric(8,5)),
    Column("longitude", Numeric(8,5)),
    Column("utm_easting_m", Numeric(12,1)),
    Column("utm_northing_m", Numeric(12,1)),
    Column("utm_zone", SmallInteger),
    Column("coord_datum", String(16), default="NAD83"),
    Column("horiz_accuracy_m", Integer),
    Column("horiz_collect_method_id", ForeignKey("horizontal_collection_methods.method_id")),
    CheckConstraint("(coord_datum IS NULL) OR (coord_datum = 'NAD83')", name="portable_datum_nad83_ck"),
)

# =========================
# EMISSIONS PATH
# =========================

sources = Table("sources", md,
    Column("source_id", BigInteger, primary_key=True),
    Column("facility_id", ForeignKey("facilities.facility_id", ondelete="CASCADE"), nullable=False),
    Column("status_id", ForeignKey("statuses.status_id"), nullable=False),
    Column("category_id", ForeignKey("source_categories.category_id"), nullable=False),  # Standard / Fugitive / IA / GCXVII
    Column("name", String(255), nullable=False),

    # extra metadata
    Column("source_type", String(64)),             # e.g., Boiler, Kiln
    Column("permit_number", String(64)),
    Column("eiq_number", String(64)),
)

processes = Table("processes", md,
    Column("process_id", BigInteger, primary_key=True),
    Column("source_id", ForeignKey("sources.source_id", ondelete="CASCADE"), nullable=False),
    Column("status_id", ForeignKey("statuses.status_id"), nullable=False),

    Column("scc", String(10)),                     # Source Classification Code
    Column("material_name", String(128)),          # required for some categories
    # annual & ozone average content (percent, max 2 decimals)
    Column("ash_content_pct_annual", Numeric(5,2)),
    Column("ash_content_pct_ozone",  Numeric(5,2)),
    Column("sulfur_content_pct_annual", Numeric(5,2)),
    Column("sulfur_content_pct_ozone",  Numeric(5,2)),

    # operating schedule
    Column("avg_hours_per_day", SmallInteger),     # 1..24
    Column("avg_days_per_week", SmallInteger),     # 1..7
    Column("total_weeks", SmallInteger),           # 1..52

    # seasonal throughput percents (must sum 100 ±1, enforced by trigger)
    Column("pct_winter", Numeric(6,3), default=0),
    Column("pct_spring", Numeric(6,3), default=0),
    Column("pct_summer", Numeric(6,3), default=0),
    Column("pct_fall", Numeric(6,3), default=0),
)

release_points = Table("release_points", md,
    Column("release_point_id", BigInteger, primary_key=True),
    Column("facility_id", ForeignKey("facilities.facility_id", ondelete="CASCADE"), nullable=False),
    Column("status_id", ForeignKey("statuses.status_id"), nullable=False),
    Column("rp_code", String(6), nullable=False),         # <= 6 char ID
    Column("type", String(16), nullable=False),           # STACK|VENT|AREA|FUGITIVE

    # stack/vent geometry
    Column("stack_height_ft", Numeric(12,3)),
    Column("stack_diameter_ft", Numeric(12,3)),
    Column("orientation_deg", Numeric(9,6)),              # decimal degrees 0..360
    Column("exit_gas_temp_f", Integer),                   # whole number
    Column("exit_gas_velocity_fps", Numeric(14,6)),
    Column("exit_gas_moisture_pct", Numeric(5,2)),
    Column("exit_gas_flow_rate", Numeric(20,8)),
    Column("flow_rate_unit", String(16)),                 # ACFM/SCFM/etc.

    # area/fugitive dimensions
    Column("area_width_ft", Numeric(12,3)),
    Column("area_length_ft", Numeric(12,3)),

    # coordinates (precision-limited)
    Column("latitude", Numeric(8,5)),
    Column("longitude", Numeric(8,5)),
    Column("utm_easting_m", Numeric(12,1)),
    Column("utm_northing_m", Numeric(12,1)),
    Column("utm_zone", SmallInteger),
    Column("coord_datum", String(16), default="NAD83"),
    Column("horiz_accuracy_m", Integer),
    Column("horiz_collect_method_id", ForeignKey("horizontal_collection_methods.method_id")),
    CheckConstraint("type IN ('STACK','VENT','AREA','FUGITIVE')", name="rp_type_ck"),
    CheckConstraint("(coord_datum IS NULL) OR (coord_datum = 'NAD83')", name="rp_datum_nad83_ck"),
    CheckConstraint("(orientation_deg IS NULL) OR (orientation_deg >= 0 AND orientation_deg < 360)", name="rp_orientation_ck"),
)

control_systems = Table("control_systems", md,
    Column("control_system_id", BigInteger, primary_key=True),
    Column("facility_id", ForeignKey("facilities.facility_id", ondelete="CASCADE"), nullable=False),
    Column("subject_item_id", String(64)),                         # ERIC "subject item" linkage
    Column("primary_device_type_id", ForeignKey("control_device_types.device_type_id")),
    Column("secondary_device_type_id", ForeignKey("control_device_types.device_type_id")),
    Column("description", String(255)),
)

# precision exactly ONE decimal place for efficiencies
control_efficiencies = Table("control_efficiencies", md,
    Column("control_system_id", ForeignKey("control_systems.control_system_id", ondelete="CASCADE"), primary_key=True),
    Column("pollutant_id", ForeignKey("pollutants.pollutant_id", ondelete="CASCADE"), primary_key=True),
    Column("primary_eff_pct", Numeric(5,1)),
    Column("secondary_eff_pct", Numeric(5,1)),
    Column("tertiary_eff_pct", Numeric(5,1)),
    Column("reported_total_eff_pct", Numeric(5,1)),
)

emission_factors = Table("emission_factors", md,
    Column("emission_factor_id", BigInteger, primary_key=True),
    Column("process_id", ForeignKey("processes.process_id", ondelete="CASCADE"), nullable=False),
    Column("pollutant_id", ForeignKey("pollutants.pollutant_id", ondelete="CASCADE"), nullable=False),
    Column("value", Numeric(30,15), nullable=False),     # up to 15 decimal places
    Column("numerator_unit", String(16), nullable=False),# lb, ton
    Column("denominator_unit", String(32), nullable=False), # MMBtu, gal, scf, etc.
    Column("source_ref", String(128)),                   # AP-42 etc.
    UniqueConstraint("process_id", "pollutant_id", name="ef_process_poll_uk"),
)

# emissions record
emissions = Table("emissions", md,
    Column("emission_id", BigInteger, primary_key=True),
    Column("inventory_id", ForeignKey("inventories.inventory_id", ondelete="CASCADE"), nullable=False),
    Column("facility_id", ForeignKey("facilities.facility_id", ondelete="CASCADE"), nullable=False),
    Column("source_id", ForeignKey("sources.source_id", ondelete="RESTRICT"), nullable=False),
    Column("process_id", ForeignKey("processes.process_id", ondelete="RESTRICT")),  # conditional NULL allowed
    Column("control_system_id", ForeignKey("control_systems.control_system_id", ondelete="RESTRICT")),
    Column("release_point_id", ForeignKey("release_points.release_point_id", ondelete="RESTRICT"), nullable=False),
    Column("pollutant_id", ForeignKey("pollutants.pollutant_id", ondelete="RESTRICT"), nullable=False),

    # emission type is REQUIRED by ERIC (e.g., Routine, Startup, Shutdown, Malfunction)
    Column("emission_type", String(24), nullable=False),

    # portable location requirement
    Column("portable_loc_id", ForeignKey("portable_source_locations.portable_loc_id")),

    # annual emissions (units depend on pollutant class)
    Column("annual_emissions_value", Numeric(18,6), nullable=False),
    Column("annual_emissions_unit", String(8), nullable=False),   # 'tons' or 'lb'
    Column("annual_estimation_method_id", ForeignKey("estimation_methods.method_id"), nullable=False),

    # ozone season (conditional)
    Column("ozone_season_emissions_value", Numeric(18,6)),
    Column("ozone_season_unit", String(16)),                      # must be 'lb/day' when required
    Column("ozone_season_method_id", ForeignKey("estimation_methods.method_id")),

    UniqueConstraint(
        "source_id","process_id","control_system_id","release_point_id","pollutant_id","emission_type","annual_emissions_unit",
        name="emissions_path_dedup_uk"
    ),
)

# ===============
# CREATE ALL
# ===============
with engine.begin() as cxn:
    # Set database default search_path so all connections (psql, apps) find ldeq objects
    cxn.execute(text("ALTER DATABASE climatehub SET search_path TO ldeq, public"))
    print("✓ Database default search_path set to: ldeq, public")
    
    # Drop any duplicate tables in public schema to prevent confusion
    # Keep public schema itself (PostGIS objects like spatial_ref_sys live there)
    cxn.execute(text("""
    DROP TABLE IF EXISTS public.contacts,
      public.control_device_types,
      public.control_efficiencies,
      public.control_systems,
      public.emission_factors,
      public.emissions,
      public.estimation_methods,
      public.facilities,
      public.horizontal_collection_methods,
      public.inventories,
      public.inventory_contacts,
      public.inventory_statuses,
      public.pollutants,
      public.portable_source_locations,
      public.processes,
      public.release_points,
      public.source_categories,
      public.sources,
      public.statuses
    CASCADE
    """))
    print("✓ Cleaned up any duplicate tables in public schema")
    
    # Create tables in ldeq schema (idempotent - only creates missing tables)
    md.create_all(cxn)
    print("✓ Tables created/verified in ldeq schema")

    # -----------
    # FUNCTIONS
    # -----------
    cxn.execute(text("""
    CREATE OR REPLACE FUNCTION public.haversine_m(lat1 double precision, lon1 double precision, lat2 double precision, lon2 double precision)
    RETURNS double precision AS $$
    DECLARE r double precision := 6371000.0;
    DECLARE dlat double precision := radians(lat2 - lat1);
    DECLARE dlon double precision := radians(lon2 - lon1);
    DECLARE a double precision := sin(dlat/2)^2 + cos(radians(lat1))*cos(radians(lat2))*sin(dlon/2)^2;
    BEGIN
      RETURN r * 2 * atan2(sqrt(a), sqrt(1-a));
    END; $$ LANGUAGE plpgsql IMMUTABLE;
    """))

    cxn.execute(text("""
    CREATE OR REPLACE FUNCTION public.control_total_eff(primary_eff numeric, secondary_eff numeric, tertiary_eff numeric)
    RETURNS numeric AS $$
    DECLARE p numeric := COALESCE(primary_eff,0);
    DECLARE s numeric := COALESCE(secondary_eff,0);
    DECLARE t numeric := COALESCE(tertiary_eff,0);
    BEGIN
      RETURN 100.0 * (1 - (1 - p/100.0) * (1 - s/100.0) * (1 - t/100.0));
    END; $$ LANGUAGE plpgsql IMMUTABLE;
    """))

    # try enabling postgis for cross-coordinate check (optional)
    try:
        cxn.execute(text("CREATE EXTENSION IF NOT EXISTS postgis"))
    except Exception:
        pass

    # -----------
    # TRIGGERS
    # -----------

    # processes: seasonal sum 100% ±1, operating schedule ranges
    cxn.execute(text("""
    CREATE OR REPLACE FUNCTION trg_process_checks()
    RETURNS trigger AS $$
    DECLARE total numeric;
    BEGIN
      -- seasonal %
      total := COALESCE(NEW.pct_winter,0)+COALESCE(NEW.pct_spring,0)+COALESCE(NEW.pct_summer,0)+COALESCE(NEW.pct_fall,0);
      IF total < 99 OR total > 101 THEN
        RAISE EXCEPTION 'Seasonal throughput percents must sum to 100%% ±1 (got %)', total;
      END IF;

      -- operating schedule
      IF NEW.avg_hours_per_day IS NOT NULL AND (NEW.avg_hours_per_day < 1 OR NEW.avg_hours_per_day > 24) THEN
        RAISE EXCEPTION 'avg_hours_per_day must be 1..24';
      END IF;
      IF NEW.avg_days_per_week IS NOT NULL AND (NEW.avg_days_per_week < 1 OR NEW.avg_days_per_week > 7) THEN
        RAISE EXCEPTION 'avg_days_per_week must be 1..7';
      END IF;
      IF NEW.total_weeks IS NOT NULL AND (NEW.total_weeks < 1 OR NEW.total_weeks > 52) THEN
        RAISE EXCEPTION 'total_weeks must be 1..52';
      END IF;

      RETURN NEW;
    END; $$ LANGUAGE plpgsql;

    DROP TRIGGER IF EXISTS process_checks ON processes;
    CREATE TRIGGER process_checks BEFORE INSERT OR UPDATE ON processes
    FOR EACH ROW EXECUTE FUNCTION trg_process_checks();
    """))

    # facilities: inventory date vs ownership dates, active status check
    cxn.execute(text("""
    CREATE OR REPLACE FUNCTION trg_facility_checks()
    RETURNS trigger AS $$
    DECLARE inv RECORD;
    DECLARE st_active boolean;
    BEGIN
      SELECT * INTO inv FROM inventories WHERE inventory_id = NEW.inventory_id;

      IF NEW.ownership_start_date IS NOT NULL AND inv.start_date IS NOT NULL AND inv.start_date < NEW.ownership_start_date THEN
        RAISE EXCEPTION 'Inventory start_date precedes facility ownership_start_date';
      END IF;
      IF NEW.ownership_end_date IS NOT NULL AND inv.end_date IS NOT NULL AND inv.end_date > NEW.ownership_end_date THEN
        RAISE EXCEPTION 'Inventory end_date exceeds facility ownership_end_date';
      END IF;

      SELECT is_active INTO st_active FROM statuses WHERE status_id = NEW.status_id;
      IF st_active IS FALSE THEN
        RAISE EXCEPTION 'Facility status code must be active';
      END IF;

      RETURN NEW;
    END; $$ LANGUAGE plpgsql;

    DROP TRIGGER IF EXISTS facility_checks ON facilities;
    CREATE TRIGGER facility_checks BEFORE INSERT OR UPDATE ON facilities
    FOR EACH ROW EXECUTE FUNCTION trg_facility_checks();
    """))

    # release point: type rules, geometry, stack diameter < height, distance <= 500 m, lat/long vs UTM consistency (if postgis)
    cxn.execute(text("""
    CREATE OR REPLACE FUNCTION trg_release_point_checks()
    RETURNS trigger AS $$
    DECLARE fac RECORD; dist_m double precision;
    DECLARE sr text;
    BEGIN
      -- type-specific requirements
      IF NEW.type IN ('STACK','VENT') THEN
        IF NEW.exit_gas_moisture_pct IS NULL THEN
          RAISE EXCEPTION 'exit_gas_moisture_pct required for STACK/VENT';
        END IF;
        IF NEW.stack_diameter_ft IS NOT NULL AND NEW.stack_height_ft IS NOT NULL AND NEW.stack_diameter_ft >= NEW.stack_height_ft THEN
          RAISE EXCEPTION 'stack_diameter_ft must be less than stack_height_ft';
        END IF;
      ELSIF NEW.type IN ('AREA','FUGITIVE') THEN
        IF NEW.area_width_ft IS NULL OR NEW.area_length_ft IS NULL THEN
          RAISE EXCEPTION 'area_width_ft and area_length_ft required for AREA/FUGITIVE';
        END IF;
      END IF;

      -- temp integer bounds
      IF NEW.exit_gas_temp_f IS NOT NULL AND (NEW.exit_gas_temp_f < -30 OR NEW.exit_gas_temp_f > 3500) THEN
        RAISE EXCEPTION 'exit_gas_temp_f must be -30..3500 (integer)';
      END IF;

      -- datum
      IF NEW.coord_datum IS NOT NULL AND NEW.coord_datum <> 'NAD83' THEN
        RAISE EXCEPTION 'Coordinate datum must be NAD83';
      END IF;

      -- distance from facility front gate
      SELECT latitude, longitude FROM facilities WHERE facility_id = NEW.facility_id INTO fac;
      IF NEW.latitude IS NOT NULL AND NEW.longitude IS NOT NULL AND fac.latitude IS NOT NULL AND fac.longitude IS NOT NULL THEN
        dist_m := public.haversine_m(NEW.latitude::double precision, NEW.longitude::double precision, fac.latitude::double precision, fac.longitude::double precision);
        IF dist_m > 500.0 THEN
          RAISE EXCEPTION 'Release point %.6f,%.6f is %.2f m from facility; must be <= 500 m', NEW.latitude, NEW.longitude, dist_m;
        END IF;
      END IF;

      -- if both Lat/Lon and UTM present, attempt cross-check with PostGIS (<= 0.01 m)
      BEGIN
        PERFORM 1 FROM pg_extension WHERE extname='postgis';
        IF FOUND AND NEW.latitude IS NOT NULL AND NEW.longitude IS NOT NULL
              AND NEW.utm_easting_m IS NOT NULL AND NEW.utm_northing_m IS NOT NULL AND NEW.utm_zone IS NOT NULL THEN
          SELECT ST_AsText(
                   ST_Transform(
                     ST_SetSRID(ST_MakePoint(NEW.longitude::double precision, NEW.latitude::double precision), 4269), -- NAD83
                     32600 + NEW.utm_zone                                    -- WGS84 / UTM zone N (approx; adjust to NAD83/UTM if desired)
                   )
                 )
          INTO sr;
          -- Compare distance between reported UTM and transformed Lat/Lon
          IF ST_Distance(
               ST_SetSRID(ST_MakePoint(NEW.utm_easting_m::double precision, NEW.utm_northing_m::double precision), 32600 + NEW.utm_zone),
               ST_Transform(ST_SetSRID(ST_MakePoint(NEW.longitude::double precision, NEW.latitude::double precision), 4269), 32600 + NEW.utm_zone)
             ) > 0.01 THEN
            RAISE EXCEPTION 'Lat/Lon and UTM differ by > 0.01 m for release point %', NEW.rp_code;
          END IF;
        END IF;
      EXCEPTION WHEN undefined_function OR invalid_schema_name THEN
        -- PostGIS not installed; skip strict check
        NULL;
      END;

      RETURN NEW;
    END; $$ LANGUAGE plpgsql;

    DROP TRIGGER IF EXISTS release_point_checks ON release_points;
    CREATE TRIGGER release_point_checks BEFORE INSERT OR UPDATE ON release_points
    FOR EACH ROW EXECUTE FUNCTION trg_release_point_checks();
    """))

    # sources & processes: active status check
    cxn.execute(text("""
    CREATE OR REPLACE FUNCTION trg_status_active_check()
    RETURNS trigger AS $$
    DECLARE st_active boolean;
    BEGIN
      SELECT is_active INTO st_active FROM statuses WHERE status_id = NEW.status_id;
      IF st_active IS FALSE THEN
        RAISE EXCEPTION 'Status code must be active';
      END IF;
      RETURN NEW;
    END; $$ LANGUAGE plpgsql;

    DROP TRIGGER IF EXISTS src_status_active ON sources;
    CREATE TRIGGER src_status_active BEFORE INSERT OR UPDATE ON sources
    FOR EACH ROW EXECUTE FUNCTION trg_status_active_check();

    DROP TRIGGER IF EXISTS proc_status_active ON processes;
    CREATE TRIGGER proc_status_active BEFORE INSERT OR UPDATE ON processes
    FOR EACH ROW EXECUTE FUNCTION trg_status_active_check();
    """))

    # control_efficiencies: PM2.5 efficiency <= PM10 and require PM10 if PM2.5 exists
    cxn.execute(text("""
    CREATE OR REPLACE FUNCTION trg_control_eff_pm_checks()
    RETURNS trigger AS $$
    DECLARE pm10 numeric; pm25 numeric;
    DECLARE pm10_id smallint; pm25_id smallint;
    BEGIN
      SELECT pollutant_id INTO pm10_id FROM pollutants WHERE code='PM10';
      SELECT pollutant_id INTO pm25_id FROM pollutants WHERE code='PM2_5';

      IF NEW.pollutant_id = pm25_id THEN
        SELECT reported_total_eff_pct INTO pm10
          FROM control_efficiencies
         WHERE control_system_id = NEW.control_system_id AND pollutant_id = pm10_id;

        pm25 := NEW.reported_total_eff_pct;

        IF pm10 IS NULL THEN
          RAISE EXCEPTION 'PM10 efficiency must be reported when PM2.5 efficiency is reported';
        END IF;
        IF pm25 IS NOT NULL AND pm10 IS NOT NULL AND pm25 > pm10 THEN
          RAISE EXCEPTION 'PM2.5 efficiency (%)%% cannot exceed PM10 efficiency (%)%%', pm25, pm10;
        END IF;
      END IF;

      RETURN NEW;
    END; $$ LANGUAGE plpgsql;

    DROP TRIGGER IF EXISTS control_eff_pm_checks ON control_efficiencies;
    CREATE TRIGGER control_eff_pm_checks BEFORE INSERT OR UPDATE ON control_efficiencies
    FOR EACH ROW EXECUTE FUNCTION trg_control_eff_pm_checks();
    """))

    # emissions: integrity, unit rules, ozone season, EF requirement, portable rules, status-based zero/nonzero, conditional process_id
    cxn.execute(text("""
    CREATE OR REPLACE FUNCTION trg_emissions_checks()
    RETURNS trigger AS $$
    DECLARE pol RECORD; inv RECORD; fac RECORD; src RECORD; pr RECORD; rp RECORD;
    DECLARE method RECORD;
    DECLARE src_status text; fac_status text; rp_status text;
    DECLARE cat_name text;
    BEGIN
      SELECT * INTO pol FROM pollutants WHERE pollutant_id = NEW.pollutant_id;
      SELECT * INTO inv FROM inventories WHERE inventory_id = NEW.inventory_id;
      SELECT * INTO fac FROM facilities WHERE facility_id = NEW.facility_id;
      SELECT s.*, sc.name AS cat_name INTO src FROM sources s JOIN source_categories sc ON sc.category_id = s.category_id WHERE s.source_id = NEW.source_id;
      SELECT * INTO rp FROM release_points WHERE release_point_id = NEW.release_point_id;

      -- conditional process_id (NULL allowed for certain categories)
      IF src.cat_name NOT IN ('Fugitive Emissions','Insignificant Activities','GCXVII Emissions') THEN
        IF NEW.process_id IS NULL THEN
          RAISE EXCEPTION 'process_id is required for this source category';
        END IF;
        SELECT * INTO pr FROM processes WHERE process_id = NEW.process_id;
        IF pr.source_id <> NEW.source_id THEN
          RAISE EXCEPTION 'Process.source_id does not match Emissions.source_id';
        END IF;
      END IF;

      -- status prohibitions
      SELECT code INTO src_status FROM statuses WHERE status_id = src.status_id;
      SELECT code INTO fac_status FROM statuses WHERE status_id = fac.status_id;
      SELECT code INTO rp_status  FROM statuses WHERE status_id = rp.status_id;

      IF src_status = 'Permanently Shutdown' THEN
        RAISE EXCEPTION 'No emissions allowed for a Source with status Permanently Shutdown';
      END IF;
      IF rp_status = 'Permanently Shutdown' THEN
        RAISE EXCEPTION 'No emissions allowed for a Release Point with status Permanently Shutdown';
      END IF;

      -- facility status vs emissions amounts
      IF fac_status IN ('Permitted not built','Permanently Shutdown') AND NEW.annual_emissions_value <> 0 THEN
        RAISE EXCEPTION 'Emissions must be zero for Facility status %', fac_status;
      END IF;
      IF fac_status = 'Active' AND NEW.annual_emissions_value = 0 THEN
        RAISE EXCEPTION 'Annual emissions cannot be zero for Active facilities';
      END IF;

      -- unit rules
      IF pol.regulatory_class IN ('CRITERIA','HRVOC') AND lower(NEW.annual_emissions_unit) <> 'tons' THEN
        RAISE EXCEPTION 'Criteria/HRVOC pollutants must be in TONS';
      ELSIF pol.regulatory_class='TOXIC' AND lower(NEW.annual_emissions_unit) <> 'lb' THEN
        RAISE EXCEPTION 'Toxic pollutants must be in LB';
      END IF;

      -- ozone season requirements
      IF inv.ozone_nonattainment THEN
        IF NEW.ozone_season_emissions_value IS NULL OR NEW.ozone_season_unit IS NULL OR NEW.ozone_season_method_id IS NULL THEN
          RAISE EXCEPTION 'Ozone season value/unit/method required';
        END IF;
        IF lower(NEW.ozone_season_unit) <> 'lb/day' THEN
          RAISE EXCEPTION 'Ozone season unit must be lb/day';
        END IF;
      END IF;

      -- portable requirement
      IF fac.is_portable AND NEW.portable_loc_id IS NULL THEN
        RAISE EXCEPTION 'Portable facility requires portable_loc_id on emissions';
      END IF;

      -- EF requirement when method is emission_factor
      SELECT * INTO method FROM estimation_methods WHERE method_id = NEW.annual_estimation_method_id;
      IF method.is_active IS NOT TRUE THEN
        RAISE EXCEPTION 'Estimation method must be active';
      END IF;
      IF lower(method.code) = 'emission_factor' THEN
        PERFORM 1 FROM emission_factors WHERE process_id = NEW.process_id AND pollutant_id = NEW.pollutant_id;
        IF NOT FOUND THEN
          RAISE EXCEPTION 'When method = Emission Factor, a matching emission_factors row is required';
        END IF;
      END IF;

      -- control efficiencies required if control_system_id present
      IF NEW.control_system_id IS NOT NULL THEN
        PERFORM 1 FROM control_efficiencies
         WHERE control_system_id = NEW.control_system_id AND pollutant_id = NEW.pollutant_id;
        IF NOT FOUND THEN
          RAISE EXCEPTION 'Control efficiency record required for the selected control system & pollutant';
        END IF;
      END IF;

      -- stack/vent numeric > 0 when emissions reported
      IF rp.type IN ('STACK','VENT') THEN
        IF rp.stack_diameter_ft IS NULL OR rp.stack_diameter_ft <= 0
           OR rp.exit_gas_velocity_fps IS NULL OR rp.exit_gas_velocity_fps <= 0
           OR rp.exit_gas_flow_rate IS NULL OR rp.exit_gas_flow_rate <= 0 THEN
          RAISE EXCEPTION 'STACK/VENT emissions require diameter, velocity, and flow rate > 0';
        END IF;
      END IF;

      RETURN NEW;
    END; $$ LANGUAGE plpgsql;

    DROP TRIGGER IF EXISTS emissions_checks ON emissions;
    CREATE TRIGGER emissions_checks BEFORE INSERT OR UPDATE ON emissions
    FOR EACH ROW EXECUTE FUNCTION trg_emissions_checks();
    """))

    # ================
    # QA / ERROR VIEWS
    # ================

    # PM2.5 path requires PM10 path
    cxn.execute(text("""
    CREATE OR REPLACE VIEW v_error_pm25_requires_pm10 AS
    SELECT e.inventory_id, e.facility_id, e.source_id, e.process_id, e.release_point_id
    FROM emissions e
    JOIN pollutants p25 ON p25.pollutant_id = e.pollutant_id AND p25.code = 'PM2_5'
    LEFT JOIN emissions e10 ON e10.inventory_id=e.inventory_id AND e10.facility_id=e.facility_id
         AND e10.source_id=e.source_id AND COALESCE(e10.process_id,0)=COALESCE(e.process_id,0)
         AND e10.release_point_id=e.release_point_id
         AND e10.pollutant_id = (SELECT pollutant_id FROM pollutants WHERE code='PM10')
    WHERE e10.emission_id IS NULL;
    """))

    # TAPVOC <= VOC within 25 lb (both per-path and per-inventory rollups)
    cxn.execute(text("""
    CREATE OR REPLACE VIEW v_error_tapvoc_vs_voc AS
    WITH sums AS (
      SELECT inventory_id, facility_id, source_id, COALESCE(process_id,0) AS process_id, release_point_id,
             SUM(CASE WHEN p.is_voc     THEN CASE WHEN lower(e.annual_emissions_unit)='lb' THEN e.annual_emissions_value
                                                  WHEN lower(e.annual_emissions_unit)='tons' THEN e.annual_emissions_value*2000 END ELSE 0 END) AS voc_lb,
             SUM(CASE WHEN p.is_voc_tap THEN CASE WHEN lower(e.annual_emissions_unit)='lb' THEN e.annual_emissions_value
                                                  WHEN lower(e.annual_emissions_unit)='tons' THEN e.annual_emissions_value*2000 END ELSE 0 END) AS tapvoc_lb
      FROM emissions e JOIN pollutants p USING (pollutant_id)
      GROUP BY 1,2,3,4,5
    )
    SELECT * FROM sums WHERE tapvoc_lb > voc_lb + 25;
    """))

    # release point farther than 500 m from front gate
    cxn.execute(text("""
    CREATE OR REPLACE VIEW v_error_releasepoint_distance AS
    SELECT rp.release_point_id, rp.facility_id,
           public.haversine_m(rp.latitude::double precision, rp.longitude::double precision,
                              f.latitude::double precision,  f.longitude::double precision) AS distance_m
    FROM release_points rp JOIN facilities f USING (facility_id)
    WHERE rp.latitude IS NOT NULL AND rp.longitude IS NOT NULL
      AND f.latitude IS NOT NULL AND f.longitude IS NOT NULL
      AND public.haversine_m(rp.latitude::double precision, rp.longitude::double precision,
                             f.latitude::double precision,  f.longitude::double precision) > 500.0;
    """))

    # Verify final search_path configuration
    result = cxn.execute(text("SHOW search_path"))
    current_search_path = result.scalar()
    print(f"✓ Current session search_path: {current_search_path}")

print("\n" + "="*60)
print("✅ LDEQ ERIC schema v3 installed successfully!")
print("="*60)
print("\n📝 Summary:")
print("  • Database default search_path: ldeq, public")
print("  • Duplicate public schema tables cleaned up")
print("  • All tables created/verified in ldeq schema")
print("  • Functions, triggers, and views installed")
print("\n💡 Next steps:")
print("  • Reconnect to database for search_path to take effect")
print("  • Run: SHOW search_path; to verify configuration")
print("  • Script is idempotent - safe to rerun anytime")
print("="*60)
