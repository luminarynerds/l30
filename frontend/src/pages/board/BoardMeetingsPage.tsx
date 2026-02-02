import { useEffect, useState } from "react";
import { Calendar, MapPin, Video, Clock } from "lucide-react";
import api from "../../services/api";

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

const meetingTypeLabels: Record<string, string> = {
  regular: "Regular Meeting",
  special: "Special Meeting",
  emergency: "Emergency Meeting",
  committee: "Committee Meeting",
  workshop: "Workshop",
  public_hearing: "Public Hearing",
};

export default function BoardMeetingsPage() {
  const [upcomingMeetings, setUpcomingMeetings] = useState<BoardMeeting[]>([]);
  const [pastMeetings, setPastMeetings] = useState<BoardMeeting[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchMeetings = async () => {
      try {
        const data = await api.get("/api/v1/board/meetings?limit=50");
        const meetings = Array.isArray(data) ? data : (data.meetings || []);
        const now = new Date();
        const upcoming = meetings.filter(
          (m: BoardMeeting) => new Date(m.scheduled_date) >= now && !m.is_cancelled
        );
        const past = meetings.filter(
          (m: BoardMeeting) => new Date(m.scheduled_date) < now || m.is_cancelled
        );
        setUpcomingMeetings(upcoming);
        setPastMeetings(past.slice(0, 10));
      } catch (_err) {
        setError("Unable to load meetings");
        console.error(_err);
      } finally {
        setLoading(false);
      }
    };
    fetchMeetings();
  }, []);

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
    <div className={"bg-lsc-white dark:bg-earth-800 rounded-2xl shadow p-6 " + (meeting.is_cancelled ? "opacity-60" : "")}>
      <div className="pb-2">
        <div className="flex justify-between items-start">
          <h3 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream">{meeting.title}</h3>
          {meeting.is_cancelled && (
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-700">Cancelled</span>
          )}
        </div>
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-lsc-cream text-lsc-dark mt-2">
          {meetingTypeLabels[meeting.meeting_type] || meeting.meeting_type}
        </span>
      </div>
      <div className="space-y-2 text-sm mt-4">
        <div className="flex items-center gap-2 text-lsc-dark/70 dark:text-lsc-cream/80">
          <Calendar className="h-4 w-4" />
          <span>{formatDate(meeting.scheduled_date)}</span>
        </div>
        {meeting.start_time && (
          <div className="flex items-center gap-2 text-lsc-dark/70 dark:text-lsc-cream/80">
            <Clock className="h-4 w-4" />
            <span>
              {formatTime(meeting.start_time)}
              {meeting.end_time && " - " + formatTime(meeting.end_time)}
            </span>
          </div>
        )}
        {meeting.location && (
          <div className="flex items-center gap-2 text-lsc-dark/70 dark:text-lsc-cream/80">
            <MapPin className="h-4 w-4" />
            <span>{meeting.location}</span>
          </div>
        )}
        {meeting.is_virtual && meeting.virtual_meeting_url && (
          <div className="flex items-center gap-2 text-blue-600">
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
          <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mt-2">{meeting.description}</p>
        )}
        <a href={"/board/meetings/" + meeting.id} className="inline-block mt-2 px-4 py-2 border border-lsc-border rounded text-sm hover:bg-lsc-cream dark:hover:bg-lsc-brown">View Details</a>
      </div>
    </div>
  );

  if (loading) {
    return (
      <div className="container mx-auto py-8 px-4">
        <div className="motion-safe:animate-pulse space-y-4">
          <div className="h-8 bg-lsc-cream dark:bg-lsc-brown rounded w-1/3"></div>
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-48 bg-lsc-cream dark:bg-lsc-brown rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8 px-4">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-lsc-dark dark:text-lsc-cream">Board Meetings</h1>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mt-2">
          All board meetings are open to the public. Community members are
          welcome to attend and participate during the public comment period.
        </p>
      </div>

      {error ? (
        <div className="text-center py-12">
          <p className="text-lsc-dark/70 dark:text-lsc-cream/80">{error}</p>
        </div>
      ) : (
        <>
          <section className="mb-12">
            <h2 className="text-2xl font-semibold mb-4 text-lsc-dark dark:text-lsc-cream">Upcoming Meetings</h2>
            {upcomingMeetings.length === 0 ? (
              <p className="text-lsc-dark/70 dark:text-lsc-cream/80">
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
              <h2 className="text-2xl font-semibold mb-4 text-lsc-dark dark:text-lsc-cream">Past Meetings</h2>
              <div className="grid gap-4">
                {pastMeetings.map((meeting) => (
                  <MeetingCard key={meeting.id} meeting={meeting} />
                ))}
              </div>
            </section>
          )}
        </>
      )}

      <div className="mt-12 bg-lsc-cream dark:bg-earth-800 rounded-2xl p-6">
        <h2 className="text-xl font-semibold mb-4 text-gray-900">Meeting Information</h2>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mb-2">
          Regular board meetings are held on the second Tuesday of each month at
          6:00 PM at the Little Schitt Creek Library, 123 Main Street.
        </p>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/80">
          Meeting agendas are posted 72 hours before each meeting. Meeting
          minutes are available after approval by the board.
        </p>
      </div>
    </div>
  );
}