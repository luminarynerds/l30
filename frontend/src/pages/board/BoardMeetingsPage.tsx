import * as Sentry from "@sentry/browser"
import { useEffect, useRef, useState, useCallback } from "react";
import { Calendar, MapPin, Video, Clock, Search, X, Filter } from "lucide-react";
import api from "../../api/api";
import { searchMeetings } from "../../api/board-api";
import type { MeetingSearchParams } from "../../api/board-api";
import { API_BASE } from '@/api/types'
import { useTranslation } from '@/i18n'
import { libraryConfig } from '@/config/library'

interface BoardMeeting {
  id: number;
  meeting_type: string;
  title: string;
  description?: string;
  scheduled_date: string;
  start_time?: string;
  end_time?: string;
  location?: string;
  is_virtual: boolean;
  virtual_meeting_url?: string;
  is_cancelled: boolean;
}

type MeetingListResponse =
  | BoardMeeting[]
  | {
      meetings?: BoardMeeting[];
      results?: BoardMeeting[];
      items?: BoardMeeting[];
    };

const meetingTypeLabels: Record<string, string> = {
  regular: "Regular Meeting",
  special: "Special Meeting",
  emergency: "Emergency Meeting",
  committee: "Committee Meeting",
  workshop: "Workshop",
  public_hearing: "Public Hearing",
};

const MEETING_TYPES = [
  { value: "", label: "All Types" },
  { value: "regular", label: "Regular Meeting" },
  { value: "special", label: "Special Meeting" },
  { value: "emergency", label: "Emergency Meeting" },
  { value: "committee", label: "Committee Meeting" },
  { value: "workshop", label: "Workshop" },
  { value: "public_hearing", label: "Public Hearing" },
];

const MEETING_STATUSES = [
  { value: "", label: "All Statuses" },
  { value: "scheduled", label: "Scheduled" },
  { value: "completed", label: "Completed" },
  { value: "cancelled", label: "Cancelled" },
];

const DEBOUNCE_MS = 300;

export default function BoardMeetingsPage() {
  const { t } = useTranslation()
  const [upcomingMeetings, setUpcomingMeetings] = useState<BoardMeeting[]>([]);
  const [pastMeetings, setPastMeetings] = useState<BoardMeeting[]>([]);
  const [searchResults, setSearchResults] = useState<BoardMeeting[]>([]);
  const [searchTotal, setSearchTotal] = useState(0);

  const [loading, setLoading] = useState(true);
  const [searchLoading, setSearchLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Search / filter state
  const [query, setQuery] = useState("");
  const [meetingType, setMeetingType] = useState("");
  const [meetingStatus, setMeetingStatus] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [hasRecording, setHasRecording] = useState(false);

  const debounceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const isSearchActive =
    query.trim() !== "" ||
    meetingType !== "" ||
    meetingStatus !== "" ||
    dateFrom !== "" ||
    dateTo !== "" ||
    hasRecording;

  // Initial load of all meetings (no filters)
  useEffect(() => {
    const getMeetingDate = (meeting: BoardMeeting): Date | null => {
      const dateValue = meeting.scheduled_date;
      if (!dateValue) return null;
      const parsed = new Date(dateValue);
      return Number.isNaN(parsed.getTime()) ? null : parsed;
    };

    const extractMeetings = (response: MeetingListResponse): BoardMeeting[] => {
      if (Array.isArray(response)) return response;
      if (Array.isArray(response.meetings)) return response.meetings;
      if (Array.isArray(response.results)) return response.results;
      if (Array.isArray(response.items)) return response.items;
      return [];
    };

    const fetchMeetings = async () => {
      try {
        const data = await api.get(`${API_BASE}/board/meetings?limit=50`) as MeetingListResponse;
        const meetings = extractMeetings(data);
        const now = new Date();
        const upcoming = meetings.filter(
          (m: BoardMeeting) => {
            const meetingDate = getMeetingDate(m);
            return meetingDate !== null && meetingDate >= now && !m.is_cancelled;
          }
        );
        const past = meetings.filter(
          (m: BoardMeeting) => {
            const meetingDate = getMeetingDate(m);
            return meetingDate === null || meetingDate < now || m.is_cancelled;
          }
        );
        setUpcomingMeetings(upcoming);
        setPastMeetings(past.slice(0, 10));
      } catch (_err) {
        setError("Unable to load meetings");
        Sentry.captureException(_err instanceof Error ? _err : new Error(String(_err)));
      } finally {
        setLoading(false);
      }
    };
    fetchMeetings();
  }, []);

  // Debounced search whenever filters change
  const runSearch = useCallback(async (params: MeetingSearchParams) => {
    setSearchLoading(true);
    try {
      const response = await searchMeetings({ ...params, limit: 50 });
      setSearchResults(response.results);
      setSearchTotal(response.total);
    } catch (_err) {
      Sentry.captureException(_err instanceof Error ? _err : new Error(String(_err)));
      setSearchResults([]);
      setSearchTotal(0);
    } finally {
      setSearchLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isSearchActive) {
      setSearchResults([]);
      setSearchTotal(0);
      return;
    }

    if (debounceTimer.current) clearTimeout(debounceTimer.current);

    debounceTimer.current = setTimeout(() => {
      const params: MeetingSearchParams = {};
      if (query.trim()) params.q = query.trim();
      if (meetingType) params.meeting_type = meetingType;
      if (meetingStatus) params.status = meetingStatus;
      if (dateFrom) params.date_from = dateFrom;
      if (dateTo) params.date_to = dateTo;
      if (hasRecording) params.has_recording = true;
      runSearch(params);
    }, DEBOUNCE_MS);

    return () => {
      if (debounceTimer.current) clearTimeout(debounceTimer.current);
    };
  }, [query, meetingType, meetingStatus, dateFrom, dateTo, hasRecording, isSearchActive, runSearch]);

  const clearFilters = () => {
    setQuery("");
    setMeetingType("");
    setMeetingStatus("");
    setDateFrom("");
    setDateTo("");
    setHasRecording(false);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  const formatTime = (dateString?: string) => {
    if (!dateString) return null;
    return new Date(dateString).toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
    });
  };

  const MeetingCard = ({ meeting }: { meeting: BoardMeeting }) => (
    <div className={"bg-brand-white dark:bg-earth-800 rounded-xl shadow p-6 " + (meeting.is_cancelled ? "opacity-60" : "")}>
      <div className="pb-2">
        <div className="flex justify-between items-start">
          <h3 className="text-lg font-semibold text-brand-dark dark:text-brand-cream">{meeting.title}</h3>
          {meeting.is_cancelled && (
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300">Cancelled</span>
          )}
        </div>
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-brand-cream text-brand-dark dark:text-brand-cream mt-2">
          {meetingTypeLabels[meeting.meeting_type] || meeting.meeting_type}
        </span>
      </div>
      <div className="space-y-2 text-sm mt-4">
        <div className="flex items-center gap-2 text-brand-dark/70 dark:text-brand-cream/90">
          <Calendar className="h-4 w-4" />
          <span>{formatDate(meeting.scheduled_date)}</span>
        </div>
        {meeting.start_time && (
          <div className="flex items-center gap-2 text-brand-dark/70 dark:text-brand-cream/90">
            <Clock className="h-4 w-4" />
            <span>
              {formatTime(meeting.start_time)}
              {meeting.end_time && " - " + formatTime(meeting.end_time)}
            </span>
          </div>
        )}
        {meeting.location && (
          <div className="flex items-center gap-2 text-brand-dark/70 dark:text-brand-cream/90">
            <MapPin className="h-4 w-4" />
            <span>{meeting.location}</span>
          </div>
        )}
        {meeting.is_virtual && meeting.virtual_meeting_url && (
          <div className="flex items-center gap-2 text-brand-accent dark:text-brand-accent-light">
            <Video className="h-4 w-4" />
            <a
              href={meeting.virtual_meeting_url}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:underline"
            >
              Join Virtual Meeting
            </a>
          </div>
        )}
        {meeting.description && (
          <p className="text-brand-dark/70 dark:text-brand-cream/90 mt-2">{meeting.description}</p>
        )}
        <a href={"/board/meetings/" + meeting.id} className="inline-block mt-2 px-4 py-2 border border-brand-border dark:border-earth-700 rounded text-sm text-brand-dark dark:text-brand-cream hover:bg-brand-cream dark:hover:bg-brand-surface">View Details</a>
      </div>
    </div>
  );

  if (loading) {
    return (
      <div className="container mx-auto py-8 px-4">
        <div className="motion-safe:animate-pulse space-y-4">
          <div className="h-8 bg-brand-cream dark:bg-brand-surface rounded w-1/3"></div>
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-48 bg-brand-cream dark:bg-brand-surface rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8 px-4">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-brand-dark dark:text-brand-cream">Board Meetings</h1>
        <p className="text-brand-dark/70 dark:text-brand-cream/90 mt-2">
          All board meetings are open to the public. Community members are
          welcome to attend and participate during the public comment period.
        </p>
      </div>

      {/* Search & Filter Panel */}
      <div className="mb-8 bg-brand-white dark:bg-earth-800 rounded-xl shadow p-5 space-y-4">
        {/* Text search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-brand-dark/40 dark:text-brand-cream/70 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('boardMeetings.searchMeetingsByTitleDescription')}
            aria-label={t('boardMeetings.searchMeetingsByTitleDescription2')}
            className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-brand-border bg-transparent text-brand-dark dark:text-brand-cream placeholder-earth-500 dark:placeholder-earth-500 focus:outline-none focus:ring-2 focus:ring-brand-surface"
          />
          {query && (
            <button
              onClick={() => setQuery("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-brand-dark/40 dark:text-brand-cream/70 hover:text-brand-dark dark:hover:text-brand-cream"
              aria-label="Clear search text"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Filter row */}
        <div className="flex flex-wrap gap-3 items-end">
          {/* Meeting type */}
          <div className="flex flex-col gap-1 min-w-[160px]">
            <label className="text-xs font-medium text-brand-dark/60 dark:text-brand-cream/70 flex items-center gap-1">
              <Filter className="h-3 w-3" /> Type
            </label>
            <select
              value={meetingType}
              onChange={(e) => setMeetingType(e.target.value)}
              className="rounded-lg border border-brand-border bg-transparent px-3 py-2 text-sm text-brand-dark dark:text-brand-cream focus:outline-none focus:ring-2 focus:ring-brand-surface dark:bg-earth-800"
            >
              {MEETING_TYPES.map((t) => (
                <option key={t.value} value={t.value}>{t.label}</option>
              ))}
            </select>
          </div>

          {/* Status */}
          <div className="flex flex-col gap-1 min-w-[140px]">
            <label className="text-xs font-medium text-brand-dark/60 dark:text-brand-cream/70">Status</label>
            <select
              value={meetingStatus}
              onChange={(e) => setMeetingStatus(e.target.value)}
              className="rounded-lg border border-brand-border bg-transparent px-3 py-2 text-sm text-brand-dark dark:text-brand-cream focus:outline-none focus:ring-2 focus:ring-brand-surface dark:bg-earth-800"
            >
              {MEETING_STATUSES.map((s) => (
                <option key={s.value} value={s.value}>{s.label}</option>
              ))}
            </select>
          </div>

          {/* Date from */}
          <div className="flex flex-col gap-1 min-w-[140px]">
            <label className="text-xs font-medium text-brand-dark/60 dark:text-brand-cream/70">From</label>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="rounded-lg border border-brand-border bg-transparent px-3 py-2 text-sm text-brand-dark dark:text-brand-cream focus:outline-none focus:ring-2 focus:ring-brand-surface dark:bg-earth-800"
            />
          </div>

          {/* Date to */}
          <div className="flex flex-col gap-1 min-w-[140px]">
            <label className="text-xs font-medium text-brand-dark/60 dark:text-brand-cream/70">To</label>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="rounded-lg border border-brand-border bg-transparent px-3 py-2 text-sm text-brand-dark dark:text-brand-cream focus:outline-none focus:ring-2 focus:ring-brand-surface dark:bg-earth-800"
            />
          </div>

          {/* Has recording */}
          <label className="flex items-center gap-2 text-sm text-brand-dark dark:text-brand-cream cursor-pointer self-end pb-2">
            <input
              type="checkbox"
              checked={hasRecording}
              onChange={(e) => setHasRecording(e.target.checked)}
              className="rounded border-brand-border accent-brand-surface h-4 w-4"
            />
            Has Recording
          </label>

          {/* Clear filters */}
          {isSearchActive && (
            <button
              onClick={clearFilters}
              className="self-end pb-2 flex items-center gap-1.5 text-sm text-brand-dark/60 dark:text-brand-cream/70 hover:text-brand-dark dark:hover:text-brand-cream underline underline-offset-2"
            >
              <X className="h-3.5 w-3.5" />
              Clear filters
            </button>
          )}
        </div>
      </div>

      {error ? (
        <div className="text-center py-12">
          <p className="text-brand-dark/70 dark:text-brand-cream/90">{error}</p>
        </div>
      ) : isSearchActive ? (
        /* Search results view */
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-2xl font-semibold text-brand-dark dark:text-brand-cream">
              Search Results
              {!searchLoading && (
                <span className="ml-2 text-base font-normal text-brand-dark/60 dark:text-brand-cream/70">
                  ({searchTotal} {searchTotal === 1 ? "meeting" : "meetings"})
                </span>
              )}
            </h2>
            {searchLoading && (
              <span className="text-sm text-brand-dark/50 dark:text-brand-cream/70 animate-pulse">Searching...</span>
            )}
          </div>

          {!searchLoading && searchResults.length === 0 ? (
            <div className="text-center py-16 bg-brand-white dark:bg-earth-800 rounded-xl shadow">
              <Search className="mx-auto h-10 w-10 text-brand-dark/20 dark:text-brand-cream/20 mb-3" />
              <p className="text-lg font-medium text-brand-dark dark:text-brand-cream mb-1">No meetings found</p>
              <p className="text-sm text-brand-dark/60 dark:text-brand-cream/70 mb-4">
                Try adjusting your search terms or filters.
              </p>
              <button
                onClick={clearFilters}
                className="px-4 py-2 rounded-lg border border-brand-border text-sm text-brand-dark dark:text-brand-cream hover:bg-brand-cream dark:hover:bg-brand-surface"
              >
                Clear all filters
              </button>
            </div>
          ) : (
            <div className="grid gap-4">
              {searchResults.map((meeting) => (
                <MeetingCard key={meeting.id} meeting={meeting} />
              ))}
            </div>
          )}
        </section>
      ) : (
        /* Default view: upcoming + past */
        <>
          <section className="mb-12">
            <h2 className="text-2xl font-semibold mb-4 text-brand-dark dark:text-brand-cream">Upcoming Meetings</h2>
            {upcomingMeetings.length === 0 ? (
              <p className="text-brand-dark/70 dark:text-brand-cream/90">
                No upcoming meetings scheduled. Check back soon.
              </p>
            ) : (
              <div className="grid gap-4">
                {upcomingMeetings.map((meeting) => (
                  <MeetingCard key={meeting.id} meeting={meeting} />
                ))}
              </div>
            )}
          </section>

          {pastMeetings.length > 0 && (
            <section>
              <h2 className="text-2xl font-semibold mb-4 text-brand-dark dark:text-brand-cream">Past Meetings</h2>
              <div className="grid gap-4">
                {pastMeetings.map((meeting) => (
                  <MeetingCard key={meeting.id} meeting={meeting} />
                ))}
              </div>
            </section>
          )}
        </>
      )}

      <div className="mt-12 bg-brand-cream dark:bg-earth-800 rounded-xl p-6">
        <h2 className="text-xl font-semibold mb-4 text-earth-900 dark:text-brand-cream">Meeting Information</h2>
        <p className="text-brand-dark/70 dark:text-brand-cream/90 mb-2">
          Regular board meetings are held on the second Tuesday of each month at
          6:00 PM at the {libraryConfig.city}, 123 Main Street.
        </p>
        <p className="text-brand-dark/70 dark:text-brand-cream/90">
          Meeting agendas are posted 72 hours before each meeting. Meeting
          minutes are available after approval by the board.
        </p>
      </div>
    </div>
  );
}