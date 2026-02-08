import { useEffect, useState } from "react";
import api from "../../api/api";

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

export default function BoardMembersPage() {
  const [members, setMembers] = useState<BoardMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchMembers = async () => {
      try {
        const response = await api.get("/api/v1/board/members");
        const sortedMembers = response.sort(
          (a: BoardMember, b: BoardMember) =>
            (positionOrder[a.position] || 99) - (positionOrder[b.position] || 99)
        );
        setMembers(sortedMembers);
      } catch (_err) {
        setError("Unable to load board members");
        console.error(_err);
      } finally {
        setLoading(false);
      }
    };
    fetchMembers();
  }, []);

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
    });
  };

  if (loading) {
    return (
      <div className="container mx-auto py-8 px-4">
        <div className="motion-safe:animate-pulse space-y-4">
          <div className="h-8 bg-earth-200 rounded w-1/3"></div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-64 bg-earth-200 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8 px-4">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-lsc-dark dark:text-lsc-cream">Board of Trustees</h1>
        <p className="text-earth-600 dark:text-earth-200 mt-2">
          The Little Schitt Creek Library is governed by a Board of Trustees who
          volunteer their time to oversee library operations and ensure the
          library serves our community effectively.
        </p>
      </div>

      {error ? (
        <div className="text-center py-12">
          <p className="text-earth-600">{error}</p>
        </div>
      ) : members.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-earth-600">
            Board member information will be available soon.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {members.map((member) => (
            <div key={member.id} className="bg-white rounded-xl shadow-md overflow-hidden">
              <div className="p-6">
                {member.photo_url && (
                  <img
                    src={member.photo_url}
                    alt={member.full_name}
                    className="w-24 h-24 rounded-full mx-auto mb-4 object-cover"
                  />
                )}
                <h3 className="text-lg font-semibold text-center text-earth-900">{member.full_name}</h3>
                <div className="text-center mt-1">
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-100 text-amber-800">
                    {positionLabels[member.position] || member.position}
                  </span>
                </div>
                <div className="mt-4 text-sm text-earth-600 space-y-2">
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
                        className="text-lsc-orange hover:underline"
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

      <div className="mt-12 bg-lsc-cream rounded-xl p-6">
        <h2 className="text-xl font-semibold mb-4 text-earth-900">About the Board</h2>
        <p className="text-earth-600 mb-4">
          Board meetings are open to the public and typically held on the second
          Tuesday of each month. Check our{" "}
          <a href="/board/meetings" className="text-lsc-orange hover:underline">
            meeting schedule
          </a>{" "}
          for upcoming dates and agendas.
        </p>
        <p className="text-earth-600">
          If you have questions or would like to contact the board, please email{" "}
          <a
            href="mailto:board@littleschitt.com"
            className="text-lsc-orange hover:underline"
          >
            board@littleschitt.com
          </a>
          .
        </p>
      </div>
    </div>
  );
}
