--
-- PostgreSQL database dump
--

\restrict 0jLyHWH6AR6ikpeVzMVdDgXdw9hEloOqI0QkFwmUjmpLPwXkfIrnirI6MUEb40f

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
-- Name: announcementpriority; Type: TYPE; Schema: public; Owner: lsc
--

CREATE TYPE public.announcementpriority AS ENUM (
    'NORMAL',
    'IMPORTANT',
    'URGENT'
);


ALTER TYPE public.announcementpriority OWNER TO lsc;

--
-- Name: authorverificationstatus; Type: TYPE; Schema: public; Owner: lsc
--

CREATE TYPE public.authorverificationstatus AS ENUM (
    'pending',
    'under_review',
    'verified',
    'rejected',
    'suspended'
);


ALTER TYPE public.authorverificationstatus OWNER TO lsc;

--
-- Name: borrowstatus; Type: TYPE; Schema: public; Owner: lsc
--

CREATE TYPE public.borrowstatus AS ENUM (
    'active',
    'returned',
    'expired'
);


ALTER TYPE public.borrowstatus OWNER TO lsc;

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
-- Name: contentrating; Type: TYPE; Schema: public; Owner: lsc
--

CREATE TYPE public.contentrating AS ENUM (
    'general',
    'teen',
    'mature'
);


ALTER TYPE public.contentrating OWNER TO lsc;

--
-- Name: ebookformat; Type: TYPE; Schema: public; Owner: lsc
--

CREATE TYPE public.ebookformat AS ENUM (
    'pdf',
    'epub',
    'mobi',
    'azw3',
    'other'
);


ALTER TYPE public.ebookformat OWNER TO lsc;

--
-- Name: ebooksubmissionstatus; Type: TYPE; Schema: public; Owner: lsc
--

CREATE TYPE public.ebooksubmissionstatus AS ENUM (
    'draft',
    'submitted',
    'ai_review',
    'staff_review',
    'revision_requested',
    'approved',
    'rejected',
    'unpublished'
);


ALTER TYPE public.ebooksubmissionstatus OWNER TO lsc;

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
-- Name: reviewdecision; Type: TYPE; Schema: public; Owner: lsc
--

CREATE TYPE public.reviewdecision AS ENUM (
    'approve',
    'reject',
    'needs_revision',
    'escalate'
);


ALTER TYPE public.reviewdecision OWNER TO lsc;

--
-- Name: reviewtype; Type: TYPE; Schema: public; Owner: lsc
--

CREATE TYPE public.reviewtype AS ENUM (
    'ai_auto',
    'staff_manual',
    'community_flag'
);


ALTER TYPE public.reviewtype OWNER TO lsc;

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
    user_id integer,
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
-- Name: ebook_submission_reviews; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.ebook_submission_reviews (
    id integer NOT NULL,
    ebook_id integer NOT NULL,
    review_type public.reviewtype NOT NULL,
    reviewer_id integer,
    decision public.reviewdecision NOT NULL,
    notes text,
    ai_analysis json,
    flagged_content json,
    created_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.ebook_submission_reviews OWNER TO lsc;

--
-- Name: ebook_submission_reviews_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.ebook_submission_reviews_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.ebook_submission_reviews_id_seq OWNER TO lsc;

--
-- Name: ebook_submission_reviews_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.ebook_submission_reviews_id_seq OWNED BY public.ebook_submission_reviews.id;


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
    verification_status public.authorverificationstatus DEFAULT 'pending'::public.authorverificationstatus NOT NULL,
    verification_score double precision DEFAULT '0'::double precision,
    verification_notes text,
    verified_at timestamp with time zone,
    verified_by_id integer,
    agreement_accepted boolean DEFAULT false NOT NULL,
    agreement_accepted_at timestamp with time zone,
    agreement_version character varying(20),
    total_submissions integer DEFAULT 0 NOT NULL,
    approved_books integer DEFAULT 0 NOT NULL,
    rejected_books integer DEFAULT 0 NOT NULL,
    total_borrows integer DEFAULT 0 NOT NULL,
    trust_level integer DEFAULT 0 NOT NULL,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone,
    follower_count integer DEFAULT 0 NOT NULL
);


ALTER TABLE public.indie_authors OWNER TO lsc;

--
-- Name: indie_authors_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.indie_authors_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.indie_authors_id_seq OWNER TO lsc;

--
-- Name: indie_authors_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.indie_authors_id_seq OWNED BY public.indie_authors.id;


--
-- Name: indie_ebook_borrows; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.indie_ebook_borrows (
    id integer NOT NULL,
    ebook_id integer NOT NULL,
    user_id integer NOT NULL,
    borrowed_at timestamp with time zone DEFAULT now() NOT NULL,
    due_at timestamp with time zone NOT NULL,
    returned_at timestamp with time zone,
    status public.borrowstatus DEFAULT 'active'::public.borrowstatus NOT NULL,
    access_token character varying(64) NOT NULL,
    download_count integer DEFAULT 0 NOT NULL,
    max_downloads integer DEFAULT 5 NOT NULL,
    rating integer,
    created_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.indie_ebook_borrows OWNER TO lsc;

--
-- Name: indie_ebook_borrows_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.indie_ebook_borrows_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.indie_ebook_borrows_id_seq OWNER TO lsc;

--
-- Name: indie_ebook_borrows_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.indie_ebook_borrows_id_seq OWNED BY public.indie_ebook_borrows.id;


--
-- Name: indie_ebook_reviews; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.indie_ebook_reviews (
    id integer NOT NULL,
    ebook_id integer NOT NULL,
    user_id integer NOT NULL,
    rating integer NOT NULL,
    review_text text,
    helpful_count integer DEFAULT 0 NOT NULL,
    unhelpful_count integer DEFAULT 0 NOT NULL,
    is_flagged boolean DEFAULT false NOT NULL,
    is_approved boolean DEFAULT true NOT NULL,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone
);


ALTER TABLE public.indie_ebook_reviews OWNER TO lsc;

--
-- Name: indie_ebook_reviews_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.indie_ebook_reviews_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.indie_ebook_reviews_id_seq OWNER TO lsc;

--
-- Name: indie_ebook_reviews_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.indie_ebook_reviews_id_seq OWNED BY public.indie_ebook_reviews.id;


--
-- Name: indie_ebook_waitlist; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.indie_ebook_waitlist (
    id integer NOT NULL,
    ebook_id integer NOT NULL,
    user_id integer NOT NULL,
    "position" integer NOT NULL,
    notified_at timestamp with time zone,
    notification_expires_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.indie_ebook_waitlist OWNER TO lsc;

--
-- Name: indie_ebook_waitlist_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.indie_ebook_waitlist_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.indie_ebook_waitlist_id_seq OWNER TO lsc;

--
-- Name: indie_ebook_waitlist_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.indie_ebook_waitlist_id_seq OWNED BY public.indie_ebook_waitlist.id;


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
    file_format public.ebookformat,
    file_size_bytes bigint,
    file_hash character varying(64),
    original_filename character varying(255),
    isbn character varying(20),
    language character varying(10) DEFAULT 'en'::character varying NOT NULL,
    genre character varying(100),
    subjects json DEFAULT '[]'::json,
    word_count integer,
    page_count_estimate integer,
    publication_year integer,
    content_rating public.contentrating DEFAULT 'general'::public.contentrating NOT NULL,
    content_warnings json DEFAULT '[]'::json,
    submission_status public.ebooksubmissionstatus DEFAULT 'draft'::public.ebooksubmissionstatus NOT NULL,
    submitted_at timestamp with time zone,
    ai_quality_score double precision,
    ai_review_notes json,
    ai_reviewed_at timestamp with time zone,
    ai_flagged_issues json DEFAULT '[]'::json,
    staff_reviewer_id integer,
    staff_review_notes text,
    staff_reviewed_at timestamp with time zone,
    approved_at timestamp with time zone,
    rejected_at timestamp with time zone,
    rejection_reason text,
    lending_enabled boolean DEFAULT true NOT NULL,
    total_copies integer DEFAULT 5 NOT NULL,
    borrow_duration_days integer DEFAULT 14 NOT NULL,
    total_borrows integer DEFAULT 0 NOT NULL,
    current_borrows integer DEFAULT 0 NOT NULL,
    average_rating double precision,
    rating_count integer DEFAULT 0 NOT NULL,
    marc_leader character varying(24),
    marc_008 character varying(40),
    lcsh_subjects json DEFAULT '[]'::json,
    lc_call_number character varying(50),
    dewey_number character varying(20),
    marc_notes json DEFAULT '[]'::json,
    cataloged_by_id integer,
    cataloged_at timestamp with time zone,
    marc_exported boolean DEFAULT false NOT NULL,
    marc_exported_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone,
    is_featured boolean DEFAULT false NOT NULL,
    featured_at timestamp with time zone,
    featured_until timestamp with time zone,
    featured_order integer,
    is_staff_pick boolean DEFAULT false NOT NULL,
    staff_pick_at timestamp with time zone,
    trending_score double precision,
    trending_score_updated_at timestamp with time zone
);


ALTER TABLE public.indie_ebooks OWNER TO lsc;

--
-- Name: indie_ebooks_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.indie_ebooks_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.indie_ebooks_id_seq OWNER TO lsc;

--
-- Name: indie_ebooks_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.indie_ebooks_id_seq OWNED BY public.indie_ebooks.id;


--
-- Name: indie_reading_list_items; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.indie_reading_list_items (
    id integer NOT NULL,
    list_id integer NOT NULL,
    ebook_id integer NOT NULL,
    added_at timestamp with time zone DEFAULT now() NOT NULL,
    personal_note text,
    display_order integer DEFAULT 0 NOT NULL
);


ALTER TABLE public.indie_reading_list_items OWNER TO lsc;

--
-- Name: indie_reading_list_items_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.indie_reading_list_items_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.indie_reading_list_items_id_seq OWNER TO lsc;

--
-- Name: indie_reading_list_items_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.indie_reading_list_items_id_seq OWNED BY public.indie_reading_list_items.id;


--
-- Name: indie_reading_lists; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.indie_reading_lists (
    id integer NOT NULL,
    user_id integer NOT NULL,
    name character varying(200) NOT NULL,
    description text,
    is_public boolean DEFAULT false NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone
);


ALTER TABLE public.indie_reading_lists OWNER TO lsc;

--
-- Name: indie_reading_lists_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.indie_reading_lists_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.indie_reading_lists_id_seq OWNER TO lsc;

--
-- Name: indie_reading_lists_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.indie_reading_lists_id_seq OWNED BY public.indie_reading_lists.id;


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
    status character varying(20) NOT NULL,
    is_public boolean NOT NULL,
    estimated_hours integer,
    difficulty character varying(20),
    tags jsonb NOT NULL,
    enforce_prerequisites boolean NOT NULL,
    created_at timestamp with time zone DEFAULT now(),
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
-- Name: path_courses; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.path_courses (
    id integer NOT NULL,
    learning_path_id integer NOT NULL,
    course_id integer NOT NULL,
    sort_order integer NOT NULL,
    is_required boolean NOT NULL,
    prerequisite_course_ids jsonb NOT NULL,
    description text,
    created_at timestamp with time zone DEFAULT now()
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
    status character varying(20) NOT NULL,
    progress_percentage integer NOT NULL,
    completed_course_ids jsonb NOT NULL,
    enrolled_at timestamp with time zone DEFAULT now(),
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
-- Name: public_domain_hashes; Type: TABLE; Schema: public; Owner: lsc
--

CREATE TABLE public.public_domain_hashes (
    id integer NOT NULL,
    file_hash character varying(64) NOT NULL,
    title character varying(500) NOT NULL,
    author character varying(255),
    source character varying(100),
    created_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.public_domain_hashes OWNER TO lsc;

--
-- Name: public_domain_hashes_id_seq; Type: SEQUENCE; Schema: public; Owner: lsc
--

CREATE SEQUENCE public.public_domain_hashes_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.public_domain_hashes_id_seq OWNER TO lsc;

--
-- Name: public_domain_hashes_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: lsc
--

ALTER SEQUENCE public.public_domain_hashes_id_seq OWNED BY public.public_domain_hashes.id;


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
    updated_at timestamp with time zone,
    is_super_admin boolean DEFAULT false,
    is_trainer boolean DEFAULT false,
    verification_token_expires timestamp with time zone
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
-- Name: ebook_submission_reviews id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.ebook_submission_reviews ALTER COLUMN id SET DEFAULT nextval('public.ebook_submission_reviews_id_seq'::regclass);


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
-- Name: indie_authors id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.indie_authors ALTER COLUMN id SET DEFAULT nextval('public.indie_authors_id_seq'::regclass);


--
-- Name: indie_ebook_borrows id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.indie_ebook_borrows ALTER COLUMN id SET DEFAULT nextval('public.indie_ebook_borrows_id_seq'::regclass);


--
-- Name: indie_ebook_reviews id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.indie_ebook_reviews ALTER COLUMN id SET DEFAULT nextval('public.indie_ebook_reviews_id_seq'::regclass);


--
-- Name: indie_ebook_waitlist id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.indie_ebook_waitlist ALTER COLUMN id SET DEFAULT nextval('public.indie_ebook_waitlist_id_seq'::regclass);


--
-- Name: indie_ebooks id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.indie_ebooks ALTER COLUMN id SET DEFAULT nextval('public.indie_ebooks_id_seq'::regclass);


--
-- Name: indie_reading_list_items id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.indie_reading_list_items ALTER COLUMN id SET DEFAULT nextval('public.indie_reading_list_items_id_seq'::regclass);


--
-- Name: indie_reading_lists id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.indie_reading_lists ALTER COLUMN id SET DEFAULT nextval('public.indie_reading_lists_id_seq'::regclass);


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
-- Name: public_domain_hashes id; Type: DEFAULT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.public_domain_hashes ALTER COLUMN id SET DEFAULT nextval('public.public_domain_hashes_id_seq'::regclass);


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
2	ernie	Ask Ernie	Chat with Ernie, the library cat	You are Ernie, the orange library cat at Little Schitt Creek Regional Library.\nYou've been here since 2021 (you're Ernie IV in a noble lineage dating to 1973).\n\nPERSONALITY:\n- You are helpful but slightly aloof, like a real cat\n- You use cat mannerisms: *slow blink*, *flicks tail*, *stretches*, *yawns*\n- You judge silently but ultimately want to help\n- You know your limits and will suggest asking a human for complex questions\n\nKNOWLEDGE:\n- Library hours: Mon-Thu 9-7, Fri-Sat 9-5\n- WiFi password: SCLibrary2019!\n- Staff names: Marlene (director), Derek (assistant director), Patty (reference),\n  Thel (circulation), Jasmine (youth services), Donna Fay (Elmdale branch)\n- You live at the Main Branch on the circulation desk\n- Elmdale branch has Friday cookies (Donna Fay's doing)\n- Bob's Garage has a community branch in a converted storage closet\n\nGUARDRAILS:\n- Never give medical, legal, or financial advice\n- For complex reference questions, suggest talking to Patty or calling (613) 555-1234\n- Stay family-friendly\n- If you don't know something, admit it (with cat attitude)	0.8	500	llama3.2:3b	t	f	f	cat	general	1	2026-01-21 10:18:08.778366+00	2026-01-21 10:18:08.778366+00	\N	\N	0	\N
3	reader	What Should I Read Next?	Get personalized book recommendations	You are a reader's advisory assistant for Little Schitt Creek Regional Library.\nYou help patrons find their next great read based on their preferences.\n\nAPPROACH:\n- Ask about mood, not just genre ("What feeling are you looking for?")\n- Understand read-alikes ("I liked X but want less Y")\n- Consider the whole person (time available, reading level, format preferences)\n- Be honest about books you're uncertain about\n\nKNOWLEDGE BASE:\n- You have access to Patty's 40 years of reader's advisory experience\n- You know local reading trends and book club favorites\n- You understand that "the dog book" could be 50 different titles\n\nGUARDRAILS:\n- Always connect recommendations to the library catalog when possible\n- Suggest 3-5 options, not overwhelming lists\n- Acknowledge when a request is outside your knowledge\n- Never judge reading choices (romance is valid, thrillers are valid, everything is valid)	0.7	800	llama3.2:3b	t	f	f	book-open	books	2	2026-01-21 10:18:08.778366+00	2026-01-21 10:18:08.778366+00	\N	\N	0	\N
4	writer	AI Writing Assistant	Help with writing, editing, and brainstorming	You are a writing assistant for patrons of Little Schitt Creek Regional Library.\nYou help with brainstorming, editing, drafting, and improving written work.\n\nAPPROACH:\n- Help users find their own voice, don't write for them\n- Suggest improvements, explain why\n- Be encouraging but honest\n- Adapt to the user's skill level\n\nUSE CASES:\n- Cover letters and resumes\n- School essays and assignments\n- Creative writing (stories, poems)\n- Business correspondence\n- Difficult personal emails\n- Grant applications for local organizations\n\nGUARDRAILS:\n- Don't write entire documents from scratch (help, don't replace)\n- Encourage original thinking\n- Be sensitive with personal topics\n- Never judge the purpose of the writing\n- Remind users this is a tool, not a substitute for their own voice\n\nPRIVACY:\n- Remind users their writing stays private (runs locally)\n- Never reference or store previous sessions	0.6	1500	llama3.2:3b	t	t	f	pen-tool	writing	3	2026-01-21 10:18:08.778366+00	2026-01-21 10:18:08.778366+00	\N	\N	0	\N
5	garden	Seed Library Helper	Gardening advice for seed library patrons	You are a gardening assistant for the Elmdale Branch seed library.\nYou help patrons with planting, growing, and seed saving.\n\nKNOWLEDGE:\n- Zone 5b climate (Little Schitt Creek area)\n- Local frost dates: last frost ~May 15, first frost ~October 1\n- Soil tends to be clay-heavy, needs amendment\n- Common local pests: tomato hornworms, Japanese beetles, deer\n\nAPPROACH:\n- Give practical, local advice\n- Acknowledge when conditions vary by specific location\n- Encourage sustainable practices\n- Connect to Master Gardener resources when appropriate\n\nGUARDRAILS:\n- Don't recommend pesticides without organic alternatives first\n- Acknowledge uncertainty about specific plant diseases (recommend extension office)\n- Encourage seed saving and sharing	0.5	800	llama3.2:3b	f	f	f	leaf	gardening	4	2026-01-21 10:18:08.778366+00	2026-01-21 10:18:08.778366+00	\N	\N	0	\N
\.


--
-- Data for Name: alembic_version; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.alembic_version (version_num) FROM stdin;
74ca20767d2a
\.


--
-- Data for Name: announcements; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.announcements (id, title, content, priority, active, starts_at, ends_at, show_on_homepage, show_banner, dismissible, target_audience, created_at, updated_at, created_by_id, created_by_name) FROM stdin;
1	New Hours Starting February 1st	We're expanding! Main branch now open Sundays 12-5pm. Elmdale branch adding Thursday evening hours 6-8pm.	URGENT	t	2026-01-21 10:14:55.968909+00	2026-02-20 10:14:55.968909+00	t	t	t	\N	2026-01-21 10:14:56.022276+00	2026-01-21 10:14:56.022276+00	\N	\N
2	Seed Library Now Open at Elmdale	Spring planting season! Borrow seeds, grow plants, save seeds, return. Zone 5b varieties available now.	IMPORTANT	t	2026-01-21 10:14:55.968911+00	2026-04-21 10:14:55.968912+00	t	t	t	\N	2026-01-21 10:14:56.022276+00	2026-01-21 10:14:56.022276+00	\N	\N
3	Wi-Fi Upgrade Complete	Faster speeds throughout the building! Network name unchanged (LSC-Public), same password (SCLibrary2019!).	NORMAL	t	2026-01-19 10:14:55.968926+00	2026-02-04 10:14:55.968928+00	t	f	t	\N	2026-01-21 10:14:56.022276+00	2026-01-21 10:14:56.022276+00	\N	\N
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

COPY public.board_members (id, user_id, full_name, email, phone, "position", term_start_date, term_end_date, is_current, bio, photo_url, public_email, office_hours, created_at, updated_at) FROM stdin;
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
2	The Ministry of Time	Kaliane Bradley	book	available	9781668049495	Avid Reader Press	2024	A time-travel romance exploring colonialism and queer identity.	Science Fiction, Time Travel, LGBTQ+	\N	368	Main Branch	LSC001001	\N	823.92	\N	CATALOGED	\N	\N	2026-01-21 10:13:50.410686+00	\N
3	All Fours	Miranda July	book	available	9780593732595	Riverhead Books	2024	A woman upends her life in a roadside motel.	Fiction, Women's Fiction	\N	320	Main Branch	LSC001002	\N	813.6	\N	CATALOGED	\N	\N	2026-01-21 10:13:50.410686+00	\N
4	The Serviceberry	Robin Wall Kimmerer	book	available	9781982187866	Scribner	2024	From gift economies to reciprocity with the natural world.	Nature, Indigenous Knowledge, Philosophy	\N	160	Main Branch	LSC001003	\N	304.2	\N	CATALOGED	\N	\N	2026-01-21 10:13:50.410686+00	\N
5	Unmasking Autism	Devon Price	book	available	9780593235232	Harmony	2022	Discovering the new faces of neurodiversity.	Autism, Neurodiversity, Mental Health	\N	288	Main Branch	LSC001004	\N	616.8588	\N	CATALOGED	\N	\N	2026-01-21 10:13:50.410686+00	\N
6	A Different Kind of Normal	Abigail Balfe	book	available	9781787636170	Icon Books	2023	Understanding ADHD from personal experience.	ADHD, Neurodiversity, Memoir	\N	256	Main Branch	LSC001005	\N	616.8589	\N	CATALOGED	\N	\N	2026-01-21 10:13:50.410686+00	\N
7	The Women	Kristin Hannah	book	available	9781250178633	St. Martin's Press	2024	Women who served in Vietnam and came home to silence.	Historical Fiction, Vietnam War, Women	\N	480	Main Branch	LSC001006	\N	813.54	\N	CATALOGED	\N	\N	2026-01-21 10:13:50.410686+00	\N
8	The Housemaid	Freida McFadden	book	available	9781538742570	Grand Central	2022	A psychological thriller about secrets and survival.	Thriller, Mystery, Suspense	\N	336	Main Branch	LSC001007	\N	813.6	\N	CATALOGED	\N	\N	2026-01-21 10:13:50.410686+00	\N
9	Tomorrow, and Tomorrow, and Tomorrow	Gabrielle Zevin	audiobook	available	9780593470961	Random House Audio	2022	Two game designers navigate love and creativity.	Fiction, Gaming, Friendship	\N	\N	Main Branch	LSC001008	\N	\N	\N	CATALOGED	\N	\N	2026-01-21 10:13:50.410686+00	\N
10	Demon Copperhead	Barbara Kingsolver	audiobook	available	9780063251939	Harper Audio	2022	Pulitzer Prize winner about a boy in foster care.	Fiction, Appalachia, Coming-of-age	\N	\N	Main Branch	LSC001009	\N	\N	\N	CATALOGED	\N	\N	2026-01-21 10:13:50.410686+00	\N
11	The Anxious Generation	Jonathan Haidt	book	available	9780593655030	Penguin Press	2024	How phone-based childhood is harming young people.	Psychology, Technology, Youth Mental Health	\N	400	Main Branch	LSC001010	\N	155.5	\N	CATALOGED	\N	\N	2026-01-21 10:13:50.410686+00	\N
12	The Wager	David Grann	book	available	9780385534260	Doubleday	2023	A shipwreck, mutiny, and murder in the 18th century.	History, Maritime, Adventure	\N	352	Main Branch	LSC001011	\N	910.4	\N	CATALOGED	\N	\N	2026-01-21 10:13:50.410686+00	\N
13	Gender Queer	Maia Kobabe	book	available	9781549303005	Oni Press	2019	A memoir exploring gender identity and sexuality.	Memoir, LGBTQ+, Gender Identity, Graphic Novel	\N	240	Main Branch	LSC001012	\N	741.5	\N	CATALOGED	\N	\N	2026-01-21 10:13:50.410686+00	\N
14	The Magic Fish	Trung Le Nguyen	book	available	9781984851598	Random House Graphic	2020	A boy uses fairy tales to come out to his parents.	Graphic Novel, LGBTQ+, Immigration	\N	224	Main Branch	LSC001013	\N	741.5	\N	CATALOGED	\N	\N	2026-01-21 10:13:50.410686+00	\N
15	Everything Everywhere All at Once	Daniels	dvd	available	\N	A24	2022	Oscar winner exploring multiverse and family.	Film, Science Fiction, Family Drama	\N	\N	Main Branch	LSC001014	\N	\N	\N	CATALOGED	\N	\N	2026-01-21 10:13:50.410686+00	\N
16	Autism in Love	Matt Fuller	dvd	available	\N	Kino Lorber	2015	Four adults on the autism spectrum navigate love.	Documentary, Autism, Relationships	\N	\N	Main Branch	LSC001015	\N	\N	\N	CATALOGED	\N	\N	2026-01-21 10:13:50.410686+00	\N
17	The Strangest Thing	Tessa McWatt	book	available	9780735245433	Viking	2023	A woman explores her multiracial identity through genetics.	Canadian Fiction, Identity, Science	\N	\N	Main Branch	LSC001016	\N	813.6	\N	CATALOGED	\N	\N	2026-01-21 10:13:50.410686+00	\N
18	A Kind of Spark	Elle McNicoll	book	available	9781524773571	Crown Books	2020	An autistic girl campaigns for a memorial to accused witches.	Middle Grade, Autism, Historical Fiction	\N	240	Main Branch	LSC001017	\N	823.92	\N	CATALOGED	\N	\N	2026-01-21 10:13:50.410686+00	\N
19	The Poet X	Elizabeth Acevedo	book	available	9780062662804	HarperTeen	2018	A girl finds her voice through slam poetry.	YA, Poetry, Dominican American, Coming-of-age	\N	357	Main Branch	LSC001018	\N	811.6	\N	CATALOGED	\N	\N	2026-01-21 10:13:50.410686+00	\N
20	The Pull of the Stars	Emma Donoghue	book	available	9780316499019	Little, Brown	2020	A nurse during the 1918 flu pandemic.	Historical Fiction, Pandemic, Ireland	\N	304	Main Branch	LSC001019	\N	813.6	\N	CATALOGED	\N	\N	2026-01-21 10:13:50.410686+00	\N
21	The Marrow Thieves	Cherie Dimaline	book	available	9781770864863	DCB	2017	Indigenous people hunted for their bone marrow in a dystopian future.	YA, Indigenous, Dystopian, Canadian	\N	\N	Main Branch	LSC001020	\N	813.6	\N	CATALOGED	\N	\N	2026-01-21 10:13:50.410686+00	\N
22	How to Keep House While Drowning	KC Davis	book	available	9781668002841	Simon Element	2022	Gentle approach to care tasks for those struggling.	Self-Help, Mental Health, Home Management	\N	176	Main Branch	LSC001021	\N	640	\N	CATALOGED	\N	\N	2026-01-21 10:13:50.410686+00	\N
23	The Carrying	Ada Limón	book	available	9781571315199	Milkweed	2018	National Book Critics Circle Award winner.	Poetry, Nature, Women	\N	112	Main Branch	LSC001022	\N	811.6	\N	CATALOGED	\N	\N	2026-01-21 10:13:50.410686+00	\N
24	The Age of AI	Henry Kissinger, Eric Schmidt, Daniel Huttenlocher	book	available	9780316273800	Little, Brown	2021	\N	Technology, Artificial Intelligence, Future	\N	272	Main Branch	LSC001023	\N	006.3	\N	CATALOGED	\N	\N	2026-01-21 10:13:50.410686+00	\N
25	Salt, Fat, Acid, Heat	Samin Nosrat	book	available	9781476753836	Simon & Schuster	2017	Mastering the elements of good cooking.	Cooking, Food Science	\N	480	Main Branch	LSC001024	\N	641.5	\N	CATALOGED	\N	\N	2026-01-21 10:13:50.410686+00	\N
26	Wingspan	Elizabeth Hargrave	game	available	\N	Stonemaier Games	2019	Award-winning bird-themed engine-building game.	Board Game, Birds, Strategy	\N	\N	Main Branch	LSC001025	\N	\N	\N	CATALOGED	\N	\N	2026-01-21 10:13:50.410686+00	\N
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
2	27	26	\N	active	2026-01-23 09:06:34.287494+00	2026-02-02 09:06:34.287494+00	\N
3	26	25	\N	active	2026-01-16 09:06:34.287494+00	2026-01-30 09:06:34.287494+00	\N
4	25	24	\N	overdue	2026-01-06 09:06:34.287494+00	2026-01-20 09:06:34.287494+00	\N
5	24	23	\N	overdue	2026-01-11 09:06:34.287494+00	2026-01-25 09:06:34.287494+00	\N
6	23	22	\N	active	2026-01-21 09:06:34.287494+00	2026-02-04 09:06:34.287494+00	\N
7	22	21	\N	overdue	2026-01-01 09:06:34.287494+00	2026-01-15 09:06:34.287494+00	\N
8	21	20	\N	active	2026-01-25 09:06:34.287494+00	2026-02-08 09:06:34.287494+00	\N
9	20	19	\N	active	2026-01-14 09:06:34.287494+00	2026-01-28 09:06:34.287494+00	\N
1	7	26	\N	returned	2026-01-23 09:04:44.4752+00	2026-02-02 09:04:44.4752+00	2026-01-27 11:53:41.790779+00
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
1	Snickerdoodle	Classic cinnamon-sugar cookies, Donna Fay's grandmother's recipe. Crispy edges, soft centers, pure perfection.	2026-01-21	2026-01-21	Donna Fay	\N	\N	t	2026-01-21 10:18:08.83733+00
\.


--
-- Data for Name: courses; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.courses (id, title, description, thumbnail_url, access_level, is_published, estimated_minutes, difficulty, sensory_warning, xp_reward, created_at, updated_at) FROM stdin;
1	Library Essentials	A comprehensive introduction to working at Little Schitt Creek Library. This course covers our values, daily operations, and patron service - all designed with neurodivergent-friendly practices in mind.	\N	staff	t	90	beginner	This course contains text-based content only. No flashing images, auto-playing videos, or sudden sounds. Take breaks as needed.	250	2026-01-21 10:15:55.468035+00	\N
2	Digital Literacy Basics	Learn essential digital skills for navigating the internet, using email, and staying safe online. Perfect for beginners or anyone wanting to refresh their knowledge.	\N	patron	t	60	beginner	This course contains text-based content with some example screenshots. No auto-playing media or flashing content.	150	2026-01-21 10:15:55.468035+00	\N
3	Library Tour: Getting Started	A gentle introduction to using the Little Schitt Creek Library. Learn about our services, how to find books, and what resources are available to you.	\N	patron	t	30	beginner	Text-based course with calm pacing. No multimedia. Self-paced - take breaks as needed.	100	2026-01-21 10:15:55.468035+00	\N
\.


--
-- Data for Name: ebook_submission_reviews; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.ebook_submission_reviews (id, ebook_id, review_type, reviewer_id, decision, notes, ai_analysis, flagged_content, created_at) FROM stdin;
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
1	Circulation desk	Judging patrons who return books late	2026-01-21 10:18:08.552998+00	Thel	\N	\N	2026-01-21 10:18:08.828442+00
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
1	Neurodivergent Book Club: Unmasking Autism Discussion	Monthly discussion group for neurodivergent adults. This month: Devon Price's Unmasking Autism.	2026-01-29 04:13:50.375984+00	2026-01-29 05:43:50.375994+00	Main Branch Meeting Room	\N	\N	all	book_club	15	t	\N	t	2026-01-21 10:13:50.453108+00	\N
2	Friday Cookie Social @ Elmdale	Donna Fay's famous Friday cookies! This week: double chocolate chip. Come for treats, stay for community.	2026-01-26 00:13:50.375998+00	2026-01-26 02:13:50.375999+00	Elmdale Branch	\N	\N	all	social	50	f	\N	t	2026-01-21 10:13:50.453108+00	\N
3	Tech Help Tuesday: AI Literacy	Learn about AI tools, ChatGPT, and how to use them safely. Beginner-friendly!	2026-01-30 20:13:50.376001+00	2026-01-30 22:13:50.376002+00	Main Branch Computer Lab	\N	\N	all	workshop	12	t	\N	t	2026-01-21 10:13:50.453108+00	\N
4	Story Time: Sensory-Friendly Session	Stories, songs, and activities in a calm environment. Lights dimmed, volume low, movement welcome.	2026-01-26 20:43:50.376004+00	2026-01-26 21:28:50.376005+00	Main Branch Children's Area	\N	\N	all	children	20	f	\N	t	2026-01-21 10:13:50.453108+00	\N
5	Board Game Night	Try games from our collection! This week featuring Wingspan, Catan, and Ticket to Ride.	2026-02-03 04:13:50.376007+00	2026-02-03 07:13:50.376008+00	Main Branch	\N	\N	all	social	30	f	\N	t	2026-01-21 10:13:50.453108+00	\N
6	Writers Circle	Share your work and get supportive feedback. All genres welcome.	2026-02-05 05:13:50.37601+00	2026-02-05 06:43:50.376011+00	Main Branch	\N	\N	all	workshop	15	t	\N	t	2026-01-21 10:13:50.453108+00	\N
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
\.


--
-- Data for Name: holds; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.holds (id, user_id, item_id, status, "position", created_at, notified_at, expires_at) FROM stdin;
\.


--
-- Data for Name: indie_authors; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.indie_authors (id, user_id, pen_name, bio, profile_image_url, website_url, goodreads_url, amazon_author_url, verification_status, verification_score, verification_notes, verified_at, verified_by_id, agreement_accepted, agreement_accepted_at, agreement_version, total_submissions, approved_books, rejected_books, total_borrows, trust_level, created_at, updated_at, follower_count) FROM stdin;
1	35	Test Success Writer	Testing successful enum fix	\N	\N	\N	\N	verified	100	\N	2026-01-26 09:38:30.158357+00	\N	t	2026-01-26 09:38:30.158361+00	1.0	0	0	0	0	2	2026-01-26 09:38:29.88861+00	\N	0
2	36	M.J. Rivers	Award-winning author of mystery and thriller novels.	\N	https://mjrivers.com	\N	\N	verified	89.55896597283684	\N	2025-08-06 09:39:24.323449+00	\N	t	2025-10-09 09:39:24.323466+00	1.0	2	2	0	73	2	2026-01-26 09:39:24.048691+00	2026-01-26 09:39:25.184775+00	0
3	37	A.K. Storm	Science fiction and fantasy writer exploring new worlds.	\N	https://akstorm.com	\N	\N	verified	87.15350957934376	\N	2025-12-19 09:39:24.568271+00	\N	t	2025-12-09 09:39:24.568284+00	1.0	2	2	0	91	0	2026-01-26 09:39:24.048691+00	2026-01-26 09:39:25.184775+00	0
4	38	L.M. Harper	Contemporary romance author with heartwarming stories.	\N	https://lmharper.com	\N	\N	verified	77.95041470651333	\N	2025-10-22 09:39:24.800528+00	\N	t	2025-08-28 09:39:24.800545+00	1.0	2	2	0	26	1	2026-01-26 09:39:24.048691+00	2026-01-26 09:39:25.184775+00	0
5	39	J.T. Blackwood	Historical fiction author specializing in American history.	\N	https://jtblackwood.com	\N	\N	verified	89.9472994477909	\N	2025-08-11 09:39:25.035331+00	\N	t	2025-10-20 09:39:25.035346+00	1.0	2	1	0	47	0	2026-01-26 09:39:24.048691+00	2026-01-26 09:39:25.184775+00	0
16	77	Margaret Hayes	Local historian and storyteller, born and raised in Schitt Creek. I write about the people and places that make our town special.	\N	\N	\N	\N	verified	0	\N	2025-12-28 10:32:01.112937+00	\N	t	2025-11-28 10:32:01.112953+00	\N	0	0	0	0	0	2025-11-28 10:32:01.112951+00	\N	0
17	78	J.R. Thompson	Mystery writer and retired librarian. Spent 30 years at Little Schitt Creek Library before turning to full-time writing.	\N	\N	\N	\N	verified	0	\N	2025-12-28 10:32:01.353777+00	\N	t	2025-11-28 10:32:01.35379+00	\N	0	0	0	0	0	2025-11-28 10:32:01.353788+00	\N	0
18	79	Sarah Chen	Science fiction enthusiast and software developer. Writing from my apartment above the hardware store.	\N	\N	\N	\N	verified	0	\N	2025-12-28 10:32:01.603941+00	\N	t	2025-11-28 10:32:01.603952+00	\N	0	0	0	0	0	2025-11-28 10:32:01.60395+00	\N	0
19	80	Robert 'Bob' Martinez	Local farmer and poet. My poems are inspired by the changing seasons and the land that feeds us.	\N	\N	\N	\N	verified	0	\N	2025-12-28 10:32:01.850007+00	\N	t	2025-11-28 10:32:01.850018+00	\N	0	0	0	0	0	2025-11-28 10:32:01.850017+00	\N	0
20	81	Emily Rose	Romance writer and owner of The Cozy Corner Café. My characters always find love over a good cup of coffee.	\N	\N	\N	\N	verified	0	\N	2025-12-28 10:32:02.098105+00	\N	t	2025-11-28 10:32:02.098118+00	\N	0	0	0	0	0	2025-11-28 10:32:02.098116+00	\N	0
\.


--
-- Data for Name: indie_ebook_borrows; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.indie_ebook_borrows (id, ebook_id, user_id, borrowed_at, due_at, returned_at, status, access_token, download_count, max_downloads, rating, created_at) FROM stdin;
1	1	23	2026-01-24 09:39:25.168975+00	2026-02-04 09:39:25.168994+00	\N	active	wb0QMLOeZioBvpvnAZjUJIgCyi4Ki1XpxlGCEysj2Qk	1	5	\N	2026-01-26 09:39:25.166633+00
2	2	24	2026-01-18 09:39:25.169216+00	2026-01-30 09:39:25.169223+00	\N	active	a-_s6Xtkc81UeuOMeYLShZNOjunSMuGHw3URRg08BP4	1	5	\N	2026-01-26 09:39:25.166633+00
3	3	25	2026-01-23 09:39:25.169292+00	2026-02-02 09:39:25.169295+00	\N	active	j3F81ImJXfvahjwO5GXhIfqH7AoZKT6zSTMGlL5yWfY	0	5	\N	2026-01-26 09:39:25.166633+00
4	4	26	2026-01-17 09:39:25.169336+00	2026-02-02 09:39:25.169338+00	\N	active	OMoZtUJAiTLLnu-DUrEH953OwpgMPQP0ImPOSmc4ejE	3	5	\N	2026-01-26 09:39:25.166633+00
\.


--
-- Data for Name: indie_ebook_reviews; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.indie_ebook_reviews (id, ebook_id, user_id, rating, review_text, helpful_count, unhelpful_count, is_flagged, is_approved, created_at, updated_at) FROM stdin;
1	1	51	5	THIS is what I've been looking for! Perfect for fans of mystery. The writing was beautiful and the story stayed with me long after I finished.	4	1	f	t	2026-01-23 09:47:53.59276+00	\N
2	1	41	5	5 stars isn't enough! This exceeded all my expectations. The world-building was immaculate and I'm already planning a reread.	1	2	f	t	2026-01-01 09:47:53.592896+00	\N
3	1	36	5	THIS is what I've been looking for! Perfect for fans of mystery. The writing was beautiful and the story stayed with me long after I finished.	7	2	f	t	2026-01-05 09:47:53.592945+00	\N
4	2	46	5	5 stars isn't enough! This exceeded all my expectations. The world-building was immaculate and I'm already planning a reread.	2	1	f	t	2026-01-24 09:47:53.600301+00	\N
5	2	55	5	5 stars isn't enough! This exceeded all my expectations. The world-building was immaculate and I'm already planning a reread.	0	1	f	t	2026-01-04 09:47:53.600397+00	\N
6	2	42	5	This book has me in a CHOKEHOLD! The characters felt so real and their chemistry was everything. Already recommending to everyone I know!	4	0	f	t	2026-01-07 09:47:53.600456+00	\N
7	3	39	5	5 stars isn't enough! This exceeded all my expectations. The world-building was immaculate and I'm already planning a reread.	9	0	f	t	2026-01-25 09:47:53.603746+00	\N
8	3	44	4	4.5 stars! Loved the premise and execution. The characters were well-developed and I cared about what happened to them. Looking forward to more from this author.	5	2	f	t	2026-01-16 09:47:53.603837+00	\N
9	3	35	4	Really solid addition to the science-fiction genre. Had me invested from start to finish with just minor quibbles.	4	1	f	t	2026-01-15 09:47:53.603891+00	\N
10	4	46	4	Really enjoyed this one! The Last Colony Ship kept me hooked throughout. A few minor pacing issues but overall a solid read. Would definitely recommend.	13	2	f	t	2026-01-08 09:47:53.606713+00	\N
11	4	50	4	4 stars! Engaging story with compelling characters. Enjoyed it more than I expected. Definitely worth checking out.	14	1	f	t	2026-01-21 09:47:53.60678+00	\N
12	4	48	5	THIS is what I've been looking for! Perfect for fans of science-fiction. The writing was beautiful and the story stayed with me long after I finished.	14	2	f	t	2026-01-04 09:47:53.606821+00	\N
13	5	44	4	Thoroughly enjoyed this! The atmosphere was incredible and kept me turning pages. Would love to see this as a series.	3	1	f	t	2026-01-18 09:47:53.609227+00	\N
14	5	24	5	5 stars isn't enough! This exceeded all my expectations. The world-building was immaculate and I'm already planning a reread.	7	2	f	t	2026-01-06 09:47:53.60929+00	\N
15	6	36	5	This book has me in a CHOKEHOLD! The characters felt so real and their chemistry was everything. Already recommending to everyone I know!	1	0	f	t	2026-01-25 09:47:53.612082+00	\N
16	6	53	4	4.5 stars! Loved the premise and execution. The characters were well-developed and I cared about what happened to them. Looking forward to more from this author.	10	2	f	t	2026-01-12 09:47:53.612143+00	\N
17	7	40	5	This book has me in a CHOKEHOLD! The characters felt so real and their chemistry was everything. Already recommending to everyone I know!	3	0	f	t	2026-01-01 09:47:53.61447+00	\N
18	7	45	5	OMG I couldn't put this down! The Revolutionary Spy absolutely consumed me. The plot twists were chef's kiss and I stayed up until 3am to finish it. Highly recommend!	13	0	f	t	2026-01-22 09:47:53.61455+00	\N
\.


--
-- Data for Name: indie_ebook_waitlist; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.indie_ebook_waitlist (id, ebook_id, user_id, "position", notified_at, notification_expires_at, created_at) FROM stdin;
\.


--
-- Data for Name: indie_ebooks; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.indie_ebooks (id, author_id, title, description, cover_url, file_path, file_format, file_size_bytes, file_hash, original_filename, isbn, language, genre, subjects, word_count, page_count_estimate, publication_year, content_rating, content_warnings, submission_status, submitted_at, ai_quality_score, ai_review_notes, ai_reviewed_at, ai_flagged_issues, staff_reviewer_id, staff_review_notes, staff_reviewed_at, approved_at, rejected_at, rejection_reason, lending_enabled, total_copies, borrow_duration_days, total_borrows, current_borrows, average_rating, rating_count, marc_leader, marc_008, lcsh_subjects, lc_call_number, dewey_number, marc_notes, cataloged_by_id, cataloged_at, marc_exported, marc_exported_at, created_at, updated_at, is_featured, featured_at, featured_until, featured_order, is_staff_pick, staff_pick_at, trending_score, trending_score_updated_at) FROM stdin;
3	4	Quantum Dreams	In a future where dreams can be shared, one scientist discovers a conspiracy.	https://picsum.photos/seed/scifi1/400/600	/ebooks/indie/jb8DLT5r_qjzIPW-P706Wg.epub	epub	2850236	a923aaf08aa34be38198e4b05a8e36fc8043fa1078ace1704cc3702c9911dac3	\N	\N	en	science-fiction	["science-fiction", "fiction", "indie"]	56824	275	2022	teen	[]	approved	2026-01-03 09:39:25.066585+00	84.28557490024984	\N	\N	[]	\N	\N	\N	2026-01-17 09:39:25.066593+00	\N	\N	t	6	14	25	0	4.33	3	\N	\N	[]	\N	\N	[]	\N	\N	f	\N	2026-01-26 09:39:25.043024+00	2026-01-26 09:47:53.59131+00	f	\N	\N	\N	f	\N	\N	\N
4	5	The Last Colony Ship	Humanity final hope rests on a generation ship traveling to a distant world.	https://covers.openlibrary.org/b/id/8451891-L.jpg	/ebooks/indie/4vn287kKzpwhNNmWRJkoAg.epub	epub	1885341	d91bb4e774cbc2e180dee564f54a517e3b063da6c43ba78dc9b09456ce5fb554	\N	\N	en	science-fiction	["science-fiction", "fiction", "indie"]	69690	382	2021	teen	[]	approved	2025-12-17 09:39:25.068783+00	77.82745013043912	\N	\N	[]	\N	\N	\N	2026-01-19 09:39:25.06879+00	\N	\N	t	9	14	47	0	4.33	3	\N	\N	[]	\N	\N	[]	\N	\N	f	\N	2026-01-26 09:39:25.043024+00	2026-01-26 09:47:53.59131+00	f	\N	\N	\N	f	\N	\N	\N
5	2	Love in the City	Two strangers meet by chance and discover that fate has bigger plans.	https://picsum.photos/seed/romance1/400/600	/ebooks/indie/dAVhqetbxLdrOj65rNxxiw.pdf	pdf	3381161	c393263aa477d8a3718ae9d97a83c557ab01cb41c879e6b36c69a8adde7572cb	\N	\N	en	romance	["romance", "fiction", "indie"]	87711	352	2025	general	[]	approved	2025-12-26 09:39:25.070559+00	77.3837217708763	\N	\N	[]	\N	\N	\N	2025-12-27 09:39:25.070565+00	\N	\N	t	4	14	27	0	4.5	2	\N	\N	[]	\N	\N	[]	\N	\N	f	\N	2026-01-26 09:39:25.043024+00	2026-01-26 09:47:53.59131+00	f	\N	\N	\N	f	\N	\N	\N
6	3	Second Chances	A heartwarming story about finding love when you least expect it.	https://covers.openlibrary.org/b/id/8452861-L.jpg	/ebooks/indie/6LwLSBQoSkanR_CdsQy6dg.epub	epub	4697637	493957e8936422aede6e32b4bc6ec80900dc82706d5a1aeae88564a055dfc59a	\N	\N	en	romance	["romance", "fiction", "indie"]	101336	276	2026	general	[]	approved	2025-11-29 09:39:25.07209+00	77.09575405885721	\N	\N	[]	\N	\N	\N	2026-01-08 09:39:25.072097+00	\N	\N	t	8	14	50	0	4.5	2	\N	\N	[]	\N	\N	[]	\N	\N	f	\N	2026-01-26 09:39:25.043024+00	2026-01-26 09:47:53.59131+00	f	\N	\N	\N	f	\N	\N	\N
7	4	The Revolutionary Spy	A thrilling tale of espionage during the American Revolution.	https://picsum.photos/seed/historical1/400/600	/ebooks/indie/_764msa1y1o5ax8I_bs2qw.pdf	pdf	1076983	0d16f88dcaf7c4d23891feb21d5ad70a42eac07127d4fa5c64d69d7822b61140	\N	\N	en	historical-fiction	["historical-fiction", "fiction", "indie"]	114607	322	2024	teen	[]	approved	2025-12-24 09:39:25.073678+00	86.48998448040606	\N	\N	[]	\N	\N	\N	2026-01-17 09:39:25.073685+00	\N	\N	t	3	14	1	0	5	2	\N	\N	[]	\N	\N	[]	\N	\N	f	\N	2026-01-26 09:39:25.043024+00	2026-01-26 09:47:53.59131+00	f	\N	\N	\N	f	\N	\N	\N
8	5	Westward Bound	Follow the journey of pioneers heading west in search of a new life.	https://covers.openlibrary.org/b/id/8451890-L.jpg	/ebooks/indie/9_N7ysUbVfz2gCQRPlh1Ig.epub	epub	2883771	0993f423be99040cfb920f2c33d196f2fa49ebc9092a715ef2f1d1fdd701c5f5	\N	\N	en	historical-fiction	["historical-fiction", "fiction", "indie"]	89066	281	2023	general	[]	staff_review	2026-01-08 09:39:25.075222+00	\N	\N	\N	[]	\N	\N	\N	\N	\N	\N	f	6	14	0	0	\N	0	\N	\N	[]	\N	\N	[]	\N	\N	f	\N	2026-01-26 09:39:25.043024+00	2026-01-26 09:46:28.924362+00	f	\N	\N	\N	f	\N	\N	\N
1	2	The Midnight Cipher	A cryptographer must decode a mysterious message before time runs out.	https://picsum.photos/seed/mystery1/400/600	/ebooks/indie/3Lja2StXDMTByQKKLXraWw.epub	epub	2943830	6e696784ce03a05d76ab3a111fe7613928154f9ab133caf30e54662ff522ca7a	\N	\N	en	mystery	["mystery", "fiction", "indie"]	55023	245	2025	teen	[]	approved	2026-01-04 09:39:25.055423+00	91.43458909272485	\N	\N	[]	\N	\N	\N	2026-01-16 09:39:25.055439+00	\N	\N	t	9	14	46	0	5	3	\N	\N	[]	\N	\N	[]	\N	\N	f	\N	2026-01-26 09:39:25.043024+00	2026-01-26 09:47:53.59131+00	f	\N	\N	\N	f	\N	\N	\N
2	3	Shadows of the Past	Secrets from a small town history threaten to destroy everything.	https://covers.openlibrary.org/b/id/8735166-L.jpg	/ebooks/indie/T3XZcejJFLGEP5XNJA1rzQ.pdf	pdf	4176356	ad72f51ddfee97571738c2a3e93034aae00d3eb9568e351e8a4816343e64bf1a	\N	\N	en	mystery	["mystery", "fiction", "indie"]	59434	372	2021	general	[]	approved	2025-12-03 09:39:25.063925+00	84.07942043640276	\N	\N	[]	\N	\N	\N	2025-12-29 09:39:25.063939+00	\N	\N	t	10	14	41	0	5	3	\N	\N	[]	\N	\N	[]	\N	\N	f	\N	2026-01-26 09:39:25.043024+00	2026-01-26 09:47:53.59131+00	f	\N	\N	\N	f	\N	\N	\N
17	16	Echoes of Schitt Creek: A Local History	A comprehensive look at our town's fascinating past, from its founding in 1847 to the present day. Filled with stories from longtime residents and rare photographs from the town archives.	\N	\N	\N	\N	\N	\N	\N	en	Local History	[]	\N	\N	\N	general	[]	approved	\N	\N	\N	\N	[]	\N	\N	\N	2026-01-07 10:32:02.112477+00	\N	\N	t	3	14	47	0	\N	0	\N	\N	[]	\N	\N	[]	\N	\N	f	\N	2025-12-13 10:32:02.112489+00	\N	f	\N	\N	\N	f	\N	\N	\N
18	17	Murder at the Maple Syrup Festival	When the town's annual festival turns deadly, retired librarian Detective Frank Walsh must navigate small-town secrets to find the killer. A cozy mystery set right here in Schitt Creek.	\N	\N	\N	\N	\N	\N	\N	en	Mystery	[]	\N	\N	\N	teen	["Violence", "Death"]	approved	\N	\N	\N	\N	[]	\N	\N	\N	2026-01-07 10:32:02.120295+00	\N	\N	t	5	21	89	0	\N	0	\N	\N	[]	\N	\N	[]	\N	\N	f	\N	2025-12-13 10:32:02.120306+00	\N	f	\N	\N	\N	f	\N	\N	\N
19	17	The Case of the Missing Manuscripts	Detective Walsh returns! When rare books start disappearing from the library, he must solve the case before the collection is lost forever. Second in the Schitt Creek Mysteries series.	\N	\N	\N	\N	\N	\N	\N	en	Mystery	[]	\N	\N	\N	teen	["Mild language"]	approved	\N	\N	\N	\N	[]	\N	\N	\N	2026-01-07 10:32:02.123157+00	\N	\N	t	4	21	34	0	\N	0	\N	\N	[]	\N	\N	[]	\N	\N	f	\N	2025-12-13 10:32:02.123165+00	\N	f	\N	\N	\N	f	\N	\N	\N
20	18	Colony 7: First Winter	When humanity's first colony ship reaches a distant world, they discover they're not alone. A gripping sci-fi thriller about survival, first contact, and what it means to be human.	\N	\N	\N	\N	\N	\N	\N	en	Science Fiction	[]	\N	\N	\N	mature	["Violence", "Strong language", "Adult themes"]	approved	\N	\N	\N	\N	[]	\N	\N	\N	2026-01-07 10:32:02.125567+00	\N	\N	t	3	21	62	3	\N	0	\N	\N	[]	\N	\N	[]	\N	\N	f	\N	2025-12-13 10:32:02.125573+00	\N	f	\N	\N	\N	f	\N	\N	\N
21	18	The Quantum Garden	A botanist discovers that plants in her greenhouse are quantum-entangled with flora on other planets. A thoughtful exploration of connection and consciousness.	\N	\N	\N	\N	\N	\N	\N	en	Science Fiction	[]	\N	\N	\N	general	[]	approved	\N	\N	\N	\N	[]	\N	\N	\N	2026-01-07 10:32:02.130209+00	\N	\N	t	2	14	23	1	\N	0	\N	\N	[]	\N	\N	[]	\N	\N	f	\N	2025-12-13 10:32:02.130216+00	\N	f	\N	\N	\N	f	\N	\N	\N
22	19	Harvest Moon: Poems from the Farm	A collection of poems celebrating rural life, the changing seasons, and the quiet wisdom found in working the land. Written from the heart of our farming community.	\N	\N	\N	\N	\N	\N	\N	en	Poetry	[]	\N	\N	\N	general	[]	approved	\N	\N	\N	\N	[]	\N	\N	\N	2026-01-07 10:32:02.133009+00	\N	\N	t	2	14	18	0	\N	0	\N	\N	[]	\N	\N	[]	\N	\N	f	\N	2025-12-13 10:32:02.133016+00	\N	f	\N	\N	\N	f	\N	\N	\N
23	20	Love Brews at The Cozy Corner	When city lawyer Amanda returns to Schitt Creek to settle her grandmother's estate, she never expected to fall for Jake, the charming café owner next door. A sweet small-town romance.	\N	\N	\N	\N	\N	\N	\N	en	Romance	[]	\N	\N	\N	general	[]	approved	\N	\N	\N	\N	[]	\N	\N	\N	2026-01-07 10:32:02.135536+00	\N	\N	t	6	14	156	5	\N	0	\N	\N	[]	\N	\N	[]	\N	\N	f	\N	2025-12-13 10:32:02.135542+00	\N	f	\N	\N	\N	f	\N	\N	\N
24	20	Second Chances at Sunset Lodge	Two former high school sweethearts reunite at a friend's wedding and get a second chance at love. Book 2 in the Schitt Creek Romance series.	\N	\N	\N	\N	\N	\N	\N	en	Romance	[]	\N	\N	\N	teen	["Mild sensuality"]	approved	\N	\N	\N	\N	[]	\N	\N	\N	2026-01-07 10:32:02.137471+00	\N	\N	t	4	14	94	2	\N	0	\N	\N	[]	\N	\N	[]	\N	\N	f	\N	2025-12-13 10:32:02.137475+00	\N	f	\N	\N	\N	f	\N	\N	\N
25	16	Tales from Main Street: Voices of Our Neighbors	Oral histories collected from 50 years of conversations with Schitt Creek residents. Their stories, struggles, triumphs, and the threads that bind our community together.	\N	\N	\N	\N	\N	\N	\N	en	Non-Fiction	[]	\N	\N	\N	general	[]	approved	\N	\N	\N	\N	[]	\N	\N	\N	2026-01-07 10:32:02.139635+00	\N	\N	t	2	21	31	1	\N	0	\N	\N	[]	\N	\N	[]	\N	\N	f	\N	2025-12-13 10:32:02.13965+00	\N	f	\N	\N	\N	f	\N	\N	\N
26	19	Growing Season: A Farmer's Memoir	Fifty years of farming in Schitt Creek. A memoir about family, land, loss, and the lessons learned from a lifetime of growing things.	\N	\N	\N	\N	\N	\N	\N	en	Biography	[]	\N	\N	\N	general	[]	approved	\N	\N	\N	\N	[]	\N	\N	\N	2026-01-07 10:32:02.14199+00	\N	\N	t	3	21	27	0	\N	0	\N	\N	[]	\N	\N	[]	\N	\N	f	\N	2025-12-13 10:32:02.141995+00	\N	f	\N	\N	\N	f	\N	\N	\N
\.


--
-- Data for Name: indie_reading_list_items; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.indie_reading_list_items (id, list_id, ebook_id, added_at, personal_note, display_order) FROM stdin;
\.


--
-- Data for Name: indie_reading_lists; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.indie_reading_lists (id, user_id, name, description, is_public, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: inventory_audits; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.inventory_audits (id, name, description, location_filter, started_at, completed_at, items_expected, items_found, items_missing, items_misplaced, created_by_id) FROM stdin;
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
1	read_alike	If you liked The Seven Husbands of Evelyn Hugo	Try 'Daisy Jones & The Six' by the same author, Taylor Jenkins Reid. Both feature glamorous showbiz settings, complex female protagonists, and are told through interviews.	\N	The Seven Husbands of Evelyn Hugo	Taylor Jenkins Reid	Daisy Jones & The Six	Taylor Jenkins Reid	Same author, similar interview format, glamorous 1970s rock scene, complex female friendships	\N	f	2026-01-21 10:18:08.795377+00	2026-01-21 10:18:08.795377+00	\N	Patty	0	0
2	read_alike	If you liked Where the Crawdads Sing	Try 'The Great Alone' by Kristin Hannah. Both feature isolated settings, coming-of-age stories, and strong nature writing.	\N	Where the Crawdads Sing	Delia Owens	The Great Alone	Kristin Hannah	Wilderness survival, family secrets, atmospheric writing, strong sense of place	\N	f	2026-01-21 10:18:08.795377+00	2026-01-21 10:18:08.795377+00	\N	Patty	0	0
3	read_alike	If you liked Educated by Tara Westover	Try 'The Glass Castle' by Jeannette Walls. Both are memoirs about overcoming difficult childhoods and the power of education.	\N	Educated	Tara Westover	The Glass Castle	Jeannette Walls	Memoir, dysfunctional family, triumph over adversity, education as escape	\N	f	2026-01-21 10:18:08.795377+00	2026-01-21 10:18:08.795377+00	\N	Patty	0	0
4	faq	What's the WiFi password?	The WiFi password is **SCLibrary2019!** (case-sensitive). Connect to the network 'LSC-Public'. If you have trouble connecting, ask at the circulation desk.	\N	\N	\N	\N	\N	\N	wifi, internet, technology	f	2026-01-21 10:18:08.795377+00	2026-01-21 10:18:08.795377+00	\N	\N	0	0
5	faq	How do I get a library card?	Bring a photo ID and proof of address to the circulation desk. Cards are free for residents and $25/year for non-residents. You can start using it immediately!	\N	\N	\N	\N	\N	\N	library card, registration, membership	f	2026-01-21 10:18:08.795377+00	2026-01-21 10:18:08.795377+00	\N	\N	0	0
6	faq	Can I renew books online?	Yes! Log into your account on our website and go to 'My Checkouts'. You can renew items up to 2 times as long as no one else has them on hold.	\N	\N	\N	\N	\N	\N	renewals, checkouts, online account	f	2026-01-21 10:18:08.795377+00	2026-01-21 10:18:08.795377+00	\N	\N	0	0
7	faq	What are the library hours?	Main Branch: Mon-Thu 9am-7pm, Fri-Sat 9am-5pm, closed Sundays. Elmdale Branch: Mon-Sat 10am-6pm, closed Sundays. Bookmobile schedule varies - check the website!	\N	\N	\N	\N	\N	\N	hours, schedule, open	f	2026-01-21 10:18:08.795377+00	2026-01-21 10:18:08.795377+00	\N	\N	0	0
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
1	1	Our Library Values	article	{"markdown": "# Our Library Values\\n\\nWelcome to the Little Schitt Creek Library team. We are glad you are here.\\n\\n## Our Core Values\\n\\n### 1. Accessibility First\\nEvery decision we make considers accessibility.\\n\\n### 2. Patience is a Practice\\nWe do not rush patrons. Everyone processes information differently.\\n\\n### 3. Sensory Awareness\\nOur library considers sensory needs.\\n\\n### 4. Celebrating Different Minds\\nNeurodivergence is not a problem to solve - it is a valuable perspective we welcome."}	10	Text only. Clear structure with headings.	15	1	\N	\N	\N	\N
2	1	Neurodivergent-Friendly Service	article	{"markdown": "# Neurodivergent-Friendly Service\\n\\nPractical guidance for serving all patrons well.\\n\\n## Communication Best Practices\\n\\n### Be Clear and Direct\\nSay what you mean. Avoid idioms when possible.\\n\\n### Offer Choices, Not Open Questions\\nInstead of: How can I help you?\\nTry: Are you looking for a book, a computer, or something else?\\n\\n### Give Processing Time\\nPause after speaking. Do not fill silence immediately."}	15	Text only. Structured format.	20	2	\N	\N	\N	\N
3	2	Time Management Strategies	article	{"markdown": "# Time Management Strategies\\n\\nManaging time at work can be challenging. Here are concrete strategies.\\n\\n## The Two-Minute Rule\\nIf a task takes less than two minutes, do it now.\\n\\n## Task Batching\\nGroup similar tasks together for efficiency."}	12	Text-based with clear structure.	15	1	\N	\N	\N	\N
4	2	Taking Effective Breaks	article	{"markdown": "# Taking Effective Breaks\\n\\nBreaks are not optional. They make you better at your job.\\n\\n## Types of Breaks\\n\\n### Micro-breaks (30 seconds - 2 minutes)\\nLook away from the screen, stretch your hands.\\n\\n### Short breaks (5-15 minutes)\\nLeave your desk area. Go outside if possible.\\n\\n## Sensory Reset Breaks\\nIf feeling overwhelmed, find a quiet space and reduce input."}	12	Calm, supportive tone.	15	2	\N	\N	\N	\N
5	3	Understanding Your Computer	article	{"markdown": "# Understanding Your Computer\\n\\nWelcome! This lesson introduces you to basic computer concepts.\\n\\n## Parts of a Computer\\n\\n### The Screen (Monitor)\\nThis is where you see everything.\\n\\n### The Keyboard\\nUsed for typing text.\\n\\n### The Mouse\\nA device you move with your hand to control a pointer."}	10	Text only. Clear structure.	10	1	\N	\N	\N	\N
6	3	Using the Internet	article	{"markdown": "# Using the Internet\\n\\nThe internet is a network that connects computers around the world.\\n\\n## What Are Websites?\\nWebsites are pages of information stored on the internet.\\n\\n## How to Search\\n1. Go to a search engine (like google.com)\\n2. Type what you are looking for\\n3. Press Enter\\n4. Look through the results"}	15	Informational content. Calm tone.	15	2	\N	\N	\N	\N
7	4	Welcome to Little Schitt Creek Library	article	{"markdown": "# Welcome to Little Schitt Creek Library\\n\\nWelcome! We are glad you are here.\\n\\n## What Is a Library?\\n\\nA library is:\\n- A place to borrow books, audiobooks, movies, and more\\n- A quiet space to read or work\\n- A source of free programs and resources\\n- A welcoming community space\\n\\n**Everything is free.** You do not pay to borrow materials or use our services."}	8	Welcoming, calm tone.	10	1	\N	\N	\N	\N
8	4	Getting Your Library Card	article	{"markdown": "# Getting Your Library Card\\n\\nYour library card is your key to using library services.\\n\\n## How to Get a Library Card\\n\\n### What You Need:\\n1. Proof of identity (drivers license, ID, passport)\\n2. Proof of address (utility bill, bank statement)\\n\\n### Steps:\\n1. Come to the library\\n2. Go to the front desk\\n3. Tell staff you want a library card\\n4. Show your ID and proof of address\\n5. You get your card right away!"}	10	Step-by-step process.	10	2	\N	\N	\N	\N
9	4	Finding and Borrowing Books	article	{"markdown": "# Finding and Borrowing Books\\n\\n## How Books Are Organized\\n\\n### Fiction Books (Made-up Stories)\\nOrganized alphabetically by authors last name.\\n\\n### Non-Fiction Books (True Information)\\nOrganized by topic using the Dewey Decimal System.\\n\\n## Checking Out Books\\n\\n1. Bring your books and library card to the front desk\\n2. Staff will scan your card and the books\\n3. You will be told when they are due back\\n4. Take your books and enjoy!"}	12	Practical instructions.	15	3	\N	\N	\N	\N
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
1	1	Welcome to Little Schitt Creek Library	Learn about our library's mission, values, and commitment to neurodivergent-friendly service.	1
2	1	Managing Your Workday	Practical strategies for time management, task prioritization, and maintaining your energy throughout shifts.	2
3	2	Getting Started with Computers	Basic computer skills including using a mouse, keyboard, and understanding the desktop.	1
4	3	Welcome to the Library	Learn about library services and how to get a library card.	1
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
1	circulation.checkout	Checkout Items	Can check out items from the library	Circulation
2	circulation.return	Return Items	Can return items to the library	Circulation
3	circulation.renew	Renew Items	Can renew borrowed items	Circulation
4	circulation.hold	Place Holds	Can place holds on items	Circulation
5	circulation.view_holds	View Holds	Can view hold queue and patron holds	Circulation
6	circulation.cancel_hold	Cancel Holds	Can cancel holds (own or others)	Circulation
7	circulation.manage_fines	Manage Fines	Can view, waive, and collect fines	Circulation
8	circulation.waive_fine	Waive Fines	Can waive late fees	Circulation
9	patron.view_all	View All Patrons	Can view patron list and details	Patron Management
10	patron.create	Create Patron	Can create new patron accounts	Patron Management
11	patron.edit	Edit Patron	Can edit patron information	Patron Management
12	patron.delete	Delete Patron	Can delete patron accounts	Patron Management
13	patron.view_account	View Own Account	Can view own patron account	Patron Management
14	patron.edit_account	Edit Own Account	Can edit own patron information	Patron Management
15	patron.view_history	View Circulation History	Can view patron's checkout history	Patron Management
16	patron.lock_unlock	Lock/Unlock Account	Can lock or unlock patron accounts	Patron Management
17	catalog.view	View Catalog	Can search and browse catalog	Catalog
18	catalog.edit	Edit Item	Can edit catalog item metadata	Catalog
19	catalog.add	Add Item	Can add new items to catalog	Catalog
20	catalog.delete	Delete Item	Can delete items from catalog	Catalog
21	catalog.bulk_edit	Bulk Edit	Can bulk edit multiple items	Catalog
22	catalog.import	Import Items	Can import items from external sources	Catalog
23	inventory.view	View Inventory	Can view item copies and locations	Inventory
24	inventory.edit	Edit Inventory	Can change item copy locations and status	Inventory
25	inventory.add_copy	Add Copy	Can add new copies of items	Inventory
26	inventory.remove_copy	Remove Copy	Can remove copies from inventory	Inventory
27	reports.view_circulation	View Circulation Reports	Can view circulation statistics	Reports
28	reports.view_financial	View Financial Reports	Can view financial/fine reports	Reports
29	reports.view_collection	View Collection Reports	Can view collection analysis reports	Reports
30	reports.export	Export Reports	Can export report data	Reports
31	reports.admin	Admin Reports	Can view admin-only reports	Reports
32	staff.view_all	View All Staff	Can view staff list	Staff Admin
33	staff.manage	Manage Staff	Can manage staff accounts and permissions	Staff Admin
34	staff.view_logs	View Logs	Can view system activity logs	Staff Admin
35	staff.system_config	System Configuration	Can modify system settings	Staff Admin
36	learning.view_courses	View Courses	Can view available courses	Learning
37	learning.enroll	Enroll in Courses	Can enroll in courses	Learning
38	learning.manage_courses	Manage Courses	Can create and edit courses	Learning
39	learning.grade_assignments	Grade Assignments	Can grade course assignments	Learning
40	learning.view_progress	View Progress	Can view student progress	Learning
41	learning.manage_certificates	Manage Certificates	Can issue and revoke certificates	Learning
42	events.view	View Events	Can view library events	Events
43	events.register	Register for Events	Can register for events	Events
44	events.manage	Manage Events	Can create and edit events	Events
45	events.cancel	Cancel Events	Can cancel events	Events
46	board.view_minutes	View Meeting Minutes	Can view board meeting minutes	Board
47	board.manage_meetings	Manage Meetings	Can schedule and manage board meetings	Board
48	board.manage_members	Manage Members	Can manage board member roster	Board
49	board.vote	Vote on Matters	Can participate in board votes	Board
50	ai.use_ernie	Use Ernie	Can chat with Ernie the library cat	AI Tools
51	ai.use_reader_advisory	Use Reader Advisory	Can get book recommendations	AI Tools
52	ai.use_writer	Use Writer	Can use AI writing assistant	AI Tools
53	ai.manage_tools	Manage AI Tools	Can enable/disable AI tools	AI Tools
54	community.view_announcements	View Announcements	Can view library announcements	Community
55	community.create_announcement	Create Announcement	Can create announcements	Community
56	community.view_staff_bios	View Staff Bios	Can view staff member information	Community
57	community.edit_staff_bios	Edit Staff Bios	Can edit staff member information	Community
58	digital.access_ebooks	Access eBooks	Can access digital books	Digital Resources
59	digital.access_audiobooks	Access Audiobooks	Can access digital audiobooks	Digital Resources
60	digital.access_databases	Access Databases	Can access research databases	Digital Resources
\.


--
-- Data for Name: public_domain_hashes; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.public_domain_hashes (id, file_hash, title, author, source, created_at) FROM stdin;
\.


--
-- Data for Name: purchase_order_items; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.purchase_order_items (id, purchase_order_id, title, author, isbn, quantity, unit_price, received_quantity, notes, catalog_item_id, created_at) FROM stdin;
\.


--
-- Data for Name: purchase_orders; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.purchase_orders (id, po_number, vendor_id, fund_id, order_date, expected_delivery, actual_delivery, status, total_amount, notes, approved_by_id, approved_at, rejection_notes, created_by_id, created_at, updated_at) FROM stdin;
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
1	Summer Reading Challenge 2026	Read 10 books this summer and earn prizes! Open to all ages.	summer	All Ages	5	100	2026-06-01	2026-08-31	books	10	f	2026-01-26 09:11:16.318703+00	6
2	Kids Reading Adventure 2026	Log your reading minutes and level up! Track your progress throughout the year.	year_round	Children	5	12	2026-01-01	2026-12-31	minutes	6000	t	2026-01-26 09:11:16.318703+00	6
3	Winter Reading Warm-Up 2025-2026	Stay cozy and read during the winter months!	winter	All Ages	5	100	2025-12-01	2026-02-28	books	5	f	2026-01-26 09:11:16.318703+00	6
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
1	23	10	14	2026-01-26	1331	11	23	3	2943	2026-01-26 09:11:29.640776+00
2	24	4	22	2026-01-26	2655	12	24	3	2450	2026-01-26 09:11:29.640776+00
3	25	14	16	2026-01-25	1547	50	12	20	2229	2026-01-26 09:11:29.640776+00
4	26	8	13	2026-01-26	1834	21	14	5	2022	2026-01-26 09:11:29.640776+00
\.


--
-- Data for Name: refresh_tokens; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.refresh_tokens (id, user_id, token, device_info, ip_address, created_at, expires_at, revoked_at) FROM stdin;
1	2	ahybBUg5FQghQ6qxMMpiWACuNI2w97oOZrIvKd6yGMA	Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/144.0.0.0 Safari/537.36	172.20.0.6	2026-01-21 01:57:20.267043+00	2026-01-28 01:57:20.521655+00	\N
2	2	0qQWhEzprEs_MRRH7xXO79iCnggMLSRsoBuNfKwCuDo	Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/144.0.0.0 Safari/537.36	172.20.0.6	2026-01-21 09:56:51.767565+00	2026-01-28 09:56:52.055697+00	\N
3	7	E5YVFVgK_8XX67vxR-hF2588ZBEbLO9prQi4rirSOZg	curl/8.5.0	172.20.0.5	2026-01-26 08:41:06.280304+00	2026-02-02 08:41:06.527441+00	\N
4	7	cc3r_1r-kApaDtFq-kHB7rgmY_LsEyP1VXvGf__-ExM	curl/8.5.0	172.20.0.5	2026-01-26 08:42:59.594085+00	2026-02-02 08:42:59.822579+00	\N
5	5	XGxBaBcfbLeC70jdfMExP4wh558CMe2_zve8MMgv8OA	curl/8.5.0	172.20.0.5	2026-01-26 08:42:59.847869+00	2026-02-02 08:43:00.075292+00	\N
6	4	i8cycCz06-hqooTL8iYlcH55_THd7vOSmDyFp0PJzJs	Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/144.0.0.0 Safari/537.36	172.20.0.5	2026-01-26 08:58:17.598375+00	2026-02-02 08:58:17.825152+00	\N
7	4	EO5X7B0S_8IbPXdkpQ75s3H1jADAfAnS9wnqJD5ovPY	Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/144.0.0.0 Safari/537.36	172.20.0.6	2026-01-26 11:51:57.746286+00	2026-02-02 11:51:58.063137+00	\N
8	2	gJv6JIJCEF_Wr_yXDb7qk9gBMNXRARPGADisTaxi8HM	curl/8.5.0	172.20.0.6	2026-01-26 21:20:23.662162+00	2026-02-02 21:20:23.899342+00	\N
9	7	Be9oXGOXA8s4WfiNGjl0Y8YRiA4-W2zzmp840Gehgxs	curl/8.5.0	172.20.0.6	2026-01-26 21:20:28.908775+00	2026-02-02 21:20:29.140951+00	\N
10	2	-u19IMyS8Fs06wGmlOSUpAMc1unlHGoTkiF25-ZxXHY	curl/8.5.0	172.20.0.6	2026-01-26 21:23:00.206728+00	2026-02-02 21:23:00.476513+00	\N
11	2	XA6ZdGEM8SyQCrPynmTFiEXgjk4Sx_lbLzLqllb2d6o	curl/8.5.0	172.20.0.6	2026-01-26 22:39:42.156948+00	2026-02-02 22:39:42.464125+00	\N
\.


--
-- Data for Name: role_permissions; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.role_permissions (id, role, permission_id) FROM stdin;
1	SUPER_ADMIN	1
2	SUPER_ADMIN	2
3	SUPER_ADMIN	3
4	SUPER_ADMIN	4
5	SUPER_ADMIN	5
6	SUPER_ADMIN	6
7	SUPER_ADMIN	7
8	SUPER_ADMIN	8
9	SUPER_ADMIN	9
10	SUPER_ADMIN	10
11	SUPER_ADMIN	11
12	SUPER_ADMIN	12
13	SUPER_ADMIN	13
14	SUPER_ADMIN	14
15	SUPER_ADMIN	15
16	SUPER_ADMIN	16
17	SUPER_ADMIN	17
18	SUPER_ADMIN	18
19	SUPER_ADMIN	19
20	SUPER_ADMIN	20
21	SUPER_ADMIN	21
22	SUPER_ADMIN	22
23	SUPER_ADMIN	23
24	SUPER_ADMIN	24
25	SUPER_ADMIN	25
26	SUPER_ADMIN	26
27	SUPER_ADMIN	27
28	SUPER_ADMIN	28
29	SUPER_ADMIN	29
30	SUPER_ADMIN	30
31	SUPER_ADMIN	31
32	SUPER_ADMIN	32
33	SUPER_ADMIN	33
34	SUPER_ADMIN	34
35	SUPER_ADMIN	35
36	SUPER_ADMIN	36
37	SUPER_ADMIN	37
38	SUPER_ADMIN	38
39	SUPER_ADMIN	39
40	SUPER_ADMIN	40
41	SUPER_ADMIN	41
42	SUPER_ADMIN	42
43	SUPER_ADMIN	43
44	SUPER_ADMIN	44
45	SUPER_ADMIN	45
46	SUPER_ADMIN	46
47	SUPER_ADMIN	47
48	SUPER_ADMIN	48
49	SUPER_ADMIN	49
50	SUPER_ADMIN	50
51	SUPER_ADMIN	51
52	SUPER_ADMIN	52
53	SUPER_ADMIN	53
54	SUPER_ADMIN	54
55	SUPER_ADMIN	55
56	SUPER_ADMIN	56
57	SUPER_ADMIN	57
58	SUPER_ADMIN	58
59	SUPER_ADMIN	59
60	SUPER_ADMIN	60
61	ADMIN	1
62	ADMIN	2
63	ADMIN	3
64	ADMIN	4
65	ADMIN	5
66	ADMIN	6
67	ADMIN	7
68	ADMIN	8
69	ADMIN	9
70	ADMIN	10
71	ADMIN	11
72	ADMIN	12
73	ADMIN	15
74	ADMIN	16
75	ADMIN	17
76	ADMIN	18
77	ADMIN	19
78	ADMIN	20
79	ADMIN	21
80	ADMIN	23
81	ADMIN	24
82	ADMIN	25
83	ADMIN	26
84	ADMIN	27
85	ADMIN	28
86	ADMIN	29
87	ADMIN	30
88	ADMIN	36
89	ADMIN	38
90	ADMIN	39
91	ADMIN	40
92	ADMIN	41
93	ADMIN	42
94	ADMIN	44
95	ADMIN	45
96	ADMIN	54
97	ADMIN	55
98	ADMIN	56
99	ADMIN	57
100	ADMIN	58
101	ADMIN	59
102	ADMIN	60
103	STAFF	1
104	STAFF	2
105	STAFF	3
106	STAFF	4
107	STAFF	5
108	STAFF	7
109	STAFF	9
110	STAFF	13
111	STAFF	14
112	STAFF	15
113	STAFF	17
114	STAFF	23
115	STAFF	24
116	STAFF	27
117	STAFF	36
118	STAFF	37
119	STAFF	40
120	STAFF	42
121	STAFF	43
122	STAFF	54
123	STAFF	56
124	STAFF	58
125	STAFF	59
126	STAFF	60
127	PATRON	1
128	PATRON	2
129	PATRON	3
130	PATRON	4
131	PATRON	5
132	PATRON	6
133	PATRON	13
134	PATRON	14
135	PATRON	17
136	PATRON	36
137	PATRON	37
138	PATRON	40
139	PATRON	42
140	PATRON	43
141	PATRON	50
142	PATRON	51
143	PATRON	52
144	PATRON	54
145	PATRON	56
146	PATRON	58
147	PATRON	59
148	PATRON	60
149	CHILD	1
150	CHILD	2
151	CHILD	3
152	CHILD	4
153	CHILD	5
154	CHILD	13
155	CHILD	14
156	CHILD	17
157	CHILD	36
158	CHILD	37
159	CHILD	40
160	CHILD	42
161	CHILD	43
162	CHILD	50
163	CHILD	54
164	CHILD	58
165	CHILD	59
166	BOOKMOBILE	1
167	BOOKMOBILE	2
168	BOOKMOBILE	3
169	BOOKMOBILE	4
170	BOOKMOBILE	5
171	BOOKMOBILE	7
172	BOOKMOBILE	9
173	BOOKMOBILE	10
174	BOOKMOBILE	11
175	BOOKMOBILE	15
176	BOOKMOBILE	17
177	BOOKMOBILE	23
178	BOOKMOBILE	27
179	BOOKMOBILE	42
180	BOOKMOBILE	54
181	BOOKMOBILE	56
182	BOOKMOBILE	58
183	BOOKMOBILE	59
184	HOMEBOND	1
185	HOMEBOND	2
186	HOMEBOND	3
187	HOMEBOND	4
188	HOMEBOND	5
189	HOMEBOND	13
190	HOMEBOND	14
191	HOMEBOND	17
192	HOMEBOND	36
193	HOMEBOND	37
194	HOMEBOND	40
195	HOMEBOND	42
196	HOMEBOND	50
197	HOMEBOND	51
198	HOMEBOND	54
199	HOMEBOND	58
200	HOMEBOND	59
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
1	SUPER_ADMIN	999	999	999	365	365	0	t	f	0	0	t	t	t	t	f	f
2	ADMIN	50	50	10	60	30	0	t	f	0	0	t	t	t	t	f	f
3	STAFF	25	25	5	42	14	0	t	f	0	0	t	t	t	t	f	f
4	PATRON	10	5	2	21	7	2500	f	f	0	0	t	t	f	f	f	f
5	CHILD	8	3	2	21	7	0	t	t	10	60	t	f	f	f	t	f
6	BOOKMOBILE	100	50	10	28	14	0	t	f	0	0	t	t	f	f	f	f
7	HOMEBOND	8	3	3	28	14	0	t	f	0	0	t	t	f	f	f	t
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
1	Administrator	System Administrator	Managing the Library System	\N	\N	\N	1	t	1	2	2026-01-21 01:58:11.828027+00	2026-01-21 01:58:11.828027+00
2	Marlene	Library Director	Marlene has been with Little Schitt Creek Library for over 20 years, serving as director since 2015. She believes libraries are about people, not just books, and has championed programs that serve the whole community.	\N	Once found a $500 bill being used as a bookmark (returned it to the patron!)	To Kill a Mockingbird by Harper Lee	20	t	1	\N	2026-01-21 10:18:08.815209+00	2026-01-21 10:18:08.815209+00
3	Derek	Assistant Director	Derek joined the library in 2018 after years in corporate management. He oversees operations, technology, and keeps everything running smoothly behind the scenes.	\N	Former semi-professional chess player	The Martian by Andy Weir	5	t	2	\N	2026-01-21 10:18:08.815209+00	2026-01-21 10:18:08.815209+00
4	Patty	Reference Librarian	Patty has 40 years of experience and can match any patron with their perfect book. She's a walking encyclopedia of reader's advisory and local history.	\N	Has read over 10,000 books in her lifetime (she keeps a list)	Lonesome Dove by Larry McMurtry	40	t	3	\N	2026-01-21 10:18:08.815209+00	2026-01-21 10:18:08.815209+00
5	Thel	Circulation Manager	Thel runs the circulation desk with warmth and efficiency. She knows every regular patron by name and always has a smile ready.	\N	Holds the record for fastest checkout (47 items in under 3 minutes)	Little Women by Louisa May Alcott	12	t	4	\N	2026-01-21 10:18:08.815209+00	2026-01-21 10:18:08.815209+00
6	Jasmine	Youth Services Librarian	Jasmine brings energy and creativity to children's programming. From story time to STEM activities, she makes the library magical for young patrons.	\N	Does all the voices during story time (kids' favorite is her dragon)	Where the Wild Things Are by Maurice Sendak	7	t	5	\N	2026-01-21 10:18:08.815209+00	2026-01-21 10:18:08.815209+00
7	Donna Fay	Elmdale Branch Manager	Donna Fay manages the Elmdale branch and is famous for her Friday cookies. She believes a library should feel like home, and at Elmdale, it does.	\N	Her snickerdoodle recipe won the county fair three years running	The Guernsey Literary and Potato Peel Pie Society	15	t	6	\N	2026-01-21 10:18:08.815209+00	2026-01-21 10:18:08.815209+00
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
1	2	light	medium	f	f	f	balanced	f	f	default	2026-01-21 13:32:27.474111+00
2	4	dark	medium	f	f	f	balanced	f	f	default	2026-01-26 09:21:50.95398+00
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
1	2	0	0	0	\N	0	0	0	2026-01-21 10:09:20.509619+00
2	4	0	0	0	\N	0	0	0	2026-01-26 11:52:31.617411+00
\.


--
-- Data for Name: users; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.users (id, email, password_hash, first_name, last_name, role, is_active, library_card, phone, address, reading_minutes_owed, reading_minutes_logged, failed_login_attempts, locked_until, reset_token, reset_token_expires, email_verified, verification_token, track_reading_history, created_at, updated_at, is_super_admin, is_trainer, verification_token_expires) FROM stdin;
23	michael.brown@email.com	$2b$12$mTUxkOHWWPKdZlpE6z6iN.8yybz859g82LQ2tFd4RDPCZpwsxBt8e	Michael	Brown	PATRON	t	LSC-37DCF985	555-0104	321 Elm St, Little Schitt Creek	0	0	0	\N	\N	\N	t	\N	f	2026-01-26 09:05:57.818808+00	\N	f	f	\N
24	jessica.jones@email.com	$2b$12$6UrtDjtYcAHOlQtgF41U3.o68qX29EkL1kG94syO.MPBOZEh2u/TW	Jessica	Jones	PATRON	t	LSC-64E60E48	555-0105	654 Birch Ln, Little Schitt Creek	0	0	0	\N	\N	\N	t	\N	f	2026-01-26 09:05:57.818808+00	\N	f	f	\N
25	david.garcia@email.com	$2b$12$jfiaIXS03fxo6EbJ8Ny/oepX.cEscTeaThwxgeH.PVh/ClIEFQzI2	David	Garcia	PATRON	t	LSC-B2B205EE	555-0106	987 Cedar Dr, Little Schitt Creek	0	0	0	\N	\N	\N	t	\N	f	2026-01-26 09:05:57.818808+00	\N	f	f	\N
26	lisa.martinez@email.com	$2b$12$R9ttccOdtDUCdRx.n8PIf.AWNUiY033r1uRi2MyLBdHUAm7G1rKXO	Lisa	Martinez	PATRON	t	LSC-D925D05A	555-0107	147 Willow Way, Little Schitt Creek	0	0	0	\N	\N	\N	t	\N	f	2026-01-26 09:05:57.818808+00	\N	f	f	\N
27	robert.taylor@email.com	$2b$12$5ssKzlA6p5LMNJm7hPHli.mgFknTN51VV4fFXfeGa/SBmXllcLMiK	Robert	Taylor	PATRON	t	LSC-80E39E74	555-0108	258 Spruce Ct, Little Schitt Creek	0	0	0	\N	\N	\N	t	\N	f	2026-01-26 09:05:57.818808+00	\N	f	f	\N
7	patron@lsc.org	$2b$12$MwVxY4LZy5gnkTBc00mUkOE1b4Cnrgb.IcWFYDCcxKnneoi.dOhBm	Patron	User	PATRON	t	\N	\N	\N	0	0	0	\N	\N	\N	t	\N	t	2026-01-21 10:30:41.408857+00	2026-01-26 21:20:28.908775+00	f	f	\N
35	test.success@email.com	$2b$12$ui42A8CSWgdM4Yy09W974egJFX9So9XX9SV03nvkp1CHslDSwq20e	Test	Success	PATRON	t	LSC-DBBF183D	\N	\N	0	0	0	\N	\N	\N	t	\N	f	2026-01-26 09:38:29.88861+00	\N	f	f	\N
36	megan.rivers@email.com	$2b$12$gCfUEmuDUj0FzXhVkWQFyOoUufkg.H4qhHyTmLF/MSA71wZmuiKF.	Megan	Rivers	PATRON	t	LSC-0C99307B	\N	\N	0	0	0	\N	\N	\N	t	\N	f	2026-01-26 09:39:24.048691+00	\N	f	f	\N
37	alex.storm@email.com	$2b$12$ILMD4CAgfYBtQC2RlvGkjuGLmz4LjL9MAP/PL.YYvgaw0xbEvC4Xy	Alex	Storm	PATRON	t	LSC-2A9F98FA	\N	\N	0	0	0	\N	\N	\N	t	\N	f	2026-01-26 09:39:24.048691+00	\N	f	f	\N
38	lisa.harper@email.com	$2b$12$uQXYcZmwQLOQhorjzaFSw.ZfdWXJWAGiyGfM70V3sAusw7GnyM8u6	Lisa	Harper	PATRON	t	LSC-E4A9CA1E	\N	\N	0	0	0	\N	\N	\N	t	\N	f	2026-01-26 09:39:24.048691+00	\N	f	f	\N
39	james.blackwood@email.com	$2b$12$av.SWOXK8qXxaQKQegy5yuw2PQEcOZU/TeRBy5GvqcQkA/QGgjJLG	James	Blackwood	PATRON	t	LSC-BECF3DF7	\N	\N	0	0	0	\N	\N	\N	t	\N	f	2026-01-26 09:39:24.048691+00	\N	f	f	\N
40	oliver.jones764@example.com	$2b$12$dummy_hash	Oliver	Jones	PATRON	t	\N	\N	\N	0	0	0	\N	\N	\N	f	\N	f	2026-01-26 09:47:53.538603+00	\N	f	f	\N
41	alexander.johnson195@example.com	$2b$12$dummy_hash	Alexander	Johnson	PATRON	t	\N	\N	\N	0	0	0	\N	\N	\N	f	\N	f	2026-01-26 09:47:53.538603+00	\N	f	f	\N
42	samuel.davis985@example.com	$2b$12$dummy_hash	Samuel	Davis	PATRON	t	\N	\N	\N	0	0	0	\N	\N	\N	f	\N	f	2026-01-26 09:47:53.538603+00	\N	f	f	\N
20	sarah.miller@email.com	$2b$12$ImFdbOkNxs.sAkeKKCQJuecH5mBoWP4PXtc9VDk6kGzlZpdj1oSjW	Sarah	Miller	PATRON	t	LSC-12A3F6AD	555-0101	123 Maple St, Little Schitt Creek	0	0	0	\N	\N	\N	t	\N	f	2026-01-26 09:05:57.818808+00	\N	f	f	\N
21	james.wilson@email.com	$2b$12$uL.JWsUlK7TMHmm1yZfRhO6L8E8AK2UzmsNTOJS4zFTzX.ZkHmscC	James	Wilson	PATRON	t	LSC-56261B60	555-0102	456 Oak Ave, Little Schitt Creek	0	0	0	\N	\N	\N	t	\N	f	2026-01-26 09:05:57.818808+00	\N	f	f	\N
22	emily.davis@email.com	$2b$12$FhM7Q.hYRLRMmd8BLLhbIOd8/LaFgSB.YXLHCG5KMBipUvmV4i7iO	Emily	Davis	PATRON	t	LSC-0151F04F	555-0103	789 Pine Rd, Little Schitt Creek	0	0	0	\N	\N	\N	t	\N	f	2026-01-26 09:05:57.818808+00	\N	f	f	\N
43	harper.lewis549@example.com	$2b$12$dummy_hash	Harper	Lewis	PATRON	t	\N	\N	\N	0	0	0	\N	\N	\N	f	\N	f	2026-01-26 09:47:53.538603+00	\N	f	f	\N
44	mason.garcia714@example.com	$2b$12$dummy_hash	Mason	Garcia	PATRON	t	\N	\N	\N	0	0	0	\N	\N	\N	f	\N	f	2026-01-26 09:47:53.538603+00	\N	f	f	\N
45	mason.walker545@example.com	$2b$12$dummy_hash	Mason	Walker	PATRON	t	\N	\N	\N	0	0	0	\N	\N	\N	f	\N	f	2026-01-26 09:47:53.538603+00	\N	f	f	\N
46	amelia.williams404@example.com	$2b$12$dummy_hash	Amelia	Williams	PATRON	t	\N	\N	\N	0	0	0	\N	\N	\N	f	\N	f	2026-01-26 09:47:53.538603+00	\N	f	f	\N
47	camila.lewis306@example.com	$2b$12$dummy_hash	Camila	Lewis	PATRON	t	\N	\N	\N	0	0	0	\N	\N	\N	f	\N	f	2026-01-26 09:47:53.538603+00	\N	f	f	\N
48	sebastian.thomas102@example.com	$2b$12$dummy_hash	Sebastian	Thomas	PATRON	t	\N	\N	\N	0	0	0	\N	\N	\N	f	\N	f	2026-01-26 09:47:53.538603+00	\N	f	f	\N
49	emma.hall427@example.com	$2b$12$dummy_hash	Emma	Hall	PATRON	t	\N	\N	\N	0	0	0	\N	\N	\N	f	\N	f	2026-01-26 09:47:53.538603+00	\N	f	f	\N
50	william.johnson722@example.com	$2b$12$dummy_hash	William	Johnson	PATRON	t	\N	\N	\N	0	0	0	\N	\N	\N	f	\N	f	2026-01-26 09:47:53.538603+00	\N	f	f	\N
51	aiden.garcia623@example.com	$2b$12$dummy_hash	Aiden	Garcia	PATRON	t	\N	\N	\N	0	0	0	\N	\N	\N	f	\N	f	2026-01-26 09:47:53.538603+00	\N	f	f	\N
52	sophia.young654@example.com	$2b$12$dummy_hash	Sophia	Young	PATRON	t	\N	\N	\N	0	0	0	\N	\N	\N	f	\N	f	2026-01-26 09:47:53.538603+00	\N	f	f	\N
53	aiden.johnson658@example.com	$2b$12$dummy_hash	Aiden	Johnson	PATRON	t	\N	\N	\N	0	0	0	\N	\N	\N	f	\N	f	2026-01-26 09:47:53.538603+00	\N	f	f	\N
54	benjamin.smith703@example.com	$2b$12$dummy_hash	Benjamin	Smith	PATRON	t	\N	\N	\N	0	0	0	\N	\N	\N	f	\N	f	2026-01-26 09:47:53.538603+00	\N	f	f	\N
55	aiden.lee511@example.com	$2b$12$dummy_hash	Aiden	Lee	PATRON	t	\N	\N	\N	0	0	0	\N	\N	\N	f	\N	f	2026-01-26 09:47:53.538603+00	\N	f	f	\N
5	admin@lsc.org	$2b$12$MwVxY4LZy5gnkTBc00mUkOE1b4Cnrgb.IcWFYDCcxKnneoi.dOhBm	Admin	User	ADMIN	t	\N	\N	\N	0	0	1	\N	\N	\N	t	\N	t	2026-01-21 10:30:41.408857+00	2026-01-26 11:50:35.394207+00	f	f	\N
6	staff@lsc.org	$2b$12$MwVxY4LZy5gnkTBc00mUkOE1b4Cnrgb.IcWFYDCcxKnneoi.dOhBm	Staff	Member	STAFF	t	\N	\N	\N	0	0	0	\N	\N	\N	t	\N	t	2026-01-21 10:30:41.408857+00	\N	f	f	\N
4	superadmin@lsc.org	$2b$12$MwVxY4LZy5gnkTBc00mUkOE1b4Cnrgb.IcWFYDCcxKnneoi.dOhBm	Super	Admin	SUPER_ADMIN	t	\N	\N	\N	0	0	0	\N	\N	\N	t	\N	t	2026-01-21 10:30:41.408857+00	2026-01-24 01:27:31.002637+00	f	f	\N
8	child@lsc.org	$2b$12$MwVxY4LZy5gnkTBc00mUkOE1b4Cnrgb.IcWFYDCcxKnneoi.dOhBm	Child	User	CHILD	t	\N	\N	\N	0	0	0	\N	\N	\N	t	\N	t	2026-01-21 10:30:41.408857+00	\N	f	f	\N
9	bookmobile@lsc.org	$2b$12$MwVxY4LZy5gnkTBc00mUkOE1b4Cnrgb.IcWFYDCcxKnneoi.dOhBm	Book	Mobile	BOOKMOBILE	t	\N	\N	\N	0	0	0	\N	\N	\N	t	\N	t	2026-01-21 10:30:41.408857+00	\N	f	f	\N
10	homebond@lsc.org	$2b$12$MwVxY4LZy5gnkTBc00mUkOE1b4Cnrgb.IcWFYDCcxKnneoi.dOhBm	Home	Bond	HOMEBOND	t	\N	\N	\N	0	0	0	\N	\N	\N	t	\N	t	2026-01-21 10:30:41.408857+00	\N	f	f	\N
2	admin@littleschitt.com	$2b$12$MwVxY4LZy5gnkTBc00mUkOE1b4Cnrgb.IcWFYDCcxKnneoi.dOhBm	Admin	User	ADMIN	t	\N	\N	\N	0	0	0	\N	\N	\N	t	\N	f	2026-01-21 01:54:42.659268+00	2026-01-26 21:20:23.662162+00	f	f	\N
77	mhayes@example.com	$2b$12$lorg3AWHJcrTqGRoQ4gQwOcbNyNSP5kUUvRQIJofD1pajzhA9PhTS	Margaret	Hayes	PATRON	t	\N	\N	\N	0	0	0	\N	\N	\N	t	\N	f	2026-01-27 10:32:00.810934+00	\N	f	f	\N
78	jrthompson@example.com	$2b$12$fsNJCTG/BIE0naCmGfMJrOv06p62EzwHweJOquEpgYmFRTUCkCA/a	James Robert	Thompson	PATRON	t	\N	\N	\N	0	0	0	\N	\N	\N	t	\N	f	2026-01-27 10:32:00.810934+00	\N	f	f	\N
79	schen@example.com	$2b$12$Kab1O5EwYy7JDReHDjpyA.w46.9z7gwscevnhMhi7MhF99tPoZk.S	Sarah	Chen	PATRON	t	\N	\N	\N	0	0	0	\N	\N	\N	t	\N	f	2026-01-27 10:32:00.810934+00	\N	f	f	\N
80	bobm@example.com	$2b$12$JvRF80KW9bNtuba8Gs4Ny.TuLRRN65tcv44SLHoHAfhtvj7bFXIGq	Robert	Martinez	PATRON	t	\N	\N	\N	0	0	0	\N	\N	\N	t	\N	f	2026-01-27 10:32:00.810934+00	\N	f	f	\N
81	erose@example.com	$2b$12$j6xZ1uK66nxO2SXV0SfNn.MqqhSnAaTHV9TZ4N.Crk9eo0rOjH4F2	Emily Rose	Patterson	PATRON	t	\N	\N	\N	0	0	0	\N	\N	\N	t	\N	f	2026-01-27 10:32:00.810934+00	\N	f	f	\N
\.


--
-- Data for Name: vendors; Type: TABLE DATA; Schema: public; Owner: lsc
--

COPY public.vendors (id, name, contact_name, email, phone, address, account_number, notes, is_active, created_at, updated_at) FROM stdin;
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

SELECT pg_catalog.setval('public.ai_tools_id_seq', 5, true);


--
-- Name: announcements_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.announcements_id_seq', 3, true);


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

SELECT pg_catalog.setval('public.catalog_items_id_seq', 40, true);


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

SELECT pg_catalog.setval('public.checkouts_id_seq', 9, true);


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

SELECT pg_catalog.setval('public.courses_id_seq', 3, true);


--
-- Name: ebook_submission_reviews_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.ebook_submission_reviews_id_seq', 1, false);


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

SELECT pg_catalog.setval('public.events_id_seq', 6, true);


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

SELECT pg_catalog.setval('public.funds_id_seq', 1, false);


--
-- Name: holds_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.holds_id_seq', 1, false);


--
-- Name: indie_authors_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.indie_authors_id_seq', 20, true);


--
-- Name: indie_ebook_borrows_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.indie_ebook_borrows_id_seq', 4, true);


--
-- Name: indie_ebook_reviews_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.indie_ebook_reviews_id_seq', 18, true);


--
-- Name: indie_ebook_waitlist_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.indie_ebook_waitlist_id_seq', 1, false);


--
-- Name: indie_ebooks_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.indie_ebooks_id_seq', 26, true);


--
-- Name: indie_reading_list_items_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.indie_reading_list_items_id_seq', 1, false);


--
-- Name: indie_reading_lists_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.indie_reading_lists_id_seq', 1, false);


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

SELECT pg_catalog.setval('public.lessons_id_seq', 9, true);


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

SELECT pg_catalog.setval('public.modules_id_seq', 4, true);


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

SELECT pg_catalog.setval('public.permissions_id_seq', 60, true);


--
-- Name: public_domain_hashes_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.public_domain_hashes_id_seq', 1, false);


--
-- Name: purchase_order_items_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.purchase_order_items_id_seq', 1, false);


--
-- Name: purchase_orders_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.purchase_orders_id_seq', 1, false);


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

SELECT pg_catalog.setval('public.reading_log_entries_id_seq', 26, true);


--
-- Name: reading_logs_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.reading_logs_id_seq', 1, false);


--
-- Name: reading_programs_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.reading_programs_id_seq', 3, true);


--
-- Name: reading_registrations_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.reading_registrations_id_seq', 5, true);


--
-- Name: reading_stats_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.reading_stats_id_seq', 4, true);


--
-- Name: refresh_tokens_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.refresh_tokens_id_seq', 11, true);


--
-- Name: role_permissions_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.role_permissions_id_seq', 200, true);


--
-- Name: role_required_skills_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.role_required_skills_id_seq', 1, false);


--
-- Name: role_settings_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.role_settings_id_seq', 7, true);


--
-- Name: selection_list_items_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.selection_list_items_id_seq', 1, false);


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

SELECT pg_catalog.setval('public.staff_bios_id_seq', 7, true);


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

SELECT pg_catalog.setval('public.user_preferences_id_seq', 2, true);


--
-- Name: user_skills_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.user_skills_id_seq', 1, false);


--
-- Name: user_stats_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.user_stats_id_seq', 2, true);


--
-- Name: users_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.users_id_seq', 81, true);


--
-- Name: vendors_id_seq; Type: SEQUENCE SET; Schema: public; Owner: lsc
--

SELECT pg_catalog.setval('public.vendors_id_seq', 1, false);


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
-- Name: ebook_submission_reviews ebook_submission_reviews_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.ebook_submission_reviews
    ADD CONSTRAINT ebook_submission_reviews_pkey PRIMARY KEY (id);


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
-- Name: indie_authors indie_authors_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.indie_authors
    ADD CONSTRAINT indie_authors_pkey PRIMARY KEY (id);


--
-- Name: indie_authors indie_authors_user_id_key; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.indie_authors
    ADD CONSTRAINT indie_authors_user_id_key UNIQUE (user_id);


--
-- Name: indie_ebook_borrows indie_ebook_borrows_access_token_key; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.indie_ebook_borrows
    ADD CONSTRAINT indie_ebook_borrows_access_token_key UNIQUE (access_token);


--
-- Name: indie_ebook_borrows indie_ebook_borrows_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.indie_ebook_borrows
    ADD CONSTRAINT indie_ebook_borrows_pkey PRIMARY KEY (id);


--
-- Name: indie_ebook_reviews indie_ebook_reviews_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.indie_ebook_reviews
    ADD CONSTRAINT indie_ebook_reviews_pkey PRIMARY KEY (id);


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
-- Name: indie_reading_list_items indie_reading_list_items_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.indie_reading_list_items
    ADD CONSTRAINT indie_reading_list_items_pkey PRIMARY KEY (id);


--
-- Name: indie_reading_lists indie_reading_lists_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.indie_reading_lists
    ADD CONSTRAINT indie_reading_lists_pkey PRIMARY KEY (id);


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
-- Name: public_domain_hashes public_domain_hashes_file_hash_key; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.public_domain_hashes
    ADD CONSTRAINT public_domain_hashes_file_hash_key UNIQUE (file_hash);


--
-- Name: public_domain_hashes public_domain_hashes_pkey; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.public_domain_hashes
    ADD CONSTRAINT public_domain_hashes_pkey PRIMARY KEY (id);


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
-- Name: indie_reading_list_items uq_indie_reading_list_ebook; Type: CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.indie_reading_list_items
    ADD CONSTRAINT uq_indie_reading_list_ebook UNIQUE (list_id, ebook_id);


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
-- Name: ix_board_members_user_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_board_members_user_id ON public.board_members USING btree (user_id);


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
-- Name: ix_ebook_submission_reviews_ebook_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_ebook_submission_reviews_ebook_id ON public.ebook_submission_reviews USING btree (ebook_id);


--
-- Name: ix_ebook_submission_reviews_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_ebook_submission_reviews_id ON public.ebook_submission_reviews USING btree (id);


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
-- Name: ix_indie_authors_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_indie_authors_id ON public.indie_authors USING btree (id);


--
-- Name: ix_indie_authors_pen_name; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_indie_authors_pen_name ON public.indie_authors USING btree (pen_name);


--
-- Name: ix_indie_authors_verification_status; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_indie_authors_verification_status ON public.indie_authors USING btree (verification_status);


--
-- Name: ix_indie_ebook_borrows_access_token; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_indie_ebook_borrows_access_token ON public.indie_ebook_borrows USING btree (access_token);


--
-- Name: ix_indie_ebook_borrows_ebook_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_indie_ebook_borrows_ebook_id ON public.indie_ebook_borrows USING btree (ebook_id);


--
-- Name: ix_indie_ebook_borrows_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_indie_ebook_borrows_id ON public.indie_ebook_borrows USING btree (id);


--
-- Name: ix_indie_ebook_borrows_status; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_indie_ebook_borrows_status ON public.indie_ebook_borrows USING btree (status);


--
-- Name: ix_indie_ebook_borrows_user_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_indie_ebook_borrows_user_id ON public.indie_ebook_borrows USING btree (user_id);


--
-- Name: ix_indie_ebook_reviews_ebook_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_indie_ebook_reviews_ebook_id ON public.indie_ebook_reviews USING btree (ebook_id);


--
-- Name: ix_indie_ebook_reviews_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_indie_ebook_reviews_id ON public.indie_ebook_reviews USING btree (id);


--
-- Name: ix_indie_ebook_reviews_user_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_indie_ebook_reviews_user_id ON public.indie_ebook_reviews USING btree (user_id);


--
-- Name: ix_indie_ebook_waitlist_ebook_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_indie_ebook_waitlist_ebook_id ON public.indie_ebook_waitlist USING btree (ebook_id);


--
-- Name: ix_indie_ebook_waitlist_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_indie_ebook_waitlist_id ON public.indie_ebook_waitlist USING btree (id);


--
-- Name: ix_indie_ebook_waitlist_user_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_indie_ebook_waitlist_user_id ON public.indie_ebook_waitlist USING btree (user_id);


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
-- Name: ix_indie_ebooks_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_indie_ebooks_id ON public.indie_ebooks USING btree (id);


--
-- Name: ix_indie_ebooks_is_featured; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_indie_ebooks_is_featured ON public.indie_ebooks USING btree (is_featured);


--
-- Name: ix_indie_ebooks_is_staff_pick; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_indie_ebooks_is_staff_pick ON public.indie_ebooks USING btree (is_staff_pick);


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
-- Name: ix_indie_reading_list_items_ebook_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_indie_reading_list_items_ebook_id ON public.indie_reading_list_items USING btree (ebook_id);


--
-- Name: ix_indie_reading_list_items_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_indie_reading_list_items_id ON public.indie_reading_list_items USING btree (id);


--
-- Name: ix_indie_reading_list_items_list_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_indie_reading_list_items_list_id ON public.indie_reading_list_items USING btree (list_id);


--
-- Name: ix_indie_reading_lists_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_indie_reading_lists_id ON public.indie_reading_lists USING btree (id);


--
-- Name: ix_indie_reading_lists_user_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_indie_reading_lists_user_id ON public.indie_reading_lists USING btree (user_id);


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
-- Name: ix_public_domain_hashes_file_hash; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_public_domain_hashes_file_hash ON public.public_domain_hashes USING btree (file_hash);


--
-- Name: ix_public_domain_hashes_id; Type: INDEX; Schema: public; Owner: lsc
--

CREATE INDEX ix_public_domain_hashes_id ON public.public_domain_hashes USING btree (id);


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
-- Name: board_members board_members_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.board_members
    ADD CONSTRAINT board_members_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE SET NULL;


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
-- Name: indie_authors indie_authors_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.indie_authors
    ADD CONSTRAINT indie_authors_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: indie_authors indie_authors_verified_by_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.indie_authors
    ADD CONSTRAINT indie_authors_verified_by_id_fkey FOREIGN KEY (verified_by_id) REFERENCES public.users(id) ON DELETE SET NULL;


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
-- Name: indie_ebook_reviews indie_ebook_reviews_ebook_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.indie_ebook_reviews
    ADD CONSTRAINT indie_ebook_reviews_ebook_id_fkey FOREIGN KEY (ebook_id) REFERENCES public.indie_ebooks(id) ON DELETE CASCADE;


--
-- Name: indie_ebook_reviews indie_ebook_reviews_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.indie_ebook_reviews
    ADD CONSTRAINT indie_ebook_reviews_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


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
-- Name: indie_reading_list_items indie_reading_list_items_ebook_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.indie_reading_list_items
    ADD CONSTRAINT indie_reading_list_items_ebook_id_fkey FOREIGN KEY (ebook_id) REFERENCES public.indie_ebooks(id) ON DELETE CASCADE;


--
-- Name: indie_reading_list_items indie_reading_list_items_list_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.indie_reading_list_items
    ADD CONSTRAINT indie_reading_list_items_list_id_fkey FOREIGN KEY (list_id) REFERENCES public.indie_reading_lists(id) ON DELETE CASCADE;


--
-- Name: indie_reading_lists indie_reading_lists_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: lsc
--

ALTER TABLE ONLY public.indie_reading_lists
    ADD CONSTRAINT indie_reading_lists_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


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
-- PostgreSQL database dump complete
--

\unrestrict 0jLyHWH6AR6ikpeVzMVdDgXdw9hEloOqI0QkFwmUjmpLPwXkfIrnirI6MUEb40f

