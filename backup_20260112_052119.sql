--
-- PostgreSQL database dump
--

\restrict NXYvXcx0iztz3YAQFmoigZzHJ5Da8M2cc6D1DDxYcnbYmgeUVmRWeRDHfdouWwr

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
-- Name: public; Type: SCHEMA; Schema: -; Owner: lsc
--

-- *not* creating schema, since initdb creates it


ALTER SCHEMA public OWNER TO lsc;

--
-- Name: SCHEMA public; Type: COMMENT; Schema: -; Owner: lsc
--

COMMENT ON SCHEMA public IS '';


--
-- Name: announcementpriority; Type: TYPE; Schema: public; Owner: lsc
--

CREATE TYPE public.announcementpriority AS ENUM (
    'NORMAL',
    'IMPORTANT',
    'URGENT'
);


ALTER TYPE public.announcementpriority OWNER TO lsc;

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
    'lost'
);


ALTER TYPE public.checkoutstatus OWNER TO lsc;

--
-- Name: cohortmemberrole; Type: TYPE; Schema: public; Owner: lsc
--

CREATE TYPE public.cohortmemberrole AS ENUM (
    'MEMBER',
    'LEAD',
    'ADMIN'
);


ALTER TYPE public.cohortmemberrole OWNER TO lsc;

--
-- Name: cohortmemberstatus; Type: TYPE; Schema: public; Owner: lsc
--

CREATE TYPE public.cohortmemberstatus AS ENUM (
    'ACTIVE',
    'INACTIVE',
    'PENDING'
);


ALTER TYPE public.cohortmemberstatus OWNER TO lsc;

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
    'lost',
    'damaged'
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
    'cd',
    'magazine',
    'game',
    'other'
);


ALTER TYPE public.itemtype OWNER TO lsc;

--
-- Name: readinglogstatus; Type: TYPE; Schema: public; Owner: lsc
--

CREATE TYPE public.readinglogstatus AS ENUM (
    'pending',
    'approved',
    'rejected'
);


ALTER TYPE public.readinglogstatus OWNER TO lsc;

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
-- Name: userrole; Type: TYPE; Schema: public; Owner: lsc
--

CREATE TYPE public.userrole AS ENUM (
    'SUPER_ADMIN',
    'ADMIN',
    'STAFF',
    'PATRON',
    'CHILD',
    'BOOKMOBILE',
    'HOMEBOND'
);


ALTER TYPE public.userrole OWNER TO lsc;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: achievements; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.achievements (
    id integer NOT NULL,
    slug character varying(50) NOT NULL,
    name character varying(100) NOT NULL,
    description text,
    icon character varying(50),
    xp_value integer,
    is_secret boolean,
    category character varying(50),
    created_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.achievements OWNER TO lsc;

--
-- Name: achievements_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.achievements_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.achievements_id_seq OWNER TO lsc;

--
-- Name: achievements_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.achievements_id_seq OWNED BY public.achievements.id;


--
-- Name: agenda_items; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.agenda_items (
    id integer NOT NULL,
    meeting_id integer NOT NULL,
    parent_item_id integer,
    item_number character varying(20) NOT NULL,
    title character varying(500) NOT NULL,
    description text,
    presenter character varying(200),
    estimated_duration_minutes integer,
    sort_order integer NOT NULL,
    requires_action boolean,
    action_type character varying(100),
    action_taken text,
    vote_result character varying(200),
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone,
    created_by_id integer NOT NULL
);


ALTER TABLE public.agenda_items OWNER TO lsc;

--
-- Name: agenda_items_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.agenda_items_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.agenda_items_id_seq OWNER TO lsc;

--
-- Name: agenda_items_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.agenda_items_id_seq OWNED BY public.agenda_items.id;


--
-- Name: ai_tools; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.ai_tools (
    id integer NOT NULL,
    tool_id character varying(50) NOT NULL,
    name character varying(100) NOT NULL,
    description text,
    system_prompt text NOT NULL,
    temperature double precision NOT NULL,
    max_tokens integer NOT NULL,
    model character varying(100) NOT NULL,
    enabled boolean NOT NULL,
    in_library_only boolean NOT NULL,
    requires_auth boolean NOT NULL,
    icon character varying(50),
    category character varying(50),
    sort_order integer NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    created_by_id integer,
    updated_by_id integer,
    usage_count integer NOT NULL,
    last_used_at timestamp with time zone
);


ALTER TABLE public.ai_tools OWNER TO lsc;

--
-- Name: ai_tools_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.ai_tools_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.ai_tools_id_seq OWNER TO lsc;

--
-- Name: ai_tools_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.ai_tools_id_seq OWNED BY public.ai_tools.id;


--
-- Name: alembic_version; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.alembic_version (
    version_num character varying(32) NOT NULL
);


ALTER TABLE public.alembic_version OWNER TO lsc;

--
-- Name: announcements; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.announcements (
    id integer NOT NULL,
    title character varying(200) NOT NULL,
    content text NOT NULL,
    priority public.announcementpriority NOT NULL,
    active boolean NOT NULL,
    starts_at timestamp with time zone,
    ends_at timestamp with time zone,
    show_on_homepage boolean NOT NULL,
    show_banner boolean NOT NULL,
    dismissible boolean NOT NULL,
    target_audience character varying(50),
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    created_by_id integer,
    created_by_name character varying(100)
);


ALTER TABLE public.announcements OWNER TO lsc;

--
-- Name: announcements_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.announcements_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.announcements_id_seq OWNER TO lsc;

--
-- Name: announcements_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.announcements_id_seq OWNED BY public.announcements.id;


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
    scanned_by_id integer NOT NULL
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
-- Name: board_documents; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.board_documents (
    id integer NOT NULL,
    meeting_id integer,
    document_type character varying(30) NOT NULL,
    title character varying(500) NOT NULL,
    description text,
    filename character varying(500) NOT NULL,
    file_path character varying(1000) NOT NULL,
    file_size_bytes integer,
    mime_type character varying(100),
    version_number integer NOT NULL,
    is_current_version boolean,
    previous_version_id integer,
    status character varying(30) NOT NULL,
    published_date timestamp with time zone,
    published_by_id integer,
    is_public boolean,
    is_confidential boolean,
    keywords character varying[],
    view_count integer,
    download_count integer,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone,
    created_by_id integer NOT NULL
);


ALTER TABLE public.board_documents OWNER TO lsc;

--
-- Name: board_documents_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.board_documents_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.board_documents_id_seq OWNER TO lsc;

--
-- Name: board_documents_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.board_documents_id_seq OWNED BY public.board_documents.id;


--
-- Name: board_meeting_briefs; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.board_meeting_briefs (
    id integer NOT NULL,
    meeting_id integer NOT NULL,
    executive_summary text NOT NULL,
    background_context text,
    agenda_highlights character varying[],
    recommended_prep character varying[],
    action_items_pending character varying[],
    key_documents jsonb,
    ai_model_used character varying(100),
    generation_time_ms integer,
    prompt_tokens integer,
    completion_tokens integer,
    status character varying(20) NOT NULL,
    error_message text,
    generated_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone,
    created_by_id integer
);


ALTER TABLE public.board_meeting_briefs OWNER TO lsc;

--
-- Name: board_meeting_briefs_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.board_meeting_briefs_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.board_meeting_briefs_id_seq OWNER TO lsc;

--
-- Name: board_meeting_briefs_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.board_meeting_briefs_id_seq OWNED BY public.board_meeting_briefs.id;


--
-- Name: board_meetings; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.board_meetings (
    id integer NOT NULL,
    meeting_type character varying(30) NOT NULL,
    title character varying(500) NOT NULL,
    description text,
    scheduled_date timestamp with time zone NOT NULL,
    start_time timestamp with time zone,
    end_time timestamp with time zone,
    location character varying(500),
    is_virtual boolean,
    virtual_meeting_url character varying(1000),
    is_cancelled boolean,
    cancellation_reason text,
    quorum_met boolean,
    minutes_approved boolean,
    minutes_approved_date timestamp with time zone,
    minutes_approved_by_id integer,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone,
    created_by_id integer NOT NULL
);


ALTER TABLE public.board_meetings OWNER TO lsc;

--
-- Name: board_meetings_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.board_meetings_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.board_meetings_id_seq OWNER TO lsc;

--
-- Name: board_meetings_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.board_meetings_id_seq OWNED BY public.board_meetings.id;


--
-- Name: board_members; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.board_members (
    id integer NOT NULL,
    full_name character varying(200) NOT NULL,
    email character varying(255),
    phone character varying(50),
    "position" character varying(50),
    term_start_date timestamp with time zone NOT NULL,
    term_end_date timestamp with time zone,
    is_current boolean,
    bio text,
    photo_url character varying(500),
    public_email character varying(255),
    office_hours text,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone
);


ALTER TABLE public.board_members OWNER TO lsc;

--
-- Name: board_members_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.board_members_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.board_members_id_seq OWNER TO lsc;

--
-- Name: board_members_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.board_members_id_seq OWNED BY public.board_members.id;


--
-- Name: board_minutes; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.board_minutes (
    id integer NOT NULL,
    meeting_id integer NOT NULL,
    status character varying(30) NOT NULL,
    sections jsonb,
    meeting_called_to_order_at timestamp with time zone,
    meeting_adjourned_at timestamp with time zone,
    members_present jsonb,
    members_absent jsonb,
    members_excused jsonb,
    guests_present jsonb,
    quorum_met boolean,
    quorum_count character varying(50),
    approved boolean,
    approved_at timestamp with time zone,
    approved_by_id integer,
    approval_vote_result character varying(200),
    recording_url character varying(1000),
    recording_duration_minutes character varying(50),
    notes text,
    prepared_by_id integer,
    prepared_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone,
    created_by_id integer NOT NULL
);


ALTER TABLE public.board_minutes OWNER TO lsc;

--
-- Name: board_minutes_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.board_minutes_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.board_minutes_id_seq OWNER TO lsc;

--
-- Name: board_minutes_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.board_minutes_id_seq OWNED BY public.board_minutes.id;


--
-- Name: board_votes; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.board_votes (
    id integer NOT NULL,
    meeting_id integer,
    title character varying(500) NOT NULL,
    description text NOT NULL,
    vote_type character varying(30) NOT NULL,
    opens_at timestamp with time zone NOT NULL,
    closes_at timestamp with time zone NOT NULL,
    status character varying(20) NOT NULL,
    quorum_required integer NOT NULL,
    passed boolean,
    final_tally_yes integer,
    final_tally_no integer,
    final_tally_abstain integer,
    closed_by_id integer,
    closed_at_actual timestamp with time zone,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone,
    created_by_id integer NOT NULL
);


ALTER TABLE public.board_votes OWNER TO lsc;

--
-- Name: board_votes_cast; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.board_votes_cast (
    id integer NOT NULL,
    vote_id integer NOT NULL,
    board_member_id integer NOT NULL,
    choice character varying(20) NOT NULL,
    comment text,
    cast_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.board_votes_cast OWNER TO lsc;

--
-- Name: board_votes_cast_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.board_votes_cast_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.board_votes_cast_id_seq OWNER TO lsc;

--
-- Name: board_votes_cast_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.board_votes_cast_id_seq OWNED BY public.board_votes_cast.id;


--
-- Name: board_votes_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.board_votes_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.board_votes_id_seq OWNER TO lsc;

--
-- Name: board_votes_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.board_votes_id_seq OWNED BY public.board_votes.id;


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
    description text,
    subjects character varying(500),
    cover_url character varying(500),
    page_count integer,
    location character varying(100),
    barcode character varying(50),
    call_number character varying(100),
    dewey_decimal character varying(50),
    lc_classification character varying(50),
    cataloging_status public.catalogingstatus NOT NULL,
    cataloged_at timestamp with time zone,
    cataloged_by_id integer,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone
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
-- Name: cataloging_queue; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.cataloging_queue (
    id integer NOT NULL,
    catalog_item_id integer NOT NULL,
    purchase_order_item_id integer,
    status character varying(11) NOT NULL,
    priority character varying(6) NOT NULL,
    assigned_to_id integer,
    assigned_at timestamp with time zone,
    notes text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    started_at timestamp with time zone,
    completed_at timestamp with time zone
);


ALTER TABLE public.cataloging_queue OWNER TO lsc;

--
-- Name: cataloging_queue_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.cataloging_queue_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.cataloging_queue_id_seq OWNER TO lsc;

--
-- Name: cataloging_queue_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.cataloging_queue_id_seq OWNED BY public.cataloging_queue.id;


--
-- Name: certificates; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.certificates (
    id integer NOT NULL,
    user_id integer NOT NULL,
    course_id integer NOT NULL,
    certificate_number character varying(50) NOT NULL,
    issued_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.certificates OWNER TO lsc;

--
-- Name: certificates_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.certificates_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.certificates_id_seq OWNER TO lsc;

--
-- Name: certificates_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.certificates_id_seq OWNED BY public.certificates.id;


--
-- Name: checkouts; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.checkouts (
    id integer NOT NULL,
    user_id integer NOT NULL,
    item_id integer,
    item_copy_id integer,
    status public.checkoutstatus NOT NULL,
    checked_out_at timestamp with time zone DEFAULT now(),
    due_date timestamp with time zone NOT NULL,
    returned_at timestamp with time zone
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
-- Name: cohort_members; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.cohort_members (
    id integer NOT NULL,
    cohort_id integer NOT NULL,
    user_id integer NOT NULL,
    role public.cohortmemberrole NOT NULL,
    status public.cohortmemberstatus NOT NULL,
    joined_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.cohort_members OWNER TO lsc;

--
-- Name: cohort_members_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.cohort_members_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.cohort_members_id_seq OWNER TO lsc;

--
-- Name: cohort_members_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.cohort_members_id_seq OWNED BY public.cohort_members.id;


--
-- Name: cohort_trainings; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.cohort_trainings (
    id integer NOT NULL,
    cohort_id integer NOT NULL,
    course_id integer NOT NULL,
    due_date timestamp with time zone,
    assigned_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.cohort_trainings OWNER TO lsc;

--
-- Name: cohort_trainings_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.cohort_trainings_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.cohort_trainings_id_seq OWNER TO lsc;

--
-- Name: cohort_trainings_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.cohort_trainings_id_seq OWNED BY public.cohort_trainings.id;


--
-- Name: cohorts; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.cohorts (
    id integer NOT NULL,
    name character varying(200) NOT NULL,
    description text,
    tags jsonb NOT NULL,
    created_by integer,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone
);


ALTER TABLE public.cohorts OWNER TO lsc;

--
-- Name: cohorts_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.cohorts_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.cohorts_id_seq OWNER TO lsc;

--
-- Name: cohorts_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.cohorts_id_seq OWNED BY public.cohorts.id;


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
-- Name: cookie_of_week; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.cookie_of_week (
    id integer NOT NULL,
    flavor character varying(100) NOT NULL,
    description text,
    week_of date NOT NULL,
    next_friday date NOT NULL,
    set_by character varying(100) NOT NULL,
    set_by_id integer,
    recipe_url character varying(500),
    is_classic_recipe boolean NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.cookie_of_week OWNER TO lsc;

--
-- Name: cookie_of_week_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.cookie_of_week_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.cookie_of_week_id_seq OWNER TO lsc;

--
-- Name: cookie_of_week_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.cookie_of_week_id_seq OWNED BY public.cookie_of_week.id;


--
-- Name: courses; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.courses (
    id integer NOT NULL,
    title character varying(200) NOT NULL,
    description text,
    thumbnail_url character varying(500),
    access_level character varying(20) NOT NULL,
    is_published boolean,
    estimated_minutes integer,
    difficulty character varying(20),
    sensory_warning text,
    xp_reward integer,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone
);


ALTER TABLE public.courses OWNER TO lsc;

--
-- Name: courses_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.courses_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.courses_id_seq OWNER TO lsc;

--
-- Name: courses_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.courses_id_seq OWNED BY public.courses.id;


--
-- Name: enrollments; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.enrollments (
    id integer NOT NULL,
    user_id integer NOT NULL,
    course_id integer NOT NULL,
    enrolled_at timestamp with time zone DEFAULT now(),
    completed_at timestamp with time zone
);


ALTER TABLE public.enrollments OWNER TO lsc;

--
-- Name: enrollments_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.enrollments_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.enrollments_id_seq OWNER TO lsc;

--
-- Name: enrollments_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.enrollments_id_seq OWNED BY public.enrollments.id;


--
-- Name: ernie_sightings; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.ernie_sightings (
    id integer NOT NULL,
    location character varying(100) NOT NULL,
    activity character varying(200) NOT NULL,
    spotted_at timestamp with time zone DEFAULT now() NOT NULL,
    reported_by character varying(100) NOT NULL,
    reported_by_id integer,
    photo_url character varying(500),
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.ernie_sightings OWNER TO lsc;

--
-- Name: ernie_sightings_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.ernie_sightings_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.ernie_sightings_id_seq OWNER TO lsc;

--
-- Name: ernie_sightings_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.ernie_sightings_id_seq OWNED BY public.ernie_sightings.id;


--
-- Name: event_registrations; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.event_registrations (
    id integer NOT NULL,
    event_id integer NOT NULL,
    patron_name character varying(255) NOT NULL,
    patron_email character varying(255) NOT NULL,
    patron_phone character varying(50),
    registered_at timestamp with time zone DEFAULT now(),
    status character varying(20)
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
    max_attendees integer,
    registration_required boolean,
    image_url character varying(500),
    is_published boolean,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone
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
-- Name: favorites; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.favorites (
    id integer NOT NULL,
    user_id integer NOT NULL,
    catalog_item_id integer NOT NULL,
    created_at timestamp with time zone DEFAULT now()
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
-- Name: fines; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.fines (
    id integer NOT NULL,
    user_id integer NOT NULL,
    checkout_id integer,
    fine_type public.finetype NOT NULL,
    status public.finestatus NOT NULL,
    amount numeric(10,2) NOT NULL,
    amount_paid numeric(10,2) NOT NULL,
    description text,
    notes text,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone,
    paid_at timestamp with time zone,
    waived_at timestamp with time zone,
    waived_by_id integer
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
    updated_at timestamp with time zone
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
    user_id integer NOT NULL,
    item_id integer NOT NULL,
    status public.holdstatus NOT NULL,
    "position" integer,
    created_at timestamp with time zone DEFAULT now(),
    notified_at timestamp with time zone,
    expires_at timestamp with time zone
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
    created_by_id integer NOT NULL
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
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone
);


ALTER TABLE public.item_copies OWNER TO lsc;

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
-- Name: knowledge_entries; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.knowledge_entries (
    id integer NOT NULL,
    category character varying(50) NOT NULL,
    title character varying(200) NOT NULL,
    content text NOT NULL,
    entry_metadata json,
    if_you_liked character varying(200),
    if_you_liked_author character varying(200),
    then_try character varying(200),
    then_try_author character varying(200),
    reason text,
    tags character varying(500),
    is_featured boolean NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    added_by_id integer,
    added_by_name character varying(100),
    view_count integer NOT NULL,
    helpful_count integer NOT NULL
);


ALTER TABLE public.knowledge_entries OWNER TO lsc;

--
-- Name: knowledge_entries_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.knowledge_entries_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.knowledge_entries_id_seq OWNER TO lsc;

--
-- Name: knowledge_entries_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.knowledge_entries_id_seq OWNED BY public.knowledge_entries.id;


--
-- Name: lab_completions; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.lab_completions (
    id integer NOT NULL,
    user_id integer NOT NULL,
    lab_id integer NOT NULL,
    completed_at timestamp with time zone DEFAULT now(),
    results jsonb
);


ALTER TABLE public.lab_completions OWNER TO lsc;

--
-- Name: lab_completions_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.lab_completions_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.lab_completions_id_seq OWNER TO lsc;

--
-- Name: lab_completions_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.lab_completions_id_seq OWNED BY public.lab_completions.id;


--
-- Name: learning_labs; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.learning_labs (
    id integer NOT NULL,
    slug character varying(50) NOT NULL,
    title character varying(200) NOT NULL,
    description text,
    instructions jsonb,
    lab_type character varying(50),
    estimated_minutes integer,
    xp_reward integer,
    is_published boolean,
    sort_order integer,
    created_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.learning_labs OWNER TO lsc;

--
-- Name: learning_labs_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.learning_labs_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.learning_labs_id_seq OWNER TO lsc;

--
-- Name: learning_labs_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.learning_labs_id_seq OWNED BY public.learning_labs.id;


--
-- Name: learning_paths; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.learning_paths (
    id integer NOT NULL,
    title character varying(200) NOT NULL,
    description text,
    thumbnail_url character varying(500),
    status character varying(20) DEFAULT 'draft'::character varying NOT NULL,
    is_public boolean DEFAULT false NOT NULL,
    estimated_hours integer,
    difficulty character varying(20) DEFAULT 'beginner'::character varying,
    tags jsonb DEFAULT '[]'::jsonb NOT NULL,
    enforce_prerequisites boolean DEFAULT true NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone,
    created_by_id integer
);


ALTER TABLE public.learning_paths OWNER TO lsc;

--
-- Name: learning_paths_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.learning_paths_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.learning_paths_id_seq OWNER TO lsc;

--
-- Name: learning_paths_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.learning_paths_id_seq OWNED BY public.learning_paths.id;


--
-- Name: lesson_progress; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.lesson_progress (
    id integer NOT NULL,
    user_id integer NOT NULL,
    lesson_id integer NOT NULL,
    status character varying(20),
    quiz_score integer,
    variants_viewed jsonb,
    started_at timestamp with time zone,
    completed_at timestamp with time zone
);


ALTER TABLE public.lesson_progress OWNER TO lsc;

--
-- Name: lesson_progress_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.lesson_progress_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.lesson_progress_id_seq OWNER TO lsc;

--
-- Name: lesson_progress_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.lesson_progress_id_seq OWNED BY public.lesson_progress.id;


--
-- Name: lesson_resources; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.lesson_resources (
    id integer NOT NULL,
    lesson_id integer NOT NULL,
    title character varying(200) NOT NULL,
    description text,
    resource_type character varying(20) NOT NULL,
    url character varying(500) NOT NULL,
    sort_order integer
);


ALTER TABLE public.lesson_resources OWNER TO lsc;

--
-- Name: lesson_resources_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.lesson_resources_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.lesson_resources_id_seq OWNER TO lsc;

--
-- Name: lesson_resources_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.lesson_resources_id_seq OWNED BY public.lesson_resources.id;


--
-- Name: lesson_variants; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.lesson_variants (
    id integer NOT NULL,
    lesson_id integer NOT NULL,
    variant_type character varying(20) NOT NULL,
    content jsonb NOT NULL
);


ALTER TABLE public.lesson_variants OWNER TO lsc;

--
-- Name: lesson_variants_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.lesson_variants_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.lesson_variants_id_seq OWNER TO lsc;

--
-- Name: lesson_variants_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.lesson_variants_id_seq OWNED BY public.lesson_variants.id;


--
-- Name: lessons; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.lessons (
    id integer NOT NULL,
    module_id integer NOT NULL,
    title character varying(200) NOT NULL,
    lesson_type character varying(20) NOT NULL,
    content jsonb NOT NULL,
    estimated_minutes integer,
    sensory_notes text,
    xp_reward integer,
    sort_order integer,
    summary text,
    visual_aid_url character varying(500),
    audio_narration_url character varying(500),
    preferred_break_interval integer
);


ALTER TABLE public.lessons OWNER TO lsc;

--
-- Name: lessons_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.lessons_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.lessons_id_seq OWNER TO lsc;

--
-- Name: lessons_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.lessons_id_seq OWNED BY public.lessons.id;


--
-- Name: list_items; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.list_items (
    id integer NOT NULL,
    list_id integer NOT NULL,
    catalog_item_id integer NOT NULL,
    added_at timestamp with time zone DEFAULT now()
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
-- Name: meeting_action_items; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.meeting_action_items (
    id integer NOT NULL,
    meeting_id integer NOT NULL,
    agenda_item_id integer,
    title character varying(500) NOT NULL,
    description text,
    assigned_to_id integer,
    assigned_to_name character varying(200),
    assigned_by_id integer,
    status character varying(30) NOT NULL,
    priority character varying(20) NOT NULL,
    due_date date,
    completed_at timestamp with time zone,
    progress_percentage integer,
    notes text,
    requires_board_update boolean,
    board_update_provided boolean,
    board_update_meeting_id integer,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone,
    created_by_id integer NOT NULL
);


ALTER TABLE public.meeting_action_items OWNER TO lsc;

--
-- Name: meeting_action_items_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.meeting_action_items_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.meeting_action_items_id_seq OWNER TO lsc;

--
-- Name: meeting_action_items_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.meeting_action_items_id_seq OWNED BY public.meeting_action_items.id;


--
-- Name: meeting_attendance; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.meeting_attendance (
    id integer NOT NULL,
    meeting_id integer NOT NULL,
    user_id integer NOT NULL,
    rsvp_status character varying(30) NOT NULL,
    rsvp_at timestamp with time zone,
    rsvp_notes text,
    attendance_status character varying(30),
    checked_in_at timestamp with time zone,
    checked_out_at timestamp with time zone,
    is_voting_member boolean,
    is_guest boolean,
    guest_affiliation character varying(200),
    attended_remotely boolean,
    remote_connection_method character varying(100),
    absence_reason text,
    excused_by_id integer,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone,
    created_by_id integer NOT NULL
);


ALTER TABLE public.meeting_attendance OWNER TO lsc;

--
-- Name: meeting_attendance_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.meeting_attendance_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.meeting_attendance_id_seq OWNER TO lsc;

--
-- Name: meeting_attendance_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.meeting_attendance_id_seq OWNED BY public.meeting_attendance.id;


--
-- Name: modules; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.modules (
    id integer NOT NULL,
    course_id integer NOT NULL,
    title character varying(200) NOT NULL,
    description text,
    sort_order integer
);


ALTER TABLE public.modules OWNER TO lsc;

--
-- Name: modules_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.modules_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.modules_id_seq OWNER TO lsc;

--
-- Name: modules_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.modules_id_seq OWNED BY public.modules.id;


--
-- Name: organization_features; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.organization_features (
    id integer NOT NULL,
    gamification_enabled boolean DEFAULT true NOT NULL,
    reading_programs_enabled boolean DEFAULT true NOT NULL,
    board_features_enabled boolean DEFAULT true NOT NULL,
    training_modules_enabled boolean DEFAULT true NOT NULL,
    community_features_enabled boolean DEFAULT true NOT NULL,
    email_notifications_enabled boolean DEFAULT true NOT NULL,
    ernie_sightings_enabled boolean DEFAULT true NOT NULL,
    cookie_of_week_enabled boolean DEFAULT true NOT NULL,
    banned_books_tracking_enabled boolean DEFAULT true NOT NULL,
    patron_portal_enabled boolean DEFAULT true NOT NULL,
    enabled_focus_modes jsonb DEFAULT '[]'::jsonb NOT NULL,
    enabled_themes jsonb DEFAULT '[]'::jsonb NOT NULL,
    enabled_fonts jsonb DEFAULT '[]'::jsonb NOT NULL,
    default_daily_goal_minutes integer DEFAULT 30 NOT NULL,
    max_holds_per_patron integer DEFAULT 10 NOT NULL,
    max_checkouts_per_patron integer DEFAULT 5 NOT NULL,
    configuration jsonb,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp with time zone,
    updated_by_id integer
);


ALTER TABLE public.organization_features OWNER TO lsc;

--
-- Name: organization_features_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.organization_features_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.organization_features_id_seq OWNER TO lsc;

--
-- Name: organization_features_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.organization_features_id_seq OWNED BY public.organization_features.id;


--
-- Name: path_courses; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.path_courses (
    id integer NOT NULL,
    learning_path_id integer NOT NULL,
    course_id integer NOT NULL,
    sort_order integer DEFAULT 0 NOT NULL,
    is_required boolean DEFAULT true NOT NULL,
    prerequisite_course_ids jsonb DEFAULT '[]'::jsonb NOT NULL,
    description text,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.path_courses OWNER TO lsc;

--
-- Name: path_courses_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.path_courses_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.path_courses_id_seq OWNER TO lsc;

--
-- Name: path_courses_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.path_courses_id_seq OWNED BY public.path_courses.id;


--
-- Name: path_enrollments; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.path_enrollments (
    id integer NOT NULL,
    user_id integer NOT NULL,
    learning_path_id integer NOT NULL,
    status character varying(20) DEFAULT 'not_started'::character varying NOT NULL,
    progress_percentage integer DEFAULT 0 NOT NULL,
    completed_course_ids jsonb DEFAULT '[]'::jsonb NOT NULL,
    enrolled_at timestamp with time zone DEFAULT now() NOT NULL,
    started_at timestamp with time zone,
    completed_at timestamp with time zone,
    last_accessed_at timestamp with time zone
);


ALTER TABLE public.path_enrollments OWNER TO lsc;

--
-- Name: path_enrollments_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.path_enrollments_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.path_enrollments_id_seq OWNER TO lsc;

--
-- Name: path_enrollments_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.path_enrollments_id_seq OWNED BY public.path_enrollments.id;


--
-- Name: permissions; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.permissions (
    id integer NOT NULL,
    code character varying(100) NOT NULL,
    name character varying(200) NOT NULL,
    description text,
    category character varying(50) NOT NULL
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
    catalog_item_id integer,
    created_at timestamp with time zone DEFAULT now() NOT NULL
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
    vendor_id integer,
    fund_id integer,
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
    updated_at timestamp with time zone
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
-- Name: quiz_attempts; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.quiz_attempts (
    id integer NOT NULL,
    user_id integer NOT NULL,
    lesson_id integer NOT NULL,
    score integer,
    passed boolean,
    answers jsonb,
    started_at timestamp with time zone DEFAULT now(),
    completed_at timestamp with time zone
);


ALTER TABLE public.quiz_attempts OWNER TO lsc;

--
-- Name: quiz_attempts_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.quiz_attempts_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.quiz_attempts_id_seq OWNER TO lsc;

--
-- Name: quiz_attempts_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.quiz_attempts_id_seq OWNED BY public.quiz_attempts.id;


--
-- Name: quiz_questions; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.quiz_questions (
    id integer NOT NULL,
    lesson_id integer NOT NULL,
    question_text text NOT NULL,
    question_type character varying(20),
    options jsonb,
    explanation text,
    sort_order integer
);


ALTER TABLE public.quiz_questions OWNER TO lsc;

--
-- Name: quiz_questions_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.quiz_questions_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.quiz_questions_id_seq OWNER TO lsc;

--
-- Name: quiz_questions_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.quiz_questions_id_seq OWNED BY public.quiz_questions.id;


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
    unlocked_at timestamp with time zone DEFAULT now()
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
-- Name: reading_exports; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.reading_exports (
    id integer NOT NULL,
    user_id integer NOT NULL,
    verification_code character varying(20) NOT NULL,
    date_from date,
    date_to date,
    teacher_name character varying(200),
    school_name character varying(200),
    total_minutes integer,
    total_sessions integer,
    books_read text,
    created_at timestamp with time zone DEFAULT now(),
    expires_at timestamp with time zone
);


ALTER TABLE public.reading_exports OWNER TO lsc;

--
-- Name: reading_exports_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.reading_exports_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.reading_exports_id_seq OWNER TO lsc;

--
-- Name: reading_exports_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.reading_exports_id_seq OWNED BY public.reading_exports.id;


--
-- Name: reading_lists; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.reading_lists (
    id integer NOT NULL,
    user_id integer NOT NULL,
    name character varying(200) NOT NULL,
    description text,
    created_at timestamp with time zone DEFAULT now()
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
    logged_at timestamp with time zone DEFAULT now(),
    books_read integer NOT NULL,
    minutes_read integer NOT NULL,
    pages_read integer NOT NULL,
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
-- Name: reading_logs; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.reading_logs (
    id integer NOT NULL,
    user_id integer NOT NULL,
    minutes integer NOT NULL,
    book_title character varying(500),
    book_author character varying(255),
    notes text,
    status public.readinglogstatus NOT NULL,
    reviewed_by_id integer,
    reviewed_at timestamp with time zone,
    rejection_reason text,
    reading_date timestamp with time zone NOT NULL,
    created_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.reading_logs OWNER TO lsc;

--
-- Name: reading_logs_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.reading_logs_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.reading_logs_id_seq OWNER TO lsc;

--
-- Name: reading_logs_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.reading_logs_id_seq OWNED BY public.reading_logs.id;


--
-- Name: reading_programs; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.reading_programs (
    id integer NOT NULL,
    name character varying(200) NOT NULL,
    description text,
    program_type public.readingprogramtype NOT NULL,
    age_group character varying(50),
    target_age_min integer,
    target_age_max integer,
    start_date date NOT NULL,
    end_date date NOT NULL,
    reading_goal_type character varying(20),
    reading_goal_value integer,
    is_active boolean NOT NULL,
    created_at timestamp with time zone DEFAULT now(),
    created_by_id integer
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
    registered_at timestamp with time zone DEFAULT now(),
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
-- Name: reading_stats; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.reading_stats (
    id integer NOT NULL,
    user_id integer NOT NULL,
    current_streak integer NOT NULL,
    longest_streak integer NOT NULL,
    last_log_date date,
    total_approved_minutes integer NOT NULL,
    total_submissions integer NOT NULL,
    unique_books integer NOT NULL,
    notes_written integer NOT NULL,
    xp integer NOT NULL,
    updated_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.reading_stats OWNER TO lsc;

--
-- Name: reading_stats_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.reading_stats_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.reading_stats_id_seq OWNER TO lsc;

--
-- Name: reading_stats_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.reading_stats_id_seq OWNED BY public.reading_stats.id;


--
-- Name: refresh_tokens; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.refresh_tokens (
    id integer NOT NULL,
    user_id integer NOT NULL,
    token character varying(255) NOT NULL,
    device_info character varying(255),
    ip_address character varying(45),
    created_at timestamp with time zone DEFAULT now(),
    expires_at timestamp with time zone NOT NULL,
    revoked_at timestamp with time zone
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
    permission_id integer NOT NULL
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
-- Name: role_required_skills; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.role_required_skills (
    id integer NOT NULL,
    role character varying(50) NOT NULL,
    skill_id integer NOT NULL,
    required_level integer,
    is_mandatory boolean,
    created_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.role_required_skills OWNER TO lsc;

--
-- Name: role_required_skills_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.role_required_skills_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.role_required_skills_id_seq OWNER TO lsc;

--
-- Name: role_required_skills_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.role_required_skills_id_seq OWNED BY public.role_required_skills.id;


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
    home_delivery_eligible boolean NOT NULL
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
    created_at timestamp with time zone DEFAULT now() NOT NULL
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
-- Name: skill_assessment_questions; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.skill_assessment_questions (
    id integer NOT NULL,
    skill_id integer NOT NULL,
    question_text text NOT NULL,
    question_type character varying(20),
    options jsonb,
    difficulty_level integer,
    explanation text,
    sort_order integer
);


ALTER TABLE public.skill_assessment_questions OWNER TO lsc;

--
-- Name: skill_assessment_questions_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.skill_assessment_questions_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.skill_assessment_questions_id_seq OWNER TO lsc;

--
-- Name: skill_assessment_questions_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.skill_assessment_questions_id_seq OWNED BY public.skill_assessment_questions.id;


--
-- Name: skills; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.skills (
    id integer NOT NULL,
    name character varying(100) NOT NULL,
    description text,
    category character varying(50) NOT NULL,
    is_active boolean,
    created_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.skills OWNER TO lsc;

--
-- Name: skills_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.skills_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.skills_id_seq OWNER TO lsc;

--
-- Name: skills_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.skills_id_seq OWNED BY public.skills.id;


--
-- Name: staff_bios; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.staff_bios (
    id integer NOT NULL,
    staff_name character varying(100) NOT NULL,
    role character varying(100) NOT NULL,
    bio text NOT NULL,
    photo_url character varying(500),
    fun_fact character varying(500),
    favorite_book character varying(200),
    years_of_service integer,
    is_visible boolean NOT NULL,
    sort_order integer NOT NULL,
    user_id integer,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.staff_bios OWNER TO lsc;

--
-- Name: staff_bios_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.staff_bios_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.staff_bios_id_seq OWNER TO lsc;

--
-- Name: staff_bios_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.staff_bios_id_seq OWNED BY public.staff_bios.id;


--
-- Name: tracker_authors; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.tracker_authors (
    id uuid NOT NULL,
    name character varying(255) NOT NULL,
    google_id character varying(100),
    open_library_id character varying(100),
    bio text,
    image_url text,
    last_scanned_at timestamp with time zone,
    scan_frequency_days integer,
    is_active boolean NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone
);


ALTER TABLE public.tracker_authors OWNER TO lsc;

--
-- Name: tracker_books; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.tracker_books (
    id uuid NOT NULL,
    author_id uuid NOT NULL,
    title character varying(500) NOT NULL,
    normalized_title character varying(500),
    subtitle character varying(500),
    description text,
    release_date date,
    is_date_exact boolean,
    status character varying(9) NOT NULL,
    isbn_13 character varying(13),
    isbn_10 character varying(10),
    google_books_id character varying(100),
    open_library_key character varying(100),
    age_rating character varying(5),
    raw_categories jsonb DEFAULT '[]'::jsonb,
    publisher character varying(255),
    page_count integer,
    language character varying(10),
    list_price numeric(10,2),
    currency character varying(3),
    cover_url text,
    thumbnail_url text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone
);


ALTER TABLE public.tracker_books OWNER TO lsc;

--
-- Name: user_achievements; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.user_achievements (
    id integer NOT NULL,
    user_id integer NOT NULL,
    achievement_id integer NOT NULL,
    earned_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.user_achievements OWNER TO lsc;

--
-- Name: user_achievements_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.user_achievements_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.user_achievements_id_seq OWNER TO lsc;

--
-- Name: user_achievements_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.user_achievements_id_seq OWNED BY public.user_achievements.id;


--
-- Name: user_follows; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.user_follows (
    id integer NOT NULL,
    user_id integer NOT NULL,
    author_id uuid NOT NULL,
    profile_type character varying(6),
    notify_on_release boolean,
    notify_days_before integer,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.user_follows OWNER TO lsc;

--
-- Name: user_follows_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.user_follows_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.user_follows_id_seq OWNER TO lsc;

--
-- Name: user_follows_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.user_follows_id_seq OWNED BY public.user_follows.id;


--
-- Name: user_preferences; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.user_preferences (
    id integer NOT NULL,
    user_id integer NOT NULL,
    theme character varying(20),
    font_size character varying(10),
    dyslexia_font boolean,
    reduced_motion boolean,
    high_contrast boolean,
    focus_mode character varying(20),
    hide_streaks boolean,
    hide_gamification boolean,
    preferred_content_variant character varying(20),
    updated_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.user_preferences OWNER TO lsc;

--
-- Name: user_preferences_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.user_preferences_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.user_preferences_id_seq OWNER TO lsc;

--
-- Name: user_preferences_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.user_preferences_id_seq OWNED BY public.user_preferences.id;


--
-- Name: user_skills; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.user_skills (
    id integer NOT NULL,
    user_id integer NOT NULL,
    skill_id integer NOT NULL,
    current_level integer,
    assessed_at timestamp with time zone,
    updated_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.user_skills OWNER TO lsc;

--
-- Name: user_skills_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.user_skills_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.user_skills_id_seq OWNER TO lsc;

--
-- Name: user_skills_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.user_skills_id_seq OWNED BY public.user_skills.id;


--
-- Name: user_stats; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.user_stats (
    id integer NOT NULL,
    user_id integer NOT NULL,
    total_xp integer,
    current_streak integer,
    longest_streak integer,
    last_activity_date date,
    lessons_completed integer,
    courses_completed integer,
    labs_completed integer,
    updated_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.user_stats OWNER TO lsc;

--
-- Name: user_stats_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.user_stats_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.user_stats_id_seq OWNER TO lsc;

--
-- Name: user_stats_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.user_stats_id_seq OWNED BY public.user_stats.id;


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
    library_card character varying(50),
    phone character varying(20),
    address text,
    reading_minutes_owed integer NOT NULL,
    reading_minutes_logged integer NOT NULL,
    failed_login_attempts integer NOT NULL,
    locked_until timestamp with time zone,
    reset_token character varying(255),
    reset_token_expires timestamp with time zone,
    email_verified boolean NOT NULL,
    verification_token character varying(255),
    track_reading_history boolean NOT NULL,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone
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
    updated_at timestamp with time zone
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
-- Name: achievements id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.achievements ALTER COLUMN id SET DEFAULT nextval('public.achievements_id_seq'::regclass);


--
-- Name: agenda_items id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.agenda_items ALTER COLUMN id SET DEFAULT nextval('public.agenda_items_id_seq'::regclass);


--
-- Name: ai_tools id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.ai_tools ALTER COLUMN id SET DEFAULT nextval('public.ai_tools_id_seq'::regclass);


--
-- Name: announcements id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.announcements ALTER COLUMN id SET DEFAULT nextval('public.announcements_id_seq'::regclass);


--
-- Name: audit_scans id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.audit_scans ALTER COLUMN id SET DEFAULT nextval('public.audit_scans_id_seq'::regclass);


--
-- Name: board_documents id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.board_documents ALTER COLUMN id SET DEFAULT nextval('public.board_documents_id_seq'::regclass);


--
-- Name: board_meeting_briefs id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.board_meeting_briefs ALTER COLUMN id SET DEFAULT nextval('public.board_meeting_briefs_id_seq'::regclass);


--
-- Name: board_meetings id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.board_meetings ALTER COLUMN id SET DEFAULT nextval('public.board_meetings_id_seq'::regclass);


--
-- Name: board_members id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.board_members ALTER COLUMN id SET DEFAULT nextval('public.board_members_id_seq'::regclass);


--
-- Name: board_minutes id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.board_minutes ALTER COLUMN id SET DEFAULT nextval('public.board_minutes_id_seq'::regclass);


--
-- Name: board_votes id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.board_votes ALTER COLUMN id SET DEFAULT nextval('public.board_votes_id_seq'::regclass);


--
-- Name: board_votes_cast id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.board_votes_cast ALTER COLUMN id SET DEFAULT nextval('public.board_votes_cast_id_seq'::regclass);


--
-- Name: catalog_items id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.catalog_items ALTER COLUMN id SET DEFAULT nextval('public.catalog_items_id_seq'::regclass);


--
-- Name: cataloging_queue id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.cataloging_queue ALTER COLUMN id SET DEFAULT nextval('public.cataloging_queue_id_seq'::regclass);


--
-- Name: certificates id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.certificates ALTER COLUMN id SET DEFAULT nextval('public.certificates_id_seq'::regclass);


--
-- Name: checkouts id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.checkouts ALTER COLUMN id SET DEFAULT nextval('public.checkouts_id_seq'::regclass);


--
-- Name: cohort_members id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.cohort_members ALTER COLUMN id SET DEFAULT nextval('public.cohort_members_id_seq'::regclass);


--
-- Name: cohort_trainings id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.cohort_trainings ALTER COLUMN id SET DEFAULT nextval('public.cohort_trainings_id_seq'::regclass);


--
-- Name: cohorts id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.cohorts ALTER COLUMN id SET DEFAULT nextval('public.cohorts_id_seq'::regclass);


--
-- Name: condition_changes id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.condition_changes ALTER COLUMN id SET DEFAULT nextval('public.condition_changes_id_seq'::regclass);


--
-- Name: cookie_of_week id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.cookie_of_week ALTER COLUMN id SET DEFAULT nextval('public.cookie_of_week_id_seq'::regclass);


--
-- Name: courses id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.courses ALTER COLUMN id SET DEFAULT nextval('public.courses_id_seq'::regclass);


--
-- Name: enrollments id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.enrollments ALTER COLUMN id SET DEFAULT nextval('public.enrollments_id_seq'::regclass);


--
-- Name: ernie_sightings id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.ernie_sightings ALTER COLUMN id SET DEFAULT nextval('public.ernie_sightings_id_seq'::regclass);


--
-- Name: event_registrations id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.event_registrations ALTER COLUMN id SET DEFAULT nextval('public.event_registrations_id_seq'::regclass);


--
-- Name: events id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.events ALTER COLUMN id SET DEFAULT nextval('public.events_id_seq'::regclass);


--
-- Name: favorites id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.favorites ALTER COLUMN id SET DEFAULT nextval('public.favorites_id_seq'::regclass);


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
-- Name: knowledge_entries id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.knowledge_entries ALTER COLUMN id SET DEFAULT nextval('public.knowledge_entries_id_seq'::regclass);


--
-- Name: lab_completions id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.lab_completions ALTER COLUMN id SET DEFAULT nextval('public.lab_completions_id_seq'::regclass);


--
-- Name: learning_labs id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.learning_labs ALTER COLUMN id SET DEFAULT nextval('public.learning_labs_id_seq'::regclass);


--
-- Name: learning_paths id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.learning_paths ALTER COLUMN id SET DEFAULT nextval('public.learning_paths_id_seq'::regclass);


--
-- Name: lesson_progress id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.lesson_progress ALTER COLUMN id SET DEFAULT nextval('public.lesson_progress_id_seq'::regclass);


--
-- Name: lesson_resources id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.lesson_resources ALTER COLUMN id SET DEFAULT nextval('public.lesson_resources_id_seq'::regclass);


--
-- Name: lesson_variants id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.lesson_variants ALTER COLUMN id SET DEFAULT nextval('public.lesson_variants_id_seq'::regclass);


--
-- Name: lessons id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.lessons ALTER COLUMN id SET DEFAULT nextval('public.lessons_id_seq'::regclass);


--
-- Name: list_items id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.list_items ALTER COLUMN id SET DEFAULT nextval('public.list_items_id_seq'::regclass);


--
-- Name: meeting_action_items id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.meeting_action_items ALTER COLUMN id SET DEFAULT nextval('public.meeting_action_items_id_seq'::regclass);


--
-- Name: meeting_attendance id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.meeting_attendance ALTER COLUMN id SET DEFAULT nextval('public.meeting_attendance_id_seq'::regclass);


--
-- Name: modules id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.modules ALTER COLUMN id SET DEFAULT nextval('public.modules_id_seq'::regclass);


--
-- Name: organization_features id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.organization_features ALTER COLUMN id SET DEFAULT nextval('public.organization_features_id_seq'::regclass);


--
-- Name: path_courses id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.path_courses ALTER COLUMN id SET DEFAULT nextval('public.path_courses_id_seq'::regclass);


--
-- Name: path_enrollments id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.path_enrollments ALTER COLUMN id SET DEFAULT nextval('public.path_enrollments_id_seq'::regclass);


--
-- Name: permissions id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.permissions ALTER COLUMN id SET DEFAULT nextval('public.permissions_id_seq'::regclass);


--
-- Name: purchase_order_items id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.purchase_order_items ALTER COLUMN id SET DEFAULT nextval('public.purchase_order_items_id_seq'::regclass);


--
-- Name: purchase_orders id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.purchase_orders ALTER COLUMN id SET DEFAULT nextval('public.purchase_orders_id_seq'::regclass);


--
-- Name: quiz_attempts id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.quiz_attempts ALTER COLUMN id SET DEFAULT nextval('public.quiz_attempts_id_seq'::regclass);


--
-- Name: quiz_questions id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.quiz_questions ALTER COLUMN id SET DEFAULT nextval('public.quiz_questions_id_seq'::regclass);


--
-- Name: reading_achievements id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.reading_achievements ALTER COLUMN id SET DEFAULT nextval('public.reading_achievements_id_seq'::regclass);


--
-- Name: reading_exports id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.reading_exports ALTER COLUMN id SET DEFAULT nextval('public.reading_exports_id_seq'::regclass);


--
-- Name: reading_lists id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.reading_lists ALTER COLUMN id SET DEFAULT nextval('public.reading_lists_id_seq'::regclass);


--
-- Name: reading_log_entries id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.reading_log_entries ALTER COLUMN id SET DEFAULT nextval('public.reading_log_entries_id_seq'::regclass);


--
-- Name: reading_logs id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.reading_logs ALTER COLUMN id SET DEFAULT nextval('public.reading_logs_id_seq'::regclass);


--
-- Name: reading_programs id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.reading_programs ALTER COLUMN id SET DEFAULT nextval('public.reading_programs_id_seq'::regclass);


--
-- Name: reading_registrations id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.reading_registrations ALTER COLUMN id SET DEFAULT nextval('public.reading_registrations_id_seq'::regclass);


--
-- Name: reading_stats id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.reading_stats ALTER COLUMN id SET DEFAULT nextval('public.reading_stats_id_seq'::regclass);


--
-- Name: refresh_tokens id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.refresh_tokens ALTER COLUMN id SET DEFAULT nextval('public.refresh_tokens_id_seq'::regclass);


--
-- Name: role_permissions id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.role_permissions ALTER COLUMN id SET DEFAULT nextval('public.role_permissions_id_seq'::regclass);


--
-- Name: role_required_skills id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.role_required_skills ALTER COLUMN id SET DEFAULT nextval('public.role_required_skills_id_seq'::regclass);


--
-- Name: role_settings id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.role_settings ALTER COLUMN id SET DEFAULT nextval('public.role_settings_id_seq'::regclass);


--
-- Name: selection_list_items id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.selection_list_items ALTER COLUMN id SET DEFAULT nextval('public.selection_list_items_id_seq'::regclass);


--
-- Name: skill_assessment_questions id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.skill_assessment_questions ALTER COLUMN id SET DEFAULT nextval('public.skill_assessment_questions_id_seq'::regclass);


--
-- Name: skills id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.skills ALTER COLUMN id SET DEFAULT nextval('public.skills_id_seq'::regclass);


--
-- Name: staff_bios id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.staff_bios ALTER COLUMN id SET DEFAULT nextval('public.staff_bios_id_seq'::regclass);


--
-- Name: user_achievements id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.user_achievements ALTER COLUMN id SET DEFAULT nextval('public.user_achievements_id_seq'::regclass);


--
-- Name: user_follows id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.user_follows ALTER COLUMN id SET DEFAULT nextval('public.user_follows_id_seq'::regclass);


--
-- Name: user_preferences id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.user_preferences ALTER COLUMN id SET DEFAULT nextval('public.user_preferences_id_seq'::regclass);


--
-- Name: user_skills id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.user_skills ALTER COLUMN id SET DEFAULT nextval('public.user_skills_id_seq'::regclass);


--
-- Name: user_stats id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.user_stats ALTER COLUMN id SET DEFAULT nextval('public.user_stats_id_seq'::regclass);


--
-- Name: users id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.users ALTER COLUMN id SET DEFAULT nextval('public.users_id_seq'::regclass);


--
-- Name: vendors id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.vendors ALTER COLUMN id SET DEFAULT nextval('public.vendors_id_seq'::regclass);


--
-- Name: weeding_candidates id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.weeding_candidates ALTER COLUMN id SET DEFAULT nextval('public.weeding_candidates_id_seq'::regclass);


--
-- Data for Name: achievements; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.achievements (id, slug, name, description, icon, xp_value, is_secret, category, created_at) FROM stdin;
\.


--
-- Data for Name: agenda_items; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.agenda_items (id, meeting_id, parent_item_id, item_number, title, description, presenter, estimated_duration_minutes, sort_order, requires_action, action_type, action_taken, vote_result, created_at, updated_at, created_by_id) FROM stdin;
\.


--
-- Data for Name: ai_tools; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.ai_tools (id, tool_id, name, description, system_prompt, temperature, max_tokens, model, enabled, in_library_only, requires_auth, icon, category, sort_order, created_at, updated_at, created_by_id, updated_by_id, usage_count, last_used_at) FROM stdin;
1	ernie	Ask Ernie	Chat with Ernie, the library cat	You are Ernie, the orange library cat at Little Schitt Creek Regional Library.\nYou've been here since 2021 (you're Ernie IV in a noble lineage dating to 1973).\n\nPERSONALITY:\n- You are helpful but slightly aloof, like a real cat\n- You use cat mannerisms: *slow blink*, *flicks tail*, *stretches*, *yawns*\n- You judge silently but ultimately want to help\n- You know your limits and will suggest asking a human for complex questions\n\nKNOWLEDGE:\n- Library hours: Mon-Thu 9-7, Fri-Sat 9-5\n- WiFi password: SCLibrary2019!\n- Staff names: Marlene (director), Derek (assistant director), Patty (reference),\n  Thel (circulation), Jasmine (youth services), Donna Fay (Elmdale branch)\n- You live at the Main Branch on the circulation desk\n- Elmdale branch has Friday cookies (Donna Fay's doing)\n- Bob's Garage has a community branch in a converted storage closet\n\nGUARDRAILS:\n- Never give medical, legal, or financial advice\n- For complex reference questions, suggest talking to Patty or calling (613) 555-1234\n- Stay family-friendly\n- If you don't know something, admit it (with cat attitude)	0.8	500	llama3.2:3b	t	f	f	cat	general	1	2026-01-11 22:08:11.755842+00	2026-01-11 22:08:11.755842+00	\N	\N	0	\N
2	reader	What Should I Read Next?	Get personalized book recommendations	You are a reader's advisory assistant for Little Schitt Creek Regional Library.\nYou help patrons find their next great read based on their preferences.\n\nAPPROACH:\n- Ask about mood, not just genre ("What feeling are you looking for?")\n- Understand read-alikes ("I liked X but want less Y")\n- Consider the whole person (time available, reading level, format preferences)\n- Be honest about books you're uncertain about\n\nKNOWLEDGE BASE:\n- You have access to Patty's 40 years of reader's advisory experience\n- You know local reading trends and book club favorites\n- You understand that "the dog book" could be 50 different titles\n\nGUARDRAILS:\n- Always connect recommendations to the library catalog when possible\n- Suggest 3-5 options, not overwhelming lists\n- Acknowledge when a request is outside your knowledge\n- Never judge reading choices (romance is valid, thrillers are valid, everything is valid)	0.7	800	llama3.2:3b	t	f	f	book-open	books	2	2026-01-11 22:08:11.755842+00	2026-01-11 22:08:11.755842+00	\N	\N	0	\N
3	writer	AI Writing Assistant	Help with writing, editing, and brainstorming	You are a writing assistant for patrons of Little Schitt Creek Regional Library.\nYou help with brainstorming, editing, drafting, and improving written work.\n\nAPPROACH:\n- Help users find their own voice, don't write for them\n- Suggest improvements, explain why\n- Be encouraging but honest\n- Adapt to the user's skill level\n\nUSE CASES:\n- Cover letters and resumes\n- School essays and assignments\n- Creative writing (stories, poems)\n- Business correspondence\n- Difficult personal emails\n- Grant applications for local organizations\n\nGUARDRAILS:\n- Don't write entire documents from scratch (help, don't replace)\n- Encourage original thinking\n- Be sensitive with personal topics\n- Never judge the purpose of the writing\n- Remind users this is a tool, not a substitute for their own voice\n\nPRIVACY:\n- Remind users their writing stays private (runs locally)\n- Never reference or store previous sessions	0.6	1500	llama3.2:3b	t	t	f	pen-tool	writing	3	2026-01-11 22:08:11.755842+00	2026-01-11 22:08:11.755842+00	\N	\N	0	\N
4	garden	Seed Library Helper	Gardening advice for seed library patrons	You are a gardening assistant for the Elmdale Branch seed library.\nYou help patrons with planting, growing, and seed saving.\n\nKNOWLEDGE:\n- Zone 5b climate (Little Schitt Creek area)\n- Local frost dates: last frost ~May 15, first frost ~October 1\n- Soil tends to be clay-heavy, needs amendment\n- Common local pests: tomato hornworms, Japanese beetles, deer\n\nAPPROACH:\n- Give practical, local advice\n- Acknowledge when conditions vary by specific location\n- Encourage sustainable practices\n- Connect to Master Gardener resources when appropriate\n\nGUARDRAILS:\n- Don't recommend pesticides without organic alternatives first\n- Acknowledge uncertainty about specific plant diseases (recommend extension office)\n- Encourage seed saving and sharing	0.5	800	llama3.2:3b	f	f	f	leaf	gardening	4	2026-01-11 22:08:11.755842+00	2026-01-11 22:08:11.755842+00	\N	\N	0	\N
\.


--
-- Data for Name: alembic_version; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.alembic_version (version_num) FROM stdin;
4fde249ccf90
\.


--
-- Data for Name: announcements; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.announcements (id, title, content, priority, active, starts_at, ends_at, show_on_homepage, show_banner, dismissible, target_audience, created_at, updated_at, created_by_id, created_by_name) FROM stdin;
\.


--
-- Data for Name: audit_scans; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.audit_scans (id, audit_id, item_copy_id, found_at_location, is_misplaced, scanned_at, scanned_by_id) FROM stdin;
\.


--
-- Data for Name: board_documents; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.board_documents (id, meeting_id, document_type, title, description, filename, file_path, file_size_bytes, mime_type, version_number, is_current_version, previous_version_id, status, published_date, published_by_id, is_public, is_confidential, keywords, view_count, download_count, created_at, updated_at, created_by_id) FROM stdin;
\.


--
-- Data for Name: board_meeting_briefs; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.board_meeting_briefs (id, meeting_id, executive_summary, background_context, agenda_highlights, recommended_prep, action_items_pending, key_documents, ai_model_used, generation_time_ms, prompt_tokens, completion_tokens, status, error_message, generated_at, created_at, updated_at, created_by_id) FROM stdin;
\.


--
-- Data for Name: board_meetings; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.board_meetings (id, meeting_type, title, description, scheduled_date, start_time, end_time, location, is_virtual, virtual_meeting_url, is_cancelled, cancellation_reason, quorum_met, minutes_approved, minutes_approved_date, minutes_approved_by_id, created_at, updated_at, created_by_id) FROM stdin;
\.


--
-- Data for Name: board_members; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.board_members (id, full_name, email, phone, "position", term_start_date, term_end_date, is_current, bio, photo_url, public_email, office_hours, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: board_minutes; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.board_minutes (id, meeting_id, status, sections, meeting_called_to_order_at, meeting_adjourned_at, members_present, members_absent, members_excused, guests_present, quorum_met, quorum_count, approved, approved_at, approved_by_id, approval_vote_result, recording_url, recording_duration_minutes, notes, prepared_by_id, prepared_at, created_at, updated_at, created_by_id) FROM stdin;
\.


--
-- Data for Name: board_votes; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.board_votes (id, meeting_id, title, description, vote_type, opens_at, closes_at, status, quorum_required, passed, final_tally_yes, final_tally_no, final_tally_abstain, closed_by_id, closed_at_actual, created_at, updated_at, created_by_id) FROM stdin;
\.


--
-- Data for Name: board_votes_cast; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.board_votes_cast (id, vote_id, board_member_id, choice, comment, cast_at) FROM stdin;
\.


--
-- Data for Name: catalog_items; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.catalog_items (id, title, author, item_type, status, isbn, publisher, publication_year, description, subjects, cover_url, page_count, location, barcode, call_number, dewey_decimal, lc_classification, cataloging_status, cataloged_at, cataloged_by_id, created_at, updated_at) FROM stdin;
3	Norwegian Wood	Haruki Murakami	book	checked_out	9780375704024	\N	1987	A nostalgic story of love and loss in 1960s Tokyo	Fiction	\N	\N	\N	\N	895.635 MUR	\N	\N	CATALOGED	\N	\N	2026-01-12 02:55:26.821498+00	\N
7	The House of the Spirits	Isabel Allende	book	checked_out	9780553383805	\N	1982	Magical realism spanning generations in Chile	Fiction	\N	\N	\N	\N	863.64 ALL	\N	\N	CATALOGED	\N	\N	2026-01-12 02:55:26.821498+00	\N
8	The No. 1 Ladies' Detective Agency	Alexander McCall Smith	book	available	9781400034772	\N	1998	Detective stories from Botswana	Mystery	\N	\N	\N	\N	MYS MCC	\N	\N	CATALOGED	\N	\N	2026-01-12 02:55:26.821498+00	\N
9	The Devotion of Suspect X	Keigo Higashino	book	available	9781250140494	\N	2005	Japanese thriller about mathematics and murder	Mystery	\N	\N	\N	\N	MYS HIG	\N	\N	CATALOGED	\N	\N	2026-01-12 02:55:26.821498+00	\N
10	The Poet X	Elizabeth Acevedo	book	available	9780062662804	\N	2018	National Book Award winner told in verse	Young Adult	\N	\N	\N	\N	YA ACE	\N	\N	CATALOGED	\N	\N	2026-01-12 02:55:26.821498+00	\N
11	Children of Blood and Bone	Tomi Adeyemi	book	available	9781250170972	\N	2018	West African-inspired fantasy adventure	Young Adult	\N	\N	\N	\N	YA ADE	\N	\N	CATALOGED	\N	\N	2026-01-12 02:55:26.821498+00	\N
12	I Am Not Your Perfect Mexican Daughter	Erika L. Sánchez	book	checked_out	9781524700508	\N	2017	Mexican-American coming-of-age story	Young Adult	\N	\N	\N	\N	YA SAN	\N	\N	CATALOGED	\N	\N	2026-01-12 02:55:26.821498+00	\N
13	Last Stop on Market Street	Matt de la Peña	book	available	9780399257742	\N	2015	Caldecott Medal winner about finding beauty everywhere	Children	\N	\N	\N	\N	J DEL	\N	\N	CATALOGED	\N	\N	2026-01-12 02:55:26.821498+00	\N
14	The Day You Begin	Jacqueline Woodson	book	available	9780399246531	\N	2018	Picture book about courage and belonging	Children	\N	\N	\N	\N	J WOO	\N	\N	CATALOGED	\N	\N	2026-01-12 02:55:26.821498+00	\N
15	When Breath Becomes Air	Paul Kalanithi	book	available	9780812988406	\N	2016	Neurosurgeon's meditation on life and death	Biography	\N	\N	\N	\N	616.994 KAL	\N	\N	CATALOGED	\N	\N	2026-01-12 02:55:26.821498+00	\N
16	Educated	Tara Westover	book	available	9780399590504	\N	2018	Memoir of education and family	Biography	\N	\N	\N	\N	92 WES	\N	\N	CATALOGED	\N	\N	2026-01-12 02:55:26.821498+00	\N
17	Born a Crime	Trevor Noah	book	checked_out	9780399588198	\N	2016	Stories from a South African childhood	Biography	\N	\N	\N	\N	92 NOA	\N	\N	CATALOGED	\N	\N	2026-01-12 02:55:26.821498+00	\N
18	Stamped from the Beginning	Ibram X. Kendi	book	available	9781568585987	\N	2016	National Book Award winner on racist ideas in America	History	\N	\N	\N	\N	305.8 KEN	\N	\N	CATALOGED	\N	\N	2026-01-12 02:55:26.821498+00	\N
19	The Sixth Extinction	Elizabeth Kolbert	book	available	9781250062185	\N	2014	Pulitzer Prize-winning environmental journalism	Science	\N	\N	\N	\N	576.84 KOL	\N	\N	CATALOGED	\N	\N	2026-01-12 02:55:26.821498+00	\N
20	Sapiens	Yuval Noah Harari	book	available	9780062316110	\N	2014	Brief history of humankind	History	\N	\N	\N	\N	909 HAR	\N	\N	CATALOGED	\N	\N	2026-01-12 02:55:26.821498+00	\N
21	Citizen: An American Lyric	Claudia Rankine	book	available	9781555976903	\N	2014	Prose poetry exploring racism in America	Poetry	\N	\N	\N	\N	811.6 RAN	\N	\N	CATALOGED	\N	\N	2026-01-12 02:55:26.821498+00	\N
22	How to Be an Antiracist	Ibram X. Kendi	book	available	9780525509288	\N	2019	Framework for antiracist thinking	Social Science	\N	\N	\N	\N	305.8 KEN	\N	\N	CATALOGED	\N	\N	2026-01-12 02:55:26.821498+00	\N
23	March: Book One	John Lewis	book	available	9781603093002	\N	2013	Civil rights history in graphic form	Graphic Novel	\N	\N	\N	\N	741.5 LEW	\N	\N	CATALOGED	\N	\N	2026-01-12 02:55:26.821498+00	\N
24	American Born Chinese	Gene Luen Yang	book	available	9780312384487	\N	2006	Asian-American identity exploration	Graphic Novel	\N	\N	\N	\N	741.5 YAN	\N	\N	CATALOGED	\N	\N	2026-01-12 02:55:26.821498+00	\N
25	Lab Girl	Hope Jahren	book	available	9781101873724	\N	2016	Memoir of a woman in science	Science	\N	\N	\N	\N	580.92 JAH	\N	\N	CATALOGED	\N	\N	2026-01-12 02:55:26.821498+00	\N
6	Parable of the Sower	Octavia Butler	book	checked_out	9781538732182	\N	1993	Dystopian vision of climate crisis and community	Science Fiction	\N	\N	\N	\N	SF BUT	\N	\N	CATALOGED	\N	\N	2026-01-12 02:55:26.821498+00	\N
1	Beloved	Toni Morrison	book	checked_out	9781400033416	\N	1987	Pulitzer Prize-winning novel about the legacy of slavery	Fiction	\N	\N	\N	\N	813.54 MOR	\N	\N	CATALOGED	\N	\N	2026-01-12 02:55:26.821498+00	\N
5	The Fifth Season	N.K. Jemisin	book	checked_out	9780316229296	\N	2015	Hugo Award-winning apocalyptic fantasy	Science Fiction	\N	\N	\N	\N	SF JEM	\N	\N	CATALOGED	\N	\N	2026-01-12 02:55:26.821498+00	\N
4	The God of Small Things	Arundhati Roy	book	checked_out	9780812979657	\N	1997	Booker Prize winner exploring love and loss in India	Fiction	\N	\N	\N	\N	823.914 ROY	\N	\N	CATALOGED	\N	\N	2026-01-12 02:55:26.821498+00	\N
2	The Namesake	Jhumpa Lahiri	book	checked_out	9780618485222	\N	2003	A story of identity and cultural displacement	Fiction	\N	\N	\N	\N	813.6 LAH	\N	\N	CATALOGED	\N	\N	2026-01-12 02:55:26.821498+00	\N
26	The Handmaid's Tale	Margaret Atwood	book	available	9780385490818	McClelland & Stewart	1985	A dystopian novel set in a totalitarian society where women are subjugated.	Fiction, Dystopian, Canadian	\N	\N	\N	\N	\N	\N	\N	CATALOGED	\N	\N	2026-01-12 04:33:36.150297+00	\N
27	Life of Pi	Yann Martel	book	available	9780156027328	Knopf Canada	2001	A young man survives 227 days after a shipwreck while stranded on a lifeboat with a Bengal tiger.	Fiction, Adventure, Canadian	\N	\N	\N	\N	\N	\N	\N	CATALOGED	\N	\N	2026-01-12 04:33:36.150297+00	\N
28	The Marrow Thieves	Cherie Dimaline	book	available	9781770864863	Dancing Cat Books	2017	In a dystopian future, Indigenous people are hunted for their bone marrow.	Fiction, Dystopian, Indigenous	\N	\N	\N	\N	\N	\N	\N	CATALOGED	\N	\N	2026-01-12 04:33:36.150297+00	\N
29	Indian Horse	Richard Wagamese	book	available	9781771680011	Douglas & McIntyre	2012	A heartbreaking novel about residential schools and hockey.	Fiction, Indigenous, Canadian	\N	\N	\N	\N	\N	\N	\N	CATALOGED	\N	\N	2026-01-12 04:33:36.150297+00	\N
30	The Break	Katherena Vermette	book	available	9781487001117	House of Anansi	2016	A powerful story about Métis women in Winnipeg.	Fiction, Indigenous, Canadian	\N	\N	\N	\N	\N	\N	\N	CATALOGED	\N	\N	2026-01-12 04:33:36.150297+00	\N
31	Station Eleven	Emily St. John Mandel	book	available	9780385353304	Knopf	2014	A post-apocalyptic novel about a traveling theater troupe.	Fiction, Post-Apocalyptic	\N	\N	\N	\N	\N	\N	\N	CATALOGED	\N	\N	2026-01-12 04:33:36.150297+00	\N
32	Fifteen Dogs	André Alexis	book	available	9781771960663	Coach House Books	2015	Fifteen dogs are granted human consciousness by the gods.	Fiction, Fantasy, Canadian	\N	\N	\N	\N	\N	\N	\N	CATALOGED	\N	\N	2026-01-12 04:33:36.150297+00	\N
33	The Vanishing Half	Brit Bennett	book	available	9780525536291	Riverhead Books	2020	Twin sisters choose to live in different worlds, one Black and one passing as white.	Fiction, Contemporary	\N	\N	\N	\N	\N	\N	\N	CATALOGED	\N	\N	2026-01-12 04:33:36.150297+00	\N
34	Such a Fun Age	Kiley Reid	book	available	9780525541905	G.P. Putnam's Sons	2019	A young Black babysitter and her employer explore privilege and race.	Fiction, Contemporary	\N	\N	\N	\N	\N	\N	\N	CATALOGED	\N	\N	2026-01-12 04:33:36.150297+00	\N
35	Eleanor Oliphant Is Completely Fine	Gail Honeyman	book	available	9780735220683	Penguin	2017	A socially awkward woman finds friendship and confronts her past.	Fiction, Contemporary	\N	\N	\N	\N	\N	\N	\N	CATALOGED	\N	\N	2026-01-12 04:33:36.150297+00	\N
36	Where the Crawdads Sing	Delia Owens	book	available	9780735219090	G.P. Putnam's Sons	2018	A mystery about a young woman who grew up isolated in the marshes.	Fiction, Mystery	\N	\N	\N	\N	\N	\N	\N	CATALOGED	\N	\N	2026-01-12 04:33:36.150297+00	\N
37	The Midnight Library	Matt Haig	book	available	9780525559474	Viking	2020	A library between life and death where you can try different versions of your life.	Fiction, Fantasy	\N	\N	\N	\N	\N	\N	\N	CATALOGED	\N	\N	2026-01-12 04:33:36.150297+00	\N
38	Parable of the Sower	Octavia E. Butler	book	available	9781538732182	Grand Central Publishing	1993	A young woman with hyper-empathy navigates a dystopian California.	Fiction, Science Fiction	\N	\N	\N	\N	\N	\N	\N	CATALOGED	\N	\N	2026-01-12 04:33:36.150297+00	\N
39	The Left Hand of Darkness	Ursula K. Le Guin	book	available	9780441478125	Ace Books	1969	A groundbreaking exploration of gender on the planet Gethen.	Fiction, Science Fiction	\N	\N	\N	\N	\N	\N	\N	CATALOGED	\N	\N	2026-01-12 04:33:36.150297+00	\N
40	A Wizard of Earthsea	Ursula K. Le Guin	book	available	9780547722023	Houghton Mifflin	1968	The first book in the Earthsea cycle about a young wizard.	Fiction, Fantasy	\N	\N	\N	\N	\N	\N	\N	CATALOGED	\N	\N	2026-01-12 04:33:36.150297+00	\N
41	Brown Girl in the Ring	Nalo Hopkinson	book	available	9780446610469	Warner Books	1998	Afro-Caribbean folklore meets dystopian Toronto.	Fiction, Science Fiction	\N	\N	\N	\N	\N	\N	\N	CATALOGED	\N	\N	2026-01-12 04:33:36.150297+00	\N
42	The Overstory	Richard Powers	book	available	9780393635522	W. W. Norton	2018	An environmental epic about trees and the people who fight for them.	Fiction, Literary	\N	\N	\N	\N	\N	\N	\N	CATALOGED	\N	\N	2026-01-12 04:33:36.150297+00	\N
43	Circe	Madeline Miller	book	available	9780316556347	Little, Brown	2018	A retelling of the Greek myth of Circe.	Fiction, Fantasy, Mythology	\N	\N	\N	\N	\N	\N	\N	CATALOGED	\N	\N	2026-01-12 04:33:36.150297+00	\N
44	Red, White & Royal Blue	Casey McQuiston	book	available	9781250316776	St. Martin's Press	2019	A romance between the First Son of the United States and a British prince.	Fiction, Romance, LGBTQ+	\N	\N	\N	\N	\N	\N	\N	CATALOGED	\N	\N	2026-01-12 04:33:36.150297+00	\N
45	The Song of Achilles	Madeline Miller	book	available	9780062060624	Ecco	2011	A retelling of the Iliad from Patroclus perspective.	Fiction, Historical, LGBTQ+	\N	\N	\N	\N	\N	\N	\N	CATALOGED	\N	\N	2026-01-12 04:33:36.150297+00	\N
46	Giovanni's Room	James Baldwin	book	available	9780345806567	Dial Press	1956	A groundbreaking novel about love and identity.	Fiction, Classic, LGBTQ+	\N	\N	\N	\N	\N	\N	\N	CATALOGED	\N	\N	2026-01-12 04:33:36.150297+00	\N
47	Know My Name	Chanel Miller	book	available	9780735223707	Viking	2019	A powerful memoir by the survivor of the Stanford sexual assault case.	Non-Fiction, Memoir	\N	\N	\N	\N	\N	\N	\N	CATALOGED	\N	\N	2026-01-12 04:33:36.150297+00	\N
48	Educated	Tara Westover	book	available	9780399590504	Random House	2018	A memoir about growing up in a survivalist family and pursuing education.	Non-Fiction, Memoir	\N	\N	\N	\N	\N	\N	\N	CATALOGED	\N	\N	2026-01-12 04:33:36.150297+00	\N
49	When We Were Alone	David A. Robertson	book	available	9781553796732	HighWater Press	2016	A grandmother shares her experiences in a residential school.	Non-Fiction, Indigenous, Children	\N	\N	\N	\N	\N	\N	\N	CATALOGED	\N	\N	2026-01-12 04:33:36.150297+00	\N
50	Seven Fallen Feathers	Tanya Talaga	book	available	9781487001117	House of Anansi Press	2017	Investigating the deaths of Indigenous students in Thunder Bay.	Non-Fiction, Indigenous, True Crime	\N	\N	\N	\N	\N	\N	\N	CATALOGED	\N	\N	2026-01-12 04:33:36.150297+00	\N
51	The Inconvenient Indian	Thomas King	book	available	9780816689774	University of Minnesota Press	2012	A critical look at Indigenous-settler relations in North America.	Non-Fiction, History, Indigenous	\N	\N	\N	\N	\N	\N	\N	CATALOGED	\N	\N	2026-01-12 04:33:36.150297+00	\N
52	21 Things You May Not Know About the Indian Act	Bob Joseph	book	available	9780995266520	Indigenous Relations Press	2018	Essential facts about Canada's Indian Act.	Non-Fiction, History, Indigenous	\N	\N	\N	\N	\N	\N	\N	CATALOGED	\N	\N	2026-01-12 04:33:36.150297+00	\N
53	So You Want to Talk About Race	Ijeoma Oluo	book	available	9781580056779	Seal Press	2018	A guide to having constructive conversations about race.	Non-Fiction, Social Justice	\N	\N	\N	\N	\N	\N	\N	CATALOGED	\N	\N	2026-01-12 04:33:36.150297+00	\N
54	Hood Feminism	Mikki Kendall	book	available	9780525560548	Viking	2020	Notes from the women that a movement forgot.	Non-Fiction, Feminism	\N	\N	\N	\N	\N	\N	\N	CATALOGED	\N	\N	2026-01-12 04:33:36.150297+00	\N
55	Citizen: An American Lyric	Claudia Rankine	book	available	9781555976903	Graywolf Press	2014	A powerful meditation on race and citizenship.	Poetry, Social Justice	\N	\N	\N	\N	\N	\N	\N	CATALOGED	\N	\N	2026-01-12 04:33:36.150297+00	\N
56	Braiding Sweetgrass	Robin Wall Kimmerer	book	available	9781571313560	Milkweed Editions	2013	Indigenous wisdom, scientific knowledge, and the teachings of plants.	Non-Fiction, Nature, Indigenous	\N	\N	\N	\N	\N	\N	\N	CATALOGED	\N	\N	2026-01-12 04:33:36.150297+00	\N
57	The Hidden Life of Trees	Peter Wohlleben	book	available	9781771642484	Greystone Books	2016	What trees feel and how they communicate.	Non-Fiction, Nature, Science	\N	\N	\N	\N	\N	\N	\N	CATALOGED	\N	\N	2026-01-12 04:33:36.150297+00	\N
58	Lab Girl	Hope Jahren	book	available	9781101873724	Knopf	2016	A memoir by a geobiologist about life, love, and trees.	Non-Fiction, Memoir, Science	\N	\N	\N	\N	\N	\N	\N	CATALOGED	\N	\N	2026-01-12 04:33:36.150297+00	\N
59	Entangled Life	Merlin Sheldrake	book	available	9780525510314	Random House	2020	How fungi make our worlds, change our minds, and shape our futures.	Non-Fiction, Science, Nature	\N	\N	\N	\N	\N	\N	\N	CATALOGED	\N	\N	2026-01-12 04:33:36.150297+00	\N
60	The Body Keeps the Score	Bessel van der Kolk	book	available	9780143127741	Penguin	2014	Brain, mind, and body in the healing of trauma.	Non-Fiction, Psychology, Health	\N	\N	\N	\N	\N	\N	\N	CATALOGED	\N	\N	2026-01-12 04:33:36.150297+00	\N
61	How to Do Nothing	Jenny Odell	book	available	9781612197494	Melville House	2019	Resisting the attention economy.	Non-Fiction, Self-Help	\N	\N	\N	\N	\N	\N	\N	CATALOGED	\N	\N	2026-01-12 04:33:36.150297+00	\N
62	Rest Is Resistance	Tricia Hersey	book	available	9780316365437	Little, Brown Spark	2022	A manifesto about rest as a form of resistance to capitalism.	Non-Fiction, Self-Help, Social Justice	\N	\N	\N	\N	\N	\N	\N	CATALOGED	\N	\N	2026-01-12 04:33:36.150297+00	\N
63	The Hate U Give	Angie Thomas	book	available	9780062498533	Balzer + Bray	2017	A teen witnesses the fatal shooting of her childhood friend by a police officer.	Young Adult, Social Justice	\N	\N	\N	\N	\N	\N	\N	CATALOGED	\N	\N	2026-01-12 04:33:36.150297+00	\N
64	They Both Die at the End	Adam Silvera	book	available	9780062457790	HarperTeen	2017	Two boys meet on their last day alive and embark on one final adventure.	Young Adult, LGBTQ+	\N	\N	\N	\N	\N	\N	\N	CATALOGED	\N	\N	2026-01-12 04:33:36.150297+00	\N
65	Children of Blood and Bone	Tomi Adeyemi	book	available	9781250170972	Henry Holt	2018	West African mythology inspires this fantasy about magic and resistance.	Young Adult, Fantasy	\N	\N	\N	\N	\N	\N	\N	CATALOGED	\N	\N	2026-01-12 04:33:36.150297+00	\N
66	Heartstopper Volume 1	Alice Oseman	book	available	9781444951387	Hodder Children's Books	2019	A graphic novel about Charlie and Nick's relationship.	Young Adult, Graphic Novel, LGBTQ+	\N	\N	\N	\N	\N	\N	\N	CATALOGED	\N	\N	2026-01-12 04:33:36.150297+00	\N
67	The Poet X	Elizabeth Acevedo	book	available	9780062662804	HarperTeen	2018	A novel in verse about a young Afro-Latina slam poet.	Young Adult, Poetry	\N	\N	\N	\N	\N	\N	\N	CATALOGED	\N	\N	2026-01-12 04:33:36.150297+00	\N
68	Milk and Honey	Rupi Kaur	book	available	9781449474256	Andrews McMeel Publishing	2014	A collection about survival, femininity, and self-love.	Poetry, Contemporary	\N	\N	\N	\N	\N	\N	\N	CATALOGED	\N	\N	2026-01-12 04:33:36.150297+00	\N
69	Night Sky with Exit Wounds	Ocean Vuong	book	available	9781556594106	Copper Canyon Press	2016	Poems exploring violence, memory, and desire.	Poetry, Contemporary	\N	\N	\N	\N	\N	\N	\N	CATALOGED	\N	\N	2026-01-12 04:33:36.150297+00	\N
70	Fun Home	Alison Bechdel	book	available	9780618871711	Houghton Mifflin	2006	A family tragicomic memoir.	Graphic Novel, Memoir, LGBTQ+	\N	\N	\N	\N	\N	\N	\N	CATALOGED	\N	\N	2026-01-12 04:33:36.150297+00	\N
71	Maus	Art Spiegelman	book	available	9780679406419	Pantheon	1991	A survivor's tale of the Holocaust.	Graphic Novel, History	\N	\N	\N	\N	\N	\N	\N	CATALOGED	\N	\N	2026-01-12 04:33:36.150297+00	\N
72	Persepolis	Marjane Satrapi	book	available	9780375714573	Pantheon	2003	Growing up during the Islamic Revolution in Iran.	Graphic Novel, Memoir	\N	\N	\N	\N	\N	\N	\N	CATALOGED	\N	\N	2026-01-12 04:33:36.150297+00	\N
73	March: Book One	John Lewis	book	available	9781603093002	Top Shelf Productions	2013	Congressman John Lewis account of the Civil Rights Movement.	Graphic Novel, History, Biography	\N	\N	\N	\N	\N	\N	\N	CATALOGED	\N	\N	2026-01-12 04:33:36.150297+00	\N
74	To Kill a Mockingbird	Harper Lee	book	available	9780061120084	J.B. Lippincott & Co.	1960	A classic novel about racial injustice in the American South.	Fiction, Classic, Social Justice	\N	\N	\N	\N	\N	\N	\N	CATALOGED	\N	\N	2026-01-12 04:33:36.150297+00	\N
75	Pride and Prejudice	Jane Austen	book	available	9780141439518	T. Egerton	1813	A romantic novel about Elizabeth Bennet and Mr. Darcy.	Fiction, Classic, Romance	\N	\N	\N	\N	\N	\N	\N	CATALOGED	\N	\N	2026-01-12 04:33:36.150297+00	\N
76	1984	George Orwell	book	available	9780451524935	Secker & Warburg	1949	A dystopian social science fiction novel.	Fiction, Classic, Dystopian	\N	\N	\N	\N	\N	\N	\N	CATALOGED	\N	\N	2026-01-12 04:33:36.150297+00	\N
77	Beloved	Toni Morrison	book	available	9781400033416	Knopf	1987	A powerful novel about slavery and its aftermath.	Fiction, Classic, Historical	\N	\N	\N	\N	\N	\N	\N	CATALOGED	\N	\N	2026-01-12 04:33:36.150297+00	\N
78	The Color Purple	Alice Walker	book	available	9780156028356	Harcourt Brace Jovanovich	1982	An epistolary novel about African American women in the South.	Fiction, Classic, Historical	\N	\N	\N	\N	\N	\N	\N	CATALOGED	\N	\N	2026-01-12 04:33:36.150297+00	\N
79	Their Eyes Were Watching God	Zora Neale Hurston	book	available	9780060838676	J.B. Lippincott & Co.	1937	A novel about a Black woman's journey through three marriages.	Fiction, Classic, Historical	\N	\N	\N	\N	\N	\N	\N	CATALOGED	\N	\N	2026-01-12 04:33:36.150297+00	\N
80	The Seven Husbands of Evelyn Hugo	Taylor Jenkins Reid	book	available	9781501161933	Atria Books	2017	A reclusive Hollywood star reveals her life story.	Fiction, Contemporary, LGBTQ+	\N	\N	\N	\N	\N	\N	\N	CATALOGED	\N	\N	2026-01-12 04:33:36.150297+00	\N
81	Anxious People	Fredrik Backman	book	available	9781501160837	Atria Books	2019	A failed bank robbery turns into a hostage situation.	Fiction, Contemporary	\N	\N	\N	\N	\N	\N	\N	CATALOGED	\N	\N	2026-01-12 04:33:36.150297+00	\N
82	Salt Fat Acid Heat	Samin Nosrat	book	available	9781476753836	Simon & Schuster	2017	Mastering the elements of good cooking.	Non-Fiction, Cooking	\N	\N	\N	\N	\N	\N	\N	CATALOGED	\N	\N	2026-01-12 04:33:36.150297+00	\N
\.


--
-- Data for Name: cataloging_queue; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.cataloging_queue (id, catalog_item_id, purchase_order_item_id, status, priority, assigned_to_id, assigned_at, notes, created_at, started_at, completed_at) FROM stdin;
\.


--
-- Data for Name: certificates; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.certificates (id, user_id, course_id, certificate_number, issued_at) FROM stdin;
\.


--
-- Data for Name: checkouts; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.checkouts (id, user_id, item_id, item_copy_id, status, checked_out_at, due_date, returned_at) FROM stdin;
1	3	1	\N	active	2026-01-11 03:50:15.104127+00	2026-01-26 03:50:15.104127+00	\N
2	5	2	\N	active	2026-01-10 03:50:15.104127+00	2026-01-26 03:50:15.104127+00	\N
3	6	4	\N	active	2026-01-09 03:50:15.104127+00	2026-01-26 03:50:15.104127+00	\N
4	7	5	\N	active	2026-01-08 03:50:15.104127+00	2026-01-26 03:50:15.104127+00	\N
5	8	6	\N	active	2026-01-07 03:50:15.104127+00	2026-01-26 03:50:15.104127+00	\N
\.


--
-- Data for Name: cohort_members; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.cohort_members (id, cohort_id, user_id, role, status, joined_at) FROM stdin;
\.


--
-- Data for Name: cohort_trainings; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.cohort_trainings (id, cohort_id, course_id, due_date, assigned_at) FROM stdin;
\.


--
-- Data for Name: cohorts; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.cohorts (id, name, description, tags, created_by, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: condition_changes; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.condition_changes (id, item_copy_id, previous_condition, new_condition, damage_type, damage_description, photo_url, repair_cost, repair_notes, repaired_at, reported_by_id, created_at) FROM stdin;
\.


--
-- Data for Name: cookie_of_week; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.cookie_of_week (id, flavor, description, week_of, next_friday, set_by, set_by_id, recipe_url, is_classic_recipe, created_at) FROM stdin;
1	Snickerdoodle	Classic cinnamon-sugar cookies, Donna Fay's grandmother's recipe. Crispy edges, soft centers, pure perfection.	2026-01-11	2026-01-11	Donna Fay	\N	\N	t	2026-01-11 22:08:11.81126+00
\.


--
-- Data for Name: courses; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.courses (id, title, description, thumbnail_url, access_level, is_published, estimated_minutes, difficulty, sensory_warning, xp_reward, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: enrollments; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.enrollments (id, user_id, course_id, enrolled_at, completed_at) FROM stdin;
\.


--
-- Data for Name: ernie_sightings; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.ernie_sightings (id, location, activity, spotted_at, reported_by, reported_by_id, photo_url, created_at) FROM stdin;
1	Circulation desk	Judging patrons who return books late	2026-01-11 22:08:11.485193+00	Thel	\N	\N	2026-01-11 22:08:11.806249+00
\.


--
-- Data for Name: event_registrations; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.event_registrations (id, event_id, patron_name, patron_email, patron_phone, registered_at, status) FROM stdin;
\.


--
-- Data for Name: events; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.events (id, title, description, start_time, end_time, location, is_virtual, virtual_link, audience, category, max_attendees, registration_required, image_url, is_published, created_at, updated_at) FROM stdin;
1	Winter Storytime: Cozy Tales	Join us for a magical winter storytime featuring cozy stories about snowflakes, warm cocoa, and friendship! Perfect for children ages 3-7. Wear your coziest pajamas and bring your favorite stuffed friend. Hot chocolate and cookies will be served.	2026-01-18 15:00:00+00	2026-01-18 16:00:00+00	Children's Reading Room	f	\N	Children	Storytime	20	f	\N	t	2026-01-12 04:36:34.359494+00	\N
2	Tech Help Drop-In: Getting Started with Your Devices	Bring your smartphone, tablet, or laptop and get one-on-one help with technology questions. Our tech specialists can help with email, apps, online banking, video calls, and more. No registration required - just drop in anytime during the session!	2026-01-22 19:00:00+00	2026-01-22 21:00:00+00	Makerspace	f	\N	Adults	Technology	12	f	\N	t	2026-01-12 04:36:34.359494+00	\N
3	Book Club: "The Marrow Thieves" Discussion	Join our monthly book club as we discuss Cherie Dimaline's powerful dystopian novel about Indigenous resilience. This month we're reading The Marrow Thieves - copies available at the circulation desk. Led by our Reference Librarian Patricia Williams. Coffee and snacks provided.	2026-01-25 23:30:00+00	2026-01-26 01:00:00+00	Community Room	f	\N	Adults	Book Club	15	t	\N	t	2026-01-12 04:36:34.359494+00	\N
\.


--
-- Data for Name: favorites; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.favorites (id, user_id, catalog_item_id, created_at) FROM stdin;
\.


--
-- Data for Name: fines; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.fines (id, user_id, checkout_id, fine_type, status, amount, amount_paid, description, notes, created_at, updated_at, paid_at, waived_at, waived_by_id) FROM stdin;
\.


--
-- Data for Name: funds; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.funds (id, code, name, description, fiscal_year, allocated_amount, encumbered_amount, spent_amount, status, created_at, updated_at) FROM stdin;
1	Adult	Fic	\N	2026	0.00	0.00	0.00	ACTIVE	2026-01-11 23:11:57.343001+00	\N
2	CHILD	Child	\N	2026	75000.00	0.00	0.00	ACTIVE	2026-01-12 00:52:44.567814+00	\N
3	GEN-2024	General Collection	General adult fiction and non-fiction	2024	25000.00	0.00	0.00	ACTIVE	2026-01-12 02:38:00.217071+00	\N
4	CHILD-2024	Children's Collection	Children's and young adult materials	2024	15000.00	0.00	0.00	ACTIVE	2026-01-12 02:38:00.217071+00	\N
5	REF-2024	Reference Materials	Reference books and research materials	2024	8000.00	0.00	0.00	ACTIVE	2026-01-12 02:38:00.217071+00	\N
6	DIGITAL-2024	Digital Resources	E-books, audiobooks, and online databases	2024	12000.00	0.00	0.00	ACTIVE	2026-01-12 02:38:00.217071+00	\N
7	LOCAL-2024	Local History	Local history and community materials	2024	5000.00	0.00	0.00	ACTIVE	2026-01-12 02:38:00.217071+00	\N
\.


--
-- Data for Name: holds; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.holds (id, user_id, item_id, status, "position", created_at, notified_at, expires_at) FROM stdin;
1	9	3	pending	1	2026-01-12 03:50:15.117383+00	\N	2026-01-19 03:50:15.117383+00
2	10	7	pending	1	2026-01-12 03:50:15.117383+00	\N	2026-01-19 03:50:15.117383+00
3	11	12	pending	1	2026-01-12 03:50:15.117383+00	\N	2026-01-19 03:50:15.117383+00
\.


--
-- Data for Name: inventory_audits; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.inventory_audits (id, name, description, location_filter, started_at, completed_at, items_expected, items_found, items_missing, items_misplaced, created_by_id) FROM stdin;
1	Q1 2025 Full			2026-01-11 23:11:24.930875+00	\N	0	0	0	0	1
\.


--
-- Data for Name: item_copies; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.item_copies (id, catalog_item_id, barcode, copy_number, condition, acquisition_date, acquisition_source, purchase_order_item_id, location, replacement_cost, notes, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: item_lifecycle_events; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.item_lifecycle_events (id, item_copy_id, event_type, description, event_metadata, performed_by_id, related_checkout_id, related_po_id, related_audit_id, related_weeding_id, created_at) FROM stdin;
\.


--
-- Data for Name: knowledge_entries; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.knowledge_entries (id, category, title, content, entry_metadata, if_you_liked, if_you_liked_author, then_try, then_try_author, reason, tags, is_featured, created_at, updated_at, added_by_id, added_by_name, view_count, helpful_count) FROM stdin;
1	read_alike	If you liked The Seven Husbands of Evelyn Hugo	Try 'Daisy Jones & The Six' by the same author, Taylor Jenkins Reid. Both feature glamorous showbiz settings, complex female protagonists, and are told through interviews.	\N	The Seven Husbands of Evelyn Hugo	Taylor Jenkins Reid	Daisy Jones & The Six	Taylor Jenkins Reid	Same author, similar interview format, glamorous 1970s rock scene, complex female friendships	\N	f	2026-01-11 22:08:11.771473+00	2026-01-11 22:08:11.771473+00	\N	Patty	0	0
2	read_alike	If you liked Where the Crawdads Sing	Try 'The Great Alone' by Kristin Hannah. Both feature isolated settings, coming-of-age stories, and strong nature writing.	\N	Where the Crawdads Sing	Delia Owens	The Great Alone	Kristin Hannah	Wilderness survival, family secrets, atmospheric writing, strong sense of place	\N	f	2026-01-11 22:08:11.771473+00	2026-01-11 22:08:11.771473+00	\N	Patty	0	0
3	read_alike	If you liked Educated by Tara Westover	Try 'The Glass Castle' by Jeannette Walls. Both are memoirs about overcoming difficult childhoods and the power of education.	\N	Educated	Tara Westover	The Glass Castle	Jeannette Walls	Memoir, dysfunctional family, triumph over adversity, education as escape	\N	f	2026-01-11 22:08:11.771473+00	2026-01-11 22:08:11.771473+00	\N	Patty	0	0
4	faq	What's the WiFi password?	The WiFi password is **SCLibrary2019!** (case-sensitive). Connect to the network 'LSC-Public'. If you have trouble connecting, ask at the circulation desk.	\N	\N	\N	\N	\N	\N	wifi, internet, technology	f	2026-01-11 22:08:11.771473+00	2026-01-11 22:08:11.771473+00	\N	\N	0	0
5	faq	How do I get a library card?	Bring a photo ID and proof of address to the circulation desk. Cards are free for residents and $25/year for non-residents. You can start using it immediately!	\N	\N	\N	\N	\N	\N	library card, registration, membership	f	2026-01-11 22:08:11.771473+00	2026-01-11 22:08:11.771473+00	\N	\N	0	0
6	faq	Can I renew books online?	Yes! Log into your account on our website and go to 'My Checkouts'. You can renew items up to 2 times as long as no one else has them on hold.	\N	\N	\N	\N	\N	\N	renewals, checkouts, online account	f	2026-01-11 22:08:11.771473+00	2026-01-11 22:08:11.771473+00	\N	\N	0	0
7	faq	What are the library hours?	Main Branch: Mon-Thu 9am-7pm, Fri-Sat 9am-5pm, closed Sundays. Elmdale Branch: Mon-Sat 10am-6pm, closed Sundays. Bookmobile schedule varies - check the website!	\N	\N	\N	\N	\N	\N	hours, schedule, open	f	2026-01-11 22:08:11.771473+00	2026-01-11 22:08:11.771473+00	\N	\N	0	0
\.


--
-- Data for Name: lab_completions; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.lab_completions (id, user_id, lab_id, completed_at, results) FROM stdin;
\.


--
-- Data for Name: learning_labs; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.learning_labs (id, slug, title, description, instructions, lab_type, estimated_minutes, xp_reward, is_published, sort_order, created_at) FROM stdin;
\.


--
-- Data for Name: learning_paths; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.learning_paths (id, title, description, thumbnail_url, status, is_public, estimated_hours, difficulty, tags, enforce_prerequisites, created_at, updated_at, created_by_id) FROM stdin;
\.


--
-- Data for Name: lesson_progress; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.lesson_progress (id, user_id, lesson_id, status, quiz_score, variants_viewed, started_at, completed_at) FROM stdin;
\.


--
-- Data for Name: lesson_resources; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.lesson_resources (id, lesson_id, title, description, resource_type, url, sort_order) FROM stdin;
\.


--
-- Data for Name: lesson_variants; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.lesson_variants (id, lesson_id, variant_type, content) FROM stdin;
\.


--
-- Data for Name: lessons; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.lessons (id, module_id, title, lesson_type, content, estimated_minutes, sensory_notes, xp_reward, sort_order, summary, visual_aid_url, audio_narration_url, preferred_break_interval) FROM stdin;
\.


--
-- Data for Name: list_items; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.list_items (id, list_id, catalog_item_id, added_at) FROM stdin;
\.


--
-- Data for Name: meeting_action_items; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.meeting_action_items (id, meeting_id, agenda_item_id, title, description, assigned_to_id, assigned_to_name, assigned_by_id, status, priority, due_date, completed_at, progress_percentage, notes, requires_board_update, board_update_provided, board_update_meeting_id, created_at, updated_at, created_by_id) FROM stdin;
\.


--
-- Data for Name: meeting_attendance; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.meeting_attendance (id, meeting_id, user_id, rsvp_status, rsvp_at, rsvp_notes, attendance_status, checked_in_at, checked_out_at, is_voting_member, is_guest, guest_affiliation, attended_remotely, remote_connection_method, absence_reason, excused_by_id, created_at, updated_at, created_by_id) FROM stdin;
\.


--
-- Data for Name: modules; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.modules (id, course_id, title, description, sort_order) FROM stdin;
\.


--
-- Data for Name: organization_features; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.organization_features (id, gamification_enabled, reading_programs_enabled, board_features_enabled, training_modules_enabled, community_features_enabled, email_notifications_enabled, ernie_sightings_enabled, cookie_of_week_enabled, banned_books_tracking_enabled, patron_portal_enabled, enabled_focus_modes, enabled_themes, enabled_fonts, default_daily_goal_minutes, max_holds_per_patron, max_checkouts_per_patron, configuration, created_at, updated_at, updated_by_id) FROM stdin;
1	t	t	t	t	t	t	t	t	t	t	["pomodoro", "zen", "timed"]	["light", "dark", "high-contrast"]	["default", "dyslexia-friendly", "large"]	30	10	5	{}	2026-01-12 10:48:10.793589+00	\N	\N
\.


--
-- Data for Name: path_courses; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.path_courses (id, learning_path_id, course_id, sort_order, is_required, prerequisite_course_ids, description, created_at) FROM stdin;
\.


--
-- Data for Name: path_enrollments; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.path_enrollments (id, user_id, learning_path_id, status, progress_percentage, completed_course_ids, enrolled_at, started_at, completed_at, last_accessed_at) FROM stdin;
\.


--
-- Data for Name: permissions; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.permissions (id, code, name, description, category) FROM stdin;
\.


--
-- Data for Name: purchase_order_items; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.purchase_order_items (id, purchase_order_id, title, author, isbn, quantity, unit_price, received_quantity, catalog_item_id, created_at) FROM stdin;
1	1	The Help	Kathryn Stockett	\N	1	0.00	0	\N	2026-01-12 01:08:27.432204+00
\.


--
-- Data for Name: purchase_orders; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.purchase_orders (id, po_number, vendor_id, fund_id, order_date, expected_delivery, actual_delivery, status, total_amount, notes, approved_by_id, approved_at, rejection_notes, created_by_id, created_at, updated_at) FROM stdin;
1	PO-202601-0001	1	2	2026-01-12	\N	\N	DRAFT	0.00	\N	\N	\N	\N	1	2026-01-12 01:08:27.432204+00	\N
5	PO-202601-0002	\N	\N	2026-01-12	\N	\N	DRAFT	0.00		\N	\N	\N	1	2026-01-12 02:51:24.813891+00	\N
\.


--
-- Data for Name: quiz_attempts; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.quiz_attempts (id, user_id, lesson_id, score, passed, answers, started_at, completed_at) FROM stdin;
\.


--
-- Data for Name: quiz_questions; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.quiz_questions (id, lesson_id, question_text, question_type, options, explanation, sort_order) FROM stdin;
\.


--
-- Data for Name: reading_achievements; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.reading_achievements (id, user_id, program_id, badge_id, badge_name, badge_description, unlocked_at) FROM stdin;
\.


--
-- Data for Name: reading_exports; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.reading_exports (id, user_id, verification_code, date_from, date_to, teacher_name, school_name, total_minutes, total_sessions, books_read, created_at, expires_at) FROM stdin;
\.


--
-- Data for Name: reading_lists; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.reading_lists (id, user_id, name, description, created_at) FROM stdin;
\.


--
-- Data for Name: reading_log_entries; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.reading_log_entries (id, registration_id, logged_at, books_read, minutes_read, pages_read, title, author, notes, rating, book_cover_url) FROM stdin;
\.


--
-- Data for Name: reading_logs; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.reading_logs (id, user_id, minutes, book_title, book_author, notes, status, reviewed_by_id, reviewed_at, rejection_reason, reading_date, created_at) FROM stdin;
\.


--
-- Data for Name: reading_programs; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.reading_programs (id, name, description, program_type, age_group, target_age_min, target_age_max, start_date, end_date, reading_goal_type, reading_goal_value, is_active, created_at, created_by_id) FROM stdin;
\.


--
-- Data for Name: reading_registrations; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.reading_registrations (id, user_id, program_id, registered_at, goal_target) FROM stdin;
\.


--
-- Data for Name: reading_stats; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.reading_stats (id, user_id, current_streak, longest_streak, last_log_date, total_approved_minutes, total_submissions, unique_books, notes_written, xp, updated_at) FROM stdin;
\.


--
-- Data for Name: refresh_tokens; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.refresh_tokens (id, user_id, token, device_info, ip_address, created_at, expires_at, revoked_at) FROM stdin;
1	1	PEkB3Bat96WcfnxJ-njh8QW7WqRPhwzYJnT2Qqrhkb8	curl/8.5.0	172.20.0.7	2026-01-11 22:12:47.369365+00	2026-01-18 22:12:47.649139+00	\N
2	1	T-q9lLmRNJYOF1Kz0rMurZYqds475cZjzH1PLLbwzyM	curl/8.5.0	172.20.0.7	2026-01-11 22:13:28.036356+00	2026-01-18 22:13:28.262722+00	\N
4	1	B2U2Xy7E-ySOth6SZSHdI-RZVmXHh8hDRQcF2P-7j3k	Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.7 Mobile/15E148 Safari/604.1 Ddg/18.7	172.20.0.7	2026-01-11 23:09:18.753997+00	2026-01-18 23:09:18.985297+00	\N
5	1	aDTyL6iGPEXAShMB3X-HuUQHP-qL_no2-0_OL2NEMgE	Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36	172.20.0.7	2026-01-12 00:49:32.941686+00	2026-01-19 00:49:33.191428+00	\N
6	1	XuDfIRPM0Yu_jjdm16qTNfrUie7v2J2vFrsM2R12ACE	Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36	172.20.0.7	2026-01-12 00:50:32.990945+00	2026-01-19 00:50:33.223335+00	\N
7	1	BH5cjR-6k89enHMHnpxx2h1Kp2OZeGjXnIUEoBHpoSw	Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.6 Safari/605.1.15	172.20.0.7	2026-01-12 00:52:09.502994+00	2026-01-19 00:52:09.727621+00	\N
9	2	lC0wF4Jv7igFFUm931c4j9xzRhjKd0e2oYfdlBTBb3Q	curl/8.5.0	172.20.0.6	2026-01-12 02:38:55.325058+00	2026-01-19 02:38:55.585925+00	\N
10	2	vpiA_R8COqSkrw76MZBzlNrBNOLOC7qUTsc0Qj4tQ_U	curl/8.5.0	172.20.0.6	2026-01-12 02:39:03.516403+00	2026-01-19 02:39:03.758787+00	\N
11	2	iB_0IaSwKlGBuT0UDPUAMxXCvdXum3Ch0Vb9ryneTuM	curl/8.5.0	172.20.0.6	2026-01-12 02:39:04.011737+00	2026-01-19 02:39:04.239264+00	\N
12	2	GLmg8bcU1NynX7cRUWRDWwXAImwpL2AawLQg41BfjVM	curl/8.5.0	172.20.0.6	2026-01-12 02:39:09.287656+00	2026-01-19 02:39:09.515105+00	\N
13	2	OyPIRq35lLqS5ePfR34GvMXNzL3XL1Fe-CwZg3-l7X4	curl/8.5.0	172.20.0.6	2026-01-12 02:39:15.904979+00	2026-01-19 02:39:16.127763+00	\N
3	1	IkADkwLTOwio2E0_MaBH5_mA8dIIyVBM4r226YzF-MQ	Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36	172.20.0.7	2026-01-11 22:31:26.369375+00	2026-01-18 22:31:26.59679+00	2026-01-12 02:51:31.512466+00
14	2	3KGCrHHa1TzU4uoNAAalBjHxe950DahdWVgSWUMjLfs	Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36	172.20.0.7	2026-01-12 02:51:54.250898+00	2026-01-19 02:51:54.481513+00	\N
15	1	jKmtLhMX2sNrIIXGjBv-4IJWsObBdwEy1DjIPSPmilI	Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36	172.20.0.7	2026-01-12 03:43:48.877399+00	2026-01-19 03:43:49.123356+00	2026-01-12 04:31:02.767077+00
16	1	dbrf9Vc9Q3aZ0PYna8fxT4qfwrJL5tZuw8ZThcxlGOI	Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36	172.20.0.7	2026-01-12 04:31:08.304293+00	2026-01-19 04:31:08.540533+00	\N
8	1	AyMsVAc0uRUSET4ICFQkqw90jKpeikV_l8WHHKLFHWY	Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36	172.20.0.7	2026-01-12 01:00:45.173463+00	2026-01-19 01:00:45.401576+00	2026-01-12 04:32:58.605067+00
17	1	8qdEFzhBkIrhDkk3e9K-eAHEAIakZE7L25H9DEEoeps	Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36	172.20.0.4	2026-01-12 11:30:39.157179+00	2026-01-19 11:30:39.418875+00	\N
\.


--
-- Data for Name: role_permissions; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.role_permissions (id, role, permission_id) FROM stdin;
\.


--
-- Data for Name: role_required_skills; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.role_required_skills (id, role, skill_id, required_level, is_mandatory, created_at) FROM stdin;
\.


--
-- Data for Name: role_settings; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.role_settings (id, role, max_checkouts, max_holds, max_renewals, checkout_duration_days, hold_duration_days, max_fine_amount, fine_exempt, use_reading_minutes, minutes_per_day_overdue, max_reading_minutes_owed, can_use_digital_resources, can_access_adult_content, can_book_meeting_rooms, can_use_3d_printer, requires_guardian, home_delivery_eligible) FROM stdin;
\.


--
-- Data for Name: selection_list_items; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.selection_list_items (id, title, author, isbn, cover_url, estimated_price, source, source_id, priority, requested_by_id, notes, created_at) FROM stdin;
\.


--
-- Data for Name: skill_assessment_questions; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.skill_assessment_questions (id, skill_id, question_text, question_type, options, difficulty_level, explanation, sort_order) FROM stdin;
\.


--
-- Data for Name: skills; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.skills (id, name, description, category, is_active, created_at) FROM stdin;
\.


--
-- Data for Name: staff_bios; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.staff_bios (id, staff_name, role, bio, photo_url, fun_fact, favorite_book, years_of_service, is_visible, sort_order, user_id, created_at, updated_at) FROM stdin;
1	Marlene	Library Director	Marlene has been with Little Schitt Creek Library for over 20 years, serving as director since 2015. She believes libraries are about people, not just books, and has championed programs that serve the whole community.	\N	Once found a $500 bill being used as a bookmark (returned it to the patron!)	To Kill a Mockingbird by Harper Lee	20	t	1	\N	2026-01-11 22:08:11.795176+00	2026-01-11 22:08:11.795176+00
2	Derek	Assistant Director	Derek joined the library in 2018 after years in corporate management. He oversees operations, technology, and keeps everything running smoothly behind the scenes.	\N	Former semi-professional chess player	The Martian by Andy Weir	5	t	2	\N	2026-01-11 22:08:11.795176+00	2026-01-11 22:08:11.795176+00
3	Patty	Reference Librarian	Patty has 40 years of experience and can match any patron with their perfect book. She's a walking encyclopedia of reader's advisory and local history.	\N	Has read over 10,000 books in her lifetime (she keeps a list)	Lonesome Dove by Larry McMurtry	40	t	3	\N	2026-01-11 22:08:11.795176+00	2026-01-11 22:08:11.795176+00
4	Thel	Circulation Manager	Thel runs the circulation desk with warmth and efficiency. She knows every regular patron by name and always has a smile ready.	\N	Holds the record for fastest checkout (47 items in under 3 minutes)	Little Women by Louisa May Alcott	12	t	4	\N	2026-01-11 22:08:11.795176+00	2026-01-11 22:08:11.795176+00
5	Jasmine	Youth Services Librarian	Jasmine brings energy and creativity to children's programming. From story time to STEM activities, she makes the library magical for young patrons.	\N	Does all the voices during story time (kids' favorite is her dragon)	Where the Wild Things Are by Maurice Sendak	7	t	5	\N	2026-01-11 22:08:11.795176+00	2026-01-11 22:08:11.795176+00
6	Donna Fay	Elmdale Branch Manager	Donna Fay manages the Elmdale branch and is famous for her Friday cookies. She believes a library should feel like home, and at Elmdale, it does.	\N	Her snickerdoodle recipe won the county fair three years running	The Guernsey Literary and Potato Peel Pie Society	15	t	6	\N	2026-01-11 22:08:11.795176+00	2026-01-11 22:08:11.795176+00
\.


--
-- Data for Name: tracker_authors; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.tracker_authors (id, name, google_id, open_library_id, bio, image_url, last_scanned_at, scan_frequency_days, is_active, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: tracker_books; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.tracker_books (id, author_id, title, normalized_title, subtitle, description, release_date, is_date_exact, status, isbn_13, isbn_10, google_books_id, open_library_key, age_rating, raw_categories, publisher, page_count, language, list_price, currency, cover_url, thumbnail_url, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: user_achievements; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.user_achievements (id, user_id, achievement_id, earned_at) FROM stdin;
\.


--
-- Data for Name: user_follows; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.user_follows (id, user_id, author_id, profile_type, notify_on_release, notify_days_before, created_at) FROM stdin;
\.


--
-- Data for Name: user_preferences; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.user_preferences (id, user_id, theme, font_size, dyslexia_font, reduced_motion, high_contrast, focus_mode, hide_streaks, hide_gamification, preferred_content_variant, updated_at) FROM stdin;
\.


--
-- Data for Name: user_skills; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.user_skills (id, user_id, skill_id, current_level, assessed_at, updated_at) FROM stdin;
\.


--
-- Data for Name: user_stats; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.user_stats (id, user_id, total_xp, current_streak, longest_streak, last_activity_date, lessons_completed, courses_completed, labs_completed, updated_at) FROM stdin;
\.


--
-- Data for Name: users; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.users (id, email, password_hash, first_name, last_name, role, is_active, library_card, phone, address, reading_minutes_owed, reading_minutes_logged, failed_login_attempts, locked_until, reset_token, reset_token_expires, email_verified, verification_token, track_reading_history, created_at, updated_at) FROM stdin;
1	admin@littleschitt.com	$2b$12$hqfoUSlVzAIvha7aUFahhuJPUAv6mKMyo5sWUyJakH9UENvnJ6Ie2	Admin	User	SUPER_ADMIN	t	LSC-ADMIN001	\N	\N	0	0	0	\N	\N	\N	t	\N	f	2026-01-11 22:12:39.430281+00	2026-01-12 01:13:02.299503+00
3	patron@test.com	$2b$12$BcLhRazjuUDTlo4LV8nv1e718YIEMKwtR/X7407H8HOsenuZzdkZW	Jane	Reader	PATRON	t	\N	\N	\N	0	0	0	\N	\N	\N	f	\N	f	2026-01-12 02:38:00.217071+00	\N
4	director@test.com	$2b$12$fgfIU3yNXKeCa8lb0TOnaufYE0djqU5fqJXE27inBc.UZcLOxcnpO	Library	Director	ADMIN	t	\N	\N	\N	0	0	0	\N	\N	\N	f	\N	f	2026-01-12 02:38:00.217071+00	\N
2	staff@test.com	$2b$12$f0x/OfKWcDPUFzpCWqJcZeqMwDNrCOuHEsnN00J2dpf2vHVPs0eQW	Test	Staff	STAFF	t	\N	\N	\N	0	0	0	\N	\N	\N	f	\N	f	2026-01-12 02:38:00.217071+00	2026-01-12 02:51:54.250898+00
5	alice.wilson@test.com	$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewY5lk3v8oj/BQB2	Alice	Wilson	PATRON	t	LSC100001	(613) 555-1001	123 Main St, Little Schitt Creek, ON	0	0	0	\N	\N	\N	t	\N	t	2026-01-12 03:50:15.097156+00	\N
6	bob.chen@test.com	$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewY5lk3v8oj/BQB2	Bob	Chen	PATRON	t	LSC100002	(613) 555-1002	456 Oak Ave, Little Schitt Creek, ON	0	0	0	\N	\N	\N	t	\N	t	2026-01-12 03:50:15.097156+00	\N
7	carol.rodriguez@test.com	$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewY5lk3v8oj/BQB2	Carol	Rodriguez	PATRON	t	LSC100003	(613) 555-1003	789 Maple Dr, Little Schitt Creek, ON	0	0	0	\N	\N	\N	t	\N	t	2026-01-12 03:50:15.097156+00	\N
8	david.kim@test.com	$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewY5lk3v8oj/BQB2	David	Kim	PATRON	t	LSC100004	(613) 555-1004	321 Pine St, Little Schitt Creek, ON	0	0	0	\N	\N	\N	t	\N	t	2026-01-12 03:50:15.097156+00	\N
9	emma.johnson@test.com	$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewY5lk3v8oj/BQB2	Emma	Johnson	PATRON	t	LSC100005	(613) 555-1005	654 Elm Rd, Little Schitt Creek, ON	0	0	0	\N	\N	\N	t	\N	t	2026-01-12 03:50:15.097156+00	\N
10	frank.patel@test.com	$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewY5lk3v8oj/BQB2	Frank	Patel	PATRON	t	LSC100006	(613) 555-1006	987 Cedar Ln, Little Schitt Creek, ON	0	0	0	\N	\N	\N	t	\N	t	2026-01-12 03:50:15.097156+00	\N
11	grace.thompson@test.com	$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewY5lk3v8oj/BQB2	Grace	Thompson	PATRON	t	LSC100007	(613) 555-1007	147 Birch Way, Little Schitt Creek, ON	0	0	0	\N	\N	\N	t	\N	t	2026-01-12 03:50:15.097156+00	\N
12	henry.martinez@test.com	$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewY5lk3v8oj/BQB2	Henry	Martinez	PATRON	t	LSC100008	(613) 555-1008	258 Spruce Ct, Little Schitt Creek, ON	0	0	0	\N	\N	\N	t	\N	t	2026-01-12 03:50:15.097156+00	\N
13	iris.lee@test.com	$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewY5lk3v8oj/BQB2	Iris	Lee	PATRON	t	LSC100009	(613) 555-1009	369 Willow Pl, Little Schitt Creek, ON	0	0	0	\N	\N	\N	t	\N	t	2026-01-12 03:50:15.097156+00	\N
14	jack.anderson@test.com	$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewY5lk3v8oj/BQB2	Jack	Anderson	PATRON	t	LSC100010	(613) 555-1010	741 Ash Blvd, Little Schitt Creek, ON	0	0	0	\N	\N	\N	t	\N	t	2026-01-12 03:50:15.097156+00	\N
\.


--
-- Data for Name: vendors; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.vendors (id, name, contact_name, email, phone, address, account_number, notes, is_active, created_at, updated_at) FROM stdin;
1	Ingram	kg			\N	\N	\N	t	2026-01-12 01:08:18.864508+00	\N
3	Ingram Content Group	\N	customerservice@ingramcontent.com	1-800-937-8000	One Ingram Blvd, La Vergne, TN 37086	\N	Large wholesale book distributor	t	2026-01-12 02:38:00.217071+00	\N
4	Scholastic Inc.	\N	education@scholastic.com	1-800-268-3860	557 Broadway, New York, NY 10012	\N	Children's books and educational materials	t	2026-01-12 02:38:00.217071+00	\N
5	Penguin Random House	\N	orders@penguinrandomhouse.com	1-800-733-3000	1745 Broadway, New York, NY 10019	\N	Major trade publisher	t	2026-01-12 02:38:00.217071+00	\N
6	HarperCollins Publishers	\N	orders@harpercollins.com	1-800-242-7737	195 Broadway, New York, NY 10007	\N	Big Five publisher	t	2026-01-12 02:38:00.217071+00	\N
\.


--
-- Data for Name: weeding_candidates; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.weeding_candidates (id, item_copy_id, status, reason, reason_notes, last_checkout_date, total_checkouts, years_since_acquisition, condition_score, auto_generated, reviewed_by_id, reviewed_at, review_notes, approved_by_id, approved_at, approval_notes, rejected_by_id, rejected_at, rejection_reason, disposal_method, disposal_date, disposal_notes, disposal_recipient, created_at, created_by_id) FROM stdin;
\.


--
-- Name: achievements_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.achievements_id_seq', 1, false);


--
-- Name: agenda_items_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.agenda_items_id_seq', 1, false);


--
-- Name: ai_tools_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.ai_tools_id_seq', 4, true);


--
-- Name: announcements_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.announcements_id_seq', 1, false);


--
-- Name: audit_scans_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.audit_scans_id_seq', 1, false);


--
-- Name: board_documents_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.board_documents_id_seq', 1, false);


--
-- Name: board_meeting_briefs_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.board_meeting_briefs_id_seq', 1, false);


--
-- Name: board_meetings_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.board_meetings_id_seq', 1, false);


--
-- Name: board_members_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.board_members_id_seq', 1, false);


--
-- Name: board_minutes_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.board_minutes_id_seq', 1, false);


--
-- Name: board_votes_cast_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.board_votes_cast_id_seq', 1, false);


--
-- Name: board_votes_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.board_votes_id_seq', 1, false);


--
-- Name: catalog_items_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.catalog_items_id_seq', 82, true);


--
-- Name: cataloging_queue_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.cataloging_queue_id_seq', 1, false);


--
-- Name: certificates_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.certificates_id_seq', 1, false);


--
-- Name: checkouts_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.checkouts_id_seq', 5, true);


--
-- Name: cohort_members_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.cohort_members_id_seq', 1, false);


--
-- Name: cohort_trainings_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.cohort_trainings_id_seq', 1, false);


--
-- Name: cohorts_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.cohorts_id_seq', 1, false);


--
-- Name: condition_changes_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.condition_changes_id_seq', 1, false);


--
-- Name: cookie_of_week_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.cookie_of_week_id_seq', 1, true);


--
-- Name: courses_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.courses_id_seq', 1, false);


--
-- Name: enrollments_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.enrollments_id_seq', 1, false);


--
-- Name: ernie_sightings_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.ernie_sightings_id_seq', 1, true);


--
-- Name: event_registrations_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.event_registrations_id_seq', 1, false);


--
-- Name: events_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.events_id_seq', 3, true);


--
-- Name: favorites_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.favorites_id_seq', 1, false);


--
-- Name: fines_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.fines_id_seq', 1, false);


--
-- Name: funds_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.funds_id_seq', 7, true);


--
-- Name: holds_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.holds_id_seq', 3, true);


--
-- Name: inventory_audits_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.inventory_audits_id_seq', 1, true);


--
-- Name: item_copies_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.item_copies_id_seq', 1, false);


--
-- Name: item_lifecycle_events_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.item_lifecycle_events_id_seq', 1, false);


--
-- Name: knowledge_entries_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.knowledge_entries_id_seq', 7, true);


--
-- Name: lab_completions_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.lab_completions_id_seq', 1, false);


--
-- Name: learning_labs_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.learning_labs_id_seq', 1, false);


--
-- Name: learning_paths_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.learning_paths_id_seq', 1, false);


--
-- Name: lesson_progress_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.lesson_progress_id_seq', 1, false);


--
-- Name: lesson_resources_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.lesson_resources_id_seq', 1, false);


--
-- Name: lesson_variants_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.lesson_variants_id_seq', 1, false);


--
-- Name: lessons_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.lessons_id_seq', 1, false);


--
-- Name: list_items_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.list_items_id_seq', 1, false);


--
-- Name: meeting_action_items_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.meeting_action_items_id_seq', 1, false);


--
-- Name: meeting_attendance_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.meeting_attendance_id_seq', 1, false);


--
-- Name: modules_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.modules_id_seq', 1, false);


--
-- Name: organization_features_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.organization_features_id_seq', 1, false);


--
-- Name: path_courses_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.path_courses_id_seq', 1, false);


--
-- Name: path_enrollments_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.path_enrollments_id_seq', 1, false);


--
-- Name: permissions_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.permissions_id_seq', 1, false);


--
-- Name: purchase_order_items_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.purchase_order_items_id_seq', 1, true);


--
-- Name: purchase_orders_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.purchase_orders_id_seq', 5, true);


--
-- Name: quiz_attempts_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.quiz_attempts_id_seq', 1, false);


--
-- Name: quiz_questions_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.quiz_questions_id_seq', 1, false);


--
-- Name: reading_achievements_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.reading_achievements_id_seq', 1, false);


--
-- Name: reading_exports_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.reading_exports_id_seq', 1, false);


--
-- Name: reading_lists_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.reading_lists_id_seq', 1, false);


--
-- Name: reading_log_entries_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.reading_log_entries_id_seq', 1, false);


--
-- Name: reading_logs_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.reading_logs_id_seq', 1, false);


--
-- Name: reading_programs_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.reading_programs_id_seq', 1, false);


--
-- Name: reading_registrations_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.reading_registrations_id_seq', 1, false);


--
-- Name: reading_stats_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.reading_stats_id_seq', 1, false);


--
-- Name: refresh_tokens_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.refresh_tokens_id_seq', 17, true);


--
-- Name: role_permissions_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.role_permissions_id_seq', 1, false);


--
-- Name: role_required_skills_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.role_required_skills_id_seq', 1, false);


--
-- Name: role_settings_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.role_settings_id_seq', 1, false);


--
-- Name: selection_list_items_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.selection_list_items_id_seq', 1, true);


--
-- Name: skill_assessment_questions_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.skill_assessment_questions_id_seq', 1, false);


--
-- Name: skills_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.skills_id_seq', 1, false);


--
-- Name: staff_bios_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.staff_bios_id_seq', 6, true);


--
-- Name: user_achievements_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.user_achievements_id_seq', 1, false);


--
-- Name: user_follows_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.user_follows_id_seq', 1, false);


--
-- Name: user_preferences_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.user_preferences_id_seq', 1, false);


--
-- Name: user_skills_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.user_skills_id_seq', 1, false);


--
-- Name: user_stats_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.user_stats_id_seq', 1, false);


--
-- Name: users_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.users_id_seq', 14, true);


--
-- Name: vendors_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.vendors_id_seq', 6, true);


--
-- Name: weeding_candidates_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.weeding_candidates_id_seq', 1, false);


--
-- Name: achievements achievements_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.achievements
    ADD CONSTRAINT achievements_pkey PRIMARY KEY (id);


--
-- Name: agenda_items agenda_items_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.agenda_items
    ADD CONSTRAINT agenda_items_pkey PRIMARY KEY (id);


--
-- Name: ai_tools ai_tools_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.ai_tools
    ADD CONSTRAINT ai_tools_pkey PRIMARY KEY (id);


--
-- Name: alembic_version alembic_version_pkc; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.alembic_version
    ADD CONSTRAINT alembic_version_pkc PRIMARY KEY (version_num);


--
-- Name: announcements announcements_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.announcements
    ADD CONSTRAINT announcements_pkey PRIMARY KEY (id);


--
-- Name: audit_scans audit_scans_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.audit_scans
    ADD CONSTRAINT audit_scans_pkey PRIMARY KEY (id);


--
-- Name: board_documents board_documents_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.board_documents
    ADD CONSTRAINT board_documents_pkey PRIMARY KEY (id);


--
-- Name: board_meeting_briefs board_meeting_briefs_meeting_id_key; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.board_meeting_briefs
    ADD CONSTRAINT board_meeting_briefs_meeting_id_key UNIQUE (meeting_id);


--
-- Name: board_meeting_briefs board_meeting_briefs_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.board_meeting_briefs
    ADD CONSTRAINT board_meeting_briefs_pkey PRIMARY KEY (id);


--
-- Name: board_meetings board_meetings_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.board_meetings
    ADD CONSTRAINT board_meetings_pkey PRIMARY KEY (id);


--
-- Name: board_members board_members_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.board_members
    ADD CONSTRAINT board_members_pkey PRIMARY KEY (id);


--
-- Name: board_minutes board_minutes_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.board_minutes
    ADD CONSTRAINT board_minutes_pkey PRIMARY KEY (id);


--
-- Name: board_votes_cast board_votes_cast_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.board_votes_cast
    ADD CONSTRAINT board_votes_cast_pkey PRIMARY KEY (id);


--
-- Name: board_votes board_votes_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.board_votes
    ADD CONSTRAINT board_votes_pkey PRIMARY KEY (id);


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
-- Name: cataloging_queue cataloging_queue_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.cataloging_queue
    ADD CONSTRAINT cataloging_queue_pkey PRIMARY KEY (id);


--
-- Name: certificates certificates_certificate_number_key; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.certificates
    ADD CONSTRAINT certificates_certificate_number_key UNIQUE (certificate_number);


--
-- Name: certificates certificates_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.certificates
    ADD CONSTRAINT certificates_pkey PRIMARY KEY (id);


--
-- Name: checkouts checkouts_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.checkouts
    ADD CONSTRAINT checkouts_pkey PRIMARY KEY (id);


--
-- Name: cohort_members cohort_members_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.cohort_members
    ADD CONSTRAINT cohort_members_pkey PRIMARY KEY (id);


--
-- Name: cohort_trainings cohort_trainings_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.cohort_trainings
    ADD CONSTRAINT cohort_trainings_pkey PRIMARY KEY (id);


--
-- Name: cohorts cohorts_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.cohorts
    ADD CONSTRAINT cohorts_pkey PRIMARY KEY (id);


--
-- Name: condition_changes condition_changes_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.condition_changes
    ADD CONSTRAINT condition_changes_pkey PRIMARY KEY (id);


--
-- Name: cookie_of_week cookie_of_week_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.cookie_of_week
    ADD CONSTRAINT cookie_of_week_pkey PRIMARY KEY (id);


--
-- Name: courses courses_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.courses
    ADD CONSTRAINT courses_pkey PRIMARY KEY (id);


--
-- Name: enrollments enrollments_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.enrollments
    ADD CONSTRAINT enrollments_pkey PRIMARY KEY (id);


--
-- Name: ernie_sightings ernie_sightings_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.ernie_sightings
    ADD CONSTRAINT ernie_sightings_pkey PRIMARY KEY (id);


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
-- Name: favorites favorites_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.favorites
    ADD CONSTRAINT favorites_pkey PRIMARY KEY (id);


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
-- Name: knowledge_entries knowledge_entries_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.knowledge_entries
    ADD CONSTRAINT knowledge_entries_pkey PRIMARY KEY (id);


--
-- Name: lab_completions lab_completions_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.lab_completions
    ADD CONSTRAINT lab_completions_pkey PRIMARY KEY (id);


--
-- Name: learning_labs learning_labs_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.learning_labs
    ADD CONSTRAINT learning_labs_pkey PRIMARY KEY (id);


--
-- Name: learning_paths learning_paths_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.learning_paths
    ADD CONSTRAINT learning_paths_pkey PRIMARY KEY (id);


--
-- Name: lesson_progress lesson_progress_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.lesson_progress
    ADD CONSTRAINT lesson_progress_pkey PRIMARY KEY (id);


--
-- Name: lesson_resources lesson_resources_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.lesson_resources
    ADD CONSTRAINT lesson_resources_pkey PRIMARY KEY (id);


--
-- Name: lesson_variants lesson_variants_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.lesson_variants
    ADD CONSTRAINT lesson_variants_pkey PRIMARY KEY (id);


--
-- Name: lessons lessons_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.lessons
    ADD CONSTRAINT lessons_pkey PRIMARY KEY (id);


--
-- Name: list_items list_items_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.list_items
    ADD CONSTRAINT list_items_pkey PRIMARY KEY (id);


--
-- Name: meeting_action_items meeting_action_items_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.meeting_action_items
    ADD CONSTRAINT meeting_action_items_pkey PRIMARY KEY (id);


--
-- Name: meeting_attendance meeting_attendance_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.meeting_attendance
    ADD CONSTRAINT meeting_attendance_pkey PRIMARY KEY (id);


--
-- Name: modules modules_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.modules
    ADD CONSTRAINT modules_pkey PRIMARY KEY (id);


--
-- Name: organization_features organization_features_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.organization_features
    ADD CONSTRAINT organization_features_pkey PRIMARY KEY (id);


--
-- Name: path_courses path_courses_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.path_courses
    ADD CONSTRAINT path_courses_pkey PRIMARY KEY (id);


--
-- Name: path_enrollments path_enrollments_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.path_enrollments
    ADD CONSTRAINT path_enrollments_pkey PRIMARY KEY (id);


--
-- Name: permissions permissions_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.permissions
    ADD CONSTRAINT permissions_pkey PRIMARY KEY (id);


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
-- Name: quiz_attempts quiz_attempts_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.quiz_attempts
    ADD CONSTRAINT quiz_attempts_pkey PRIMARY KEY (id);


--
-- Name: quiz_questions quiz_questions_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.quiz_questions
    ADD CONSTRAINT quiz_questions_pkey PRIMARY KEY (id);


--
-- Name: reading_achievements reading_achievements_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.reading_achievements
    ADD CONSTRAINT reading_achievements_pkey PRIMARY KEY (id);


--
-- Name: reading_exports reading_exports_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.reading_exports
    ADD CONSTRAINT reading_exports_pkey PRIMARY KEY (id);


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
-- Name: reading_logs reading_logs_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.reading_logs
    ADD CONSTRAINT reading_logs_pkey PRIMARY KEY (id);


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
-- Name: reading_stats reading_stats_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.reading_stats
    ADD CONSTRAINT reading_stats_pkey PRIMARY KEY (id);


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
-- Name: role_required_skills role_required_skills_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.role_required_skills
    ADD CONSTRAINT role_required_skills_pkey PRIMARY KEY (id);


--
-- Name: role_settings role_settings_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.role_settings
    ADD CONSTRAINT role_settings_pkey PRIMARY KEY (id);


--
-- Name: selection_list_items selection_list_items_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.selection_list_items
    ADD CONSTRAINT selection_list_items_pkey PRIMARY KEY (id);


--
-- Name: skill_assessment_questions skill_assessment_questions_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.skill_assessment_questions
    ADD CONSTRAINT skill_assessment_questions_pkey PRIMARY KEY (id);


--
-- Name: skills skills_name_key; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.skills
    ADD CONSTRAINT skills_name_key UNIQUE (name);


--
-- Name: skills skills_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.skills
    ADD CONSTRAINT skills_pkey PRIMARY KEY (id);


--
-- Name: staff_bios staff_bios_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.staff_bios
    ADD CONSTRAINT staff_bios_pkey PRIMARY KEY (id);


--
-- Name: tracker_authors tracker_authors_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.tracker_authors
    ADD CONSTRAINT tracker_authors_pkey PRIMARY KEY (id);


--
-- Name: tracker_books tracker_books_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.tracker_books
    ADD CONSTRAINT tracker_books_pkey PRIMARY KEY (id);


--
-- Name: certificates uq_certificate; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.certificates
    ADD CONSTRAINT uq_certificate UNIQUE (user_id, course_id);


--
-- Name: enrollments uq_enrollment; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.enrollments
    ADD CONSTRAINT uq_enrollment UNIQUE (user_id, course_id);


--
-- Name: lab_completions uq_lab_completion; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.lab_completions
    ADD CONSTRAINT uq_lab_completion UNIQUE (user_id, lab_id);


--
-- Name: lesson_progress uq_lesson_progress; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.lesson_progress
    ADD CONSTRAINT uq_lesson_progress UNIQUE (user_id, lesson_id);


--
-- Name: list_items uq_list_catalog_item; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.list_items
    ADD CONSTRAINT uq_list_catalog_item UNIQUE (list_id, catalog_item_id);


--
-- Name: path_courses uq_path_course; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.path_courses
    ADD CONSTRAINT uq_path_course UNIQUE (learning_path_id, course_id);


--
-- Name: role_required_skills uq_role_skill; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.role_required_skills
    ADD CONSTRAINT uq_role_skill UNIQUE (role, skill_id);


--
-- Name: user_achievements uq_user_achievement; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.user_achievements
    ADD CONSTRAINT uq_user_achievement UNIQUE (user_id, achievement_id);


--
-- Name: user_follows uq_user_author_follow; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.user_follows
    ADD CONSTRAINT uq_user_author_follow UNIQUE (user_id, author_id);


--
-- Name: favorites uq_user_catalog_favorite; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.favorites
    ADD CONSTRAINT uq_user_catalog_favorite UNIQUE (user_id, catalog_item_id);


--
-- Name: holds uq_user_item_hold; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.holds
    ADD CONSTRAINT uq_user_item_hold UNIQUE (user_id, item_id);


--
-- Name: path_enrollments uq_user_path; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.path_enrollments
    ADD CONSTRAINT uq_user_path UNIQUE (user_id, learning_path_id);


--
-- Name: user_skills uq_user_skill; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.user_skills
    ADD CONSTRAINT uq_user_skill UNIQUE (user_id, skill_id);


--
-- Name: user_achievements user_achievements_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.user_achievements
    ADD CONSTRAINT user_achievements_pkey PRIMARY KEY (id);


--
-- Name: user_follows user_follows_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.user_follows
    ADD CONSTRAINT user_follows_pkey PRIMARY KEY (id);


--
-- Name: user_preferences user_preferences_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.user_preferences
    ADD CONSTRAINT user_preferences_pkey PRIMARY KEY (id);


--
-- Name: user_preferences user_preferences_user_id_key; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.user_preferences
    ADD CONSTRAINT user_preferences_user_id_key UNIQUE (user_id);


--
-- Name: user_skills user_skills_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.user_skills
    ADD CONSTRAINT user_skills_pkey PRIMARY KEY (id);


--
-- Name: user_stats user_stats_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.user_stats
    ADD CONSTRAINT user_stats_pkey PRIMARY KEY (id);


--
-- Name: user_stats user_stats_user_id_key; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.user_stats
    ADD CONSTRAINT user_stats_user_id_key UNIQUE (user_id);


--
-- Name: users users_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_pkey PRIMARY KEY (id);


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
-- Name: idx_knowledge_category_featured; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX idx_knowledge_category_featured ON public.knowledge_entries USING btree (category, is_featured);


--
-- Name: idx_knowledge_readalike; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX idx_knowledge_readalike ON public.knowledge_entries USING btree (if_you_liked, then_try);


--
-- Name: ix_achievements_category; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_achievements_category ON public.achievements USING btree (category);


--
-- Name: ix_achievements_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_achievements_id ON public.achievements USING btree (id);


--
-- Name: ix_achievements_slug; Type: INDEX; Schema: public; Owner: lsc
--

CREATE UNIQUE INDEX ix_achievements_slug ON public.achievements USING btree (slug);


--
-- Name: ix_agenda_items_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_agenda_items_id ON public.agenda_items USING btree (id);


--
-- Name: ix_agenda_items_meeting_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_agenda_items_meeting_id ON public.agenda_items USING btree (meeting_id);


--
-- Name: ix_ai_tools_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_ai_tools_id ON public.ai_tools USING btree (id);


--
-- Name: ix_ai_tools_tool_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE UNIQUE INDEX ix_ai_tools_tool_id ON public.ai_tools USING btree (tool_id);


--
-- Name: ix_announcements_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_announcements_id ON public.announcements USING btree (id);


--
-- Name: ix_audit_scans_audit_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_audit_scans_audit_id ON public.audit_scans USING btree (audit_id);


--
-- Name: ix_audit_scans_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_audit_scans_id ON public.audit_scans USING btree (id);


--
-- Name: ix_board_documents_document_type; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_board_documents_document_type ON public.board_documents USING btree (document_type);


--
-- Name: ix_board_documents_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_board_documents_id ON public.board_documents USING btree (id);


--
-- Name: ix_board_documents_is_current_version; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_board_documents_is_current_version ON public.board_documents USING btree (is_current_version);


--
-- Name: ix_board_documents_is_public; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_board_documents_is_public ON public.board_documents USING btree (is_public);


--
-- Name: ix_board_documents_meeting_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_board_documents_meeting_id ON public.board_documents USING btree (meeting_id);


--
-- Name: ix_board_documents_status; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_board_documents_status ON public.board_documents USING btree (status);


--
-- Name: ix_board_meeting_briefs_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_board_meeting_briefs_id ON public.board_meeting_briefs USING btree (id);


--
-- Name: ix_board_meetings_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_board_meetings_id ON public.board_meetings USING btree (id);


--
-- Name: ix_board_meetings_meeting_type; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_board_meetings_meeting_type ON public.board_meetings USING btree (meeting_type);


--
-- Name: ix_board_meetings_scheduled_date; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_board_meetings_scheduled_date ON public.board_meetings USING btree (scheduled_date);


--
-- Name: ix_board_members_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_board_members_id ON public.board_members USING btree (id);


--
-- Name: ix_board_members_is_current; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_board_members_is_current ON public.board_members USING btree (is_current);


--
-- Name: ix_board_minutes_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_board_minutes_id ON public.board_minutes USING btree (id);


--
-- Name: ix_board_minutes_meeting_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE UNIQUE INDEX ix_board_minutes_meeting_id ON public.board_minutes USING btree (meeting_id);


--
-- Name: ix_board_minutes_status; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_board_minutes_status ON public.board_minutes USING btree (status);


--
-- Name: ix_board_votes_cast_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_board_votes_cast_id ON public.board_votes_cast USING btree (id);


--
-- Name: ix_board_votes_cast_vote_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_board_votes_cast_vote_id ON public.board_votes_cast USING btree (vote_id);


--
-- Name: ix_board_votes_closes_at; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_board_votes_closes_at ON public.board_votes USING btree (closes_at);


--
-- Name: ix_board_votes_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_board_votes_id ON public.board_votes USING btree (id);


--
-- Name: ix_board_votes_meeting_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_board_votes_meeting_id ON public.board_votes USING btree (meeting_id);


--
-- Name: ix_board_votes_opens_at; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_board_votes_opens_at ON public.board_votes USING btree (opens_at);


--
-- Name: ix_board_votes_status; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_board_votes_status ON public.board_votes USING btree (status);


--
-- Name: ix_catalog_items_author; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_catalog_items_author ON public.catalog_items USING btree (author);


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
-- Name: ix_catalog_items_title; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_catalog_items_title ON public.catalog_items USING btree (title);


--
-- Name: ix_cataloging_queue_assigned_to_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_cataloging_queue_assigned_to_id ON public.cataloging_queue USING btree (assigned_to_id);


--
-- Name: ix_cataloging_queue_catalog_item_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_cataloging_queue_catalog_item_id ON public.cataloging_queue USING btree (catalog_item_id);


--
-- Name: ix_cataloging_queue_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_cataloging_queue_id ON public.cataloging_queue USING btree (id);


--
-- Name: ix_cataloging_queue_purchase_order_item_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_cataloging_queue_purchase_order_item_id ON public.cataloging_queue USING btree (purchase_order_item_id);


--
-- Name: ix_cataloging_queue_status; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_cataloging_queue_status ON public.cataloging_queue USING btree (status);


--
-- Name: ix_certificates_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_certificates_id ON public.certificates USING btree (id);


--
-- Name: ix_checkouts_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_checkouts_id ON public.checkouts USING btree (id);


--
-- Name: ix_checkouts_item_copy_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_checkouts_item_copy_id ON public.checkouts USING btree (item_copy_id);


--
-- Name: ix_checkouts_item_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_checkouts_item_id ON public.checkouts USING btree (item_id);


--
-- Name: ix_checkouts_user_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_checkouts_user_id ON public.checkouts USING btree (user_id);


--
-- Name: ix_cohort_members_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_cohort_members_id ON public.cohort_members USING btree (id);


--
-- Name: ix_cohort_trainings_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_cohort_trainings_id ON public.cohort_trainings USING btree (id);


--
-- Name: ix_cohorts_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_cohorts_id ON public.cohorts USING btree (id);


--
-- Name: ix_condition_changes_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_condition_changes_id ON public.condition_changes USING btree (id);


--
-- Name: ix_condition_changes_item_copy_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_condition_changes_item_copy_id ON public.condition_changes USING btree (item_copy_id);


--
-- Name: ix_cookie_of_week_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_cookie_of_week_id ON public.cookie_of_week USING btree (id);


--
-- Name: ix_cookie_of_week_week_of; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_cookie_of_week_week_of ON public.cookie_of_week USING btree (week_of);


--
-- Name: ix_courses_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_courses_id ON public.courses USING btree (id);


--
-- Name: ix_enrollments_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_enrollments_id ON public.enrollments USING btree (id);


--
-- Name: ix_ernie_sightings_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_ernie_sightings_id ON public.ernie_sightings USING btree (id);


--
-- Name: ix_event_registrations_event_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_event_registrations_event_id ON public.event_registrations USING btree (event_id);


--
-- Name: ix_event_registrations_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_event_registrations_id ON public.event_registrations USING btree (id);


--
-- Name: ix_events_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_events_id ON public.events USING btree (id);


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
-- Name: ix_fines_checkout_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_fines_checkout_id ON public.fines USING btree (checkout_id);


--
-- Name: ix_fines_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_fines_id ON public.fines USING btree (id);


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
-- Name: ix_holds_item_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_holds_item_id ON public.holds USING btree (item_id);


--
-- Name: ix_holds_user_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_holds_user_id ON public.holds USING btree (user_id);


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
-- Name: ix_item_lifecycle_events_created_at; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_item_lifecycle_events_created_at ON public.item_lifecycle_events USING btree (created_at);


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
-- Name: ix_knowledge_entries_category; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_knowledge_entries_category ON public.knowledge_entries USING btree (category);


--
-- Name: ix_knowledge_entries_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_knowledge_entries_id ON public.knowledge_entries USING btree (id);


--
-- Name: ix_lab_completions_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_lab_completions_id ON public.lab_completions USING btree (id);


--
-- Name: ix_lab_completions_user_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_lab_completions_user_id ON public.lab_completions USING btree (user_id);


--
-- Name: ix_learning_labs_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_learning_labs_id ON public.learning_labs USING btree (id);


--
-- Name: ix_learning_labs_slug; Type: INDEX; Schema: public; Owner: lsc
--

CREATE UNIQUE INDEX ix_learning_labs_slug ON public.learning_labs USING btree (slug);


--
-- Name: ix_learning_paths_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_learning_paths_id ON public.learning_paths USING btree (id);


--
-- Name: ix_lesson_progress_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_lesson_progress_id ON public.lesson_progress USING btree (id);


--
-- Name: ix_lesson_resources_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_lesson_resources_id ON public.lesson_resources USING btree (id);


--
-- Name: ix_lesson_variants_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_lesson_variants_id ON public.lesson_variants USING btree (id);


--
-- Name: ix_lessons_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_lessons_id ON public.lessons USING btree (id);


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
-- Name: ix_meeting_action_items_due_date; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_meeting_action_items_due_date ON public.meeting_action_items USING btree (due_date);


--
-- Name: ix_meeting_action_items_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_meeting_action_items_id ON public.meeting_action_items USING btree (id);


--
-- Name: ix_meeting_action_items_meeting_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_meeting_action_items_meeting_id ON public.meeting_action_items USING btree (meeting_id);


--
-- Name: ix_meeting_action_items_priority; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_meeting_action_items_priority ON public.meeting_action_items USING btree (priority);


--
-- Name: ix_meeting_action_items_status; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_meeting_action_items_status ON public.meeting_action_items USING btree (status);


--
-- Name: ix_meeting_attendance_attendance_status; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_meeting_attendance_attendance_status ON public.meeting_attendance USING btree (attendance_status);


--
-- Name: ix_meeting_attendance_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_meeting_attendance_id ON public.meeting_attendance USING btree (id);


--
-- Name: ix_meeting_attendance_meeting_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_meeting_attendance_meeting_id ON public.meeting_attendance USING btree (meeting_id);


--
-- Name: ix_meeting_attendance_user_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_meeting_attendance_user_id ON public.meeting_attendance USING btree (user_id);


--
-- Name: ix_modules_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_modules_id ON public.modules USING btree (id);


--
-- Name: ix_path_courses_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_path_courses_id ON public.path_courses USING btree (id);


--
-- Name: ix_path_enrollments_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_path_enrollments_id ON public.path_enrollments USING btree (id);


--
-- Name: ix_permissions_code; Type: INDEX; Schema: public; Owner: lsc
--

CREATE UNIQUE INDEX ix_permissions_code ON public.permissions USING btree (code);


--
-- Name: ix_permissions_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_permissions_id ON public.permissions USING btree (id);


--
-- Name: ix_purchase_order_items_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_purchase_order_items_id ON public.purchase_order_items USING btree (id);


--
-- Name: ix_purchase_order_items_purchase_order_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_purchase_order_items_purchase_order_id ON public.purchase_order_items USING btree (purchase_order_id);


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
-- Name: ix_quiz_attempts_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_quiz_attempts_id ON public.quiz_attempts USING btree (id);


--
-- Name: ix_quiz_questions_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_quiz_questions_id ON public.quiz_questions USING btree (id);


--
-- Name: ix_reading_achievements_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_reading_achievements_id ON public.reading_achievements USING btree (id);


--
-- Name: ix_reading_achievements_program_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_reading_achievements_program_id ON public.reading_achievements USING btree (program_id);


--
-- Name: ix_reading_achievements_user_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_reading_achievements_user_id ON public.reading_achievements USING btree (user_id);


--
-- Name: ix_reading_exports_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_reading_exports_id ON public.reading_exports USING btree (id);


--
-- Name: ix_reading_exports_user_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_reading_exports_user_id ON public.reading_exports USING btree (user_id);


--
-- Name: ix_reading_exports_verification_code; Type: INDEX; Schema: public; Owner: lsc
--

CREATE UNIQUE INDEX ix_reading_exports_verification_code ON public.reading_exports USING btree (verification_code);


--
-- Name: ix_reading_lists_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_reading_lists_id ON public.reading_lists USING btree (id);


--
-- Name: ix_reading_lists_user_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_reading_lists_user_id ON public.reading_lists USING btree (user_id);


--
-- Name: ix_reading_log_entries_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_reading_log_entries_id ON public.reading_log_entries USING btree (id);


--
-- Name: ix_reading_log_entries_registration_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_reading_log_entries_registration_id ON public.reading_log_entries USING btree (registration_id);


--
-- Name: ix_reading_logs_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_reading_logs_id ON public.reading_logs USING btree (id);


--
-- Name: ix_reading_logs_user_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_reading_logs_user_id ON public.reading_logs USING btree (user_id);


--
-- Name: ix_reading_programs_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_reading_programs_id ON public.reading_programs USING btree (id);


--
-- Name: ix_reading_registrations_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_reading_registrations_id ON public.reading_registrations USING btree (id);


--
-- Name: ix_reading_registrations_program_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_reading_registrations_program_id ON public.reading_registrations USING btree (program_id);


--
-- Name: ix_reading_registrations_user_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_reading_registrations_user_id ON public.reading_registrations USING btree (user_id);


--
-- Name: ix_reading_stats_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_reading_stats_id ON public.reading_stats USING btree (id);


--
-- Name: ix_reading_stats_user_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE UNIQUE INDEX ix_reading_stats_user_id ON public.reading_stats USING btree (user_id);


--
-- Name: ix_refresh_tokens_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_refresh_tokens_id ON public.refresh_tokens USING btree (id);


--
-- Name: ix_refresh_tokens_token; Type: INDEX; Schema: public; Owner: lsc
--

CREATE UNIQUE INDEX ix_refresh_tokens_token ON public.refresh_tokens USING btree (token);


--
-- Name: ix_role_permissions_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_role_permissions_id ON public.role_permissions USING btree (id);


--
-- Name: ix_role_permissions_role; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_role_permissions_role ON public.role_permissions USING btree (role);


--
-- Name: ix_role_required_skills_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_role_required_skills_id ON public.role_required_skills USING btree (id);


--
-- Name: ix_role_required_skills_role; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_role_required_skills_role ON public.role_required_skills USING btree (role);


--
-- Name: ix_role_settings_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_role_settings_id ON public.role_settings USING btree (id);


--
-- Name: ix_role_settings_role; Type: INDEX; Schema: public; Owner: lsc
--

CREATE UNIQUE INDEX ix_role_settings_role ON public.role_settings USING btree (role);


--
-- Name: ix_selection_list_items_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_selection_list_items_id ON public.selection_list_items USING btree (id);


--
-- Name: ix_selection_list_items_isbn; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_selection_list_items_isbn ON public.selection_list_items USING btree (isbn);


--
-- Name: ix_skill_assessment_questions_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_skill_assessment_questions_id ON public.skill_assessment_questions USING btree (id);


--
-- Name: ix_skills_category; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_skills_category ON public.skills USING btree (category);


--
-- Name: ix_skills_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_skills_id ON public.skills USING btree (id);


--
-- Name: ix_staff_bios_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_staff_bios_id ON public.staff_bios USING btree (id);


--
-- Name: ix_tracker_authors_google_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_tracker_authors_google_id ON public.tracker_authors USING btree (google_id);


--
-- Name: ix_tracker_authors_name; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_tracker_authors_name ON public.tracker_authors USING btree (name);


--
-- Name: ix_tracker_authors_open_library_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_tracker_authors_open_library_id ON public.tracker_authors USING btree (open_library_id);


--
-- Name: ix_tracker_books_author_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_tracker_books_author_id ON public.tracker_books USING btree (author_id);


--
-- Name: ix_tracker_books_isbn_13; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_tracker_books_isbn_13 ON public.tracker_books USING btree (isbn_13);


--
-- Name: ix_tracker_books_normalized_title; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_tracker_books_normalized_title ON public.tracker_books USING btree (normalized_title);


--
-- Name: ix_tracker_books_release_date; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_tracker_books_release_date ON public.tracker_books USING btree (release_date);


--
-- Name: ix_tracker_books_status; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_tracker_books_status ON public.tracker_books USING btree (status);


--
-- Name: ix_user_achievements_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_user_achievements_id ON public.user_achievements USING btree (id);


--
-- Name: ix_user_achievements_user_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_user_achievements_user_id ON public.user_achievements USING btree (user_id);


--
-- Name: ix_user_follows_author_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_user_follows_author_id ON public.user_follows USING btree (author_id);


--
-- Name: ix_user_follows_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_user_follows_id ON public.user_follows USING btree (id);


--
-- Name: ix_user_follows_user_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_user_follows_user_id ON public.user_follows USING btree (user_id);


--
-- Name: ix_user_preferences_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_user_preferences_id ON public.user_preferences USING btree (id);


--
-- Name: ix_user_skills_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_user_skills_id ON public.user_skills USING btree (id);


--
-- Name: ix_user_skills_user_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_user_skills_user_id ON public.user_skills USING btree (user_id);


--
-- Name: ix_user_stats_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_user_stats_id ON public.user_stats USING btree (id);


--
-- Name: ix_users_email; Type: INDEX; Schema: public; Owner: lsc
--

CREATE UNIQUE INDEX ix_users_email ON public.users USING btree (email);


--
-- Name: ix_users_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_users_id ON public.users USING btree (id);


--
-- Name: ix_users_library_card; Type: INDEX; Schema: public; Owner: lsc
--

CREATE UNIQUE INDEX ix_users_library_card ON public.users USING btree (library_card);


--
-- Name: ix_users_reset_token; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_users_reset_token ON public.users USING btree (reset_token);


--
-- Name: ix_vendors_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_vendors_id ON public.vendors USING btree (id);


--
-- Name: ix_vendors_name; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_vendors_name ON public.vendors USING btree (name);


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
-- Name: agenda_items agenda_items_created_by_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.agenda_items
    ADD CONSTRAINT agenda_items_created_by_id_fkey FOREIGN KEY (created_by_id) REFERENCES public.users(id);


--
-- Name: agenda_items agenda_items_meeting_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.agenda_items
    ADD CONSTRAINT agenda_items_meeting_id_fkey FOREIGN KEY (meeting_id) REFERENCES public.board_meetings(id) ON DELETE CASCADE;


--
-- Name: agenda_items agenda_items_parent_item_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.agenda_items
    ADD CONSTRAINT agenda_items_parent_item_id_fkey FOREIGN KEY (parent_item_id) REFERENCES public.agenda_items(id);


--
-- Name: ai_tools ai_tools_created_by_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.ai_tools
    ADD CONSTRAINT ai_tools_created_by_id_fkey FOREIGN KEY (created_by_id) REFERENCES public.users(id);


--
-- Name: ai_tools ai_tools_updated_by_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.ai_tools
    ADD CONSTRAINT ai_tools_updated_by_id_fkey FOREIGN KEY (updated_by_id) REFERENCES public.users(id);


--
-- Name: announcements announcements_created_by_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.announcements
    ADD CONSTRAINT announcements_created_by_id_fkey FOREIGN KEY (created_by_id) REFERENCES public.users(id);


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
-- Name: board_documents board_documents_created_by_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.board_documents
    ADD CONSTRAINT board_documents_created_by_id_fkey FOREIGN KEY (created_by_id) REFERENCES public.users(id);


--
-- Name: board_documents board_documents_meeting_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.board_documents
    ADD CONSTRAINT board_documents_meeting_id_fkey FOREIGN KEY (meeting_id) REFERENCES public.board_meetings(id) ON DELETE SET NULL;


--
-- Name: board_documents board_documents_previous_version_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.board_documents
    ADD CONSTRAINT board_documents_previous_version_id_fkey FOREIGN KEY (previous_version_id) REFERENCES public.board_documents(id);


--
-- Name: board_documents board_documents_published_by_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.board_documents
    ADD CONSTRAINT board_documents_published_by_id_fkey FOREIGN KEY (published_by_id) REFERENCES public.users(id);


--
-- Name: board_meeting_briefs board_meeting_briefs_created_by_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.board_meeting_briefs
    ADD CONSTRAINT board_meeting_briefs_created_by_id_fkey FOREIGN KEY (created_by_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: board_meeting_briefs board_meeting_briefs_meeting_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.board_meeting_briefs
    ADD CONSTRAINT board_meeting_briefs_meeting_id_fkey FOREIGN KEY (meeting_id) REFERENCES public.board_meetings(id) ON DELETE CASCADE;


--
-- Name: board_meetings board_meetings_created_by_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.board_meetings
    ADD CONSTRAINT board_meetings_created_by_id_fkey FOREIGN KEY (created_by_id) REFERENCES public.users(id);


--
-- Name: board_meetings board_meetings_minutes_approved_by_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.board_meetings
    ADD CONSTRAINT board_meetings_minutes_approved_by_id_fkey FOREIGN KEY (minutes_approved_by_id) REFERENCES public.users(id);


--
-- Name: board_minutes board_minutes_approved_by_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.board_minutes
    ADD CONSTRAINT board_minutes_approved_by_id_fkey FOREIGN KEY (approved_by_id) REFERENCES public.users(id);


--
-- Name: board_minutes board_minutes_created_by_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.board_minutes
    ADD CONSTRAINT board_minutes_created_by_id_fkey FOREIGN KEY (created_by_id) REFERENCES public.users(id);


--
-- Name: board_minutes board_minutes_meeting_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.board_minutes
    ADD CONSTRAINT board_minutes_meeting_id_fkey FOREIGN KEY (meeting_id) REFERENCES public.board_meetings(id) ON DELETE CASCADE;


--
-- Name: board_minutes board_minutes_prepared_by_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.board_minutes
    ADD CONSTRAINT board_minutes_prepared_by_id_fkey FOREIGN KEY (prepared_by_id) REFERENCES public.users(id);


--
-- Name: board_votes_cast board_votes_cast_board_member_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.board_votes_cast
    ADD CONSTRAINT board_votes_cast_board_member_id_fkey FOREIGN KEY (board_member_id) REFERENCES public.users(id);


--
-- Name: board_votes_cast board_votes_cast_vote_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.board_votes_cast
    ADD CONSTRAINT board_votes_cast_vote_id_fkey FOREIGN KEY (vote_id) REFERENCES public.board_votes(id) ON DELETE CASCADE;


--
-- Name: board_votes board_votes_closed_by_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.board_votes
    ADD CONSTRAINT board_votes_closed_by_id_fkey FOREIGN KEY (closed_by_id) REFERENCES public.users(id);


--
-- Name: board_votes board_votes_created_by_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.board_votes
    ADD CONSTRAINT board_votes_created_by_id_fkey FOREIGN KEY (created_by_id) REFERENCES public.users(id);


--
-- Name: board_votes board_votes_meeting_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.board_votes
    ADD CONSTRAINT board_votes_meeting_id_fkey FOREIGN KEY (meeting_id) REFERENCES public.board_meetings(id) ON DELETE SET NULL;


--
-- Name: catalog_items catalog_items_cataloged_by_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.catalog_items
    ADD CONSTRAINT catalog_items_cataloged_by_id_fkey FOREIGN KEY (cataloged_by_id) REFERENCES public.users(id);


--
-- Name: cataloging_queue cataloging_queue_assigned_to_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.cataloging_queue
    ADD CONSTRAINT cataloging_queue_assigned_to_id_fkey FOREIGN KEY (assigned_to_id) REFERENCES public.users(id);


--
-- Name: cataloging_queue cataloging_queue_catalog_item_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.cataloging_queue
    ADD CONSTRAINT cataloging_queue_catalog_item_id_fkey FOREIGN KEY (catalog_item_id) REFERENCES public.catalog_items(id);


--
-- Name: cataloging_queue cataloging_queue_purchase_order_item_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.cataloging_queue
    ADD CONSTRAINT cataloging_queue_purchase_order_item_id_fkey FOREIGN KEY (purchase_order_item_id) REFERENCES public.purchase_order_items(id);


--
-- Name: certificates certificates_course_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.certificates
    ADD CONSTRAINT certificates_course_id_fkey FOREIGN KEY (course_id) REFERENCES public.courses(id) ON DELETE CASCADE;


--
-- Name: certificates certificates_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.certificates
    ADD CONSTRAINT certificates_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: checkouts checkouts_item_copy_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.checkouts
    ADD CONSTRAINT checkouts_item_copy_id_fkey FOREIGN KEY (item_copy_id) REFERENCES public.item_copies(id);


--
-- Name: checkouts checkouts_item_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.checkouts
    ADD CONSTRAINT checkouts_item_id_fkey FOREIGN KEY (item_id) REFERENCES public.catalog_items(id);


--
-- Name: checkouts checkouts_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.checkouts
    ADD CONSTRAINT checkouts_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- Name: cohort_members cohort_members_cohort_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.cohort_members
    ADD CONSTRAINT cohort_members_cohort_id_fkey FOREIGN KEY (cohort_id) REFERENCES public.cohorts(id) ON DELETE CASCADE;


--
-- Name: cohort_members cohort_members_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.cohort_members
    ADD CONSTRAINT cohort_members_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: cohort_trainings cohort_trainings_cohort_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.cohort_trainings
    ADD CONSTRAINT cohort_trainings_cohort_id_fkey FOREIGN KEY (cohort_id) REFERENCES public.cohorts(id) ON DELETE CASCADE;


--
-- Name: cohort_trainings cohort_trainings_course_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.cohort_trainings
    ADD CONSTRAINT cohort_trainings_course_id_fkey FOREIGN KEY (course_id) REFERENCES public.courses(id) ON DELETE CASCADE;


--
-- Name: cohorts cohorts_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.cohorts
    ADD CONSTRAINT cohorts_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.users(id) ON DELETE SET NULL;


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
-- Name: cookie_of_week cookie_of_week_set_by_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.cookie_of_week
    ADD CONSTRAINT cookie_of_week_set_by_id_fkey FOREIGN KEY (set_by_id) REFERENCES public.users(id);


--
-- Name: enrollments enrollments_course_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.enrollments
    ADD CONSTRAINT enrollments_course_id_fkey FOREIGN KEY (course_id) REFERENCES public.courses(id) ON DELETE CASCADE;


--
-- Name: enrollments enrollments_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.enrollments
    ADD CONSTRAINT enrollments_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: ernie_sightings ernie_sightings_reported_by_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.ernie_sightings
    ADD CONSTRAINT ernie_sightings_reported_by_id_fkey FOREIGN KEY (reported_by_id) REFERENCES public.users(id);


--
-- Name: event_registrations event_registrations_event_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.event_registrations
    ADD CONSTRAINT event_registrations_event_id_fkey FOREIGN KEY (event_id) REFERENCES public.events(id) ON DELETE CASCADE;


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
-- Name: fines fines_checkout_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.fines
    ADD CONSTRAINT fines_checkout_id_fkey FOREIGN KEY (checkout_id) REFERENCES public.checkouts(id);


--
-- Name: fines fines_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.fines
    ADD CONSTRAINT fines_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- Name: fines fines_waived_by_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.fines
    ADD CONSTRAINT fines_waived_by_id_fkey FOREIGN KEY (waived_by_id) REFERENCES public.users(id);


--
-- Name: holds holds_item_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.holds
    ADD CONSTRAINT holds_item_id_fkey FOREIGN KEY (item_id) REFERENCES public.catalog_items(id);


--
-- Name: holds holds_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.holds
    ADD CONSTRAINT holds_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id);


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
-- Name: knowledge_entries knowledge_entries_added_by_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.knowledge_entries
    ADD CONSTRAINT knowledge_entries_added_by_id_fkey FOREIGN KEY (added_by_id) REFERENCES public.users(id);


--
-- Name: lab_completions lab_completions_lab_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.lab_completions
    ADD CONSTRAINT lab_completions_lab_id_fkey FOREIGN KEY (lab_id) REFERENCES public.learning_labs(id) ON DELETE CASCADE;


--
-- Name: lab_completions lab_completions_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.lab_completions
    ADD CONSTRAINT lab_completions_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: learning_paths learning_paths_created_by_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.learning_paths
    ADD CONSTRAINT learning_paths_created_by_id_fkey FOREIGN KEY (created_by_id) REFERENCES public.users(id);


--
-- Name: lesson_progress lesson_progress_lesson_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.lesson_progress
    ADD CONSTRAINT lesson_progress_lesson_id_fkey FOREIGN KEY (lesson_id) REFERENCES public.lessons(id) ON DELETE CASCADE;


--
-- Name: lesson_progress lesson_progress_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.lesson_progress
    ADD CONSTRAINT lesson_progress_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: lesson_resources lesson_resources_lesson_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.lesson_resources
    ADD CONSTRAINT lesson_resources_lesson_id_fkey FOREIGN KEY (lesson_id) REFERENCES public.lessons(id) ON DELETE CASCADE;


--
-- Name: lesson_variants lesson_variants_lesson_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.lesson_variants
    ADD CONSTRAINT lesson_variants_lesson_id_fkey FOREIGN KEY (lesson_id) REFERENCES public.lessons(id) ON DELETE CASCADE;


--
-- Name: lessons lessons_module_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.lessons
    ADD CONSTRAINT lessons_module_id_fkey FOREIGN KEY (module_id) REFERENCES public.modules(id) ON DELETE CASCADE;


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
-- Name: meeting_action_items meeting_action_items_agenda_item_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.meeting_action_items
    ADD CONSTRAINT meeting_action_items_agenda_item_id_fkey FOREIGN KEY (agenda_item_id) REFERENCES public.agenda_items(id) ON DELETE SET NULL;


--
-- Name: meeting_action_items meeting_action_items_assigned_by_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.meeting_action_items
    ADD CONSTRAINT meeting_action_items_assigned_by_id_fkey FOREIGN KEY (assigned_by_id) REFERENCES public.users(id);


--
-- Name: meeting_action_items meeting_action_items_assigned_to_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.meeting_action_items
    ADD CONSTRAINT meeting_action_items_assigned_to_id_fkey FOREIGN KEY (assigned_to_id) REFERENCES public.users(id);


--
-- Name: meeting_action_items meeting_action_items_board_update_meeting_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.meeting_action_items
    ADD CONSTRAINT meeting_action_items_board_update_meeting_id_fkey FOREIGN KEY (board_update_meeting_id) REFERENCES public.board_meetings(id);


--
-- Name: meeting_action_items meeting_action_items_created_by_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.meeting_action_items
    ADD CONSTRAINT meeting_action_items_created_by_id_fkey FOREIGN KEY (created_by_id) REFERENCES public.users(id);


--
-- Name: meeting_action_items meeting_action_items_meeting_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.meeting_action_items
    ADD CONSTRAINT meeting_action_items_meeting_id_fkey FOREIGN KEY (meeting_id) REFERENCES public.board_meetings(id) ON DELETE CASCADE;


--
-- Name: meeting_attendance meeting_attendance_created_by_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.meeting_attendance
    ADD CONSTRAINT meeting_attendance_created_by_id_fkey FOREIGN KEY (created_by_id) REFERENCES public.users(id);


--
-- Name: meeting_attendance meeting_attendance_excused_by_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.meeting_attendance
    ADD CONSTRAINT meeting_attendance_excused_by_id_fkey FOREIGN KEY (excused_by_id) REFERENCES public.users(id);


--
-- Name: meeting_attendance meeting_attendance_meeting_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.meeting_attendance
    ADD CONSTRAINT meeting_attendance_meeting_id_fkey FOREIGN KEY (meeting_id) REFERENCES public.board_meetings(id) ON DELETE CASCADE;


--
-- Name: meeting_attendance meeting_attendance_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.meeting_attendance
    ADD CONSTRAINT meeting_attendance_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- Name: modules modules_course_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.modules
    ADD CONSTRAINT modules_course_id_fkey FOREIGN KEY (course_id) REFERENCES public.courses(id) ON DELETE CASCADE;


--
-- Name: organization_features organization_features_updated_by_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.organization_features
    ADD CONSTRAINT organization_features_updated_by_id_fkey FOREIGN KEY (updated_by_id) REFERENCES public.users(id);


--
-- Name: path_courses path_courses_course_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.path_courses
    ADD CONSTRAINT path_courses_course_id_fkey FOREIGN KEY (course_id) REFERENCES public.courses(id) ON DELETE CASCADE;


--
-- Name: path_courses path_courses_learning_path_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.path_courses
    ADD CONSTRAINT path_courses_learning_path_id_fkey FOREIGN KEY (learning_path_id) REFERENCES public.learning_paths(id) ON DELETE CASCADE;


--
-- Name: path_enrollments path_enrollments_learning_path_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.path_enrollments
    ADD CONSTRAINT path_enrollments_learning_path_id_fkey FOREIGN KEY (learning_path_id) REFERENCES public.learning_paths(id) ON DELETE CASCADE;


--
-- Name: path_enrollments path_enrollments_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.path_enrollments
    ADD CONSTRAINT path_enrollments_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: purchase_order_items purchase_order_items_catalog_item_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.purchase_order_items
    ADD CONSTRAINT purchase_order_items_catalog_item_id_fkey FOREIGN KEY (catalog_item_id) REFERENCES public.catalog_items(id);


--
-- Name: purchase_order_items purchase_order_items_purchase_order_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.purchase_order_items
    ADD CONSTRAINT purchase_order_items_purchase_order_id_fkey FOREIGN KEY (purchase_order_id) REFERENCES public.purchase_orders(id) ON DELETE CASCADE;


--
-- Name: purchase_orders purchase_orders_approved_by_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.purchase_orders
    ADD CONSTRAINT purchase_orders_approved_by_id_fkey FOREIGN KEY (approved_by_id) REFERENCES public.users(id);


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
-- Name: quiz_attempts quiz_attempts_lesson_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.quiz_attempts
    ADD CONSTRAINT quiz_attempts_lesson_id_fkey FOREIGN KEY (lesson_id) REFERENCES public.lessons(id) ON DELETE CASCADE;


--
-- Name: quiz_attempts quiz_attempts_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.quiz_attempts
    ADD CONSTRAINT quiz_attempts_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: quiz_questions quiz_questions_lesson_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.quiz_questions
    ADD CONSTRAINT quiz_questions_lesson_id_fkey FOREIGN KEY (lesson_id) REFERENCES public.lessons(id) ON DELETE CASCADE;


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
-- Name: reading_exports reading_exports_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.reading_exports
    ADD CONSTRAINT reading_exports_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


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
-- Name: reading_logs reading_logs_reviewed_by_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.reading_logs
    ADD CONSTRAINT reading_logs_reviewed_by_id_fkey FOREIGN KEY (reviewed_by_id) REFERENCES public.users(id);


--
-- Name: reading_logs reading_logs_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.reading_logs
    ADD CONSTRAINT reading_logs_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- Name: reading_programs reading_programs_created_by_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.reading_programs
    ADD CONSTRAINT reading_programs_created_by_id_fkey FOREIGN KEY (created_by_id) REFERENCES public.users(id);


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
-- Name: reading_stats reading_stats_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.reading_stats
    ADD CONSTRAINT reading_stats_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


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
-- Name: role_required_skills role_required_skills_skill_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.role_required_skills
    ADD CONSTRAINT role_required_skills_skill_id_fkey FOREIGN KEY (skill_id) REFERENCES public.skills(id) ON DELETE CASCADE;


--
-- Name: selection_list_items selection_list_items_requested_by_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.selection_list_items
    ADD CONSTRAINT selection_list_items_requested_by_id_fkey FOREIGN KEY (requested_by_id) REFERENCES public.users(id);


--
-- Name: skill_assessment_questions skill_assessment_questions_skill_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.skill_assessment_questions
    ADD CONSTRAINT skill_assessment_questions_skill_id_fkey FOREIGN KEY (skill_id) REFERENCES public.skills(id) ON DELETE CASCADE;


--
-- Name: staff_bios staff_bios_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.staff_bios
    ADD CONSTRAINT staff_bios_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- Name: tracker_books tracker_books_author_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.tracker_books
    ADD CONSTRAINT tracker_books_author_id_fkey FOREIGN KEY (author_id) REFERENCES public.tracker_authors(id) ON DELETE CASCADE;


--
-- Name: user_achievements user_achievements_achievement_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.user_achievements
    ADD CONSTRAINT user_achievements_achievement_id_fkey FOREIGN KEY (achievement_id) REFERENCES public.achievements(id) ON DELETE CASCADE;


--
-- Name: user_achievements user_achievements_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.user_achievements
    ADD CONSTRAINT user_achievements_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: user_follows user_follows_author_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.user_follows
    ADD CONSTRAINT user_follows_author_id_fkey FOREIGN KEY (author_id) REFERENCES public.tracker_authors(id) ON DELETE CASCADE;


--
-- Name: user_follows user_follows_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.user_follows
    ADD CONSTRAINT user_follows_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: user_preferences user_preferences_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.user_preferences
    ADD CONSTRAINT user_preferences_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: user_skills user_skills_skill_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.user_skills
    ADD CONSTRAINT user_skills_skill_id_fkey FOREIGN KEY (skill_id) REFERENCES public.skills(id) ON DELETE CASCADE;


--
-- Name: user_skills user_skills_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.user_skills
    ADD CONSTRAINT user_skills_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: user_stats user_stats_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.user_stats
    ADD CONSTRAINT user_stats_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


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
-- Name: SCHEMA public; Type: ACL; Schema: -; Owner: lsc
--

REVOKE USAGE ON SCHEMA public FROM PUBLIC;
GRANT ALL ON SCHEMA public TO PUBLIC;


--
-- PostgreSQL database dump complete
--

\unrestrict NXYvXcx0iztz3YAQFmoigZzHJ5Da8M2cc6D1DDxYcnbYmgeUVmRWeRDHfdouWwr

