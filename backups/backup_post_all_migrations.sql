--
-- PostgreSQL database dump
--

\restrict TneIhpbLAqKTOS5bQtwF0GuXKREjPKtUn7JNwj2RzPGwDc69IgnKMCbxKemsTgc

-- Dumped from database version 16.11 (Debian 16.11-1.pgdg12+1)
-- Dumped by pg_dump version 16.11 (Debian 16.11-1.pgdg12+1)

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: pg_stat_statements; Type: EXTENSION; Schema: -; Owner: -
--

CREATE EXTENSION IF NOT EXISTS pg_stat_statements WITH SCHEMA public;


--
-- Name: EXTENSION pg_stat_statements; Type: COMMENT; Schema: -; Owner: 
--

COMMENT ON EXTENSION pg_stat_statements IS 'track planning and execution statistics of all SQL statements executed';


--
-- Name: pg_trgm; Type: EXTENSION; Schema: -; Owner: -
--

CREATE EXTENSION IF NOT EXISTS pg_trgm WITH SCHEMA public;


--
-- Name: EXTENSION pg_trgm; Type: COMMENT; Schema: -; Owner: 
--

COMMENT ON EXTENSION pg_trgm IS 'text similarity measurement and index searching based on trigrams';


--
-- Name: vector; Type: EXTENSION; Schema: -; Owner: -
--

CREATE EXTENSION IF NOT EXISTS vector WITH SCHEMA public;


--
-- Name: EXTENSION vector; Type: COMMENT; Schema: -; Owner: 
--

COMMENT ON EXTENSION vector IS 'vector data type and ivfflat and hnsw access methods';


--
-- Name: addressstatus; Type: TYPE; Schema: public; Owner: lsc
--

CREATE TYPE public.addressstatus AS ENUM (
    'VALID',
    'UNVERIFIED',
    'RETURNED_MAIL',
    'INVALID'
);


ALTER TYPE public.addressstatus OWNER TO lsc;

--
-- Name: catalogingstatus; Type: TYPE; Schema: public; Owner: lsc
--

CREATE TYPE public.catalogingstatus AS ENUM (
    'UNCATALOGED',
    'IN_PROGRESS',
    'CATALOGED'
);


ALTER TYPE public.catalogingstatus OWNER TO lsc;

--
-- Name: checkoutstatus; Type: TYPE; Schema: public; Owner: lsc
--

CREATE TYPE public.checkoutstatus AS ENUM (
    'active',
    'returned',
    'overdue',
    'lost',
    'lost_by_patron',
    'lost_in_transit',
    'claims_returned',
    'damaged',
    'returned_damaged'
);


ALTER TYPE public.checkoutstatus OWNER TO lsc;

--
-- Name: contentrating; Type: TYPE; Schema: public; Owner: lsc
--

CREATE TYPE public.contentrating AS ENUM (
    'g',
    'pg',
    'pg13',
    'r',
    'nc17',
    'e',
    'e10',
    't',
    'm',
    'ao',
    'explicit',
    'clean',
    'unrated',
    'not_rated'
);


ALTER TYPE public.contentrating OWNER TO lsc;

--
-- Name: ebooksubmissionstatus; Type: TYPE; Schema: public; Owner: lsc
--

CREATE TYPE public.ebooksubmissionstatus AS ENUM (
    'pending',
    'approved',
    'rejected',
    'withdrawn'
);


ALTER TYPE public.ebooksubmissionstatus OWNER TO lsc;

--
-- Name: failedjobstatus; Type: TYPE; Schema: public; Owner: lsc
--

CREATE TYPE public.failedjobstatus AS ENUM (
    'PENDING',
    'RETRYING',
    'RESOLVED',
    'ABANDONED'
);


ALTER TYPE public.failedjobstatus OWNER TO lsc;

--
-- Name: finepolicytype; Type: TYPE; Schema: public; Owner: lsc
--

CREATE TYPE public.finepolicytype AS ENUM (
    'daily_rate',
    'progressive',
    'tiered',
    'maximum_cap'
);


ALTER TYPE public.finepolicytype OWNER TO lsc;

--
-- Name: finestatus; Type: TYPE; Schema: public; Owner: lsc
--

CREATE TYPE public.finestatus AS ENUM (
    'unpaid',
    'paid',
    'waived',
    'partial'
);


ALTER TYPE public.finestatus OWNER TO lsc;

--
-- Name: finetype; Type: TYPE; Schema: public; Owner: lsc
--

CREATE TYPE public.finetype AS ENUM (
    'overdue',
    'lost_item',
    'damaged_item',
    'other'
);


ALTER TYPE public.finetype OWNER TO lsc;

--
-- Name: holdstatus; Type: TYPE; Schema: public; Owner: lsc
--

CREATE TYPE public.holdstatus AS ENUM (
    'pending',
    'ready',
    'fulfilled',
    'cancelled',
    'expired'
);


ALTER TYPE public.holdstatus OWNER TO lsc;

--
-- Name: itemstatus; Type: TYPE; Schema: public; Owner: lsc
--

CREATE TYPE public.itemstatus AS ENUM (
    'available',
    'checked_out',
    'on_hold',
    'in_transit',
    'on_order',
    'in_processing',
    'missing',
    'lost',
    'damaged',
    'withdrawn',
    'reference',
    'restricted',
    'lost_by_patron',
    'lost_in_transit',
    'claims_returned',
    'damaged_repairable',
    'damaged_withdrawn',
    'in_mending'
);


ALTER TYPE public.itemstatus OWNER TO lsc;

--
-- Name: itemtype; Type: TYPE; Schema: public; Owner: lsc
--

CREATE TYPE public.itemtype AS ENUM (
    'book',
    'audiobook',
    'ebook',
    'dvd',
    'bluray',
    'cd',
    'vinyl',
    'magazine',
    'game',
    'equipment',
    'kit',
    'other'
);


ALTER TYPE public.itemtype OWNER TO lsc;

--
-- Name: jobseverity; Type: TYPE; Schema: public; Owner: lsc
--

CREATE TYPE public.jobseverity AS ENUM (
    'LOW',
    'MEDIUM',
    'HIGH',
    'CRITICAL'
);


ALTER TYPE public.jobseverity OWNER TO lsc;

--
-- Name: mediaformat; Type: TYPE; Schema: public; Owner: lsc
--

CREATE TYPE public.mediaformat AS ENUM (
    'dvd',
    'bluray',
    'cd',
    'vinyl_lp',
    'vinyl_45',
    'cassette',
    'vhs',
    'laserdisc',
    'other'
);


ALTER TYPE public.mediaformat OWNER TO lsc;

--
-- Name: noticepreference; Type: TYPE; Schema: public; Owner: lsc
--

CREATE TYPE public.noticepreference AS ENUM (
    'EMAIL',
    'SMS',
    'PRINT',
    'NONE'
);


ALTER TYPE public.noticepreference OWNER TO lsc;

--
-- Name: partnershipstatus; Type: TYPE; Schema: public; Owner: lsc
--

CREATE TYPE public.partnershipstatus AS ENUM (
    'active',
    'inactive',
    'pending',
    'ended'
);


ALTER TYPE public.partnershipstatus OWNER TO lsc;

--
-- Name: partnertype; Type: TYPE; Schema: public; Owner: lsc
--

CREATE TYPE public.partnertype AS ENUM (
    'school',
    'daycare',
    'community_center',
    'senior_center',
    'nonprofit',
    'business',
    'other'
);


ALTER TYPE public.partnertype OWNER TO lsc;

--
-- Name: patronstatus; Type: TYPE; Schema: public; Owner: lsc
--

CREATE TYPE public.patronstatus AS ENUM (
    'ACTIVE',
    'SUSPENDED',
    'BLOCKED',
    'DECEASED'
);


ALTER TYPE public.patronstatus OWNER TO lsc;

--
-- Name: paymentmethod; Type: TYPE; Schema: public; Owner: lsc
--

CREATE TYPE public.paymentmethod AS ENUM (
    'cash',
    'card',
    'check',
    'online',
    'other'
);


ALTER TYPE public.paymentmethod OWNER TO lsc;

--
-- Name: paymentplanfrequency; Type: TYPE; Schema: public; Owner: lsc
--

CREATE TYPE public.paymentplanfrequency AS ENUM (
    'weekly',
    'biweekly',
    'monthly'
);


ALTER TYPE public.paymentplanfrequency OWNER TO lsc;

--
-- Name: paymentplanstatus; Type: TYPE; Schema: public; Owner: lsc
--

CREATE TYPE public.paymentplanstatus AS ENUM (
    'active',
    'completed',
    'cancelled',
    'defaulted'
);


ALTER TYPE public.paymentplanstatus OWNER TO lsc;

--
-- Name: program_audience_enum; Type: TYPE; Schema: public; Owner: lsc
--

CREATE TYPE public.program_audience_enum AS ENUM (
    'children',
    'teen',
    'adult',
    'senior',
    'family',
    'all_ages'
);


ALTER TYPE public.program_audience_enum OWNER TO lsc;

--
-- Name: program_status_enum; Type: TYPE; Schema: public; Owner: lsc
--

CREATE TYPE public.program_status_enum AS ENUM (
    'planned',
    'scheduled',
    'in_progress',
    'completed',
    'cancelled',
    'postponed'
);


ALTER TYPE public.program_status_enum OWNER TO lsc;

--
-- Name: program_type_enum; Type: TYPE; Schema: public; Owner: lsc
--

CREATE TYPE public.program_type_enum AS ENUM (
    'storytime',
    'workshop',
    'book_club',
    'lecture',
    'performance',
    'educational',
    'recreational',
    'outreach',
    'reading_program',
    'technology',
    'arts_crafts',
    'stem',
    'music',
    'other'
);


ALTER TYPE public.program_type_enum OWNER TO lsc;

--
-- Name: readingprogramtype; Type: TYPE; Schema: public; Owner: lsc
--

CREATE TYPE public.readingprogramtype AS ENUM (
    'summer',
    'winter',
    'year_round',
    'special'
);


ALTER TYPE public.readingprogramtype OWNER TO lsc;

--
-- Name: recurrencepattern; Type: TYPE; Schema: public; Owner: lsc
--

CREATE TYPE public.recurrencepattern AS ENUM (
    'daily',
    'weekly',
    'biweekly',
    'monthly'
);


ALTER TYPE public.recurrencepattern OWNER TO lsc;

--
-- Name: registration_status_enum; Type: TYPE; Schema: public; Owner: lsc
--

CREATE TYPE public.registration_status_enum AS ENUM (
    'registered',
    'waitlisted',
    'attended',
    'no_show',
    'cancelled'
);


ALTER TYPE public.registration_status_enum OWNER TO lsc;

--
-- Name: reservationstatus; Type: TYPE; Schema: public; Owner: lsc
--

CREATE TYPE public.reservationstatus AS ENUM (
    'pending',
    'confirmed',
    'checked_in',
    'completed',
    'cancelled',
    'no_show',
    'rejected'
);


ALTER TYPE public.reservationstatus OWNER TO lsc;

--
-- Name: roomtype; Type: TYPE; Schema: public; Owner: lsc
--

CREATE TYPE public.roomtype AS ENUM (
    'study_room',
    'meeting_room',
    'computer_lab',
    'event_space'
);


ALTER TYPE public.roomtype OWNER TO lsc;

--
-- Name: roomwaitliststatus; Type: TYPE; Schema: public; Owner: lsc
--

CREATE TYPE public.roomwaitliststatus AS ENUM (
    'pending',
    'notified',
    'expired'
);


ALTER TYPE public.roomwaitliststatus OWNER TO lsc;

--
-- Name: sensitivitylevel; Type: TYPE; Schema: public; Owner: lsc
--

CREATE TYPE public.sensitivitylevel AS ENUM (
    'PUBLIC',
    'SENSITIVE',
    'CONFIDENTIAL'
);


ALTER TYPE public.sensitivitylevel OWNER TO lsc;

--
-- Name: userrole; Type: TYPE; Schema: public; Owner: lsc
--

CREATE TYPE public.userrole AS ENUM (
    'SUPER_ADMIN',
    'ADMIN',
    'DIRECTOR',
    'LEGAL',
    'STAFF',
    'PATRON',
    'CHILD',
    'BOOKMOBILE',
    'HOMEBOND'
);


ALTER TYPE public.userrole OWNER TO lsc;

--
-- Name: get_table_bloat_estimate(); Type: FUNCTION; Schema: public; Owner: lsc
--

CREATE FUNCTION public.get_table_bloat_estimate() RETURNS TABLE(schemaname name, tablename name, real_size bigint, extra_size bigint, extra_pct numeric, bloat_size bigint, bloat_pct numeric, is_na boolean)
    LANGUAGE sql
    AS $$
SELECT
    schemaname,
    tblname AS tablename,
    bs*tblpages AS real_size,
    (tblpages-est_tblpages)*bs AS extra_size,
    CASE WHEN tblpages > 0 AND tblpages - est_tblpages > 0
        THEN 100 * (tblpages - est_tblpages)/tblpages::numeric
        ELSE 0
    END AS extra_pct,
    CASE WHEN (tblpages-est_tblpages)*bs > 0
        THEN (tblpages-est_tblpages)*bs
        ELSE 0
    END AS bloat_size,
    CASE WHEN tblpages > 0 AND tblpages - est_tblpages > 0
        THEN 100 * (tblpages - est_tblpages)/tblpages::numeric
        ELSE 0
    END AS bloat_pct,
    is_na
FROM (
    SELECT
        ceil(reltuples/((bs-page_hdr)/tpl_size)) + ceil(toasttuples/4) AS est_tblpages,
        tblpages,
        bs,
        tblname,
        schemaname,
        is_na
    FROM (
        SELECT
            (4 + tpl_hdr_size + tpl_data_size + (2*ma)
                - CASE WHEN tpl_hdr_size%ma = 0 THEN ma ELSE tpl_hdr_size%ma END
                - CASE WHEN ceil(tpl_data_size)::int%ma = 0 THEN ma ELSE ceil(tpl_data_size)::int%ma END
            ) AS tpl_size,
            bs - page_hdr AS size_per_block,
            (heappages + toastpages) AS tblpages,
            heappages,
            toastpages,
            reltuples,
            toasttuples,
            bs,
            page_hdr,
            schemaname,
            tblname,
            is_na
        FROM (
            SELECT
                n.nspname AS schemaname,
                c.relname AS tblname,
                c.reltuples AS reltuples,
                c.relpages AS heappages,
                COALESCE(toast.relpages, 0) AS toastpages,
                COALESCE(toast.reltuples, 0) AS toasttuples,
                current_setting('block_size')::numeric AS bs,
                CASE WHEN version()~'mingw32' OR version()~'64-bit|x86_64|ppc64|ia64|amd64' THEN 8 ELSE 4 END AS ma,
                24 AS page_hdr,
                23 + CASE WHEN MAX(COALESCE(s.null_frac,0)) > 0 THEN (7 + COUNT(s.attname)) / 8 ELSE 0::int END
                    + CASE WHEN bool_or(att.attname = 'oid' AND att.attnum < 0) THEN 4 ELSE 0 END AS tpl_hdr_size,
                SUM((1-COALESCE(s.null_frac, 0)) * COALESCE(s.avg_width, 0)) AS tpl_data_size,
                bool_or(att.atttypid = 'pg_catalog.name'::regtype)
                    OR SUM(CASE WHEN att.attnum > 0 THEN 1 ELSE 0 END) <> COUNT(s.attname) AS is_na
            FROM pg_attribute AS att
                JOIN pg_class AS c ON att.attrelid = c.oid
                JOIN pg_namespace AS n ON n.oid = c.relnamespace
                LEFT JOIN pg_stats AS s ON s.schemaname=n.nspname
                    AND s.tablename = c.relname AND s.inherited=false AND s.attname=att.attname
                LEFT JOIN pg_class AS toast ON c.reltoastrelid = toast.oid
            WHERE NOT att.attisdropped
                AND c.relkind in ('r', 'm')
                AND n.nspname NOT IN ('pg_catalog', 'information_schema')
            GROUP BY 1,2,3,4,5,6,7,8,9
        ) AS s
    ) AS s2
) AS s3
WHERE schemaname NOT IN ('pg_catalog', 'information_schema');
$$;


ALTER FUNCTION public.get_table_bloat_estimate() OWNER TO lsc;

--
-- Name: FUNCTION get_table_bloat_estimate(); Type: COMMENT; Schema: public; Owner: lsc
--

COMMENT ON FUNCTION public.get_table_bloat_estimate() IS 'Estimates table bloat based on tuple statistics';


SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: alembic_version; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.alembic_version (
    version_num character varying(32) NOT NULL
);


ALTER TABLE public.alembic_version OWNER TO lsc;

--
-- Name: apscheduler_jobs; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.apscheduler_jobs (
    id character varying(191) NOT NULL,
    next_run_time double precision,
    job_state bytea NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.apscheduler_jobs OWNER TO lsc;

--
-- Name: audit_scans; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.audit_scans (
    id integer NOT NULL,
    audit_id integer NOT NULL,
    item_copy_id integer NOT NULL,
    found_at_location character varying(100),
    is_misplaced boolean,
    scanned_at timestamp with time zone DEFAULT now() NOT NULL,
    scanned_by_id integer NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.audit_scans OWNER TO lsc;

--
-- Name: audit_scans_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.audit_scans_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.audit_scans_id_seq OWNER TO lsc;

--
-- Name: audit_scans_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.audit_scans_id_seq OWNED BY public.audit_scans.id;


--
-- Name: building_closures; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.building_closures (
    id integer NOT NULL,
    closure_reason character varying(21) NOT NULL,
    reason_details text NOT NULL,
    severity_level character varying(20),
    closure_start timestamp with time zone NOT NULL,
    estimated_reopening timestamp with time zone,
    actual_reopening timestamp with time zone,
    is_active boolean,
    branches_affected json,
    areas_affected json,
    patrons_notified boolean,
    staff_notified boolean,
    volunteers_notified boolean,
    board_notified boolean,
    patron_message text,
    staff_message text,
    public_message text,
    website_update text,
    email_sent boolean,
    sms_sent boolean,
    social_media_posted boolean,
    emergency_alert_issued boolean,
    services_affected json,
    services_unavailable json,
    interim_services text,
    created_by_id integer,
    updated_by_id integer,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.building_closures OWNER TO lsc;

--
-- Name: building_closures_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.building_closures_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.building_closures_id_seq OWNER TO lsc;

--
-- Name: building_closures_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.building_closures_id_seq OWNED BY public.building_closures.id;


--
-- Name: bundle_distributions; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.bundle_distributions (
    id integer NOT NULL,
    bundle_id integer NOT NULL,
    user_id integer NOT NULL,
    distributed_at timestamp with time zone DEFAULT now() NOT NULL,
    returned_at timestamp with time zone,
    status character varying(50) DEFAULT 'distributed'::character varying,
    family_feedback text,
    reading_minutes_logged integer DEFAULT 0 NOT NULL
);


ALTER TABLE public.bundle_distributions OWNER TO lsc;

--
-- Name: bundle_distributions_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.bundle_distributions_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.bundle_distributions_id_seq OWNER TO lsc;

--
-- Name: bundle_distributions_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.bundle_distributions_id_seq OWNED BY public.bundle_distributions.id;


--
-- Name: cascade_contact_notifications; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.cascade_contact_notifications (
    id integer NOT NULL,
    execution_log_id integer NOT NULL,
    contact_id integer NOT NULL,
    attempt_number integer,
    contacted_at timestamp with time zone,
    method_used character varying(50),
    response_status character varying(50),
    contact_response text,
    response_received_at timestamp with time zone,
    next_escalation_time timestamp with time zone,
    escalate_to_next_contact boolean,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.cascade_contact_notifications OWNER TO lsc;

--
-- Name: cascade_contact_notifications_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.cascade_contact_notifications_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.cascade_contact_notifications_id_seq OWNER TO lsc;

--
-- Name: cascade_contact_notifications_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.cascade_contact_notifications_id_seq OWNED BY public.cascade_contact_notifications.id;


--
-- Name: cascade_execution_logs; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.cascade_execution_logs (
    id integer NOT NULL,
    cascade_id integer NOT NULL,
    trigger_reason character varying(100) NOT NULL,
    initiated_by_id integer,
    initiated_at timestamp with time zone NOT NULL,
    completed_at timestamp with time zone,
    total_contacts_to_reach integer,
    total_contacts_reached integer,
    contacts_not_reached integer,
    execution_summary json,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.cascade_execution_logs OWNER TO lsc;

--
-- Name: cascade_execution_logs_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.cascade_execution_logs_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.cascade_execution_logs_id_seq OWNER TO lsc;

--
-- Name: cascade_execution_logs_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.cascade_execution_logs_id_seq OWNED BY public.cascade_execution_logs.id;


--
-- Name: catalog_items; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.catalog_items (
    id integer NOT NULL,
    title character varying(500) NOT NULL,
    author character varying(255),
    item_type public.itemtype NOT NULL,
    status public.itemstatus NOT NULL,
    isbn character varying(20),
    publisher character varying(255),
    publication_year integer,
    edition character varying(255),
    description text,
    subjects character varying(500),
    series_name character varying(255),
    series_number character varying(50),
    cover_url character varying(500),
    page_count integer,
    director character varying(255),
    actors character varying(1000),
    runtime_minutes integer,
    media_format public.mediaformat,
    content_rating public.contentrating,
    disc_count integer,
    studio character varying(255),
    artist character varying(255),
    track_count integer,
    music_genre character varying(100),
    platform character varying(100),
    player_count character varying(50),
    game_genre character varying(100),
    brand character varying(100),
    model_number character varying(100),
    dimensions character varying(100),
    material character varying(100),
    kit_contents text,
    location character varying(100),
    barcode character varying(50),
    call_number character varying(100),
    dewey_decimal character varying(50),
    lc_classification character varying(50),
    cataloging_status public.catalogingstatus NOT NULL,
    cataloged_at timestamp with time zone,
    cataloged_by_id integer,
    share_count integer NOT NULL,
    sensitivity_level public.sensitivitylevel NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    total_checkouts integer DEFAULT 0 NOT NULL,
    is_large_print boolean DEFAULT false
);


ALTER TABLE public.catalog_items OWNER TO lsc;

--
-- Name: catalog_items_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.catalog_items_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.catalog_items_id_seq OWNER TO lsc;

--
-- Name: catalog_items_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.catalog_items_id_seq OWNED BY public.catalog_items.id;


--
-- Name: checkouts; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.checkouts (
    id integer NOT NULL,
    user_id integer,
    item_id integer,
    item_copy_id integer,
    status public.checkoutstatus NOT NULL,
    checked_out_at timestamp with time zone DEFAULT now() NOT NULL,
    due_date timestamp with time zone NOT NULL,
    returned_at timestamp with time zone,
    renewal_count integer NOT NULL,
    last_overdue_days_processed integer NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.checkouts OWNER TO lsc;

--
-- Name: checkouts_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.checkouts_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.checkouts_id_seq OWNER TO lsc;

--
-- Name: checkouts_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.checkouts_id_seq OWNED BY public.checkouts.id;


--
-- Name: collection_recovery_projects; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.collection_recovery_projects (
    id integer NOT NULL,
    project_name character varying(100) NOT NULL,
    project_description text,
    disaster_type character varying(100) NOT NULL,
    disaster_date timestamp with time zone NOT NULL,
    affected_areas json NOT NULL,
    estimated_items_affected integer,
    total_items_assessed integer,
    items_salvaged integer,
    items_lost integer,
    project_start timestamp with time zone,
    estimated_completion timestamp with time zone,
    actual_completion timestamp with time zone,
    is_active boolean,
    lead_staff_id integer,
    estimated_cost double precision,
    actual_cost double precision,
    vendor_id integer,
    assessment_procedure text,
    treatment_procedures text,
    reintegration_plan text,
    has_photos boolean,
    has_video boolean,
    documentation_location character varying(255),
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.collection_recovery_projects OWNER TO lsc;

--
-- Name: collection_recovery_projects_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.collection_recovery_projects_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.collection_recovery_projects_id_seq OWNER TO lsc;

--
-- Name: collection_recovery_projects_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.collection_recovery_projects_id_seq OWNED BY public.collection_recovery_projects.id;


--
-- Name: community_resource_hubs; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.community_resource_hubs (
    id integer NOT NULL,
    hub_name character varying(100) NOT NULL,
    branch_id integer NOT NULL,
    location_description character varying(255) NOT NULL,
    hub_purposes json NOT NULL,
    emergency_types json NOT NULL,
    max_capacity integer NOT NULL,
    has_generator_backup boolean,
    has_internet_connectivity boolean,
    has_water_supply boolean,
    has_food_storage boolean,
    has_medical_supplies boolean,
    has_charging_stations boolean,
    has_meeting_spaces boolean,
    required_staff_count integer,
    required_staff_roles json,
    volunteer_coordinator_id integer,
    is_active boolean,
    activated_at timestamp with time zone,
    deactivated_at timestamp with time zone,
    activation_reason character varying(100),
    supplies_stocked boolean,
    equipment_tested boolean,
    staff_trained boolean,
    emergency_procedures_reviewed boolean,
    activation_message text,
    operating_hours character varying(100),
    contact_phone character varying(20),
    contact_email character varying(100),
    resources_available json,
    services_offered json,
    activation_procedures text,
    resource_inventory text,
    staff_assignments json,
    current_capacity_used integer,
    visitors_served_count integer,
    supplies_consumption_rate character varying(50),
    activated_by_id integer,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.community_resource_hubs OWNER TO lsc;

--
-- Name: community_resource_hubs_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.community_resource_hubs_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.community_resource_hubs_id_seq OWNER TO lsc;

--
-- Name: community_resource_hubs_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.community_resource_hubs_id_seq OWNED BY public.community_resource_hubs.id;


--
-- Name: condition_changes; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.condition_changes (
    id integer NOT NULL,
    item_copy_id integer NOT NULL,
    previous_condition character varying(9) NOT NULL,
    new_condition character varying(9) NOT NULL,
    damage_type character varying(13),
    damage_description text,
    photo_url text,
    repair_cost numeric(10,2),
    repair_notes text,
    repaired_at timestamp with time zone,
    reported_by_id integer NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.condition_changes OWNER TO lsc;

--
-- Name: condition_changes_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.condition_changes_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.condition_changes_id_seq OWNER TO lsc;

--
-- Name: condition_changes_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.condition_changes_id_seq OWNED BY public.condition_changes.id;


--
-- Name: consultation_attendees; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.consultation_attendees (
    id integer NOT NULL,
    slot_id integer NOT NULL,
    user_id integer NOT NULL,
    registered_at timestamp with time zone DEFAULT now() NOT NULL,
    attended boolean DEFAULT false NOT NULL,
    feedback text,
    rating integer
);


ALTER TABLE public.consultation_attendees OWNER TO lsc;

--
-- Name: consultation_attendees_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.consultation_attendees_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.consultation_attendees_id_seq OWNER TO lsc;

--
-- Name: consultation_attendees_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.consultation_attendees_id_seq OWNED BY public.consultation_attendees.id;


--
-- Name: damaged_items; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.damaged_items (
    id integer NOT NULL,
    project_id integer NOT NULL,
    item_id integer,
    item_barcode character varying(100) NOT NULL,
    title character varying(255),
    author character varying(100),
    damage_type character varying(100) NOT NULL,
    damage_severity character varying(20) NOT NULL,
    damage_description text NOT NULL,
    damage_photo_url character varying(255),
    assessment_status character varying(15) NOT NULL,
    is_salvageable boolean,
    salvage_method character varying(100),
    estimated_repair_cost double precision,
    replacement_cost double precision,
    recovery_status character varying(50),
    date_assessed timestamp with time zone,
    date_recovered timestamp with time zone,
    assessed_by_id integer,
    included_in_claim boolean,
    claim_amount double precision,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.damaged_items OWNER TO lsc;

--
-- Name: damaged_items_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.damaged_items_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.damaged_items_id_seq OWNER TO lsc;

--
-- Name: damaged_items_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.damaged_items_id_seq OWNED BY public.damaged_items.id;


--
-- Name: data_sync_queue; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.data_sync_queue (
    id integer NOT NULL,
    sync_source character varying(50) NOT NULL,
    entity_type character varying(50) NOT NULL,
    entity_id character varying(100),
    entity_data json NOT NULL,
    priority integer,
    status character varying(50),
    retry_count integer,
    max_retries integer,
    last_error text,
    last_error_at timestamp with time zone,
    processed_at timestamp with time zone,
    created_by_id integer,
    processed_by_id integer,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.data_sync_queue OWNER TO lsc;

--
-- Name: data_sync_queue_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.data_sync_queue_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.data_sync_queue_id_seq OWNER TO lsc;

--
-- Name: data_sync_queue_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.data_sync_queue_id_seq OWNED BY public.data_sync_queue.id;


--
-- Name: deleted_emails; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.deleted_emails (
    id integer NOT NULL,
    email_hash character varying(255) NOT NULL,
    deleted_at timestamp with time zone DEFAULT now() NOT NULL,
    block_expires_at timestamp with time zone NOT NULL,
    deletion_type character varying(50) NOT NULL,
    processed_by_staff_id integer,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.deleted_emails OWNER TO lsc;

--
-- Name: deleted_emails_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.deleted_emails_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.deleted_emails_id_seq OWNER TO lsc;

--
-- Name: deleted_emails_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.deleted_emails_id_seq OWNED BY public.deleted_emails.id;


--
-- Name: ebook_submission_reviews; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.ebook_submission_reviews (
    id integer NOT NULL,
    ebook_id integer NOT NULL,
    review_type character varying(50) NOT NULL,
    reviewer_id integer,
    decision character varying(50),
    comments text,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.ebook_submission_reviews OWNER TO lsc;

--
-- Name: ebook_submission_reviews_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

ALTER TABLE public.ebook_submission_reviews ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.ebook_submission_reviews_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: edi_invoices; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.edi_invoices (
    id integer NOT NULL,
    edi_transaction_id integer,
    purchase_order_id integer,
    vendor_id integer,
    invoice_number character varying(50),
    invoice_date timestamp with time zone,
    due_date timestamp with time zone,
    subtotal numeric(12,2),
    tax_amount numeric(12,2),
    shipping_amount numeric(12,2),
    discount_amount numeric(12,2),
    total_amount numeric(12,2),
    currency_code character varying(3),
    status character varying(13) NOT NULL,
    po_total numeric(12,2),
    variance_amount numeric(12,2),
    variance_reason text,
    matched_line_items integer,
    total_line_items integer,
    approved_by_id integer,
    approved_at timestamp with time zone,
    rejection_reason text,
    notes text,
    line_items text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.edi_invoices OWNER TO lsc;

--
-- Name: edi_invoices_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.edi_invoices_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.edi_invoices_id_seq OWNER TO lsc;

--
-- Name: edi_invoices_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.edi_invoices_id_seq OWNED BY public.edi_invoices.id;


--
-- Name: edi_order_responses; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.edi_order_responses (
    id integer NOT NULL,
    edi_transaction_id integer,
    purchase_order_id integer,
    vendor_id integer,
    vendor_order_number character varying(50),
    response_date timestamp with time zone,
    response_code character varying(3),
    response_description text,
    items_accepted integer,
    items_rejected integer,
    items_backordered integer,
    items_substituted integer,
    expected_ship_date timestamp with time zone,
    expected_delivery_date timestamp with time zone,
    line_items text,
    is_processed boolean NOT NULL,
    processed_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.edi_order_responses OWNER TO lsc;

--
-- Name: edi_order_responses_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.edi_order_responses_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.edi_order_responses_id_seq OWNER TO lsc;

--
-- Name: edi_order_responses_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.edi_order_responses_id_seq OWNED BY public.edi_order_responses.id;


--
-- Name: edi_shipment_notices; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.edi_shipment_notices (
    id integer NOT NULL,
    edi_transaction_id integer,
    purchase_order_id integer,
    vendor_id integer,
    shipment_number character varying(50),
    ship_date timestamp with time zone,
    expected_delivery_date timestamp with time zone,
    carrier_name character varying(255),
    carrier_code character varying(50),
    tracking_number character varying(100),
    package_count integer,
    total_weight numeric(10,2),
    weight_unit character varying(10),
    shipped_items text,
    total_items_shipped integer,
    is_processed boolean NOT NULL,
    processed_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.edi_shipment_notices OWNER TO lsc;

--
-- Name: edi_shipment_notices_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.edi_shipment_notices_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.edi_shipment_notices_id_seq OWNER TO lsc;

--
-- Name: edi_shipment_notices_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.edi_shipment_notices_id_seq OWNED BY public.edi_shipment_notices.id;


--
-- Name: edi_transactions; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.edi_transactions (
    id integer NOT NULL,
    vendor_edi_profile_id integer,
    purchase_order_id integer,
    message_type character varying(6),
    direction character varying(10) NOT NULL,
    interchange_control_number character varying(14),
    message_reference_number character varying(14),
    status character varying(12) NOT NULL,
    raw_message text,
    parsed_data text,
    filename character varying(255),
    file_path character varying(500),
    retry_count integer,
    next_retry_at timestamp with time zone,
    last_error text,
    sent_at timestamp with time zone,
    received_at timestamp with time zone,
    processed_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.edi_transactions OWNER TO lsc;

--
-- Name: edi_transactions_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.edi_transactions_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.edi_transactions_id_seq OWNER TO lsc;

--
-- Name: edi_transactions_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.edi_transactions_id_seq OWNED BY public.edi_transactions.id;


--
-- Name: emergency_contact_cascades; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.emergency_contact_cascades (
    id integer NOT NULL,
    cascade_name character varying(100) NOT NULL,
    cascade_description text,
    is_active boolean,
    auto_trigger_events json,
    manual_approval_required boolean,
    max_contact_levels integer,
    message_template text,
    include_affected_services boolean,
    include_estimated_restoration boolean,
    include_interim_procedures boolean,
    created_by_id integer,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.emergency_contact_cascades OWNER TO lsc;

--
-- Name: emergency_contact_cascades_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.emergency_contact_cascades_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.emergency_contact_cascades_id_seq OWNER TO lsc;

--
-- Name: emergency_contact_cascades_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.emergency_contact_cascades_id_seq OWNED BY public.emergency_contact_cascades.id;


--
-- Name: eod_security_checks; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.eod_security_checks (
    id integer NOT NULL,
    session_id integer NOT NULL,
    check_type character varying(19) NOT NULL,
    display_name character varying(100) NOT NULL,
    passed boolean NOT NULL,
    notes text,
    location character varying(100),
    checked_by_id integer NOT NULL,
    checked_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.eod_security_checks OWNER TO lsc;

--
-- Name: eod_security_checks_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.eod_security_checks_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.eod_security_checks_id_seq OWNER TO lsc;

--
-- Name: eod_security_checks_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.eod_security_checks_id_seq OWNED BY public.eod_security_checks.id;


--
-- Name: eod_sessions; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.eod_sessions (
    id integer NOT NULL,
    session_code character varying(50) NOT NULL,
    template_id integer NOT NULL,
    branch_location character varying(100) NOT NULL,
    closing_date date NOT NULL,
    staff_id integer NOT NULL,
    assisted_by_ids json DEFAULT '[]'::json NOT NULL,
    status character varying(11) DEFAULT 'started'::character varying NOT NULL,
    started_at timestamp with time zone DEFAULT now() NOT NULL,
    completed_at timestamp with time zone,
    total_duration_seconds integer DEFAULT 0 NOT NULL,
    total_tasks integer DEFAULT 0 NOT NULL,
    completed_tasks integer DEFAULT 0 NOT NULL,
    failed_tasks integer DEFAULT 0 NOT NULL,
    skipped_tasks integer DEFAULT 0 NOT NULL,
    backup_status character varying(50),
    backup_completed_at timestamp with time zone,
    backup_error_message text,
    security_checks json DEFAULT '[]'::json NOT NULL,
    statistics_summary json,
    issues json DEFAULT '[]'::json NOT NULL,
    notes text,
    auto_logout_at timestamp with time zone,
    auto_logout_performed boolean DEFAULT false NOT NULL
);


ALTER TABLE public.eod_sessions OWNER TO lsc;

--
-- Name: eod_sessions_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.eod_sessions_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.eod_sessions_id_seq OWNER TO lsc;

--
-- Name: eod_sessions_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.eod_sessions_id_seq OWNED BY public.eod_sessions.id;


--
-- Name: eod_statistics; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.eod_statistics (
    id integer NOT NULL,
    closing_date date NOT NULL,
    branch_location character varying(100) NOT NULL,
    total_checkouts integer DEFAULT 0 NOT NULL,
    total_checkins integer DEFAULT 0 NOT NULL,
    total_holds_placed integer DEFAULT 0 NOT NULL,
    total_holds_ready integer DEFAULT 0 NOT NULL,
    overdue_items_count integer DEFAULT 0 NOT NULL,
    total_fines_amount numeric(10,2) DEFAULT '0'::numeric NOT NULL,
    total_fines_paid numeric(10,2) DEFAULT '0'::numeric NOT NULL,
    total_fines_waived numeric(10,2) DEFAULT '0'::numeric NOT NULL,
    total_sessions integer DEFAULT 0 NOT NULL,
    avg_closing_time_minutes double precision DEFAULT '0'::double precision NOT NULL,
    total_staff_involved integer DEFAULT 0 NOT NULL,
    total_exceptions integer DEFAULT 0 NOT NULL,
    total_security_failures integer DEFAULT 0 NOT NULL,
    total_backup_failures integer DEFAULT 0 NOT NULL,
    tomorrow_events_count integer DEFAULT 0 NOT NULL,
    tomorrow_holds_to_process integer DEFAULT 0 NOT NULL,
    created_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.eod_statistics OWNER TO lsc;

--
-- Name: eod_statistics_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.eod_statistics_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.eod_statistics_id_seq OWNER TO lsc;

--
-- Name: eod_statistics_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.eod_statistics_id_seq OWNED BY public.eod_statistics.id;


--
-- Name: eod_tasks; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.eod_tasks (
    id integer NOT NULL,
    session_id integer NOT NULL,
    task_type character varying(20) NOT NULL,
    display_name character varying(100) NOT NULL,
    status character varying(11) DEFAULT 'pending'::character varying NOT NULL,
    task_data json DEFAULT '{}'::json NOT NULL,
    started_at timestamp with time zone DEFAULT now() NOT NULL,
    completed_at timestamp with time zone,
    duration_seconds integer DEFAULT 0 NOT NULL,
    assigned_to_id integer,
    completed_by_id integer,
    skip_reason character varying(255),
    error_message text,
    created_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.eod_tasks OWNER TO lsc;

--
-- Name: eod_tasks_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.eod_tasks_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.eod_tasks_id_seq OWNER TO lsc;

--
-- Name: eod_tasks_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.eod_tasks_id_seq OWNED BY public.eod_tasks.id;


--
-- Name: eod_templates; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.eod_templates (
    id integer NOT NULL,
    name character varying(100) NOT NULL,
    description text,
    branch_location character varying(100) NOT NULL,
    is_active boolean DEFAULT true NOT NULL,
    estimated_duration_minutes integer DEFAULT 20 NOT NULL,
    task_configs json DEFAULT '[]'::json NOT NULL,
    created_at timestamp with time zone DEFAULT now(),
    created_by_id integer
);


ALTER TABLE public.eod_templates OWNER TO lsc;

--
-- Name: eod_templates_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.eod_templates_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.eod_templates_id_seq OWNER TO lsc;

--
-- Name: eod_templates_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.eod_templates_id_seq OWNED BY public.eod_templates.id;


--
-- Name: equipment; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.equipment (
    id integer NOT NULL,
    name character varying(255) NOT NULL,
    description text,
    equipment_type character varying(14) NOT NULL,
    serial_number character varying(100),
    barcode character varying(50) NOT NULL,
    asset_tag character varying(50),
    manufacturer character varying(100),
    model character varying(100),
    model_year integer,
    status character varying(14) NOT NULL,
    condition character varying(14) NOT NULL,
    requires_agreement boolean NOT NULL,
    max_checkout_days integer NOT NULL,
    fine_per_day numeric(10,2) NOT NULL,
    max_renewals integer NOT NULL,
    deposit_required boolean NOT NULL,
    deposit_amount numeric(10,2),
    deposit_refundable boolean NOT NULL,
    return_instructions text,
    replacement_cost numeric(10,2),
    purchase_price numeric(10,2),
    purchase_date date,
    warranty_expires date,
    maintenance_schedule_days integer,
    last_maintenance_date date,
    next_maintenance_date date,
    location character varying(100),
    home_location character varying(100),
    included_accessories text,
    notes text,
    image_url character varying(500),
    total_checkouts integer NOT NULL,
    is_high_demand boolean NOT NULL,
    retired_at timestamp with time zone,
    created_by_id integer,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.equipment OWNER TO lsc;

--
-- Name: equipment_agreements; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.equipment_agreements (
    id integer NOT NULL,
    user_id integer NOT NULL,
    agreement_version character varying(20) NOT NULL,
    status character varying(7) NOT NULL,
    agreement_text text NOT NULL,
    signature character varying(255),
    signed_at timestamp with time zone,
    ip_address character varying(45),
    valid_from timestamp with time zone,
    valid_until timestamp with time zone,
    equipment_types_covered character varying(500),
    processed_by_id integer,
    revoked_at timestamp with time zone,
    revoked_by_id integer,
    revocation_reason text,
    notes text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.equipment_agreements OWNER TO lsc;

--
-- Name: equipment_agreements_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.equipment_agreements_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.equipment_agreements_id_seq OWNER TO lsc;

--
-- Name: equipment_agreements_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.equipment_agreements_id_seq OWNED BY public.equipment_agreements.id;


--
-- Name: equipment_alerts; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.equipment_alerts (
    id integer NOT NULL,
    alert_type character varying(19) NOT NULL,
    priority character varying(6) NOT NULL,
    status character varying(12) NOT NULL,
    equipment_id integer,
    checkout_id integer,
    reservation_id integer,
    user_id integer,
    title character varying(255) NOT NULL,
    message text,
    days_overdue integer,
    escalation_level integer NOT NULL,
    last_escalated_at timestamp with time zone,
    acknowledged_by_id integer,
    acknowledged_at timestamp with time zone,
    resolved_by_id integer,
    resolved_at timestamp with time zone,
    resolution_notes text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.equipment_alerts OWNER TO lsc;

--
-- Name: equipment_alerts_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.equipment_alerts_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.equipment_alerts_id_seq OWNER TO lsc;

--
-- Name: equipment_alerts_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.equipment_alerts_id_seq OWNED BY public.equipment_alerts.id;


--
-- Name: equipment_checkouts; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.equipment_checkouts (
    id integer NOT NULL,
    equipment_id integer NOT NULL,
    user_id integer,
    status character varying(8) NOT NULL,
    checked_out_at timestamp with time zone DEFAULT now() NOT NULL,
    due_date timestamp with time zone NOT NULL,
    returned_at timestamp with time zone,
    renewal_count integer NOT NULL,
    last_renewed_at timestamp with time zone,
    condition_at_checkout character varying(14),
    condition_at_return character varying(14),
    checkout_notes text,
    return_notes text,
    checked_out_by_id integer,
    returned_to_id integer,
    agreement_id integer,
    fine_amount numeric(10,2) NOT NULL,
    fine_paid boolean NOT NULL,
    deposit_amount numeric(10,2) NOT NULL,
    deposit_collected boolean NOT NULL,
    deposit_collected_at timestamp with time zone,
    deposit_refunded boolean NOT NULL,
    deposit_refunded_at timestamp with time zone,
    deposit_refund_amount numeric(10,2),
    deposit_deduction_reason text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.equipment_checkouts OWNER TO lsc;

--
-- Name: equipment_checkouts_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.equipment_checkouts_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.equipment_checkouts_id_seq OWNER TO lsc;

--
-- Name: equipment_checkouts_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.equipment_checkouts_id_seq OWNED BY public.equipment_checkouts.id;


--
-- Name: equipment_condition_logs; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.equipment_condition_logs (
    id integer NOT NULL,
    equipment_id integer NOT NULL,
    previous_condition character varying(14) NOT NULL,
    new_condition character varying(14) NOT NULL,
    change_reason character varying(100),
    notes text,
    checkout_id integer,
    maintenance_id integer,
    photo_url text,
    recorded_by_id integer,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.equipment_condition_logs OWNER TO lsc;

--
-- Name: equipment_condition_logs_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.equipment_condition_logs_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.equipment_condition_logs_id_seq OWNER TO lsc;

--
-- Name: equipment_condition_logs_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.equipment_condition_logs_id_seq OWNED BY public.equipment_condition_logs.id;


--
-- Name: equipment_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.equipment_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.equipment_id_seq OWNER TO lsc;

--
-- Name: equipment_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.equipment_id_seq OWNED BY public.equipment.id;


--
-- Name: equipment_maintenance; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.equipment_maintenance (
    id integer NOT NULL,
    equipment_id integer NOT NULL,
    maintenance_type character varying(21) NOT NULL,
    status character varying(11) NOT NULL,
    description text,
    issues_found text,
    work_performed text,
    scheduled_date date,
    started_at timestamp with time zone,
    completed_at timestamp with time zone,
    condition_before character varying(14),
    condition_after character varying(14),
    parts_cost numeric(10,2) NOT NULL,
    labor_cost numeric(10,2) NOT NULL,
    external_vendor character varying(255),
    vendor_invoice character varying(100),
    performed_by_id integer,
    requires_followup boolean NOT NULL,
    followup_notes text,
    followup_date date,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.equipment_maintenance OWNER TO lsc;

--
-- Name: equipment_maintenance_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.equipment_maintenance_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.equipment_maintenance_id_seq OWNER TO lsc;

--
-- Name: equipment_maintenance_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.equipment_maintenance_id_seq OWNED BY public.equipment_maintenance.id;


--
-- Name: equipment_reservations; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.equipment_reservations (
    id integer NOT NULL,
    equipment_id integer NOT NULL,
    user_id integer NOT NULL,
    status character varying(16) NOT NULL,
    start_date date NOT NULL,
    end_date date NOT NULL,
    "position" integer NOT NULL,
    notified_at timestamp with time zone,
    pickup_deadline timestamp with time zone,
    purpose text,
    confirmed_by_id integer,
    confirmed_at timestamp with time zone,
    cancelled_at timestamp with time zone,
    cancelled_by_id integer,
    cancellation_reason text,
    notes text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.equipment_reservations OWNER TO lsc;

--
-- Name: equipment_reservations_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.equipment_reservations_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.equipment_reservations_id_seq OWNER TO lsc;

--
-- Name: equipment_reservations_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.equipment_reservations_id_seq OWNED BY public.equipment_reservations.id;


--
-- Name: event_registrations; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.event_registrations (
    id integer NOT NULL,
    event_id integer NOT NULL,
    patron_name character varying(255) NOT NULL,
    patron_email character varying(255) NOT NULL,
    patron_phone character varying(50),
    registered_at timestamp with time zone DEFAULT now() NOT NULL,
    status character varying(20),
    reminder_requested boolean,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.event_registrations OWNER TO lsc;

--
-- Name: event_registrations_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.event_registrations_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.event_registrations_id_seq OWNER TO lsc;

--
-- Name: event_registrations_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.event_registrations_id_seq OWNED BY public.event_registrations.id;


--
-- Name: events; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.events (
    id integer NOT NULL,
    title character varying(255) NOT NULL,
    description text,
    start_time timestamp with time zone NOT NULL,
    end_time timestamp with time zone,
    location character varying(255),
    is_virtual boolean,
    virtual_link character varying(500),
    audience character varying(100),
    category character varying(100),
    tags character varying(50)[],
    max_attendees integer,
    registration_required boolean,
    image_url character varying(500),
    is_published boolean,
    is_featured boolean,
    series_id character varying(100),
    series_name character varying(255),
    share_count integer NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.events OWNER TO lsc;

--
-- Name: events_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.events_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.events_id_seq OWNER TO lsc;

--
-- Name: events_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.events_id_seq OWNED BY public.events.id;


--
-- Name: failed_job_records; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.failed_job_records (
    id integer NOT NULL,
    job_id character varying(100) NOT NULL,
    job_name character varying(255) NOT NULL,
    entity_type character varying(100),
    entity_id integer,
    error_message text NOT NULL,
    error_type character varying(255),
    stack_trace text,
    context json,
    status public.failedjobstatus NOT NULL,
    severity public.jobseverity NOT NULL,
    retry_count integer DEFAULT 0 NOT NULL,
    max_retries integer DEFAULT 3 NOT NULL,
    last_retry_at timestamp with time zone,
    next_retry_at timestamp with time zone,
    resolved_at timestamp with time zone,
    resolved_by character varying(255),
    resolution_notes text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.failed_job_records OWNER TO lsc;

--
-- Name: failed_job_records_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.failed_job_records_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.failed_job_records_id_seq OWNER TO lsc;

--
-- Name: failed_job_records_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.failed_job_records_id_seq OWNED BY public.failed_job_records.id;


--
-- Name: family_challenge_registrations; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.family_challenge_registrations (
    id integer NOT NULL,
    challenge_id integer NOT NULL,
    parent_user_id integer NOT NULL,
    child_user_id integer NOT NULL,
    parent_goal integer,
    child_goal integer,
    parent_progress integer DEFAULT 0 NOT NULL,
    child_progress integer DEFAULT 0 NOT NULL,
    combined_progress integer DEFAULT 0 NOT NULL,
    registered_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.family_challenge_registrations OWNER TO lsc;

--
-- Name: family_challenge_registrations_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.family_challenge_registrations_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.family_challenge_registrations_id_seq OWNER TO lsc;

--
-- Name: family_challenge_registrations_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.family_challenge_registrations_id_seq OWNED BY public.family_challenge_registrations.id;


--
-- Name: family_reading_challenges; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.family_reading_challenges (
    id integer NOT NULL,
    program_id integer NOT NULL,
    name character varying(200) NOT NULL,
    description text,
    challenge_type character varying(50) NOT NULL,
    goal_type character varying(20) NOT NULL,
    goal_value integer NOT NULL,
    start_date date NOT NULL,
    end_date date NOT NULL,
    parent_reward_description text,
    child_reward_description text,
    is_active boolean DEFAULT true NOT NULL
);


ALTER TABLE public.family_reading_challenges OWNER TO lsc;

--
-- Name: family_reading_challenges_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.family_reading_challenges_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.family_reading_challenges_id_seq OWNER TO lsc;

--
-- Name: family_reading_challenges_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.family_reading_challenges_id_seq OWNED BY public.family_reading_challenges.id;


--
-- Name: favorites; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.favorites (
    id integer NOT NULL,
    user_id integer NOT NULL,
    catalog_item_id integer NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.favorites OWNER TO lsc;

--
-- Name: favorites_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.favorites_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.favorites_id_seq OWNER TO lsc;

--
-- Name: favorites_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.favorites_id_seq OWNED BY public.favorites.id;


--
-- Name: fine_payment_history; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.fine_payment_history (
    id integer NOT NULL,
    fine_id integer NOT NULL,
    user_id integer,
    amount numeric(10,2) NOT NULL,
    payment_method public.paymentmethod NOT NULL,
    notes text,
    receipt_number character varying(50),
    processed_by_id integer,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.fine_payment_history OWNER TO lsc;

--
-- Name: fine_payment_history_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.fine_payment_history_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.fine_payment_history_id_seq OWNER TO lsc;

--
-- Name: fine_payment_history_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.fine_payment_history_id_seq OWNED BY public.fine_payment_history.id;


--
-- Name: fine_policies; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.fine_policies (
    id integer NOT NULL,
    name character varying(100) NOT NULL,
    description text,
    policy_type public.finepolicytype NOT NULL,
    applies_to_item_types character varying(255) NOT NULL,
    applies_to_user_roles character varying(255) NOT NULL,
    fine_per_day numeric(10,2) NOT NULL,
    progressive_increase_percent numeric(5,2) NOT NULL,
    tiered_configuration text,
    maximum_cap numeric(10,2),
    grace_period_hours integer NOT NULL,
    minimum_fine_amount numeric(10,2) NOT NULL,
    maximum_daily_fine numeric(10,2) NOT NULL,
    is_active boolean NOT NULL,
    applies_on_weekends boolean NOT NULL,
    applies_on_holidays boolean NOT NULL,
    created_by_id integer,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.fine_policies OWNER TO lsc;

--
-- Name: fine_policies_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.fine_policies_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.fine_policies_id_seq OWNER TO lsc;

--
-- Name: fine_policies_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.fine_policies_id_seq OWNED BY public.fine_policies.id;


--
-- Name: fines; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.fines (
    id integer NOT NULL,
    user_id integer,
    checkout_id integer,
    fine_type public.finetype NOT NULL,
    status public.finestatus NOT NULL,
    amount numeric(10,2) NOT NULL,
    amount_paid numeric(10,2) NOT NULL,
    description text,
    notes text,
    paid_at timestamp with time zone,
    waived_at timestamp with time zone,
    waived_by_id integer,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.fines OWNER TO lsc;

--
-- Name: fines_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.fines_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.fines_id_seq OWNER TO lsc;

--
-- Name: fines_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.fines_id_seq OWNED BY public.fines.id;


--
-- Name: funds; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.funds (
    id integer NOT NULL,
    code character varying(50) NOT NULL,
    name character varying(255) NOT NULL,
    description text,
    fiscal_year integer NOT NULL,
    allocated_amount numeric(12,2) NOT NULL,
    encumbered_amount numeric(12,2),
    spent_amount numeric(12,2),
    status character varying(8) NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT ck_fund_status_valid CHECK (((status)::text = ANY ((ARRAY['active'::character varying, 'inactive'::character varying, 'closed'::character varying])::text[])))
);


ALTER TABLE public.funds OWNER TO lsc;

--
-- Name: funds_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.funds_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.funds_id_seq OWNER TO lsc;

--
-- Name: funds_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.funds_id_seq OWNED BY public.funds.id;


--
-- Name: holds; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.holds (
    id integer NOT NULL,
    user_id integer,
    item_id integer,
    pickup_location_id integer,
    status public.holdstatus NOT NULL,
    "position" integer,
    notified_at timestamp with time zone,
    expires_at timestamp with time zone,
    reminder_sent_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.holds OWNER TO lsc;

--
-- Name: holds_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.holds_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.holds_id_seq OWNER TO lsc;

--
-- Name: holds_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.holds_id_seq OWNED BY public.holds.id;


--
-- Name: indie_authors; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.indie_authors (
    id integer NOT NULL,
    user_id integer NOT NULL,
    pen_name character varying(255) NOT NULL,
    bio text,
    profile_image_url character varying(500),
    website_url character varying(500),
    goodreads_url character varying(500),
    amazon_author_url character varying(500),
    verification_status character varying(50) DEFAULT 'pending'::character varying,
    verification_score real DEFAULT 0.0,
    verification_notes text,
    verified_at timestamp with time zone,
    verified_by_id integer,
    agreement_accepted boolean DEFAULT false,
    agreement_accepted_at timestamp with time zone,
    agreement_version character varying(20),
    total_submissions integer DEFAULT 0,
    approved_books integer DEFAULT 0,
    rejected_books integer DEFAULT 0,
    total_borrows integer DEFAULT 0,
    trust_level integer DEFAULT 0,
    stripe_account_id character varying(255),
    stripe_connected_at timestamp with time zone,
    stripe_verified boolean DEFAULT false,
    stripe_charges_enabled boolean DEFAULT false,
    stripe_oauth_state character varying(255)
);


ALTER TABLE public.indie_authors OWNER TO lsc;

--
-- Name: indie_authors_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

ALTER TABLE public.indie_authors ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.indie_authors_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: indie_ebook_borrows; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.indie_ebook_borrows (
    id integer NOT NULL,
    user_id integer NOT NULL,
    ebook_id integer NOT NULL,
    borrowed_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    due_at timestamp with time zone,
    returned_at timestamp with time zone,
    status character varying(50) DEFAULT 'active'::character varying,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.indie_ebook_borrows OWNER TO lsc;

--
-- Name: indie_ebook_borrows_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

ALTER TABLE public.indie_ebook_borrows ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.indie_ebook_borrows_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: indie_ebook_versions; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.indie_ebook_versions (
    id integer NOT NULL,
    ebook_id integer NOT NULL,
    version_number integer NOT NULL,
    file_path character varying(500),
    file_hash character varying(64),
    created_by_id integer,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.indie_ebook_versions OWNER TO lsc;

--
-- Name: indie_ebook_versions_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

ALTER TABLE public.indie_ebook_versions ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.indie_ebook_versions_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: indie_ebook_waitlist; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.indie_ebook_waitlist (
    id integer NOT NULL,
    user_id integer NOT NULL,
    ebook_id integer NOT NULL,
    "position" integer NOT NULL,
    added_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.indie_ebook_waitlist OWNER TO lsc;

--
-- Name: indie_ebook_waitlist_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

ALTER TABLE public.indie_ebook_waitlist ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.indie_ebook_waitlist_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: indie_ebooks; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.indie_ebooks (
    id integer NOT NULL,
    author_id integer NOT NULL,
    title character varying(500) NOT NULL,
    description text NOT NULL,
    cover_url character varying(500),
    file_path character varying(500),
    file_format character varying(50),
    file_size_bytes bigint,
    file_hash character varying(64),
    original_filename character varying(255),
    isbn character varying(20),
    language character varying(10) DEFAULT 'en'::character varying,
    genre character varying(100),
    subjects text DEFAULT '[]'::text,
    word_count integer,
    page_count_estimate integer,
    publication_year integer,
    content_rating character varying(50) DEFAULT 'g'::character varying,
    content_warnings text DEFAULT '[]'::text,
    submission_status character varying(50) DEFAULT 'draft'::character varying,
    submitted_at timestamp with time zone,
    ai_quality_score real,
    ai_review_notes text DEFAULT '{}'::text,
    ai_reviewed_at timestamp with time zone,
    ai_flagged_issues text DEFAULT '[]'::text,
    staff_reviewer_id integer,
    staff_review_notes text,
    staff_reviewed_at timestamp with time zone,
    approved_at timestamp with time zone,
    rejected_at timestamp with time zone,
    rejection_reason text,
    lending_enabled boolean DEFAULT true,
    total_copies integer DEFAULT 5,
    borrow_duration_days integer DEFAULT 14,
    total_borrows integer DEFAULT 0,
    current_borrows integer DEFAULT 0,
    average_rating real,
    rating_count integer DEFAULT 0,
    marc_leader character varying(24),
    marc_008 character varying(40),
    lcsh_subjects text DEFAULT '[]'::text,
    lc_call_number character varying(50),
    dewey_number character varying(20),
    marc_notes text DEFAULT '[]'::text,
    cataloged_by_id integer,
    cataloged_at timestamp with time zone,
    marc_exported boolean DEFAULT false,
    marc_exported_at timestamp with time zone,
    marc_field_metadata text DEFAULT '{}'::text,
    last_overlay_source character varying(100),
    last_overlay_at timestamp with time zone,
    overlay_history text DEFAULT '[]'::text,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    submission_status_enum public.ebooksubmissionstatus
);


ALTER TABLE public.indie_ebooks OWNER TO lsc;

--
-- Name: indie_ebooks_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

ALTER TABLE public.indie_ebooks ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.indie_ebooks_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: insurance_documentations; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.insurance_documentations (
    id integer NOT NULL,
    incident_date timestamp with time zone NOT NULL,
    incident_type character varying(100) NOT NULL,
    incident_description text NOT NULL,
    incident_location character varying(200),
    claim_number character varying(50),
    insurance_company character varying(100) NOT NULL,
    agent_name character varying(100) NOT NULL,
    agent_phone character varying(20) NOT NULL,
    agent_email character varying(100) NOT NULL,
    initial_damage_estimate double precision NOT NULL,
    final_damage_amount double precision,
    claimed_amount double precision,
    approved_amount double precision,
    reimbursed_amount double precision,
    documentation_complete boolean,
    claim_submitted boolean,
    claim_submitted_date timestamp with time zone,
    claim_approved boolean,
    claim_approved_date timestamp with time zone,
    has_incident_report boolean,
    has_photos boolean,
    has_inventory_list boolean,
    has_repair_estimates boolean,
    has_receipts boolean,
    has_expert_assessment boolean,
    documents_location character varying(255),
    claims_file_location character varying(255),
    claim_deadline timestamp with time zone,
    expected_resolution_date timestamp with time zone,
    assigned_to_id integer,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.insurance_documentations OWNER TO lsc;

--
-- Name: insurance_documentations_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.insurance_documentations_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.insurance_documentations_id_seq OWNER TO lsc;

--
-- Name: insurance_documentations_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.insurance_documentations_id_seq OWNED BY public.insurance_documentations.id;


--
-- Name: inventory_audits; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.inventory_audits (
    id integer NOT NULL,
    name character varying(255) NOT NULL,
    description text,
    location_filter character varying(100),
    started_at timestamp with time zone DEFAULT now() NOT NULL,
    completed_at timestamp with time zone,
    items_expected integer,
    items_found integer,
    items_missing integer,
    items_misplaced integer,
    created_by_id integer NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.inventory_audits OWNER TO lsc;

--
-- Name: inventory_audits_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.inventory_audits_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.inventory_audits_id_seq OWNER TO lsc;

--
-- Name: inventory_audits_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.inventory_audits_id_seq OWNED BY public.inventory_audits.id;


--
-- Name: item_copies; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.item_copies (
    id integer NOT NULL,
    catalog_item_id integer NOT NULL,
    barcode character varying(50) NOT NULL,
    copy_number integer NOT NULL,
    condition character varying(9) NOT NULL,
    acquisition_date date,
    acquisition_source character varying(8),
    purchase_order_item_id integer,
    location character varying(100),
    replacement_cost numeric(10,2),
    notes text,
    is_fragile boolean NOT NULL,
    handling_instructions text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.item_copies OWNER TO lsc;

--
-- Name: COLUMN item_copies.is_fragile; Type: COMMENT; Schema: public; Owner: lsc
--

COMMENT ON COLUMN public.item_copies.is_fragile IS 'Flag for fragile items; staff should handle with care during checkout';


--
-- Name: COLUMN item_copies.handling_instructions; Type: COMMENT; Schema: public; Owner: lsc
--

COMMENT ON COLUMN public.item_copies.handling_instructions IS 'Special instructions for handling (e.g., check binding, use care with pages)';


--
-- Name: item_copies_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.item_copies_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.item_copies_id_seq OWNER TO lsc;

--
-- Name: item_copies_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.item_copies_id_seq OWNED BY public.item_copies.id;


--
-- Name: item_lifecycle_events; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.item_lifecycle_events (
    id integer NOT NULL,
    item_copy_id integer NOT NULL,
    event_type character varying(18) NOT NULL,
    description text,
    event_metadata jsonb,
    performed_by_id integer,
    related_checkout_id integer,
    related_po_id integer,
    related_audit_id integer,
    related_weeding_id integer,
    event_timestamp timestamp with time zone DEFAULT now() NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.item_lifecycle_events OWNER TO lsc;

--
-- Name: item_lifecycle_events_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.item_lifecycle_events_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.item_lifecycle_events_id_seq OWNER TO lsc;

--
-- Name: item_lifecycle_events_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.item_lifecycle_events_id_seq OWNED BY public.item_lifecycle_events.id;


--
-- Name: job_alert_thresholds; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.job_alert_thresholds (
    id integer NOT NULL,
    job_id character varying(100),
    warning_error_rate double precision DEFAULT '5'::double precision NOT NULL,
    critical_error_rate double precision DEFAULT '15'::double precision NOT NULL,
    warning_consecutive_failures integer DEFAULT 2 NOT NULL,
    critical_consecutive_failures integer DEFAULT 5 NOT NULL,
    error_rate_window_hours integer DEFAULT 24 NOT NULL,
    alert_cooldown_minutes integer DEFAULT 60 NOT NULL,
    last_warning_at timestamp with time zone,
    last_critical_at timestamp with time zone,
    alerts_enabled boolean DEFAULT true NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.job_alert_thresholds OWNER TO lsc;

--
-- Name: job_alert_thresholds_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.job_alert_thresholds_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.job_alert_thresholds_id_seq OWNER TO lsc;

--
-- Name: job_alert_thresholds_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.job_alert_thresholds_id_seq OWNED BY public.job_alert_thresholds.id;


--
-- Name: job_execution_logs; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.job_execution_logs (
    id integer NOT NULL,
    job_id character varying(100) NOT NULL,
    job_name character varying(255) NOT NULL,
    started_at timestamp with time zone NOT NULL,
    completed_at timestamp with time zone,
    duration_seconds double precision,
    success boolean DEFAULT true NOT NULL,
    error_message text,
    error_type character varying(255),
    items_processed integer DEFAULT 0,
    items_succeeded integer DEFAULT 0,
    items_failed integer DEFAULT 0,
    metrics json,
    was_misfire boolean DEFAULT false NOT NULL,
    scheduled_at timestamp with time zone,
    instance_id character varying(100),
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.job_execution_logs OWNER TO lsc;

--
-- Name: job_execution_logs_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.job_execution_logs_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.job_execution_logs_id_seq OWNER TO lsc;

--
-- Name: job_execution_logs_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.job_execution_logs_id_seq OWNED BY public.job_execution_logs.id;


--
-- Name: librarian_consultation_slots; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.librarian_consultation_slots (
    id integer NOT NULL,
    partner_id integer NOT NULL,
    librarian_id integer NOT NULL,
    title character varying(200) NOT NULL,
    description text,
    consultation_type character varying(50) NOT NULL,
    scheduled_date date NOT NULL,
    start_time character varying(10) NOT NULL,
    end_time character varying(10) NOT NULL,
    duration_minutes integer DEFAULT 30 NOT NULL,
    max_participants integer DEFAULT 10 NOT NULL,
    current_participants integer DEFAULT 0 NOT NULL,
    is_booked boolean DEFAULT false NOT NULL,
    is_completed boolean DEFAULT false NOT NULL
);


ALTER TABLE public.librarian_consultation_slots OWNER TO lsc;

--
-- Name: librarian_consultation_slots_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.librarian_consultation_slots_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.librarian_consultation_slots_id_seq OWNER TO lsc;

--
-- Name: librarian_consultation_slots_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.librarian_consultation_slots_id_seq OWNED BY public.librarian_consultation_slots.id;


--
-- Name: list_items; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.list_items (
    id integer NOT NULL,
    list_id integer NOT NULL,
    catalog_item_id integer NOT NULL,
    added_at timestamp with time zone DEFAULT now() NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.list_items OWNER TO lsc;

--
-- Name: list_items_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.list_items_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.list_items_id_seq OWNER TO lsc;

--
-- Name: list_items_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.list_items_id_seq OWNED BY public.list_items.id;


--
-- Name: offline_modes; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.offline_modes (
    id integer NOT NULL,
    status character varying(8) NOT NULL,
    activated_at timestamp with time zone,
    deactivated_at timestamp with time zone,
    reason character varying(200),
    affected_services json,
    affected_branches json,
    is_building_wide boolean,
    enable_paper_checkout boolean,
    enable_phone_renewals boolean,
    enable_hold_bypass boolean,
    sync_on_restore boolean,
    estimated_restoration_time timestamp with time zone,
    recovery_priority character varying(50),
    activated_by_id integer,
    deactivated_by_id integer,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.offline_modes OWNER TO lsc;

--
-- Name: offline_modes_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.offline_modes_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.offline_modes_id_seq OWNER TO lsc;

--
-- Name: offline_modes_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.offline_modes_id_seq OWNED BY public.offline_modes.id;


--
-- Name: operation_contact_cascades; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.operation_contact_cascades (
    id integer NOT NULL,
    cascade_id integer NOT NULL,
    level integer NOT NULL,
    contact_role character varying(100) NOT NULL,
    contact_name character varying(100) NOT NULL,
    contact_email character varying(100),
    contact_phone character varying(20),
    contact_phone_backup character varying(20),
    contact_method character varying(50),
    condition_triggers json,
    wait_time_seconds integer,
    retry_attempts integer,
    escalate_if_no_response boolean,
    escalation_timeout_minutes integer,
    available_start_time character varying(10),
    available_end_time character varying(10),
    available_days character varying(50),
    is_active boolean,
    order_index integer NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.operation_contact_cascades OWNER TO lsc;

--
-- Name: operation_contact_cascades_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.operation_contact_cascades_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.operation_contact_cascades_id_seq OWNER TO lsc;

--
-- Name: operation_contact_cascades_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.operation_contact_cascades_id_seq OWNED BY public.operation_contact_cascades.id;


--
-- Name: order_templates; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.order_templates (
    id integer NOT NULL,
    name character varying(255) NOT NULL,
    description text,
    vendor_id integer,
    fund_id integer,
    created_by_id integer NOT NULL,
    is_shared boolean NOT NULL,
    template_items text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.order_templates OWNER TO lsc;

--
-- Name: order_templates_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.order_templates_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.order_templates_id_seq OWNER TO lsc;

--
-- Name: order_templates_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.order_templates_id_seq OWNED BY public.order_templates.id;


--
-- Name: outreach_partners; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.outreach_partners (
    id integer NOT NULL,
    partner_name character varying(200) NOT NULL,
    partner_type public.partnertype NOT NULL,
    contact_name character varying(150),
    contact_email character varying(150),
    contact_phone character varying(20),
    address text,
    primary_liaison_id integer,
    partnership_start_date date,
    partnership_status public.partnershipstatus DEFAULT 'active'::public.partnershipstatus NOT NULL,
    notes text,
    services_provided json DEFAULT '[]'::json NOT NULL,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.outreach_partners OWNER TO lsc;

--
-- Name: outreach_partners_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.outreach_partners_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.outreach_partners_id_seq OWNER TO lsc;

--
-- Name: outreach_partners_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.outreach_partners_id_seq OWNED BY public.outreach_partners.id;


--
-- Name: paper_backup_forms; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.paper_backup_forms (
    id integer NOT NULL,
    form_type character varying(50) NOT NULL,
    form_name character varying(100) NOT NULL,
    form_description text,
    form_template text,
    is_active boolean,
    pages_required integer,
    print_instructions text,
    barcode_required boolean,
    signature_required boolean,
    created_by_id integer,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.paper_backup_forms OWNER TO lsc;

--
-- Name: paper_backup_forms_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.paper_backup_forms_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.paper_backup_forms_id_seq OWNER TO lsc;

--
-- Name: paper_backup_forms_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.paper_backup_forms_id_seq OWNED BY public.paper_backup_forms.id;


--
-- Name: paper_backup_submissions; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.paper_backup_submissions (
    id integer NOT NULL,
    form_id integer NOT NULL,
    form_type character varying(50) NOT NULL,
    transaction_date timestamp with time zone NOT NULL,
    staff_initials character varying(10) NOT NULL,
    patron_id integer,
    item_barcode character varying(100),
    item_id integer,
    patron_name character varying(100),
    form_data json NOT NULL,
    notes text,
    synced boolean,
    synced_at timestamp with time zone,
    sync_conflict text,
    sync_resolution character varying(50),
    form_image_url character varying(255),
    form_image_backup_url character varying(255),
    created_by_id integer,
    reviewed_by_id integer,
    reviewed_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.paper_backup_submissions OWNER TO lsc;

--
-- Name: paper_backup_submissions_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.paper_backup_submissions_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.paper_backup_submissions_id_seq OWNER TO lsc;

--
-- Name: paper_backup_submissions_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.paper_backup_submissions_id_seq OWNED BY public.paper_backup_submissions.id;


--
-- Name: password_history; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.password_history (
    id integer NOT NULL,
    user_id integer NOT NULL,
    password_hash character varying(255) NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.password_history OWNER TO lsc;

--
-- Name: password_history_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.password_history_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.password_history_id_seq OWNER TO lsc;

--
-- Name: password_history_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.password_history_id_seq OWNED BY public.password_history.id;


--
-- Name: payment_plans; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.payment_plans (
    id integer NOT NULL,
    user_id integer NOT NULL,
    total_amount numeric(10,2) NOT NULL,
    installment_amount numeric(10,2) NOT NULL,
    frequency public.paymentplanfrequency NOT NULL,
    status public.paymentplanstatus NOT NULL,
    amount_paid numeric(10,2) NOT NULL,
    payments_made integer NOT NULL,
    total_payments_expected integer NOT NULL,
    start_date timestamp with time zone DEFAULT now() NOT NULL,
    next_payment_date timestamp with time zone,
    completed_at timestamp with time zone,
    reminder_enabled boolean NOT NULL,
    last_reminder_sent timestamp with time zone,
    notes text,
    created_by_id integer,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.payment_plans OWNER TO lsc;

--
-- Name: payment_plans_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.payment_plans_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.payment_plans_id_seq OWNER TO lsc;

--
-- Name: payment_plans_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.payment_plans_id_seq OWNED BY public.payment_plans.id;


--
-- Name: permissions; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.permissions (
    id integer NOT NULL,
    code character varying(100) NOT NULL,
    name character varying(200) NOT NULL,
    description text,
    category character varying(50) NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.permissions OWNER TO lsc;

--
-- Name: permissions_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.permissions_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.permissions_id_seq OWNER TO lsc;

--
-- Name: permissions_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.permissions_id_seq OWNED BY public.permissions.id;


--
-- Name: post_disaster_assessments; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.post_disaster_assessments (
    id integer NOT NULL,
    assessment_date timestamp with time zone NOT NULL,
    disaster_type character varying(100) NOT NULL,
    disaster_date timestamp with time zone NOT NULL,
    phase character varying(18) NOT NULL,
    areas_assessed json NOT NULL,
    assessment_team json NOT NULL,
    building_exterior_damage integer,
    building_interior_damage integer,
    roof_damage text,
    structural_integrity character varying(50),
    utilities_status json,
    hazards_identified json,
    hazard_severity_level character varying(50),
    safety_recommendations text,
    collection_damage_estimate_percent double precision,
    materials_affected json,
    mold_presence boolean,
    mold_extent text,
    servers_operational boolean,
    network_operational boolean,
    backup_systems_operational boolean,
    data_integrity_status character varying(100),
    patron_services_available boolean,
    circulation_possible boolean,
    estimated_service_restoration_hours integer,
    estimated_property_damage double precision,
    estimated_content_loss double precision,
    estimated_income_loss double precision,
    estimated_recovery_cost double precision,
    photo_count integer,
    documentation_notes text,
    photos_location character varying(255),
    immediate_actions_required text,
    short_term_recovery_plan text,
    long_term_recovery_plan text,
    assessment_complete boolean,
    lead_assessor_id integer,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.post_disaster_assessments OWNER TO lsc;

--
-- Name: post_disaster_assessments_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.post_disaster_assessments_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.post_disaster_assessments_id_seq OWNER TO lsc;

--
-- Name: post_disaster_assessments_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.post_disaster_assessments_id_seq OWNED BY public.post_disaster_assessments.id;


--
-- Name: program_registrations; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.program_registrations (
    id integer NOT NULL,
    program_id integer NOT NULL,
    patron_id integer,
    participant_name character varying(255),
    participant_email character varying(255),
    participant_phone character varying(50),
    status public.registration_status_enum DEFAULT 'registered'::public.registration_status_enum NOT NULL,
    registered_at timestamp with time zone DEFAULT now() NOT NULL,
    attended boolean DEFAULT false NOT NULL,
    attended_at timestamp with time zone,
    checked_in_by_id integer,
    age_group character varying(50),
    resident_status character varying(50),
    demographics_data json DEFAULT '{}'::json,
    cancelled_at timestamp with time zone,
    cancellation_reason character varying(255),
    cancelled_by_id integer,
    notes text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.program_registrations OWNER TO lsc;

--
-- Name: program_registrations_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.program_registrations_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.program_registrations_id_seq OWNER TO lsc;

--
-- Name: program_registrations_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.program_registrations_id_seq OWNED BY public.program_registrations.id;


--
-- Name: programs; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.programs (
    id integer NOT NULL,
    title character varying(255) NOT NULL,
    description text,
    program_type public.program_type_enum NOT NULL,
    audience public.program_audience_enum NOT NULL,
    program_date date NOT NULL,
    start_time time without time zone NOT NULL,
    end_time time without time zone,
    branch_id integer,
    location_name character varying(255),
    is_virtual boolean DEFAULT false NOT NULL,
    virtual_link character varying(500),
    max_capacity integer,
    registration_required boolean DEFAULT false NOT NULL,
    expected_attendance integer,
    actual_attendance integer DEFAULT 0 NOT NULL,
    status public.program_status_enum DEFAULT 'planned'::public.program_status_enum NOT NULL,
    facilitator_id integer,
    facilitator_name character varying(255),
    registered_count integer DEFAULT 0 NOT NULL,
    attended_count integer DEFAULT 0 NOT NULL,
    attendance_by_age_group json DEFAULT '{}'::json,
    attendance_demographics json DEFAULT '{}'::json,
    notes text,
    created_by_id integer,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.programs OWNER TO lsc;

--
-- Name: programs_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.programs_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.programs_id_seq OWNER TO lsc;

--
-- Name: programs_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.programs_id_seq OWNED BY public.programs.id;


--
-- Name: purchase_order_items; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.purchase_order_items (
    id integer NOT NULL,
    purchase_order_id integer NOT NULL,
    title character varying(500) NOT NULL,
    author character varying(255),
    isbn character varying(50),
    quantity integer NOT NULL,
    unit_price numeric(10,2) NOT NULL,
    received_quantity integer,
    notes text,
    catalog_item_id integer,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.purchase_order_items OWNER TO lsc;

--
-- Name: purchase_order_items_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.purchase_order_items_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.purchase_order_items_id_seq OWNER TO lsc;

--
-- Name: purchase_order_items_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.purchase_order_items_id_seq OWNED BY public.purchase_order_items.id;


--
-- Name: purchase_orders; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.purchase_orders (
    id integer NOT NULL,
    po_number character varying(50) NOT NULL,
    vendor_id integer NOT NULL,
    fund_id integer NOT NULL,
    order_date date NOT NULL,
    expected_delivery date,
    actual_delivery date,
    status character varying(18) NOT NULL,
    total_amount numeric(12,2),
    notes text,
    approved_by_id integer,
    approved_at timestamp with time zone,
    rejection_notes text,
    created_by_id integer NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT ck_po_status_valid CHECK (((status)::text = ANY ((ARRAY['draft'::character varying, 'pending_approval'::character varying, 'approved'::character varying, 'rejected'::character varying, 'submitted'::character varying, 'partially_received'::character varying, 'received'::character varying, 'cancelled'::character varying])::text[])))
);


ALTER TABLE public.purchase_orders OWNER TO lsc;

--
-- Name: purchase_orders_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.purchase_orders_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.purchase_orders_id_seq OWNER TO lsc;

--
-- Name: purchase_orders_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.purchase_orders_id_seq OWNED BY public.purchase_orders.id;


--
-- Name: reading_achievements; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.reading_achievements (
    id integer NOT NULL,
    user_id integer NOT NULL,
    program_id integer NOT NULL,
    badge_id character varying(100) NOT NULL,
    badge_name character varying(200) NOT NULL,
    badge_description text,
    unlocked_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.reading_achievements OWNER TO lsc;

--
-- Name: reading_achievements_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.reading_achievements_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.reading_achievements_id_seq OWNER TO lsc;

--
-- Name: reading_achievements_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.reading_achievements_id_seq OWNED BY public.reading_achievements.id;


--
-- Name: reading_ambassador_certifications; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.reading_ambassador_certifications (
    id integer NOT NULL,
    user_id integer NOT NULL,
    partner_id integer NOT NULL,
    certification_level character varying(50) NOT NULL,
    certification_name character varying(200) NOT NULL,
    required_modules_completed integer DEFAULT 0 NOT NULL,
    total_modules_required integer DEFAULT 0 NOT NULL,
    certified_at timestamp with time zone,
    expires_at timestamp with time zone,
    renewal_eligible_at timestamp with time zone,
    is_active boolean DEFAULT true NOT NULL
);


ALTER TABLE public.reading_ambassador_certifications OWNER TO lsc;

--
-- Name: reading_ambassador_certifications_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.reading_ambassador_certifications_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.reading_ambassador_certifications_id_seq OWNER TO lsc;

--
-- Name: reading_ambassador_certifications_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.reading_ambassador_certifications_id_seq OWNED BY public.reading_ambassador_certifications.id;


--
-- Name: reading_lists; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.reading_lists (
    id integer NOT NULL,
    user_id integer NOT NULL,
    name character varying(200) NOT NULL,
    description text,
    is_public boolean,
    share_token character varying(32),
    share_count integer NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.reading_lists OWNER TO lsc;

--
-- Name: reading_lists_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.reading_lists_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.reading_lists_id_seq OWNER TO lsc;

--
-- Name: reading_lists_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.reading_lists_id_seq OWNED BY public.reading_lists.id;


--
-- Name: reading_log_entries; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.reading_log_entries (
    id integer NOT NULL,
    registration_id integer NOT NULL,
    logged_at timestamp with time zone DEFAULT now() NOT NULL,
    books_read integer DEFAULT 0 NOT NULL,
    minutes_read integer DEFAULT 0 NOT NULL,
    pages_read integer DEFAULT 0 NOT NULL,
    title character varying(500),
    author character varying(200),
    notes text,
    rating integer,
    book_cover_url character varying(500)
);


ALTER TABLE public.reading_log_entries OWNER TO lsc;

--
-- Name: reading_log_entries_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.reading_log_entries_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.reading_log_entries_id_seq OWNER TO lsc;

--
-- Name: reading_log_entries_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.reading_log_entries_id_seq OWNED BY public.reading_log_entries.id;


--
-- Name: reading_programs; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.reading_programs (
    id integer NOT NULL,
    name character varying(200) NOT NULL,
    description text,
    program_type public.readingprogramtype DEFAULT 'year_round'::public.readingprogramtype NOT NULL,
    age_group character varying(50),
    target_age_min integer,
    target_age_max integer,
    start_date date NOT NULL,
    end_date date NOT NULL,
    reading_goal_type character varying(20),
    reading_goal_value integer,
    is_active boolean DEFAULT true NOT NULL,
    is_school_program boolean DEFAULT false NOT NULL,
    partner_id integer,
    curriculum_alignment character varying(100),
    grade_levels json DEFAULT '[]'::json NOT NULL,
    reading_levels json DEFAULT '[]'::json NOT NULL,
    created_by_id integer,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.reading_programs OWNER TO lsc;

--
-- Name: reading_programs_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.reading_programs_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.reading_programs_id_seq OWNER TO lsc;

--
-- Name: reading_programs_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.reading_programs_id_seq OWNED BY public.reading_programs.id;


--
-- Name: reading_registrations; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.reading_registrations (
    id integer NOT NULL,
    user_id integer NOT NULL,
    program_id integer NOT NULL,
    registered_at timestamp with time zone DEFAULT now() NOT NULL,
    goal_target integer
);


ALTER TABLE public.reading_registrations OWNER TO lsc;

--
-- Name: reading_registrations_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.reading_registrations_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.reading_registrations_id_seq OWNER TO lsc;

--
-- Name: reading_registrations_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.reading_registrations_id_seq OWNED BY public.reading_registrations.id;


--
-- Name: refresh_tokens; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.refresh_tokens (
    id integer NOT NULL,
    user_id integer NOT NULL,
    token character varying(255) NOT NULL,
    device_info character varying(255),
    ip_address character varying(45),
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    expires_at timestamp with time zone NOT NULL,
    revoked_at timestamp with time zone,
    last_active_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.refresh_tokens OWNER TO lsc;

--
-- Name: refresh_tokens_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.refresh_tokens_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.refresh_tokens_id_seq OWNER TO lsc;

--
-- Name: refresh_tokens_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.refresh_tokens_id_seq OWNED BY public.refresh_tokens.id;


--
-- Name: role_permissions; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.role_permissions (
    id integer NOT NULL,
    role public.userrole NOT NULL,
    permission_id integer NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.role_permissions OWNER TO lsc;

--
-- Name: role_permissions_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.role_permissions_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.role_permissions_id_seq OWNER TO lsc;

--
-- Name: role_permissions_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.role_permissions_id_seq OWNED BY public.role_permissions.id;


--
-- Name: role_settings; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.role_settings (
    id integer NOT NULL,
    role public.userrole NOT NULL,
    max_checkouts integer NOT NULL,
    max_holds integer NOT NULL,
    max_renewals integer NOT NULL,
    checkout_duration_days integer NOT NULL,
    hold_duration_days integer NOT NULL,
    max_fine_amount integer NOT NULL,
    fine_exempt boolean NOT NULL,
    use_reading_minutes boolean NOT NULL,
    minutes_per_day_overdue integer NOT NULL,
    max_reading_minutes_owed integer NOT NULL,
    can_use_digital_resources boolean NOT NULL,
    can_access_adult_content boolean NOT NULL,
    can_book_meeting_rooms boolean NOT NULL,
    can_use_3d_printer boolean NOT NULL,
    requires_guardian boolean NOT NULL,
    home_delivery_eligible boolean NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.role_settings OWNER TO lsc;

--
-- Name: role_settings_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.role_settings_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.role_settings_id_seq OWNER TO lsc;

--
-- Name: role_settings_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.role_settings_id_seq OWNED BY public.role_settings.id;


--
-- Name: room_equipment; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.room_equipment (
    id integer NOT NULL,
    name character varying(255) NOT NULL,
    description text,
    equipment_code character varying(50) NOT NULL,
    total_quantity integer DEFAULT 1,
    is_active boolean DEFAULT true,
    requires_staff_setup boolean DEFAULT false,
    setup_instructions text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.room_equipment OWNER TO lsc;

--
-- Name: room_equipment_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.room_equipment_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.room_equipment_id_seq OWNER TO lsc;

--
-- Name: room_equipment_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.room_equipment_id_seq OWNED BY public.room_equipment.id;


--
-- Name: room_occupancy_sensors; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.room_occupancy_sensors (
    id integer NOT NULL,
    room_id integer NOT NULL,
    reservation_id integer,
    is_occupied boolean NOT NULL,
    confidence integer DEFAULT 100,
    sensor_type character varying(50),
    detected_at timestamp with time zone DEFAULT now() NOT NULL,
    last_motion_at timestamp with time zone
);


ALTER TABLE public.room_occupancy_sensors OWNER TO lsc;

--
-- Name: room_occupancy_sensors_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.room_occupancy_sensors_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.room_occupancy_sensors_id_seq OWNER TO lsc;

--
-- Name: room_occupancy_sensors_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.room_occupancy_sensors_id_seq OWNED BY public.room_occupancy_sensors.id;


--
-- Name: room_prep_notes; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.room_prep_notes (
    id integer NOT NULL,
    reservation_id integer NOT NULL,
    setup_instructions text,
    equipment_to_setup character varying(100)[],
    special_requirements text,
    is_completed boolean DEFAULT false,
    completed_by integer,
    completed_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.room_prep_notes OWNER TO lsc;

--
-- Name: room_prep_notes_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.room_prep_notes_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.room_prep_notes_id_seq OWNER TO lsc;

--
-- Name: room_prep_notes_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.room_prep_notes_id_seq OWNED BY public.room_prep_notes.id;


--
-- Name: room_queues; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.room_queues (
    id integer NOT NULL,
    room_id integer NOT NULL,
    patron_id integer NOT NULL,
    "position" integer NOT NULL,
    joined_at timestamp with time zone DEFAULT now() NOT NULL,
    estimated_ready_at timestamp with time zone,
    notified_at timestamp with time zone,
    ready_timeout_at timestamp with time zone
);


ALTER TABLE public.room_queues OWNER TO lsc;

--
-- Name: room_queues_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.room_queues_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.room_queues_id_seq OWNER TO lsc;

--
-- Name: room_queues_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.room_queues_id_seq OWNED BY public.room_queues.id;


--
-- Name: room_reservations; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.room_reservations (
    id integer NOT NULL,
    room_id integer NOT NULL,
    patron_id integer,
    start_time timestamp with time zone NOT NULL,
    end_time timestamp with time zone NOT NULL,
    status public.reservationstatus DEFAULT 'pending'::public.reservationstatus NOT NULL,
    purpose character varying(500),
    attendee_count integer DEFAULT 1,
    equipment_requested character varying(100)[],
    contact_name character varying(255),
    contact_email character varying(255),
    contact_phone character varying(50),
    is_recurring boolean DEFAULT false,
    recurrence_pattern public.recurrencepattern,
    recurrence_end_date timestamp with time zone,
    parent_reservation_id integer,
    approved_by integer,
    approved_at timestamp with time zone,
    rejection_reason character varying(500),
    checked_in_at timestamp with time zone,
    cancelled_at timestamp with time zone,
    cancelled_by integer,
    cancellation_reason character varying(500),
    is_staff_override boolean DEFAULT false,
    override_reason character varying(500),
    internal_notes text,
    confirmation_sent_at timestamp with time zone,
    reminder_sent_at timestamp with time zone,
    is_walkin boolean DEFAULT false,
    released_early_at timestamp with time zone,
    released_early_by integer,
    extended_until timestamp with time zone,
    queue_position integer,
    occupancy_sensor_active boolean DEFAULT false,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.room_reservations OWNER TO lsc;

--
-- Name: room_reservations_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.room_reservations_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.room_reservations_id_seq OWNER TO lsc;

--
-- Name: room_reservations_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.room_reservations_id_seq OWNED BY public.room_reservations.id;


--
-- Name: room_usage_stats; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.room_usage_stats (
    id integer NOT NULL,
    room_id integer NOT NULL,
    date timestamp with time zone NOT NULL,
    total_reservations integer DEFAULT 0,
    completed_reservations integer DEFAULT 0,
    cancelled_reservations integer DEFAULT 0,
    no_show_count integer DEFAULT 0,
    total_hours_booked integer DEFAULT 0,
    total_attendees integer DEFAULT 0,
    hourly_usage jsonb
);


ALTER TABLE public.room_usage_stats OWNER TO lsc;

--
-- Name: room_usage_stats_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.room_usage_stats_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.room_usage_stats_id_seq OWNER TO lsc;

--
-- Name: room_usage_stats_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.room_usage_stats_id_seq OWNED BY public.room_usage_stats.id;


--
-- Name: room_waitlist; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.room_waitlist (
    id integer NOT NULL,
    room_id integer NOT NULL,
    patron_id integer NOT NULL,
    desired_start_time timestamp with time zone NOT NULL,
    desired_end_time timestamp with time zone NOT NULL,
    status public.roomwaitliststatus DEFAULT 'pending'::public.roomwaitliststatus NOT NULL,
    notified_at timestamp with time zone,
    expires_at timestamp with time zone NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.room_waitlist OWNER TO lsc;

--
-- Name: room_waitlist_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.room_waitlist_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.room_waitlist_id_seq OWNER TO lsc;

--
-- Name: room_waitlist_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.room_waitlist_id_seq OWNED BY public.room_waitlist.id;


--
-- Name: rooms; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.rooms (
    id integer NOT NULL,
    name character varying(255) NOT NULL,
    description text,
    branch_id integer,
    branch_name character varying(255),
    room_type public.roomtype DEFAULT 'study_room'::public.roomtype NOT NULL,
    capacity integer DEFAULT 4 NOT NULL,
    floor character varying(50),
    room_number character varying(50),
    amenities character varying(100)[],
    available_equipment jsonb,
    requires_approval boolean DEFAULT false,
    max_duration_minutes integer DEFAULT 120,
    min_duration_minutes integer DEFAULT 30,
    advance_booking_days integer DEFAULT 14,
    min_advance_hours integer DEFAULT 1,
    operating_hours jsonb,
    image_url character varying(500),
    is_walkable boolean DEFAULT false,
    walk_in_enabled boolean DEFAULT false,
    walk_in_duration_minutes integer DEFAULT 60,
    max_concurrent_walkins integer DEFAULT 1,
    walkout_grace_minutes integer DEFAULT 15,
    enable_occupancy_sensor boolean DEFAULT false,
    is_active boolean DEFAULT true,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.rooms OWNER TO lsc;

--
-- Name: rooms_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.rooms_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.rooms_id_seq OWNER TO lsc;

--
-- Name: rooms_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.rooms_id_seq OWNED BY public.rooms.id;


--
-- Name: school_badges; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.school_badges (
    id integer NOT NULL,
    partner_id integer NOT NULL,
    badge_name character varying(200) NOT NULL,
    badge_description text,
    badge_icon_url character varying(500),
    threshold_type character varying(20) NOT NULL,
    threshold_value integer NOT NULL,
    is_active boolean DEFAULT true NOT NULL
);


ALTER TABLE public.school_badges OWNER TO lsc;

--
-- Name: school_badges_earned; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.school_badges_earned (
    id integer NOT NULL,
    badge_id integer NOT NULL,
    user_id integer NOT NULL,
    earned_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.school_badges_earned OWNER TO lsc;

--
-- Name: school_badges_earned_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.school_badges_earned_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.school_badges_earned_id_seq OWNER TO lsc;

--
-- Name: school_badges_earned_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.school_badges_earned_id_seq OWNED BY public.school_badges_earned.id;


--
-- Name: school_badges_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.school_badges_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.school_badges_id_seq OWNER TO lsc;

--
-- Name: school_badges_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.school_badges_id_seq OWNED BY public.school_badges.id;


--
-- Name: selection_list_items; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.selection_list_items (
    id integer NOT NULL,
    title character varying(500) NOT NULL,
    author character varying(255),
    isbn character varying(20),
    cover_url text,
    estimated_price numeric(10,2),
    source character varying(12),
    source_id character varying(100),
    priority character varying(6),
    requested_by_id integer NOT NULL,
    notes text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.selection_list_items OWNER TO lsc;

--
-- Name: selection_list_items_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.selection_list_items_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.selection_list_items_id_seq OWNER TO lsc;

--
-- Name: selection_list_items_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.selection_list_items_id_seq OWNED BY public.selection_list_items.id;


--
-- Name: service_continuity_priorities; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.service_continuity_priorities (
    id integer NOT NULL,
    service_name character varying(100) NOT NULL,
    service_description text,
    service_category character varying(50) NOT NULL,
    priority character varying(8) NOT NULL,
    rto_minutes integer NOT NULL,
    rpo_minutes integer NOT NULL,
    max_acceptable_downtime integer NOT NULL,
    has_paper_process boolean,
    has_phone_process boolean,
    manual_workaround text,
    estimated_manual_capacity character varying(100),
    required_staff_roles json,
    required_equipment json,
    critical_forms json,
    depends_on_services json,
    supports_services json,
    is_monitored boolean,
    status_check_frequency_minutes integer,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.service_continuity_priorities OWNER TO lsc;

--
-- Name: service_continuity_priorities_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.service_continuity_priorities_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.service_continuity_priorities_id_seq OWNER TO lsc;

--
-- Name: service_continuity_priorities_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.service_continuity_priorities_id_seq OWNED BY public.service_continuity_priorities.id;


--
-- Name: shared_reading_list_items; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.shared_reading_list_items (
    id integer NOT NULL,
    reading_list_id integer NOT NULL,
    isbn character varying(20),
    title character varying(500) NOT NULL,
    author character varying(200),
    reading_level character varying(20),
    description text,
    book_cover_url character varying(500),
    tags json DEFAULT '[]'::json,
    librarian_notes text,
    teacher_notes text,
    suggested_by_id integer
);


ALTER TABLE public.shared_reading_list_items OWNER TO lsc;

--
-- Name: shared_reading_list_items_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.shared_reading_list_items_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.shared_reading_list_items_id_seq OWNER TO lsc;

--
-- Name: shared_reading_list_items_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.shared_reading_list_items_id_seq OWNED BY public.shared_reading_list_items.id;


--
-- Name: shared_reading_lists; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.shared_reading_lists (
    id integer NOT NULL,
    name character varying(300) NOT NULL,
    description text,
    partner_id integer NOT NULL,
    program_id integer,
    curriculum_alignment character varying(100),
    grade_levels json DEFAULT '[]'::json,
    reading_levels json DEFAULT '[]'::json,
    topics json DEFAULT '[]'::json,
    is_active boolean DEFAULT true NOT NULL,
    created_by_id integer,
    updated_by_id integer,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.shared_reading_lists OWNER TO lsc;

--
-- Name: shared_reading_lists_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.shared_reading_lists_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.shared_reading_lists_id_seq OWNER TO lsc;

--
-- Name: shared_reading_lists_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.shared_reading_lists_id_seq OWNED BY public.shared_reading_lists.id;


--
-- Name: system_health_metrics; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.system_health_metrics (
    id bigint NOT NULL,
    organization_id bigint,
    recorded_at timestamp with time zone DEFAULT now(),
    response_time_p50_ms double precision,
    response_time_p95_ms double precision,
    response_time_p99_ms double precision,
    cpu_usage_percent double precision,
    memory_usage_percent double precision,
    disk_usage_percent double precision,
    db_connection_pool_used integer,
    db_connection_pool_available integer,
    db_query_latency_ms double precision,
    cache_hit_rate_percent double precision,
    cache_latency_ms double precision,
    error_rate_percent double precision,
    error_count integer,
    is_degraded boolean DEFAULT false,
    is_slow boolean DEFAULT false,
    slow_reason text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.system_health_metrics OWNER TO lsc;

--
-- Name: system_health_metrics_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.system_health_metrics_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.system_health_metrics_id_seq OWNER TO lsc;

--
-- Name: system_health_metrics_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.system_health_metrics_id_seq OWNED BY public.system_health_metrics.id;


--
-- Name: system_status_logs; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.system_status_logs (
    id bigint NOT NULL,
    organization_id bigint,
    status character varying(50),
    component character varying(100),
    title character varying(255),
    description text,
    patron_message text,
    technical_details text,
    started_at timestamp with time zone,
    estimated_fix_time timestamp with time zone,
    resolved_at timestamp with time zone,
    is_public boolean DEFAULT false,
    is_scheduled boolean DEFAULT false,
    notified_staff boolean DEFAULT false,
    notified_patrons boolean DEFAULT false,
    staff_notified_at timestamp with time zone,
    patrons_notified_at timestamp with time zone,
    recovery_alert_sent boolean DEFAULT false,
    recovery_alert_sent_at timestamp with time zone,
    available_features text,
    degraded_features text,
    offline_alternatives text,
    reported_by_id bigint,
    resolved_by_id bigint,
    resolution_notes text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.system_status_logs OWNER TO lsc;

--
-- Name: system_status_logs_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.system_status_logs_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.system_status_logs_id_seq OWNER TO lsc;

--
-- Name: system_status_logs_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.system_status_logs_id_seq OWNED BY public.system_status_logs.id;


--
-- Name: take_home_reading_bundles; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.take_home_reading_bundles (
    id integer NOT NULL,
    partner_id integer NOT NULL,
    name character varying(200) NOT NULL,
    description text,
    bundle_theme character varying(100),
    book_count integer DEFAULT 0 NOT NULL,
    grade_levels json DEFAULT '[]'::json,
    reading_levels json DEFAULT '[]'::json,
    copies_available integer DEFAULT 0 NOT NULL,
    copies_distributed integer DEFAULT 0 NOT NULL,
    last_distributed_date date,
    is_active boolean DEFAULT true NOT NULL
);


ALTER TABLE public.take_home_reading_bundles OWNER TO lsc;

--
-- Name: take_home_reading_bundles_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.take_home_reading_bundles_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.take_home_reading_bundles_id_seq OWNER TO lsc;

--
-- Name: take_home_reading_bundles_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.take_home_reading_bundles_id_seq OWNED BY public.take_home_reading_bundles.id;


--
-- Name: teacher_training_modules; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.teacher_training_modules (
    id integer NOT NULL,
    partner_id integer NOT NULL,
    title character varying(200) NOT NULL,
    description text,
    content_url character varying(500),
    duration_minutes integer,
    category character varying(50) NOT NULL,
    level character varying(50) NOT NULL,
    is_active boolean DEFAULT true NOT NULL
);


ALTER TABLE public.teacher_training_modules OWNER TO lsc;

--
-- Name: teacher_training_modules_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.teacher_training_modules_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.teacher_training_modules_id_seq OWNER TO lsc;

--
-- Name: teacher_training_modules_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.teacher_training_modules_id_seq OWNED BY public.teacher_training_modules.id;


--
-- Name: training_completions; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.training_completions (
    id integer NOT NULL,
    module_id integer NOT NULL,
    user_id integer NOT NULL,
    started_at timestamp with time zone,
    completed_at timestamp with time zone,
    status character varying(50) DEFAULT 'pending'::character varying,
    quiz_score integer,
    passed_assessment boolean DEFAULT false NOT NULL
);


ALTER TABLE public.training_completions OWNER TO lsc;

--
-- Name: training_completions_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.training_completions_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.training_completions_id_seq OWNER TO lsc;

--
-- Name: training_completions_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.training_completions_id_seq OWNED BY public.training_completions.id;


--
-- Name: users; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.users (
    id integer NOT NULL,
    email character varying(255) NOT NULL,
    password_hash character varying(255) NOT NULL,
    first_name character varying(100) NOT NULL,
    last_name character varying(100) NOT NULL,
    role public.userrole NOT NULL,
    is_active boolean NOT NULL,
    patron_status public.patronstatus NOT NULL,
    suspension_reason character varying(500),
    suspended_until timestamp with time zone,
    suspended_at timestamp with time zone,
    suspended_by_id integer,
    block_reason character varying(500),
    blocked_at timestamp with time zone,
    blocked_by_id integer,
    date_of_death date,
    deceased_marked_at timestamp with time zone,
    deceased_marked_by_id integer,
    estate_contact_name character varying(200),
    estate_contact_email character varying(255),
    estate_contact_phone character varying(20),
    estate_followup_required boolean NOT NULL,
    estate_followup_notes text,
    library_card character varying(50),
    phone character varying(20),
    address text,
    notice_preference public.noticepreference NOT NULL,
    address_line1 character varying(100),
    address_line2 character varying(100),
    city character varying(100),
    state character varying(2),
    zip_code character varying(10),
    country character varying(50),
    address_status public.addressstatus NOT NULL,
    address_verified_at timestamp with time zone,
    address_returned_mail_count integer NOT NULL,
    address_last_returned_at timestamp with time zone,
    emergency_contact_name character varying(200),
    emergency_contact_phone character varying(20),
    preferred_contact_method character varying(20),
    language_preference character varying(50),
    accessibility_needs text,
    patron_type character varying(20),
    custom_fields text,
    photo_url text,
    date_of_birth date,
    parent_guardian_id integer,
    parental_consent_given boolean NOT NULL,
    parental_consent_date timestamp with time zone,
    parental_consent_email character varying(255),
    parental_consent_token character varying(255),
    parental_consent_token_expires timestamp with time zone,
    deletion_requested_at timestamp with time zone,
    deletion_scheduled_for timestamp with time zone,
    reading_minutes_owed integer NOT NULL,
    reading_minutes_logged integer NOT NULL,
    failed_login_attempts integer NOT NULL,
    locked_until timestamp with time zone,
    reset_token character varying(255),
    reset_token_expires timestamp with time zone,
    email_verified boolean NOT NULL,
    verification_token character varying(255),
    verification_token_expires timestamp with time zone,
    track_reading_history boolean NOT NULL,
    discreet_receipts boolean NOT NULL,
    allow_staff_access_to_history boolean NOT NULL,
    notification_frequency character varying(20) NOT NULL,
    onboarding_completed_at timestamp with time zone,
    onboarding_version character varying(20),
    onboarding_skipped boolean NOT NULL,
    show_tooltips boolean NOT NULL,
    show_feature_highlights boolean NOT NULL,
    first_login_at timestamp with time zone,
    getting_started_progress text,
    last_login timestamp with time zone,
    card_expires_at timestamp with time zone,
    home_branch_id integer,
    home_library_system_id integer,
    work_branch_id integer,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.users OWNER TO lsc;

--
-- Name: users_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.users_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.users_id_seq OWNER TO lsc;

--
-- Name: users_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.users_id_seq OWNED BY public.users.id;


--
-- Name: v_table_maintenance_status; Type: VIEW; Schema: public; Owner: lsc
--

CREATE VIEW public.v_table_maintenance_status AS
 SELECT schemaname,
    relname AS tablename,
    n_live_tup AS live_tuples,
    n_dead_tup AS dead_tuples,
        CASE
            WHEN (n_live_tup > 0) THEN round(((100.0 * (n_dead_tup)::numeric) / (n_live_tup)::numeric), 2)
            ELSE (0)::numeric
        END AS dead_tuple_pct,
    last_vacuum,
    last_autovacuum,
    last_analyze,
    last_autoanalyze,
    vacuum_count,
    autovacuum_count,
    analyze_count,
    autoanalyze_count
   FROM pg_stat_user_tables
  ORDER BY n_dead_tup DESC;


ALTER VIEW public.v_table_maintenance_status OWNER TO lsc;

--
-- Name: VIEW v_table_maintenance_status; Type: COMMENT; Schema: public; Owner: lsc
--

COMMENT ON VIEW public.v_table_maintenance_status IS 'Provides an overview of table maintenance status including dead tuples and vacuum history';


--
-- Name: vendor_edi_profiles; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.vendor_edi_profiles (
    id integer NOT NULL,
    vendor_id integer,
    is_enabled boolean NOT NULL,
    edi_standard character varying(7) NOT NULL,
    sender_id character varying(35),
    sender_qualifier character varying(4),
    receiver_id character varying(35),
    receiver_qualifier character varying(4),
    transport_protocol character varying(5) NOT NULL,
    transport_host character varying(255),
    transport_port integer,
    transport_username character varying(255),
    transport_password text,
    transport_directory_outbound character varying(500),
    transport_directory_inbound character varying(500),
    ssh_private_key text,
    vendor_settings text,
    supports_orders boolean NOT NULL,
    supports_ordrsp boolean NOT NULL,
    supports_desadv boolean NOT NULL,
    supports_invoic boolean NOT NULL,
    max_retries integer,
    retry_interval_minutes integer,
    auto_send_orders boolean NOT NULL,
    auto_process_responses boolean NOT NULL,
    auto_approve_invoices boolean NOT NULL,
    invoice_tolerance_percent numeric(5,2),
    is_test_mode boolean NOT NULL,
    last_transmission_at timestamp with time zone,
    last_successful_transmission_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.vendor_edi_profiles OWNER TO lsc;

--
-- Name: vendor_edi_profiles_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.vendor_edi_profiles_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.vendor_edi_profiles_id_seq OWNER TO lsc;

--
-- Name: vendor_edi_profiles_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.vendor_edi_profiles_id_seq OWNED BY public.vendor_edi_profiles.id;


--
-- Name: vendors; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.vendors (
    id integer NOT NULL,
    name character varying(255) NOT NULL,
    contact_name character varying(255),
    email character varying(255),
    phone character varying(50),
    address text,
    account_number character varying(100),
    notes text,
    is_active boolean NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.vendors OWNER TO lsc;

--
-- Name: vendors_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.vendors_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.vendors_id_seq OWNER TO lsc;

--
-- Name: vendors_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.vendors_id_seq OWNED BY public.vendors.id;


--
-- Name: weeding_candidates; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.weeding_candidates (
    id integer NOT NULL,
    item_copy_id integer NOT NULL,
    status character varying(12) NOT NULL,
    reason character varying(21) NOT NULL,
    reason_notes text,
    last_checkout_date date,
    total_checkouts integer,
    years_since_acquisition integer,
    condition_score numeric(3,2),
    auto_generated boolean,
    reviewed_by_id integer,
    reviewed_at timestamp with time zone,
    review_notes text,
    approved_by_id integer,
    approved_at timestamp with time zone,
    approval_notes text,
    rejected_by_id integer,
    rejected_at timestamp with time zone,
    rejection_reason text,
    disposal_method character varying(9),
    disposal_date date,
    disposal_notes text,
    disposal_recipient text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    created_by_id integer NOT NULL
);


ALTER TABLE public.weeding_candidates OWNER TO lsc;

--
-- Name: weeding_candidates_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.weeding_candidates_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.weeding_candidates_id_seq OWNER TO lsc;

--
-- Name: weeding_candidates_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.weeding_candidates_id_seq OWNED BY public.weeding_candidates.id;


--
-- Name: audit_scans id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.audit_scans ALTER COLUMN id SET DEFAULT nextval('public.audit_scans_id_seq'::regclass);


--
-- Name: building_closures id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.building_closures ALTER COLUMN id SET DEFAULT nextval('public.building_closures_id_seq'::regclass);


--
-- Name: bundle_distributions id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.bundle_distributions ALTER COLUMN id SET DEFAULT nextval('public.bundle_distributions_id_seq'::regclass);


--
-- Name: cascade_contact_notifications id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.cascade_contact_notifications ALTER COLUMN id SET DEFAULT nextval('public.cascade_contact_notifications_id_seq'::regclass);


--
-- Name: cascade_execution_logs id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.cascade_execution_logs ALTER COLUMN id SET DEFAULT nextval('public.cascade_execution_logs_id_seq'::regclass);


--
-- Name: catalog_items id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.catalog_items ALTER COLUMN id SET DEFAULT nextval('public.catalog_items_id_seq'::regclass);


--
-- Name: checkouts id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.checkouts ALTER COLUMN id SET DEFAULT nextval('public.checkouts_id_seq'::regclass);


--
-- Name: collection_recovery_projects id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.collection_recovery_projects ALTER COLUMN id SET DEFAULT nextval('public.collection_recovery_projects_id_seq'::regclass);


--
-- Name: community_resource_hubs id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.community_resource_hubs ALTER COLUMN id SET DEFAULT nextval('public.community_resource_hubs_id_seq'::regclass);


--
-- Name: condition_changes id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.condition_changes ALTER COLUMN id SET DEFAULT nextval('public.condition_changes_id_seq'::regclass);


--
-- Name: consultation_attendees id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.consultation_attendees ALTER COLUMN id SET DEFAULT nextval('public.consultation_attendees_id_seq'::regclass);


--
-- Name: damaged_items id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.damaged_items ALTER COLUMN id SET DEFAULT nextval('public.damaged_items_id_seq'::regclass);


--
-- Name: data_sync_queue id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.data_sync_queue ALTER COLUMN id SET DEFAULT nextval('public.data_sync_queue_id_seq'::regclass);


--
-- Name: deleted_emails id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.deleted_emails ALTER COLUMN id SET DEFAULT nextval('public.deleted_emails_id_seq'::regclass);


--
-- Name: edi_invoices id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.edi_invoices ALTER COLUMN id SET DEFAULT nextval('public.edi_invoices_id_seq'::regclass);


--
-- Name: edi_order_responses id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.edi_order_responses ALTER COLUMN id SET DEFAULT nextval('public.edi_order_responses_id_seq'::regclass);


--
-- Name: edi_shipment_notices id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.edi_shipment_notices ALTER COLUMN id SET DEFAULT nextval('public.edi_shipment_notices_id_seq'::regclass);


--
-- Name: edi_transactions id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.edi_transactions ALTER COLUMN id SET DEFAULT nextval('public.edi_transactions_id_seq'::regclass);


--
-- Name: emergency_contact_cascades id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.emergency_contact_cascades ALTER COLUMN id SET DEFAULT nextval('public.emergency_contact_cascades_id_seq'::regclass);


--
-- Name: eod_security_checks id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.eod_security_checks ALTER COLUMN id SET DEFAULT nextval('public.eod_security_checks_id_seq'::regclass);


--
-- Name: eod_sessions id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.eod_sessions ALTER COLUMN id SET DEFAULT nextval('public.eod_sessions_id_seq'::regclass);


--
-- Name: eod_statistics id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.eod_statistics ALTER COLUMN id SET DEFAULT nextval('public.eod_statistics_id_seq'::regclass);


--
-- Name: eod_tasks id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.eod_tasks ALTER COLUMN id SET DEFAULT nextval('public.eod_tasks_id_seq'::regclass);


--
-- Name: eod_templates id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.eod_templates ALTER COLUMN id SET DEFAULT nextval('public.eod_templates_id_seq'::regclass);


--
-- Name: equipment id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.equipment ALTER COLUMN id SET DEFAULT nextval('public.equipment_id_seq'::regclass);


--
-- Name: equipment_agreements id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.equipment_agreements ALTER COLUMN id SET DEFAULT nextval('public.equipment_agreements_id_seq'::regclass);


--
-- Name: equipment_alerts id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.equipment_alerts ALTER COLUMN id SET DEFAULT nextval('public.equipment_alerts_id_seq'::regclass);


--
-- Name: equipment_checkouts id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.equipment_checkouts ALTER COLUMN id SET DEFAULT nextval('public.equipment_checkouts_id_seq'::regclass);


--
-- Name: equipment_condition_logs id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.equipment_condition_logs ALTER COLUMN id SET DEFAULT nextval('public.equipment_condition_logs_id_seq'::regclass);


--
-- Name: equipment_maintenance id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.equipment_maintenance ALTER COLUMN id SET DEFAULT nextval('public.equipment_maintenance_id_seq'::regclass);


--
-- Name: equipment_reservations id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.equipment_reservations ALTER COLUMN id SET DEFAULT nextval('public.equipment_reservations_id_seq'::regclass);


--
-- Name: event_registrations id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.event_registrations ALTER COLUMN id SET DEFAULT nextval('public.event_registrations_id_seq'::regclass);


--
-- Name: events id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.events ALTER COLUMN id SET DEFAULT nextval('public.events_id_seq'::regclass);


--
-- Name: failed_job_records id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.failed_job_records ALTER COLUMN id SET DEFAULT nextval('public.failed_job_records_id_seq'::regclass);


--
-- Name: family_challenge_registrations id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.family_challenge_registrations ALTER COLUMN id SET DEFAULT nextval('public.family_challenge_registrations_id_seq'::regclass);


--
-- Name: family_reading_challenges id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.family_reading_challenges ALTER COLUMN id SET DEFAULT nextval('public.family_reading_challenges_id_seq'::regclass);


--
-- Name: favorites id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.favorites ALTER COLUMN id SET DEFAULT nextval('public.favorites_id_seq'::regclass);


--
-- Name: fine_payment_history id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.fine_payment_history ALTER COLUMN id SET DEFAULT nextval('public.fine_payment_history_id_seq'::regclass);


--
-- Name: fine_policies id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.fine_policies ALTER COLUMN id SET DEFAULT nextval('public.fine_policies_id_seq'::regclass);


--
-- Name: fines id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.fines ALTER COLUMN id SET DEFAULT nextval('public.fines_id_seq'::regclass);


--
-- Name: funds id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.funds ALTER COLUMN id SET DEFAULT nextval('public.funds_id_seq'::regclass);


--
-- Name: holds id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.holds ALTER COLUMN id SET DEFAULT nextval('public.holds_id_seq'::regclass);


--
-- Name: insurance_documentations id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.insurance_documentations ALTER COLUMN id SET DEFAULT nextval('public.insurance_documentations_id_seq'::regclass);


--
-- Name: inventory_audits id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.inventory_audits ALTER COLUMN id SET DEFAULT nextval('public.inventory_audits_id_seq'::regclass);


--
-- Name: item_copies id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.item_copies ALTER COLUMN id SET DEFAULT nextval('public.item_copies_id_seq'::regclass);


--
-- Name: item_lifecycle_events id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.item_lifecycle_events ALTER COLUMN id SET DEFAULT nextval('public.item_lifecycle_events_id_seq'::regclass);


--
-- Name: job_alert_thresholds id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.job_alert_thresholds ALTER COLUMN id SET DEFAULT nextval('public.job_alert_thresholds_id_seq'::regclass);


--
-- Name: job_execution_logs id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.job_execution_logs ALTER COLUMN id SET DEFAULT nextval('public.job_execution_logs_id_seq'::regclass);


--
-- Name: librarian_consultation_slots id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.librarian_consultation_slots ALTER COLUMN id SET DEFAULT nextval('public.librarian_consultation_slots_id_seq'::regclass);


--
-- Name: list_items id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.list_items ALTER COLUMN id SET DEFAULT nextval('public.list_items_id_seq'::regclass);


--
-- Name: offline_modes id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.offline_modes ALTER COLUMN id SET DEFAULT nextval('public.offline_modes_id_seq'::regclass);


--
-- Name: operation_contact_cascades id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.operation_contact_cascades ALTER COLUMN id SET DEFAULT nextval('public.operation_contact_cascades_id_seq'::regclass);


--
-- Name: order_templates id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.order_templates ALTER COLUMN id SET DEFAULT nextval('public.order_templates_id_seq'::regclass);


--
-- Name: outreach_partners id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.outreach_partners ALTER COLUMN id SET DEFAULT nextval('public.outreach_partners_id_seq'::regclass);


--
-- Name: paper_backup_forms id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.paper_backup_forms ALTER COLUMN id SET DEFAULT nextval('public.paper_backup_forms_id_seq'::regclass);


--
-- Name: paper_backup_submissions id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.paper_backup_submissions ALTER COLUMN id SET DEFAULT nextval('public.paper_backup_submissions_id_seq'::regclass);


--
-- Name: password_history id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.password_history ALTER COLUMN id SET DEFAULT nextval('public.password_history_id_seq'::regclass);


--
-- Name: payment_plans id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.payment_plans ALTER COLUMN id SET DEFAULT nextval('public.payment_plans_id_seq'::regclass);


--
-- Name: permissions id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.permissions ALTER COLUMN id SET DEFAULT nextval('public.permissions_id_seq'::regclass);


--
-- Name: post_disaster_assessments id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.post_disaster_assessments ALTER COLUMN id SET DEFAULT nextval('public.post_disaster_assessments_id_seq'::regclass);


--
-- Name: program_registrations id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.program_registrations ALTER COLUMN id SET DEFAULT nextval('public.program_registrations_id_seq'::regclass);


--
-- Name: programs id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.programs ALTER COLUMN id SET DEFAULT nextval('public.programs_id_seq'::regclass);


--
-- Name: purchase_order_items id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.purchase_order_items ALTER COLUMN id SET DEFAULT nextval('public.purchase_order_items_id_seq'::regclass);


--
-- Name: purchase_orders id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.purchase_orders ALTER COLUMN id SET DEFAULT nextval('public.purchase_orders_id_seq'::regclass);


--
-- Name: reading_achievements id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.reading_achievements ALTER COLUMN id SET DEFAULT nextval('public.reading_achievements_id_seq'::regclass);


--
-- Name: reading_ambassador_certifications id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.reading_ambassador_certifications ALTER COLUMN id SET DEFAULT nextval('public.reading_ambassador_certifications_id_seq'::regclass);


--
-- Name: reading_lists id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.reading_lists ALTER COLUMN id SET DEFAULT nextval('public.reading_lists_id_seq'::regclass);


--
-- Name: reading_log_entries id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.reading_log_entries ALTER COLUMN id SET DEFAULT nextval('public.reading_log_entries_id_seq'::regclass);


--
-- Name: reading_programs id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.reading_programs ALTER COLUMN id SET DEFAULT nextval('public.reading_programs_id_seq'::regclass);


--
-- Name: reading_registrations id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.reading_registrations ALTER COLUMN id SET DEFAULT nextval('public.reading_registrations_id_seq'::regclass);


--
-- Name: refresh_tokens id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.refresh_tokens ALTER COLUMN id SET DEFAULT nextval('public.refresh_tokens_id_seq'::regclass);


--
-- Name: role_permissions id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.role_permissions ALTER COLUMN id SET DEFAULT nextval('public.role_permissions_id_seq'::regclass);


--
-- Name: role_settings id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.role_settings ALTER COLUMN id SET DEFAULT nextval('public.role_settings_id_seq'::regclass);


--
-- Name: room_equipment id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.room_equipment ALTER COLUMN id SET DEFAULT nextval('public.room_equipment_id_seq'::regclass);


--
-- Name: room_occupancy_sensors id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.room_occupancy_sensors ALTER COLUMN id SET DEFAULT nextval('public.room_occupancy_sensors_id_seq'::regclass);


--
-- Name: room_prep_notes id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.room_prep_notes ALTER COLUMN id SET DEFAULT nextval('public.room_prep_notes_id_seq'::regclass);


--
-- Name: room_queues id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.room_queues ALTER COLUMN id SET DEFAULT nextval('public.room_queues_id_seq'::regclass);


--
-- Name: room_reservations id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.room_reservations ALTER COLUMN id SET DEFAULT nextval('public.room_reservations_id_seq'::regclass);


--
-- Name: room_usage_stats id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.room_usage_stats ALTER COLUMN id SET DEFAULT nextval('public.room_usage_stats_id_seq'::regclass);


--
-- Name: room_waitlist id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.room_waitlist ALTER COLUMN id SET DEFAULT nextval('public.room_waitlist_id_seq'::regclass);


--
-- Name: rooms id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.rooms ALTER COLUMN id SET DEFAULT nextval('public.rooms_id_seq'::regclass);


--
-- Name: school_badges id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.school_badges ALTER COLUMN id SET DEFAULT nextval('public.school_badges_id_seq'::regclass);


--
-- Name: school_badges_earned id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.school_badges_earned ALTER COLUMN id SET DEFAULT nextval('public.school_badges_earned_id_seq'::regclass);


--
-- Name: selection_list_items id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.selection_list_items ALTER COLUMN id SET DEFAULT nextval('public.selection_list_items_id_seq'::regclass);


--
-- Name: service_continuity_priorities id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.service_continuity_priorities ALTER COLUMN id SET DEFAULT nextval('public.service_continuity_priorities_id_seq'::regclass);


--
-- Name: shared_reading_list_items id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.shared_reading_list_items ALTER COLUMN id SET DEFAULT nextval('public.shared_reading_list_items_id_seq'::regclass);


--
-- Name: shared_reading_lists id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.shared_reading_lists ALTER COLUMN id SET DEFAULT nextval('public.shared_reading_lists_id_seq'::regclass);


--
-- Name: system_health_metrics id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.system_health_metrics ALTER COLUMN id SET DEFAULT nextval('public.system_health_metrics_id_seq'::regclass);


--
-- Name: system_status_logs id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.system_status_logs ALTER COLUMN id SET DEFAULT nextval('public.system_status_logs_id_seq'::regclass);


--
-- Name: take_home_reading_bundles id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.take_home_reading_bundles ALTER COLUMN id SET DEFAULT nextval('public.take_home_reading_bundles_id_seq'::regclass);


--
-- Name: teacher_training_modules id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.teacher_training_modules ALTER COLUMN id SET DEFAULT nextval('public.teacher_training_modules_id_seq'::regclass);


--
-- Name: training_completions id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.training_completions ALTER COLUMN id SET DEFAULT nextval('public.training_completions_id_seq'::regclass);


--
-- Name: users id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.users ALTER COLUMN id SET DEFAULT nextval('public.users_id_seq'::regclass);


--
-- Name: vendor_edi_profiles id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.vendor_edi_profiles ALTER COLUMN id SET DEFAULT nextval('public.vendor_edi_profiles_id_seq'::regclass);


--
-- Name: vendors id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.vendors ALTER COLUMN id SET DEFAULT nextval('public.vendors_id_seq'::regclass);


--
-- Name: weeding_candidates id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.weeding_candidates ALTER COLUMN id SET DEFAULT nextval('public.weeding_candidates_id_seq'::regclass);


--
-- Data for Name: alembic_version; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.alembic_version (version_num) FROM stdin;
004_create_program_tables
\.


--
-- Data for Name: apscheduler_jobs; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.apscheduler_jobs (id, next_run_time, job_state, created_at, updated_at) FROM stdin;
certificate_expiration_check	1771223400	\\x80059551040000000000007d94288c0776657273696f6e944b018c026964948c1c63657274696669636174655f65787069726174696f6e5f636865636b948c0466756e63948c3e6170702e73657276696365732e7363686564756c6572732e6d6973635f6a6f62733a636865636b5f63657274696669636174655f65787069726174696f6e948c0774726967676572948c1961707363686564756c65722e74726967676572732e63726f6e948c0b43726f6e547269676765729493942981947d942868014b028c0874696d657a6f6e65948c086275696c74696e73948c07676574617474729493948c087a6f6e65696e666f948c085a6f6e65496e666f9493948c095f756e7069636b6c6594869452948c074574632f555443944b01869452948c0a73746172745f64617465944e8c08656e645f64617465944e8c066669656c6473945d94288c2061707363686564756c65722e74726967676572732e63726f6e2e6669656c6473948c09426173654669656c649493942981947d94288c046e616d65948c0479656172948c0a69735f64656661756c7494888c0b65787072657373696f6e73945d948c2561707363686564756c65722e74726967676572732e63726f6e2e65787072657373696f6e73948c0d416c6c45787072657373696f6e9493942981947d948c0473746570944e7362617562681d8c0a4d6f6e74684669656c649493942981947d942868228c056d6f6e74689468248868255d9468292981947d94682c4e7362617562681d8c0f4461794f664d6f6e74684669656c649493942981947d942868228c036461799468248868255d9468292981947d94682c4e7362617562681d8c095765656b4669656c649493942981947d942868228c047765656b9468248868255d9468292981947d94682c4e7362617562681d8c0e4461794f665765656b4669656c649493942981947d942868228c0b6461795f6f665f7765656b9468248868255d9468292981947d94682c4e7362617562681f2981947d942868228c04686f75729468248968255d9468278c0f52616e676545787072657373696f6e9493942981947d9428682c4e8c056669727374944b068c046c617374944b067562617562681f2981947d942868228c066d696e7574659468248968255d9468522981947d9428682c4e68554b1e68564b1e7562617562681f2981947d942868228c067365636f6e649468248868255d9468522981947d9428682c4e68554b0068564b007562617562658c066a6974746572944e75628c086578656375746f72948c0764656661756c74948c046172677394298c066b7761726773947d9468228c2053534c2043657274696669636174652045787069726174696f6e20436865636b948c126d6973666972655f67726163655f74696d65944d100e8c08636f616c6573636594888c0d6d61785f696e7374616e636573944b018c0d6e6578745f72756e5f74696d65948c086461746574696d65948c086461746574696d65949394430a07ea0210061e0000000094681886945294752e	2026-02-14 09:33:37.143263+00	2026-02-14 09:33:37.148131+00
cache_refresh	1771173000	\\x80059517040000000000007d94288c0776657273696f6e944b018c026964948c0d63616368655f72656672657368948c0466756e63948c376170702e73657276696365732e7363686564756c6572732e6d61696e74656e616e63655f6a6f62733a726566726573685f636163686573948c0774726967676572948c1961707363686564756c65722e74726967676572732e63726f6e948c0b43726f6e547269676765729493942981947d942868014b028c0874696d657a6f6e65948c086275696c74696e73948c07676574617474729493948c087a6f6e65696e666f948c085a6f6e65496e666f9493948c095f756e7069636b6c6594869452948c074574632f555443944b01869452948c0a73746172745f64617465944e8c08656e645f64617465944e8c066669656c6473945d94288c2061707363686564756c65722e74726967676572732e63726f6e2e6669656c6473948c09426173654669656c649493942981947d94288c046e616d65948c0479656172948c0a69735f64656661756c7494888c0b65787072657373696f6e73945d948c2561707363686564756c65722e74726967676572732e63726f6e2e65787072657373696f6e73948c0d416c6c45787072657373696f6e9493942981947d948c0473746570944e7362617562681d8c0a4d6f6e74684669656c649493942981947d942868228c056d6f6e74689468248868255d9468292981947d94682c4e7362617562681d8c0f4461794f664d6f6e74684669656c649493942981947d942868228c036461799468248868255d9468292981947d94682c4e7362617562681d8c095765656b4669656c649493942981947d942868228c047765656b9468248868255d9468292981947d94682c4e7362617562681d8c0e4461794f665765656b4669656c649493942981947d942868228c0b6461795f6f665f7765656b9468248868255d9468292981947d94682c4e7362617562681f2981947d942868228c04686f75729468248868255d9468292981947d94682c4e7362617562681f2981947d942868228c066d696e7574659468248968255d9468292981947d94682c4b1e7362617562681f2981947d942868228c067365636f6e649468248868255d9468278c0f52616e676545787072657373696f6e9493942981947d9428682c4e8c056669727374944b008c046c617374944b007562617562658c066a6974746572944e75628c086578656375746f72948c0764656661756c74948c046172677394298c066b7761726773947d9468228c0d43616368652052656672657368948c126d6973666972655f67726163655f74696d65944d2c018c08636f616c6573636594888c0d6d61785f696e7374616e636573944b018c0d6e6578745f72756e5f74696d65948c086461746574696d65948c086461746574696d65949394430a07ea020f101e0000000094681886945294752e	2026-02-14 09:33:37.143263+00	2026-02-14 09:33:37.148131+00
tech-booking-auto-handouts	1771178400	\\x8005953e040000000000007d94288c0776657273696f6e944b018c026964948c1a746563682d626f6f6b696e672d6175746f2d68616e646f757473948c0466756e63948c366170702e73657276696365732e746563685f626f6f6b696e675f7363686564756c65723a73656e645f6175746f5f68616e646f757473948c0774726967676572948c1961707363686564756c65722e74726967676572732e63726f6e948c0b43726f6e547269676765729493942981947d942868014b028c0874696d657a6f6e65948c086275696c74696e73948c07676574617474729493948c087a6f6e65696e666f948c085a6f6e65496e666f9493948c095f756e7069636b6c6594869452948c074574632f555443944b01869452948c0a73746172745f64617465944e8c08656e645f64617465944e8c066669656c6473945d94288c2061707363686564756c65722e74726967676572732e63726f6e2e6669656c6473948c09426173654669656c649493942981947d94288c046e616d65948c0479656172948c0a69735f64656661756c7494888c0b65787072657373696f6e73945d948c2561707363686564756c65722e74726967676572732e63726f6e2e65787072657373696f6e73948c0d416c6c45787072657373696f6e9493942981947d948c0473746570944e7362617562681d8c0a4d6f6e74684669656c649493942981947d942868228c056d6f6e74689468248868255d9468292981947d94682c4e7362617562681d8c0f4461794f664d6f6e74684669656c649493942981947d942868228c036461799468248868255d9468292981947d94682c4e7362617562681d8c095765656b4669656c649493942981947d942868228c047765656b9468248868255d9468292981947d94682c4e7362617562681d8c0e4461794f665765656b4669656c649493942981947d942868228c0b6461795f6f665f7765656b9468248868255d9468292981947d94682c4e7362617562681f2981947d942868228c04686f75729468248968255d9468292981947d94682c4b027362617562681f2981947d942868228c066d696e7574659468248968255d9468278c0f52616e676545787072657373696f6e9493942981947d9428682c4e8c056669727374944b008c046c617374944b007562617562681f2981947d942868228c067365636f6e649468248868255d9468582981947d9428682c4e685b4b00685c4b007562617562658c066a6974746572944e75628c086578656375746f72948c0764656661756c74948c046172677394298c066b7761726773947d9468228c1f53656e64205465636820426f6f6b696e67204175746f2048616e646f757473948c126d6973666972655f67726163655f74696d65944d100e8c08636f616c6573636594888c0d6d61785f696e7374616e636573944b018c0d6e6578745f72756e5f74696d65948c086461746574696d65948c086461746574696d65949394430a07ea020f12000000000094681886945294752e	2026-02-14 09:33:37.143263+00	2026-02-14 09:33:37.148131+00
failed_job_retries	1771173000	\\x80059536040000000000007d94288c0776657273696f6e944b018c026964948c126661696c65645f6a6f625f72657472696573948c0466756e63948c436170702e73657276696365732e7363686564756c6572732e6d61696e74656e616e63655f6a6f62733a70726f636573735f6661696c65645f6a6f625f72657472696573948c0774726967676572948c1961707363686564756c65722e74726967676572732e63726f6e948c0b43726f6e547269676765729493942981947d942868014b028c0874696d657a6f6e65948c086275696c74696e73948c07676574617474729493948c087a6f6e65696e666f948c085a6f6e65496e666f9493948c095f756e7069636b6c6594869452948c074574632f555443944b01869452948c0a73746172745f64617465944e8c08656e645f64617465944e8c066669656c6473945d94288c2061707363686564756c65722e74726967676572732e63726f6e2e6669656c6473948c09426173654669656c649493942981947d94288c046e616d65948c0479656172948c0a69735f64656661756c7494888c0b65787072657373696f6e73945d948c2561707363686564756c65722e74726967676572732e63726f6e2e65787072657373696f6e73948c0d416c6c45787072657373696f6e9493942981947d948c0473746570944e7362617562681d8c0a4d6f6e74684669656c649493942981947d942868228c056d6f6e74689468248868255d9468292981947d94682c4e7362617562681d8c0f4461794f664d6f6e74684669656c649493942981947d942868228c036461799468248868255d9468292981947d94682c4e7362617562681d8c095765656b4669656c649493942981947d942868228c047765656b9468248868255d9468292981947d94682c4e7362617562681d8c0e4461794f665765656b4669656c649493942981947d942868228c0b6461795f6f665f7765656b9468248868255d9468292981947d94682c4e7362617562681f2981947d942868228c04686f75729468248868255d9468292981947d94682c4e7362617562681f2981947d942868228c066d696e7574659468248968255d9468292981947d94682c4b0a7362617562681f2981947d942868228c067365636f6e649468248868255d9468278c0f52616e676545787072657373696f6e9493942981947d9428682c4e8c056669727374944b008c046c617374944b007562617562658c066a6974746572944e75628c086578656375746f72948c0764656661756c74948c046172677394298c066b7761726773947d9468228c1b4661696c6564204a6f622052657472792050726f63657373696e67948c126d6973666972655f67726163655f74696d65944d58028c08636f616c6573636594888c0d6d61785f696e7374616e636573944b018c0d6e6578745f72756e5f74696d65948c086461746574696d65948c086461746574696d65949394430a07ea020f101e0000000094681886945294752e	2026-02-14 09:33:37.143263+00	2026-02-14 09:33:37.148131+00
eod_auto_logout_processing	1771172700	\\x80059539040000000000007d94288c0776657273696f6e944b018c026964948c1a656f645f6175746f5f6c6f676f75745f70726f63657373696e67948c0466756e63948c3a6170702e73657276696365732e7363686564756c6572732e6d6973635f6a6f62733a70726f636573735f656f645f6175746f5f6c6f676f757473948c0774726967676572948c1961707363686564756c65722e74726967676572732e63726f6e948c0b43726f6e547269676765729493942981947d942868014b028c0874696d657a6f6e65948c086275696c74696e73948c07676574617474729493948c087a6f6e65696e666f948c085a6f6e65496e666f9493948c095f756e7069636b6c6594869452948c074574632f555443944b01869452948c0a73746172745f64617465944e8c08656e645f64617465944e8c066669656c6473945d94288c2061707363686564756c65722e74726967676572732e63726f6e2e6669656c6473948c09426173654669656c649493942981947d94288c046e616d65948c0479656172948c0a69735f64656661756c7494888c0b65787072657373696f6e73945d948c2561707363686564756c65722e74726967676572732e63726f6e2e65787072657373696f6e73948c0d416c6c45787072657373696f6e9493942981947d948c0473746570944e7362617562681d8c0a4d6f6e74684669656c649493942981947d942868228c056d6f6e74689468248868255d9468292981947d94682c4e7362617562681d8c0f4461794f664d6f6e74684669656c649493942981947d942868228c036461799468248868255d9468292981947d94682c4e7362617562681d8c095765656b4669656c649493942981947d942868228c047765656b9468248868255d9468292981947d94682c4e7362617562681d8c0e4461794f665765656b4669656c649493942981947d942868228c0b6461795f6f665f7765656b9468248868255d9468292981947d94682c4e7362617562681f2981947d942868228c04686f75729468248868255d9468292981947d94682c4e7362617562681f2981947d942868228c066d696e7574659468248968255d9468292981947d94682c4e7362617562681f2981947d942868228c067365636f6e649468248868255d9468278c0f52616e676545787072657373696f6e9493942981947d9428682c4e8c056669727374944b008c046c617374944b007562617562658c066a6974746572944e75628c086578656375746f72948c0764656661756c74948c046172677394298c066b7761726773947d9468228c21456e642d6f662d446179204175746f2d4c6f676f75742050726f63657373696e67948c126d6973666972655f67726163655f74696d65944b3c8c08636f616c6573636594888c0d6d61785f696e7374616e636573944b018c0d6e6578745f72756e5f74696d65948c086461746574696d65948c086461746574696d65949394430a07ea020f10190000000094681886945294752e	2026-02-14 09:33:37.143263+00	2026-02-14 09:33:37.148131+00
compliance_escalation_check	1771232400	\\x80059562040000000000007d94288c0776657273696f6e944b018c026964948c1b636f6d706c69616e63655f657363616c6174696f6e5f636865636b948c0466756e63948c4c6170702e73657276696365732e636f6d706c69616e63655f646561646c696e655f7363686564756c65723a657363616c6174655f6f7665726475655f636f6d706c69616e63655f6974656d73948c0774726967676572948c1961707363686564756c65722e74726967676572732e63726f6e948c0b43726f6e547269676765729493942981947d942868014b028c0874696d657a6f6e65948c086275696c74696e73948c07676574617474729493948c087a6f6e65696e666f948c085a6f6e65496e666f9493948c095f756e7069636b6c6594869452948c074574632f555443944b01869452948c0a73746172745f64617465944e8c08656e645f64617465944e8c066669656c6473945d94288c2061707363686564756c65722e74726967676572732e63726f6e2e6669656c6473948c09426173654669656c649493942981947d94288c046e616d65948c0479656172948c0a69735f64656661756c7494888c0b65787072657373696f6e73945d948c2561707363686564756c65722e74726967676572732e63726f6e2e65787072657373696f6e73948c0d416c6c45787072657373696f6e9493942981947d948c0473746570944e7362617562681d8c0a4d6f6e74684669656c649493942981947d942868228c056d6f6e74689468248868255d9468292981947d94682c4e7362617562681d8c0f4461794f664d6f6e74684669656c649493942981947d942868228c036461799468248868255d9468292981947d94682c4e7362617562681d8c095765656b4669656c649493942981947d942868228c047765656b9468248868255d9468292981947d94682c4e7362617562681d8c0e4461794f665765656b4669656c649493942981947d942868228c0b6461795f6f665f7765656b9468248968255d9468278c0f52616e676545787072657373696f6e9493942981947d9428682c4e8c056669727374944b008c046c617374944b007562617562681f2981947d942868228c04686f75729468248968255d94684c2981947d9428682c4e684f4b0968504b097562617562681f2981947d942868228c066d696e7574659468248968255d94684c2981947d9428682c4e684f4b0068504b007562617562681f2981947d942868228c067365636f6e649468248868255d94684c2981947d9428682c4e684f4b0068504b007562617562658c066a6974746572944e75628c086578656375746f72948c0764656661756c74948c046172677394298c066b7761726773947d9468228c1b436f6d706c69616e636520457363616c6174696f6e20436865636b948c126d6973666972655f67726163655f74696d65944d100e8c08636f616c6573636594888c0d6d61785f696e7374616e636573944b018c0d6e6578745f72756e5f74696d65948c086461746574696d65948c086461746574696d65949394430a07ea021009000000000094681886945294752e	2026-02-14 09:33:37.143263+00	2026-02-14 09:33:37.148131+00
tech-booking-reminders	1771174800	\\x8005953e040000000000007d94288c0776657273696f6e944b018c026964948c16746563682d626f6f6b696e672d72656d696e64657273948c0466756e63948c3f6170702e73657276696365732e746563685f626f6f6b696e675f7363686564756c65723a73656e645f746563685f626f6f6b696e675f72656d696e64657273948c0774726967676572948c1961707363686564756c65722e74726967676572732e63726f6e948c0b43726f6e547269676765729493942981947d942868014b028c0874696d657a6f6e65948c086275696c74696e73948c07676574617474729493948c087a6f6e65696e666f948c085a6f6e65496e666f9493948c095f756e7069636b6c6594869452948c074574632f555443944b01869452948c0a73746172745f64617465944e8c08656e645f64617465944e8c066669656c6473945d94288c2061707363686564756c65722e74726967676572732e63726f6e2e6669656c6473948c09426173654669656c649493942981947d94288c046e616d65948c0479656172948c0a69735f64656661756c7494888c0b65787072657373696f6e73945d948c2561707363686564756c65722e74726967676572732e63726f6e2e65787072657373696f6e73948c0d416c6c45787072657373696f6e9493942981947d948c0473746570944e7362617562681d8c0a4d6f6e74684669656c649493942981947d942868228c056d6f6e74689468248868255d9468292981947d94682c4e7362617562681d8c0f4461794f664d6f6e74684669656c649493942981947d942868228c036461799468248868255d9468292981947d94682c4e7362617562681d8c095765656b4669656c649493942981947d942868228c047765656b9468248868255d9468292981947d94682c4e7362617562681d8c0e4461794f665765656b4669656c649493942981947d942868228c0b6461795f6f665f7765656b9468248868255d9468292981947d94682c4e7362617562681f2981947d942868228c04686f75729468248868255d9468292981947d94682c4e7362617562681f2981947d942868228c066d696e7574659468248968255d9468278c0f52616e676545787072657373696f6e9493942981947d9428682c4e8c056669727374944b008c046c617374944b007562617562681f2981947d942868228c067365636f6e649468248868255d9468582981947d9428682c4e685b4b00685c4b007562617562658c066a6974746572944e75628c086578656375746f72948c0764656661756c74948c046172677394298c066b7761726773947d9468228c1b53656e64205465636820426f6f6b696e672052656d696e64657273948c126d6973666972655f67726163655f74696d65944d100e8c08636f616c6573636594888c0d6d61785f696e7374616e636573944b018c0d6e6578745f72756e5f74696d65948c086461746574696d65948c086461746574696d65949394430a07ea020f11000000000094681886945294752e	2026-02-14 09:33:37.143263+00	2026-02-14 09:33:37.148131+00
room_reservation_completion	1771173000	\\x80059538040000000000007d94288c0776657273696f6e944b018c026964948c1b726f6f6d5f7265736572766174696f6e5f636f6d706c6574696f6e948c0466756e63948c3c6170702e73657276696365732e7363686564756c6572732e726f6f6d5f6a6f62733a636f6d706c6574655f726f6f6d5f7265736572766174696f6e73948c0774726967676572948c1961707363686564756c65722e74726967676572732e63726f6e948c0b43726f6e547269676765729493942981947d942868014b028c0874696d657a6f6e65948c086275696c74696e73948c07676574617474729493948c087a6f6e65696e666f948c085a6f6e65496e666f9493948c095f756e7069636b6c6594869452948c074574632f555443944b01869452948c0a73746172745f64617465944e8c08656e645f64617465944e8c066669656c6473945d94288c2061707363686564756c65722e74726967676572732e63726f6e2e6669656c6473948c09426173654669656c649493942981947d94288c046e616d65948c0479656172948c0a69735f64656661756c7494888c0b65787072657373696f6e73945d948c2561707363686564756c65722e74726967676572732e63726f6e2e65787072657373696f6e73948c0d416c6c45787072657373696f6e9493942981947d948c0473746570944e7362617562681d8c0a4d6f6e74684669656c649493942981947d942868228c056d6f6e74689468248868255d9468292981947d94682c4e7362617562681d8c0f4461794f664d6f6e74684669656c649493942981947d942868228c036461799468248868255d9468292981947d94682c4e7362617562681d8c095765656b4669656c649493942981947d942868228c047765656b9468248868255d9468292981947d94682c4e7362617562681d8c0e4461794f665765656b4669656c649493942981947d942868228c0b6461795f6f665f7765656b9468248868255d9468292981947d94682c4e7362617562681f2981947d942868228c04686f75729468248868255d9468292981947d94682c4e7362617562681f2981947d942868228c066d696e7574659468248968255d9468292981947d94682c4b0f7362617562681f2981947d942868228c067365636f6e649468248868255d9468278c0f52616e676545787072657373696f6e9493942981947d9428682c4e8c056669727374944b008c046c617374944b007562617562658c066a6974746572944e75628c086578656375746f72948c0764656661756c74948c046172677394298c066b7761726773947d9468228c1b526f6f6d205265736572766174696f6e20436f6d706c6574696f6e948c126d6973666972655f67726163655f74696d65944d58028c08636f616c6573636594888c0d6d61785f696e7374616e636573944b018c0d6e6578745f72756e5f74696d65948c086461746574696d65948c086461746574696d65949394430a07ea020f101e0000000094681886945294752e	2026-02-14 09:33:37.143263+00	2026-02-14 09:33:37.148131+00
expired_suspension_processing	1771173000	\\x80059551040000000000007d94288c0776657273696f6e944b018c026964948c1d657870697265645f73757370656e73696f6e5f70726f63657373696e67948c0466756e63948c496170702e73657276696365732e7363686564756c6572732e706174726f6e5f6c6966656379636c655f6a6f62733a70726f636573735f657870697265645f73757370656e73696f6e73948c0774726967676572948c1961707363686564756c65722e74726967676572732e63726f6e948c0b43726f6e547269676765729493942981947d942868014b028c0874696d657a6f6e65948c086275696c74696e73948c07676574617474729493948c087a6f6e65696e666f948c085a6f6e65496e666f9493948c095f756e7069636b6c6594869452948c074574632f555443944b01869452948c0a73746172745f64617465944e8c08656e645f64617465944e8c066669656c6473945d94288c2061707363686564756c65722e74726967676572732e63726f6e2e6669656c6473948c09426173654669656c649493942981947d94288c046e616d65948c0479656172948c0a69735f64656661756c7494888c0b65787072657373696f6e73945d948c2561707363686564756c65722e74726967676572732e63726f6e2e65787072657373696f6e73948c0d416c6c45787072657373696f6e9493942981947d948c0473746570944e7362617562681d8c0a4d6f6e74684669656c649493942981947d942868228c056d6f6e74689468248868255d9468292981947d94682c4e7362617562681d8c0f4461794f664d6f6e74684669656c649493942981947d942868228c036461799468248868255d9468292981947d94682c4e7362617562681d8c095765656b4669656c649493942981947d942868228c047765656b9468248868255d9468292981947d94682c4e7362617562681d8c0e4461794f665765656b4669656c649493942981947d942868228c0b6461795f6f665f7765656b9468248868255d9468292981947d94682c4e7362617562681f2981947d942868228c04686f75729468248868255d9468292981947d94682c4e7362617562681f2981947d942868228c066d696e7574659468248968255d9468278c0f52616e676545787072657373696f6e9493942981947d9428682c4e8c056669727374944b1e8c046c617374944b1e7562617562681f2981947d942868228c067365636f6e649468248868255d9468582981947d9428682c4e685b4b00685c4b007562617562658c066a6974746572944e75628c086578656375746f72948c0764656661756c74948c046172677394298c066b7761726773947d9468228c1d457870697265642053757370656e73696f6e2050726f63657373696e67948c126d6973666972655f67726163655f74696d65944d08078c08636f616c6573636594888c0d6d61785f696e7374616e636573944b018c0d6e6578745f72756e5f74696d65948c086461746574696d65948c086461746574696d65949394430a07ea020f101e0000000094681886945294752e	2026-02-14 09:33:37.143263+00	2026-02-14 09:33:37.148131+00
smart_automated_communications	1771232400	\\x80059567040000000000007d94288c0776657273696f6e944b018c026964948c1e736d6172745f6175746f6d617465645f636f6d6d756e69636174696f6e73948c0466756e63948c4d6170702e73657276696365732e7363686564756c6572732e6e6f74696669636174696f6e5f6a6f62733a73656e645f736d6172745f6175746f6d617465645f636f6d6d756e69636174696f6e73948c0774726967676572948c1961707363686564756c65722e74726967676572732e63726f6e948c0b43726f6e547269676765729493942981947d942868014b028c0874696d657a6f6e65948c086275696c74696e73948c07676574617474729493948c087a6f6e65696e666f948c085a6f6e65496e666f9493948c095f756e7069636b6c6594869452948c074574632f555443944b01869452948c0a73746172745f64617465944e8c08656e645f64617465944e8c066669656c6473945d94288c2061707363686564756c65722e74726967676572732e63726f6e2e6669656c6473948c09426173654669656c649493942981947d94288c046e616d65948c0479656172948c0a69735f64656661756c7494888c0b65787072657373696f6e73945d948c2561707363686564756c65722e74726967676572732e63726f6e2e65787072657373696f6e73948c0d416c6c45787072657373696f6e9493942981947d948c0473746570944e7362617562681d8c0a4d6f6e74684669656c649493942981947d942868228c056d6f6e74689468248868255d9468292981947d94682c4e7362617562681d8c0f4461794f664d6f6e74684669656c649493942981947d942868228c036461799468248868255d9468292981947d94682c4e7362617562681d8c095765656b4669656c649493942981947d942868228c047765656b9468248868255d9468292981947d94682c4e7362617562681d8c0e4461794f665765656b4669656c649493942981947d942868228c0b6461795f6f665f7765656b9468248868255d9468292981947d94682c4e7362617562681f2981947d942868228c04686f75729468248968255d9468278c0f52616e676545787072657373696f6e9493942981947d9428682c4e8c056669727374944b098c046c617374944b097562617562681f2981947d942868228c066d696e7574659468248968255d9468522981947d9428682c4e68554b0068564b007562617562681f2981947d942868228c067365636f6e649468248868255d9468522981947d9428682c4e68554b0068564b007562617562658c066a6974746572944e75628c086578656375746f72948c0764656661756c74948c046172677394298c066b7761726773947d9468228c25536d617274204175746f6d6174656420506174726f6e20436f6d6d756e69636174696f6e73948c126d6973666972655f67726163655f74696d65944d100e8c08636f616c6573636594888c0d6d61785f696e7374616e636573944b018c0d6e6578745f72756e5f74696d65948c086461746574696d65948c086461746574696d65949394430a07ea021009000000000094681886945294752e	2026-02-14 09:33:37.143263+00	2026-02-14 09:33:37.148131+00
daily_fine_calculation	1771207200	\\x80059551040000000000007d94288c0776657273696f6e944b018c026964948c166461696c795f66696e655f63616c63756c6174696f6e948c0466756e63948c466170702e73657276696365732e7363686564756c6572732e63697263756c6174696f6e5f6a6f62733a63616c63756c6174655f6461696c795f6f7665726475655f66696e6573948c0774726967676572948c1961707363686564756c65722e74726967676572732e63726f6e948c0b43726f6e547269676765729493942981947d942868014b028c0874696d657a6f6e65948c086275696c74696e73948c07676574617474729493948c087a6f6e65696e666f948c085a6f6e65496e666f9493948c095f756e7069636b6c6594869452948c074574632f555443944b01869452948c0a73746172745f64617465944e8c08656e645f64617465944e8c066669656c6473945d94288c2061707363686564756c65722e74726967676572732e63726f6e2e6669656c6473948c09426173654669656c649493942981947d94288c046e616d65948c0479656172948c0a69735f64656661756c7494888c0b65787072657373696f6e73945d948c2561707363686564756c65722e74726967676572732e63726f6e2e65787072657373696f6e73948c0d416c6c45787072657373696f6e9493942981947d948c0473746570944e7362617562681d8c0a4d6f6e74684669656c649493942981947d942868228c056d6f6e74689468248868255d9468292981947d94682c4e7362617562681d8c0f4461794f664d6f6e74684669656c649493942981947d942868228c036461799468248868255d9468292981947d94682c4e7362617562681d8c095765656b4669656c649493942981947d942868228c047765656b9468248868255d9468292981947d94682c4e7362617562681d8c0e4461794f665765656b4669656c649493942981947d942868228c0b6461795f6f665f7765656b9468248868255d9468292981947d94682c4e7362617562681f2981947d942868228c04686f75729468248968255d9468278c0f52616e676545787072657373696f6e9493942981947d9428682c4e8c056669727374944b028c046c617374944b027562617562681f2981947d942868228c066d696e7574659468248968255d9468522981947d9428682c4e68554b0068564b007562617562681f2981947d942868228c067365636f6e649468248868255d9468522981947d9428682c4e68554b0068564b007562617562658c066a6974746572944e75628c086578656375746f72948c0764656661756c74948c046172677394298c066b7761726773947d9468228c1e4461696c79204f7665726475652046696e652043616c63756c6174696f6e948c126d6973666972655f67726163655f74696d65944d100e8c08636f616c6573636594888c0d6d61785f696e7374616e636573944b018c0d6e6578745f72756e5f74696d65948c086461746574696d65948c086461746574696d65949394430a07ea021002000000000094681886945294752e	2026-02-14 09:33:37.143263+00	2026-02-14 09:33:37.148131+00
hourly_hold_expiration	1771174800	\\x80059539040000000000007d94288c0776657273696f6e944b018c026964948c16686f75726c795f686f6c645f65787069726174696f6e948c0466756e63948c396170702e73657276696365732e7363686564756c6572732e63697263756c6174696f6e5f6a6f62733a6578706972655f6f6c645f686f6c6473948c0774726967676572948c1961707363686564756c65722e74726967676572732e63726f6e948c0b43726f6e547269676765729493942981947d942868014b028c0874696d657a6f6e65948c086275696c74696e73948c07676574617474729493948c087a6f6e65696e666f948c085a6f6e65496e666f9493948c095f756e7069636b6c6594869452948c074574632f555443944b01869452948c0a73746172745f64617465944e8c08656e645f64617465944e8c066669656c6473945d94288c2061707363686564756c65722e74726967676572732e63726f6e2e6669656c6473948c09426173654669656c649493942981947d94288c046e616d65948c0479656172948c0a69735f64656661756c7494888c0b65787072657373696f6e73945d948c2561707363686564756c65722e74726967676572732e63726f6e2e65787072657373696f6e73948c0d416c6c45787072657373696f6e9493942981947d948c0473746570944e7362617562681d8c0a4d6f6e74684669656c649493942981947d942868228c056d6f6e74689468248868255d9468292981947d94682c4e7362617562681d8c0f4461794f664d6f6e74684669656c649493942981947d942868228c036461799468248868255d9468292981947d94682c4e7362617562681d8c095765656b4669656c649493942981947d942868228c047765656b9468248868255d9468292981947d94682c4e7362617562681d8c0e4461794f665765656b4669656c649493942981947d942868228c0b6461795f6f665f7765656b9468248868255d9468292981947d94682c4e7362617562681f2981947d942868228c04686f75729468248868255d9468292981947d94682c4e7362617562681f2981947d942868228c066d696e7574659468248968255d9468278c0f52616e676545787072657373696f6e9493942981947d9428682c4e8c056669727374944b008c046c617374944b007562617562681f2981947d942868228c067365636f6e649468248868255d9468582981947d9428682c4e685b4b00685c4b007562617562658c066a6974746572944e75628c086578656375746f72948c0764656661756c74948c046172677394298c066b7761726773947d9468228c1c486f75726c7920486f6c642045787069726174696f6e20436865636b948c126d6973666972655f67726163655f74696d65944d08078c08636f616c6573636594888c0d6d61785f696e7374616e636573944b018c0d6e6578745f72756e5f74696d65948c086461746574696d65948c086461746574696d65949394430a07ea020f11000000000094681886945294752e	2026-02-14 09:33:37.143263+00	2026-02-14 09:33:37.148131+00
outreach_expired_cards	1771219800	\\x80059571040000000000007d94288c0776657273696f6e944b018c026964948c166f757472656163685f657870697265645f6361726473948c0466756e63948c556170702e73657276696365732e7363686564756c6572732e706174726f6e5f6c6966656379636c655f6a6f62733a70726f636573735f657870697265645f696e737469747574696f6e616c5f63617264735f6a6f62948c0774726967676572948c1961707363686564756c65722e74726967676572732e63726f6e948c0b43726f6e547269676765729493942981947d942868014b028c0874696d657a6f6e65948c086275696c74696e73948c07676574617474729493948c087a6f6e65696e666f948c085a6f6e65496e666f9493948c095f756e7069636b6c6594869452948c074574632f555443944b01869452948c0a73746172745f64617465944e8c08656e645f64617465944e8c066669656c6473945d94288c2061707363686564756c65722e74726967676572732e63726f6e2e6669656c6473948c09426173654669656c649493942981947d94288c046e616d65948c0479656172948c0a69735f64656661756c7494888c0b65787072657373696f6e73945d948c2561707363686564756c65722e74726967676572732e63726f6e2e65787072657373696f6e73948c0d416c6c45787072657373696f6e9493942981947d948c0473746570944e7362617562681d8c0a4d6f6e74684669656c649493942981947d942868228c056d6f6e74689468248868255d9468292981947d94682c4e7362617562681d8c0f4461794f664d6f6e74684669656c649493942981947d942868228c036461799468248868255d9468292981947d94682c4e7362617562681d8c095765656b4669656c649493942981947d942868228c047765656b9468248868255d9468292981947d94682c4e7362617562681d8c0e4461794f665765656b4669656c649493942981947d942868228c0b6461795f6f665f7765656b9468248868255d9468292981947d94682c4e7362617562681f2981947d942868228c04686f75729468248968255d9468278c0f52616e676545787072657373696f6e9493942981947d9428682c4e8c056669727374944b058c046c617374944b057562617562681f2981947d942868228c066d696e7574659468248968255d9468522981947d9428682c4e68554b1e68564b1e7562617562681f2981947d942868228c067365636f6e649468248868255d9468522981947d9428682c4e68554b0068564b007562617562658c066a6974746572944e75628c086578656375746f72948c0764656661756c74948c046172677394298c066b7761726773947d9468228c2f4f75747265616368204578706972656420496e737469747574696f6e616c2043617264732050726f63657373696e67948c126d6973666972655f67726163655f74696d65944d100e8c08636f616c6573636594888c0d6d61785f696e7374616e636573944b018c0d6e6578745f72756e5f74696d65948c086461746574696d65948c086461746574696d65949394430a07ea0210051e0000000094681886945294752e	2026-02-15 01:22:41.349207+00	2026-02-15 01:22:41.349207+00
daily_overdue_notifications	1771221600	\\x80059550040000000000007d94288c0776657273696f6e944b018c026964948c1b6461696c795f6f7665726475655f6e6f74696669636174696f6e73948c0466756e63948c436170702e73657276696365732e7363686564756c6572732e63697263756c6174696f6e5f6a6f62733a73656e645f6f7665726475655f6e6f74696669636174696f6e73948c0774726967676572948c1961707363686564756c65722e74726967676572732e63726f6e948c0b43726f6e547269676765729493942981947d942868014b028c0874696d657a6f6e65948c086275696c74696e73948c07676574617474729493948c087a6f6e65696e666f948c085a6f6e65496e666f9493948c095f756e7069636b6c6594869452948c074574632f555443944b01869452948c0a73746172745f64617465944e8c08656e645f64617465944e8c066669656c6473945d94288c2061707363686564756c65722e74726967676572732e63726f6e2e6669656c6473948c09426173654669656c649493942981947d94288c046e616d65948c0479656172948c0a69735f64656661756c7494888c0b65787072657373696f6e73945d948c2561707363686564756c65722e74726967676572732e63726f6e2e65787072657373696f6e73948c0d416c6c45787072657373696f6e9493942981947d948c0473746570944e7362617562681d8c0a4d6f6e74684669656c649493942981947d942868228c056d6f6e74689468248868255d9468292981947d94682c4e7362617562681d8c0f4461794f664d6f6e74684669656c649493942981947d942868228c036461799468248868255d9468292981947d94682c4e7362617562681d8c095765656b4669656c649493942981947d942868228c047765656b9468248868255d9468292981947d94682c4e7362617562681d8c0e4461794f665765656b4669656c649493942981947d942868228c0b6461795f6f665f7765656b9468248868255d9468292981947d94682c4e7362617562681f2981947d942868228c04686f75729468248968255d9468278c0f52616e676545787072657373696f6e9493942981947d9428682c4e8c056669727374944b068c046c617374944b067562617562681f2981947d942868228c066d696e7574659468248968255d9468522981947d9428682c4e68554b0068564b007562617562681f2981947d942868228c067365636f6e649468248868255d9468522981947d9428682c4e68554b0068564b007562617562658c066a6974746572944e75628c086578656375746f72948c0764656661756c74948c046172677394298c066b7761726773947d9468228c1b4461696c79204f766572647565204e6f74696669636174696f6e73948c126d6973666972655f67726163655f74696d65944d100e8c08636f616c6573636594888c0d6d61785f696e7374616e636573944b018c0d6e6578745f72756e5f74696d65948c086461746574696d65948c086461746574696d65949394430a07ea021006000000000094681886945294752e	2026-02-14 09:33:37.143263+00	2026-02-14 09:33:37.148131+00
annual_closure_renewal	1798765200	\\x8005954e040000000000007d94288c0776657273696f6e944b018c026964948c16616e6e75616c5f636c6f737572655f72656e6577616c948c0466756e63948c376170702e73657276696365732e7363686564756c6572732e6d6973635f6a6f62733a72656e65775f616e6e75616c5f636c6f7375726573948c0774726967676572948c1961707363686564756c65722e74726967676572732e63726f6e948c0b43726f6e547269676765729493942981947d942868014b028c0874696d657a6f6e65948c086275696c74696e73948c07676574617474729493948c087a6f6e65696e666f948c085a6f6e65496e666f9493948c095f756e7069636b6c6594869452948c074574632f555443944b01869452948c0a73746172745f64617465944e8c08656e645f64617465944e8c066669656c6473945d94288c2061707363686564756c65722e74726967676572732e63726f6e2e6669656c6473948c09426173654669656c649493942981947d94288c046e616d65948c0479656172948c0a69735f64656661756c7494888c0b65787072657373696f6e73945d948c2561707363686564756c65722e74726967676572732e63726f6e2e65787072657373696f6e73948c0d416c6c45787072657373696f6e9493942981947d948c0473746570944e7362617562681d8c0a4d6f6e74684669656c649493942981947d942868228c056d6f6e74689468248968255d9468278c0f52616e676545787072657373696f6e9493942981947d9428682c4e8c056669727374944b018c046c617374944b017562617562681d8c0f4461794f664d6f6e74684669656c649493942981947d942868228c036461799468248968255d9468342981947d9428682c4e68374b0168384b017562617562681d8c095765656b4669656c649493942981947d942868228c047765656b9468248868255d9468292981947d94682c4e7362617562681d8c0e4461794f665765656b4669656c649493942981947d942868228c0b6461795f6f665f7765656b9468248868255d9468292981947d94682c4e7362617562681f2981947d942868228c04686f75729468248968255d9468342981947d9428682c4e68374b0168384b017562617562681f2981947d942868228c066d696e7574659468248968255d9468342981947d9428682c4e68374b0068384b007562617562681f2981947d942868228c067365636f6e649468248868255d9468342981947d9428682c4e68374b0068384b007562617562658c066a6974746572944e75628c086578656375746f72948c0764656661756c74948c046172677394298c066b7761726773947d9468228c16416e6e75616c20436c6f737572652052656e6577616c948c126d6973666972655f67726163655f74696d65944a805101008c08636f616c6573636594888c0d6d61785f696e7374616e636573944b018c0d6e6578745f72756e5f74696d65948c086461746574696d65948c086461746574696d65949394430a07eb010101000000000094681886945294752e	2026-02-14 09:33:37.143263+00	2026-02-14 09:33:37.148131+00
child_to_adult_transitions	1771214400	\\x80059563040000000000007d94288c0776657273696f6e944b018c026964948c1a6368696c645f746f5f6164756c745f7472616e736974696f6e73948c0466756e63948c506170702e73657276696365732e7363686564756c6572732e706174726f6e5f6c6966656379636c655f6a6f62733a70726f636573735f6368696c645f746f5f6164756c745f7472616e736974696f6e73948c0774726967676572948c1961707363686564756c65722e74726967676572732e63726f6e948c0b43726f6e547269676765729493942981947d942868014b028c0874696d657a6f6e65948c086275696c74696e73948c07676574617474729493948c087a6f6e65696e666f948c085a6f6e65496e666f9493948c095f756e7069636b6c6594869452948c074574632f555443944b01869452948c0a73746172745f64617465944e8c08656e645f64617465944e8c066669656c6473945d94288c2061707363686564756c65722e74726967676572732e63726f6e2e6669656c6473948c09426173654669656c649493942981947d94288c046e616d65948c0479656172948c0a69735f64656661756c7494888c0b65787072657373696f6e73945d948c2561707363686564756c65722e74726967676572732e63726f6e2e65787072657373696f6e73948c0d416c6c45787072657373696f6e9493942981947d948c0473746570944e7362617562681d8c0a4d6f6e74684669656c649493942981947d942868228c056d6f6e74689468248868255d9468292981947d94682c4e7362617562681d8c0f4461794f664d6f6e74684669656c649493942981947d942868228c036461799468248868255d9468292981947d94682c4e7362617562681d8c095765656b4669656c649493942981947d942868228c047765656b9468248868255d9468292981947d94682c4e7362617562681d8c0e4461794f665765656b4669656c649493942981947d942868228c0b6461795f6f665f7765656b9468248868255d9468292981947d94682c4e7362617562681f2981947d942868228c04686f75729468248968255d9468278c0f52616e676545787072657373696f6e9493942981947d9428682c4e8c056669727374944b048c046c617374944b047562617562681f2981947d942868228c066d696e7574659468248968255d9468522981947d9428682c4e68554b0068564b007562617562681f2981947d942868228c067365636f6e649468248868255d9468522981947d9428682c4e68554b0068564b007562617562658c066a6974746572944e75628c086578656375746f72948c0764656661756c74948c046172677394298c066b7761726773947d9468228c224368696c6420746f204164756c74204163636f756e74205472616e736974696f6e73948c126d6973666972655f67726163655f74696d65944d100e8c08636f616c6573636594888c0d6d61785f696e7374616e636573944b018c0d6e6578745f72756e5f74696d65948c086461746574696d65948c086461746574696d65949394430a07ea021004000000000094681886945294752e	2026-02-14 09:33:37.143263+00	2026-02-14 09:33:37.148131+00
hold_expiration_reminders	1771228800	\\x80059551040000000000007d94288c0776657273696f6e944b018c026964948c19686f6c645f65787069726174696f6e5f72656d696e64657273948c0466756e63948c486170702e73657276696365732e7363686564756c6572732e6e6f74696669636174696f6e5f6a6f62733a73656e645f686f6c645f65787069726174696f6e5f72656d696e64657273948c0774726967676572948c1961707363686564756c65722e74726967676572732e63726f6e948c0b43726f6e547269676765729493942981947d942868014b028c0874696d657a6f6e65948c086275696c74696e73948c07676574617474729493948c087a6f6e65696e666f948c085a6f6e65496e666f9493948c095f756e7069636b6c6594869452948c074574632f555443944b01869452948c0a73746172745f64617465944e8c08656e645f64617465944e8c066669656c6473945d94288c2061707363686564756c65722e74726967676572732e63726f6e2e6669656c6473948c09426173654669656c649493942981947d94288c046e616d65948c0479656172948c0a69735f64656661756c7494888c0b65787072657373696f6e73945d948c2561707363686564756c65722e74726967676572732e63726f6e2e65787072657373696f6e73948c0d416c6c45787072657373696f6e9493942981947d948c0473746570944e7362617562681d8c0a4d6f6e74684669656c649493942981947d942868228c056d6f6e74689468248868255d9468292981947d94682c4e7362617562681d8c0f4461794f664d6f6e74684669656c649493942981947d942868228c036461799468248868255d9468292981947d94682c4e7362617562681d8c095765656b4669656c649493942981947d942868228c047765656b9468248868255d9468292981947d94682c4e7362617562681d8c0e4461794f665765656b4669656c649493942981947d942868228c0b6461795f6f665f7765656b9468248868255d9468292981947d94682c4e7362617562681f2981947d942868228c04686f75729468248968255d9468278c0f52616e676545787072657373696f6e9493942981947d9428682c4e8c056669727374944b088c046c617374944b087562617562681f2981947d942868228c066d696e7574659468248968255d9468522981947d9428682c4e68554b0068564b007562617562681f2981947d942868228c067365636f6e649468248868255d9468522981947d9428682c4e68554b0068564b007562617562658c066a6974746572944e75628c086578656375746f72948c0764656661756c74948c046172677394298c066b7761726773947d9468228c19486f6c642045787069726174696f6e2052656d696e64657273948c126d6973666972655f67726163655f74696d65944d100e8c08636f616c6573636594888c0d6d61785f696e7374616e636573944b018c0d6e6578745f72756e5f74696d65948c086461746574696d65948c086461746574696d65949394430a07ea021008000000000094681886945294752e	2026-02-14 09:33:37.143263+00	2026-02-14 09:33:37.148131+00
outreach_overdue_checkouts	1771228800	\\x80059565040000000000007d94288c0776657273696f6e944b018c026964948c1a6f757472656163685f6f7665726475655f636865636b6f757473948c0466756e63948c486170702e73657276696365732e7363686564756c6572732e6f757472656163685f6a6f62733a70726f636573735f6f757472656163685f6f7665726475655f636865636b6f757473948c0774726967676572948c1961707363686564756c65722e74726967676572732e63726f6e948c0b43726f6e547269676765729493942981947d942868014b028c0874696d657a6f6e65948c086275696c74696e73948c07676574617474729493948c087a6f6e65696e666f948c085a6f6e65496e666f9493948c095f756e7069636b6c6594869452948c074574632f555443944b01869452948c0a73746172745f64617465944e8c08656e645f64617465944e8c066669656c6473945d94288c2061707363686564756c65722e74726967676572732e63726f6e2e6669656c6473948c09426173654669656c649493942981947d94288c046e616d65948c0479656172948c0a69735f64656661756c7494888c0b65787072657373696f6e73945d948c2561707363686564756c65722e74726967676572732e63726f6e2e65787072657373696f6e73948c0d416c6c45787072657373696f6e9493942981947d948c0473746570944e7362617562681d8c0a4d6f6e74684669656c649493942981947d942868228c056d6f6e74689468248868255d9468292981947d94682c4e7362617562681d8c0f4461794f664d6f6e74684669656c649493942981947d942868228c036461799468248868255d9468292981947d94682c4e7362617562681d8c095765656b4669656c649493942981947d942868228c047765656b9468248868255d9468292981947d94682c4e7362617562681d8c0e4461794f665765656b4669656c649493942981947d942868228c0b6461795f6f665f7765656b9468248868255d9468292981947d94682c4e7362617562681f2981947d942868228c04686f75729468248968255d9468278c0f52616e676545787072657373696f6e9493942981947d9428682c4e8c056669727374944b088c046c617374944b087562617562681f2981947d942868228c066d696e7574659468248968255d9468522981947d9428682c4e68554b0068564b007562617562681f2981947d942868228c067365636f6e649468248868255d9468522981947d9428682c4e68554b0068564b007562617562658c066a6974746572944e75628c086578656375746f72948c0764656661756c74948c046172677394298c066b7761726773947d9468228c2c4f75747265616368204f7665726475652042756c6b20436865636b6f7574204e6f74696669636174696f6e73948c126d6973666972655f67726163655f74696d65944d100e8c08636f616c6573636594888c0d6d61785f696e7374616e636573944b018c0d6e6578745f72756e5f74696d65948c086461746574696d65948c086461746574696d65949394430a07ea021008000000000094681886945294752e	2026-02-14 09:33:37.143263+00	2026-02-14 09:33:37.148131+00
room_reservation_reminders	1771225200	\\x8005954c040000000000007d94288c0776657273696f6e944b018c026964948c1a726f6f6d5f7265736572766174696f6e5f72656d696e64657273948c0466756e63948c416170702e73657276696365732e7363686564756c6572732e726f6f6d5f6a6f62733a73656e645f726f6f6d5f7265736572766174696f6e5f72656d696e64657273948c0774726967676572948c1961707363686564756c65722e74726967676572732e63726f6e948c0b43726f6e547269676765729493942981947d942868014b028c0874696d657a6f6e65948c086275696c74696e73948c07676574617474729493948c087a6f6e65696e666f948c085a6f6e65496e666f9493948c095f756e7069636b6c6594869452948c074574632f555443944b01869452948c0a73746172745f64617465944e8c08656e645f64617465944e8c066669656c6473945d94288c2061707363686564756c65722e74726967676572732e63726f6e2e6669656c6473948c09426173654669656c649493942981947d94288c046e616d65948c0479656172948c0a69735f64656661756c7494888c0b65787072657373696f6e73945d948c2561707363686564756c65722e74726967676572732e63726f6e2e65787072657373696f6e73948c0d416c6c45787072657373696f6e9493942981947d948c0473746570944e7362617562681d8c0a4d6f6e74684669656c649493942981947d942868228c056d6f6e74689468248868255d9468292981947d94682c4e7362617562681d8c0f4461794f664d6f6e74684669656c649493942981947d942868228c036461799468248868255d9468292981947d94682c4e7362617562681d8c095765656b4669656c649493942981947d942868228c047765656b9468248868255d9468292981947d94682c4e7362617562681d8c0e4461794f665765656b4669656c649493942981947d942868228c0b6461795f6f665f7765656b9468248868255d9468292981947d94682c4e7362617562681f2981947d942868228c04686f75729468248968255d9468278c0f52616e676545787072657373696f6e9493942981947d9428682c4e8c056669727374944b078c046c617374944b077562617562681f2981947d942868228c066d696e7574659468248968255d9468522981947d9428682c4e68554b0068564b007562617562681f2981947d942868228c067365636f6e649468248868255d9468522981947d9428682c4e68554b0068564b007562617562658c066a6974746572944e75628c086578656375746f72948c0764656661756c74948c046172677394298c066b7761726773947d9468228c1a526f6f6d205265736572766174696f6e2052656d696e64657273948c126d6973666972655f67726163655f74696d65944d100e8c08636f616c6573636594888c0d6d61785f696e7374616e636573944b018c0d6e6578745f72756e5f74696d65948c086461746574696d65948c086461746574696d65949394430a07ea021007000000000094681886945294752e	2026-02-14 09:33:37.143263+00	2026-02-14 09:33:37.148131+00
send_consortium_payment_reminders	1771578000	\\x80059568040000000000007d94288c0776657273696f6e944b018c026964948c2173656e645f636f6e736f727469756d5f7061796d656e745f72656d696e64657273948c0466756e63948c466170702e73657276696365732e7363686564756c6572732e62696c6c696e675f6a6f62733a73656e645f636f6e736f727469756d5f7061796d656e745f72656d696e64657273948c0774726967676572948c1961707363686564756c65722e74726967676572732e63726f6e948c0b43726f6e547269676765729493942981947d942868014b028c0874696d657a6f6e65948c086275696c74696e73948c07676574617474729493948c087a6f6e65696e666f948c085a6f6e65496e666f9493948c095f756e7069636b6c6594869452948c074574632f555443944b01869452948c0a73746172745f64617465944e8c08656e645f64617465944e8c066669656c6473945d94288c2061707363686564756c65722e74726967676572732e63726f6e2e6669656c6473948c09426173654669656c649493942981947d94288c046e616d65948c0479656172948c0a69735f64656661756c7494888c0b65787072657373696f6e73945d948c2561707363686564756c65722e74726967676572732e63726f6e2e65787072657373696f6e73948c0d416c6c45787072657373696f6e9493942981947d948c0473746570944e7362617562681d8c0a4d6f6e74684669656c649493942981947d942868228c056d6f6e74689468248868255d9468292981947d94682c4e7362617562681d8c0f4461794f664d6f6e74684669656c649493942981947d942868228c036461799468248868255d9468292981947d94682c4e7362617562681d8c095765656b4669656c649493942981947d942868228c047765656b9468248868255d9468292981947d94682c4e7362617562681d8c0e4461794f665765656b4669656c649493942981947d942868228c0b6461795f6f665f7765656b9468248968255d9468278c0f52616e676545787072657373696f6e9493942981947d9428682c4e8c056669727374944b048c046c617374944b047562617562681f2981947d942868228c04686f75729468248968255d94684c2981947d9428682c4e684f4b0968504b097562617562681f2981947d942868228c066d696e7574659468248968255d94684c2981947d9428682c4e684f4b0068504b007562617562681f2981947d942868228c067365636f6e649468248868255d94684c2981947d9428682c4e684f4b0068504b007562617562658c066a6974746572944e75628c086578656375746f72948c0764656661756c74948c046172677394298c066b7761726773947d9468228c2153656e6420436f6e736f727469756d205061796d656e742052656d696e64657273948c126d6973666972655f67726163655f74696d65944d100e8c08636f616c6573636594888c0d6d61785f696e7374616e636573944b018c0d6e6578745f72756e5f74696d65948c086461746574696d65948c086461746574696d65949394430a07ea021409000000000094681886945294752e	2026-02-14 09:33:37.143263+00	2026-02-14 09:33:37.148131+00
database_subscription_status_update	1771203600	\\x80059564040000000000007d94288c0776657273696f6e944b018c026964948c2364617461626173655f737562736372697074696f6e5f7374617475735f757064617465948c0466756e63948c476170702e73657276696365732e7363686564756c6572732e6d6973635f6a6f62733a7570646174655f64617461626173655f737562736372697074696f6e5f7374617475736573948c0774726967676572948c1961707363686564756c65722e74726967676572732e63726f6e948c0b43726f6e547269676765729493942981947d942868014b028c0874696d657a6f6e65948c086275696c74696e73948c07676574617474729493948c087a6f6e65696e666f948c085a6f6e65496e666f9493948c095f756e7069636b6c6594869452948c074574632f555443944b01869452948c0a73746172745f64617465944e8c08656e645f64617465944e8c066669656c6473945d94288c2061707363686564756c65722e74726967676572732e63726f6e2e6669656c6473948c09426173654669656c649493942981947d94288c046e616d65948c0479656172948c0a69735f64656661756c7494888c0b65787072657373696f6e73945d948c2561707363686564756c65722e74726967676572732e63726f6e2e65787072657373696f6e73948c0d416c6c45787072657373696f6e9493942981947d948c0473746570944e7362617562681d8c0a4d6f6e74684669656c649493942981947d942868228c056d6f6e74689468248868255d9468292981947d94682c4e7362617562681d8c0f4461794f664d6f6e74684669656c649493942981947d942868228c036461799468248868255d9468292981947d94682c4e7362617562681d8c095765656b4669656c649493942981947d942868228c047765656b9468248868255d9468292981947d94682c4e7362617562681d8c0e4461794f665765656b4669656c649493942981947d942868228c0b6461795f6f665f7765656b9468248868255d9468292981947d94682c4e7362617562681f2981947d942868228c04686f75729468248968255d9468278c0f52616e676545787072657373696f6e9493942981947d9428682c4e8c056669727374944b018c046c617374944b017562617562681f2981947d942868228c066d696e7574659468248968255d9468522981947d9428682c4e68554b0068564b007562617562681f2981947d942868228c067365636f6e649468248868255d9468522981947d9428682c4e68554b0068564b007562617562658c066a6974746572944e75628c086578656375746f72948c0764656661756c74948c046172677394298c066b7761726773947d9468228c23446174616261736520537562736372697074696f6e2053746174757320557064617465948c126d6973666972655f67726163655f74696d65944d100e8c08636f616c6573636594888c0d6d61785f696e7374616e636573944b018c0d6e6578745f72756e5f74696d65948c086461746574696d65948c086461746574696d65949394430a07ea021001000000000094681886945294752e	2026-02-14 09:33:37.143263+00	2026-02-14 09:33:37.148131+00
room_no_show_processing	1771172700	\\x8005952b040000000000007d94288c0776657273696f6e944b018c026964948c17726f6f6d5f6e6f5f73686f775f70726f63657373696e67948c0466756e63948c376170702e73657276696365732e7363686564756c6572732e726f6f6d5f6a6f62733a70726f636573735f726f6f6d5f6e6f5f73686f7773948c0774726967676572948c1961707363686564756c65722e74726967676572732e63726f6e948c0b43726f6e547269676765729493942981947d942868014b028c0874696d657a6f6e65948c086275696c74696e73948c07676574617474729493948c087a6f6e65696e666f948c085a6f6e65496e666f9493948c095f756e7069636b6c6594869452948c074574632f555443944b01869452948c0a73746172745f64617465944e8c08656e645f64617465944e8c066669656c6473945d94288c2061707363686564756c65722e74726967676572732e63726f6e2e6669656c6473948c09426173654669656c649493942981947d94288c046e616d65948c0479656172948c0a69735f64656661756c7494888c0b65787072657373696f6e73945d948c2561707363686564756c65722e74726967676572732e63726f6e2e65787072657373696f6e73948c0d416c6c45787072657373696f6e9493942981947d948c0473746570944e7362617562681d8c0a4d6f6e74684669656c649493942981947d942868228c056d6f6e74689468248868255d9468292981947d94682c4e7362617562681d8c0f4461794f664d6f6e74684669656c649493942981947d942868228c036461799468248868255d9468292981947d94682c4e7362617562681d8c095765656b4669656c649493942981947d942868228c047765656b9468248868255d9468292981947d94682c4e7362617562681d8c0e4461794f665765656b4669656c649493942981947d942868228c0b6461795f6f665f7765656b9468248868255d9468292981947d94682c4e7362617562681f2981947d942868228c04686f75729468248868255d9468292981947d94682c4e7362617562681f2981947d942868228c066d696e7574659468248968255d9468292981947d94682c4b057362617562681f2981947d942868228c067365636f6e649468248868255d9468278c0f52616e676545787072657373696f6e9493942981947d9428682c4e8c056669727374944b008c046c617374944b007562617562658c066a6974746572944e75628c086578656375746f72948c0764656661756c74948c046172677394298c066b7761726773947d9468228c17526f6f6d204e6f2d53686f772050726f63657373696e67948c126d6973666972655f67726163655f74696d65944d2c018c08636f616c6573636594888c0d6d61785f696e7374616e636573944b018c0d6e6578745f72756e5f74696d65948c086461746574696d65948c086461746574696d65949394430a07ea020f10190000000094681886945294752e	2026-02-14 09:33:37.143263+00	2026-02-14 09:33:37.148131+00
daily_data_retention	1771210800	\\x80059545040000000000007d94288c0776657273696f6e944b018c026964948c146461696c795f646174615f726574656e74696f6e948c0466756e63948c3e6170702e73657276696365732e7363686564756c6572732e726574656e74696f6e5f6a6f62733a72756e5f646174615f726574656e74696f6e5f6a6f6273948c0774726967676572948c1961707363686564756c65722e74726967676572732e63726f6e948c0b43726f6e547269676765729493942981947d942868014b028c0874696d657a6f6e65948c086275696c74696e73948c07676574617474729493948c087a6f6e65696e666f948c085a6f6e65496e666f9493948c095f756e7069636b6c6594869452948c074574632f555443944b01869452948c0a73746172745f64617465944e8c08656e645f64617465944e8c066669656c6473945d94288c2061707363686564756c65722e74726967676572732e63726f6e2e6669656c6473948c09426173654669656c649493942981947d94288c046e616d65948c0479656172948c0a69735f64656661756c7494888c0b65787072657373696f6e73945d948c2561707363686564756c65722e74726967676572732e63726f6e2e65787072657373696f6e73948c0d416c6c45787072657373696f6e9493942981947d948c0473746570944e7362617562681d8c0a4d6f6e74684669656c649493942981947d942868228c056d6f6e74689468248868255d9468292981947d94682c4e7362617562681d8c0f4461794f664d6f6e74684669656c649493942981947d942868228c036461799468248868255d9468292981947d94682c4e7362617562681d8c095765656b4669656c649493942981947d942868228c047765656b9468248868255d9468292981947d94682c4e7362617562681d8c0e4461794f665765656b4669656c649493942981947d942868228c0b6461795f6f665f7765656b9468248868255d9468292981947d94682c4e7362617562681f2981947d942868228c04686f75729468248968255d9468278c0f52616e676545787072657373696f6e9493942981947d9428682c4e8c056669727374944b038c046c617374944b037562617562681f2981947d942868228c066d696e7574659468248968255d9468522981947d9428682c4e68554b0068564b007562617562681f2981947d942868228c067365636f6e649468248868255d9468522981947d9428682c4e68554b0068564b007562617562658c066a6974746572944e75628c086578656375746f72948c0764656661756c74948c046172677394298c066b7761726773947d9468228c1c4461696c79204461746120526574656e74696f6e20436c65616e7570948c126d6973666972655f67726163655f74696d65944d100e8c08636f616c6573636594888c0d6d61785f696e7374616e636573944b018c0d6e6578745f72756e5f74696d65948c086461746574696d65948c086461746574696d65949394430a07ea021003000000000094681886945294752e	2026-02-14 09:33:37.143263+00	2026-02-14 09:33:37.148131+00
outreach_visit_reminders	1771232400	\\x8005954a040000000000007d94288c0776657273696f6e944b018c026964948c186f757472656163685f76697369745f72656d696e64657273948c0466756e63948c436170702e73657276696365732e7363686564756c6572732e6f757472656163685f6a6f62733a73656e645f6f757472656163685f76697369745f72656d696e64657273948c0774726967676572948c1961707363686564756c65722e74726967676572732e63726f6e948c0b43726f6e547269676765729493942981947d942868014b028c0874696d657a6f6e65948c086275696c74696e73948c07676574617474729493948c087a6f6e65696e666f948c085a6f6e65496e666f9493948c095f756e7069636b6c6594869452948c074574632f555443944b01869452948c0a73746172745f64617465944e8c08656e645f64617465944e8c066669656c6473945d94288c2061707363686564756c65722e74726967676572732e63726f6e2e6669656c6473948c09426173654669656c649493942981947d94288c046e616d65948c0479656172948c0a69735f64656661756c7494888c0b65787072657373696f6e73945d948c2561707363686564756c65722e74726967676572732e63726f6e2e65787072657373696f6e73948c0d416c6c45787072657373696f6e9493942981947d948c0473746570944e7362617562681d8c0a4d6f6e74684669656c649493942981947d942868228c056d6f6e74689468248868255d9468292981947d94682c4e7362617562681d8c0f4461794f664d6f6e74684669656c649493942981947d942868228c036461799468248868255d9468292981947d94682c4e7362617562681d8c095765656b4669656c649493942981947d942868228c047765656b9468248868255d9468292981947d94682c4e7362617562681d8c0e4461794f665765656b4669656c649493942981947d942868228c0b6461795f6f665f7765656b9468248868255d9468292981947d94682c4e7362617562681f2981947d942868228c04686f75729468248968255d9468278c0f52616e676545787072657373696f6e9493942981947d9428682c4e8c056669727374944b098c046c617374944b097562617562681f2981947d942868228c066d696e7574659468248968255d9468522981947d9428682c4e68554b0068564b007562617562681f2981947d942868228c067365636f6e649468248868255d9468522981947d9428682c4e68554b0068564b007562617562658c066a6974746572944e75628c086578656375746f72948c0764656661756c74948c046172677394298c066b7761726773947d9468228c184f757472656163682056697369742052656d696e64657273948c126d6973666972655f67726163655f74696d65944d100e8c08636f616c6573636594888c0d6d61785f696e7374616e636573944b018c0d6e6578745f72756e5f74696d65948c086461746574696d65948c086461746574696d65949394430a07ea021009000000000094681886945294752e	2026-02-14 09:33:37.143263+00	2026-02-14 09:33:37.148131+00
daily_operational_alerts	1771225500	\\x80059550040000000000007d94288c0776657273696f6e944b018c026964948c186461696c795f6f7065726174696f6e616c5f616c65727473948c0466756e63948c3f6170702e73657276696365732e7363686564756c6572732e6d6973635f6a6f62733a73656e645f6461696c795f6f7065726174696f6e616c5f616c65727473948c0774726967676572948c1961707363686564756c65722e74726967676572732e63726f6e948c0b43726f6e547269676765729493942981947d942868014b028c0874696d657a6f6e65948c086275696c74696e73948c07676574617474729493948c087a6f6e65696e666f948c085a6f6e65496e666f9493948c095f756e7069636b6c6594869452948c074574632f555443944b01869452948c0a73746172745f64617465944e8c08656e645f64617465944e8c066669656c6473945d94288c2061707363686564756c65722e74726967676572732e63726f6e2e6669656c6473948c09426173654669656c649493942981947d94288c046e616d65948c0479656172948c0a69735f64656661756c7494888c0b65787072657373696f6e73945d948c2561707363686564756c65722e74726967676572732e63726f6e2e65787072657373696f6e73948c0d416c6c45787072657373696f6e9493942981947d948c0473746570944e7362617562681d8c0a4d6f6e74684669656c649493942981947d942868228c056d6f6e74689468248868255d9468292981947d94682c4e7362617562681d8c0f4461794f664d6f6e74684669656c649493942981947d942868228c036461799468248868255d9468292981947d94682c4e7362617562681d8c095765656b4669656c649493942981947d942868228c047765656b9468248868255d9468292981947d94682c4e7362617562681d8c0e4461794f665765656b4669656c649493942981947d942868228c0b6461795f6f665f7765656b9468248868255d9468292981947d94682c4e7362617562681f2981947d942868228c04686f75729468248968255d9468278c0f52616e676545787072657373696f6e9493942981947d9428682c4e8c056669727374944b078c046c617374944b077562617562681f2981947d942868228c066d696e7574659468248968255d9468522981947d9428682c4e68554b0568564b057562617562681f2981947d942868228c067365636f6e649468248868255d9468522981947d9428682c4e68554b0068564b007562617562658c066a6974746572944e75628c086578656375746f72948c0764656661756c74948c046172677394298c066b7761726773947d9468228c224461696c79204f7065726174696f6e616c20416c6572747320666f72205374616666948c126d6973666972655f67726163655f74696d65944d100e8c08636f616c6573636594888c0d6d61785f696e7374616e636573944b018c0d6e6578745f72756e5f74696d65948c086461746574696d65948c086461746574696d65949394430a07ea021007050000000094681886945294752e	2026-02-14 09:33:37.143263+00	2026-02-14 09:33:37.148131+00
tech-booking-no-shows	1771173000	\\x80059535040000000000007d94288c0776657273696f6e944b018c026964948c15746563682d626f6f6b696e672d6e6f2d73686f7773948c0466756e63948c3f6170702e73657276696365732e746563685f626f6f6b696e675f7363686564756c65723a636865636b5f746563685f626f6f6b696e675f6e6f5f73686f7773948c0774726967676572948c1961707363686564756c65722e74726967676572732e63726f6e948c0b43726f6e547269676765729493942981947d942868014b028c0874696d657a6f6e65948c086275696c74696e73948c07676574617474729493948c087a6f6e65696e666f948c085a6f6e65496e666f9493948c095f756e7069636b6c6594869452948c074574632f555443944b01869452948c0a73746172745f64617465944e8c08656e645f64617465944e8c066669656c6473945d94288c2061707363686564756c65722e74726967676572732e63726f6e2e6669656c6473948c09426173654669656c649493942981947d94288c046e616d65948c0479656172948c0a69735f64656661756c7494888c0b65787072657373696f6e73945d948c2561707363686564756c65722e74726967676572732e63726f6e2e65787072657373696f6e73948c0d416c6c45787072657373696f6e9493942981947d948c0473746570944e7362617562681d8c0a4d6f6e74684669656c649493942981947d942868228c056d6f6e74689468248868255d9468292981947d94682c4e7362617562681d8c0f4461794f664d6f6e74684669656c649493942981947d942868228c036461799468248868255d9468292981947d94682c4e7362617562681d8c095765656b4669656c649493942981947d942868228c047765656b9468248868255d9468292981947d94682c4e7362617562681d8c0e4461794f665765656b4669656c649493942981947d942868228c0b6461795f6f665f7765656b9468248868255d9468292981947d94682c4e7362617562681f2981947d942868228c04686f75729468248868255d9468292981947d94682c4e7362617562681f2981947d942868228c066d696e7574659468248968255d9468292981947d94682c4b1e7362617562681f2981947d942868228c067365636f6e649468248868255d9468278c0f52616e676545787072657373696f6e9493942981947d9428682c4e8c056669727374944b008c046c617374944b007562617562658c066a6974746572944e75628c086578656375746f72948c0764656661756c74948c046172677394298c066b7761726773947d9468228c1b436865636b205465636820426f6f6b696e67204e6f2d53686f7773948c126d6973666972655f67726163655f74696d65944d100e8c08636f616c6573636594888c0d6d61785f696e7374616e636573944b018c0d6e6578745f72756e5f74696d65948c086461746574696d65948c086461746574696d65949394430a07ea020f101e0000000094681886945294752e	2026-02-14 09:33:37.143263+00	2026-02-14 09:33:37.148131+00
database_renewal_notifications	1771228800	\\x80059571040000000000007d94288c0776657273696f6e944b018c026964948c1e64617461626173655f72656e6577616c5f6e6f74696669636174696f6e73948c0466756e63948c516170702e73657276696365732e7363686564756c6572732e706174726f6e5f6c6966656379636c655f6a6f62733a73656e645f64617461626173655f72656e6577616c5f6e6f74696669636174696f6e73948c0774726967676572948c1961707363686564756c65722e74726967676572732e63726f6e948c0b43726f6e547269676765729493942981947d942868014b028c0874696d657a6f6e65948c086275696c74696e73948c07676574617474729493948c087a6f6e65696e666f948c085a6f6e65496e666f9493948c095f756e7069636b6c6594869452948c074574632f555443944b01869452948c0a73746172745f64617465944e8c08656e645f64617465944e8c066669656c6473945d94288c2061707363686564756c65722e74726967676572732e63726f6e2e6669656c6473948c09426173654669656c649493942981947d94288c046e616d65948c0479656172948c0a69735f64656661756c7494888c0b65787072657373696f6e73945d948c2561707363686564756c65722e74726967676572732e63726f6e2e65787072657373696f6e73948c0d416c6c45787072657373696f6e9493942981947d948c0473746570944e7362617562681d8c0a4d6f6e74684669656c649493942981947d942868228c056d6f6e74689468248868255d9468292981947d94682c4e7362617562681d8c0f4461794f664d6f6e74684669656c649493942981947d942868228c036461799468248868255d9468292981947d94682c4e7362617562681d8c095765656b4669656c649493942981947d942868228c047765656b9468248868255d9468292981947d94682c4e7362617562681d8c0e4461794f665765656b4669656c649493942981947d942868228c0b6461795f6f665f7765656b9468248868255d9468292981947d94682c4e7362617562681f2981947d942868228c04686f75729468248968255d9468278c0f52616e676545787072657373696f6e9493942981947d9428682c4e8c056669727374944b088c046c617374944b087562617562681f2981947d942868228c066d696e7574659468248968255d9468522981947d9428682c4e68554b0068564b007562617562681f2981947d942868228c067365636f6e649468248868255d9468522981947d9428682c4e68554b0068564b007562617562658c066a6974746572944e75628c086578656375746f72948c0764656661756c74948c046172677394298c066b7761726773947d9468228c2b446174616261736520537562736372697074696f6e2052656e6577616c204e6f74696669636174696f6e73948c126d6973666972655f67726163655f74696d65944d100e8c08636f616c6573636594888c0d6d61785f696e7374616e636573944b018c0d6e6578745f72756e5f74696d65948c086461746574696d65948c086461746574696d65949394430a07ea021008000000000094681886945294752e	2026-02-15 01:22:41.329319+00	2026-02-15 01:22:41.329319+00
outreach_monthly_statistics	1772341200	\\x80059567040000000000007d94288c0776657273696f6e944b018c026964948c1b6f757472656163685f6d6f6e74686c795f73746174697374696373948c0466756e63948c436170702e73657276696365732e7363686564756c6572732e6f757472656163685f6a6f62733a6167677265676174655f6f757472656163685f73746174697374696373948c0774726967676572948c1961707363686564756c65722e74726967676572732e63726f6e948c0b43726f6e547269676765729493942981947d942868014b028c0874696d657a6f6e65948c086275696c74696e73948c07676574617474729493948c087a6f6e65696e666f948c085a6f6e65496e666f9493948c095f756e7069636b6c6594869452948c074574632f555443944b01869452948c0a73746172745f64617465944e8c08656e645f64617465944e8c066669656c6473945d94288c2061707363686564756c65722e74726967676572732e63726f6e2e6669656c6473948c09426173654669656c649493942981947d94288c046e616d65948c0479656172948c0a69735f64656661756c7494888c0b65787072657373696f6e73945d948c2561707363686564756c65722e74726967676572732e63726f6e2e65787072657373696f6e73948c0d416c6c45787072657373696f6e9493942981947d948c0473746570944e7362617562681d8c0a4d6f6e74684669656c649493942981947d942868228c056d6f6e74689468248868255d9468292981947d94682c4e7362617562681d8c0f4461794f664d6f6e74684669656c649493942981947d942868228c036461799468248968255d9468278c0f52616e676545787072657373696f6e9493942981947d9428682c4e8c056669727374944b018c046c617374944b017562617562681d8c095765656b4669656c649493942981947d942868228c047765656b9468248868255d9468292981947d94682c4e7362617562681d8c0e4461794f665765656b4669656c649493942981947d942868228c0b6461795f6f665f7765656b9468248868255d9468292981947d94682c4e7362617562681f2981947d942868228c04686f75729468248968255d94683c2981947d9428682c4e683f4b0568404b057562617562681f2981947d942868228c066d696e7574659468248968255d94683c2981947d9428682c4e683f4b0068404b007562617562681f2981947d942868228c067365636f6e649468248868255d94683c2981947d9428682c4e683f4b0068404b007562617562658c066a6974746572944e75628c086578656375746f72948c0764656661756c74948c046172677394298c066b7761726773947d9468228c274f75747265616368204d6f6e74686c792053746174697374696373204167677265676174696f6e948c126d6973666972655f67726163655f74696d65944a805101008c08636f616c6573636594888c0d6d61785f696e7374616e636573944b018c0d6e6578745f72756e5f74696d65948c086461746574696d65948c086461746574696d65949394430a07ea030105000000000094681886945294752e	2026-02-14 09:33:37.143263+00	2026-02-14 09:33:37.148131+00
job_log_cleanup	1771214400	\\x8005952e040000000000007d94288c0776657273696f6e944b018c026964948c0f6a6f625f6c6f675f636c65616e7570948c0466756e63948c396170702e73657276696365732e7363686564756c6572732e6d61696e74656e616e63655f6a6f62733a636c65616e75705f6a6f625f6c6f6773948c0774726967676572948c1961707363686564756c65722e74726967676572732e63726f6e948c0b43726f6e547269676765729493942981947d942868014b028c0874696d657a6f6e65948c086275696c74696e73948c07676574617474729493948c087a6f6e65696e666f948c085a6f6e65496e666f9493948c095f756e7069636b6c6594869452948c074574632f555443944b01869452948c0a73746172745f64617465944e8c08656e645f64617465944e8c066669656c6473945d94288c2061707363686564756c65722e74726967676572732e63726f6e2e6669656c6473948c09426173654669656c649493942981947d94288c046e616d65948c0479656172948c0a69735f64656661756c7494888c0b65787072657373696f6e73945d948c2561707363686564756c65722e74726967676572732e63726f6e2e65787072657373696f6e73948c0d416c6c45787072657373696f6e9493942981947d948c0473746570944e7362617562681d8c0a4d6f6e74684669656c649493942981947d942868228c056d6f6e74689468248868255d9468292981947d94682c4e7362617562681d8c0f4461794f664d6f6e74684669656c649493942981947d942868228c036461799468248868255d9468292981947d94682c4e7362617562681d8c095765656b4669656c649493942981947d942868228c047765656b9468248868255d9468292981947d94682c4e7362617562681d8c0e4461794f665765656b4669656c649493942981947d942868228c0b6461795f6f665f7765656b9468248868255d9468292981947d94682c4e7362617562681f2981947d942868228c04686f75729468248968255d9468278c0f52616e676545787072657373696f6e9493942981947d9428682c4e8c056669727374944b048c046c617374944b047562617562681f2981947d942868228c066d696e7574659468248968255d9468522981947d9428682c4e68554b0068564b007562617562681f2981947d942868228c067365636f6e649468248868255d9468522981947d9428682c4e68554b0068564b007562617562658c066a6974746572944e75628c086578656375746f72948c0764656661756c74948c046172677394298c066b7761726773947d9468228c0f4a6f62204c6f6720436c65616e7570948c126d6973666972655f67726163655f74696d65944d100e8c08636f616c6573636594888c0d6d61785f696e7374616e636573944b018c0d6e6578745f72756e5f74696d65948c086461746574696d65948c086461746574696d65949394430a07ea021004000000000094681886945294752e	2026-02-14 09:33:37.143263+00	2026-02-14 09:33:37.148131+00
tech-booking-follow-ups	1771232400	\\x80059543040000000000007d94288c0776657273696f6e944b018c026964948c17746563682d626f6f6b696e672d666f6c6c6f772d757073948c0466756e63948c366170702e73657276696365732e746563685f626f6f6b696e675f7363686564756c65723a737567676573745f666f6c6c6f775f757073948c0774726967676572948c1961707363686564756c65722e74726967676572732e63726f6e948c0b43726f6e547269676765729493942981947d942868014b028c0874696d657a6f6e65948c086275696c74696e73948c07676574617474729493948c087a6f6e65696e666f948c085a6f6e65496e666f9493948c095f756e7069636b6c6594869452948c074574632f555443944b01869452948c0a73746172745f64617465944e8c08656e645f64617465944e8c066669656c6473945d94288c2061707363686564756c65722e74726967676572732e63726f6e2e6669656c6473948c09426173654669656c649493942981947d94288c046e616d65948c0479656172948c0a69735f64656661756c7494888c0b65787072657373696f6e73945d948c2561707363686564756c65722e74726967676572732e63726f6e2e65787072657373696f6e73948c0d416c6c45787072657373696f6e9493942981947d948c0473746570944e7362617562681d8c0a4d6f6e74684669656c649493942981947d942868228c056d6f6e74689468248868255d9468292981947d94682c4e7362617562681d8c0f4461794f664d6f6e74684669656c649493942981947d942868228c036461799468248868255d9468292981947d94682c4e7362617562681d8c095765656b4669656c649493942981947d942868228c047765656b9468248868255d9468292981947d94682c4e7362617562681d8c0e4461794f665765656b4669656c649493942981947d942868228c0b6461795f6f665f7765656b9468248868255d9468292981947d94682c4e7362617562681f2981947d942868228c04686f75729468248968255d9468278c0f52616e676545787072657373696f6e9493942981947d9428682c4e8c056669727374944b098c046c617374944b097562617562681f2981947d942868228c066d696e7574659468248968255d9468522981947d9428682c4e68554b0068564b007562617562681f2981947d942868228c067365636f6e649468248868255d9468522981947d9428682c4e68554b0068564b007562617562658c066a6974746572944e75628c086578656375746f72948c0764656661756c74948c046172677394298c066b7761726773947d9468228c1f53756767657374205465636820426f6f6b696e6720466f6c6c6f772d757073948c126d6973666972655f67726163655f74696d65944d100e8c08636f616c6573636594888c0d6d61785f696e7374616e636573944b018c0d6e6578745f72756e5f74696d65948c086461746574696d65948c086461746574696d65949394430a07ea021009000000000094681886945294752e	2026-02-14 09:33:37.143263+00	2026-02-14 09:33:37.148131+00
outreach_deposit_warnings	1771236000	\\x80059554040000000000007d94288c0776657273696f6e944b018c026964948c196f757472656163685f6465706f7369745f7761726e696e6773948c0466756e63948c446170702e73657276696365732e7363686564756c6572732e6f757472656163685f6a6f62733a73656e645f6f757472656163685f6465706f7369745f7761726e696e6773948c0774726967676572948c1961707363686564756c65722e74726967676572732e63726f6e948c0b43726f6e547269676765729493942981947d942868014b028c0874696d657a6f6e65948c086275696c74696e73948c07676574617474729493948c087a6f6e65696e666f948c085a6f6e65496e666f9493948c095f756e7069636b6c6594869452948c074574632f555443944b01869452948c0a73746172745f64617465944e8c08656e645f64617465944e8c066669656c6473945d94288c2061707363686564756c65722e74726967676572732e63726f6e2e6669656c6473948c09426173654669656c649493942981947d94288c046e616d65948c0479656172948c0a69735f64656661756c7494888c0b65787072657373696f6e73945d948c2561707363686564756c65722e74726967676572732e63726f6e2e65787072657373696f6e73948c0d416c6c45787072657373696f6e9493942981947d948c0473746570944e7362617562681d8c0a4d6f6e74684669656c649493942981947d942868228c056d6f6e74689468248868255d9468292981947d94682c4e7362617562681d8c0f4461794f664d6f6e74684669656c649493942981947d942868228c036461799468248868255d9468292981947d94682c4e7362617562681d8c095765656b4669656c649493942981947d942868228c047765656b9468248868255d9468292981947d94682c4e7362617562681d8c0e4461794f665765656b4669656c649493942981947d942868228c0b6461795f6f665f7765656b9468248868255d9468292981947d94682c4e7362617562681f2981947d942868228c04686f75729468248968255d9468278c0f52616e676545787072657373696f6e9493942981947d9428682c4e8c056669727374944b0a8c046c617374944b0a7562617562681f2981947d942868228c066d696e7574659468248968255d9468522981947d9428682c4e68554b0068564b007562617562681f2981947d942868228c067365636f6e649468248868255d9468522981947d9428682c4e68554b0068564b007562617562658c066a6974746572944e75628c086578656375746f72948c0764656661756c74948c046172677394298c066b7761726773947d9468228c204f75747265616368204465706f73697420457870697279205761726e696e6773948c126d6973666972655f67726163655f74696d65944d100e8c08636f616c6573636594888c0d6d61785f696e7374616e636573944b018c0d6e6578745f72756e5f74696d65948c086461746574696d65948c086461746574696d65949394430a07ea02100a000000000094681886945294752e	2026-02-14 09:33:37.143263+00	2026-02-14 09:33:37.148131+00
generate_monthly_consortium_billing	1772323200	\\x80059570040000000000007d94288c0776657273696f6e944b018c026964948c2367656e65726174655f6d6f6e74686c795f636f6e736f727469756d5f62696c6c696e67948c0466756e63948c486170702e73657276696365732e7363686564756c6572732e62696c6c696e675f6a6f62733a67656e65726174655f6d6f6e74686c795f636f6e736f727469756d5f62696c6c696e67948c0774726967676572948c1961707363686564756c65722e74726967676572732e63726f6e948c0b43726f6e547269676765729493942981947d942868014b028c0874696d657a6f6e65948c086275696c74696e73948c07676574617474729493948c087a6f6e65696e666f948c085a6f6e65496e666f9493948c095f756e7069636b6c6594869452948c074574632f555443944b01869452948c0a73746172745f64617465944e8c08656e645f64617465944e8c066669656c6473945d94288c2061707363686564756c65722e74726967676572732e63726f6e2e6669656c6473948c09426173654669656c649493942981947d94288c046e616d65948c0479656172948c0a69735f64656661756c7494888c0b65787072657373696f6e73945d948c2561707363686564756c65722e74726967676572732e63726f6e2e65787072657373696f6e73948c0d416c6c45787072657373696f6e9493942981947d948c0473746570944e7362617562681d8c0a4d6f6e74684669656c649493942981947d942868228c056d6f6e74689468248868255d9468292981947d94682c4e7362617562681d8c0f4461794f664d6f6e74684669656c649493942981947d942868228c036461799468248968255d9468278c0f52616e676545787072657373696f6e9493942981947d9428682c4e8c056669727374944b018c046c617374944b017562617562681d8c095765656b4669656c649493942981947d942868228c047765656b9468248868255d9468292981947d94682c4e7362617562681d8c0e4461794f665765656b4669656c649493942981947d942868228c0b6461795f6f665f7765656b9468248868255d9468292981947d94682c4e7362617562681f2981947d942868228c04686f75729468248968255d94683c2981947d9428682c4e683f4b0068404b007562617562681f2981947d942868228c066d696e7574659468248968255d94683c2981947d9428682c4e683f4b0068404b007562617562681f2981947d942868228c067365636f6e649468248868255d94683c2981947d9428682c4e683f4b0068404b007562617562658c066a6974746572944e75628c086578656375746f72948c0764656661756c74948c046172677394298c066b7761726773947d9468228c2347656e6572617465204d6f6e74686c7920436f6e736f727469756d2042696c6c696e67948c126d6973666972655f67726163655f74696d65944a805101008c08636f616c6573636594888c0d6d61785f696e7374616e636573944b018c0d6e6578745f72756e5f74696d65948c086461746574696d65948c086461746574696d65949394430a07ea030100000000000094681886945294752e	2026-02-14 09:33:37.143263+00	2026-02-14 09:33:37.148131+00
generate_quarterly_consortium_billing	1775001600	\\x800595bf040000000000007d94288c0776657273696f6e944b018c026964948c2567656e65726174655f717561727465726c795f636f6e736f727469756d5f62696c6c696e67948c0466756e63948c4a6170702e73657276696365732e7363686564756c6572732e62696c6c696e675f6a6f62733a67656e65726174655f717561727465726c795f636f6e736f727469756d5f62696c6c696e67948c0774726967676572948c1961707363686564756c65722e74726967676572732e63726f6e948c0b43726f6e547269676765729493942981947d942868014b028c0874696d657a6f6e65948c086275696c74696e73948c07676574617474729493948c087a6f6e65696e666f948c085a6f6e65496e666f9493948c095f756e7069636b6c6594869452948c074574632f555443944b01869452948c0a73746172745f64617465944e8c08656e645f64617465944e8c066669656c6473945d94288c2061707363686564756c65722e74726967676572732e63726f6e2e6669656c6473948c09426173654669656c649493942981947d94288c046e616d65948c0479656172948c0a69735f64656661756c7494888c0b65787072657373696f6e73945d948c2561707363686564756c65722e74726967676572732e63726f6e2e65787072657373696f6e73948c0d416c6c45787072657373696f6e9493942981947d948c0473746570944e7362617562681d8c0a4d6f6e74684669656c649493942981947d942868228c056d6f6e74689468248968255d942868278c0f52616e676545787072657373696f6e9493942981947d9428682c4e8c056669727374944b018c046c617374944b01756268342981947d9428682c4e68374b0468384b04756268342981947d9428682c4e68374b0768384b07756268342981947d9428682c4e68374b0a68384b0a7562657562681d8c0f4461794f664d6f6e74684669656c649493942981947d942868228c036461799468248968255d9468342981947d9428682c4e68374b0168384b017562617562681d8c095765656b4669656c649493942981947d942868228c047765656b9468248868255d9468292981947d94682c4e7362617562681d8c0e4461794f665765656b4669656c649493942981947d942868228c0b6461795f6f665f7765656b9468248868255d9468292981947d94682c4e7362617562681f2981947d942868228c04686f75729468248968255d9468342981947d9428682c4e68374b0068384b007562617562681f2981947d942868228c066d696e7574659468248968255d9468342981947d9428682c4e68374b0068384b007562617562681f2981947d942868228c067365636f6e649468248868255d9468342981947d9428682c4e68374b0068384b007562617562658c066a6974746572944e75628c086578656375746f72948c0764656661756c74948c046172677394298c066b7761726773947d9468228c2547656e657261746520517561727465726c7920436f6e736f727469756d2042696c6c696e67948c126d6973666972655f67726163655f74696d65944a805101008c08636f616c6573636594888c0d6d61785f696e7374616e636573944b018c0d6e6578745f72756e5f74696d65948c086461746574696d65948c086461746574696d65949394430a07ea040100000000000094681886945294752e	2026-02-14 09:33:37.143263+00	2026-02-14 09:33:37.148131+00
mark_overdue_consortium_invoices	1771203600	\\x8005955c040000000000007d94288c0776657273696f6e944b018c026964948c206d61726b5f6f7665726475655f636f6e736f727469756d5f696e766f69636573948c0466756e63948c456170702e73657276696365732e7363686564756c6572732e62696c6c696e675f6a6f62733a6d61726b5f6f7665726475655f636f6e736f727469756d5f696e766f69636573948c0774726967676572948c1961707363686564756c65722e74726967676572732e63726f6e948c0b43726f6e547269676765729493942981947d942868014b028c0874696d657a6f6e65948c086275696c74696e73948c07676574617474729493948c087a6f6e65696e666f948c085a6f6e65496e666f9493948c095f756e7069636b6c6594869452948c074574632f555443944b01869452948c0a73746172745f64617465944e8c08656e645f64617465944e8c066669656c6473945d94288c2061707363686564756c65722e74726967676572732e63726f6e2e6669656c6473948c09426173654669656c649493942981947d94288c046e616d65948c0479656172948c0a69735f64656661756c7494888c0b65787072657373696f6e73945d948c2561707363686564756c65722e74726967676572732e63726f6e2e65787072657373696f6e73948c0d416c6c45787072657373696f6e9493942981947d948c0473746570944e7362617562681d8c0a4d6f6e74684669656c649493942981947d942868228c056d6f6e74689468248868255d9468292981947d94682c4e7362617562681d8c0f4461794f664d6f6e74684669656c649493942981947d942868228c036461799468248868255d9468292981947d94682c4e7362617562681d8c095765656b4669656c649493942981947d942868228c047765656b9468248868255d9468292981947d94682c4e7362617562681d8c0e4461794f665765656b4669656c649493942981947d942868228c0b6461795f6f665f7765656b9468248868255d9468292981947d94682c4e7362617562681f2981947d942868228c04686f75729468248968255d9468278c0f52616e676545787072657373696f6e9493942981947d9428682c4e8c056669727374944b018c046c617374944b017562617562681f2981947d942868228c066d696e7574659468248968255d9468522981947d9428682c4e68554b0068564b007562617562681f2981947d942868228c067365636f6e649468248868255d9468522981947d9428682c4e68554b0068564b007562617562658c066a6974746572944e75628c086578656375746f72948c0764656661756c74948c046172677394298c066b7761726773947d9468228c204d61726b204f76657264756520436f6e736f727469756d20496e766f69636573948c126d6973666972655f67726163655f74696d65944d100e8c08636f616c6573636594888c0d6d61785f696e7374616e636573944b018c0d6e6578745f72756e5f74696d65948c086461746574696d65948c086461746574696d65949394430a07ea021001000000000094681886945294752e	2026-02-14 09:33:37.143263+00	2026-02-14 09:33:37.148131+00
compliance_deadline_check	1771228800	\\x8005954e040000000000007d94288c0776657273696f6e944b018c026964948c19636f6d706c69616e63655f646561646c696e655f636865636b948c0466756e63948c456170702e73657276696365732e636f6d706c69616e63655f646561646c696e655f7363686564756c65723a636865636b5f636f6d706c69616e63655f646561646c696e6573948c0774726967676572948c1961707363686564756c65722e74726967676572732e63726f6e948c0b43726f6e547269676765729493942981947d942868014b028c0874696d657a6f6e65948c086275696c74696e73948c07676574617474729493948c087a6f6e65696e666f948c085a6f6e65496e666f9493948c095f756e7069636b6c6594869452948c074574632f555443944b01869452948c0a73746172745f64617465944e8c08656e645f64617465944e8c066669656c6473945d94288c2061707363686564756c65722e74726967676572732e63726f6e2e6669656c6473948c09426173654669656c649493942981947d94288c046e616d65948c0479656172948c0a69735f64656661756c7494888c0b65787072657373696f6e73945d948c2561707363686564756c65722e74726967676572732e63726f6e2e65787072657373696f6e73948c0d416c6c45787072657373696f6e9493942981947d948c0473746570944e7362617562681d8c0a4d6f6e74684669656c649493942981947d942868228c056d6f6e74689468248868255d9468292981947d94682c4e7362617562681d8c0f4461794f664d6f6e74684669656c649493942981947d942868228c036461799468248868255d9468292981947d94682c4e7362617562681d8c095765656b4669656c649493942981947d942868228c047765656b9468248868255d9468292981947d94682c4e7362617562681d8c0e4461794f665765656b4669656c649493942981947d942868228c0b6461795f6f665f7765656b9468248868255d9468292981947d94682c4e7362617562681f2981947d942868228c04686f75729468248968255d9468278c0f52616e676545787072657373696f6e9493942981947d9428682c4e8c056669727374944b088c046c617374944b087562617562681f2981947d942868228c066d696e7574659468248968255d9468522981947d9428682c4e68554b0068564b007562617562681f2981947d942868228c067365636f6e649468248868255d9468522981947d9428682c4e68554b0068564b007562617562658c066a6974746572944e75628c086578656375746f72948c0764656661756c74948c046172677394298c066b7761726773947d9468228c19436f6d706c69616e636520446561646c696e6520436865636b948c126d6973666972655f67726163655f74696d65944d100e8c08636f616c6573636594888c0d6d61785f696e7374616e636573944b018c0d6e6578745f72756e5f74696d65948c086461746574696d65948c086461746574696d65949394430a07ea021008000000000094681886945294752e	2026-02-14 09:33:37.143263+00	2026-02-14 09:33:37.148131+00
\.


--
-- Data for Name: audit_scans; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.audit_scans (id, audit_id, item_copy_id, found_at_location, is_misplaced, scanned_at, scanned_by_id, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: building_closures; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.building_closures (id, closure_reason, reason_details, severity_level, closure_start, estimated_reopening, actual_reopening, is_active, branches_affected, areas_affected, patrons_notified, staff_notified, volunteers_notified, board_notified, patron_message, staff_message, public_message, website_update, email_sent, sms_sent, social_media_posted, emergency_alert_issued, services_affected, services_unavailable, interim_services, created_by_id, updated_by_id, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: bundle_distributions; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.bundle_distributions (id, bundle_id, user_id, distributed_at, returned_at, status, family_feedback, reading_minutes_logged) FROM stdin;
\.


--
-- Data for Name: cascade_contact_notifications; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.cascade_contact_notifications (id, execution_log_id, contact_id, attempt_number, contacted_at, method_used, response_status, contact_response, response_received_at, next_escalation_time, escalate_to_next_contact, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: cascade_execution_logs; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.cascade_execution_logs (id, cascade_id, trigger_reason, initiated_by_id, initiated_at, completed_at, total_contacts_to_reach, total_contacts_reached, contacts_not_reached, execution_summary, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: catalog_items; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.catalog_items (id, title, author, item_type, status, isbn, publisher, publication_year, edition, description, subjects, series_name, series_number, cover_url, page_count, director, actors, runtime_minutes, media_format, content_rating, disc_count, studio, artist, track_count, music_genre, platform, player_count, game_genre, brand, model_number, dimensions, material, kit_contents, location, barcode, call_number, dewey_decimal, lc_classification, cataloging_status, cataloged_at, cataloged_by_id, share_count, sensitivity_level, created_at, updated_at, total_checkouts, is_large_print) FROM stdin;
7	Test Book	\N	book	available	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	CATALOGED	\N	\N	0	PUBLIC	2026-02-14 17:17:28.340539+00	2026-02-14 17:17:28.340539+00	0	f
8	The Little Library on Main Street	Sarah Wilson	book	available	978-1234567890	Little Press	\N	\N	A heartwarming tale of community and books	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	CATALOGED	\N	\N	0	PUBLIC	2026-02-14 17:17:43.205845+00	2026-02-14 17:17:43.205845+00	0	f
9	Our Secrets: A Schitt Creek Story	David Rose	book	available	978-1234567901	Indie Books	\N	\N	Stories of life in small town Canada	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	CATALOGED	\N	\N	0	PUBLIC	2026-02-14 17:17:43.205845+00	2026-02-14 17:17:43.205845+00	0	f
10	Welcome to the Fold	Alexis Morris	book	available	978-1234567912	Community Publishing	\N	\N	A newcomer finds home in Schitt Creek	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	CATALOGED	\N	\N	0	PUBLIC	2026-02-14 17:17:43.205845+00	2026-02-14 17:17:43.205845+00	0	f
11	Simply the Best: A Memoir	Moira Rose	book	available	978-1234567923	Grand Publishing	\N	\N	An unforgettable journey through life	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	CATALOGED	\N	\N	0	PUBLIC	2026-02-14 17:17:43.205845+00	2026-02-14 17:17:43.205845+00	0	f
12	The Wine Guide to Canada	Johnny Rose	book	available	978-1234567934	Wine Press	\N	\N	Discovering local wines and hospitality	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	CATALOGED	\N	\N	0	PUBLIC	2026-02-14 17:17:43.205845+00	2026-02-14 17:17:43.205845+00	0	f
13	Stevie Lost: Finding My Way	Stevie Budd	book	available	978-1234567945	Self Published	\N	\N	Navigating life and business in small-town Canada	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	CATALOGED	\N	\N	0	PUBLIC	2026-02-14 17:17:43.205845+00	2026-02-14 17:17:43.205845+00	0	f
14	Café Business Essentials	Patrick Brewer	book	available	978-1234567956	Business Books	\N	\N	Building a successful business from scratch	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	CATALOGED	\N	\N	0	PUBLIC	2026-02-14 17:17:43.205845+00	2026-02-14 17:17:43.205845+00	0	f
15	The Art of Living Well	Roland Currie	book	available	978-1234567967	Philosophy Press	\N	\N	Philosophy for everyday life	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	CATALOGED	\N	\N	0	PUBLIC	2026-02-14 17:17:43.205845+00	2026-02-14 17:17:43.205845+00	0	f
\.


--
-- Data for Name: checkouts; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.checkouts (id, user_id, item_id, item_copy_id, status, checked_out_at, due_date, returned_at, renewal_count, last_overdue_days_processed, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: collection_recovery_projects; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.collection_recovery_projects (id, project_name, project_description, disaster_type, disaster_date, affected_areas, estimated_items_affected, total_items_assessed, items_salvaged, items_lost, project_start, estimated_completion, actual_completion, is_active, lead_staff_id, estimated_cost, actual_cost, vendor_id, assessment_procedure, treatment_procedures, reintegration_plan, has_photos, has_video, documentation_location, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: community_resource_hubs; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.community_resource_hubs (id, hub_name, branch_id, location_description, hub_purposes, emergency_types, max_capacity, has_generator_backup, has_internet_connectivity, has_water_supply, has_food_storage, has_medical_supplies, has_charging_stations, has_meeting_spaces, required_staff_count, required_staff_roles, volunteer_coordinator_id, is_active, activated_at, deactivated_at, activation_reason, supplies_stocked, equipment_tested, staff_trained, emergency_procedures_reviewed, activation_message, operating_hours, contact_phone, contact_email, resources_available, services_offered, activation_procedures, resource_inventory, staff_assignments, current_capacity_used, visitors_served_count, supplies_consumption_rate, activated_by_id, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: condition_changes; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.condition_changes (id, item_copy_id, previous_condition, new_condition, damage_type, damage_description, photo_url, repair_cost, repair_notes, repaired_at, reported_by_id, created_at) FROM stdin;
\.


--
-- Data for Name: consultation_attendees; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.consultation_attendees (id, slot_id, user_id, registered_at, attended, feedback, rating) FROM stdin;
\.


--
-- Data for Name: damaged_items; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.damaged_items (id, project_id, item_id, item_barcode, title, author, damage_type, damage_severity, damage_description, damage_photo_url, assessment_status, is_salvageable, salvage_method, estimated_repair_cost, replacement_cost, recovery_status, date_assessed, date_recovered, assessed_by_id, included_in_claim, claim_amount, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: data_sync_queue; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.data_sync_queue (id, sync_source, entity_type, entity_id, entity_data, priority, status, retry_count, max_retries, last_error, last_error_at, processed_at, created_by_id, processed_by_id, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: deleted_emails; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.deleted_emails (id, email_hash, deleted_at, block_expires_at, deletion_type, processed_by_staff_id, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: ebook_submission_reviews; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.ebook_submission_reviews (id, ebook_id, review_type, reviewer_id, decision, comments, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: edi_invoices; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.edi_invoices (id, edi_transaction_id, purchase_order_id, vendor_id, invoice_number, invoice_date, due_date, subtotal, tax_amount, shipping_amount, discount_amount, total_amount, currency_code, status, po_total, variance_amount, variance_reason, matched_line_items, total_line_items, approved_by_id, approved_at, rejection_reason, notes, line_items, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: edi_order_responses; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.edi_order_responses (id, edi_transaction_id, purchase_order_id, vendor_id, vendor_order_number, response_date, response_code, response_description, items_accepted, items_rejected, items_backordered, items_substituted, expected_ship_date, expected_delivery_date, line_items, is_processed, processed_at, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: edi_shipment_notices; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.edi_shipment_notices (id, edi_transaction_id, purchase_order_id, vendor_id, shipment_number, ship_date, expected_delivery_date, carrier_name, carrier_code, tracking_number, package_count, total_weight, weight_unit, shipped_items, total_items_shipped, is_processed, processed_at, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: edi_transactions; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.edi_transactions (id, vendor_edi_profile_id, purchase_order_id, message_type, direction, interchange_control_number, message_reference_number, status, raw_message, parsed_data, filename, file_path, retry_count, next_retry_at, last_error, sent_at, received_at, processed_at, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: emergency_contact_cascades; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.emergency_contact_cascades (id, cascade_name, cascade_description, is_active, auto_trigger_events, manual_approval_required, max_contact_levels, message_template, include_affected_services, include_estimated_restoration, include_interim_procedures, created_by_id, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: eod_security_checks; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.eod_security_checks (id, session_id, check_type, display_name, passed, notes, location, checked_by_id, checked_at) FROM stdin;
\.


--
-- Data for Name: eod_sessions; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.eod_sessions (id, session_code, template_id, branch_location, closing_date, staff_id, assisted_by_ids, status, started_at, completed_at, total_duration_seconds, total_tasks, completed_tasks, failed_tasks, skipped_tasks, backup_status, backup_completed_at, backup_error_message, security_checks, statistics_summary, issues, notes, auto_logout_at, auto_logout_performed) FROM stdin;
1	EOD-20260213-001	1	Main Branch	2026-02-13	2	[]	completed	2026-02-14 19:49:59.124135+00	\N	0	6	6	0	0	success	\N	\N	[]	\N	[]	Smooth closing.	\N	f
\.


--
-- Data for Name: eod_statistics; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.eod_statistics (id, closing_date, branch_location, total_checkouts, total_checkins, total_holds_placed, total_holds_ready, overdue_items_count, total_fines_amount, total_fines_paid, total_fines_waived, total_sessions, avg_closing_time_minutes, total_staff_involved, total_exceptions, total_security_failures, total_backup_failures, tomorrow_events_count, tomorrow_holds_to_process, created_at) FROM stdin;
\.


--
-- Data for Name: eod_tasks; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.eod_tasks (id, session_id, task_type, display_name, status, task_data, started_at, completed_at, duration_seconds, assigned_to_id, completed_by_id, skip_reason, error_message, created_at) FROM stdin;
\.


--
-- Data for Name: eod_templates; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.eod_templates (id, name, description, branch_location, is_active, estimated_duration_minutes, task_configs, created_at, created_by_id) FROM stdin;
1	Main Branch Closing	Standard EOD procedure	Main Branch	t	30	[]	2026-02-14 19:49:56.275446+00	2
2	Branch Quick Close	Quick closing	Northern Branch	t	20	[]	2026-02-14 19:49:56.275446+00	2
\.


--
-- Data for Name: equipment; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.equipment (id, name, description, equipment_type, serial_number, barcode, asset_tag, manufacturer, model, model_year, status, condition, requires_agreement, max_checkout_days, fine_per_day, max_renewals, deposit_required, deposit_amount, deposit_refundable, return_instructions, replacement_cost, purchase_price, purchase_date, warranty_expires, maintenance_schedule_days, last_maintenance_date, next_maintenance_date, location, home_location, included_accessories, notes, image_url, total_checkouts, is_high_demand, retired_at, created_by_id, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: equipment_agreements; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.equipment_agreements (id, user_id, agreement_version, status, agreement_text, signature, signed_at, ip_address, valid_from, valid_until, equipment_types_covered, processed_by_id, revoked_at, revoked_by_id, revocation_reason, notes, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: equipment_alerts; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.equipment_alerts (id, alert_type, priority, status, equipment_id, checkout_id, reservation_id, user_id, title, message, days_overdue, escalation_level, last_escalated_at, acknowledged_by_id, acknowledged_at, resolved_by_id, resolved_at, resolution_notes, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: equipment_checkouts; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.equipment_checkouts (id, equipment_id, user_id, status, checked_out_at, due_date, returned_at, renewal_count, last_renewed_at, condition_at_checkout, condition_at_return, checkout_notes, return_notes, checked_out_by_id, returned_to_id, agreement_id, fine_amount, fine_paid, deposit_amount, deposit_collected, deposit_collected_at, deposit_refunded, deposit_refunded_at, deposit_refund_amount, deposit_deduction_reason, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: equipment_condition_logs; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.equipment_condition_logs (id, equipment_id, previous_condition, new_condition, change_reason, notes, checkout_id, maintenance_id, photo_url, recorded_by_id, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: equipment_maintenance; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.equipment_maintenance (id, equipment_id, maintenance_type, status, description, issues_found, work_performed, scheduled_date, started_at, completed_at, condition_before, condition_after, parts_cost, labor_cost, external_vendor, vendor_invoice, performed_by_id, requires_followup, followup_notes, followup_date, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: equipment_reservations; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.equipment_reservations (id, equipment_id, user_id, status, start_date, end_date, "position", notified_at, pickup_deadline, purpose, confirmed_by_id, confirmed_at, cancelled_at, cancelled_by_id, cancellation_reason, notes, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: event_registrations; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.event_registrations (id, event_id, patron_name, patron_email, patron_phone, registered_at, status, reminder_requested, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: events; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.events (id, title, description, start_time, end_time, location, is_virtual, virtual_link, audience, category, tags, max_attendees, registration_required, image_url, is_published, is_featured, series_id, series_name, share_count, created_at, updated_at) FROM stdin;
1	Book Club: Simply the Best	Join us for a discussion of Moira Rose's memoir "Simply the Best". Light refreshments provided.	2026-02-21 17:34:56.125899+00	2026-02-21 19:34:56.125899+00	Main Branch Meeting Room	\N	\N	\N	book_club	\N	20	t	\N	t	\N	\N	\N	0	2026-02-14 17:34:56.125899+00	2026-02-14 17:34:56.125899+00
\.


--
-- Data for Name: failed_job_records; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.failed_job_records (id, job_id, job_name, entity_type, entity_id, error_message, error_type, stack_trace, context, status, severity, retry_count, max_retries, last_retry_at, next_retry_at, resolved_at, resolved_by, resolution_notes, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: family_challenge_registrations; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.family_challenge_registrations (id, challenge_id, parent_user_id, child_user_id, parent_goal, child_goal, parent_progress, child_progress, combined_progress, registered_at) FROM stdin;
\.


--
-- Data for Name: family_reading_challenges; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.family_reading_challenges (id, program_id, name, description, challenge_type, goal_type, goal_value, start_date, end_date, parent_reward_description, child_reward_description, is_active) FROM stdin;
\.


--
-- Data for Name: favorites; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.favorites (id, user_id, catalog_item_id, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: fine_payment_history; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.fine_payment_history (id, fine_id, user_id, amount, payment_method, notes, receipt_number, processed_by_id, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: fine_policies; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.fine_policies (id, name, description, policy_type, applies_to_item_types, applies_to_user_roles, fine_per_day, progressive_increase_percent, tiered_configuration, maximum_cap, grace_period_hours, minimum_fine_amount, maximum_daily_fine, is_active, applies_on_weekends, applies_on_holidays, created_by_id, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: fines; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.fines (id, user_id, checkout_id, fine_type, status, amount, amount_paid, description, notes, paid_at, waived_at, waived_by_id, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: funds; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.funds (id, code, name, description, fiscal_year, allocated_amount, encumbered_amount, spent_amount, status, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: holds; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.holds (id, user_id, item_id, pickup_location_id, status, "position", notified_at, expires_at, reminder_sent_at, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: indie_authors; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.indie_authors (id, user_id, pen_name, bio, profile_image_url, website_url, goodreads_url, amazon_author_url, verification_status, verification_score, verification_notes, verified_at, verified_by_id, agreement_accepted, agreement_accepted_at, agreement_version, total_submissions, approved_books, rejected_books, total_borrows, trust_level, stripe_account_id, stripe_connected_at, stripe_verified, stripe_charges_enabled, stripe_oauth_state) FROM stdin;
\.


--
-- Data for Name: indie_ebook_borrows; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.indie_ebook_borrows (id, user_id, ebook_id, borrowed_at, due_at, returned_at, status, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: indie_ebook_versions; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.indie_ebook_versions (id, ebook_id, version_number, file_path, file_hash, created_by_id, created_at) FROM stdin;
\.


--
-- Data for Name: indie_ebook_waitlist; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.indie_ebook_waitlist (id, user_id, ebook_id, "position", added_at) FROM stdin;
\.


--
-- Data for Name: indie_ebooks; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.indie_ebooks (id, author_id, title, description, cover_url, file_path, file_format, file_size_bytes, file_hash, original_filename, isbn, language, genre, subjects, word_count, page_count_estimate, publication_year, content_rating, content_warnings, submission_status, submitted_at, ai_quality_score, ai_review_notes, ai_reviewed_at, ai_flagged_issues, staff_reviewer_id, staff_review_notes, staff_reviewed_at, approved_at, rejected_at, rejection_reason, lending_enabled, total_copies, borrow_duration_days, total_borrows, current_borrows, average_rating, rating_count, marc_leader, marc_008, lcsh_subjects, lc_call_number, dewey_number, marc_notes, cataloged_by_id, cataloged_at, marc_exported, marc_exported_at, marc_field_metadata, last_overlay_source, last_overlay_at, overlay_history, created_at, updated_at, submission_status_enum) FROM stdin;
\.


--
-- Data for Name: insurance_documentations; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.insurance_documentations (id, incident_date, incident_type, incident_description, incident_location, claim_number, insurance_company, agent_name, agent_phone, agent_email, initial_damage_estimate, final_damage_amount, claimed_amount, approved_amount, reimbursed_amount, documentation_complete, claim_submitted, claim_submitted_date, claim_approved, claim_approved_date, has_incident_report, has_photos, has_inventory_list, has_repair_estimates, has_receipts, has_expert_assessment, documents_location, claims_file_location, claim_deadline, expected_resolution_date, assigned_to_id, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: inventory_audits; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.inventory_audits (id, name, description, location_filter, started_at, completed_at, items_expected, items_found, items_missing, items_misplaced, created_by_id, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: item_copies; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.item_copies (id, catalog_item_id, barcode, copy_number, condition, acquisition_date, acquisition_source, purchase_order_item_id, location, replacement_cost, notes, is_fragile, handling_instructions, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: item_lifecycle_events; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.item_lifecycle_events (id, item_copy_id, event_type, description, event_metadata, performed_by_id, related_checkout_id, related_po_id, related_audit_id, related_weeding_id, event_timestamp, created_at) FROM stdin;
\.


--
-- Data for Name: job_alert_thresholds; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.job_alert_thresholds (id, job_id, warning_error_rate, critical_error_rate, warning_consecutive_failures, critical_consecutive_failures, error_rate_window_hours, alert_cooldown_minutes, last_warning_at, last_critical_at, alerts_enabled, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: job_execution_logs; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.job_execution_logs (id, job_id, job_name, started_at, completed_at, duration_seconds, success, error_message, error_type, items_processed, items_succeeded, items_failed, metrics, was_misfire, scheduled_at, instance_id, created_at) FROM stdin;
1	failed_job_retries	Failed Job Retry Processing	2026-02-14 19:50:00.072146+00	2026-02-14 19:50:00.150928+00	0.078782	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	074c158dd521	2026-02-14 19:50:00.155104+00
2	failed_job_retries	Failed Job Retry Processing	2026-02-14 19:50:00.080149+00	2026-02-14 19:50:00.18253+00	0.102381	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	074c158dd521	2026-02-14 19:50:00.18975+00
3	failed_job_retries	Failed Job Retry Processing	2026-02-14 19:50:00.059041+00	2026-02-14 19:50:00.182633+00	0.123592	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	074c158dd521	2026-02-14 19:50:00.190422+00
4	failed_job_retries	Failed Job Retry Processing	2026-02-14 19:50:00.063158+00	2026-02-14 19:50:00.200623+00	0.137465	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	074c158dd521	2026-02-14 19:50:00.205492+00
5	failed_job_retries	Failed Job Retry Processing	2026-02-14 20:00:00.278922+00	2026-02-14 20:00:00.44263+00	0.163708	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	074c158dd521	2026-02-14 20:00:00.497152+00
6	failed_job_retries	Failed Job Retry Processing	2026-02-14 20:00:00.290254+00	2026-02-14 20:00:00.874751+00	0.584497	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	074c158dd521	2026-02-14 20:00:00.884863+00
7	failed_job_retries	Failed Job Retry Processing	2026-02-14 20:00:00.26126+00	2026-02-14 20:00:00.699157+00	0.437897	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	074c158dd521	2026-02-14 20:00:00.994644+00
8	failed_job_retries	Failed Job Retry Processing	2026-02-14 20:00:00.308473+00	2026-02-14 20:00:01.086119+00	0.777646	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	074c158dd521	2026-02-14 20:00:01.0899+00
9	failed_job_retries	Failed Job Retry Processing	2026-02-14 20:10:00.033968+00	2026-02-14 20:10:00.104698+00	0.07073	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	074c158dd521	2026-02-14 20:10:00.112183+00
10	failed_job_retries	Failed Job Retry Processing	2026-02-14 20:10:00.0655+00	2026-02-14 20:10:00.196474+00	0.130974	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	074c158dd521	2026-02-14 20:10:00.211291+00
11	failed_job_retries	Failed Job Retry Processing	2026-02-14 20:10:00.037645+00	2026-02-14 20:10:00.181047+00	0.143402	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	074c158dd521	2026-02-14 20:10:00.251376+00
12	failed_job_retries	Failed Job Retry Processing	2026-02-14 20:10:00.11046+00	2026-02-14 20:10:00.306104+00	0.195644	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	074c158dd521	2026-02-14 20:10:00.415193+00
13	failed_job_retries	Failed Job Retry Processing	2026-02-14 20:20:00.051715+00	2026-02-14 20:20:00.076831+00	0.025116	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	074c158dd521	2026-02-14 20:20:00.089419+00
14	failed_job_retries	Failed Job Retry Processing	2026-02-14 20:20:00.052793+00	2026-02-14 20:20:00.088547+00	0.035754	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	074c158dd521	2026-02-14 20:20:00.094692+00
15	failed_job_retries	Failed Job Retry Processing	2026-02-14 20:20:00.057936+00	2026-02-14 20:20:00.101689+00	0.043753	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	074c158dd521	2026-02-14 20:20:00.107327+00
16	failed_job_retries	Failed Job Retry Processing	2026-02-14 20:20:00.078031+00	2026-02-14 20:20:00.125488+00	0.047457	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	074c158dd521	2026-02-14 20:20:00.134094+00
17	failed_job_retries	Failed Job Retry Processing	2026-02-14 20:30:00.08512+00	2026-02-14 20:30:00.236932+00	0.151812	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	074c158dd521	2026-02-14 20:30:00.242702+00
18	failed_job_retries	Failed Job Retry Processing	2026-02-14 20:30:00.133448+00	2026-02-14 20:30:00.369013+00	0.235565	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	074c158dd521	2026-02-14 20:30:00.373993+00
19	failed_job_retries	Failed Job Retry Processing	2026-02-14 20:30:00.116833+00	2026-02-14 20:30:00.458857+00	0.342024	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	074c158dd521	2026-02-14 20:30:00.463697+00
20	failed_job_retries	Failed Job Retry Processing	2026-02-14 20:30:00.146144+00	2026-02-14 20:30:00.779964+00	0.63382	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	074c158dd521	2026-02-14 20:30:00.786067+00
21	failed_job_retries	Failed Job Retry Processing	2026-02-14 20:40:00.078407+00	2026-02-14 20:40:00.122108+00	0.043701	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	074c158dd521	2026-02-14 20:40:00.126092+00
22	failed_job_retries	Failed Job Retry Processing	2026-02-14 20:40:00.107651+00	2026-02-14 20:40:00.133383+00	0.025732	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	074c158dd521	2026-02-14 20:40:00.138247+00
23	failed_job_retries	Failed Job Retry Processing	2026-02-14 20:40:00.09995+00	2026-02-14 20:40:00.151286+00	0.051336	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	074c158dd521	2026-02-14 20:40:00.163329+00
24	failed_job_retries	Failed Job Retry Processing	2026-02-14 20:40:00.11538+00	2026-02-14 20:40:00.24871+00	0.13333	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	074c158dd521	2026-02-14 20:40:00.253083+00
25	failed_job_retries	Failed Job Retry Processing	2026-02-14 20:50:00.024119+00	2026-02-14 20:50:00.078562+00	0.054443	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	074c158dd521	2026-02-14 20:50:00.082228+00
26	failed_job_retries	Failed Job Retry Processing	2026-02-14 20:50:00.038681+00	2026-02-14 20:50:00.106426+00	0.067745	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	074c158dd521	2026-02-14 20:50:00.123138+00
27	failed_job_retries	Failed Job Retry Processing	2026-02-14 20:50:00.036273+00	2026-02-14 20:50:00.114383+00	0.07811	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	074c158dd521	2026-02-14 20:50:00.141037+00
28	failed_job_retries	Failed Job Retry Processing	2026-02-14 21:00:00.057198+00	2026-02-14 21:00:00.242682+00	0.185484	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	074c158dd521	2026-02-14 21:00:00.249608+00
29	failed_job_retries	Failed Job Retry Processing	2026-02-14 21:00:00.064088+00	2026-02-14 21:00:00.547645+00	0.483557	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	074c158dd521	2026-02-14 21:00:00.553033+00
30	failed_job_retries	Failed Job Retry Processing	2026-02-14 21:00:00.061253+00	2026-02-14 21:00:00.6111+00	0.549847	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	074c158dd521	2026-02-14 21:00:00.614497+00
31	failed_job_retries	Failed Job Retry Processing	2026-02-14 21:00:00.075675+00	2026-02-14 21:00:01.351725+00	1.27605	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	074c158dd521	2026-02-14 21:00:01.807229+00
32	failed_job_retries	Failed Job Retry Processing	2026-02-14 21:10:00.034314+00	2026-02-14 21:10:00.052901+00	0.018587	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	074c158dd521	2026-02-14 21:10:00.059924+00
33	failed_job_retries	Failed Job Retry Processing	2026-02-14 21:10:00.030255+00	2026-02-14 21:10:00.063998+00	0.033743	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	074c158dd521	2026-02-14 21:10:00.067976+00
34	failed_job_retries	Failed Job Retry Processing	2026-02-14 21:10:00.027762+00	2026-02-14 21:10:00.067484+00	0.039722	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	074c158dd521	2026-02-14 21:10:00.073517+00
35	failed_job_retries	Failed Job Retry Processing	2026-02-14 21:10:00.01871+00	2026-02-14 21:10:00.112118+00	0.093408	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	074c158dd521	2026-02-14 21:10:00.11697+00
36	failed_job_retries	Failed Job Retry Processing	2026-02-14 21:20:00.032409+00	2026-02-14 21:20:00.049652+00	0.017243	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	074c158dd521	2026-02-14 21:20:00.051888+00
37	failed_job_retries	Failed Job Retry Processing	2026-02-14 21:20:00.04046+00	2026-02-14 21:20:00.062458+00	0.021998	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	074c158dd521	2026-02-14 21:20:00.067051+00
38	failed_job_retries	Failed Job Retry Processing	2026-02-14 21:20:00.037729+00	2026-02-14 21:20:00.064231+00	0.026502	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	074c158dd521	2026-02-14 21:20:00.067247+00
39	failed_job_retries	Failed Job Retry Processing	2026-02-14 21:20:00.028937+00	2026-02-14 21:20:00.075249+00	0.046312	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	074c158dd521	2026-02-14 21:20:00.077658+00
40	failed_job_retries	Failed Job Retry Processing	2026-02-14 21:30:00.057439+00	2026-02-14 21:30:00.142847+00	0.085408	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	074c158dd521	2026-02-14 21:30:00.144504+00
41	failed_job_retries	Failed Job Retry Processing	2026-02-14 21:30:00.056401+00	2026-02-14 21:30:00.150163+00	0.093762	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	074c158dd521	2026-02-14 21:30:00.160522+00
42	failed_job_retries	Failed Job Retry Processing	2026-02-14 21:30:00.057459+00	2026-02-14 21:30:00.163403+00	0.105944	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	074c158dd521	2026-02-14 21:30:00.169242+00
43	failed_job_retries	Failed Job Retry Processing	2026-02-14 21:30:00.057387+00	2026-02-14 21:30:00.177122+00	0.119735	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	074c158dd521	2026-02-14 21:30:00.184356+00
45	failed_job_retries	Failed Job Retry Processing	2026-02-14 21:40:00.047489+00	2026-02-14 21:40:00.072775+00	0.025286	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	074c158dd521	2026-02-14 21:40:00.09342+00
46	failed_job_retries	Failed Job Retry Processing	2026-02-14 21:40:00.045095+00	2026-02-14 21:40:00.109605+00	0.06451	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	074c158dd521	2026-02-14 21:40:00.130147+00
47	failed_job_retries	Failed Job Retry Processing	2026-02-14 21:40:00.032088+00	2026-02-14 21:40:00.190172+00	0.158084	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	074c158dd521	2026-02-14 21:40:00.207484+00
48	failed_job_retries	Failed Job Retry Processing	2026-02-14 21:50:00.056867+00	2026-02-14 21:50:00.063497+00	0.00663	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	074c158dd521	2026-02-14 21:50:00.066116+00
44	failed_job_retries	Failed Job Retry Processing	2026-02-14 21:40:00.039146+00	2026-02-14 21:40:00.059053+00	0.019907	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	074c158dd521	2026-02-14 21:40:00.088846+00
49	failed_job_retries	Failed Job Retry Processing	2026-02-14 21:50:00.065363+00	2026-02-14 21:50:00.089447+00	0.024084	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	074c158dd521	2026-02-14 21:50:00.513267+00
50	failed_job_retries	Failed Job Retry Processing	2026-02-14 21:50:00.07118+00	2026-02-14 21:50:00.526449+00	0.455269	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	074c158dd521	2026-02-14 21:50:00.650413+00
51	failed_job_retries	Failed Job Retry Processing	2026-02-14 21:50:00.066912+00	2026-02-14 21:50:00.650537+00	0.583625	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	074c158dd521	2026-02-14 21:50:00.652644+00
52	failed_job_retries	Failed Job Retry Processing	2026-02-14 22:00:00.158903+00	2026-02-14 22:00:00.38377+00	0.224867	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	074c158dd521	2026-02-14 22:00:00.389809+00
53	failed_job_retries	Failed Job Retry Processing	2026-02-14 22:00:00.172568+00	2026-02-14 22:00:00.603766+00	0.431198	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	074c158dd521	2026-02-14 22:00:00.61099+00
54	failed_job_retries	Failed Job Retry Processing	2026-02-14 22:00:00.110337+00	2026-02-14 22:00:00.744759+00	0.634422	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	074c158dd521	2026-02-14 22:00:00.749264+00
55	failed_job_retries	Failed Job Retry Processing	2026-02-14 22:00:00.164283+00	2026-02-14 22:00:00.896962+00	0.732679	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	074c158dd521	2026-02-14 22:00:00.905387+00
56	failed_job_retries	Failed Job Retry Processing	2026-02-14 22:10:00.034133+00	2026-02-14 22:10:00.062289+00	0.028156	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	074c158dd521	2026-02-14 22:10:00.066686+00
57	failed_job_retries	Failed Job Retry Processing	2026-02-14 22:10:00.041467+00	2026-02-14 22:10:00.071457+00	0.02999	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	074c158dd521	2026-02-14 22:10:00.07443+00
58	failed_job_retries	Failed Job Retry Processing	2026-02-14 22:10:00.039336+00	2026-02-14 22:10:00.071986+00	0.03265	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	074c158dd521	2026-02-14 22:10:00.074604+00
59	failed_job_retries	Failed Job Retry Processing	2026-02-14 22:10:00.039518+00	2026-02-14 22:10:00.070806+00	0.031288	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	074c158dd521	2026-02-14 22:10:00.075844+00
60	failed_job_retries	Failed Job Retry Processing	2026-02-14 22:20:00.057634+00	2026-02-14 22:20:00.101541+00	0.043907	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	074c158dd521	2026-02-14 22:20:00.111916+00
61	failed_job_retries	Failed Job Retry Processing	2026-02-14 22:20:00.054846+00	2026-02-14 22:20:00.102006+00	0.04716	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	074c158dd521	2026-02-14 22:20:00.116697+00
62	failed_job_retries	Failed Job Retry Processing	2026-02-14 22:20:00.041236+00	2026-02-14 22:20:00.104012+00	0.062776	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	074c158dd521	2026-02-14 22:20:00.131107+00
63	failed_job_retries	Failed Job Retry Processing	2026-02-14 22:20:00.205166+00	2026-02-14 22:20:00.233915+00	0.028749	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	074c158dd521	2026-02-14 22:20:00.243912+00
64	failed_job_retries	Failed Job Retry Processing	2026-02-14 22:30:00.127411+00	2026-02-14 22:30:00.255225+00	0.127814	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	074c158dd521	2026-02-14 22:30:00.267352+00
65	failed_job_retries	Failed Job Retry Processing	2026-02-14 22:30:00.116976+00	2026-02-14 22:30:00.411429+00	0.294453	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	074c158dd521	2026-02-14 22:30:00.418447+00
66	failed_job_retries	Failed Job Retry Processing	2026-02-14 22:30:00.108034+00	2026-02-14 22:30:00.352756+00	0.244722	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	074c158dd521	2026-02-14 22:30:00.404389+00
67	failed_job_retries	Failed Job Retry Processing	2026-02-14 22:30:00.129703+00	2026-02-14 22:30:00.438162+00	0.308459	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	074c158dd521	2026-02-14 22:30:00.443672+00
68	failed_job_retries	Failed Job Retry Processing	2026-02-14 22:40:00.035084+00	2026-02-14 22:40:00.065367+00	0.030283	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	074c158dd521	2026-02-14 22:40:00.073645+00
69	failed_job_retries	Failed Job Retry Processing	2026-02-14 22:40:00.032053+00	2026-02-14 22:40:00.082986+00	0.050933	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	074c158dd521	2026-02-14 22:40:00.08754+00
70	failed_job_retries	Failed Job Retry Processing	2026-02-14 22:40:00.029957+00	2026-02-14 22:40:00.134645+00	0.104688	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	074c158dd521	2026-02-14 22:40:00.138553+00
71	failed_job_retries	Failed Job Retry Processing	2026-02-14 22:40:00.039003+00	2026-02-14 22:40:00.145104+00	0.106101	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	074c158dd521	2026-02-14 22:40:00.151025+00
72	failed_job_retries	Failed Job Retry Processing	2026-02-14 22:50:00.03105+00	2026-02-14 22:50:00.042549+00	0.011499	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	074c158dd521	2026-02-14 22:50:00.045745+00
73	failed_job_retries	Failed Job Retry Processing	2026-02-14 22:50:00.036604+00	2026-02-14 22:50:00.077138+00	0.040534	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	074c158dd521	2026-02-14 22:50:00.079304+00
74	failed_job_retries	Failed Job Retry Processing	2026-02-14 22:50:00.034912+00	2026-02-14 22:50:00.127524+00	0.092612	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	074c158dd521	2026-02-14 22:50:00.130327+00
75	failed_job_retries	Failed Job Retry Processing	2026-02-14 22:50:00.043429+00	2026-02-14 22:50:00.252417+00	0.208988	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	074c158dd521	2026-02-14 22:50:00.342564+00
76	failed_job_retries	Failed Job Retry Processing	2026-02-14 23:00:00.168111+00	2026-02-14 23:00:00.231992+00	0.063881	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	074c158dd521	2026-02-14 23:00:00.239415+00
77	failed_job_retries	Failed Job Retry Processing	2026-02-14 23:00:00.16492+00	2026-02-14 23:00:00.231962+00	0.067042	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	074c158dd521	2026-02-14 23:00:00.242772+00
78	failed_job_retries	Failed Job Retry Processing	2026-02-14 23:00:00.161953+00	2026-02-14 23:00:00.271515+00	0.109562	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	074c158dd521	2026-02-14 23:00:00.277509+00
79	failed_job_retries	Failed Job Retry Processing	2026-02-14 23:00:00.158548+00	2026-02-14 23:00:16.495886+00	16.337338	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	074c158dd521	2026-02-14 23:00:16.669236+00
80	failed_job_retries	Failed Job Retry Processing	2026-02-14 23:10:00.026554+00	2026-02-14 23:10:00.057651+00	0.031097	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	074c158dd521	2026-02-14 23:10:00.068609+00
81	failed_job_retries	Failed Job Retry Processing	2026-02-14 23:10:00.044446+00	2026-02-14 23:10:00.07846+00	0.034014	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	074c158dd521	2026-02-14 23:10:00.086069+00
82	failed_job_retries	Failed Job Retry Processing	2026-02-14 23:10:00.030523+00	2026-02-14 23:10:00.081376+00	0.050853	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	074c158dd521	2026-02-14 23:10:00.089401+00
83	failed_job_retries	Failed Job Retry Processing	2026-02-14 23:10:00.053965+00	2026-02-14 23:10:00.102066+00	0.048101	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	074c158dd521	2026-02-14 23:10:00.10788+00
85	failed_job_retries	Failed Job Retry Processing	2026-02-14 23:20:00.054083+00	2026-02-14 23:20:00.073257+00	0.019174	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	074c158dd521	2026-02-14 23:20:00.085747+00
84	failed_job_retries	Failed Job Retry Processing	2026-02-14 23:20:00.046719+00	2026-02-14 23:20:00.080158+00	0.033439	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	074c158dd521	2026-02-14 23:20:00.084051+00
86	failed_job_retries	Failed Job Retry Processing	2026-02-14 23:20:00.062831+00	2026-02-14 23:20:00.110134+00	0.047303	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	074c158dd521	2026-02-14 23:20:00.118282+00
87	failed_job_retries	Failed Job Retry Processing	2026-02-14 23:20:00.051014+00	2026-02-14 23:20:00.115986+00	0.064972	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	074c158dd521	2026-02-14 23:20:00.121816+00
88	failed_job_retries	Failed Job Retry Processing	2026-02-14 23:30:00.11678+00	2026-02-14 23:30:00.164284+00	0.047504	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	074c158dd521	2026-02-14 23:30:00.176863+00
94	failed_job_retries	Failed Job Retry Processing	2026-02-14 23:40:00.05007+00	2026-02-14 23:40:00.11512+00	0.06505	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	074c158dd521	2026-02-14 23:40:00.117642+00
89	failed_job_retries	Failed Job Retry Processing	2026-02-14 23:30:00.11281+00	2026-02-14 23:30:00.185962+00	0.073152	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	074c158dd521	2026-02-14 23:30:00.190731+00
92	failed_job_retries	Failed Job Retry Processing	2026-02-14 23:40:00.033143+00	2026-02-14 23:40:00.052893+00	0.01975	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	074c158dd521	2026-02-14 23:40:00.056203+00
90	failed_job_retries	Failed Job Retry Processing	2026-02-14 23:30:00.140244+00	2026-02-14 23:30:00.192335+00	0.052091	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	074c158dd521	2026-02-14 23:30:00.195189+00
96	failed_job_retries	Failed Job Retry Processing	2026-02-14 23:50:00.041906+00	2026-02-14 23:50:00.060032+00	0.018126	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	074c158dd521	2026-02-14 23:50:00.066063+00
91	failed_job_retries	Failed Job Retry Processing	2026-02-14 23:30:00.172437+00	2026-02-14 23:30:00.218911+00	0.046474	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	074c158dd521	2026-02-14 23:30:00.224397+00
93	failed_job_retries	Failed Job Retry Processing	2026-02-14 23:40:00.050663+00	2026-02-14 23:40:00.061032+00	0.010369	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	074c158dd521	2026-02-14 23:40:00.06449+00
95	failed_job_retries	Failed Job Retry Processing	2026-02-14 23:40:00.055987+00	2026-02-14 23:40:00.133352+00	0.077365	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	074c158dd521	2026-02-14 23:40:00.136284+00
97	failed_job_retries	Failed Job Retry Processing	2026-02-14 23:50:00.034122+00	2026-02-14 23:50:00.047113+00	0.012991	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	074c158dd521	2026-02-14 23:50:00.063797+00
98	failed_job_retries	Failed Job Retry Processing	2026-02-14 23:50:00.029941+00	2026-02-14 23:50:00.065466+00	0.035525	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	074c158dd521	2026-02-14 23:50:00.068503+00
99	failed_job_retries	Failed Job Retry Processing	2026-02-14 23:50:00.051978+00	2026-02-14 23:50:00.086263+00	0.034285	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	074c158dd521	2026-02-14 23:50:00.089692+00
100	failed_job_retries	Failed Job Retry Processing	2026-02-15 00:00:00.747639+00	2026-02-15 00:00:01.282562+00	0.534923	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	074c158dd521	2026-02-15 00:00:01.286934+00
101	failed_job_retries	Failed Job Retry Processing	2026-02-15 00:00:01.015755+00	2026-02-15 00:00:08.462295+00	7.44654	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	074c158dd521	2026-02-15 00:00:08.468565+00
102	failed_job_retries	Failed Job Retry Processing	2026-02-15 00:00:02.217989+00	2026-02-15 00:00:10.895542+00	8.677553	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	074c158dd521	2026-02-15 00:00:11.10653+00
103	failed_job_retries	Failed Job Retry Processing	2026-02-15 00:00:03.667738+00	2026-02-15 00:00:12.74851+00	9.080772	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	074c158dd521	2026-02-15 00:00:12.931732+00
104	failed_job_retries	Failed Job Retry Processing	2026-02-15 00:10:00.045212+00	2026-02-15 00:10:00.08365+00	0.038438	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	074c158dd521	2026-02-15 00:10:00.085051+00
105	failed_job_retries	Failed Job Retry Processing	2026-02-15 00:10:00.046036+00	2026-02-15 00:10:00.092298+00	0.046262	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	074c158dd521	2026-02-15 00:10:00.098895+00
106	failed_job_retries	Failed Job Retry Processing	2026-02-15 00:10:00.053321+00	2026-02-15 00:10:00.098292+00	0.044971	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	074c158dd521	2026-02-15 00:10:00.101545+00
107	failed_job_retries	Failed Job Retry Processing	2026-02-15 00:10:00.049115+00	2026-02-15 00:10:00.102332+00	0.053217	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	074c158dd521	2026-02-15 00:10:00.10448+00
108	failed_job_retries	Failed Job Retry Processing	2026-02-15 00:20:00.056814+00	2026-02-15 00:20:00.095958+00	0.039144	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	074c158dd521	2026-02-15 00:20:00.10992+00
109	failed_job_retries	Failed Job Retry Processing	2026-02-15 00:20:00.062879+00	2026-02-15 00:20:00.118424+00	0.055545	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	074c158dd521	2026-02-15 00:20:00.126331+00
110	failed_job_retries	Failed Job Retry Processing	2026-02-15 00:20:00.051631+00	2026-02-15 00:20:00.091481+00	0.03985	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	074c158dd521	2026-02-15 00:20:00.153571+00
111	failed_job_retries	Failed Job Retry Processing	2026-02-15 00:20:00.099952+00	2026-02-15 00:20:00.224822+00	0.12487	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	074c158dd521	2026-02-15 00:20:00.420133+00
112	failed_job_retries	Failed Job Retry Processing	2026-02-15 00:30:00.252024+00	2026-02-15 00:30:00.527064+00	0.27504	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	074c158dd521	2026-02-15 00:30:00.53466+00
113	failed_job_retries	Failed Job Retry Processing	2026-02-15 00:30:00.269724+00	2026-02-15 00:30:00.636444+00	0.36672	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	074c158dd521	2026-02-15 00:30:00.646955+00
114	failed_job_retries	Failed Job Retry Processing	2026-02-15 00:30:00.335714+00	2026-02-15 00:30:00.679495+00	0.343781	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	074c158dd521	2026-02-15 00:30:00.688196+00
115	failed_job_retries	Failed Job Retry Processing	2026-02-15 00:30:00.522401+00	2026-02-15 00:30:01.563286+00	1.040885	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	074c158dd521	2026-02-15 00:30:01.60131+00
116	failed_job_retries	Failed Job Retry Processing	2026-02-15 00:40:00.034121+00	2026-02-15 00:40:00.05279+00	0.018669	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	074c158dd521	2026-02-15 00:40:00.056648+00
117	failed_job_retries	Failed Job Retry Processing	2026-02-15 00:40:00.038043+00	2026-02-15 00:40:00.046961+00	0.008918	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	074c158dd521	2026-02-15 00:40:00.053842+00
118	failed_job_retries	Failed Job Retry Processing	2026-02-15 00:40:00.029605+00	2026-02-15 00:40:00.043306+00	0.013701	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	074c158dd521	2026-02-15 00:40:00.050427+00
119	failed_job_retries	Failed Job Retry Processing	2026-02-15 00:40:00.039932+00	2026-02-15 00:40:00.103658+00	0.063726	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	074c158dd521	2026-02-15 00:40:00.10993+00
120	failed_job_retries	Failed Job Retry Processing	2026-02-15 00:50:00.039324+00	2026-02-15 00:50:00.087972+00	0.048648	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	074c158dd521	2026-02-15 00:50:00.092006+00
121	failed_job_retries	Failed Job Retry Processing	2026-02-15 00:50:00.052973+00	2026-02-15 00:50:00.086967+00	0.033994	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	074c158dd521	2026-02-15 00:50:00.091266+00
122	failed_job_retries	Failed Job Retry Processing	2026-02-15 00:50:00.054296+00	2026-02-15 00:50:00.083698+00	0.029402	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	074c158dd521	2026-02-15 00:50:00.096967+00
123	failed_job_retries	Failed Job Retry Processing	2026-02-15 00:50:00.059322+00	2026-02-15 00:50:00.171929+00	0.112607	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	074c158dd521	2026-02-15 00:50:00.177376+00
124	failed_job_retries	Failed Job Retry Processing	2026-02-15 01:00:00.18289+00	2026-02-15 01:00:00.462566+00	0.279676	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	074c158dd521	2026-02-15 01:00:00.469204+00
125	failed_job_retries	Failed Job Retry Processing	2026-02-15 01:00:00.20974+00	2026-02-15 01:00:07.278332+00	7.068592	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	074c158dd521	2026-02-15 01:00:07.370877+00
126	failed_job_retries	Failed Job Retry Processing	2026-02-15 01:00:00.381389+00	2026-02-15 01:00:09.994912+00	9.613523	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	074c158dd521	2026-02-15 01:00:10.483917+00
127	failed_job_retries	Failed Job Retry Processing	2026-02-15 01:00:00.221754+00	2026-02-15 01:00:25.538307+00	25.316553	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	074c158dd521	2026-02-15 01:00:25.570976+00
128	failed_job_retries	Failed Job Retry Processing	2026-02-15 01:10:00.086231+00	2026-02-15 01:10:00.095048+00	0.008817	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	074c158dd521	2026-02-15 01:10:00.102776+00
129	failed_job_retries	Failed Job Retry Processing	2026-02-15 01:10:00.1148+00	2026-02-15 01:10:00.158083+00	0.043283	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	074c158dd521	2026-02-15 01:10:00.164081+00
130	failed_job_retries	Failed Job Retry Processing	2026-02-15 01:10:00.127292+00	2026-02-15 01:10:00.183041+00	0.055749	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	074c158dd521	2026-02-15 01:10:00.203746+00
131	failed_job_retries	Failed Job Retry Processing	2026-02-15 01:10:00.096245+00	2026-02-15 01:10:00.13911+00	0.042865	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	074c158dd521	2026-02-15 01:10:00.305771+00
132	failed_job_retries	Failed Job Retry Processing	2026-02-15 01:20:00.053508+00	2026-02-15 01:20:00.228919+00	0.175411	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	074c158dd521	2026-02-15 01:20:00.275244+00
133	failed_job_retries	Failed Job Retry Processing	2026-02-15 01:40:00.052888+00	2026-02-15 01:40:00.093899+00	0.041011	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	afff07d2f111	2026-02-15 01:40:00.105608+00
134	failed_job_retries	Failed Job Retry Processing	2026-02-15 01:40:00.050813+00	2026-02-15 01:40:00.100631+00	0.049818	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	afff07d2f111	2026-02-15 01:40:00.120999+00
135	failed_job_retries	Failed Job Retry Processing	2026-02-15 01:40:00.085951+00	2026-02-15 01:40:00.196848+00	0.110897	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	afff07d2f111	2026-02-15 01:40:00.270653+00
136	failed_job_retries	Failed Job Retry Processing	2026-02-15 01:40:00.180919+00	2026-02-15 01:40:00.377733+00	0.196814	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	afff07d2f111	2026-02-15 01:40:00.500378+00
137	failed_job_retries	Failed Job Retry Processing	2026-02-15 01:50:00.054839+00	2026-02-15 01:50:00.062528+00	0.007689	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	afff07d2f111	2026-02-15 01:50:00.067419+00
138	failed_job_retries	Failed Job Retry Processing	2026-02-15 01:50:00.038484+00	2026-02-15 01:50:00.061947+00	0.023463	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	afff07d2f111	2026-02-15 01:50:00.066534+00
139	failed_job_retries	Failed Job Retry Processing	2026-02-15 01:50:00.030099+00	2026-02-15 01:50:00.061643+00	0.031544	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	afff07d2f111	2026-02-15 01:50:00.0697+00
140	failed_job_retries	Failed Job Retry Processing	2026-02-15 01:50:00.054477+00	2026-02-15 01:50:00.080369+00	0.025892	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	afff07d2f111	2026-02-15 01:50:00.084275+00
141	failed_job_retries	Failed Job Retry Processing	2026-02-15 02:00:00.23709+00	2026-02-15 02:00:00.983729+00	0.746639	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	e50d9da82377	2026-02-15 02:00:01.028777+00
143	daily_fine_calculation	Daily Overdue Fine Calculation	2026-02-15 02:00:00.499133+00	2026-02-15 02:00:01.070841+00	0.571708	f	(sqlalchemy.dialects.postgresql.asyncpg.Error) <class 'asyncpg.exceptions.FeatureNotSupportedError'>: FOR UPDATE cannot be applied to the nullable side of an outer join\n[SQL: SELECT checkouts.id, checkouts.user_id, checkouts.item_id, checkouts.item_copy_id, checkouts.status, checkouts.checked_out_at, checkouts.due_date, checkouts.returned_at, checkouts.renewal_count, checkouts.last_overdue_days_processed, users_1.id AS id_1, users_1.email, users_1.password_hash, users_1.first_name, users_1.last_name, users_1.role, users_1.is_active, users_1.patron_status, users_1.suspension_reason, users_1.suspended_until, users_1.suspended_at, users_1.suspended_by_id, users_1.block_reason, users_1.blocked_at, users_1.blocked_by_id, users_1.date_of_death, users_1.deceased_marked_at, users_1.deceased_marked_by_id, users_1.estate_contact_name, users_1.estate_contact_email, users_1.estate_contact_phone, users_1.estate_followup_required, users_1.estate_followup_notes, users_1.library_card, users_1.phone, users_1.address, users_1.notice_preference, users_1.address_line1, users_1.address_line2, users_1.city, users_1.state, users_1.zip_code, users_1.country, users_1.address_status, users_1.address_verified_at, users_1.address_returned_mail_count, users_1.address_last_returned_at, users_1.emergency_contact_name, users_1.emergency_contact_phone, users_1.preferred_contact_method, users_1.language_preference, users_1.accessibility_needs, users_1.patron_type, users_1.custom_fields, users_1.photo_url, users_1.date_of_birth, users_1.parent_guardian_id, users_1.parental_consent_given, users_1.parental_consent_date, users_1.parental_consent_email, users_1.parental_consent_token, users_1.parental_consent_token_expires, users_1.deletion_requested_at, users_1.deletion_scheduled_for, users_1.reading_minutes_owed, users_1.reading_minutes_logged, users_1.failed_login_attempts, users_1.locked_until, users_1.reset_token, users_1.reset_token_expires, users_1.email_verified, users_1.verification_token, users_1.verification_token_expires, users_1.track_reading_history, users_1.discreet_receipts, users_1.allow_staff_access_to_history, users_1.notification_frequency, users_1.onboarding_completed_at, users_1.onboarding_version, users_1.onboarding_skipped, users_1.show_tooltips, users_1.show_feature_highlights, users_1.first_login_at, users_1.getting_started_progress, users_1.last_login, users_1.card_expires_at, users_1.home_branch_id, users_1.home_library_system_id, users_1.work_branch_id, users_1.created_at, users_1.updated_at, catalog_items_1.id AS id_2, catalog_items_1.title, catalog_items_1.author, catalog_items_1.item_type, catalog_items_1.status AS status_1, catalog_items_1.isbn, catalog_items_1.publisher, catalog_items_1.publication_year, catalog_items_1.edition, catalog_items_1.description, catalog_items_1.subjects, catalog_items_1.series_name, catalog_items_1.series_number, catalog_items_1.cover_url, catalog_items_1.page_count, catalog_items_1.director, catalog_items_1.actors, catalog_items_1.runtime_minutes, catalog_items_1.media_format, catalog_items_1.content_rating, catalog_items_1.disc_count, catalog_items_1.studio, catalog_items_1.artist, catalog_items_1.track_count, catalog_items_1.music_genre, catalog_items_1.platform, catalog_items_1.player_count, catalog_items_1.game_genre, catalog_items_1.brand, catalog_items_1.model_number, catalog_items_1.dimensions, catalog_items_1.material, catalog_items_1.kit_contents, catalog_items_1.location, catalog_items_1.barcode, catalog_items_1.call_number, catalog_items_1.dewey_decimal, catalog_items_1.lc_classification, catalog_items_1.cataloging_status, catalog_items_1.cataloged_at, catalog_items_1.cataloged_by_id, catalog_items_1.share_count, catalog_items_1.sensitivity_level, catalog_items_1.total_checkouts, catalog_items_1.created_at AS created_at_1, catalog_items_1.updated_at AS updated_at_1, item_copies_1.id AS id_3, item_copies_1.catalog_item_id, item_copies_1.barcode AS barcode_1, item_copies_1.copy_number, item_copies_1.condition, item_copies_1.acquisition_date, item_copies_1.acquisition_source, item_copies_1.purchase_order_item_id, item_copies_1.location AS location_1, item_copies_1.replacement_cost, item_copies_1.notes, item_copies_1.is_fragile, item_copies_1.handling_instructions, item_copies_1.created_at AS created_at_2, item_copies_1.updated_at AS updated_at_2 \nFROM checkouts LEFT OUTER JOIN users AS users_1 ON users_1.id = checkouts.user_id LEFT OUTER JOIN catalog_items AS catalog_items_1 ON catalog_items_1.id = checkouts.item_id LEFT OUTER JOIN item_copies AS item_copies_1 ON item_copies_1.id = checkouts.item_copy_id \nWHERE checkouts.due_date < $1::TIMESTAMP WITH TIME ZONE AND checkouts.status IN ($2::checkoutstatus, $3::checkoutstatus) AND checkouts.returned_at IS NULL FOR UPDATE SKIP LOCKED]\n[parameters: (datetime.datetime(2026, 2, 15, 2, 0, 0, 516742, tzinfo=datetime.timezone.utc), 'active', 'overdue')]\n(Background on this error at: https://sqlalche.me/e/20/dbapi)	DBAPIError	0	0	0	null	f	\N	e50d9da82377	2026-02-15 02:00:01.078984+00
142	daily_fine_calculation	Daily Overdue Fine Calculation	2026-02-15 02:00:00.220664+00	2026-02-15 02:00:01.015019+00	0.794355	f	(sqlalchemy.dialects.postgresql.asyncpg.Error) <class 'asyncpg.exceptions.FeatureNotSupportedError'>: FOR UPDATE cannot be applied to the nullable side of an outer join\n[SQL: SELECT checkouts.id, checkouts.user_id, checkouts.item_id, checkouts.item_copy_id, checkouts.status, checkouts.checked_out_at, checkouts.due_date, checkouts.returned_at, checkouts.renewal_count, checkouts.last_overdue_days_processed, users_1.id AS id_1, users_1.email, users_1.password_hash, users_1.first_name, users_1.last_name, users_1.role, users_1.is_active, users_1.patron_status, users_1.suspension_reason, users_1.suspended_until, users_1.suspended_at, users_1.suspended_by_id, users_1.block_reason, users_1.blocked_at, users_1.blocked_by_id, users_1.date_of_death, users_1.deceased_marked_at, users_1.deceased_marked_by_id, users_1.estate_contact_name, users_1.estate_contact_email, users_1.estate_contact_phone, users_1.estate_followup_required, users_1.estate_followup_notes, users_1.library_card, users_1.phone, users_1.address, users_1.notice_preference, users_1.address_line1, users_1.address_line2, users_1.city, users_1.state, users_1.zip_code, users_1.country, users_1.address_status, users_1.address_verified_at, users_1.address_returned_mail_count, users_1.address_last_returned_at, users_1.emergency_contact_name, users_1.emergency_contact_phone, users_1.preferred_contact_method, users_1.language_preference, users_1.accessibility_needs, users_1.patron_type, users_1.custom_fields, users_1.photo_url, users_1.date_of_birth, users_1.parent_guardian_id, users_1.parental_consent_given, users_1.parental_consent_date, users_1.parental_consent_email, users_1.parental_consent_token, users_1.parental_consent_token_expires, users_1.deletion_requested_at, users_1.deletion_scheduled_for, users_1.reading_minutes_owed, users_1.reading_minutes_logged, users_1.failed_login_attempts, users_1.locked_until, users_1.reset_token, users_1.reset_token_expires, users_1.email_verified, users_1.verification_token, users_1.verification_token_expires, users_1.track_reading_history, users_1.discreet_receipts, users_1.allow_staff_access_to_history, users_1.notification_frequency, users_1.onboarding_completed_at, users_1.onboarding_version, users_1.onboarding_skipped, users_1.show_tooltips, users_1.show_feature_highlights, users_1.first_login_at, users_1.getting_started_progress, users_1.last_login, users_1.card_expires_at, users_1.home_branch_id, users_1.home_library_system_id, users_1.work_branch_id, users_1.created_at, users_1.updated_at, catalog_items_1.id AS id_2, catalog_items_1.title, catalog_items_1.author, catalog_items_1.item_type, catalog_items_1.status AS status_1, catalog_items_1.isbn, catalog_items_1.publisher, catalog_items_1.publication_year, catalog_items_1.edition, catalog_items_1.description, catalog_items_1.subjects, catalog_items_1.series_name, catalog_items_1.series_number, catalog_items_1.cover_url, catalog_items_1.page_count, catalog_items_1.director, catalog_items_1.actors, catalog_items_1.runtime_minutes, catalog_items_1.media_format, catalog_items_1.content_rating, catalog_items_1.disc_count, catalog_items_1.studio, catalog_items_1.artist, catalog_items_1.track_count, catalog_items_1.music_genre, catalog_items_1.platform, catalog_items_1.player_count, catalog_items_1.game_genre, catalog_items_1.brand, catalog_items_1.model_number, catalog_items_1.dimensions, catalog_items_1.material, catalog_items_1.kit_contents, catalog_items_1.location, catalog_items_1.barcode, catalog_items_1.call_number, catalog_items_1.dewey_decimal, catalog_items_1.lc_classification, catalog_items_1.cataloging_status, catalog_items_1.cataloged_at, catalog_items_1.cataloged_by_id, catalog_items_1.share_count, catalog_items_1.sensitivity_level, catalog_items_1.total_checkouts, catalog_items_1.created_at AS created_at_1, catalog_items_1.updated_at AS updated_at_1, item_copies_1.id AS id_3, item_copies_1.catalog_item_id, item_copies_1.barcode AS barcode_1, item_copies_1.copy_number, item_copies_1.condition, item_copies_1.acquisition_date, item_copies_1.acquisition_source, item_copies_1.purchase_order_item_id, item_copies_1.location AS location_1, item_copies_1.replacement_cost, item_copies_1.notes, item_copies_1.is_fragile, item_copies_1.handling_instructions, item_copies_1.created_at AS created_at_2, item_copies_1.updated_at AS updated_at_2 \nFROM checkouts LEFT OUTER JOIN users AS users_1 ON users_1.id = checkouts.user_id LEFT OUTER JOIN catalog_items AS catalog_items_1 ON catalog_items_1.id = checkouts.item_id LEFT OUTER JOIN item_copies AS item_copies_1 ON item_copies_1.id = checkouts.item_copy_id \nWHERE checkouts.due_date < $1::TIMESTAMP WITH TIME ZONE AND checkouts.status IN ($2::checkoutstatus, $3::checkoutstatus) AND checkouts.returned_at IS NULL FOR UPDATE SKIP LOCKED]\n[parameters: (datetime.datetime(2026, 2, 15, 2, 0, 0, 227729, tzinfo=datetime.timezone.utc), 'active', 'overdue')]\n(Background on this error at: https://sqlalche.me/e/20/dbapi)	DBAPIError	0	0	0	null	f	\N	e50d9da82377	2026-02-15 02:00:01.068996+00
144	failed_job_retries	Failed Job Retry Processing	2026-02-15 02:00:00.525097+00	2026-02-15 02:00:01.072308+00	0.547211	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	e50d9da82377	2026-02-15 02:00:01.124699+00
145	daily_fine_calculation	Daily Overdue Fine Calculation	2026-02-15 02:00:00.803926+00	2026-02-15 02:00:04.40907+00	3.605144	f	(sqlalchemy.dialects.postgresql.asyncpg.Error) <class 'asyncpg.exceptions.FeatureNotSupportedError'>: FOR UPDATE cannot be applied to the nullable side of an outer join\n[SQL: SELECT checkouts.id, checkouts.user_id, checkouts.item_id, checkouts.item_copy_id, checkouts.status, checkouts.checked_out_at, checkouts.due_date, checkouts.returned_at, checkouts.renewal_count, checkouts.last_overdue_days_processed, users_1.id AS id_1, users_1.email, users_1.password_hash, users_1.first_name, users_1.last_name, users_1.role, users_1.is_active, users_1.patron_status, users_1.suspension_reason, users_1.suspended_until, users_1.suspended_at, users_1.suspended_by_id, users_1.block_reason, users_1.blocked_at, users_1.blocked_by_id, users_1.date_of_death, users_1.deceased_marked_at, users_1.deceased_marked_by_id, users_1.estate_contact_name, users_1.estate_contact_email, users_1.estate_contact_phone, users_1.estate_followup_required, users_1.estate_followup_notes, users_1.library_card, users_1.phone, users_1.address, users_1.notice_preference, users_1.address_line1, users_1.address_line2, users_1.city, users_1.state, users_1.zip_code, users_1.country, users_1.address_status, users_1.address_verified_at, users_1.address_returned_mail_count, users_1.address_last_returned_at, users_1.emergency_contact_name, users_1.emergency_contact_phone, users_1.preferred_contact_method, users_1.language_preference, users_1.accessibility_needs, users_1.patron_type, users_1.custom_fields, users_1.photo_url, users_1.date_of_birth, users_1.parent_guardian_id, users_1.parental_consent_given, users_1.parental_consent_date, users_1.parental_consent_email, users_1.parental_consent_token, users_1.parental_consent_token_expires, users_1.deletion_requested_at, users_1.deletion_scheduled_for, users_1.reading_minutes_owed, users_1.reading_minutes_logged, users_1.failed_login_attempts, users_1.locked_until, users_1.reset_token, users_1.reset_token_expires, users_1.email_verified, users_1.verification_token, users_1.verification_token_expires, users_1.track_reading_history, users_1.discreet_receipts, users_1.allow_staff_access_to_history, users_1.notification_frequency, users_1.onboarding_completed_at, users_1.onboarding_version, users_1.onboarding_skipped, users_1.show_tooltips, users_1.show_feature_highlights, users_1.first_login_at, users_1.getting_started_progress, users_1.last_login, users_1.card_expires_at, users_1.home_branch_id, users_1.home_library_system_id, users_1.work_branch_id, users_1.created_at, users_1.updated_at, catalog_items_1.id AS id_2, catalog_items_1.title, catalog_items_1.author, catalog_items_1.item_type, catalog_items_1.status AS status_1, catalog_items_1.isbn, catalog_items_1.publisher, catalog_items_1.publication_year, catalog_items_1.edition, catalog_items_1.description, catalog_items_1.subjects, catalog_items_1.series_name, catalog_items_1.series_number, catalog_items_1.cover_url, catalog_items_1.page_count, catalog_items_1.director, catalog_items_1.actors, catalog_items_1.runtime_minutes, catalog_items_1.media_format, catalog_items_1.content_rating, catalog_items_1.disc_count, catalog_items_1.studio, catalog_items_1.artist, catalog_items_1.track_count, catalog_items_1.music_genre, catalog_items_1.platform, catalog_items_1.player_count, catalog_items_1.game_genre, catalog_items_1.brand, catalog_items_1.model_number, catalog_items_1.dimensions, catalog_items_1.material, catalog_items_1.kit_contents, catalog_items_1.location, catalog_items_1.barcode, catalog_items_1.call_number, catalog_items_1.dewey_decimal, catalog_items_1.lc_classification, catalog_items_1.cataloging_status, catalog_items_1.cataloged_at, catalog_items_1.cataloged_by_id, catalog_items_1.share_count, catalog_items_1.sensitivity_level, catalog_items_1.total_checkouts, catalog_items_1.created_at AS created_at_1, catalog_items_1.updated_at AS updated_at_1, item_copies_1.id AS id_3, item_copies_1.catalog_item_id, item_copies_1.barcode AS barcode_1, item_copies_1.copy_number, item_copies_1.condition, item_copies_1.acquisition_date, item_copies_1.acquisition_source, item_copies_1.purchase_order_item_id, item_copies_1.location AS location_1, item_copies_1.replacement_cost, item_copies_1.notes, item_copies_1.is_fragile, item_copies_1.handling_instructions, item_copies_1.created_at AS created_at_2, item_copies_1.updated_at AS updated_at_2 \nFROM checkouts LEFT OUTER JOIN users AS users_1 ON users_1.id = checkouts.user_id LEFT OUTER JOIN catalog_items AS catalog_items_1 ON catalog_items_1.id = checkouts.item_id LEFT OUTER JOIN item_copies AS item_copies_1 ON item_copies_1.id = checkouts.item_copy_id \nWHERE checkouts.due_date < $1::TIMESTAMP WITH TIME ZONE AND checkouts.status IN ($2::checkoutstatus, $3::checkoutstatus) AND checkouts.returned_at IS NULL FOR UPDATE SKIP LOCKED]\n[parameters: (datetime.datetime(2026, 2, 15, 2, 0, 1, 134058, tzinfo=datetime.timezone.utc), 'active', 'overdue')]\n(Background on this error at: https://sqlalche.me/e/20/dbapi)	DBAPIError	0	0	0	null	f	\N	e50d9da82377	2026-02-15 02:00:05.606918+00
146	failed_job_retries	Failed Job Retry Processing	2026-02-15 02:00:02.180331+00	2026-02-15 02:00:05.629325+00	3.448994	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	e50d9da82377	2026-02-15 02:00:05.653096+00
147	failed_job_retries	Failed Job Retry Processing	2026-02-15 02:00:02.925383+00	2026-02-15 02:00:09.27855+00	6.353167	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	e50d9da82377	2026-02-15 02:00:09.285019+00
148	daily_fine_calculation	Daily Overdue Fine Calculation	2026-02-15 02:00:01.060198+00	2026-02-15 02:00:08.747637+00	7.687439	f	(sqlalchemy.dialects.postgresql.asyncpg.Error) <class 'asyncpg.exceptions.FeatureNotSupportedError'>: FOR UPDATE cannot be applied to the nullable side of an outer join\n[SQL: SELECT checkouts.id, checkouts.user_id, checkouts.item_id, checkouts.item_copy_id, checkouts.status, checkouts.checked_out_at, checkouts.due_date, checkouts.returned_at, checkouts.renewal_count, checkouts.last_overdue_days_processed, users_1.id AS id_1, users_1.email, users_1.password_hash, users_1.first_name, users_1.last_name, users_1.role, users_1.is_active, users_1.patron_status, users_1.suspension_reason, users_1.suspended_until, users_1.suspended_at, users_1.suspended_by_id, users_1.block_reason, users_1.blocked_at, users_1.blocked_by_id, users_1.date_of_death, users_1.deceased_marked_at, users_1.deceased_marked_by_id, users_1.estate_contact_name, users_1.estate_contact_email, users_1.estate_contact_phone, users_1.estate_followup_required, users_1.estate_followup_notes, users_1.library_card, users_1.phone, users_1.address, users_1.notice_preference, users_1.address_line1, users_1.address_line2, users_1.city, users_1.state, users_1.zip_code, users_1.country, users_1.address_status, users_1.address_verified_at, users_1.address_returned_mail_count, users_1.address_last_returned_at, users_1.emergency_contact_name, users_1.emergency_contact_phone, users_1.preferred_contact_method, users_1.language_preference, users_1.accessibility_needs, users_1.patron_type, users_1.custom_fields, users_1.photo_url, users_1.date_of_birth, users_1.parent_guardian_id, users_1.parental_consent_given, users_1.parental_consent_date, users_1.parental_consent_email, users_1.parental_consent_token, users_1.parental_consent_token_expires, users_1.deletion_requested_at, users_1.deletion_scheduled_for, users_1.reading_minutes_owed, users_1.reading_minutes_logged, users_1.failed_login_attempts, users_1.locked_until, users_1.reset_token, users_1.reset_token_expires, users_1.email_verified, users_1.verification_token, users_1.verification_token_expires, users_1.track_reading_history, users_1.discreet_receipts, users_1.allow_staff_access_to_history, users_1.notification_frequency, users_1.onboarding_completed_at, users_1.onboarding_version, users_1.onboarding_skipped, users_1.show_tooltips, users_1.show_feature_highlights, users_1.first_login_at, users_1.getting_started_progress, users_1.last_login, users_1.card_expires_at, users_1.home_branch_id, users_1.home_library_system_id, users_1.work_branch_id, users_1.created_at, users_1.updated_at, catalog_items_1.id AS id_2, catalog_items_1.title, catalog_items_1.author, catalog_items_1.item_type, catalog_items_1.status AS status_1, catalog_items_1.isbn, catalog_items_1.publisher, catalog_items_1.publication_year, catalog_items_1.edition, catalog_items_1.description, catalog_items_1.subjects, catalog_items_1.series_name, catalog_items_1.series_number, catalog_items_1.cover_url, catalog_items_1.page_count, catalog_items_1.director, catalog_items_1.actors, catalog_items_1.runtime_minutes, catalog_items_1.media_format, catalog_items_1.content_rating, catalog_items_1.disc_count, catalog_items_1.studio, catalog_items_1.artist, catalog_items_1.track_count, catalog_items_1.music_genre, catalog_items_1.platform, catalog_items_1.player_count, catalog_items_1.game_genre, catalog_items_1.brand, catalog_items_1.model_number, catalog_items_1.dimensions, catalog_items_1.material, catalog_items_1.kit_contents, catalog_items_1.location, catalog_items_1.barcode, catalog_items_1.call_number, catalog_items_1.dewey_decimal, catalog_items_1.lc_classification, catalog_items_1.cataloging_status, catalog_items_1.cataloged_at, catalog_items_1.cataloged_by_id, catalog_items_1.share_count, catalog_items_1.sensitivity_level, catalog_items_1.total_checkouts, catalog_items_1.created_at AS created_at_1, catalog_items_1.updated_at AS updated_at_1, item_copies_1.id AS id_3, item_copies_1.catalog_item_id, item_copies_1.barcode AS barcode_1, item_copies_1.copy_number, item_copies_1.condition, item_copies_1.acquisition_date, item_copies_1.acquisition_source, item_copies_1.purchase_order_item_id, item_copies_1.location AS location_1, item_copies_1.replacement_cost, item_copies_1.notes, item_copies_1.is_fragile, item_copies_1.handling_instructions, item_copies_1.created_at AS created_at_2, item_copies_1.updated_at AS updated_at_2 \nFROM checkouts LEFT OUTER JOIN users AS users_1 ON users_1.id = checkouts.user_id LEFT OUTER JOIN catalog_items AS catalog_items_1 ON catalog_items_1.id = checkouts.item_id LEFT OUTER JOIN item_copies AS item_copies_1 ON item_copies_1.id = checkouts.item_copy_id \nWHERE checkouts.due_date < $1::TIMESTAMP WITH TIME ZONE AND checkouts.status IN ($2::checkoutstatus, $3::checkoutstatus) AND checkouts.returned_at IS NULL FOR UPDATE SKIP LOCKED]\n[parameters: (datetime.datetime(2026, 2, 15, 2, 0, 2, 504828, tzinfo=datetime.timezone.utc), 'active', 'overdue')]\n(Background on this error at: https://sqlalche.me/e/20/dbapi)	DBAPIError	0	0	0	null	f	\N	e50d9da82377	2026-02-15 02:00:09.25114+00
149	failed_job_retries	Failed Job Retry Processing	2026-02-15 02:10:00.077541+00	2026-02-15 02:10:07.836493+00	7.758952	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 02:10:07.843412+00
150	failed_job_retries	Failed Job Retry Processing	2026-02-15 02:10:00.074116+00	2026-02-15 02:10:25.106693+00	25.032577	f		TimeoutError	0	0	0	null	f	\N	ec8f749f3500	2026-02-15 02:10:25.172705+00
151	failed_job_retries	Failed Job Retry Processing	2026-02-15 02:10:00.075854+00	2026-02-15 02:10:27.180654+00	27.1048	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 02:10:27.188476+00
152	failed_job_retries	Failed Job Retry Processing	2026-02-15 02:20:00.042231+00	2026-02-15 02:20:00.08711+00	0.044879	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 02:20:00.094347+00
153	failed_job_retries	Failed Job Retry Processing	2026-02-15 02:20:00.06299+00	2026-02-15 02:20:00.102321+00	0.039331	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 02:20:00.109657+00
154	failed_job_retries	Failed Job Retry Processing	2026-02-15 02:20:00.08101+00	2026-02-15 02:20:00.155703+00	0.074693	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 02:20:00.243133+00
155	failed_job_retries	Failed Job Retry Processing	2026-02-15 02:20:00.087478+00	2026-02-15 02:20:00.23165+00	0.144172	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 02:20:00.313983+00
156	failed_job_retries	Failed Job Retry Processing	2026-02-15 02:30:00.079914+00	2026-02-15 02:30:00.446164+00	0.36625	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 02:30:00.448619+00
157	failed_job_retries	Failed Job Retry Processing	2026-02-15 02:30:00.089162+00	2026-02-15 02:30:00.446867+00	0.357705	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 02:30:00.449245+00
158	failed_job_retries	Failed Job Retry Processing	2026-02-15 02:30:00.088542+00	2026-02-15 02:30:00.506473+00	0.417931	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 02:30:00.512781+00
159	failed_job_retries	Failed Job Retry Processing	2026-02-15 02:30:00.091433+00	2026-02-15 02:30:00.676159+00	0.584726	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 02:30:00.680572+00
160	failed_job_retries	Failed Job Retry Processing	2026-02-15 02:40:00.025325+00	2026-02-15 02:40:00.04535+00	0.020025	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 02:40:00.0585+00
161	failed_job_retries	Failed Job Retry Processing	2026-02-15 02:40:00.03284+00	2026-02-15 02:40:00.068887+00	0.036047	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 02:40:00.081885+00
162	failed_job_retries	Failed Job Retry Processing	2026-02-15 02:40:00.024468+00	2026-02-15 02:40:00.073791+00	0.049323	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 02:40:00.083367+00
163	failed_job_retries	Failed Job Retry Processing	2026-02-15 02:40:00.022656+00	2026-02-15 02:40:00.177743+00	0.155087	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 02:40:00.191327+00
164	failed_job_retries	Failed Job Retry Processing	2026-02-15 02:50:00.041927+00	2026-02-15 02:50:00.085527+00	0.0436	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 02:50:00.113356+00
165	failed_job_retries	Failed Job Retry Processing	2026-02-15 02:50:00.04181+00	2026-02-15 02:50:00.081268+00	0.039458	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 02:50:00.109698+00
166	failed_job_retries	Failed Job Retry Processing	2026-02-15 02:50:00.046034+00	2026-02-15 02:50:00.095013+00	0.048979	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 02:50:00.12438+00
167	failed_job_retries	Failed Job Retry Processing	2026-02-15 02:50:00.066823+00	2026-02-15 02:50:00.179458+00	0.112635	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 02:50:00.204317+00
168	failed_job_retries	Failed Job Retry Processing	2026-02-15 03:00:00.172928+00	2026-02-15 03:00:00.871263+00	0.698335	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 03:00:00.891483+00
169	failed_job_retries	Failed Job Retry Processing	2026-02-15 03:00:00.17702+00	2026-02-15 03:00:00.892771+00	0.715751	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 03:00:00.902755+00
170	failed_job_retries	Failed Job Retry Processing	2026-02-15 03:00:00.207021+00	2026-02-15 03:00:03.077046+00	2.870025	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 03:00:03.096056+00
171	failed_job_retries	Failed Job Retry Processing	2026-02-15 03:00:00.201691+00	2026-02-15 03:00:03.499841+00	3.29815	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 03:00:03.519976+00
172	failed_job_retries	Failed Job Retry Processing	2026-02-15 03:10:00.051414+00	2026-02-15 03:10:00.085274+00	0.03386	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 03:10:00.268622+00
173	failed_job_retries	Failed Job Retry Processing	2026-02-15 03:10:00.044835+00	2026-02-15 03:10:00.255397+00	0.210562	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 03:10:00.403533+00
174	failed_job_retries	Failed Job Retry Processing	2026-02-15 03:10:00.03043+00	2026-02-15 03:10:00.405631+00	0.375201	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 03:10:00.409016+00
175	failed_job_retries	Failed Job Retry Processing	2026-02-15 03:10:00.046307+00	2026-02-15 03:10:00.376251+00	0.329944	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 03:10:00.473195+00
176	failed_job_retries	Failed Job Retry Processing	2026-02-15 03:20:00.056864+00	2026-02-15 03:20:00.101741+00	0.044877	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 03:20:00.132131+00
177	failed_job_retries	Failed Job Retry Processing	2026-02-15 03:20:00.075234+00	2026-02-15 03:20:00.105496+00	0.030262	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 03:20:00.123865+00
178	failed_job_retries	Failed Job Retry Processing	2026-02-15 03:20:00.071535+00	2026-02-15 03:20:00.151354+00	0.079819	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 03:20:00.162503+00
179	failed_job_retries	Failed Job Retry Processing	2026-02-15 03:20:00.087721+00	2026-02-15 03:20:00.160706+00	0.072985	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 03:20:00.164415+00
180	failed_job_retries	Failed Job Retry Processing	2026-02-15 03:30:00.179262+00	2026-02-15 03:30:00.390317+00	0.211055	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 03:30:00.399496+00
181	failed_job_retries	Failed Job Retry Processing	2026-02-15 03:30:00.256461+00	2026-02-15 03:30:00.436845+00	0.180384	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 03:30:00.442763+00
182	failed_job_retries	Failed Job Retry Processing	2026-02-15 03:30:00.244206+00	2026-02-15 03:30:00.403027+00	0.158821	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 03:30:00.523591+00
183	failed_job_retries	Failed Job Retry Processing	2026-02-15 03:30:00.211889+00	2026-02-15 03:30:00.661606+00	0.449717	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 03:30:00.66587+00
184	failed_job_retries	Failed Job Retry Processing	2026-02-15 03:40:00.026077+00	2026-02-15 03:40:00.051093+00	0.025016	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 03:40:00.055054+00
186	failed_job_retries	Failed Job Retry Processing	2026-02-15 03:40:00.028009+00	2026-02-15 03:40:00.048106+00	0.020097	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 03:40:00.058128+00
185	failed_job_retries	Failed Job Retry Processing	2026-02-15 03:40:00.033151+00	2026-02-15 03:40:00.051695+00	0.018544	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 03:40:00.056772+00
187	failed_job_retries	Failed Job Retry Processing	2026-02-15 03:40:00.036979+00	2026-02-15 03:40:00.09987+00	0.062891	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 03:40:00.104813+00
188	failed_job_retries	Failed Job Retry Processing	2026-02-15 03:50:00.053137+00	2026-02-15 03:50:00.096026+00	0.042889	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 03:50:00.105249+00
189	failed_job_retries	Failed Job Retry Processing	2026-02-15 03:50:00.05743+00	2026-02-15 03:50:00.139737+00	0.082307	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 03:50:00.156563+00
190	failed_job_retries	Failed Job Retry Processing	2026-02-15 03:50:00.069063+00	2026-02-15 03:50:00.196515+00	0.127452	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 03:50:00.370821+00
191	failed_job_retries	Failed Job Retry Processing	2026-02-15 03:50:00.061925+00	2026-02-15 03:50:00.193934+00	0.132009	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 03:50:00.383192+00
192	failed_job_retries	Failed Job Retry Processing	2026-02-15 04:00:00.256092+00	2026-02-15 04:00:00.646651+00	0.390559	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 04:00:00.659713+00
193	job_log_cleanup	Job Log Cleanup	2026-02-15 04:00:00.276216+00	2026-02-15 04:00:00.642559+00	0.366343	t	\N	\N	0	0	0	{"execution_logs_deleted": 0, "failed_records_deleted": 0}	f	\N	ec8f749f3500	2026-02-15 04:00:00.659217+00
194	failed_job_retries	Failed Job Retry Processing	2026-02-15 04:00:00.289861+00	2026-02-15 04:00:03.722919+00	3.433058	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 04:00:04.353923+00
195	job_log_cleanup	Job Log Cleanup	2026-02-15 04:00:00.477307+00	2026-02-15 04:00:04.043639+00	3.566332	t	\N	\N	0	0	0	{"execution_logs_deleted": 0, "failed_records_deleted": 0}	f	\N	ec8f749f3500	2026-02-15 04:00:04.440229+00
196	failed_job_retries	Failed Job Retry Processing	2026-02-15 04:00:00.300598+00	2026-02-15 04:00:05.536413+00	5.235815	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 04:00:05.630111+00
197	job_log_cleanup	Job Log Cleanup	2026-02-15 04:00:00.876683+00	2026-02-15 04:00:05.644507+00	4.767824	t	\N	\N	0	0	0	{"execution_logs_deleted": 0, "failed_records_deleted": 0}	f	\N	ec8f749f3500	2026-02-15 04:00:05.689436+00
198	failed_job_retries	Failed Job Retry Processing	2026-02-15 04:00:05.229067+00	2026-02-15 04:00:10.408539+00	5.179472	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 04:00:10.488882+00
199	job_log_cleanup	Job Log Cleanup	2026-02-15 04:00:06.254104+00	2026-02-15 04:00:10.541818+00	4.287714	t	\N	\N	0	0	0	{"execution_logs_deleted": 0, "failed_records_deleted": 0}	f	\N	ec8f749f3500	2026-02-15 04:00:10.546814+00
200	failed_job_retries	Failed Job Retry Processing	2026-02-15 04:10:00.049939+00	2026-02-15 04:10:00.084976+00	0.035037	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 04:10:00.09098+00
201	failed_job_retries	Failed Job Retry Processing	2026-02-15 04:10:00.044848+00	2026-02-15 04:10:00.087263+00	0.042415	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 04:10:00.097727+00
202	failed_job_retries	Failed Job Retry Processing	2026-02-15 04:10:00.081401+00	2026-02-15 04:10:00.184704+00	0.103303	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 04:10:00.253533+00
203	failed_job_retries	Failed Job Retry Processing	2026-02-15 04:10:00.151925+00	2026-02-15 04:10:00.370181+00	0.218256	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 04:10:00.47192+00
204	failed_job_retries	Failed Job Retry Processing	2026-02-15 04:20:00.048935+00	2026-02-15 04:20:00.121464+00	0.072529	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 04:20:00.134741+00
205	failed_job_retries	Failed Job Retry Processing	2026-02-15 04:20:00.095627+00	2026-02-15 04:20:00.141045+00	0.045418	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 04:20:00.143757+00
206	failed_job_retries	Failed Job Retry Processing	2026-02-15 04:20:00.095568+00	2026-02-15 04:20:00.174514+00	0.078946	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 04:20:00.178605+00
207	failed_job_retries	Failed Job Retry Processing	2026-02-15 04:20:00.116014+00	2026-02-15 04:20:00.20174+00	0.085726	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 04:20:00.21135+00
208	failed_job_retries	Failed Job Retry Processing	2026-02-15 04:30:00.131211+00	2026-02-15 04:30:00.502119+00	0.370908	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 04:30:00.523997+00
209	failed_job_retries	Failed Job Retry Processing	2026-02-15 04:30:00.176149+00	2026-02-15 04:30:00.549147+00	0.372998	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 04:30:00.554871+00
210	failed_job_retries	Failed Job Retry Processing	2026-02-15 04:30:00.186342+00	2026-02-15 04:30:00.70127+00	0.514928	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 04:30:00.756365+00
211	failed_job_retries	Failed Job Retry Processing	2026-02-15 04:30:00.193721+00	2026-02-15 04:30:00.862074+00	0.668353	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 04:30:00.949367+00
212	failed_job_retries	Failed Job Retry Processing	2026-02-15 04:40:00.024555+00	2026-02-15 04:40:00.046141+00	0.021586	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 04:40:00.063384+00
213	failed_job_retries	Failed Job Retry Processing	2026-02-15 04:40:00.044153+00	2026-02-15 04:40:00.124811+00	0.080658	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 04:40:00.132357+00
214	failed_job_retries	Failed Job Retry Processing	2026-02-15 04:40:00.030533+00	2026-02-15 04:40:00.215558+00	0.185025	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 04:40:00.227911+00
215	failed_job_retries	Failed Job Retry Processing	2026-02-15 04:40:00.030738+00	2026-02-15 04:40:00.225029+00	0.194291	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 04:40:00.235257+00
216	failed_job_retries	Failed Job Retry Processing	2026-02-15 04:50:00.057664+00	2026-02-15 04:50:00.077472+00	0.019808	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 04:50:00.081471+00
217	failed_job_retries	Failed Job Retry Processing	2026-02-15 04:50:00.079721+00	2026-02-15 04:50:00.143604+00	0.063883	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 04:50:00.149897+00
218	failed_job_retries	Failed Job Retry Processing	2026-02-15 04:50:00.076078+00	2026-02-15 04:50:00.260413+00	0.184335	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 04:50:00.265376+00
219	failed_job_retries	Failed Job Retry Processing	2026-02-15 04:50:00.04813+00	2026-02-15 04:50:00.282549+00	0.234419	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 04:50:00.285317+00
220	failed_job_retries	Failed Job Retry Processing	2026-02-15 05:00:00.064698+00	2026-02-15 05:00:00.513823+00	0.449125	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 05:00:00.535351+00
221	failed_job_retries	Failed Job Retry Processing	2026-02-15 05:00:00.073317+00	2026-02-15 05:00:00.537416+00	0.464099	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 05:00:00.560774+00
222	failed_job_retries	Failed Job Retry Processing	2026-02-15 05:00:00.079552+00	2026-02-15 05:00:00.947252+00	0.8677	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 05:00:00.98288+00
223	failed_job_retries	Failed Job Retry Processing	2026-02-15 05:00:00.081067+00	2026-02-15 05:00:01.343687+00	1.26262	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 05:00:01.364463+00
224	failed_job_retries	Failed Job Retry Processing	2026-02-15 05:10:00.029112+00	2026-02-15 05:10:00.0644+00	0.035288	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 05:10:00.077824+00
225	failed_job_retries	Failed Job Retry Processing	2026-02-15 05:10:00.03742+00	2026-02-15 05:10:00.237606+00	0.200186	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 05:10:00.245382+00
226	failed_job_retries	Failed Job Retry Processing	2026-02-15 05:10:00.03176+00	2026-02-15 05:10:00.091163+00	0.059403	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 05:10:00.249904+00
227	failed_job_retries	Failed Job Retry Processing	2026-02-15 05:10:00.036382+00	2026-02-15 05:10:00.06735+00	0.030968	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 05:10:00.321877+00
228	failed_job_retries	Failed Job Retry Processing	2026-02-15 05:20:00.033782+00	2026-02-15 05:20:00.055141+00	0.021359	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 05:20:00.057648+00
229	failed_job_retries	Failed Job Retry Processing	2026-02-15 05:20:00.033139+00	2026-02-15 05:20:00.068644+00	0.035505	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 05:20:00.07184+00
230	failed_job_retries	Failed Job Retry Processing	2026-02-15 05:20:00.036703+00	2026-02-15 05:20:00.068317+00	0.031614	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 05:20:00.073629+00
231	failed_job_retries	Failed Job Retry Processing	2026-02-15 05:20:00.039484+00	2026-02-15 05:20:00.069813+00	0.030329	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 05:20:00.074023+00
232	failed_job_retries	Failed Job Retry Processing	2026-02-15 05:30:00.273462+00	2026-02-15 05:30:00.737896+00	0.464434	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 05:30:00.771935+00
233	failed_job_retries	Failed Job Retry Processing	2026-02-15 05:30:00.27193+00	2026-02-15 05:30:00.936483+00	0.664553	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 05:30:00.946283+00
234	failed_job_retries	Failed Job Retry Processing	2026-02-15 05:30:00.213859+00	2026-02-15 05:30:00.670089+00	0.45623	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 05:30:00.963927+00
235	failed_job_retries	Failed Job Retry Processing	2026-02-15 05:30:00.243612+00	2026-02-15 05:30:01.012414+00	0.768802	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 05:30:01.01652+00
236	failed_job_retries	Failed Job Retry Processing	2026-02-15 05:40:00.058834+00	2026-02-15 05:40:00.083147+00	0.024313	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 05:40:00.103819+00
237	failed_job_retries	Failed Job Retry Processing	2026-02-15 05:40:00.061891+00	2026-02-15 05:40:00.113616+00	0.051725	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 05:40:00.119401+00
238	failed_job_retries	Failed Job Retry Processing	2026-02-15 05:40:00.055392+00	2026-02-15 05:40:00.113624+00	0.058232	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 05:40:00.120458+00
239	failed_job_retries	Failed Job Retry Processing	2026-02-15 05:40:00.042747+00	2026-02-15 05:40:00.119592+00	0.076845	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 05:40:00.128322+00
240	failed_job_retries	Failed Job Retry Processing	2026-02-15 05:50:00.062504+00	2026-02-15 05:50:00.070353+00	0.007849	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 05:50:00.076242+00
241	failed_job_retries	Failed Job Retry Processing	2026-02-15 05:50:00.061793+00	2026-02-15 05:50:00.075124+00	0.013331	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 05:50:00.077315+00
242	failed_job_retries	Failed Job Retry Processing	2026-02-15 05:50:00.062233+00	2026-02-15 05:50:00.099097+00	0.036864	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 05:50:00.101467+00
243	failed_job_retries	Failed Job Retry Processing	2026-02-15 05:50:00.032946+00	2026-02-15 05:50:00.101466+00	0.06852	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 05:50:00.104233+00
244	failed_job_retries	Failed Job Retry Processing	2026-02-15 06:00:00.164463+00	2026-02-15 06:00:00.68701+00	0.522547	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 06:00:00.702618+00
245	failed_job_retries	Failed Job Retry Processing	2026-02-15 06:00:00.17741+00	2026-02-15 06:00:00.649661+00	0.472251	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 06:00:00.791514+00
246	failed_job_retries	Failed Job Retry Processing	2026-02-15 06:00:00.178007+00	2026-02-15 06:00:01.050559+00	0.872552	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 06:00:01.117781+00
247	failed_job_retries	Failed Job Retry Processing	2026-02-15 06:00:00.178913+00	2026-02-15 06:00:01.364081+00	1.185168	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 06:00:01.36679+00
248	failed_job_retries	Failed Job Retry Processing	2026-02-15 06:10:00.025044+00	2026-02-15 06:10:00.051609+00	0.026565	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 06:10:00.055621+00
249	failed_job_retries	Failed Job Retry Processing	2026-02-15 06:10:00.024344+00	2026-02-15 06:10:00.058709+00	0.034365	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 06:10:00.060476+00
250	failed_job_retries	Failed Job Retry Processing	2026-02-15 06:10:00.035548+00	2026-02-15 06:10:00.058349+00	0.022801	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 06:10:00.064528+00
251	failed_job_retries	Failed Job Retry Processing	2026-02-15 06:10:00.041025+00	2026-02-15 06:10:00.148801+00	0.107776	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 06:10:00.151458+00
252	failed_job_retries	Failed Job Retry Processing	2026-02-15 06:20:00.020654+00	2026-02-15 06:20:00.046027+00	0.025373	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 06:20:00.049524+00
253	failed_job_retries	Failed Job Retry Processing	2026-02-15 06:20:00.024161+00	2026-02-15 06:20:00.063695+00	0.039534	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 06:20:00.067533+00
254	failed_job_retries	Failed Job Retry Processing	2026-02-15 06:20:00.031725+00	2026-02-15 06:20:00.074038+00	0.042313	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 06:20:00.076073+00
255	failed_job_retries	Failed Job Retry Processing	2026-02-15 06:20:00.031671+00	2026-02-15 06:20:00.070705+00	0.039034	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 06:20:00.077699+00
257	failed_job_retries	Failed Job Retry Processing	2026-02-15 06:30:00.079109+00	2026-02-15 06:30:00.167153+00	0.088044	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 06:30:00.1863+00
256	failed_job_retries	Failed Job Retry Processing	2026-02-15 06:30:00.072688+00	2026-02-15 06:30:00.163414+00	0.090726	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 06:30:00.184008+00
258	failed_job_retries	Failed Job Retry Processing	2026-02-15 06:30:00.079102+00	2026-02-15 06:30:00.195763+00	0.116661	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 06:30:00.217844+00
259	failed_job_retries	Failed Job Retry Processing	2026-02-15 06:30:00.071193+00	2026-02-15 06:30:00.202273+00	0.13108	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 06:30:00.220351+00
260	failed_job_retries	Failed Job Retry Processing	2026-02-15 06:40:00.028855+00	2026-02-15 06:40:00.085773+00	0.056918	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 06:40:00.08863+00
261	failed_job_retries	Failed Job Retry Processing	2026-02-15 06:40:00.03388+00	2026-02-15 06:40:00.106266+00	0.072386	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 06:40:00.108766+00
262	failed_job_retries	Failed Job Retry Processing	2026-02-15 06:40:00.036544+00	2026-02-15 06:40:00.115457+00	0.078913	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 06:40:00.118781+00
263	failed_job_retries	Failed Job Retry Processing	2026-02-15 06:40:00.02901+00	2026-02-15 06:40:00.125412+00	0.096402	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 06:40:00.127554+00
264	failed_job_retries	Failed Job Retry Processing	2026-02-15 06:50:00.033255+00	2026-02-15 06:50:00.044918+00	0.011663	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 06:50:00.047688+00
265	failed_job_retries	Failed Job Retry Processing	2026-02-15 06:50:00.033107+00	2026-02-15 06:50:00.055976+00	0.022869	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 06:50:00.058403+00
266	failed_job_retries	Failed Job Retry Processing	2026-02-15 06:50:00.027353+00	2026-02-15 06:50:00.077343+00	0.04999	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 06:50:00.080045+00
267	failed_job_retries	Failed Job Retry Processing	2026-02-15 06:50:00.030658+00	2026-02-15 06:50:00.089963+00	0.059305	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 06:50:00.092357+00
270	failed_job_retries	Failed Job Retry Processing	2026-02-15 07:00:00.181133+00	2026-02-15 07:00:00.393963+00	0.21283	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 07:00:00.398233+00
268	failed_job_retries	Failed Job Retry Processing	2026-02-15 07:00:00.119455+00	2026-02-15 07:00:00.305984+00	0.186529	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 07:00:00.311004+00
269	failed_job_retries	Failed Job Retry Processing	2026-02-15 07:00:00.148235+00	2026-02-15 07:00:00.312281+00	0.164046	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 07:00:00.324789+00
271	failed_job_retries	Failed Job Retry Processing	2026-02-15 07:00:00.131887+00	2026-02-15 07:00:00.401621+00	0.269734	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 07:00:00.406133+00
272	failed_job_retries	Failed Job Retry Processing	2026-02-15 07:10:00.054382+00	2026-02-15 07:10:00.084318+00	0.029936	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 07:10:00.087479+00
274	failed_job_retries	Failed Job Retry Processing	2026-02-15 07:10:00.055667+00	2026-02-15 07:10:00.082555+00	0.026888	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 07:10:00.08673+00
273	failed_job_retries	Failed Job Retry Processing	2026-02-15 07:10:00.071487+00	2026-02-15 07:10:00.081405+00	0.009918	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 07:10:00.084272+00
275	failed_job_retries	Failed Job Retry Processing	2026-02-15 07:10:00.0794+00	2026-02-15 07:10:00.105341+00	0.025941	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 07:10:00.11334+00
276	failed_job_retries	Failed Job Retry Processing	2026-02-15 07:20:00.023885+00	2026-02-15 07:20:00.06157+00	0.037685	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 07:20:00.063891+00
277	failed_job_retries	Failed Job Retry Processing	2026-02-15 07:20:00.021768+00	2026-02-15 07:20:00.045322+00	0.023554	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 07:20:00.179643+00
278	failed_job_retries	Failed Job Retry Processing	2026-02-15 07:20:00.03706+00	2026-02-15 07:20:00.086726+00	0.049666	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 07:20:00.249681+00
279	failed_job_retries	Failed Job Retry Processing	2026-02-15 07:20:00.024785+00	2026-02-15 07:20:00.245238+00	0.220453	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 07:20:00.247281+00
280	failed_job_retries	Failed Job Retry Processing	2026-02-15 07:30:00.151247+00	2026-02-15 07:30:00.251289+00	0.100042	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 07:30:00.261532+00
281	failed_job_retries	Failed Job Retry Processing	2026-02-15 07:30:00.197399+00	2026-02-15 07:30:00.262486+00	0.065087	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 07:30:00.266692+00
282	failed_job_retries	Failed Job Retry Processing	2026-02-15 07:30:00.171977+00	2026-02-15 07:30:00.311178+00	0.139201	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 07:30:00.323057+00
283	failed_job_retries	Failed Job Retry Processing	2026-02-15 07:30:00.17587+00	2026-02-15 07:30:00.315231+00	0.139361	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 07:30:00.322504+00
284	failed_job_retries	Failed Job Retry Processing	2026-02-15 07:40:00.029008+00	2026-02-15 07:40:00.0783+00	0.049292	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 07:40:00.088548+00
285	failed_job_retries	Failed Job Retry Processing	2026-02-15 07:40:00.026756+00	2026-02-15 07:40:00.090935+00	0.064179	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 07:40:00.10519+00
286	failed_job_retries	Failed Job Retry Processing	2026-02-15 07:40:00.03252+00	2026-02-15 07:40:00.13074+00	0.09822	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 07:40:00.136207+00
287	failed_job_retries	Failed Job Retry Processing	2026-02-15 07:40:00.028038+00	2026-02-15 07:40:00.070284+00	0.042246	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 07:40:00.23661+00
288	failed_job_retries	Failed Job Retry Processing	2026-02-15 07:50:00.032038+00	2026-02-15 07:50:00.05471+00	0.022672	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 07:50:00.06723+00
289	failed_job_retries	Failed Job Retry Processing	2026-02-15 07:50:00.037007+00	2026-02-15 07:50:00.05773+00	0.020723	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 07:50:00.073035+00
290	failed_job_retries	Failed Job Retry Processing	2026-02-15 07:50:00.023024+00	2026-02-15 07:50:00.080601+00	0.057577	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 07:50:00.088141+00
291	failed_job_retries	Failed Job Retry Processing	2026-02-15 07:50:00.034654+00	2026-02-15 07:50:00.090663+00	0.056009	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 07:50:00.099389+00
293	failed_job_retries	Failed Job Retry Processing	2026-02-15 08:00:00.387565+00	2026-02-15 08:00:01.305311+00	0.917746	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 08:00:01.308455+00
292	failed_job_retries	Failed Job Retry Processing	2026-02-15 08:00:00.320812+00	2026-02-15 08:00:01.284493+00	0.963681	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 08:00:01.290505+00
294	failed_job_retries	Failed Job Retry Processing	2026-02-15 08:00:00.379841+00	2026-02-15 08:00:01.556662+00	1.176821	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 08:00:01.566744+00
295	failed_job_retries	Failed Job Retry Processing	2026-02-15 08:00:00.373243+00	2026-02-15 08:00:01.923806+00	1.550563	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 08:00:01.955952+00
296	failed_job_retries	Failed Job Retry Processing	2026-02-15 08:10:00.039783+00	2026-02-15 08:10:00.051194+00	0.011411	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 08:10:00.055811+00
297	failed_job_retries	Failed Job Retry Processing	2026-02-15 08:10:00.03699+00	2026-02-15 08:10:00.335668+00	0.298678	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 08:10:00.337676+00
298	failed_job_retries	Failed Job Retry Processing	2026-02-15 08:10:00.049955+00	2026-02-15 08:10:00.453365+00	0.40341	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 08:10:00.456025+00
299	failed_job_retries	Failed Job Retry Processing	2026-02-15 08:10:00.036075+00	2026-02-15 08:10:00.348809+00	0.312734	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 08:10:00.516909+00
300	failed_job_retries	Failed Job Retry Processing	2026-02-15 08:20:00.037818+00	2026-02-15 08:20:00.067791+00	0.029973	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 08:20:00.070089+00
301	failed_job_retries	Failed Job Retry Processing	2026-02-15 08:20:00.027141+00	2026-02-15 08:20:00.066018+00	0.038877	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 08:20:00.07025+00
302	failed_job_retries	Failed Job Retry Processing	2026-02-15 08:20:00.023399+00	2026-02-15 08:20:00.034537+00	0.011138	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 08:20:00.151507+00
303	failed_job_retries	Failed Job Retry Processing	2026-02-15 08:20:00.027543+00	2026-02-15 08:20:00.070147+00	0.042604	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 08:20:00.171019+00
304	failed_job_retries	Failed Job Retry Processing	2026-02-15 08:30:00.071049+00	2026-02-15 08:30:00.113193+00	0.042144	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 08:30:00.121955+00
305	failed_job_retries	Failed Job Retry Processing	2026-02-15 08:30:00.066873+00	2026-02-15 08:30:00.116847+00	0.049974	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 08:30:00.141544+00
306	failed_job_retries	Failed Job Retry Processing	2026-02-15 08:30:00.084219+00	2026-02-15 08:30:00.141252+00	0.057033	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 08:30:00.152613+00
307	failed_job_retries	Failed Job Retry Processing	2026-02-15 08:30:00.092495+00	2026-02-15 08:30:00.156152+00	0.063657	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 08:30:00.158715+00
308	failed_job_retries	Failed Job Retry Processing	2026-02-15 08:40:00.033795+00	2026-02-15 08:40:00.056926+00	0.023131	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 08:40:00.07072+00
309	failed_job_retries	Failed Job Retry Processing	2026-02-15 08:40:00.033477+00	2026-02-15 08:40:00.05729+00	0.023813	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 08:40:00.071496+00
310	failed_job_retries	Failed Job Retry Processing	2026-02-15 08:40:00.032698+00	2026-02-15 08:40:00.054257+00	0.021559	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 08:40:00.073488+00
311	failed_job_retries	Failed Job Retry Processing	2026-02-15 08:40:00.038061+00	2026-02-15 08:40:00.054913+00	0.016852	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 08:40:00.184879+00
312	failed_job_retries	Failed Job Retry Processing	2026-02-15 08:50:00.017383+00	2026-02-15 08:50:00.030237+00	0.012854	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 08:50:00.036244+00
319	failed_job_retries	Failed Job Retry Processing	2026-02-15 09:00:00.075473+00	2026-02-15 09:00:01.056178+00	0.980705	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 09:00:01.08755+00
313	failed_job_retries	Failed Job Retry Processing	2026-02-15 08:50:00.027479+00	2026-02-15 08:50:00.062511+00	0.035032	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 08:50:00.06584+00
316	failed_job_retries	Failed Job Retry Processing	2026-02-15 09:00:00.08279+00	2026-02-15 09:00:00.478198+00	0.395408	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 09:00:00.480939+00
314	failed_job_retries	Failed Job Retry Processing	2026-02-15 08:50:00.028255+00	2026-02-15 08:50:00.07781+00	0.049555	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 08:50:00.083316+00
315	failed_job_retries	Failed Job Retry Processing	2026-02-15 08:50:00.019767+00	2026-02-15 08:50:00.090287+00	0.07052	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 08:50:00.095481+00
317	failed_job_retries	Failed Job Retry Processing	2026-02-15 09:00:00.078201+00	2026-02-15 09:00:00.716218+00	0.638017	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 09:00:00.719133+00
318	failed_job_retries	Failed Job Retry Processing	2026-02-15 09:00:00.094389+00	2026-02-15 09:00:00.738244+00	0.643855	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 09:00:00.742061+00
320	failed_job_retries	Failed Job Retry Processing	2026-02-15 09:10:00.035488+00	2026-02-15 09:10:00.090407+00	0.054919	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 09:10:00.132061+00
321	failed_job_retries	Failed Job Retry Processing	2026-02-15 09:10:00.043273+00	2026-02-15 09:10:00.134289+00	0.091016	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 09:10:00.16818+00
322	failed_job_retries	Failed Job Retry Processing	2026-02-15 09:10:00.042518+00	2026-02-15 09:10:00.200284+00	0.157766	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 09:10:00.289929+00
323	failed_job_retries	Failed Job Retry Processing	2026-02-15 09:10:00.04147+00	2026-02-15 09:10:00.289713+00	0.248243	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 09:10:00.422447+00
324	failed_job_retries	Failed Job Retry Processing	2026-02-15 09:20:00.03261+00	2026-02-15 09:20:00.062881+00	0.030271	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 09:20:00.065131+00
325	failed_job_retries	Failed Job Retry Processing	2026-02-15 09:20:00.02536+00	2026-02-15 09:20:00.064957+00	0.039597	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 09:20:00.068395+00
326	failed_job_retries	Failed Job Retry Processing	2026-02-15 09:20:00.03448+00	2026-02-15 09:20:00.074285+00	0.039805	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 09:20:00.086498+00
327	failed_job_retries	Failed Job Retry Processing	2026-02-15 09:20:00.03874+00	2026-02-15 09:20:00.08467+00	0.04593	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 09:20:00.087431+00
328	failed_job_retries	Failed Job Retry Processing	2026-02-15 09:30:00.054067+00	2026-02-15 09:30:00.212691+00	0.158624	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 09:30:00.215813+00
329	failed_job_retries	Failed Job Retry Processing	2026-02-15 09:30:00.044683+00	2026-02-15 09:30:00.228492+00	0.183809	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 09:30:00.23134+00
330	failed_job_retries	Failed Job Retry Processing	2026-02-15 09:30:00.066764+00	2026-02-15 09:30:00.183103+00	0.116339	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 09:30:00.23462+00
331	failed_job_retries	Failed Job Retry Processing	2026-02-15 09:30:00.060946+00	2026-02-15 09:30:00.244795+00	0.183849	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 09:30:00.248136+00
332	failed_job_retries	Failed Job Retry Processing	2026-02-15 09:40:00.032759+00	2026-02-15 09:40:00.075138+00	0.042379	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 09:40:00.079544+00
333	failed_job_retries	Failed Job Retry Processing	2026-02-15 09:40:00.060232+00	2026-02-15 09:40:00.107143+00	0.046911	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 09:40:00.111037+00
334	failed_job_retries	Failed Job Retry Processing	2026-02-15 09:40:00.046389+00	2026-02-15 09:40:00.133083+00	0.086694	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 09:40:00.13867+00
335	failed_job_retries	Failed Job Retry Processing	2026-02-15 09:40:00.046064+00	2026-02-15 09:40:00.141312+00	0.095248	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 09:40:00.146504+00
336	failed_job_retries	Failed Job Retry Processing	2026-02-15 09:50:00.042507+00	2026-02-15 09:50:00.054157+00	0.01165	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 09:50:00.056923+00
337	failed_job_retries	Failed Job Retry Processing	2026-02-15 09:50:00.039568+00	2026-02-15 09:50:00.050876+00	0.011308	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 09:50:00.056542+00
338	failed_job_retries	Failed Job Retry Processing	2026-02-15 09:50:00.041936+00	2026-02-15 09:50:00.055982+00	0.014046	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 09:50:00.060695+00
339	failed_job_retries	Failed Job Retry Processing	2026-02-15 09:50:00.048462+00	2026-02-15 09:50:00.080194+00	0.031732	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 09:50:00.083344+00
340	failed_job_retries	Failed Job Retry Processing	2026-02-15 10:00:00.148137+00	2026-02-15 10:00:00.257411+00	0.109274	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 10:00:00.272778+00
341	failed_job_retries	Failed Job Retry Processing	2026-02-15 10:00:00.156668+00	2026-02-15 10:00:00.347962+00	0.191294	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 10:00:00.349697+00
342	failed_job_retries	Failed Job Retry Processing	2026-02-15 10:00:00.158947+00	2026-02-15 10:00:00.352405+00	0.193458	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 10:00:00.354405+00
343	failed_job_retries	Failed Job Retry Processing	2026-02-15 10:00:00.119165+00	2026-02-15 10:00:00.362153+00	0.242988	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 10:00:00.365159+00
344	failed_job_retries	Failed Job Retry Processing	2026-02-15 10:10:00.112414+00	2026-02-15 10:10:00.139292+00	0.026878	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 10:10:00.149788+00
345	failed_job_retries	Failed Job Retry Processing	2026-02-15 10:10:00.107251+00	2026-02-15 10:10:00.157519+00	0.050268	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 10:10:00.161384+00
346	failed_job_retries	Failed Job Retry Processing	2026-02-15 10:10:00.118143+00	2026-02-15 10:10:00.339267+00	0.221124	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 10:10:00.344188+00
347	failed_job_retries	Failed Job Retry Processing	2026-02-15 10:10:00.108439+00	2026-02-15 10:10:00.382667+00	0.274228	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 10:10:00.496038+00
348	failed_job_retries	Failed Job Retry Processing	2026-02-15 10:20:00.051236+00	2026-02-15 10:20:00.252167+00	0.200931	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 10:20:00.260096+00
349	failed_job_retries	Failed Job Retry Processing	2026-02-15 10:20:00.035264+00	2026-02-15 10:20:00.071981+00	0.036717	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 10:20:00.274281+00
350	failed_job_retries	Failed Job Retry Processing	2026-02-15 10:20:00.038884+00	2026-02-15 10:20:00.278197+00	0.239313	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 10:20:00.305172+00
351	failed_job_retries	Failed Job Retry Processing	2026-02-15 10:20:00.02635+00	2026-02-15 10:20:00.144741+00	0.118391	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 10:20:00.365422+00
352	failed_job_retries	Failed Job Retry Processing	2026-02-15 10:30:00.053263+00	2026-02-15 10:30:00.216893+00	0.16363	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 10:30:00.225767+00
353	failed_job_retries	Failed Job Retry Processing	2026-02-15 10:30:00.09707+00	2026-02-15 10:30:00.241352+00	0.144282	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 10:30:00.245665+00
354	failed_job_retries	Failed Job Retry Processing	2026-02-15 10:30:00.079457+00	2026-02-15 10:30:00.264164+00	0.184707	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 10:30:00.267238+00
355	failed_job_retries	Failed Job Retry Processing	2026-02-15 10:30:00.088355+00	2026-02-15 10:30:00.241419+00	0.153064	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 10:30:00.356695+00
356	failed_job_retries	Failed Job Retry Processing	2026-02-15 10:40:00.032111+00	2026-02-15 10:40:00.069273+00	0.037162	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 10:40:00.071811+00
357	failed_job_retries	Failed Job Retry Processing	2026-02-15 10:40:00.027489+00	2026-02-15 10:40:00.070077+00	0.042588	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 10:40:00.078862+00
358	failed_job_retries	Failed Job Retry Processing	2026-02-15 10:40:00.046071+00	2026-02-15 10:40:00.081963+00	0.035892	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 10:40:00.086945+00
359	failed_job_retries	Failed Job Retry Processing	2026-02-15 10:40:00.037849+00	2026-02-15 10:40:00.145317+00	0.107468	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 10:40:00.148788+00
360	failed_job_retries	Failed Job Retry Processing	2026-02-15 10:50:00.034337+00	2026-02-15 10:50:00.051418+00	0.017081	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 10:50:00.059386+00
361	failed_job_retries	Failed Job Retry Processing	2026-02-15 10:50:00.028825+00	2026-02-15 10:50:00.064688+00	0.035863	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 10:50:00.072173+00
362	failed_job_retries	Failed Job Retry Processing	2026-02-15 10:50:00.036344+00	2026-02-15 10:50:00.070116+00	0.033772	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 10:50:00.076753+00
363	failed_job_retries	Failed Job Retry Processing	2026-02-15 10:50:00.034763+00	2026-02-15 10:50:00.101734+00	0.066971	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 10:50:00.108565+00
364	failed_job_retries	Failed Job Retry Processing	2026-02-15 11:00:00.079068+00	2026-02-15 11:00:00.187443+00	0.108375	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 11:00:00.192701+00
365	failed_job_retries	Failed Job Retry Processing	2026-02-15 11:00:00.088546+00	2026-02-15 11:00:00.179148+00	0.090602	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 11:00:00.191815+00
366	failed_job_retries	Failed Job Retry Processing	2026-02-15 11:00:00.093753+00	2026-02-15 11:00:00.218133+00	0.12438	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 11:00:00.227285+00
367	failed_job_retries	Failed Job Retry Processing	2026-02-15 11:00:00.087027+00	2026-02-15 11:00:00.282715+00	0.195688	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 11:00:00.286538+00
368	failed_job_retries	Failed Job Retry Processing	2026-02-15 11:10:00.033026+00	2026-02-15 11:10:00.071932+00	0.038906	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 11:10:00.076056+00
369	failed_job_retries	Failed Job Retry Processing	2026-02-15 11:10:00.02254+00	2026-02-15 11:10:00.090916+00	0.068376	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 11:10:00.097681+00
377	failed_job_retries	Failed Job Retry Processing	2026-02-15 11:30:00.104225+00	2026-02-15 11:30:00.449147+00	0.344922	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 11:30:00.462888+00
370	failed_job_retries	Failed Job Retry Processing	2026-02-15 11:10:00.024662+00	2026-02-15 11:10:00.126732+00	0.10207	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 11:10:00.132134+00
371	failed_job_retries	Failed Job Retry Processing	2026-02-15 11:10:00.040187+00	2026-02-15 11:10:00.198053+00	0.157866	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 11:10:00.200567+00
372	failed_job_retries	Failed Job Retry Processing	2026-02-15 11:20:00.034807+00	2026-02-15 11:20:00.049682+00	0.014875	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 11:20:00.055916+00
373	failed_job_retries	Failed Job Retry Processing	2026-02-15 11:20:00.023395+00	2026-02-15 11:20:00.073956+00	0.050561	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 11:20:00.080722+00
374	failed_job_retries	Failed Job Retry Processing	2026-02-15 11:20:00.039575+00	2026-02-15 11:20:00.188259+00	0.148684	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 11:20:00.192064+00
375	failed_job_retries	Failed Job Retry Processing	2026-02-15 11:20:00.029507+00	2026-02-15 11:20:00.245887+00	0.21638	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 11:20:00.250493+00
376	failed_job_retries	Failed Job Retry Processing	2026-02-15 11:30:00.138498+00	2026-02-15 11:30:00.253182+00	0.114684	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 11:30:00.258944+00
378	failed_job_retries	Failed Job Retry Processing	2026-02-15 11:30:00.208839+00	2026-02-15 11:30:00.408234+00	0.199395	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 11:30:00.513065+00
379	failed_job_retries	Failed Job Retry Processing	2026-02-15 11:30:00.179318+00	2026-02-15 11:30:00.552882+00	0.373564	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 11:30:00.559938+00
380	failed_job_retries	Failed Job Retry Processing	2026-02-15 11:40:00.031639+00	2026-02-15 11:40:00.041434+00	0.009795	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 11:40:00.047186+00
381	failed_job_retries	Failed Job Retry Processing	2026-02-15 11:40:00.038757+00	2026-02-15 11:40:00.077192+00	0.038435	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 11:40:00.079533+00
382	failed_job_retries	Failed Job Retry Processing	2026-02-15 11:40:00.035026+00	2026-02-15 11:40:00.156441+00	0.121415	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 11:40:00.159218+00
383	failed_job_retries	Failed Job Retry Processing	2026-02-15 11:40:00.025238+00	2026-02-15 11:40:00.163968+00	0.13873	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 11:40:00.166304+00
384	failed_job_retries	Failed Job Retry Processing	2026-02-15 11:50:00.040722+00	2026-02-15 11:50:00.049927+00	0.009205	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 11:50:00.053607+00
385	failed_job_retries	Failed Job Retry Processing	2026-02-15 11:50:00.054379+00	2026-02-15 11:50:00.081174+00	0.026795	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 11:50:00.084431+00
386	failed_job_retries	Failed Job Retry Processing	2026-02-15 11:50:00.057635+00	2026-02-15 11:50:00.094427+00	0.036792	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 11:50:00.097445+00
387	failed_job_retries	Failed Job Retry Processing	2026-02-15 11:50:00.055654+00	2026-02-15 11:50:00.096769+00	0.041115	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 11:50:00.101966+00
388	failed_job_retries	Failed Job Retry Processing	2026-02-15 12:00:00.117152+00	2026-02-15 12:00:00.199418+00	0.082266	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 12:00:00.207969+00
389	failed_job_retries	Failed Job Retry Processing	2026-02-15 12:00:00.101358+00	2026-02-15 12:00:00.195025+00	0.093667	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 12:00:00.208647+00
390	failed_job_retries	Failed Job Retry Processing	2026-02-15 12:00:00.113244+00	2026-02-15 12:00:00.208378+00	0.095134	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 12:00:00.214027+00
391	failed_job_retries	Failed Job Retry Processing	2026-02-15 12:00:00.126104+00	2026-02-15 12:00:00.217139+00	0.091035	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 12:00:00.224753+00
392	failed_job_retries	Failed Job Retry Processing	2026-02-15 12:10:00.046449+00	2026-02-15 12:10:00.114746+00	0.068297	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 12:10:00.119751+00
393	failed_job_retries	Failed Job Retry Processing	2026-02-15 12:10:00.049592+00	2026-02-15 12:10:00.11952+00	0.069928	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 12:10:00.123865+00
394	failed_job_retries	Failed Job Retry Processing	2026-02-15 12:10:00.033618+00	2026-02-15 12:10:00.13064+00	0.097022	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 12:10:00.134817+00
395	failed_job_retries	Failed Job Retry Processing	2026-02-15 12:10:00.055659+00	2026-02-15 12:10:00.144475+00	0.088816	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 12:10:00.148254+00
396	failed_job_retries	Failed Job Retry Processing	2026-02-15 12:20:00.02955+00	2026-02-15 12:20:00.042562+00	0.013012	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 12:20:00.067225+00
397	failed_job_retries	Failed Job Retry Processing	2026-02-15 12:20:00.031028+00	2026-02-15 12:20:00.048055+00	0.017027	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 12:20:00.069842+00
398	failed_job_retries	Failed Job Retry Processing	2026-02-15 12:20:00.042829+00	2026-02-15 12:20:00.079234+00	0.036405	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 12:20:00.101917+00
399	failed_job_retries	Failed Job Retry Processing	2026-02-15 12:20:00.040139+00	2026-02-15 12:20:00.08538+00	0.045241	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 12:20:00.105292+00
400	failed_job_retries	Failed Job Retry Processing	2026-02-15 12:30:00.101983+00	2026-02-15 12:30:00.180741+00	0.078758	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 12:30:00.212184+00
401	failed_job_retries	Failed Job Retry Processing	2026-02-15 12:30:00.083626+00	2026-02-15 12:30:00.303415+00	0.219789	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 12:30:00.312429+00
402	failed_job_retries	Failed Job Retry Processing	2026-02-15 12:30:00.096727+00	2026-02-15 12:30:00.338341+00	0.241614	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 12:30:00.340919+00
403	failed_job_retries	Failed Job Retry Processing	2026-02-15 12:30:00.099214+00	2026-02-15 12:30:00.319603+00	0.220389	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 12:30:00.427021+00
404	failed_job_retries	Failed Job Retry Processing	2026-02-15 12:40:00.051962+00	2026-02-15 12:40:00.059027+00	0.007065	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 12:40:00.063227+00
405	failed_job_retries	Failed Job Retry Processing	2026-02-15 12:40:00.025631+00	2026-02-15 12:40:00.065558+00	0.039927	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 12:40:00.07115+00
406	failed_job_retries	Failed Job Retry Processing	2026-02-15 12:40:00.053764+00	2026-02-15 12:40:00.075449+00	0.021685	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 12:40:00.08378+00
407	failed_job_retries	Failed Job Retry Processing	2026-02-15 12:40:00.04325+00	2026-02-15 12:40:00.088858+00	0.045608	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 12:40:00.092884+00
408	failed_job_retries	Failed Job Retry Processing	2026-02-15 12:50:00.023321+00	2026-02-15 12:50:00.053356+00	0.030035	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 12:50:00.055389+00
409	failed_job_retries	Failed Job Retry Processing	2026-02-15 12:50:00.034754+00	2026-02-15 12:50:00.064228+00	0.029474	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 12:50:00.06679+00
410	failed_job_retries	Failed Job Retry Processing	2026-02-15 12:50:00.044197+00	2026-02-15 12:50:00.06488+00	0.020683	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 12:50:00.068337+00
411	failed_job_retries	Failed Job Retry Processing	2026-02-15 12:50:00.033043+00	2026-02-15 12:50:00.064339+00	0.031296	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 12:50:00.069349+00
412	failed_job_retries	Failed Job Retry Processing	2026-02-15 13:00:00.091366+00	2026-02-15 13:00:00.169304+00	0.077938	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 13:00:00.184598+00
413	failed_job_retries	Failed Job Retry Processing	2026-02-15 13:00:00.07969+00	2026-02-15 13:00:00.190217+00	0.110527	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 13:00:00.195001+00
414	failed_job_retries	Failed Job Retry Processing	2026-02-15 13:00:00.139371+00	2026-02-15 13:00:00.231894+00	0.092523	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 13:00:00.239573+00
415	failed_job_retries	Failed Job Retry Processing	2026-02-15 13:00:00.067722+00	2026-02-15 13:00:00.197242+00	0.12952	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 13:00:00.218561+00
416	failed_job_retries	Failed Job Retry Processing	2026-02-15 13:10:00.056144+00	2026-02-15 13:10:00.082987+00	0.026843	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 13:10:00.095123+00
417	failed_job_retries	Failed Job Retry Processing	2026-02-15 13:10:00.042592+00	2026-02-15 13:10:00.080168+00	0.037576	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 13:10:00.095651+00
419	failed_job_retries	Failed Job Retry Processing	2026-02-15 13:20:00.049711+00	2026-02-15 13:20:00.087702+00	0.037991	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 13:20:00.100131+00
418	failed_job_retries	Failed Job Retry Processing	2026-02-15 13:10:00.059919+00	2026-02-15 13:10:00.132912+00	0.072993	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 13:10:00.150468+00
420	failed_job_retries	Failed Job Retry Processing	2026-02-15 13:20:00.0395+00	2026-02-15 13:20:00.103366+00	0.063866	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 13:20:00.105822+00
421	failed_job_retries	Failed Job Retry Processing	2026-02-15 13:20:00.027259+00	2026-02-15 13:20:00.106051+00	0.078792	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 13:20:00.109638+00
422	failed_job_retries	Failed Job Retry Processing	2026-02-15 13:20:00.040985+00	2026-02-15 13:20:00.057747+00	0.016762	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 13:20:00.151051+00
423	failed_job_retries	Failed Job Retry Processing	2026-02-15 13:30:00.085123+00	2026-02-15 13:30:00.21065+00	0.125527	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 13:30:00.215329+00
424	failed_job_retries	Failed Job Retry Processing	2026-02-15 13:30:00.089747+00	2026-02-15 13:30:00.192245+00	0.102498	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 13:30:00.225782+00
425	failed_job_retries	Failed Job Retry Processing	2026-02-15 13:30:00.120125+00	2026-02-15 13:30:00.259172+00	0.139047	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 13:30:00.266479+00
426	failed_job_retries	Failed Job Retry Processing	2026-02-15 13:30:00.095852+00	2026-02-15 13:30:00.267017+00	0.171165	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 13:30:00.271908+00
428	failed_job_retries	Failed Job Retry Processing	2026-02-15 13:40:00.030374+00	2026-02-15 13:40:00.074645+00	0.044271	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 13:40:00.08033+00
427	failed_job_retries	Failed Job Retry Processing	2026-02-15 13:40:00.03536+00	2026-02-15 13:40:00.073992+00	0.038632	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 13:40:00.077878+00
429	failed_job_retries	Failed Job Retry Processing	2026-02-15 13:40:00.053438+00	2026-02-15 13:40:00.087788+00	0.03435	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 13:40:00.094294+00
430	failed_job_retries	Failed Job Retry Processing	2026-02-15 13:40:00.042528+00	2026-02-15 13:40:00.168187+00	0.125659	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 13:40:00.175402+00
431	failed_job_retries	Failed Job Retry Processing	2026-02-15 13:50:00.028791+00	2026-02-15 13:50:00.044018+00	0.015227	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 13:50:00.049408+00
432	failed_job_retries	Failed Job Retry Processing	2026-02-15 13:50:00.024223+00	2026-02-15 13:50:00.047338+00	0.023115	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 13:50:00.052164+00
433	failed_job_retries	Failed Job Retry Processing	2026-02-15 13:50:00.020106+00	2026-02-15 13:50:00.055115+00	0.035009	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 13:50:00.072884+00
434	failed_job_retries	Failed Job Retry Processing	2026-02-15 13:50:00.025006+00	2026-02-15 13:50:00.096103+00	0.071097	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 13:50:00.097928+00
435	failed_job_retries	Failed Job Retry Processing	2026-02-15 14:00:00.059274+00	2026-02-15 14:00:00.157843+00	0.098569	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 14:00:00.161848+00
436	failed_job_retries	Failed Job Retry Processing	2026-02-15 14:00:00.074785+00	2026-02-15 14:00:00.173889+00	0.099104	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 14:00:00.183565+00
437	failed_job_retries	Failed Job Retry Processing	2026-02-15 14:00:00.103683+00	2026-02-15 14:00:00.218753+00	0.11507	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 14:00:00.224973+00
438	failed_job_retries	Failed Job Retry Processing	2026-02-15 14:00:00.055667+00	2026-02-15 14:00:00.215475+00	0.159808	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 14:00:00.244284+00
439	failed_job_retries	Failed Job Retry Processing	2026-02-15 14:10:00.038055+00	2026-02-15 14:10:00.056138+00	0.018083	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 14:10:00.066564+00
440	failed_job_retries	Failed Job Retry Processing	2026-02-15 14:10:00.048956+00	2026-02-15 14:10:00.06462+00	0.015664	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 14:10:00.075143+00
441	failed_job_retries	Failed Job Retry Processing	2026-02-15 14:10:00.044425+00	2026-02-15 14:10:00.085616+00	0.041191	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 14:10:00.091574+00
442	failed_job_retries	Failed Job Retry Processing	2026-02-15 14:10:00.050341+00	2026-02-15 14:10:00.083555+00	0.033214	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 14:10:00.088484+00
443	failed_job_retries	Failed Job Retry Processing	2026-02-15 14:20:00.047077+00	2026-02-15 14:20:00.059008+00	0.011931	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 14:20:00.068348+00
444	failed_job_retries	Failed Job Retry Processing	2026-02-15 14:20:00.038151+00	2026-02-15 14:20:00.081363+00	0.043212	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 14:20:00.084622+00
445	failed_job_retries	Failed Job Retry Processing	2026-02-15 14:20:00.039945+00	2026-02-15 14:20:00.079012+00	0.039067	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 14:20:00.086072+00
446	failed_job_retries	Failed Job Retry Processing	2026-02-15 14:20:00.029163+00	2026-02-15 14:20:00.214607+00	0.185444	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 14:20:00.220095+00
447	failed_job_retries	Failed Job Retry Processing	2026-02-15 14:30:00.073385+00	2026-02-15 14:30:00.271291+00	0.197906	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 14:30:00.274096+00
448	failed_job_retries	Failed Job Retry Processing	2026-02-15 14:30:00.074341+00	2026-02-15 14:30:00.343295+00	0.268954	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 14:30:00.34573+00
449	failed_job_retries	Failed Job Retry Processing	2026-02-15 14:30:00.075455+00	2026-02-15 14:30:00.406146+00	0.330691	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 14:30:00.413643+00
450	failed_job_retries	Failed Job Retry Processing	2026-02-15 14:30:00.070401+00	2026-02-15 14:30:00.346093+00	0.275692	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 14:30:00.477542+00
451	failed_job_retries	Failed Job Retry Processing	2026-02-15 14:40:00.077218+00	2026-02-15 14:40:00.145508+00	0.06829	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 14:40:00.153104+00
452	failed_job_retries	Failed Job Retry Processing	2026-02-15 14:40:00.088217+00	2026-02-15 14:40:00.304567+00	0.21635	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 14:40:00.309949+00
453	failed_job_retries	Failed Job Retry Processing	2026-02-15 14:40:00.146613+00	2026-02-15 14:40:00.459162+00	0.312549	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 14:40:00.461153+00
454	failed_job_retries	Failed Job Retry Processing	2026-02-15 14:50:00.113908+00	2026-02-15 14:50:00.158495+00	0.044587	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 14:50:00.182374+00
455	failed_job_retries	Failed Job Retry Processing	2026-02-15 14:50:00.11137+00	2026-02-15 14:50:00.193133+00	0.081763	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 14:50:00.226735+00
456	failed_job_retries	Failed Job Retry Processing	2026-02-15 14:50:00.098947+00	2026-02-15 14:50:00.234638+00	0.135691	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 14:50:00.252685+00
457	failed_job_retries	Failed Job Retry Processing	2026-02-15 14:50:00.145249+00	2026-02-15 14:50:00.171251+00	0.026002	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 14:50:00.373639+00
458	failed_job_retries	Failed Job Retry Processing	2026-02-15 15:00:00.069523+00	2026-02-15 15:00:00.170789+00	0.101266	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 15:00:00.182474+00
459	failed_job_retries	Failed Job Retry Processing	2026-02-15 15:00:00.081879+00	2026-02-15 15:00:00.187361+00	0.105482	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 15:00:00.203429+00
460	failed_job_retries	Failed Job Retry Processing	2026-02-15 15:00:00.064471+00	2026-02-15 15:00:00.212574+00	0.148103	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 15:00:00.221885+00
461	failed_job_retries	Failed Job Retry Processing	2026-02-15 15:00:00.082211+00	2026-02-15 15:00:00.251789+00	0.169578	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 15:00:00.255833+00
462	failed_job_retries	Failed Job Retry Processing	2026-02-15 15:10:00.039327+00	2026-02-15 15:10:00.050182+00	0.010855	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 15:10:00.052698+00
463	failed_job_retries	Failed Job Retry Processing	2026-02-15 15:10:00.027564+00	2026-02-15 15:10:00.061225+00	0.033661	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 15:10:00.064688+00
464	failed_job_retries	Failed Job Retry Processing	2026-02-15 15:10:00.027172+00	2026-02-15 15:10:00.059142+00	0.03197	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 15:10:00.064523+00
465	failed_job_retries	Failed Job Retry Processing	2026-02-15 15:10:00.041315+00	2026-02-15 15:10:00.07382+00	0.032505	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 15:10:00.077086+00
466	failed_job_retries	Failed Job Retry Processing	2026-02-15 15:20:00.01928+00	2026-02-15 15:20:00.068151+00	0.048871	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 15:20:00.074889+00
467	failed_job_retries	Failed Job Retry Processing	2026-02-15 15:20:00.032046+00	2026-02-15 15:20:00.074005+00	0.041959	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 15:20:00.08403+00
468	failed_job_retries	Failed Job Retry Processing	2026-02-15 15:20:00.043486+00	2026-02-15 15:20:00.102936+00	0.05945	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 15:20:00.107989+00
469	failed_job_retries	Failed Job Retry Processing	2026-02-15 15:20:00.031101+00	2026-02-15 15:20:00.092182+00	0.061081	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 15:20:00.103808+00
470	failed_job_retries	Failed Job Retry Processing	2026-02-15 15:30:00.074982+00	2026-02-15 15:30:00.17385+00	0.098868	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 15:30:00.178426+00
471	failed_job_retries	Failed Job Retry Processing	2026-02-15 15:30:00.084172+00	2026-02-15 15:30:00.225826+00	0.141654	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 15:30:00.235691+00
472	failed_job_retries	Failed Job Retry Processing	2026-02-15 15:30:00.142543+00	2026-02-15 15:30:00.355742+00	0.213199	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 15:30:00.382233+00
473	failed_job_retries	Failed Job Retry Processing	2026-02-15 15:30:00.249049+00	2026-02-15 15:30:00.880516+00	0.631467	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 15:30:01.006199+00
475	failed_job_retries	Failed Job Retry Processing	2026-02-15 15:40:00.067158+00	2026-02-15 15:40:00.099078+00	0.03192	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 15:40:00.14184+00
474	failed_job_retries	Failed Job Retry Processing	2026-02-15 15:40:00.058897+00	2026-02-15 15:40:00.132318+00	0.073421	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 15:40:00.13856+00
476	failed_job_retries	Failed Job Retry Processing	2026-02-15 15:40:00.08839+00	2026-02-15 15:40:00.306979+00	0.218589	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 15:40:00.825708+00
477	failed_job_retries	Failed Job Retry Processing	2026-02-15 15:40:00.15687+00	2026-02-15 15:40:00.817946+00	0.661076	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 15:40:01.406019+00
478	failed_job_retries	Failed Job Retry Processing	2026-02-15 15:50:00.082028+00	2026-02-15 15:50:00.113503+00	0.031475	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 15:50:00.120244+00
479	failed_job_retries	Failed Job Retry Processing	2026-02-15 15:50:00.062401+00	2026-02-15 15:50:00.2314+00	0.168999	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 15:50:00.249893+00
480	failed_job_retries	Failed Job Retry Processing	2026-02-15 15:50:00.07391+00	2026-02-15 15:50:00.266561+00	0.192651	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 15:50:00.343103+00
481	failed_job_retries	Failed Job Retry Processing	2026-02-15 15:50:00.195515+00	2026-02-15 15:50:00.28734+00	0.091825	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ec8f749f3500	2026-02-15 15:50:00.453027+00
482	failed_job_retries	Failed Job Retry Processing	2026-02-15 16:00:00.206761+00	2026-02-15 16:00:00.752559+00	0.545798	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ef38f087aa84	2026-02-15 16:00:00.758489+00
483	failed_job_retries	Failed Job Retry Processing	2026-02-15 16:00:00.161766+00	2026-02-15 16:00:00.768903+00	0.607137	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ef38f087aa84	2026-02-15 16:00:00.791669+00
484	failed_job_retries	Failed Job Retry Processing	2026-02-15 16:00:00.458615+00	2026-02-15 16:00:01.421889+00	0.963274	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ef38f087aa84	2026-02-15 16:00:01.465466+00
485	failed_job_retries	Failed Job Retry Processing	2026-02-15 16:00:01.47961+00	2026-02-15 16:00:05.410369+00	3.930759	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ef38f087aa84	2026-02-15 16:00:05.572488+00
486	failed_job_retries	Failed Job Retry Processing	2026-02-15 16:10:00.025322+00	2026-02-15 16:10:00.063454+00	0.038132	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ef38f087aa84	2026-02-15 16:10:00.072348+00
487	failed_job_retries	Failed Job Retry Processing	2026-02-15 16:10:00.026658+00	2026-02-15 16:10:00.07446+00	0.047802	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ef38f087aa84	2026-02-15 16:10:00.079704+00
488	failed_job_retries	Failed Job Retry Processing	2026-02-15 16:10:00.019879+00	2026-02-15 16:10:00.078859+00	0.05898	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ef38f087aa84	2026-02-15 16:10:00.099323+00
489	failed_job_retries	Failed Job Retry Processing	2026-02-15 16:10:00.064369+00	2026-02-15 16:10:00.247148+00	0.182779	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ef38f087aa84	2026-02-15 16:10:00.312326+00
490	failed_job_retries	Failed Job Retry Processing	2026-02-15 16:20:00.030447+00	2026-02-15 16:20:00.05306+00	0.022613	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ef38f087aa84	2026-02-15 16:20:00.067565+00
491	failed_job_retries	Failed Job Retry Processing	2026-02-15 16:20:00.0214+00	2026-02-15 16:20:00.068884+00	0.047484	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ef38f087aa84	2026-02-15 16:20:00.094782+00
492	failed_job_retries	Failed Job Retry Processing	2026-02-15 16:20:00.045855+00	2026-02-15 16:20:00.149345+00	0.10349	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ef38f087aa84	2026-02-15 16:20:00.159362+00
493	failed_job_retries	Failed Job Retry Processing	2026-02-15 16:20:00.040346+00	2026-02-15 16:20:00.14264+00	0.102294	t	\N	\N	0	0	0	{"processed": 0, "retried": 0, "abandoned": 0}	f	\N	ef38f087aa84	2026-02-15 16:20:00.169809+00
\.


--
-- Data for Name: librarian_consultation_slots; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.librarian_consultation_slots (id, partner_id, librarian_id, title, description, consultation_type, scheduled_date, start_time, end_time, duration_minutes, max_participants, current_participants, is_booked, is_completed) FROM stdin;
\.


--
-- Data for Name: list_items; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.list_items (id, list_id, catalog_item_id, added_at, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: offline_modes; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.offline_modes (id, status, activated_at, deactivated_at, reason, affected_services, affected_branches, is_building_wide, enable_paper_checkout, enable_phone_renewals, enable_hold_bypass, sync_on_restore, estimated_restoration_time, recovery_priority, activated_by_id, deactivated_by_id, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: operation_contact_cascades; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.operation_contact_cascades (id, cascade_id, level, contact_role, contact_name, contact_email, contact_phone, contact_phone_backup, contact_method, condition_triggers, wait_time_seconds, retry_attempts, escalate_if_no_response, escalation_timeout_minutes, available_start_time, available_end_time, available_days, is_active, order_index, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: order_templates; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.order_templates (id, name, description, vendor_id, fund_id, created_by_id, is_shared, template_items, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: outreach_partners; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.outreach_partners (id, partner_name, partner_type, contact_name, contact_email, contact_phone, address, primary_liaison_id, partnership_start_date, partnership_status, notes, services_provided, created_at, updated_at) FROM stdin;
6	Schitt Creek Elementary School	school	Principal Sarah Johnson	sjohnson@scees.edu	(555) 234-5678	123 Education Lane	2	2024-09-01	active	Monthly book rotation.	["reading_programs", "book_deposits"]	2026-02-14 19:47:44.106075+00	2026-02-14 19:47:44.106075+00
7	Little Learners Daycare	daycare	Maria Garcia	maria@littlelearners.com	(555) 345-6789	456 Maple Street	2	2025-01-15	active	Weekly storytime	["story_time"]	2026-02-14 19:49:30.551986+00	2026-02-14 19:49:30.551986+00
8	Community Center	community_center	James Chen	jchen@community.org	(555) 456-7890	789 Community Rd	2	2024-06-01	active	Book club	["book_clubs"]	2026-02-14 19:49:30.551986+00	2026-02-14 19:49:30.551986+00
9	Golden Years Senior Center	senior_center	Linda Patterson	lpatterson@goldenyears.org	(555) 567-8901	321 Oak Avenue	2	2024-03-01	active	Home delivery	["book_delivery"]	2026-02-14 19:49:30.551986+00	2026-02-14 19:49:30.551986+00
10	Literacy First Foundation	nonprofit	Robert Taylor	rtaylor@literacyfirst.org	(555) 678-9012	654 Reading Road	2	2023-09-01	active	Adult literacy	["adult_literacy"]	2026-02-14 19:49:30.551986+00	2026-02-14 19:49:30.551986+00
\.


--
-- Data for Name: paper_backup_forms; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.paper_backup_forms (id, form_type, form_name, form_description, form_template, is_active, pages_required, print_instructions, barcode_required, signature_required, created_by_id, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: paper_backup_submissions; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.paper_backup_submissions (id, form_id, form_type, transaction_date, staff_initials, patron_id, item_barcode, item_id, patron_name, form_data, notes, synced, synced_at, sync_conflict, sync_resolution, form_image_url, form_image_backup_url, created_by_id, reviewed_by_id, reviewed_at, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: password_history; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.password_history (id, user_id, password_hash, created_at) FROM stdin;
\.


--
-- Data for Name: payment_plans; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.payment_plans (id, user_id, total_amount, installment_amount, frequency, status, amount_paid, payments_made, total_payments_expected, start_date, next_payment_date, completed_at, reminder_enabled, last_reminder_sent, notes, created_by_id, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: permissions; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.permissions (id, code, name, description, category, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: post_disaster_assessments; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.post_disaster_assessments (id, assessment_date, disaster_type, disaster_date, phase, areas_assessed, assessment_team, building_exterior_damage, building_interior_damage, roof_damage, structural_integrity, utilities_status, hazards_identified, hazard_severity_level, safety_recommendations, collection_damage_estimate_percent, materials_affected, mold_presence, mold_extent, servers_operational, network_operational, backup_systems_operational, data_integrity_status, patron_services_available, circulation_possible, estimated_service_restoration_hours, estimated_property_damage, estimated_content_loss, estimated_income_loss, estimated_recovery_cost, photo_count, documentation_notes, photos_location, immediate_actions_required, short_term_recovery_plan, long_term_recovery_plan, assessment_complete, lead_assessor_id, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: program_registrations; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.program_registrations (id, program_id, patron_id, participant_name, participant_email, participant_phone, status, registered_at, attended, attended_at, checked_in_by_id, age_group, resident_status, demographics_data, cancelled_at, cancellation_reason, cancelled_by_id, notes, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: programs; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.programs (id, title, description, program_type, audience, program_date, start_time, end_time, branch_id, location_name, is_virtual, virtual_link, max_capacity, registration_required, expected_attendance, actual_attendance, status, facilitator_id, facilitator_name, registered_count, attended_count, attendance_by_age_group, attendance_demographics, notes, created_by_id, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: purchase_order_items; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.purchase_order_items (id, purchase_order_id, title, author, isbn, quantity, unit_price, received_quantity, notes, catalog_item_id, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: purchase_orders; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.purchase_orders (id, po_number, vendor_id, fund_id, order_date, expected_delivery, actual_delivery, status, total_amount, notes, approved_by_id, approved_at, rejection_notes, created_by_id, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: reading_achievements; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.reading_achievements (id, user_id, program_id, badge_id, badge_name, badge_description, unlocked_at) FROM stdin;
\.


--
-- Data for Name: reading_ambassador_certifications; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.reading_ambassador_certifications (id, user_id, partner_id, certification_level, certification_name, required_modules_completed, total_modules_required, certified_at, expires_at, renewal_eligible_at, is_active) FROM stdin;
\.


--
-- Data for Name: reading_lists; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.reading_lists (id, user_id, name, description, is_public, share_token, share_count, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: reading_log_entries; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.reading_log_entries (id, registration_id, logged_at, books_read, minutes_read, pages_read, title, author, notes, rating, book_cover_url) FROM stdin;
\.


--
-- Data for Name: reading_programs; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.reading_programs (id, name, description, program_type, age_group, target_age_min, target_age_max, start_date, end_date, reading_goal_type, reading_goal_value, is_active, is_school_program, partner_id, curriculum_alignment, grade_levels, reading_levels, created_by_id, created_at, updated_at) FROM stdin;
4	Summer Reading Challenge 2026	Read 10 books this summer and win prizes!	summer	Elementary	6	12	2026-06-15	2026-08-31	books	10	t	f	\N	\N	["1","2","3","4"]	["beginner","intermediate"]	2	2026-02-14 19:49:44.127131+00	2026-02-14 19:49:44.127131+00
5	Winter Reading Adventure	Cozy up with books!	winter	All Ages	5	99	2025-12-01	2026-02-28	books	6	t	f	\N	\N	[]	["all"]	2	2026-02-14 19:49:44.127131+00	2026-02-14 19:49:44.127131+00
6	School Reading Partnership	Year-round program.	year_round	Elementary	5	11	2024-09-01	2025-06-30	minutes	1000	t	t	6	\N	["K","1","2"]	["beginner"]	2	2026-02-14 19:49:44.127131+00	2026-02-14 19:49:44.127131+00
\.


--
-- Data for Name: reading_registrations; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.reading_registrations (id, user_id, program_id, registered_at, goal_target) FROM stdin;
\.


--
-- Data for Name: refresh_tokens; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.refresh_tokens (id, user_id, token, device_info, ip_address, created_at, expires_at, revoked_at, last_active_at) FROM stdin;
1	1	GIV5gUffJQoDB6yqpwa47nemAZv6cEtcb7q0_VI6IWE	curl/8.5.0	172.18.0.6	2026-02-14 16:27:49.412998+00	2026-02-21 16:27:49.685404+00	\N	2026-02-14 16:27:49.412998+00
2	1	lJN1QKGcEYOV70ww2rtV5dVp6j01n1e6UP6Uzo2EFc8	curl/8.5.0	172.18.0.6	2026-02-14 16:28:20.298538+00	2026-02-21 16:28:20.563919+00	\N	2026-02-14 16:28:20.298538+00
3	1	Wt6SZRwYoWtqtkY8y4L_HS09DDgv6-YSRRkZ7uj265E	curl/8.5.0	172.18.0.6	2026-02-14 16:36:47.321133+00	2026-02-21 16:36:47.560617+00	\N	2026-02-14 16:36:47.321133+00
4	3	CA9wTmSWUO0VoTDDoKSiVGZ19KnNnA17flcyY8nUfOo	curl/8.5.0	172.18.0.6	2026-02-14 16:59:51.669873+00	2026-02-21 16:59:51.914566+00	\N	2026-02-14 16:59:51.669873+00
5	9	W3fiW_-wjt0nUkuEzxPKfuKqwN0HAQx5lJedl3XxpoQ	Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.2 Safari/605.1.15	172.18.0.6	2026-02-15 00:46:37.821695+00	2026-02-22 00:46:38.138167+00	2026-02-15 00:50:45.293342+00	2026-02-15 00:46:37.821695+00
6	9	YO7T4K63ShdFWI8NBtL7Py_r_PBzhpQKqPu1xJB2DdE	Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.2 Safari/605.1.15	172.18.0.6	2026-02-15 00:50:45.029411+00	2026-02-22 00:50:45.297372+00	2026-02-15 00:52:02.555033+00	2026-02-15 00:50:45.029411+00
7	9	-ENduyFXymKD00VT4uaEeB_vP0cPcraIJC3IejTdBqk	Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.2 Safari/605.1.15	172.18.0.6	2026-02-15 00:52:02.549997+00	2026-02-22 00:52:02.555205+00	2026-02-15 01:02:02.932929+00	2026-02-15 00:52:02.549997+00
8	9	_SOzRhnCYYqM_d7MLlnAu5WSn1VwUXcLcCq1KyNmubo	Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.2 Safari/605.1.15	172.18.0.6	2026-02-15 01:02:02.875225+00	2026-02-22 01:02:02.941749+00	2026-02-15 01:04:41.806551+00	2026-02-15 01:02:02.875225+00
9	9	F11AIGZbFYtDu7Thcsc9J21jfnIWkwl3jTmx3DU_dts	Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.2 Safari/605.1.15	172.18.0.6	2026-02-15 01:04:41.571994+00	2026-02-22 01:04:41.80689+00	\N	2026-02-15 01:04:41.571994+00
10	6	VztPtj2jkM4R-wh_092cTnqgagS85IVEBDbUemJpmms	Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/144.0.0.0 Safari/537.36	172.18.0.6	2026-02-15 01:58:13.681867+00	2026-02-22 01:58:13.950005+00	2026-02-15 02:02:35.830618+00	2026-02-15 01:58:13.681867+00
11	6	j8F53TmSOVha9jeC4ePpZ2PyHE3Rae4IJG0toYQ1Di4	Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/144.0.0.0 Safari/537.36	172.18.0.6	2026-02-15 02:02:35.785337+00	2026-02-22 02:02:35.834455+00	2026-02-15 02:02:43.02963+00	2026-02-15 02:02:35.785337+00
12	6	nLWOQwvd6yu0WgqWRIcSdgNbYDy5EdWTjplIkOh2W5g	Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/144.0.0.0 Safari/537.36	172.18.0.6	2026-02-15 02:02:43.025507+00	2026-02-22 02:02:43.029803+00	2026-02-15 02:03:22.242044+00	2026-02-15 02:02:43.025507+00
13	6	f1TuT2iCVLWKpZ-134nBwnZp7ezAMDyB2_qo5tRMJPY	Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/144.0.0.0 Safari/537.36	172.18.0.6	2026-02-15 02:03:22.218605+00	2026-02-22 02:03:22.242207+00	2026-02-15 02:05:34.621398+00	2026-02-15 02:03:22.218605+00
14	6	D0FhH0JiGSJA01tOuI0tE-acLiyVppMHhvPNu0wka3U	Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/144.0.0.0 Safari/537.36	172.18.0.6	2026-02-15 02:05:34.601787+00	2026-02-22 02:05:34.62147+00	2026-02-15 02:08:52.416763+00	2026-02-15 02:05:34.601787+00
15	6	yaOnGNkNNKg38UGlhPgxRfALM7YJ8oWpwe4onsKrEak	Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/144.0.0.0 Safari/537.36	172.18.0.6	2026-02-15 02:08:52.386811+00	2026-02-22 02:08:52.416879+00	2026-02-15 02:10:12.619174+00	2026-02-15 02:08:52.386811+00
16	6	F8B0LgWokg1bpcyCF6KWa5qkdVwRyEZ4qO-RFE-GwmI	Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/144.0.0.0 Safari/537.36	172.18.0.6	2026-02-15 02:10:12.396142+00	2026-02-22 02:10:12.629233+00	2026-02-15 02:11:14.475383+00	2026-02-15 02:10:12.396142+00
17	6	fhd71RLa4QAT_Q8Sz-jhrG32JesuH4yfCVmoB9_t1HY	Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/144.0.0.0 Safari/537.36	172.18.0.6	2026-02-15 02:11:14.409074+00	2026-02-22 02:11:14.48094+00	2026-02-15 02:12:34.213946+00	2026-02-15 02:11:14.409074+00
18	6	E6yZeh8DIaEjSYERgqrhVQXa9OrP9nM1f8wP3VBkMkk	Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/144.0.0.0 Safari/537.36	172.18.0.6	2026-02-15 02:12:34.186915+00	2026-02-22 02:12:34.214409+00	2026-02-15 02:30:14.136496+00	2026-02-15 02:12:34.186915+00
19	6	Ys427xYEm5xYym0z33FE1Ea9EKtcC2TqTfjXydxnD6o	Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/144.0.0.0 Safari/537.36	172.18.0.6	2026-02-15 02:30:14.127895+00	2026-02-22 02:30:14.136699+00	\N	2026-02-15 02:30:14.127895+00
\.


--
-- Data for Name: role_permissions; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.role_permissions (id, role, permission_id, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: role_settings; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.role_settings (id, role, max_checkouts, max_holds, max_renewals, checkout_duration_days, hold_duration_days, max_fine_amount, fine_exempt, use_reading_minutes, minutes_per_day_overdue, max_reading_minutes_owed, can_use_digital_resources, can_access_adult_content, can_book_meeting_rooms, can_use_3d_printer, requires_guardian, home_delivery_eligible, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: room_equipment; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.room_equipment (id, name, description, equipment_code, total_quantity, is_active, requires_staff_setup, setup_instructions, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: room_occupancy_sensors; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.room_occupancy_sensors (id, room_id, reservation_id, is_occupied, confidence, sensor_type, detected_at, last_motion_at) FROM stdin;
\.


--
-- Data for Name: room_prep_notes; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.room_prep_notes (id, reservation_id, setup_instructions, equipment_to_setup, special_requirements, is_completed, completed_by, completed_at, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: room_queues; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.room_queues (id, room_id, patron_id, "position", joined_at, estimated_ready_at, notified_at, ready_timeout_at) FROM stdin;
\.


--
-- Data for Name: room_reservations; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.room_reservations (id, room_id, patron_id, start_time, end_time, status, purpose, attendee_count, equipment_requested, contact_name, contact_email, contact_phone, is_recurring, recurrence_pattern, recurrence_end_date, parent_reservation_id, approved_by, approved_at, rejection_reason, checked_in_at, cancelled_at, cancelled_by, cancellation_reason, is_staff_override, override_reason, internal_notes, confirmation_sent_at, reminder_sent_at, is_walkin, released_early_at, released_early_by, extended_until, queue_position, occupancy_sensor_active, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: room_usage_stats; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.room_usage_stats (id, room_id, date, total_reservations, completed_reservations, cancelled_reservations, no_show_count, total_hours_booked, total_attendees, hourly_usage) FROM stdin;
\.


--
-- Data for Name: room_waitlist; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.room_waitlist (id, room_id, patron_id, desired_start_time, desired_end_time, status, notified_at, expires_at, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: rooms; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.rooms (id, name, description, branch_id, branch_name, room_type, capacity, floor, room_number, amenities, available_equipment, requires_approval, max_duration_minutes, min_duration_minutes, advance_booking_days, min_advance_hours, operating_hours, image_url, is_walkable, walk_in_enabled, walk_in_duration_minutes, max_concurrent_walkins, walkout_grace_minutes, enable_occupancy_sensor, is_active, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: school_badges; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.school_badges (id, partner_id, badge_name, badge_description, badge_icon_url, threshold_type, threshold_value, is_active) FROM stdin;
\.


--
-- Data for Name: school_badges_earned; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.school_badges_earned (id, badge_id, user_id, earned_at) FROM stdin;
\.


--
-- Data for Name: selection_list_items; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.selection_list_items (id, title, author, isbn, cover_url, estimated_price, source, source_id, priority, requested_by_id, notes, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: service_continuity_priorities; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.service_continuity_priorities (id, service_name, service_description, service_category, priority, rto_minutes, rpo_minutes, max_acceptable_downtime, has_paper_process, has_phone_process, manual_workaround, estimated_manual_capacity, required_staff_roles, required_equipment, critical_forms, depends_on_services, supports_services, is_monitored, status_check_frequency_minutes, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: shared_reading_list_items; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.shared_reading_list_items (id, reading_list_id, isbn, title, author, reading_level, description, book_cover_url, tags, librarian_notes, teacher_notes, suggested_by_id) FROM stdin;
\.


--
-- Data for Name: shared_reading_lists; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.shared_reading_lists (id, name, description, partner_id, program_id, curriculum_alignment, grade_levels, reading_levels, topics, is_active, created_by_id, updated_by_id, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: system_health_metrics; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.system_health_metrics (id, organization_id, recorded_at, response_time_p50_ms, response_time_p95_ms, response_time_p99_ms, cpu_usage_percent, memory_usage_percent, disk_usage_percent, db_connection_pool_used, db_connection_pool_available, db_query_latency_ms, cache_hit_rate_percent, cache_latency_ms, error_rate_percent, error_count, is_degraded, is_slow, slow_reason, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: system_status_logs; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.system_status_logs (id, organization_id, status, component, title, description, patron_message, technical_details, started_at, estimated_fix_time, resolved_at, is_public, is_scheduled, notified_staff, notified_patrons, staff_notified_at, patrons_notified_at, recovery_alert_sent, recovery_alert_sent_at, available_features, degraded_features, offline_alternatives, reported_by_id, resolved_by_id, resolution_notes, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: take_home_reading_bundles; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.take_home_reading_bundles (id, partner_id, name, description, bundle_theme, book_count, grade_levels, reading_levels, copies_available, copies_distributed, last_distributed_date, is_active) FROM stdin;
\.


--
-- Data for Name: teacher_training_modules; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.teacher_training_modules (id, partner_id, title, description, content_url, duration_minutes, category, level, is_active) FROM stdin;
\.


--
-- Data for Name: training_completions; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.training_completions (id, module_id, user_id, started_at, completed_at, status, quiz_score, passed_assessment) FROM stdin;
\.


--
-- Data for Name: users; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.users (id, email, password_hash, first_name, last_name, role, is_active, patron_status, suspension_reason, suspended_until, suspended_at, suspended_by_id, block_reason, blocked_at, blocked_by_id, date_of_death, deceased_marked_at, deceased_marked_by_id, estate_contact_name, estate_contact_email, estate_contact_phone, estate_followup_required, estate_followup_notes, library_card, phone, address, notice_preference, address_line1, address_line2, city, state, zip_code, country, address_status, address_verified_at, address_returned_mail_count, address_last_returned_at, emergency_contact_name, emergency_contact_phone, preferred_contact_method, language_preference, accessibility_needs, patron_type, custom_fields, photo_url, date_of_birth, parent_guardian_id, parental_consent_given, parental_consent_date, parental_consent_email, parental_consent_token, parental_consent_token_expires, deletion_requested_at, deletion_scheduled_for, reading_minutes_owed, reading_minutes_logged, failed_login_attempts, locked_until, reset_token, reset_token_expires, email_verified, verification_token, verification_token_expires, track_reading_history, discreet_receipts, allow_staff_access_to_history, notification_frequency, onboarding_completed_at, onboarding_version, onboarding_skipped, show_tooltips, show_feature_highlights, first_login_at, getting_started_progress, last_login, card_expires_at, home_branch_id, home_library_system_id, work_branch_id, created_at, updated_at) FROM stdin;
2	final@littleschitt.com	$2b$12$qzBRKIlwusWdWIrJSALC0OrmyrdPZm.4JD0yihLtraIHNVERJvpwW	Final	Test	PATRON	t	ACTIVE	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	f	\N	LSC680952	\N	\N	EMAIL	\N	\N	\N	\N	\N	USA	UNVERIFIED	\N	0	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	f	\N	\N	\N	\N	\N	\N	0	0	0	\N	\N	\N	f	UWmnMSew0OMPmCh4S87oOVEaKf6RdEjztVpLomaHU4w	2026-02-15 16:36:47.222535+00	f	t	f	instant	\N	1.0	f	t	t	\N	\N	\N	\N	\N	\N	\N	2026-02-14 16:36:46.960676+00	2026-02-14 16:36:46.960676+00
1	testuser@littleschitt.com	$2b$12$8m/vJpGkP7ZKgo9.QV6NA.GPsTZPa3d7/PnHitBCur9WAoTJ5l382	Test	User	PATRON	t	ACTIVE	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	f	\N	LSC173874	\N	\N	EMAIL	\N	\N	\N	\N	\N	USA	UNVERIFIED	\N	0	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	f	\N	\N	\N	\N	\N	\N	0	0	0	\N	\N	\N	t	9DQt6Pz09Ekb6gDuwNimhC3QyrMPYlfjofHGjKhhbmE	2026-02-15 16:27:19.883318+00	f	t	f	instant	\N	1.0	f	t	t	\N	\N	2026-02-14 16:36:47.55941+00	\N	\N	\N	\N	2026-02-14 16:27:19.527422+00	2026-02-14 16:27:19.527422+00
3	testprod@littleschitt.com	$2b$12$mI1RtHsoJsRAZqEAKWdkqO5vKr/fBHx69TE/a/iOWMTGsx8/qOm.K	Prod	User	PATRON	t	ACTIVE	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	f	\N	LSC501540	\N	\N	EMAIL	\N	\N	\N	\N	\N	USA	UNVERIFIED	\N	0	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	f	\N	\N	\N	\N	\N	\N	0	0	0	\N	\N	\N	t	jnGYUyMbmEoJxtTqpImh4uwPqWiNjOiJTZ86tKF7uKg	2026-02-15 16:58:27.677602+00	f	t	f	instant	\N	1.0	f	t	t	\N	\N	2026-02-14 16:59:51.914099+00	\N	\N	\N	\N	2026-02-14 16:58:27.388063+00	2026-02-14 16:58:27.388063+00
4	guardian@library.test	$2b$12$M7K7CD5h/TewfXc/vEI01OJ.9umBRSgvztoiJ7CHMyTlmmhILVhTu	Guardian	Parent	PATRON	t	ACTIVE	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	f	\N	\N	\N	\N	EMAIL	\N	\N	\N	\N	\N	USA	UNVERIFIED	\N	0	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	f	\N	\N	\N	\N	\N	\N	0	0	0	\N	\N	\N	t	\N	\N	t	t	f	instant	\N	1.0	f	t	t	\N	\N	\N	\N	\N	\N	\N	2026-02-15 00:46:10.919017+00	2026-02-15 00:46:10.919017+00
5	superadmin@library.test	$2b$12$Z.b7Ip52e.gpOoVUkHfK2eaHqP5lBxePDnk6JsysjS/24kV.zm.r6	Super	Admin	SUPER_ADMIN	t	ACTIVE	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	f	\N	\N	\N	\N	EMAIL	\N	\N	\N	\N	\N	USA	UNVERIFIED	\N	0	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	f	\N	\N	\N	\N	\N	\N	0	0	0	\N	\N	\N	t	\N	\N	t	t	f	instant	\N	1.0	f	t	t	\N	\N	\N	\N	\N	\N	\N	2026-02-15 00:46:10.919017+00	2026-02-15 00:46:10.919017+00
7	director@library.test	$2b$12$LyDCZMgjuZz12bGMuI1S6OpXqV86bIBbTJVQvyrxyUoi0xYYrDJCO	Library	Director	DIRECTOR	t	ACTIVE	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	f	\N	\N	\N	\N	EMAIL	\N	\N	\N	\N	\N	USA	UNVERIFIED	\N	0	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	f	\N	\N	\N	\N	\N	\N	0	0	0	\N	\N	\N	t	\N	\N	t	t	f	instant	\N	1.0	f	t	t	\N	\N	\N	\N	\N	\N	\N	2026-02-15 00:46:10.919017+00	2026-02-15 00:46:10.919017+00
8	legal@library.test	$2b$12$r3j2OhzAAlBarseUA0Wsr.z46EKTWj.MRRXnHIaBkWfGrcex2dAbe	Legal	Counsel	LEGAL	t	ACTIVE	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	f	\N	\N	\N	\N	EMAIL	\N	\N	\N	\N	\N	USA	UNVERIFIED	\N	0	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	f	\N	\N	\N	\N	\N	\N	0	0	0	\N	\N	\N	t	\N	\N	t	t	f	instant	\N	1.0	f	t	t	\N	\N	\N	\N	\N	\N	\N	2026-02-15 00:46:10.919017+00	2026-02-15 00:46:10.919017+00
10	staff.main@library.test	$2b$12$HSvhNPXbR2LsMUGBNWfvKuM81hNK2ynfuOzrSBDeE/sxwob55Elze	Main	Branch Staff	STAFF	t	ACTIVE	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	f	\N	\N	\N	\N	EMAIL	\N	\N	\N	\N	\N	USA	UNVERIFIED	\N	0	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	f	\N	\N	\N	\N	\N	\N	0	0	0	\N	\N	\N	t	\N	\N	t	t	f	instant	\N	1.0	f	t	t	\N	\N	\N	\N	\N	\N	\N	2026-02-15 00:46:10.919017+00	2026-02-15 00:46:10.919017+00
11	staff.downtown@library.test	$2b$12$wHZRwJabahfZ8phV.V21TubQpKY7GB4OAEi3AwmEOGscNyg8Y488y	Downtown	Branch Staff	STAFF	t	ACTIVE	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	f	\N	\N	\N	\N	EMAIL	\N	\N	\N	\N	\N	USA	UNVERIFIED	\N	0	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	f	\N	\N	\N	\N	\N	\N	0	0	0	\N	\N	\N	t	\N	\N	t	t	f	instant	\N	1.0	f	t	t	\N	\N	\N	\N	\N	\N	\N	2026-02-15 00:46:10.919017+00	2026-02-15 00:46:10.919017+00
12	patron.reader@library.test	$2b$12$UkzcjcTP6l.lzZbAjgYTZemzhQ/WBQpcw8C/FJHb15c1QFBLmgABu	Reader	Patron	PATRON	t	ACTIVE	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	f	\N	\N	\N	\N	EMAIL	\N	\N	\N	\N	\N	USA	UNVERIFIED	\N	0	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	f	\N	\N	\N	\N	\N	\N	0	0	0	\N	\N	\N	t	\N	\N	t	t	f	instant	\N	1.0	f	t	t	\N	\N	\N	\N	\N	\N	\N	2026-02-15 00:46:10.919017+00	2026-02-15 00:46:10.919017+00
13	patron.active@library.test	$2b$12$SvKd3gqax7coN97QBqk0Juc2pMnReYJHBioD22Ww5x2TXrOkgk0j6	Active	Member	PATRON	t	ACTIVE	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	f	\N	\N	\N	\N	EMAIL	\N	\N	\N	\N	\N	USA	UNVERIFIED	\N	0	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	f	\N	\N	\N	\N	\N	\N	0	0	0	\N	\N	\N	t	\N	\N	t	t	f	instant	\N	1.0	f	t	t	\N	\N	\N	\N	\N	\N	\N	2026-02-15 00:46:10.919017+00	2026-02-15 00:46:10.919017+00
14	child@library.test	$2b$12$MxD5zhE1UaZLqOybi/nqouXuSYY.R7lCQLOr04KFptj0i7K8.vP2S	Child	User	CHILD	t	ACTIVE	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	f	\N	\N	\N	\N	EMAIL	\N	\N	\N	\N	\N	USA	UNVERIFIED	\N	0	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	4	f	\N	\N	\N	\N	\N	\N	0	0	0	\N	\N	\N	t	\N	\N	t	t	f	instant	\N	1.0	f	t	t	\N	\N	\N	\N	\N	\N	\N	2026-02-15 00:46:10.919017+00	2026-02-15 00:46:10.919017+00
15	bookmobile@library.test	$2b$12$BxLKCr9ZmIIQYu0N0hib4OB4nV5EfgL6lqwTt744EA7qDxo8AiFx2	Book	Mobile	BOOKMOBILE	t	ACTIVE	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	f	\N	\N	\N	\N	EMAIL	\N	\N	\N	\N	\N	USA	UNVERIFIED	\N	0	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	f	\N	\N	\N	\N	\N	\N	0	0	0	\N	\N	\N	t	\N	\N	t	t	f	instant	\N	1.0	f	t	t	\N	\N	\N	\N	\N	\N	\N	2026-02-15 00:46:10.919017+00	2026-02-15 00:46:10.919017+00
16	homebound@library.test	$2b$12$.Mb3qpSQT71U24GDeH1a0uX/Q6kl3RSGvIJN3sgW6yE/KtoeCh9rC	Home	Bound	HOMEBOND	t	ACTIVE	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	f	\N	\N	\N	\N	EMAIL	\N	\N	\N	\N	\N	USA	UNVERIFIED	\N	0	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	f	\N	\N	\N	\N	\N	\N	0	0	0	\N	\N	\N	t	\N	\N	t	t	f	instant	\N	1.0	f	t	t	\N	\N	\N	\N	\N	\N	\N	2026-02-15 00:46:10.919017+00	2026-02-15 00:46:10.919017+00
9	staff@library.test	$2b$12$N/KpMMya7gLQJprQY4K1CuhjnQqevHvVIibvmAJgW6ArKDwXEmrsq	Library	Staff	STAFF	t	ACTIVE	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	f	\N	\N	\N	\N	EMAIL	\N	\N	\N	\N	\N	USA	UNVERIFIED	\N	0	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	f	\N	\N	\N	\N	\N	\N	0	0	0	\N	\N	\N	t	\N	\N	t	t	f	instant	\N	1.0	f	t	t	\N	\N	2026-02-15 00:46:38.125012+00	\N	\N	\N	\N	2026-02-15 00:46:10.919017+00	2026-02-15 00:46:10.919017+00
6	admin@library.test	$2b$12$BVXSLrqEYFuBgVJuEZWVMOZp.JoVVwoUCen8r0vLaP1LLI.PoHJhW	Admin	User	ADMIN	t	ACTIVE	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	f	\N	\N	\N	\N	EMAIL	\N	\N	\N	\N	\N	USA	UNVERIFIED	\N	0	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	f	\N	\N	\N	\N	\N	\N	0	0	0	\N	\N	\N	t	\N	\N	t	t	f	instant	\N	1.0	f	t	t	\N	\N	2026-02-15 01:58:13.949256+00	\N	\N	\N	\N	2026-02-15 00:46:10.919017+00	2026-02-15 00:46:10.919017+00
\.


--
-- Data for Name: vendor_edi_profiles; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.vendor_edi_profiles (id, vendor_id, is_enabled, edi_standard, sender_id, sender_qualifier, receiver_id, receiver_qualifier, transport_protocol, transport_host, transport_port, transport_username, transport_password, transport_directory_outbound, transport_directory_inbound, ssh_private_key, vendor_settings, supports_orders, supports_ordrsp, supports_desadv, supports_invoic, max_retries, retry_interval_minutes, auto_send_orders, auto_process_responses, auto_approve_invoices, invoice_tolerance_percent, is_test_mode, last_transmission_at, last_successful_transmission_at, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: vendors; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.vendors (id, name, contact_name, email, phone, address, account_number, notes, is_active, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: weeding_candidates; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.weeding_candidates (id, item_copy_id, status, reason, reason_notes, last_checkout_date, total_checkouts, years_since_acquisition, condition_score, auto_generated, reviewed_by_id, reviewed_at, review_notes, approved_by_id, approved_at, approval_notes, rejected_by_id, rejected_at, rejection_reason, disposal_method, disposal_date, disposal_notes, disposal_recipient, created_at, updated_at, created_by_id) FROM stdin;
\.


--
-- Name: audit_scans_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.audit_scans_id_seq', 1, false);


--
-- Name: building_closures_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.building_closures_id_seq', 1, false);


--
-- Name: bundle_distributions_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.bundle_distributions_id_seq', 1, false);


--
-- Name: cascade_contact_notifications_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.cascade_contact_notifications_id_seq', 1, false);


--
-- Name: cascade_execution_logs_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.cascade_execution_logs_id_seq', 1, false);


--
-- Name: catalog_items_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.catalog_items_id_seq', 15, true);


--
-- Name: checkouts_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.checkouts_id_seq', 1, false);


--
-- Name: collection_recovery_projects_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.collection_recovery_projects_id_seq', 1, false);


--
-- Name: community_resource_hubs_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.community_resource_hubs_id_seq', 1, false);


--
-- Name: condition_changes_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.condition_changes_id_seq', 1, false);


--
-- Name: consultation_attendees_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.consultation_attendees_id_seq', 1, false);


--
-- Name: damaged_items_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.damaged_items_id_seq', 1, false);


--
-- Name: data_sync_queue_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.data_sync_queue_id_seq', 1, false);


--
-- Name: deleted_emails_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.deleted_emails_id_seq', 1, false);


--
-- Name: ebook_submission_reviews_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.ebook_submission_reviews_id_seq', 1, false);


--
-- Name: edi_invoices_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.edi_invoices_id_seq', 1, false);


--
-- Name: edi_order_responses_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.edi_order_responses_id_seq', 1, false);


--
-- Name: edi_shipment_notices_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.edi_shipment_notices_id_seq', 1, false);


--
-- Name: edi_transactions_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.edi_transactions_id_seq', 1, false);


--
-- Name: emergency_contact_cascades_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.emergency_contact_cascades_id_seq', 1, false);


--
-- Name: eod_security_checks_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.eod_security_checks_id_seq', 1, false);


--
-- Name: eod_sessions_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.eod_sessions_id_seq', 1, true);


--
-- Name: eod_statistics_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.eod_statistics_id_seq', 1, false);


--
-- Name: eod_tasks_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.eod_tasks_id_seq', 1, false);


--
-- Name: eod_templates_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.eod_templates_id_seq', 2, true);


--
-- Name: equipment_agreements_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.equipment_agreements_id_seq', 1, false);


--
-- Name: equipment_alerts_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.equipment_alerts_id_seq', 1, false);


--
-- Name: equipment_checkouts_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.equipment_checkouts_id_seq', 1, false);


--
-- Name: equipment_condition_logs_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.equipment_condition_logs_id_seq', 1, false);


--
-- Name: equipment_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.equipment_id_seq', 1, false);


--
-- Name: equipment_maintenance_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.equipment_maintenance_id_seq', 1, false);


--
-- Name: equipment_reservations_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.equipment_reservations_id_seq', 1, false);


--
-- Name: event_registrations_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.event_registrations_id_seq', 1, false);


--
-- Name: events_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.events_id_seq', 1, true);


--
-- Name: failed_job_records_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.failed_job_records_id_seq', 1, false);


--
-- Name: family_challenge_registrations_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.family_challenge_registrations_id_seq', 1, false);


--
-- Name: family_reading_challenges_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.family_reading_challenges_id_seq', 1, false);


--
-- Name: favorites_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.favorites_id_seq', 1, false);


--
-- Name: fine_payment_history_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.fine_payment_history_id_seq', 1, false);


--
-- Name: fine_policies_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.fine_policies_id_seq', 1, false);


--
-- Name: fines_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.fines_id_seq', 1, false);


--
-- Name: funds_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.funds_id_seq', 1, false);


--
-- Name: holds_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.holds_id_seq', 1, false);


--
-- Name: indie_authors_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.indie_authors_id_seq', 1, false);


--
-- Name: indie_ebook_borrows_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.indie_ebook_borrows_id_seq', 1, false);


--
-- Name: indie_ebook_versions_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.indie_ebook_versions_id_seq', 1, false);


--
-- Name: indie_ebook_waitlist_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.indie_ebook_waitlist_id_seq', 1, false);


--
-- Name: indie_ebooks_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.indie_ebooks_id_seq', 1, false);


--
-- Name: insurance_documentations_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.insurance_documentations_id_seq', 1, false);


--
-- Name: inventory_audits_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.inventory_audits_id_seq', 1, false);


--
-- Name: item_copies_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.item_copies_id_seq', 1, false);


--
-- Name: item_lifecycle_events_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.item_lifecycle_events_id_seq', 1, false);


--
-- Name: job_alert_thresholds_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.job_alert_thresholds_id_seq', 1, false);


--
-- Name: job_execution_logs_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.job_execution_logs_id_seq', 493, true);


--
-- Name: librarian_consultation_slots_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.librarian_consultation_slots_id_seq', 1, false);


--
-- Name: list_items_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.list_items_id_seq', 1, false);


--
-- Name: offline_modes_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.offline_modes_id_seq', 1, false);


--
-- Name: operation_contact_cascades_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.operation_contact_cascades_id_seq', 1, false);


--
-- Name: order_templates_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.order_templates_id_seq', 1, false);


--
-- Name: outreach_partners_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.outreach_partners_id_seq', 10, true);


--
-- Name: paper_backup_forms_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.paper_backup_forms_id_seq', 1, false);


--
-- Name: paper_backup_submissions_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.paper_backup_submissions_id_seq', 1, false);


--
-- Name: password_history_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.password_history_id_seq', 1, false);


--
-- Name: payment_plans_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.payment_plans_id_seq', 1, false);


--
-- Name: permissions_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.permissions_id_seq', 1, false);


--
-- Name: post_disaster_assessments_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.post_disaster_assessments_id_seq', 1, false);


--
-- Name: program_registrations_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.program_registrations_id_seq', 1, false);


--
-- Name: programs_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.programs_id_seq', 1, false);


--
-- Name: purchase_order_items_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.purchase_order_items_id_seq', 1, false);


--
-- Name: purchase_orders_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.purchase_orders_id_seq', 1, false);


--
-- Name: reading_achievements_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.reading_achievements_id_seq', 1, false);


--
-- Name: reading_ambassador_certifications_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.reading_ambassador_certifications_id_seq', 1, false);


--
-- Name: reading_lists_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.reading_lists_id_seq', 1, false);


--
-- Name: reading_log_entries_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.reading_log_entries_id_seq', 1, false);


--
-- Name: reading_programs_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.reading_programs_id_seq', 6, true);


--
-- Name: reading_registrations_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.reading_registrations_id_seq', 1, false);


--
-- Name: refresh_tokens_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.refresh_tokens_id_seq', 19, true);


--
-- Name: role_permissions_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.role_permissions_id_seq', 1, false);


--
-- Name: role_settings_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.role_settings_id_seq', 1, false);


--
-- Name: room_equipment_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.room_equipment_id_seq', 1, false);


--
-- Name: room_occupancy_sensors_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.room_occupancy_sensors_id_seq', 1, false);


--
-- Name: room_prep_notes_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.room_prep_notes_id_seq', 1, false);


--
-- Name: room_queues_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.room_queues_id_seq', 1, false);


--
-- Name: room_reservations_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.room_reservations_id_seq', 1, false);


--
-- Name: room_usage_stats_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.room_usage_stats_id_seq', 1, false);


--
-- Name: room_waitlist_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.room_waitlist_id_seq', 1, false);


--
-- Name: rooms_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.rooms_id_seq', 1, false);


--
-- Name: school_badges_earned_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.school_badges_earned_id_seq', 1, false);


--
-- Name: school_badges_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.school_badges_id_seq', 1, false);


--
-- Name: selection_list_items_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.selection_list_items_id_seq', 1, false);


--
-- Name: service_continuity_priorities_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.service_continuity_priorities_id_seq', 1, false);


--
-- Name: shared_reading_list_items_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.shared_reading_list_items_id_seq', 1, false);


--
-- Name: shared_reading_lists_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.shared_reading_lists_id_seq', 1, false);


--
-- Name: system_health_metrics_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.system_health_metrics_id_seq', 1, false);


--
-- Name: system_status_logs_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.system_status_logs_id_seq', 1, false);


--
-- Name: take_home_reading_bundles_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.take_home_reading_bundles_id_seq', 1, false);


--
-- Name: teacher_training_modules_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.teacher_training_modules_id_seq', 1, false);


--
-- Name: training_completions_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.training_completions_id_seq', 1, false);


--
-- Name: users_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.users_id_seq', 16, true);


--
-- Name: vendor_edi_profiles_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.vendor_edi_profiles_id_seq', 1, false);


--
-- Name: vendors_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.vendors_id_seq', 1, false);


--
-- Name: weeding_candidates_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.weeding_candidates_id_seq', 1, false);


--
-- Name: alembic_version alembic_version_pkc; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.alembic_version
    ADD CONSTRAINT alembic_version_pkc PRIMARY KEY (version_num);


--
-- Name: apscheduler_jobs apscheduler_jobs_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.apscheduler_jobs
    ADD CONSTRAINT apscheduler_jobs_pkey PRIMARY KEY (id);


--
-- Name: audit_scans audit_scans_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.audit_scans
    ADD CONSTRAINT audit_scans_pkey PRIMARY KEY (id);


--
-- Name: building_closures building_closures_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.building_closures
    ADD CONSTRAINT building_closures_pkey PRIMARY KEY (id);


--
-- Name: bundle_distributions bundle_distributions_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.bundle_distributions
    ADD CONSTRAINT bundle_distributions_pkey PRIMARY KEY (id);


--
-- Name: cascade_contact_notifications cascade_contact_notifications_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.cascade_contact_notifications
    ADD CONSTRAINT cascade_contact_notifications_pkey PRIMARY KEY (id);


--
-- Name: cascade_execution_logs cascade_execution_logs_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.cascade_execution_logs
    ADD CONSTRAINT cascade_execution_logs_pkey PRIMARY KEY (id);


--
-- Name: catalog_items catalog_items_barcode_key; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.catalog_items
    ADD CONSTRAINT catalog_items_barcode_key UNIQUE (barcode);


--
-- Name: catalog_items catalog_items_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.catalog_items
    ADD CONSTRAINT catalog_items_pkey PRIMARY KEY (id);


--
-- Name: checkouts checkouts_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.checkouts
    ADD CONSTRAINT checkouts_pkey PRIMARY KEY (id);


--
-- Name: collection_recovery_projects collection_recovery_projects_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.collection_recovery_projects
    ADD CONSTRAINT collection_recovery_projects_pkey PRIMARY KEY (id);


--
-- Name: community_resource_hubs community_resource_hubs_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.community_resource_hubs
    ADD CONSTRAINT community_resource_hubs_pkey PRIMARY KEY (id);


--
-- Name: condition_changes condition_changes_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.condition_changes
    ADD CONSTRAINT condition_changes_pkey PRIMARY KEY (id);


--
-- Name: consultation_attendees consultation_attendees_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.consultation_attendees
    ADD CONSTRAINT consultation_attendees_pkey PRIMARY KEY (id);


--
-- Name: damaged_items damaged_items_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.damaged_items
    ADD CONSTRAINT damaged_items_pkey PRIMARY KEY (id);


--
-- Name: data_sync_queue data_sync_queue_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.data_sync_queue
    ADD CONSTRAINT data_sync_queue_pkey PRIMARY KEY (id);


--
-- Name: deleted_emails deleted_emails_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.deleted_emails
    ADD CONSTRAINT deleted_emails_pkey PRIMARY KEY (id);


--
-- Name: ebook_submission_reviews ebook_submission_reviews_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.ebook_submission_reviews
    ADD CONSTRAINT ebook_submission_reviews_pkey PRIMARY KEY (id);


--
-- Name: edi_invoices edi_invoices_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.edi_invoices
    ADD CONSTRAINT edi_invoices_pkey PRIMARY KEY (id);


--
-- Name: edi_order_responses edi_order_responses_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.edi_order_responses
    ADD CONSTRAINT edi_order_responses_pkey PRIMARY KEY (id);


--
-- Name: edi_shipment_notices edi_shipment_notices_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.edi_shipment_notices
    ADD CONSTRAINT edi_shipment_notices_pkey PRIMARY KEY (id);


--
-- Name: edi_transactions edi_transactions_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.edi_transactions
    ADD CONSTRAINT edi_transactions_pkey PRIMARY KEY (id);


--
-- Name: emergency_contact_cascades emergency_contact_cascades_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.emergency_contact_cascades
    ADD CONSTRAINT emergency_contact_cascades_pkey PRIMARY KEY (id);


--
-- Name: eod_security_checks eod_security_checks_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.eod_security_checks
    ADD CONSTRAINT eod_security_checks_pkey PRIMARY KEY (id);


--
-- Name: eod_sessions eod_sessions_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.eod_sessions
    ADD CONSTRAINT eod_sessions_pkey PRIMARY KEY (id);


--
-- Name: eod_statistics eod_statistics_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.eod_statistics
    ADD CONSTRAINT eod_statistics_pkey PRIMARY KEY (id);


--
-- Name: eod_tasks eod_tasks_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.eod_tasks
    ADD CONSTRAINT eod_tasks_pkey PRIMARY KEY (id);


--
-- Name: eod_templates eod_templates_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.eod_templates
    ADD CONSTRAINT eod_templates_pkey PRIMARY KEY (id);


--
-- Name: equipment_agreements equipment_agreements_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.equipment_agreements
    ADD CONSTRAINT equipment_agreements_pkey PRIMARY KEY (id);


--
-- Name: equipment_alerts equipment_alerts_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.equipment_alerts
    ADD CONSTRAINT equipment_alerts_pkey PRIMARY KEY (id);


--
-- Name: equipment_checkouts equipment_checkouts_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.equipment_checkouts
    ADD CONSTRAINT equipment_checkouts_pkey PRIMARY KEY (id);


--
-- Name: equipment_condition_logs equipment_condition_logs_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.equipment_condition_logs
    ADD CONSTRAINT equipment_condition_logs_pkey PRIMARY KEY (id);


--
-- Name: equipment_maintenance equipment_maintenance_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.equipment_maintenance
    ADD CONSTRAINT equipment_maintenance_pkey PRIMARY KEY (id);


--
-- Name: equipment equipment_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.equipment
    ADD CONSTRAINT equipment_pkey PRIMARY KEY (id);


--
-- Name: equipment_reservations equipment_reservations_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.equipment_reservations
    ADD CONSTRAINT equipment_reservations_pkey PRIMARY KEY (id);


--
-- Name: event_registrations event_registrations_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.event_registrations
    ADD CONSTRAINT event_registrations_pkey PRIMARY KEY (id);


--
-- Name: events events_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.events
    ADD CONSTRAINT events_pkey PRIMARY KEY (id);


--
-- Name: failed_job_records failed_job_records_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.failed_job_records
    ADD CONSTRAINT failed_job_records_pkey PRIMARY KEY (id);


--
-- Name: family_challenge_registrations family_challenge_registrations_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.family_challenge_registrations
    ADD CONSTRAINT family_challenge_registrations_pkey PRIMARY KEY (id);


--
-- Name: family_reading_challenges family_reading_challenges_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.family_reading_challenges
    ADD CONSTRAINT family_reading_challenges_pkey PRIMARY KEY (id);


--
-- Name: favorites favorites_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.favorites
    ADD CONSTRAINT favorites_pkey PRIMARY KEY (id);


--
-- Name: fine_payment_history fine_payment_history_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.fine_payment_history
    ADD CONSTRAINT fine_payment_history_pkey PRIMARY KEY (id);


--
-- Name: fine_policies fine_policies_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.fine_policies
    ADD CONSTRAINT fine_policies_pkey PRIMARY KEY (id);


--
-- Name: fines fines_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.fines
    ADD CONSTRAINT fines_pkey PRIMARY KEY (id);


--
-- Name: funds funds_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.funds
    ADD CONSTRAINT funds_pkey PRIMARY KEY (id);


--
-- Name: holds holds_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.holds
    ADD CONSTRAINT holds_pkey PRIMARY KEY (id);


--
-- Name: indie_authors indie_authors_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.indie_authors
    ADD CONSTRAINT indie_authors_pkey PRIMARY KEY (id);


--
-- Name: indie_authors indie_authors_stripe_account_id_key; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.indie_authors
    ADD CONSTRAINT indie_authors_stripe_account_id_key UNIQUE (stripe_account_id);


--
-- Name: indie_authors indie_authors_user_id_key; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.indie_authors
    ADD CONSTRAINT indie_authors_user_id_key UNIQUE (user_id);


--
-- Name: indie_ebook_borrows indie_ebook_borrows_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.indie_ebook_borrows
    ADD CONSTRAINT indie_ebook_borrows_pkey PRIMARY KEY (id);


--
-- Name: indie_ebook_versions indie_ebook_versions_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.indie_ebook_versions
    ADD CONSTRAINT indie_ebook_versions_pkey PRIMARY KEY (id);


--
-- Name: indie_ebook_waitlist indie_ebook_waitlist_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.indie_ebook_waitlist
    ADD CONSTRAINT indie_ebook_waitlist_pkey PRIMARY KEY (id);


--
-- Name: indie_ebooks indie_ebooks_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.indie_ebooks
    ADD CONSTRAINT indie_ebooks_pkey PRIMARY KEY (id);


--
-- Name: insurance_documentations insurance_documentations_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.insurance_documentations
    ADD CONSTRAINT insurance_documentations_pkey PRIMARY KEY (id);


--
-- Name: inventory_audits inventory_audits_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.inventory_audits
    ADD CONSTRAINT inventory_audits_pkey PRIMARY KEY (id);


--
-- Name: item_copies item_copies_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.item_copies
    ADD CONSTRAINT item_copies_pkey PRIMARY KEY (id);


--
-- Name: item_lifecycle_events item_lifecycle_events_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.item_lifecycle_events
    ADD CONSTRAINT item_lifecycle_events_pkey PRIMARY KEY (id);


--
-- Name: reading_ambassador_certifications ix_reading_ambassador_certifications_user_id_unique; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.reading_ambassador_certifications
    ADD CONSTRAINT ix_reading_ambassador_certifications_user_id_unique UNIQUE (user_id);


--
-- Name: job_alert_thresholds job_alert_thresholds_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.job_alert_thresholds
    ADD CONSTRAINT job_alert_thresholds_pkey PRIMARY KEY (id);


--
-- Name: job_execution_logs job_execution_logs_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.job_execution_logs
    ADD CONSTRAINT job_execution_logs_pkey PRIMARY KEY (id);


--
-- Name: librarian_consultation_slots librarian_consultation_slots_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.librarian_consultation_slots
    ADD CONSTRAINT librarian_consultation_slots_pkey PRIMARY KEY (id);


--
-- Name: list_items list_items_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.list_items
    ADD CONSTRAINT list_items_pkey PRIMARY KEY (id);


--
-- Name: offline_modes offline_modes_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.offline_modes
    ADD CONSTRAINT offline_modes_pkey PRIMARY KEY (id);


--
-- Name: operation_contact_cascades operation_contact_cascades_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.operation_contact_cascades
    ADD CONSTRAINT operation_contact_cascades_pkey PRIMARY KEY (id);


--
-- Name: order_templates order_templates_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.order_templates
    ADD CONSTRAINT order_templates_pkey PRIMARY KEY (id);


--
-- Name: outreach_partners outreach_partners_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.outreach_partners
    ADD CONSTRAINT outreach_partners_pkey PRIMARY KEY (id);


--
-- Name: paper_backup_forms paper_backup_forms_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.paper_backup_forms
    ADD CONSTRAINT paper_backup_forms_pkey PRIMARY KEY (id);


--
-- Name: paper_backup_submissions paper_backup_submissions_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.paper_backup_submissions
    ADD CONSTRAINT paper_backup_submissions_pkey PRIMARY KEY (id);


--
-- Name: password_history password_history_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.password_history
    ADD CONSTRAINT password_history_pkey PRIMARY KEY (id);


--
-- Name: payment_plans payment_plans_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.payment_plans
    ADD CONSTRAINT payment_plans_pkey PRIMARY KEY (id);


--
-- Name: permissions permissions_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.permissions
    ADD CONSTRAINT permissions_pkey PRIMARY KEY (id);


--
-- Name: post_disaster_assessments post_disaster_assessments_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.post_disaster_assessments
    ADD CONSTRAINT post_disaster_assessments_pkey PRIMARY KEY (id);


--
-- Name: program_registrations program_registrations_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.program_registrations
    ADD CONSTRAINT program_registrations_pkey PRIMARY KEY (id);


--
-- Name: programs programs_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.programs
    ADD CONSTRAINT programs_pkey PRIMARY KEY (id);


--
-- Name: purchase_order_items purchase_order_items_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.purchase_order_items
    ADD CONSTRAINT purchase_order_items_pkey PRIMARY KEY (id);


--
-- Name: purchase_orders purchase_orders_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.purchase_orders
    ADD CONSTRAINT purchase_orders_pkey PRIMARY KEY (id);


--
-- Name: reading_achievements reading_achievements_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.reading_achievements
    ADD CONSTRAINT reading_achievements_pkey PRIMARY KEY (id);


--
-- Name: reading_ambassador_certifications reading_ambassador_certifications_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.reading_ambassador_certifications
    ADD CONSTRAINT reading_ambassador_certifications_pkey PRIMARY KEY (id);


--
-- Name: reading_lists reading_lists_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.reading_lists
    ADD CONSTRAINT reading_lists_pkey PRIMARY KEY (id);


--
-- Name: reading_log_entries reading_log_entries_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.reading_log_entries
    ADD CONSTRAINT reading_log_entries_pkey PRIMARY KEY (id);


--
-- Name: reading_programs reading_programs_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.reading_programs
    ADD CONSTRAINT reading_programs_pkey PRIMARY KEY (id);


--
-- Name: reading_registrations reading_registrations_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.reading_registrations
    ADD CONSTRAINT reading_registrations_pkey PRIMARY KEY (id);


--
-- Name: refresh_tokens refresh_tokens_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.refresh_tokens
    ADD CONSTRAINT refresh_tokens_pkey PRIMARY KEY (id);


--
-- Name: role_permissions role_permissions_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.role_permissions
    ADD CONSTRAINT role_permissions_pkey PRIMARY KEY (id);


--
-- Name: role_settings role_settings_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.role_settings
    ADD CONSTRAINT role_settings_pkey PRIMARY KEY (id);


--
-- Name: room_equipment room_equipment_equipment_code_key; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.room_equipment
    ADD CONSTRAINT room_equipment_equipment_code_key UNIQUE (equipment_code);


--
-- Name: room_equipment room_equipment_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.room_equipment
    ADD CONSTRAINT room_equipment_pkey PRIMARY KEY (id);


--
-- Name: room_occupancy_sensors room_occupancy_sensors_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.room_occupancy_sensors
    ADD CONSTRAINT room_occupancy_sensors_pkey PRIMARY KEY (id);


--
-- Name: room_prep_notes room_prep_notes_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.room_prep_notes
    ADD CONSTRAINT room_prep_notes_pkey PRIMARY KEY (id);


--
-- Name: room_queues room_queues_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.room_queues
    ADD CONSTRAINT room_queues_pkey PRIMARY KEY (id);


--
-- Name: room_reservations room_reservations_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.room_reservations
    ADD CONSTRAINT room_reservations_pkey PRIMARY KEY (id);


--
-- Name: room_usage_stats room_usage_stats_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.room_usage_stats
    ADD CONSTRAINT room_usage_stats_pkey PRIMARY KEY (id);


--
-- Name: room_waitlist room_waitlist_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.room_waitlist
    ADD CONSTRAINT room_waitlist_pkey PRIMARY KEY (id);


--
-- Name: rooms rooms_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.rooms
    ADD CONSTRAINT rooms_pkey PRIMARY KEY (id);


--
-- Name: school_badges_earned school_badges_earned_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.school_badges_earned
    ADD CONSTRAINT school_badges_earned_pkey PRIMARY KEY (id);


--
-- Name: school_badges school_badges_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.school_badges
    ADD CONSTRAINT school_badges_pkey PRIMARY KEY (id);


--
-- Name: selection_list_items selection_list_items_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.selection_list_items
    ADD CONSTRAINT selection_list_items_pkey PRIMARY KEY (id);


--
-- Name: service_continuity_priorities service_continuity_priorities_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.service_continuity_priorities
    ADD CONSTRAINT service_continuity_priorities_pkey PRIMARY KEY (id);


--
-- Name: shared_reading_list_items shared_reading_list_items_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.shared_reading_list_items
    ADD CONSTRAINT shared_reading_list_items_pkey PRIMARY KEY (id);


--
-- Name: shared_reading_lists shared_reading_lists_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.shared_reading_lists
    ADD CONSTRAINT shared_reading_lists_pkey PRIMARY KEY (id);


--
-- Name: system_health_metrics system_health_metrics_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.system_health_metrics
    ADD CONSTRAINT system_health_metrics_pkey PRIMARY KEY (id);


--
-- Name: system_status_logs system_status_logs_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.system_status_logs
    ADD CONSTRAINT system_status_logs_pkey PRIMARY KEY (id);


--
-- Name: take_home_reading_bundles take_home_reading_bundles_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.take_home_reading_bundles
    ADD CONSTRAINT take_home_reading_bundles_pkey PRIMARY KEY (id);


--
-- Name: teacher_training_modules teacher_training_modules_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.teacher_training_modules
    ADD CONSTRAINT teacher_training_modules_pkey PRIMARY KEY (id);


--
-- Name: training_completions training_completions_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.training_completions
    ADD CONSTRAINT training_completions_pkey PRIMARY KEY (id);


--
-- Name: eod_sessions uq_eod_sessions_session_code; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.eod_sessions
    ADD CONSTRAINT uq_eod_sessions_session_code UNIQUE (session_code);


--
-- Name: eod_statistics uq_eod_statistics_date_branch; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.eod_statistics
    ADD CONSTRAINT uq_eod_statistics_date_branch UNIQUE (closing_date, branch_location);


--
-- Name: eod_templates uq_eod_templates_name_branch; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.eod_templates
    ADD CONSTRAINT uq_eod_templates_name_branch UNIQUE (name, branch_location);


--
-- Name: equipment uq_equipment_barcode; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.equipment
    ADD CONSTRAINT uq_equipment_barcode UNIQUE (barcode);


--
-- Name: equipment uq_equipment_serial_number; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.equipment
    ADD CONSTRAINT uq_equipment_serial_number UNIQUE (serial_number);


--
-- Name: item_copies uq_item_copy_catalog_copy_number; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.item_copies
    ADD CONSTRAINT uq_item_copy_catalog_copy_number UNIQUE (catalog_item_id, copy_number);


--
-- Name: list_items uq_list_catalog_item; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.list_items
    ADD CONSTRAINT uq_list_catalog_item UNIQUE (list_id, catalog_item_id);


--
-- Name: favorites uq_user_catalog_favorite; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.favorites
    ADD CONSTRAINT uq_user_catalog_favorite UNIQUE (user_id, catalog_item_id);


--
-- Name: users users_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_pkey PRIMARY KEY (id);


--
-- Name: vendor_edi_profiles vendor_edi_profiles_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.vendor_edi_profiles
    ADD CONSTRAINT vendor_edi_profiles_pkey PRIMARY KEY (id);


--
-- Name: vendors vendors_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.vendors
    ADD CONSTRAINT vendors_pkey PRIMARY KEY (id);


--
-- Name: weeding_candidates weeding_candidates_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.weeding_candidates
    ADD CONSTRAINT weeding_candidates_pkey PRIMARY KEY (id);


--
-- Name: ix_active_equipment_checkout; Type: INDEX; Schema: public; Owner: lsc
--

CREATE UNIQUE INDEX ix_active_equipment_checkout ON public.equipment_checkouts USING btree (equipment_id) WHERE ((status)::text = 'active'::text);


--
-- Name: ix_active_equipment_reservation; Type: INDEX; Schema: public; Owner: lsc
--

CREATE UNIQUE INDEX ix_active_equipment_reservation ON public.equipment_reservations USING btree (equipment_id, user_id) WHERE ((status)::text = ANY ((ARRAY['pending'::character varying, 'confirmed'::character varying, 'ready_for_pickup'::character varying])::text[]));


--
-- Name: ix_active_item_checkout; Type: INDEX; Schema: public; Owner: lsc
--

CREATE UNIQUE INDEX ix_active_item_checkout ON public.checkouts USING btree (item_id) WHERE (status = 'active'::public.checkoutstatus);


--
-- Name: ix_active_user_item_hold; Type: INDEX; Schema: public; Owner: lsc
--

CREATE UNIQUE INDEX ix_active_user_item_hold ON public.holds USING btree (user_id, item_id) WHERE (status = ANY (ARRAY['pending'::public.holdstatus, 'ready'::public.holdstatus]));


--
-- Name: ix_apscheduler_jobs_next_run_time; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_apscheduler_jobs_next_run_time ON public.apscheduler_jobs USING btree (next_run_time);


--
-- Name: ix_audit_scans_audit_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_audit_scans_audit_id ON public.audit_scans USING btree (audit_id);


--
-- Name: ix_audit_scans_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_audit_scans_id ON public.audit_scans USING btree (id);


--
-- Name: ix_building_closures_closure_reason; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_building_closures_closure_reason ON public.building_closures USING btree (closure_reason);


--
-- Name: ix_building_closures_closure_start; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_building_closures_closure_start ON public.building_closures USING btree (closure_start);


--
-- Name: ix_building_closures_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_building_closures_id ON public.building_closures USING btree (id);


--
-- Name: ix_building_closures_is_active; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_building_closures_is_active ON public.building_closures USING btree (is_active);


--
-- Name: ix_bundle_distributions_bundle_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_bundle_distributions_bundle_id ON public.bundle_distributions USING btree (bundle_id);


--
-- Name: ix_bundle_distributions_user_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_bundle_distributions_user_id ON public.bundle_distributions USING btree (user_id);


--
-- Name: ix_cascade_contact_notifications_execution_log_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_cascade_contact_notifications_execution_log_id ON public.cascade_contact_notifications USING btree (execution_log_id);


--
-- Name: ix_cascade_contact_notifications_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_cascade_contact_notifications_id ON public.cascade_contact_notifications USING btree (id);


--
-- Name: ix_cascade_execution_logs_cascade_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_cascade_execution_logs_cascade_id ON public.cascade_execution_logs USING btree (cascade_id);


--
-- Name: ix_cascade_execution_logs_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_cascade_execution_logs_id ON public.cascade_execution_logs USING btree (id);


--
-- Name: ix_cascade_execution_logs_initiated_at; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_cascade_execution_logs_initiated_at ON public.cascade_execution_logs USING btree (initiated_at);


--
-- Name: ix_catalog_items_artist; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_catalog_items_artist ON public.catalog_items USING btree (artist);


--
-- Name: ix_catalog_items_author; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_catalog_items_author ON public.catalog_items USING btree (author);


--
-- Name: ix_catalog_items_cataloged_by_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_catalog_items_cataloged_by_id ON public.catalog_items USING btree (cataloged_by_id);


--
-- Name: ix_catalog_items_cataloging_status; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_catalog_items_cataloging_status ON public.catalog_items USING btree (cataloging_status);


--
-- Name: ix_catalog_items_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_catalog_items_id ON public.catalog_items USING btree (id);


--
-- Name: ix_catalog_items_isbn; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_catalog_items_isbn ON public.catalog_items USING btree (isbn);


--
-- Name: ix_catalog_items_location; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_catalog_items_location ON public.catalog_items USING btree (location);


--
-- Name: ix_catalog_items_series_name; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_catalog_items_series_name ON public.catalog_items USING btree (series_name);


--
-- Name: ix_catalog_items_subjects; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_catalog_items_subjects ON public.catalog_items USING btree (subjects);


--
-- Name: ix_catalog_items_title; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_catalog_items_title ON public.catalog_items USING btree (title);


--
-- Name: ix_catalog_items_total_checkouts; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_catalog_items_total_checkouts ON public.catalog_items USING btree (total_checkouts DESC);


--
-- Name: ix_checkouts_due_status; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_checkouts_due_status ON public.checkouts USING btree (due_date, status);


--
-- Name: ix_checkouts_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_checkouts_id ON public.checkouts USING btree (id);


--
-- Name: ix_checkouts_user_status; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_checkouts_user_status ON public.checkouts USING btree (user_id, status);


--
-- Name: ix_collection_recovery_projects_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_collection_recovery_projects_id ON public.collection_recovery_projects USING btree (id);


--
-- Name: ix_collection_recovery_projects_is_active; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_collection_recovery_projects_is_active ON public.collection_recovery_projects USING btree (is_active);


--
-- Name: ix_collection_recovery_projects_project_name; Type: INDEX; Schema: public; Owner: lsc
--

CREATE UNIQUE INDEX ix_collection_recovery_projects_project_name ON public.collection_recovery_projects USING btree (project_name);


--
-- Name: ix_community_resource_hubs_hub_name; Type: INDEX; Schema: public; Owner: lsc
--

CREATE UNIQUE INDEX ix_community_resource_hubs_hub_name ON public.community_resource_hubs USING btree (hub_name);


--
-- Name: ix_community_resource_hubs_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_community_resource_hubs_id ON public.community_resource_hubs USING btree (id);


--
-- Name: ix_community_resource_hubs_is_active; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_community_resource_hubs_is_active ON public.community_resource_hubs USING btree (is_active);


--
-- Name: ix_condition_changes_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_condition_changes_id ON public.condition_changes USING btree (id);


--
-- Name: ix_condition_changes_item_copy_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_condition_changes_item_copy_id ON public.condition_changes USING btree (item_copy_id);


--
-- Name: ix_consultation_attendees_slot_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_consultation_attendees_slot_id ON public.consultation_attendees USING btree (slot_id);


--
-- Name: ix_consultation_attendees_user_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_consultation_attendees_user_id ON public.consultation_attendees USING btree (user_id);


--
-- Name: ix_damaged_items_assessment_status; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_damaged_items_assessment_status ON public.damaged_items USING btree (assessment_status);


--
-- Name: ix_damaged_items_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_damaged_items_id ON public.damaged_items USING btree (id);


--
-- Name: ix_damaged_items_item_barcode; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_damaged_items_item_barcode ON public.damaged_items USING btree (item_barcode);


--
-- Name: ix_damaged_items_project_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_damaged_items_project_id ON public.damaged_items USING btree (project_id);


--
-- Name: ix_data_sync_queue_entity_type; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_data_sync_queue_entity_type ON public.data_sync_queue USING btree (entity_type);


--
-- Name: ix_data_sync_queue_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_data_sync_queue_id ON public.data_sync_queue USING btree (id);


--
-- Name: ix_data_sync_queue_status; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_data_sync_queue_status ON public.data_sync_queue USING btree (status);


--
-- Name: ix_data_sync_queue_sync_source; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_data_sync_queue_sync_source ON public.data_sync_queue USING btree (sync_source);


--
-- Name: ix_deleted_emails_block_expires_at; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_deleted_emails_block_expires_at ON public.deleted_emails USING btree (block_expires_at);


--
-- Name: ix_deleted_emails_email_hash; Type: INDEX; Schema: public; Owner: lsc
--

CREATE UNIQUE INDEX ix_deleted_emails_email_hash ON public.deleted_emails USING btree (email_hash);


--
-- Name: ix_deleted_emails_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_deleted_emails_id ON public.deleted_emails USING btree (id);


--
-- Name: ix_ebook_reviews_ebook_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_ebook_reviews_ebook_id ON public.ebook_submission_reviews USING btree (ebook_id);


--
-- Name: ix_ebook_reviews_type; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_ebook_reviews_type ON public.ebook_submission_reviews USING btree (review_type);


--
-- Name: ix_edi_invoices_approved_by_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_edi_invoices_approved_by_id ON public.edi_invoices USING btree (approved_by_id);


--
-- Name: ix_edi_invoices_edi_transaction_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_edi_invoices_edi_transaction_id ON public.edi_invoices USING btree (edi_transaction_id);


--
-- Name: ix_edi_invoices_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_edi_invoices_id ON public.edi_invoices USING btree (id);


--
-- Name: ix_edi_invoices_invoice_number; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_edi_invoices_invoice_number ON public.edi_invoices USING btree (invoice_number);


--
-- Name: ix_edi_invoices_purchase_order_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_edi_invoices_purchase_order_id ON public.edi_invoices USING btree (purchase_order_id);


--
-- Name: ix_edi_invoices_status; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_edi_invoices_status ON public.edi_invoices USING btree (status);


--
-- Name: ix_edi_invoices_vendor_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_edi_invoices_vendor_id ON public.edi_invoices USING btree (vendor_id);


--
-- Name: ix_edi_order_responses_edi_transaction_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_edi_order_responses_edi_transaction_id ON public.edi_order_responses USING btree (edi_transaction_id);


--
-- Name: ix_edi_order_responses_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_edi_order_responses_id ON public.edi_order_responses USING btree (id);


--
-- Name: ix_edi_order_responses_purchase_order_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_edi_order_responses_purchase_order_id ON public.edi_order_responses USING btree (purchase_order_id);


--
-- Name: ix_edi_order_responses_vendor_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_edi_order_responses_vendor_id ON public.edi_order_responses USING btree (vendor_id);


--
-- Name: ix_edi_shipment_notices_edi_transaction_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_edi_shipment_notices_edi_transaction_id ON public.edi_shipment_notices USING btree (edi_transaction_id);


--
-- Name: ix_edi_shipment_notices_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_edi_shipment_notices_id ON public.edi_shipment_notices USING btree (id);


--
-- Name: ix_edi_shipment_notices_purchase_order_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_edi_shipment_notices_purchase_order_id ON public.edi_shipment_notices USING btree (purchase_order_id);


--
-- Name: ix_edi_shipment_notices_shipment_number; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_edi_shipment_notices_shipment_number ON public.edi_shipment_notices USING btree (shipment_number);


--
-- Name: ix_edi_shipment_notices_vendor_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_edi_shipment_notices_vendor_id ON public.edi_shipment_notices USING btree (vendor_id);


--
-- Name: ix_edi_transactions_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_edi_transactions_id ON public.edi_transactions USING btree (id);


--
-- Name: ix_edi_transactions_interchange_control_number; Type: INDEX; Schema: public; Owner: lsc
--

CREATE UNIQUE INDEX ix_edi_transactions_interchange_control_number ON public.edi_transactions USING btree (interchange_control_number);


--
-- Name: ix_edi_transactions_message_type; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_edi_transactions_message_type ON public.edi_transactions USING btree (message_type);


--
-- Name: ix_edi_transactions_purchase_order_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_edi_transactions_purchase_order_id ON public.edi_transactions USING btree (purchase_order_id);


--
-- Name: ix_edi_transactions_status; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_edi_transactions_status ON public.edi_transactions USING btree (status);


--
-- Name: ix_edi_transactions_vendor_edi_profile_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_edi_transactions_vendor_edi_profile_id ON public.edi_transactions USING btree (vendor_edi_profile_id);


--
-- Name: ix_emergency_contact_cascades_cascade_name; Type: INDEX; Schema: public; Owner: lsc
--

CREATE UNIQUE INDEX ix_emergency_contact_cascades_cascade_name ON public.emergency_contact_cascades USING btree (cascade_name);


--
-- Name: ix_emergency_contact_cascades_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_emergency_contact_cascades_id ON public.emergency_contact_cascades USING btree (id);


--
-- Name: ix_emergency_contact_cascades_is_active; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_emergency_contact_cascades_is_active ON public.emergency_contact_cascades USING btree (is_active);


--
-- Name: ix_eod_security_checks_check_type; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_eod_security_checks_check_type ON public.eod_security_checks USING btree (check_type);


--
-- Name: ix_eod_security_checks_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_eod_security_checks_id ON public.eod_security_checks USING btree (id);


--
-- Name: ix_eod_security_checks_session_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_eod_security_checks_session_id ON public.eod_security_checks USING btree (session_id);


--
-- Name: ix_eod_sessions_branch_location; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_eod_sessions_branch_location ON public.eod_sessions USING btree (branch_location);


--
-- Name: ix_eod_sessions_closing_date; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_eod_sessions_closing_date ON public.eod_sessions USING btree (closing_date);


--
-- Name: ix_eod_sessions_date_branch; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_eod_sessions_date_branch ON public.eod_sessions USING btree (closing_date, branch_location);


--
-- Name: ix_eod_sessions_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_eod_sessions_id ON public.eod_sessions USING btree (id);


--
-- Name: ix_eod_sessions_session_code; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_eod_sessions_session_code ON public.eod_sessions USING btree (session_code);


--
-- Name: ix_eod_sessions_staff_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_eod_sessions_staff_id ON public.eod_sessions USING btree (staff_id);


--
-- Name: ix_eod_sessions_status; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_eod_sessions_status ON public.eod_sessions USING btree (status);


--
-- Name: ix_eod_statistics_branch_location; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_eod_statistics_branch_location ON public.eod_statistics USING btree (branch_location);


--
-- Name: ix_eod_statistics_closing_date; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_eod_statistics_closing_date ON public.eod_statistics USING btree (closing_date);


--
-- Name: ix_eod_statistics_date; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_eod_statistics_date ON public.eod_statistics USING btree (closing_date);


--
-- Name: ix_eod_statistics_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_eod_statistics_id ON public.eod_statistics USING btree (id);


--
-- Name: ix_eod_tasks_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_eod_tasks_id ON public.eod_tasks USING btree (id);


--
-- Name: ix_eod_tasks_session_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_eod_tasks_session_id ON public.eod_tasks USING btree (session_id);


--
-- Name: ix_eod_tasks_session_type; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_eod_tasks_session_type ON public.eod_tasks USING btree (session_id, task_type);


--
-- Name: ix_eod_tasks_status; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_eod_tasks_status ON public.eod_tasks USING btree (status);


--
-- Name: ix_eod_tasks_task_type; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_eod_tasks_task_type ON public.eod_tasks USING btree (task_type);


--
-- Name: ix_eod_templates_branch_location; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_eod_templates_branch_location ON public.eod_templates USING btree (branch_location);


--
-- Name: ix_eod_templates_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_eod_templates_id ON public.eod_templates USING btree (id);


--
-- Name: ix_equipment_agreements_user_status; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_equipment_agreements_user_status ON public.equipment_agreements USING btree (user_id, status);


--
-- Name: ix_equipment_alerts_status_priority; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_equipment_alerts_status_priority ON public.equipment_alerts USING btree (status, priority);


--
-- Name: ix_equipment_asset_tag; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_equipment_asset_tag ON public.equipment USING btree (asset_tag);


--
-- Name: ix_equipment_barcode; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_equipment_barcode ON public.equipment USING btree (barcode);


--
-- Name: ix_equipment_checkouts_due_status; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_equipment_checkouts_due_status ON public.equipment_checkouts USING btree (due_date, status);


--
-- Name: ix_equipment_checkouts_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_equipment_checkouts_id ON public.equipment_checkouts USING btree (id);


--
-- Name: ix_equipment_checkouts_user_status; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_equipment_checkouts_user_status ON public.equipment_checkouts USING btree (user_id, status);


--
-- Name: ix_equipment_equipment_type; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_equipment_equipment_type ON public.equipment USING btree (equipment_type);


--
-- Name: ix_equipment_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_equipment_id ON public.equipment USING btree (id);


--
-- Name: ix_equipment_location; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_equipment_location ON public.equipment USING btree (location);


--
-- Name: ix_equipment_maintenance_equipment_status; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_equipment_maintenance_equipment_status ON public.equipment_maintenance USING btree (equipment_id, status);


--
-- Name: ix_equipment_name; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_equipment_name ON public.equipment USING btree (name);


--
-- Name: ix_equipment_reservations_equipment_dates; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_equipment_reservations_equipment_dates ON public.equipment_reservations USING btree (equipment_id, start_date, end_date);


--
-- Name: ix_equipment_reservations_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_equipment_reservations_id ON public.equipment_reservations USING btree (id);


--
-- Name: ix_equipment_reservations_user_status; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_equipment_reservations_user_status ON public.equipment_reservations USING btree (user_id, status);


--
-- Name: ix_equipment_serial_number; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_equipment_serial_number ON public.equipment USING btree (serial_number);


--
-- Name: ix_event_registrations_event_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_event_registrations_event_id ON public.event_registrations USING btree (event_id);


--
-- Name: ix_event_registrations_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_event_registrations_id ON public.event_registrations USING btree (id);


--
-- Name: ix_event_registrations_patron_email; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_event_registrations_patron_email ON public.event_registrations USING btree (patron_email);


--
-- Name: ix_event_registrations_status; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_event_registrations_status ON public.event_registrations USING btree (status);


--
-- Name: ix_events_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_events_id ON public.events USING btree (id);


--
-- Name: ix_events_is_featured; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_events_is_featured ON public.events USING btree (is_featured);


--
-- Name: ix_events_series_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_events_series_id ON public.events USING btree (series_id);


--
-- Name: ix_failed_job_records_created_at; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_failed_job_records_created_at ON public.failed_job_records USING btree (created_at);


--
-- Name: ix_failed_job_records_entity_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_failed_job_records_entity_id ON public.failed_job_records USING btree (entity_id);


--
-- Name: ix_failed_job_records_entity_type; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_failed_job_records_entity_type ON public.failed_job_records USING btree (entity_type);


--
-- Name: ix_failed_job_records_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_failed_job_records_id ON public.failed_job_records USING btree (id);


--
-- Name: ix_failed_job_records_job_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_failed_job_records_job_id ON public.failed_job_records USING btree (job_id);


--
-- Name: ix_failed_job_records_next_retry_at; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_failed_job_records_next_retry_at ON public.failed_job_records USING btree (next_retry_at);


--
-- Name: ix_failed_job_records_severity; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_failed_job_records_severity ON public.failed_job_records USING btree (severity);


--
-- Name: ix_failed_job_records_status; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_failed_job_records_status ON public.failed_job_records USING btree (status);


--
-- Name: ix_failed_jobs_entity; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_failed_jobs_entity ON public.failed_job_records USING btree (entity_type, entity_id);


--
-- Name: ix_failed_jobs_job_status; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_failed_jobs_job_status ON public.failed_job_records USING btree (job_id, status);


--
-- Name: ix_failed_jobs_pending_retry; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_failed_jobs_pending_retry ON public.failed_job_records USING btree (status, next_retry_at);


--
-- Name: ix_family_challenge_registrations_challenge_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_family_challenge_registrations_challenge_id ON public.family_challenge_registrations USING btree (challenge_id);


--
-- Name: ix_family_challenge_registrations_child_user_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_family_challenge_registrations_child_user_id ON public.family_challenge_registrations USING btree (child_user_id);


--
-- Name: ix_family_challenge_registrations_parent_user_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_family_challenge_registrations_parent_user_id ON public.family_challenge_registrations USING btree (parent_user_id);


--
-- Name: ix_family_reading_challenges_program_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_family_reading_challenges_program_id ON public.family_reading_challenges USING btree (program_id);


--
-- Name: ix_favorites_catalog_item_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_favorites_catalog_item_id ON public.favorites USING btree (catalog_item_id);


--
-- Name: ix_favorites_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_favorites_id ON public.favorites USING btree (id);


--
-- Name: ix_favorites_user_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_favorites_user_id ON public.favorites USING btree (user_id);


--
-- Name: ix_fine_payment_history_fine_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_fine_payment_history_fine_id ON public.fine_payment_history USING btree (fine_id);


--
-- Name: ix_fine_payment_history_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_fine_payment_history_id ON public.fine_payment_history USING btree (id);


--
-- Name: ix_fine_payment_history_receipt_number; Type: INDEX; Schema: public; Owner: lsc
--

CREATE UNIQUE INDEX ix_fine_payment_history_receipt_number ON public.fine_payment_history USING btree (receipt_number);


--
-- Name: ix_fine_payment_history_user_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_fine_payment_history_user_id ON public.fine_payment_history USING btree (user_id);


--
-- Name: ix_fine_policies_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_fine_policies_id ON public.fine_policies USING btree (id);


--
-- Name: ix_fine_policies_is_active; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_fine_policies_is_active ON public.fine_policies USING btree (is_active);


--
-- Name: ix_fine_policies_name; Type: INDEX; Schema: public; Owner: lsc
--

CREATE UNIQUE INDEX ix_fine_policies_name ON public.fine_policies USING btree (name);


--
-- Name: ix_fines_checkout_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_fines_checkout_id ON public.fines USING btree (checkout_id);


--
-- Name: ix_fines_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_fines_id ON public.fines USING btree (id);


--
-- Name: ix_fines_status; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_fines_status ON public.fines USING btree (status);


--
-- Name: ix_fines_user_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_fines_user_id ON public.fines USING btree (user_id);


--
-- Name: ix_funds_code; Type: INDEX; Schema: public; Owner: lsc
--

CREATE UNIQUE INDEX ix_funds_code ON public.funds USING btree (code);


--
-- Name: ix_funds_fiscal_year; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_funds_fiscal_year ON public.funds USING btree (fiscal_year);


--
-- Name: ix_funds_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_funds_id ON public.funds USING btree (id);


--
-- Name: ix_holds_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_holds_id ON public.holds USING btree (id);


--
-- Name: ix_holds_item_status_position; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_holds_item_status_position ON public.holds USING btree (item_id, status, "position");


--
-- Name: ix_holds_user_status; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_holds_user_status ON public.holds USING btree (user_id, status);


--
-- Name: ix_indie_authors_pen_name; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_indie_authors_pen_name ON public.indie_authors USING btree (pen_name);


--
-- Name: ix_indie_authors_user_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_indie_authors_user_id ON public.indie_authors USING btree (user_id);


--
-- Name: ix_indie_authors_verification; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_indie_authors_verification ON public.indie_authors USING btree (verification_status);


--
-- Name: ix_indie_borrows_ebook; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_indie_borrows_ebook ON public.indie_ebook_borrows USING btree (ebook_id);


--
-- Name: ix_indie_borrows_status; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_indie_borrows_status ON public.indie_ebook_borrows USING btree (status);


--
-- Name: ix_indie_borrows_user; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_indie_borrows_user ON public.indie_ebook_borrows USING btree (user_id);


--
-- Name: ix_indie_ebooks_author_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_indie_ebooks_author_id ON public.indie_ebooks USING btree (author_id);


--
-- Name: ix_indie_ebooks_content_rating; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_indie_ebooks_content_rating ON public.indie_ebooks USING btree (content_rating);


--
-- Name: ix_indie_ebooks_file_hash; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_indie_ebooks_file_hash ON public.indie_ebooks USING btree (file_hash);


--
-- Name: ix_indie_ebooks_genre; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_indie_ebooks_genre ON public.indie_ebooks USING btree (genre);


--
-- Name: ix_indie_ebooks_isbn; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_indie_ebooks_isbn ON public.indie_ebooks USING btree (isbn);


--
-- Name: ix_indie_ebooks_submission_status; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_indie_ebooks_submission_status ON public.indie_ebooks USING btree (submission_status);


--
-- Name: ix_indie_ebooks_title; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_indie_ebooks_title ON public.indie_ebooks USING btree (title);


--
-- Name: ix_indie_versions_created_at; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_indie_versions_created_at ON public.indie_ebook_versions USING btree (created_at);


--
-- Name: ix_indie_versions_ebook; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_indie_versions_ebook ON public.indie_ebook_versions USING btree (ebook_id);


--
-- Name: ix_indie_waitlist_ebook; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_indie_waitlist_ebook ON public.indie_ebook_waitlist USING btree (ebook_id);


--
-- Name: ix_indie_waitlist_position; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_indie_waitlist_position ON public.indie_ebook_waitlist USING btree ("position");


--
-- Name: ix_insurance_documentations_claim_number; Type: INDEX; Schema: public; Owner: lsc
--

CREATE UNIQUE INDEX ix_insurance_documentations_claim_number ON public.insurance_documentations USING btree (claim_number);


--
-- Name: ix_insurance_documentations_documentation_complete; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_insurance_documentations_documentation_complete ON public.insurance_documentations USING btree (documentation_complete);


--
-- Name: ix_insurance_documentations_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_insurance_documentations_id ON public.insurance_documentations USING btree (id);


--
-- Name: ix_inventory_audits_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_inventory_audits_id ON public.inventory_audits USING btree (id);


--
-- Name: ix_item_copies_barcode; Type: INDEX; Schema: public; Owner: lsc
--

CREATE UNIQUE INDEX ix_item_copies_barcode ON public.item_copies USING btree (barcode);


--
-- Name: ix_item_copies_catalog_item_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_item_copies_catalog_item_id ON public.item_copies USING btree (catalog_item_id);


--
-- Name: ix_item_copies_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_item_copies_id ON public.item_copies USING btree (id);


--
-- Name: ix_item_lifecycle_events_event_timestamp; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_item_lifecycle_events_event_timestamp ON public.item_lifecycle_events USING btree (event_timestamp);


--
-- Name: ix_item_lifecycle_events_event_type; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_item_lifecycle_events_event_type ON public.item_lifecycle_events USING btree (event_type);


--
-- Name: ix_item_lifecycle_events_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_item_lifecycle_events_id ON public.item_lifecycle_events USING btree (id);


--
-- Name: ix_item_lifecycle_events_item_copy_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_item_lifecycle_events_item_copy_id ON public.item_lifecycle_events USING btree (item_copy_id);


--
-- Name: ix_job_alert_thresholds_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_job_alert_thresholds_id ON public.job_alert_thresholds USING btree (id);


--
-- Name: ix_job_alert_thresholds_job_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE UNIQUE INDEX ix_job_alert_thresholds_job_id ON public.job_alert_thresholds USING btree (job_id);


--
-- Name: ix_job_exec_job_success; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_job_exec_job_success ON public.job_execution_logs USING btree (job_id, success);


--
-- Name: ix_job_exec_job_time; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_job_exec_job_time ON public.job_execution_logs USING btree (job_id, started_at);


--
-- Name: ix_job_exec_recent; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_job_exec_recent ON public.job_execution_logs USING btree (started_at, job_id);


--
-- Name: ix_job_execution_logs_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_job_execution_logs_id ON public.job_execution_logs USING btree (id);


--
-- Name: ix_job_execution_logs_job_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_job_execution_logs_job_id ON public.job_execution_logs USING btree (job_id);


--
-- Name: ix_job_execution_logs_started_at; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_job_execution_logs_started_at ON public.job_execution_logs USING btree (started_at);


--
-- Name: ix_job_execution_logs_success; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_job_execution_logs_success ON public.job_execution_logs USING btree (success);


--
-- Name: ix_librarian_consultation_slots_librarian_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_librarian_consultation_slots_librarian_id ON public.librarian_consultation_slots USING btree (librarian_id);


--
-- Name: ix_librarian_consultation_slots_partner_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_librarian_consultation_slots_partner_id ON public.librarian_consultation_slots USING btree (partner_id);


--
-- Name: ix_librarian_consultation_slots_scheduled_date; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_librarian_consultation_slots_scheduled_date ON public.librarian_consultation_slots USING btree (scheduled_date);


--
-- Name: ix_list_items_catalog_item_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_list_items_catalog_item_id ON public.list_items USING btree (catalog_item_id);


--
-- Name: ix_list_items_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_list_items_id ON public.list_items USING btree (id);


--
-- Name: ix_list_items_list_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_list_items_list_id ON public.list_items USING btree (list_id);


--
-- Name: ix_offline_modes_activated_at; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_offline_modes_activated_at ON public.offline_modes USING btree (activated_at);


--
-- Name: ix_offline_modes_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_offline_modes_id ON public.offline_modes USING btree (id);


--
-- Name: ix_offline_modes_status; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_offline_modes_status ON public.offline_modes USING btree (status);


--
-- Name: ix_operation_contact_cascades_cascade_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_operation_contact_cascades_cascade_id ON public.operation_contact_cascades USING btree (cascade_id);


--
-- Name: ix_operation_contact_cascades_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_operation_contact_cascades_id ON public.operation_contact_cascades USING btree (id);


--
-- Name: ix_operation_contact_cascades_is_active; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_operation_contact_cascades_is_active ON public.operation_contact_cascades USING btree (is_active);


--
-- Name: ix_order_templates_created_by_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_order_templates_created_by_id ON public.order_templates USING btree (created_by_id);


--
-- Name: ix_order_templates_fund_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_order_templates_fund_id ON public.order_templates USING btree (fund_id);


--
-- Name: ix_order_templates_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_order_templates_id ON public.order_templates USING btree (id);


--
-- Name: ix_order_templates_vendor_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_order_templates_vendor_id ON public.order_templates USING btree (vendor_id);


--
-- Name: ix_outreach_partners_partner_name; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_outreach_partners_partner_name ON public.outreach_partners USING btree (partner_name);


--
-- Name: ix_outreach_partners_partner_type; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_outreach_partners_partner_type ON public.outreach_partners USING btree (partner_type);


--
-- Name: ix_outreach_partners_partnership_status; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_outreach_partners_partnership_status ON public.outreach_partners USING btree (partnership_status);


--
-- Name: ix_outreach_partners_primary_liaison_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_outreach_partners_primary_liaison_id ON public.outreach_partners USING btree (primary_liaison_id);


--
-- Name: ix_paper_backup_forms_form_type; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_paper_backup_forms_form_type ON public.paper_backup_forms USING btree (form_type);


--
-- Name: ix_paper_backup_forms_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_paper_backup_forms_id ON public.paper_backup_forms USING btree (id);


--
-- Name: ix_paper_backup_forms_is_active; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_paper_backup_forms_is_active ON public.paper_backup_forms USING btree (is_active);


--
-- Name: ix_paper_backup_submissions_form_type; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_paper_backup_submissions_form_type ON public.paper_backup_submissions USING btree (form_type);


--
-- Name: ix_paper_backup_submissions_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_paper_backup_submissions_id ON public.paper_backup_submissions USING btree (id);


--
-- Name: ix_paper_backup_submissions_synced; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_paper_backup_submissions_synced ON public.paper_backup_submissions USING btree (synced);


--
-- Name: ix_paper_backup_submissions_transaction_date; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_paper_backup_submissions_transaction_date ON public.paper_backup_submissions USING btree (transaction_date);


--
-- Name: ix_password_history_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_password_history_id ON public.password_history USING btree (id);


--
-- Name: ix_password_history_user_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_password_history_user_id ON public.password_history USING btree (user_id);


--
-- Name: ix_payment_plans_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_payment_plans_id ON public.payment_plans USING btree (id);


--
-- Name: ix_payment_plans_status; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_payment_plans_status ON public.payment_plans USING btree (status);


--
-- Name: ix_payment_plans_user_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_payment_plans_user_id ON public.payment_plans USING btree (user_id);


--
-- Name: ix_permissions_code; Type: INDEX; Schema: public; Owner: lsc
--

CREATE UNIQUE INDEX ix_permissions_code ON public.permissions USING btree (code);


--
-- Name: ix_permissions_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_permissions_id ON public.permissions USING btree (id);


--
-- Name: ix_post_disaster_assessments_assessment_date; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_post_disaster_assessments_assessment_date ON public.post_disaster_assessments USING btree (assessment_date);


--
-- Name: ix_post_disaster_assessments_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_post_disaster_assessments_id ON public.post_disaster_assessments USING btree (id);


--
-- Name: ix_prep_notes_incomplete; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_prep_notes_incomplete ON public.room_prep_notes USING btree (is_completed);


--
-- Name: ix_program_registrations_attended; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_program_registrations_attended ON public.program_registrations USING btree (attended);


--
-- Name: ix_program_registrations_email; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_program_registrations_email ON public.program_registrations USING btree (participant_email);


--
-- Name: ix_program_registrations_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_program_registrations_id ON public.program_registrations USING btree (id);


--
-- Name: ix_program_registrations_patron; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_program_registrations_patron ON public.program_registrations USING btree (patron_id);


--
-- Name: ix_program_registrations_program_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_program_registrations_program_id ON public.program_registrations USING btree (program_id);


--
-- Name: ix_program_registrations_program_status; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_program_registrations_program_status ON public.program_registrations USING btree (program_id, status);


--
-- Name: ix_programs_date_audience; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_programs_date_audience ON public.programs USING btree (program_date, audience);


--
-- Name: ix_programs_date_branch; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_programs_date_branch ON public.programs USING btree (program_date, branch_id);


--
-- Name: ix_programs_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_programs_id ON public.programs USING btree (id);


--
-- Name: ix_programs_program_type; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_programs_program_type ON public.programs USING btree (program_type);


--
-- Name: ix_programs_status; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_programs_status ON public.programs USING btree (status);


--
-- Name: ix_purchase_order_items_catalog_item_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_purchase_order_items_catalog_item_id ON public.purchase_order_items USING btree (catalog_item_id);


--
-- Name: ix_purchase_order_items_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_purchase_order_items_id ON public.purchase_order_items USING btree (id);


--
-- Name: ix_purchase_order_items_purchase_order_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_purchase_order_items_purchase_order_id ON public.purchase_order_items USING btree (purchase_order_id);


--
-- Name: ix_purchase_orders_approved_by_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_purchase_orders_approved_by_id ON public.purchase_orders USING btree (approved_by_id);


--
-- Name: ix_purchase_orders_created_by_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_purchase_orders_created_by_id ON public.purchase_orders USING btree (created_by_id);


--
-- Name: ix_purchase_orders_fund_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_purchase_orders_fund_id ON public.purchase_orders USING btree (fund_id);


--
-- Name: ix_purchase_orders_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_purchase_orders_id ON public.purchase_orders USING btree (id);


--
-- Name: ix_purchase_orders_po_number; Type: INDEX; Schema: public; Owner: lsc
--

CREATE UNIQUE INDEX ix_purchase_orders_po_number ON public.purchase_orders USING btree (po_number);


--
-- Name: ix_purchase_orders_status; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_purchase_orders_status ON public.purchase_orders USING btree (status);


--
-- Name: ix_purchase_orders_vendor_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_purchase_orders_vendor_id ON public.purchase_orders USING btree (vendor_id);


--
-- Name: ix_queue_room_patron; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_queue_room_patron ON public.room_queues USING btree (room_id, patron_id);


--
-- Name: ix_queue_room_position; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_queue_room_position ON public.room_queues USING btree (room_id, "position");


--
-- Name: ix_reading_achievements_program_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_reading_achievements_program_id ON public.reading_achievements USING btree (program_id);


--
-- Name: ix_reading_achievements_user_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_reading_achievements_user_id ON public.reading_achievements USING btree (user_id);


--
-- Name: ix_reading_ambassador_certifications_partner_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_reading_ambassador_certifications_partner_id ON public.reading_ambassador_certifications USING btree (partner_id);


--
-- Name: ix_reading_lists_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_reading_lists_id ON public.reading_lists USING btree (id);


--
-- Name: ix_reading_lists_is_public; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_reading_lists_is_public ON public.reading_lists USING btree (is_public);


--
-- Name: ix_reading_lists_share_token; Type: INDEX; Schema: public; Owner: lsc
--

CREATE UNIQUE INDEX ix_reading_lists_share_token ON public.reading_lists USING btree (share_token);


--
-- Name: ix_reading_lists_user_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_reading_lists_user_id ON public.reading_lists USING btree (user_id);


--
-- Name: ix_reading_log_entries_logged_at; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_reading_log_entries_logged_at ON public.reading_log_entries USING btree (logged_at);


--
-- Name: ix_reading_log_entries_registration_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_reading_log_entries_registration_id ON public.reading_log_entries USING btree (registration_id);


--
-- Name: ix_reading_programs_created_by_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_reading_programs_created_by_id ON public.reading_programs USING btree (created_by_id);


--
-- Name: ix_reading_programs_end_date; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_reading_programs_end_date ON public.reading_programs USING btree (end_date);


--
-- Name: ix_reading_programs_is_active; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_reading_programs_is_active ON public.reading_programs USING btree (is_active);


--
-- Name: ix_reading_programs_partner_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_reading_programs_partner_id ON public.reading_programs USING btree (partner_id);


--
-- Name: ix_reading_programs_start_date; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_reading_programs_start_date ON public.reading_programs USING btree (start_date);


--
-- Name: ix_reading_registrations_program_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_reading_registrations_program_id ON public.reading_registrations USING btree (program_id);


--
-- Name: ix_reading_registrations_user_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_reading_registrations_user_id ON public.reading_registrations USING btree (user_id);


--
-- Name: ix_refresh_tokens_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_refresh_tokens_id ON public.refresh_tokens USING btree (id);


--
-- Name: ix_refresh_tokens_token; Type: INDEX; Schema: public; Owner: lsc
--

CREATE UNIQUE INDEX ix_refresh_tokens_token ON public.refresh_tokens USING btree (token);


--
-- Name: ix_reservations_noshow_check; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_reservations_noshow_check ON public.room_reservations USING btree (start_time, status, checked_in_at) WHERE ((status = 'confirmed'::public.reservationstatus) AND (checked_in_at IS NULL));


--
-- Name: ix_reservations_patron_status; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_reservations_patron_status ON public.room_reservations USING btree (patron_id, status);


--
-- Name: ix_reservations_room_time; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_reservations_room_time ON public.room_reservations USING btree (room_id, start_time, end_time);


--
-- Name: ix_reservations_start_status; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_reservations_start_status ON public.room_reservations USING btree (start_time, status);


--
-- Name: ix_role_permissions_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_role_permissions_id ON public.role_permissions USING btree (id);


--
-- Name: ix_role_permissions_role; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_role_permissions_role ON public.role_permissions USING btree (role);


--
-- Name: ix_role_settings_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_role_settings_id ON public.role_settings USING btree (id);


--
-- Name: ix_role_settings_role; Type: INDEX; Schema: public; Owner: lsc
--

CREATE UNIQUE INDEX ix_role_settings_role ON public.role_settings USING btree (role);


--
-- Name: ix_room_equipment_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_room_equipment_id ON public.room_equipment USING btree (id);


--
-- Name: ix_room_occupancy_sensors_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_room_occupancy_sensors_id ON public.room_occupancy_sensors USING btree (id);


--
-- Name: ix_room_prep_notes_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_room_prep_notes_id ON public.room_prep_notes USING btree (id);


--
-- Name: ix_room_queues_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_room_queues_id ON public.room_queues USING btree (id);


--
-- Name: ix_room_reservations_contact_email; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_room_reservations_contact_email ON public.room_reservations USING btree (contact_email);


--
-- Name: ix_room_reservations_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_room_reservations_id ON public.room_reservations USING btree (id);


--
-- Name: ix_room_reservations_parent_reservation_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_room_reservations_parent_reservation_id ON public.room_reservations USING btree (parent_reservation_id);


--
-- Name: ix_room_stats_room_date; Type: INDEX; Schema: public; Owner: lsc
--

CREATE UNIQUE INDEX ix_room_stats_room_date ON public.room_usage_stats USING btree (room_id, date);


--
-- Name: ix_room_usage_stats_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_room_usage_stats_id ON public.room_usage_stats USING btree (id);


--
-- Name: ix_room_waitlist_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_room_waitlist_id ON public.room_waitlist USING btree (id);


--
-- Name: ix_rooms_active_type; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_rooms_active_type ON public.rooms USING btree (is_active, room_type);


--
-- Name: ix_rooms_branch_active; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_rooms_branch_active ON public.rooms USING btree (branch_id, is_active);


--
-- Name: ix_rooms_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_rooms_id ON public.rooms USING btree (id);


--
-- Name: ix_school_badges_earned_badge_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_school_badges_earned_badge_id ON public.school_badges_earned USING btree (badge_id);


--
-- Name: ix_school_badges_earned_user_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_school_badges_earned_user_id ON public.school_badges_earned USING btree (user_id);


--
-- Name: ix_school_badges_partner_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_school_badges_partner_id ON public.school_badges USING btree (partner_id);


--
-- Name: ix_selection_list_items_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_selection_list_items_id ON public.selection_list_items USING btree (id);


--
-- Name: ix_selection_list_items_isbn; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_selection_list_items_isbn ON public.selection_list_items USING btree (isbn);


--
-- Name: ix_selection_list_items_requested_by_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_selection_list_items_requested_by_id ON public.selection_list_items USING btree (requested_by_id);


--
-- Name: ix_sensor_room_time; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_sensor_room_time ON public.room_occupancy_sensors USING btree (room_id, detected_at);


--
-- Name: ix_service_continuity_priorities_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_service_continuity_priorities_id ON public.service_continuity_priorities USING btree (id);


--
-- Name: ix_service_continuity_priorities_priority; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_service_continuity_priorities_priority ON public.service_continuity_priorities USING btree (priority);


--
-- Name: ix_service_continuity_priorities_service_name; Type: INDEX; Schema: public; Owner: lsc
--

CREATE UNIQUE INDEX ix_service_continuity_priorities_service_name ON public.service_continuity_priorities USING btree (service_name);


--
-- Name: ix_shared_reading_list_items_reading_list_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_shared_reading_list_items_reading_list_id ON public.shared_reading_list_items USING btree (reading_list_id);


--
-- Name: ix_shared_reading_lists_created_by_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_shared_reading_lists_created_by_id ON public.shared_reading_lists USING btree (created_by_id);


--
-- Name: ix_shared_reading_lists_partner_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_shared_reading_lists_partner_id ON public.shared_reading_lists USING btree (partner_id);


--
-- Name: ix_shared_reading_lists_program_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_shared_reading_lists_program_id ON public.shared_reading_lists USING btree (program_id);


--
-- Name: ix_take_home_reading_bundles_partner_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_take_home_reading_bundles_partner_id ON public.take_home_reading_bundles USING btree (partner_id);


--
-- Name: ix_teacher_training_modules_partner_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_teacher_training_modules_partner_id ON public.teacher_training_modules USING btree (partner_id);


--
-- Name: ix_training_completions_module_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_training_completions_module_id ON public.training_completions USING btree (module_id);


--
-- Name: ix_training_completions_user_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_training_completions_user_id ON public.training_completions USING btree (user_id);


--
-- Name: ix_users_email; Type: INDEX; Schema: public; Owner: lsc
--

CREATE UNIQUE INDEX ix_users_email ON public.users USING btree (email);


--
-- Name: ix_users_home_branch_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_users_home_branch_id ON public.users USING btree (home_branch_id);


--
-- Name: ix_users_home_library_system_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_users_home_library_system_id ON public.users USING btree (home_library_system_id);


--
-- Name: ix_users_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_users_id ON public.users USING btree (id);


--
-- Name: ix_users_library_card; Type: INDEX; Schema: public; Owner: lsc
--

CREATE UNIQUE INDEX ix_users_library_card ON public.users USING btree (library_card);


--
-- Name: ix_users_parent_guardian_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_users_parent_guardian_id ON public.users USING btree (parent_guardian_id);


--
-- Name: ix_users_parental_consent_token; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_users_parental_consent_token ON public.users USING btree (parental_consent_token);


--
-- Name: ix_users_reset_token; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_users_reset_token ON public.users USING btree (reset_token);


--
-- Name: ix_users_work_branch_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_users_work_branch_id ON public.users USING btree (work_branch_id);


--
-- Name: ix_vendor_edi_profiles_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_vendor_edi_profiles_id ON public.vendor_edi_profiles USING btree (id);


--
-- Name: ix_vendor_edi_profiles_vendor_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE UNIQUE INDEX ix_vendor_edi_profiles_vendor_id ON public.vendor_edi_profiles USING btree (vendor_id);


--
-- Name: ix_vendors_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_vendors_id ON public.vendors USING btree (id);


--
-- Name: ix_vendors_name; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_vendors_name ON public.vendors USING btree (name);


--
-- Name: ix_waitlist_expires; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_waitlist_expires ON public.room_waitlist USING btree (expires_at, status);


--
-- Name: ix_waitlist_patron_status; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_waitlist_patron_status ON public.room_waitlist USING btree (patron_id, status);


--
-- Name: ix_waitlist_room_status; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_waitlist_room_status ON public.room_waitlist USING btree (room_id, status);


--
-- Name: ix_weeding_candidates_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_weeding_candidates_id ON public.weeding_candidates USING btree (id);


--
-- Name: ix_weeding_candidates_item_copy_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_weeding_candidates_item_copy_id ON public.weeding_candidates USING btree (item_copy_id);


--
-- Name: ix_weeding_candidates_status; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_weeding_candidates_status ON public.weeding_candidates USING btree (status);


--
-- Name: audit_scans audit_scans_audit_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.audit_scans
    ADD CONSTRAINT audit_scans_audit_id_fkey FOREIGN KEY (audit_id) REFERENCES public.inventory_audits(id) ON DELETE CASCADE;


--
-- Name: audit_scans audit_scans_item_copy_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.audit_scans
    ADD CONSTRAINT audit_scans_item_copy_id_fkey FOREIGN KEY (item_copy_id) REFERENCES public.item_copies(id);


--
-- Name: audit_scans audit_scans_scanned_by_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.audit_scans
    ADD CONSTRAINT audit_scans_scanned_by_id_fkey FOREIGN KEY (scanned_by_id) REFERENCES public.users(id);


--
-- Name: building_closures building_closures_created_by_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.building_closures
    ADD CONSTRAINT building_closures_created_by_id_fkey FOREIGN KEY (created_by_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: building_closures building_closures_updated_by_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.building_closures
    ADD CONSTRAINT building_closures_updated_by_id_fkey FOREIGN KEY (updated_by_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: bundle_distributions bundle_distributions_bundle_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.bundle_distributions
    ADD CONSTRAINT bundle_distributions_bundle_id_fkey FOREIGN KEY (bundle_id) REFERENCES public.take_home_reading_bundles(id) ON DELETE CASCADE;


--
-- Name: bundle_distributions bundle_distributions_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.bundle_distributions
    ADD CONSTRAINT bundle_distributions_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: cascade_contact_notifications cascade_contact_notifications_contact_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.cascade_contact_notifications
    ADD CONSTRAINT cascade_contact_notifications_contact_id_fkey FOREIGN KEY (contact_id) REFERENCES public.operation_contact_cascades(id) ON DELETE CASCADE;


--
-- Name: cascade_contact_notifications cascade_contact_notifications_execution_log_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.cascade_contact_notifications
    ADD CONSTRAINT cascade_contact_notifications_execution_log_id_fkey FOREIGN KEY (execution_log_id) REFERENCES public.cascade_execution_logs(id) ON DELETE CASCADE;


--
-- Name: cascade_execution_logs cascade_execution_logs_cascade_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.cascade_execution_logs
    ADD CONSTRAINT cascade_execution_logs_cascade_id_fkey FOREIGN KEY (cascade_id) REFERENCES public.emergency_contact_cascades(id) ON DELETE CASCADE;


--
-- Name: cascade_execution_logs cascade_execution_logs_initiated_by_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.cascade_execution_logs
    ADD CONSTRAINT cascade_execution_logs_initiated_by_id_fkey FOREIGN KEY (initiated_by_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: catalog_items catalog_items_cataloged_by_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.catalog_items
    ADD CONSTRAINT catalog_items_cataloged_by_id_fkey FOREIGN KEY (cataloged_by_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: checkouts checkouts_item_copy_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.checkouts
    ADD CONSTRAINT checkouts_item_copy_id_fkey FOREIGN KEY (item_copy_id) REFERENCES public.item_copies(id) ON DELETE SET NULL;


--
-- Name: checkouts checkouts_item_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.checkouts
    ADD CONSTRAINT checkouts_item_id_fkey FOREIGN KEY (item_id) REFERENCES public.catalog_items(id) ON DELETE SET NULL;


--
-- Name: checkouts checkouts_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.checkouts
    ADD CONSTRAINT checkouts_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: collection_recovery_projects collection_recovery_projects_lead_staff_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.collection_recovery_projects
    ADD CONSTRAINT collection_recovery_projects_lead_staff_id_fkey FOREIGN KEY (lead_staff_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: collection_recovery_projects collection_recovery_projects_vendor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.collection_recovery_projects
    ADD CONSTRAINT collection_recovery_projects_vendor_id_fkey FOREIGN KEY (vendor_id) REFERENCES public.vendors(id) ON DELETE SET NULL;


--
-- Name: community_resource_hubs community_resource_hubs_activated_by_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.community_resource_hubs
    ADD CONSTRAINT community_resource_hubs_activated_by_id_fkey FOREIGN KEY (activated_by_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: community_resource_hubs community_resource_hubs_volunteer_coordinator_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.community_resource_hubs
    ADD CONSTRAINT community_resource_hubs_volunteer_coordinator_id_fkey FOREIGN KEY (volunteer_coordinator_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: condition_changes condition_changes_item_copy_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.condition_changes
    ADD CONSTRAINT condition_changes_item_copy_id_fkey FOREIGN KEY (item_copy_id) REFERENCES public.item_copies(id) ON DELETE CASCADE;


--
-- Name: condition_changes condition_changes_reported_by_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.condition_changes
    ADD CONSTRAINT condition_changes_reported_by_id_fkey FOREIGN KEY (reported_by_id) REFERENCES public.users(id);


--
-- Name: consultation_attendees consultation_attendees_slot_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.consultation_attendees
    ADD CONSTRAINT consultation_attendees_slot_id_fkey FOREIGN KEY (slot_id) REFERENCES public.librarian_consultation_slots(id) ON DELETE CASCADE;


--
-- Name: consultation_attendees consultation_attendees_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.consultation_attendees
    ADD CONSTRAINT consultation_attendees_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: damaged_items damaged_items_assessed_by_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.damaged_items
    ADD CONSTRAINT damaged_items_assessed_by_id_fkey FOREIGN KEY (assessed_by_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: damaged_items damaged_items_item_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.damaged_items
    ADD CONSTRAINT damaged_items_item_id_fkey FOREIGN KEY (item_id) REFERENCES public.item_copies(id) ON DELETE SET NULL;


--
-- Name: damaged_items damaged_items_project_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.damaged_items
    ADD CONSTRAINT damaged_items_project_id_fkey FOREIGN KEY (project_id) REFERENCES public.collection_recovery_projects(id) ON DELETE CASCADE;


--
-- Name: data_sync_queue data_sync_queue_created_by_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.data_sync_queue
    ADD CONSTRAINT data_sync_queue_created_by_id_fkey FOREIGN KEY (created_by_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: data_sync_queue data_sync_queue_processed_by_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.data_sync_queue
    ADD CONSTRAINT data_sync_queue_processed_by_id_fkey FOREIGN KEY (processed_by_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: ebook_submission_reviews ebook_submission_reviews_ebook_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.ebook_submission_reviews
    ADD CONSTRAINT ebook_submission_reviews_ebook_id_fkey FOREIGN KEY (ebook_id) REFERENCES public.indie_ebooks(id) ON DELETE CASCADE;


--
-- Name: ebook_submission_reviews ebook_submission_reviews_reviewer_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.ebook_submission_reviews
    ADD CONSTRAINT ebook_submission_reviews_reviewer_id_fkey FOREIGN KEY (reviewer_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: edi_invoices edi_invoices_approved_by_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.edi_invoices
    ADD CONSTRAINT edi_invoices_approved_by_id_fkey FOREIGN KEY (approved_by_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: edi_invoices edi_invoices_edi_transaction_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.edi_invoices
    ADD CONSTRAINT edi_invoices_edi_transaction_id_fkey FOREIGN KEY (edi_transaction_id) REFERENCES public.edi_transactions(id) ON DELETE SET NULL;


--
-- Name: edi_invoices edi_invoices_purchase_order_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.edi_invoices
    ADD CONSTRAINT edi_invoices_purchase_order_id_fkey FOREIGN KEY (purchase_order_id) REFERENCES public.purchase_orders(id) ON DELETE SET NULL;


--
-- Name: edi_invoices edi_invoices_vendor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.edi_invoices
    ADD CONSTRAINT edi_invoices_vendor_id_fkey FOREIGN KEY (vendor_id) REFERENCES public.vendors(id) ON DELETE SET NULL;


--
-- Name: edi_order_responses edi_order_responses_edi_transaction_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.edi_order_responses
    ADD CONSTRAINT edi_order_responses_edi_transaction_id_fkey FOREIGN KEY (edi_transaction_id) REFERENCES public.edi_transactions(id) ON DELETE SET NULL;


--
-- Name: edi_order_responses edi_order_responses_purchase_order_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.edi_order_responses
    ADD CONSTRAINT edi_order_responses_purchase_order_id_fkey FOREIGN KEY (purchase_order_id) REFERENCES public.purchase_orders(id) ON DELETE SET NULL;


--
-- Name: edi_order_responses edi_order_responses_vendor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.edi_order_responses
    ADD CONSTRAINT edi_order_responses_vendor_id_fkey FOREIGN KEY (vendor_id) REFERENCES public.vendors(id) ON DELETE SET NULL;


--
-- Name: edi_shipment_notices edi_shipment_notices_edi_transaction_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.edi_shipment_notices
    ADD CONSTRAINT edi_shipment_notices_edi_transaction_id_fkey FOREIGN KEY (edi_transaction_id) REFERENCES public.edi_transactions(id) ON DELETE SET NULL;


--
-- Name: edi_shipment_notices edi_shipment_notices_purchase_order_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.edi_shipment_notices
    ADD CONSTRAINT edi_shipment_notices_purchase_order_id_fkey FOREIGN KEY (purchase_order_id) REFERENCES public.purchase_orders(id) ON DELETE SET NULL;


--
-- Name: edi_shipment_notices edi_shipment_notices_vendor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.edi_shipment_notices
    ADD CONSTRAINT edi_shipment_notices_vendor_id_fkey FOREIGN KEY (vendor_id) REFERENCES public.vendors(id) ON DELETE SET NULL;


--
-- Name: edi_transactions edi_transactions_purchase_order_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.edi_transactions
    ADD CONSTRAINT edi_transactions_purchase_order_id_fkey FOREIGN KEY (purchase_order_id) REFERENCES public.purchase_orders(id) ON DELETE SET NULL;


--
-- Name: edi_transactions edi_transactions_vendor_edi_profile_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.edi_transactions
    ADD CONSTRAINT edi_transactions_vendor_edi_profile_id_fkey FOREIGN KEY (vendor_edi_profile_id) REFERENCES public.vendor_edi_profiles(id) ON DELETE SET NULL;


--
-- Name: emergency_contact_cascades emergency_contact_cascades_created_by_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.emergency_contact_cascades
    ADD CONSTRAINT emergency_contact_cascades_created_by_id_fkey FOREIGN KEY (created_by_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: eod_security_checks eod_security_checks_checked_by_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.eod_security_checks
    ADD CONSTRAINT eod_security_checks_checked_by_id_fkey FOREIGN KEY (checked_by_id) REFERENCES public.users(id);


--
-- Name: eod_security_checks eod_security_checks_session_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.eod_security_checks
    ADD CONSTRAINT eod_security_checks_session_id_fkey FOREIGN KEY (session_id) REFERENCES public.eod_sessions(id) ON DELETE CASCADE;


--
-- Name: eod_sessions eod_sessions_staff_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.eod_sessions
    ADD CONSTRAINT eod_sessions_staff_id_fkey FOREIGN KEY (staff_id) REFERENCES public.users(id);


--
-- Name: eod_sessions eod_sessions_template_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.eod_sessions
    ADD CONSTRAINT eod_sessions_template_id_fkey FOREIGN KEY (template_id) REFERENCES public.eod_templates(id);


--
-- Name: eod_tasks eod_tasks_assigned_to_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.eod_tasks
    ADD CONSTRAINT eod_tasks_assigned_to_id_fkey FOREIGN KEY (assigned_to_id) REFERENCES public.users(id);


--
-- Name: eod_tasks eod_tasks_completed_by_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.eod_tasks
    ADD CONSTRAINT eod_tasks_completed_by_id_fkey FOREIGN KEY (completed_by_id) REFERENCES public.users(id);


--
-- Name: eod_tasks eod_tasks_session_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.eod_tasks
    ADD CONSTRAINT eod_tasks_session_id_fkey FOREIGN KEY (session_id) REFERENCES public.eod_sessions(id) ON DELETE CASCADE;


--
-- Name: eod_templates eod_templates_created_by_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.eod_templates
    ADD CONSTRAINT eod_templates_created_by_id_fkey FOREIGN KEY (created_by_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: equipment_agreements equipment_agreements_processed_by_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.equipment_agreements
    ADD CONSTRAINT equipment_agreements_processed_by_id_fkey FOREIGN KEY (processed_by_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: equipment_agreements equipment_agreements_revoked_by_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.equipment_agreements
    ADD CONSTRAINT equipment_agreements_revoked_by_id_fkey FOREIGN KEY (revoked_by_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: equipment_agreements equipment_agreements_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.equipment_agreements
    ADD CONSTRAINT equipment_agreements_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: equipment_alerts equipment_alerts_acknowledged_by_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.equipment_alerts
    ADD CONSTRAINT equipment_alerts_acknowledged_by_id_fkey FOREIGN KEY (acknowledged_by_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: equipment_alerts equipment_alerts_checkout_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.equipment_alerts
    ADD CONSTRAINT equipment_alerts_checkout_id_fkey FOREIGN KEY (checkout_id) REFERENCES public.equipment_checkouts(id) ON DELETE SET NULL;


--
-- Name: equipment_alerts equipment_alerts_equipment_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.equipment_alerts
    ADD CONSTRAINT equipment_alerts_equipment_id_fkey FOREIGN KEY (equipment_id) REFERENCES public.equipment(id) ON DELETE CASCADE;


--
-- Name: equipment_alerts equipment_alerts_reservation_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.equipment_alerts
    ADD CONSTRAINT equipment_alerts_reservation_id_fkey FOREIGN KEY (reservation_id) REFERENCES public.equipment_reservations(id) ON DELETE SET NULL;


--
-- Name: equipment_alerts equipment_alerts_resolved_by_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.equipment_alerts
    ADD CONSTRAINT equipment_alerts_resolved_by_id_fkey FOREIGN KEY (resolved_by_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: equipment_alerts equipment_alerts_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.equipment_alerts
    ADD CONSTRAINT equipment_alerts_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: equipment_checkouts equipment_checkouts_agreement_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.equipment_checkouts
    ADD CONSTRAINT equipment_checkouts_agreement_id_fkey FOREIGN KEY (agreement_id) REFERENCES public.equipment_agreements(id) ON DELETE SET NULL;


--
-- Name: equipment_checkouts equipment_checkouts_checked_out_by_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.equipment_checkouts
    ADD CONSTRAINT equipment_checkouts_checked_out_by_id_fkey FOREIGN KEY (checked_out_by_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: equipment_checkouts equipment_checkouts_equipment_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.equipment_checkouts
    ADD CONSTRAINT equipment_checkouts_equipment_id_fkey FOREIGN KEY (equipment_id) REFERENCES public.equipment(id) ON DELETE CASCADE;


--
-- Name: equipment_checkouts equipment_checkouts_returned_to_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.equipment_checkouts
    ADD CONSTRAINT equipment_checkouts_returned_to_id_fkey FOREIGN KEY (returned_to_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: equipment_checkouts equipment_checkouts_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.equipment_checkouts
    ADD CONSTRAINT equipment_checkouts_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: equipment_condition_logs equipment_condition_logs_checkout_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.equipment_condition_logs
    ADD CONSTRAINT equipment_condition_logs_checkout_id_fkey FOREIGN KEY (checkout_id) REFERENCES public.equipment_checkouts(id) ON DELETE SET NULL;


--
-- Name: equipment_condition_logs equipment_condition_logs_equipment_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.equipment_condition_logs
    ADD CONSTRAINT equipment_condition_logs_equipment_id_fkey FOREIGN KEY (equipment_id) REFERENCES public.equipment(id) ON DELETE CASCADE;


--
-- Name: equipment_condition_logs equipment_condition_logs_maintenance_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.equipment_condition_logs
    ADD CONSTRAINT equipment_condition_logs_maintenance_id_fkey FOREIGN KEY (maintenance_id) REFERENCES public.equipment_maintenance(id) ON DELETE SET NULL;


--
-- Name: equipment_condition_logs equipment_condition_logs_recorded_by_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.equipment_condition_logs
    ADD CONSTRAINT equipment_condition_logs_recorded_by_id_fkey FOREIGN KEY (recorded_by_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: equipment equipment_created_by_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.equipment
    ADD CONSTRAINT equipment_created_by_id_fkey FOREIGN KEY (created_by_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: equipment_maintenance equipment_maintenance_equipment_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.equipment_maintenance
    ADD CONSTRAINT equipment_maintenance_equipment_id_fkey FOREIGN KEY (equipment_id) REFERENCES public.equipment(id) ON DELETE CASCADE;


--
-- Name: equipment_maintenance equipment_maintenance_performed_by_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.equipment_maintenance
    ADD CONSTRAINT equipment_maintenance_performed_by_id_fkey FOREIGN KEY (performed_by_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: equipment_reservations equipment_reservations_cancelled_by_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.equipment_reservations
    ADD CONSTRAINT equipment_reservations_cancelled_by_id_fkey FOREIGN KEY (cancelled_by_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: equipment_reservations equipment_reservations_confirmed_by_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.equipment_reservations
    ADD CONSTRAINT equipment_reservations_confirmed_by_id_fkey FOREIGN KEY (confirmed_by_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: equipment_reservations equipment_reservations_equipment_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.equipment_reservations
    ADD CONSTRAINT equipment_reservations_equipment_id_fkey FOREIGN KEY (equipment_id) REFERENCES public.equipment(id) ON DELETE CASCADE;


--
-- Name: equipment_reservations equipment_reservations_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.equipment_reservations
    ADD CONSTRAINT equipment_reservations_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: event_registrations event_registrations_event_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.event_registrations
    ADD CONSTRAINT event_registrations_event_id_fkey FOREIGN KEY (event_id) REFERENCES public.events(id) ON DELETE CASCADE;


--
-- Name: family_challenge_registrations family_challenge_registrations_challenge_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.family_challenge_registrations
    ADD CONSTRAINT family_challenge_registrations_challenge_id_fkey FOREIGN KEY (challenge_id) REFERENCES public.family_reading_challenges(id) ON DELETE CASCADE;


--
-- Name: family_challenge_registrations family_challenge_registrations_child_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.family_challenge_registrations
    ADD CONSTRAINT family_challenge_registrations_child_user_id_fkey FOREIGN KEY (child_user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: family_challenge_registrations family_challenge_registrations_parent_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.family_challenge_registrations
    ADD CONSTRAINT family_challenge_registrations_parent_user_id_fkey FOREIGN KEY (parent_user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: family_reading_challenges family_reading_challenges_program_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.family_reading_challenges
    ADD CONSTRAINT family_reading_challenges_program_id_fkey FOREIGN KEY (program_id) REFERENCES public.reading_programs(id) ON DELETE CASCADE;


--
-- Name: favorites favorites_catalog_item_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.favorites
    ADD CONSTRAINT favorites_catalog_item_id_fkey FOREIGN KEY (catalog_item_id) REFERENCES public.catalog_items(id) ON DELETE CASCADE;


--
-- Name: favorites favorites_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.favorites
    ADD CONSTRAINT favorites_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: fine_payment_history fine_payment_history_fine_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.fine_payment_history
    ADD CONSTRAINT fine_payment_history_fine_id_fkey FOREIGN KEY (fine_id) REFERENCES public.fines(id) ON DELETE CASCADE;


--
-- Name: fine_payment_history fine_payment_history_processed_by_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.fine_payment_history
    ADD CONSTRAINT fine_payment_history_processed_by_id_fkey FOREIGN KEY (processed_by_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: fine_payment_history fine_payment_history_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.fine_payment_history
    ADD CONSTRAINT fine_payment_history_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: fine_policies fine_policies_created_by_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.fine_policies
    ADD CONSTRAINT fine_policies_created_by_id_fkey FOREIGN KEY (created_by_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: fines fines_checkout_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.fines
    ADD CONSTRAINT fines_checkout_id_fkey FOREIGN KEY (checkout_id) REFERENCES public.checkouts(id) ON DELETE SET NULL;


--
-- Name: fines fines_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.fines
    ADD CONSTRAINT fines_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: fines fines_waived_by_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.fines
    ADD CONSTRAINT fines_waived_by_id_fkey FOREIGN KEY (waived_by_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: holds holds_item_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.holds
    ADD CONSTRAINT holds_item_id_fkey FOREIGN KEY (item_id) REFERENCES public.catalog_items(id) ON DELETE SET NULL;


--
-- Name: holds holds_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.holds
    ADD CONSTRAINT holds_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: indie_authors indie_authors_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.indie_authors
    ADD CONSTRAINT indie_authors_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: indie_ebook_borrows indie_ebook_borrows_ebook_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.indie_ebook_borrows
    ADD CONSTRAINT indie_ebook_borrows_ebook_id_fkey FOREIGN KEY (ebook_id) REFERENCES public.indie_ebooks(id) ON DELETE CASCADE;


--
-- Name: indie_ebook_borrows indie_ebook_borrows_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.indie_ebook_borrows
    ADD CONSTRAINT indie_ebook_borrows_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: indie_ebook_versions indie_ebook_versions_created_by_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.indie_ebook_versions
    ADD CONSTRAINT indie_ebook_versions_created_by_id_fkey FOREIGN KEY (created_by_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: indie_ebook_versions indie_ebook_versions_ebook_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.indie_ebook_versions
    ADD CONSTRAINT indie_ebook_versions_ebook_id_fkey FOREIGN KEY (ebook_id) REFERENCES public.indie_ebooks(id) ON DELETE CASCADE;


--
-- Name: indie_ebook_waitlist indie_ebook_waitlist_ebook_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.indie_ebook_waitlist
    ADD CONSTRAINT indie_ebook_waitlist_ebook_id_fkey FOREIGN KEY (ebook_id) REFERENCES public.indie_ebooks(id) ON DELETE CASCADE;


--
-- Name: indie_ebook_waitlist indie_ebook_waitlist_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.indie_ebook_waitlist
    ADD CONSTRAINT indie_ebook_waitlist_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: indie_ebooks indie_ebooks_author_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.indie_ebooks
    ADD CONSTRAINT indie_ebooks_author_id_fkey FOREIGN KEY (author_id) REFERENCES public.indie_authors(id) ON DELETE CASCADE;


--
-- Name: indie_ebooks indie_ebooks_cataloged_by_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.indie_ebooks
    ADD CONSTRAINT indie_ebooks_cataloged_by_id_fkey FOREIGN KEY (cataloged_by_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: indie_ebooks indie_ebooks_staff_reviewer_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.indie_ebooks
    ADD CONSTRAINT indie_ebooks_staff_reviewer_id_fkey FOREIGN KEY (staff_reviewer_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: insurance_documentations insurance_documentations_assigned_to_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.insurance_documentations
    ADD CONSTRAINT insurance_documentations_assigned_to_id_fkey FOREIGN KEY (assigned_to_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: inventory_audits inventory_audits_created_by_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.inventory_audits
    ADD CONSTRAINT inventory_audits_created_by_id_fkey FOREIGN KEY (created_by_id) REFERENCES public.users(id);


--
-- Name: item_copies item_copies_catalog_item_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.item_copies
    ADD CONSTRAINT item_copies_catalog_item_id_fkey FOREIGN KEY (catalog_item_id) REFERENCES public.catalog_items(id);


--
-- Name: item_copies item_copies_purchase_order_item_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.item_copies
    ADD CONSTRAINT item_copies_purchase_order_item_id_fkey FOREIGN KEY (purchase_order_item_id) REFERENCES public.purchase_order_items(id);


--
-- Name: item_lifecycle_events item_lifecycle_events_item_copy_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.item_lifecycle_events
    ADD CONSTRAINT item_lifecycle_events_item_copy_id_fkey FOREIGN KEY (item_copy_id) REFERENCES public.item_copies(id);


--
-- Name: item_lifecycle_events item_lifecycle_events_performed_by_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.item_lifecycle_events
    ADD CONSTRAINT item_lifecycle_events_performed_by_id_fkey FOREIGN KEY (performed_by_id) REFERENCES public.users(id);


--
-- Name: item_lifecycle_events item_lifecycle_events_related_audit_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.item_lifecycle_events
    ADD CONSTRAINT item_lifecycle_events_related_audit_id_fkey FOREIGN KEY (related_audit_id) REFERENCES public.inventory_audits(id);


--
-- Name: item_lifecycle_events item_lifecycle_events_related_checkout_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.item_lifecycle_events
    ADD CONSTRAINT item_lifecycle_events_related_checkout_id_fkey FOREIGN KEY (related_checkout_id) REFERENCES public.checkouts(id);


--
-- Name: item_lifecycle_events item_lifecycle_events_related_po_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.item_lifecycle_events
    ADD CONSTRAINT item_lifecycle_events_related_po_id_fkey FOREIGN KEY (related_po_id) REFERENCES public.purchase_orders(id);


--
-- Name: item_lifecycle_events item_lifecycle_events_related_weeding_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.item_lifecycle_events
    ADD CONSTRAINT item_lifecycle_events_related_weeding_id_fkey FOREIGN KEY (related_weeding_id) REFERENCES public.weeding_candidates(id);


--
-- Name: librarian_consultation_slots librarian_consultation_slots_librarian_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.librarian_consultation_slots
    ADD CONSTRAINT librarian_consultation_slots_librarian_id_fkey FOREIGN KEY (librarian_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: librarian_consultation_slots librarian_consultation_slots_partner_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.librarian_consultation_slots
    ADD CONSTRAINT librarian_consultation_slots_partner_id_fkey FOREIGN KEY (partner_id) REFERENCES public.outreach_partners(id) ON DELETE CASCADE;


--
-- Name: list_items list_items_catalog_item_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.list_items
    ADD CONSTRAINT list_items_catalog_item_id_fkey FOREIGN KEY (catalog_item_id) REFERENCES public.catalog_items(id) ON DELETE CASCADE;


--
-- Name: list_items list_items_list_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.list_items
    ADD CONSTRAINT list_items_list_id_fkey FOREIGN KEY (list_id) REFERENCES public.reading_lists(id) ON DELETE CASCADE;


--
-- Name: offline_modes offline_modes_activated_by_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.offline_modes
    ADD CONSTRAINT offline_modes_activated_by_id_fkey FOREIGN KEY (activated_by_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: offline_modes offline_modes_deactivated_by_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.offline_modes
    ADD CONSTRAINT offline_modes_deactivated_by_id_fkey FOREIGN KEY (deactivated_by_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: operation_contact_cascades operation_contact_cascades_cascade_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.operation_contact_cascades
    ADD CONSTRAINT operation_contact_cascades_cascade_id_fkey FOREIGN KEY (cascade_id) REFERENCES public.emergency_contact_cascades(id) ON DELETE CASCADE;


--
-- Name: order_templates order_templates_created_by_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.order_templates
    ADD CONSTRAINT order_templates_created_by_id_fkey FOREIGN KEY (created_by_id) REFERENCES public.users(id);


--
-- Name: order_templates order_templates_fund_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.order_templates
    ADD CONSTRAINT order_templates_fund_id_fkey FOREIGN KEY (fund_id) REFERENCES public.funds(id) ON DELETE SET NULL;


--
-- Name: order_templates order_templates_vendor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.order_templates
    ADD CONSTRAINT order_templates_vendor_id_fkey FOREIGN KEY (vendor_id) REFERENCES public.vendors(id) ON DELETE SET NULL;


--
-- Name: outreach_partners outreach_partners_primary_liaison_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.outreach_partners
    ADD CONSTRAINT outreach_partners_primary_liaison_id_fkey FOREIGN KEY (primary_liaison_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: paper_backup_forms paper_backup_forms_created_by_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.paper_backup_forms
    ADD CONSTRAINT paper_backup_forms_created_by_id_fkey FOREIGN KEY (created_by_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: paper_backup_submissions paper_backup_submissions_created_by_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.paper_backup_submissions
    ADD CONSTRAINT paper_backup_submissions_created_by_id_fkey FOREIGN KEY (created_by_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: paper_backup_submissions paper_backup_submissions_form_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.paper_backup_submissions
    ADD CONSTRAINT paper_backup_submissions_form_id_fkey FOREIGN KEY (form_id) REFERENCES public.paper_backup_forms(id) ON DELETE CASCADE;


--
-- Name: paper_backup_submissions paper_backup_submissions_item_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.paper_backup_submissions
    ADD CONSTRAINT paper_backup_submissions_item_id_fkey FOREIGN KEY (item_id) REFERENCES public.catalog_items(id) ON DELETE SET NULL;


--
-- Name: paper_backup_submissions paper_backup_submissions_patron_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.paper_backup_submissions
    ADD CONSTRAINT paper_backup_submissions_patron_id_fkey FOREIGN KEY (patron_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: paper_backup_submissions paper_backup_submissions_reviewed_by_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.paper_backup_submissions
    ADD CONSTRAINT paper_backup_submissions_reviewed_by_id_fkey FOREIGN KEY (reviewed_by_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: password_history password_history_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.password_history
    ADD CONSTRAINT password_history_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: payment_plans payment_plans_created_by_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.payment_plans
    ADD CONSTRAINT payment_plans_created_by_id_fkey FOREIGN KEY (created_by_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: payment_plans payment_plans_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.payment_plans
    ADD CONSTRAINT payment_plans_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: post_disaster_assessments post_disaster_assessments_lead_assessor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.post_disaster_assessments
    ADD CONSTRAINT post_disaster_assessments_lead_assessor_id_fkey FOREIGN KEY (lead_assessor_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: program_registrations program_registrations_cancelled_by_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.program_registrations
    ADD CONSTRAINT program_registrations_cancelled_by_id_fkey FOREIGN KEY (cancelled_by_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: program_registrations program_registrations_checked_in_by_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.program_registrations
    ADD CONSTRAINT program_registrations_checked_in_by_id_fkey FOREIGN KEY (checked_in_by_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: program_registrations program_registrations_patron_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.program_registrations
    ADD CONSTRAINT program_registrations_patron_id_fkey FOREIGN KEY (patron_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: program_registrations program_registrations_program_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.program_registrations
    ADD CONSTRAINT program_registrations_program_id_fkey FOREIGN KEY (program_id) REFERENCES public.programs(id) ON DELETE CASCADE;


--
-- Name: programs programs_created_by_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.programs
    ADD CONSTRAINT programs_created_by_id_fkey FOREIGN KEY (created_by_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: programs programs_facilitator_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.programs
    ADD CONSTRAINT programs_facilitator_id_fkey FOREIGN KEY (facilitator_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: purchase_order_items purchase_order_items_catalog_item_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.purchase_order_items
    ADD CONSTRAINT purchase_order_items_catalog_item_id_fkey FOREIGN KEY (catalog_item_id) REFERENCES public.catalog_items(id) ON DELETE SET NULL;


--
-- Name: purchase_order_items purchase_order_items_purchase_order_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.purchase_order_items
    ADD CONSTRAINT purchase_order_items_purchase_order_id_fkey FOREIGN KEY (purchase_order_id) REFERENCES public.purchase_orders(id) ON DELETE CASCADE;


--
-- Name: purchase_orders purchase_orders_approved_by_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.purchase_orders
    ADD CONSTRAINT purchase_orders_approved_by_id_fkey FOREIGN KEY (approved_by_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: purchase_orders purchase_orders_created_by_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.purchase_orders
    ADD CONSTRAINT purchase_orders_created_by_id_fkey FOREIGN KEY (created_by_id) REFERENCES public.users(id);


--
-- Name: purchase_orders purchase_orders_fund_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.purchase_orders
    ADD CONSTRAINT purchase_orders_fund_id_fkey FOREIGN KEY (fund_id) REFERENCES public.funds(id);


--
-- Name: purchase_orders purchase_orders_vendor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.purchase_orders
    ADD CONSTRAINT purchase_orders_vendor_id_fkey FOREIGN KEY (vendor_id) REFERENCES public.vendors(id);


--
-- Name: reading_achievements reading_achievements_program_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.reading_achievements
    ADD CONSTRAINT reading_achievements_program_id_fkey FOREIGN KEY (program_id) REFERENCES public.reading_programs(id) ON DELETE CASCADE;


--
-- Name: reading_achievements reading_achievements_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.reading_achievements
    ADD CONSTRAINT reading_achievements_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: reading_ambassador_certifications reading_ambassador_certifications_partner_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.reading_ambassador_certifications
    ADD CONSTRAINT reading_ambassador_certifications_partner_id_fkey FOREIGN KEY (partner_id) REFERENCES public.outreach_partners(id) ON DELETE CASCADE;


--
-- Name: reading_ambassador_certifications reading_ambassador_certifications_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.reading_ambassador_certifications
    ADD CONSTRAINT reading_ambassador_certifications_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: reading_lists reading_lists_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.reading_lists
    ADD CONSTRAINT reading_lists_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: reading_log_entries reading_log_entries_registration_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.reading_log_entries
    ADD CONSTRAINT reading_log_entries_registration_id_fkey FOREIGN KEY (registration_id) REFERENCES public.reading_registrations(id) ON DELETE CASCADE;


--
-- Name: reading_programs reading_programs_created_by_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.reading_programs
    ADD CONSTRAINT reading_programs_created_by_id_fkey FOREIGN KEY (created_by_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: reading_programs reading_programs_partner_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.reading_programs
    ADD CONSTRAINT reading_programs_partner_id_fkey FOREIGN KEY (partner_id) REFERENCES public.outreach_partners(id) ON DELETE SET NULL;


--
-- Name: reading_registrations reading_registrations_program_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.reading_registrations
    ADD CONSTRAINT reading_registrations_program_id_fkey FOREIGN KEY (program_id) REFERENCES public.reading_programs(id) ON DELETE CASCADE;


--
-- Name: reading_registrations reading_registrations_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.reading_registrations
    ADD CONSTRAINT reading_registrations_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: refresh_tokens refresh_tokens_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.refresh_tokens
    ADD CONSTRAINT refresh_tokens_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: role_permissions role_permissions_permission_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.role_permissions
    ADD CONSTRAINT role_permissions_permission_id_fkey FOREIGN KEY (permission_id) REFERENCES public.permissions(id) ON DELETE CASCADE;


--
-- Name: room_occupancy_sensors room_occupancy_sensors_reservation_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.room_occupancy_sensors
    ADD CONSTRAINT room_occupancy_sensors_reservation_id_fkey FOREIGN KEY (reservation_id) REFERENCES public.room_reservations(id) ON DELETE SET NULL;


--
-- Name: room_occupancy_sensors room_occupancy_sensors_room_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.room_occupancy_sensors
    ADD CONSTRAINT room_occupancy_sensors_room_id_fkey FOREIGN KEY (room_id) REFERENCES public.rooms(id) ON DELETE CASCADE;


--
-- Name: room_prep_notes room_prep_notes_completed_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.room_prep_notes
    ADD CONSTRAINT room_prep_notes_completed_by_fkey FOREIGN KEY (completed_by) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: room_prep_notes room_prep_notes_reservation_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.room_prep_notes
    ADD CONSTRAINT room_prep_notes_reservation_id_fkey FOREIGN KEY (reservation_id) REFERENCES public.room_reservations(id) ON DELETE CASCADE;


--
-- Name: room_queues room_queues_patron_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.room_queues
    ADD CONSTRAINT room_queues_patron_id_fkey FOREIGN KEY (patron_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: room_queues room_queues_room_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.room_queues
    ADD CONSTRAINT room_queues_room_id_fkey FOREIGN KEY (room_id) REFERENCES public.rooms(id) ON DELETE CASCADE;


--
-- Name: room_reservations room_reservations_approved_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.room_reservations
    ADD CONSTRAINT room_reservations_approved_by_fkey FOREIGN KEY (approved_by) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: room_reservations room_reservations_cancelled_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.room_reservations
    ADD CONSTRAINT room_reservations_cancelled_by_fkey FOREIGN KEY (cancelled_by) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: room_reservations room_reservations_parent_reservation_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.room_reservations
    ADD CONSTRAINT room_reservations_parent_reservation_id_fkey FOREIGN KEY (parent_reservation_id) REFERENCES public.room_reservations(id) ON DELETE SET NULL;


--
-- Name: room_reservations room_reservations_patron_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.room_reservations
    ADD CONSTRAINT room_reservations_patron_id_fkey FOREIGN KEY (patron_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: room_reservations room_reservations_released_early_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.room_reservations
    ADD CONSTRAINT room_reservations_released_early_by_fkey FOREIGN KEY (released_early_by) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: room_reservations room_reservations_room_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.room_reservations
    ADD CONSTRAINT room_reservations_room_id_fkey FOREIGN KEY (room_id) REFERENCES public.rooms(id) ON DELETE CASCADE;


--
-- Name: room_usage_stats room_usage_stats_room_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.room_usage_stats
    ADD CONSTRAINT room_usage_stats_room_id_fkey FOREIGN KEY (room_id) REFERENCES public.rooms(id) ON DELETE CASCADE;


--
-- Name: room_waitlist room_waitlist_patron_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.room_waitlist
    ADD CONSTRAINT room_waitlist_patron_id_fkey FOREIGN KEY (patron_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: room_waitlist room_waitlist_room_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.room_waitlist
    ADD CONSTRAINT room_waitlist_room_id_fkey FOREIGN KEY (room_id) REFERENCES public.rooms(id) ON DELETE CASCADE;


--
-- Name: school_badges_earned school_badges_earned_badge_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.school_badges_earned
    ADD CONSTRAINT school_badges_earned_badge_id_fkey FOREIGN KEY (badge_id) REFERENCES public.school_badges(id) ON DELETE CASCADE;


--
-- Name: school_badges_earned school_badges_earned_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.school_badges_earned
    ADD CONSTRAINT school_badges_earned_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: school_badges school_badges_partner_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.school_badges
    ADD CONSTRAINT school_badges_partner_id_fkey FOREIGN KEY (partner_id) REFERENCES public.outreach_partners(id) ON DELETE CASCADE;


--
-- Name: selection_list_items selection_list_items_requested_by_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.selection_list_items
    ADD CONSTRAINT selection_list_items_requested_by_id_fkey FOREIGN KEY (requested_by_id) REFERENCES public.users(id);


--
-- Name: shared_reading_list_items shared_reading_list_items_reading_list_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.shared_reading_list_items
    ADD CONSTRAINT shared_reading_list_items_reading_list_id_fkey FOREIGN KEY (reading_list_id) REFERENCES public.shared_reading_lists(id) ON DELETE CASCADE;


--
-- Name: shared_reading_list_items shared_reading_list_items_suggested_by_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.shared_reading_list_items
    ADD CONSTRAINT shared_reading_list_items_suggested_by_id_fkey FOREIGN KEY (suggested_by_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: shared_reading_lists shared_reading_lists_created_by_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.shared_reading_lists
    ADD CONSTRAINT shared_reading_lists_created_by_id_fkey FOREIGN KEY (created_by_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: shared_reading_lists shared_reading_lists_partner_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.shared_reading_lists
    ADD CONSTRAINT shared_reading_lists_partner_id_fkey FOREIGN KEY (partner_id) REFERENCES public.outreach_partners(id) ON DELETE CASCADE;


--
-- Name: shared_reading_lists shared_reading_lists_program_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.shared_reading_lists
    ADD CONSTRAINT shared_reading_lists_program_id_fkey FOREIGN KEY (program_id) REFERENCES public.reading_programs(id) ON DELETE SET NULL;


--
-- Name: shared_reading_lists shared_reading_lists_updated_by_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.shared_reading_lists
    ADD CONSTRAINT shared_reading_lists_updated_by_id_fkey FOREIGN KEY (updated_by_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: take_home_reading_bundles take_home_reading_bundles_partner_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.take_home_reading_bundles
    ADD CONSTRAINT take_home_reading_bundles_partner_id_fkey FOREIGN KEY (partner_id) REFERENCES public.outreach_partners(id) ON DELETE CASCADE;


--
-- Name: teacher_training_modules teacher_training_modules_partner_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.teacher_training_modules
    ADD CONSTRAINT teacher_training_modules_partner_id_fkey FOREIGN KEY (partner_id) REFERENCES public.outreach_partners(id) ON DELETE CASCADE;


--
-- Name: training_completions training_completions_module_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.training_completions
    ADD CONSTRAINT training_completions_module_id_fkey FOREIGN KEY (module_id) REFERENCES public.teacher_training_modules(id) ON DELETE CASCADE;


--
-- Name: training_completions training_completions_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.training_completions
    ADD CONSTRAINT training_completions_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: users users_parent_guardian_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_parent_guardian_id_fkey FOREIGN KEY (parent_guardian_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: vendor_edi_profiles vendor_edi_profiles_vendor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.vendor_edi_profiles
    ADD CONSTRAINT vendor_edi_profiles_vendor_id_fkey FOREIGN KEY (vendor_id) REFERENCES public.vendors(id) ON DELETE CASCADE;


--
-- Name: weeding_candidates weeding_candidates_approved_by_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.weeding_candidates
    ADD CONSTRAINT weeding_candidates_approved_by_id_fkey FOREIGN KEY (approved_by_id) REFERENCES public.users(id);


--
-- Name: weeding_candidates weeding_candidates_created_by_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.weeding_candidates
    ADD CONSTRAINT weeding_candidates_created_by_id_fkey FOREIGN KEY (created_by_id) REFERENCES public.users(id);


--
-- Name: weeding_candidates weeding_candidates_item_copy_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.weeding_candidates
    ADD CONSTRAINT weeding_candidates_item_copy_id_fkey FOREIGN KEY (item_copy_id) REFERENCES public.item_copies(id);


--
-- Name: weeding_candidates weeding_candidates_rejected_by_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.weeding_candidates
    ADD CONSTRAINT weeding_candidates_rejected_by_id_fkey FOREIGN KEY (rejected_by_id) REFERENCES public.users(id);


--
-- Name: weeding_candidates weeding_candidates_reviewed_by_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.weeding_candidates
    ADD CONSTRAINT weeding_candidates_reviewed_by_id_fkey FOREIGN KEY (reviewed_by_id) REFERENCES public.users(id);


--
-- PostgreSQL database dump complete
--

\unrestrict TneIhpbLAqKTOS5bQtwF0GuXKREjPKtUn7JNwj2RzPGwDc69IgnKMCbxKemsTgc

