import * as Sentry from "@sentry/browser"
import { useEffect, useState } from "react";
import { LayoutGrid, List } from "lucide-react";
import api from "../../api/api";
import BoardMemberGallery from "../../components/board/BoardMemberGallery";
import { API_BASE } from '@/api/types'
import { libraryConfig } from '@/config/library'

interface BoardMember {
  id: number;
  full_name: string;
  email?: string;
  position: string;
  term_start_date: string;
  term_end_date?: string;
  is_current: boolean;
  bio?: string;
  photo_url?: string;
  public_email?: string;
  office_hours?: string;
}

const positionOrder: Record<string, number> = {
  president: 1,
  vice_president: 2,
  secretary: 3,
  treasurer: 4,
  member: 5,
};

const positionLabels: Record<string, string> = {
  president: "President",
  vice_president: "Vice President",
  secretary: "Secretary",
  treasurer: "Treasurer",
  member: "Trustee",
};

function formatDate(dateString: string): string {
  return new Date(dateString).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
  });
}

type ViewMode = "gallery" | "list";

export default function BoardMembersPage() {
  const [members, setMembers] = useState<BoardMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>("gallery");

  useEffect(() => {
    const fetchMembers = async () => {
      try {
        const response = await api.get(`${API_BASE}/board/members`);
        const sortedMembers = response.sort(
          (a: BoardMember, b: BoardMember) =>
            (positionOrder[a.position] || 99) - (positionOrder[b.position] || 99)
        );
        setMembers(sortedMembers);
      } catch (_err) {
        setError("Unable to load board members");
        Sentry.captureException(_err instanceof Error ? _err : new Error(String(_err)));
      } finally {
        setLoading(false);
      }
    };
    fetchMembers();
  }, []);

  if (loading) {
    return (
      <div className="container mx-auto py-8 px-4">
        <div className="motion-safe:animate-pulse space-y-4">
          <div className="h-8 bg-earth-200 dark:bg-earth-600 rounded w-1/3"></div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-64 bg-earth-200 dark:bg-earth-600 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8 px-4">
      {/* Page header */}
      <div className="mb-8 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-brand-dark dark:text-brand-cream">Board of Trustees</h1>
          <p className="text-earth-600 dark:text-earth-200 mt-2 max-w-2xl">
            The {libraryConfig.fullName} is governed by a Board of Trustees who
            volunteer their time to oversee library operations and ensure the
            library serves our community effectively.
          </p>
        </div>

        {/* View toggle */}
        {members.length > 0 && (
          <div
            className="flex items-center gap-1 p-1 bg-brand-cream dark:bg-earth-700 rounded-lg self-start flex-shrink-0"
            role="group"
            aria-label="View mode"
          >
            <button
              onClick={() => setViewMode("gallery")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                viewMode === "gallery"
                  ? "bg-white dark:bg-earth-600 text-brand-dark dark:text-brand-cream shadow-sm"
                  : "text-brand-dark/70 dark:text-brand-cream/70 hover:text-brand-dark dark:hover:text-brand-cream"
              }`}
              aria-pressed={viewMode === "gallery"}
            >
              <LayoutGrid className="w-4 h-4" aria-hidden="true" />
              Gallery
            </button>
            <button
              onClick={() => setViewMode("list")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                viewMode === "list"
                  ? "bg-white dark:bg-earth-600 text-brand-dark dark:text-brand-cream shadow-sm"
                  : "text-brand-dark/70 dark:text-brand-cream/70 hover:text-brand-dark dark:hover:text-brand-cream"
              }`}
              aria-pressed={viewMode === "list"}
            >
              <List className="w-4 h-4" aria-hidden="true" />
              List
            </button>
          </div>
        )}
      </div>

      {error ? (
        <div className="text-center py-12">
          <p className="text-earth-600 dark:text-earth-300">{error}</p>
        </div>
      ) : members.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-earth-600 dark:text-earth-300">
            Board member information will be available soon.
          </p>
        </div>
      ) : viewMode === "gallery" ? (
        <BoardMemberGallery members={members} />
      ) : (
        /* List view — original table-style layout */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {members.map((member) => (
            <div key={member.id} className="bg-white dark:bg-earth-800 rounded-xl shadow-md overflow-hidden border border-earth-200 dark:border-earth-700">
              <div className="p-6">
                {member.photo_url && (
                  <img
                    src={member.photo_url}
                    alt={member.full_name}
                    className="w-24 h-24 rounded-full mx-auto mb-4 object-cover"
                  />
                )}
                <h3 className="text-lg font-semibold text-center text-brand-dark dark:text-brand-cream">{member.full_name}</h3>
                <div className="text-center mt-1">
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300">
                    {positionLabels[member.position] || member.position}
                  </span>
                </div>
                <div className="mt-4 text-sm text-earth-600 dark:text-earth-200 space-y-2">
                  {member.bio && <p>{member.bio}</p>}
                  <p>
                    <span className="font-medium">Term:</span>{" "}
                    {formatDate(member.term_start_date)}
                    {member.term_end_date && ` - ${formatDate(member.term_end_date)}`}
                  </p>
                  {member.public_email && (
                    <p>
                      <span className="font-medium">Email:</span>{" "}
                      <a
                        href={`mailto:${member.public_email}`}
                        className="text-brand-accent hover:underline"
                      >
                        {member.public_email}
                      </a>
                    </p>
                  )}
                  {member.office_hours && (
                    <p>
                      <span className="font-medium">Office Hours:</span>{" "}
                      {member.office_hours}
                    </p>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* About the Board */}
      <div className="mt-12 bg-brand-cream dark:bg-earth-700/50 rounded-xl p-6">
        <h2 className="text-xl font-semibold mb-4 text-brand-dark dark:text-brand-cream">About the Board</h2>
        <p className="text-earth-600 dark:text-earth-200 mb-4">
          Board meetings are open to the public and typically held on the second
          Tuesday of each month. Check our{" "}
          <a href="/board/meetings" className="text-brand-accent hover:underline">
            meeting schedule
          </a>{" "}
          for upcoming dates and agendas.
        </p>
        <p className="text-earth-600 dark:text-earth-200">
          If you have questions or would like to contact the board, please email{" "}
          <a
            href={`mailto:${libraryConfig.email}`}
            className="text-brand-accent hover:underline"
          >
            {libraryConfig.email}
          </a>
          .
        </p>
      </div>
    </div>
  );
}