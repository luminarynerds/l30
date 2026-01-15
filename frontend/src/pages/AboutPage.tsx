import {
  BookOpen,
  Users,
  Calendar,
  Award,
  Heart,
  Clock,
  MapPin,
  Phone,
  Mail,
  Building2,
  Sparkles,
  Library,
  GraduationCap,
} from 'lucide-react';

interface TimelineEvent {
  year: string;
  title: string;
  description: string;
}

interface StaffMember {
  name: string;
  nickname?: string;
  role: string;
  bio: string;
  expertise: string[];
  email: string;
  initials: string;
  color: string;
}

interface Stat {
  icon: React.ReactNode;
  value: string;
  label: string;
}

const timelineEvents: TimelineEvent[] = [
  {
    year: '1952',
    title: 'Library Founded',
    description: 'Little Schitt Creek Library opened its doors in a small storefront on Main Street.',
  },
  {
    year: '1985',
    title: 'New Building',
    description: 'Moved to our current location with expanded space for growing collections.',
  },
  {
    year: '2020',
    title: 'Major Renovation',
    description: 'Completed comprehensive renovation with modern amenities and accessibility upgrades.',
  },
  {
    year: '2024',
    title: 'Makerspace Added',
    description: 'Opened our state-of-the-art Makerspace with 3D printers, laser cutters, and creative tools.',
  },
];

const staffMembers: StaffMember[] = [
  {
    name: 'Margaret Chen',
    nickname: 'Maggie',
    role: 'Library Director',
    bio: 'With 15 years of experience in public library administration, Maggie holds her MLIS from the University of Washington.',
    expertise: ['Strategic Planning', 'Budget Management', 'Community Development', 'Grant Writing'],
    email: 'margaret@littleschitt.com',
    initials: 'MC',
    color: 'bg-lsc-orange dark:bg-lsc-cream0',
  },
  {
    name: 'David Okonkwo',
    role: 'Head of Circulation',
    bio: 'David brings a passion for community outreach to his role, ensuring our circulation services run smoothly.',
    expertise: ['Community Outreach', 'Patron Services', 'Collection Access', 'Staff Training'],
    email: 'david@littleschitt.com',
    initials: 'DO',
    color: 'bg-lsc-orange dark:bg-lsc-cream0',
  },
  {
    name: 'Sophie Martinez',
    role: "Children's Librarian",
    bio: 'Sophie creates magical reading experiences for our youngest patrons. Fluent in both English and Spanish.',
    expertise: ['Bilingual Services', 'Storytime Programs', 'Early Literacy', 'Summer Reading'],
    email: 'sophie@littleschitt.com',
    initials: 'SM',
    color: 'bg-lsc-cream0 dark:bg-earth-400',
  },
  {
    name: 'Jordan Kim',
    role: 'Technology Specialist',
    bio: 'Jordan coordinates our Makerspace and digital literacy programs, helping patrons of all ages navigate technology.',
    expertise: ['Digital Literacy', 'Makerspace Coordination', '3D Printing', 'Tech Support'],
    email: 'jordan@littleschitt.com',
    initials: 'JK',
    color: 'bg-sky-600 dark:bg-sky-500',
  },
  {
    name: 'Patricia Williams',
    nickname: 'Pat',
    role: 'Reference Librarian',
    bio: 'Pat is our resident expert on local history and genealogy with over 20 years at the library.',
    expertise: ['Local History', 'Genealogy Research', 'Reference Services', 'Archival Collections'],
    email: 'patricia@littleschitt.com',
    initials: 'PW',
    color: 'bg-lsc-orange dark:bg-lsc-cream0',
  },
  {
    name: 'Derek',
    role: 'Assistant Director',
    bio: 'Derek leads our technology initiatives and AI integration projects, ensuring we stay at the forefront of library innovation.',
    expertise: ['AI Integration', 'Technology Leadership', 'System Architecture', 'Innovation'],
    email: 'derek@littleschitt.com',
    initials: 'D',
    color: 'bg-blue-600 dark:bg-blue-500',
  },
  {
    name: 'Marlene',
    role: 'Director',
    bio: 'Marlene provides visionary leadership and strategic direction for all library operations and community programs.',
    expertise: ['Strategic Leadership', 'Community Relations', 'Administrative Oversight', 'Program Development'],
    email: 'marlene@littleschitt.com',
    initials: 'M',
    color: 'bg-lsc-orange dark:bg-lsc-cream0',
  },
  {
    name: 'Donna Fay Paquette',
    role: 'Elmdale Branch Manager',
    bio: 'Donna Fay manages our Elmdale branch location and ensures excellent service for our community members.',
    expertise: ['Branch Management', 'Community Engagement', 'Collection Curation', 'Patron Services'],
    email: 'donnafay@littleschitt.com',
    initials: 'DP',
    color: 'bg-green-600 dark:bg-green-500',
  },
  {
    name: 'Twyla Sands',
    role: 'Youth Services Librarian',
    bio: 'Twyla creates magical story times and leads our sensory-friendly programming, making literacy accessible to all children.',
    expertise: ['Storytime Programs', 'Sensory-Friendly Services', 'Early Childhood Literacy', 'Inclusive Programming'],
    email: 'twyla@littleschitt.com',
    initials: 'TS',
    color: 'bg-purple-600 dark:bg-purple-500',
  },
  {
    name: 'Thel',
    role: 'Circulation Manager',
    bio: 'Thel manages our circulation desk operations and maintains our comprehensive FAQ database of patron questions.',
    expertise: ['Circulation Management', 'Patron Relations', 'Knowledge Management', 'Staff Training'],
    email: 'thel@littleschitt.com',
    initials: 'T',
    color: 'bg-amber-600 dark:bg-amber-500',
  },
  {
    name: 'Jasmine',
    role: 'Youth Services Coordinator',
    bio: 'Jasmine coordinates youth programming and brings creative energy to all our children and teen initiatives.',
    expertise: ['Youth Programming', 'Community Outreach', 'Event Coordination', 'Teen Services'],
    email: 'jasmine@littleschitt.com',
    initials: 'J',
    color: 'bg-pink-600 dark:bg-pink-500',
  },
];

const libraryStats: Stat[] = [
  {
    icon: <BookOpen aria-hidden="true" className="w-8 h-8" />,
    value: '50,000+',
    label: 'Items in Collection',
  },
  {
    icon: <Users aria-hidden="true" className="w-8 h-8" />,
    value: '15,000',
    label: 'Active Cardholders',
  },
  {
    icon: <Calendar aria-hidden="true" className="w-8 h-8" />,
    value: '200+',
    label: 'Programs Per Year',
  },
];

const boardMembers = [
  'Patricia Reynolds, Chair',
  'Michael Torres, Vice Chair',
  'Linda Nguyen, Secretary',
  'Robert Kim, Treasurer',
  'Jennifer Adams, Member',
  'William Brooks, Member',
  'Amanda Foster, Member',
];

export default function AboutPage(): React.ReactElement {
  // Assert that staffMembers has at least one element since we define it above
  const director = staffMembers[0] as StaffMember;
  const otherStaff = staffMembers.slice(1);

  return (
    <div className="min-h-screen bg-lsc-cream dark:bg-lsc-dark">
      {/* Header */}
      <header className="bg-lsc-orange dark:bg-earth-800 text-white py-16">
        <div className="container mx-auto px-4 text-center">
          <div className="flex justify-center mb-4">
            <Library aria-hidden="true" className="w-16 h-16 text-lsc-dark/50 dark:text-lsc-border" />
          </div>
          <h1 className="text-4xl md:text-5xl font-bold mb-4">About Our Library</h1>
          <p className="text-xl text-lsc-border max-w-2xl mx-auto">
            Proudly serving the Little Schitt Creek community since 1952
          </p>
        </div>
      </header>

      {/* Mission Statement */}
      <section className="py-16 bg-white dark:bg-earth-800">
        <div className="container mx-auto px-4 max-w-4xl">
          <div className="text-center">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-lsc-cream dark:bg-lsc-brown rounded-full mb-6">
              <Heart aria-hidden="true" className="w-8 h-8 text-lsc-orange dark:text-lsc-orange" />
            </div>
            <h2 className="text-3xl font-bold text-lsc-dark dark:text-lsc-cream mb-6">
              Our Mission
            </h2>
            <p className="text-lg text-lsc-dark dark:text-lsc-border leading-relaxed">
              The Little Schitt Creek Library is dedicated to enriching lives and building community
              by providing free and equitable access to information, resources, and programs that
              inspire curiosity, foster lifelong learning, and celebrate the joy of reading.
            </p>
          </div>
        </div>
      </section>

      {/* History Timeline */}
      <section className="py-16 bg-lsc-cream dark:bg-lsc-dark">
        <div className="container mx-auto px-4 max-w-4xl">
          <h2 className="text-3xl font-bold text-lsc-dark dark:text-lsc-cream text-center mb-12">
            Our History
          </h2>
          <div className="relative">
            <div className="absolute left-4 md:left-1/2 top-0 bottom-0 w-0.5 bg-sage-300 dark:bg-lsc-orange transform md:-translate-x-1/2" />
            {timelineEvents.map((event, index) => (
              <div
                key={event.year}
                className={`relative flex items-center mb-8 last:mb-0 ${
                  index % 2 === 0 ? 'md:flex-row' : 'md:flex-row-reverse'
                }`}
              >
                <div className="absolute left-4 md:left-1/2 w-4 h-4 bg-lsc-orange dark:bg-lsc-cream0 rounded-full transform -translate-x-1/2 z-10" />
                <div className={`ml-12 md:ml-0 md:w-5/12 ${index % 2 === 0 ? 'md:pr-12' : 'md:pl-12'}`}>
                  <div className="bg-white dark:bg-lsc-brown rounded-2xl shadow-md p-6">
                    <span className="inline-block px-3 py-1 bg-lsc-cream dark:bg-lsc-orange text-lsc-orange dark:text-lsc-orange text-sm font-semibold rounded-full mb-3">
                      {event.year}
                    </span>
                    <h3 className="text-xl font-bold text-lsc-dark dark:text-lsc-cream mb-2">
                      {event.title}
                    </h3>
                    <p className="text-lsc-dark/70 dark:text-lsc-border">{event.description}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Library Stats */}
      <section className="py-16 bg-lsc-orange dark:bg-lsc-brown">
        <div className="container mx-auto px-4">
          <h2 className="text-3xl font-bold text-white text-center mb-12">
            Library by the Numbers
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-4xl mx-auto">
            {libraryStats.map((stat) => (
              <div key={stat.label} className="text-center bg-lsc-orange dark:bg-lsc-orange rounded-2xl p-8">
                <div className="inline-flex items-center justify-center text-lsc-dark/50 mb-4">
                  {stat.icon}
                </div>
                <div className="text-4xl font-bold text-white mb-2">{stat.value}</div>
                <div className="text-lsc-border">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Meet the Team */}
      <section className="py-16 bg-white dark:bg-earth-800">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-lsc-cream dark:bg-lsc-brown rounded-full mb-6">
              <Users aria-hidden="true" className="w-8 h-8 text-lsc-orange dark:text-lsc-orange" />
            </div>
            <h2 className="text-3xl font-bold text-lsc-dark dark:text-lsc-cream">
              Meet Our Staff
            </h2>
            <p className="text-lsc-dark/70 dark:text-lsc-border mt-4 max-w-2xl mx-auto">
              Our dedicated team is here to help you discover, learn, and connect.
            </p>
          </div>

          {/* Director - Featured */}
          <div className="max-w-4xl mx-auto mb-12">
            <div className="bg-gradient-to-br from-lsc-cream to-lsc-cream dark:from-earth-700 dark:to-earth-700 rounded-xl p-8 shadow-lg border border-lsc-border dark:border-lsc-700">
              <div className="flex flex-col md:flex-row items-center md:items-start gap-6">
                <div className={`w-28 h-28 ${director.color} rounded-full flex items-center justify-center flex-shrink-0 shadow-lg`}>
                  <span className="text-3xl font-bold text-white">{director.initials}</span>
                </div>
                <div className="flex-1 text-center md:text-left">
                  <div className="flex flex-col md:flex-row md:items-center gap-2 mb-2">
                    <h3 className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">
                      {director.name}
                      {director.nickname && (
                        <span className="text-lsc-orange dark:text-lsc-orange font-normal">
                          {' "'}{director.nickname}{'"'}
                        </span>
                      )}
                    </h3>
                    <span className="inline-flex items-center px-3 py-1 bg-lsc-orange dark:bg-lsc-cream0 text-white text-sm font-medium rounded-full md:ml-2">
                      <GraduationCap aria-hidden="true" className="w-4 h-4 mr-1" />
                      {director.role}
                    </span>
                  </div>
                  <p className="text-lsc-dark dark:text-lsc-border mb-4 leading-relaxed">{director.bio}</p>
                  <div className="flex flex-wrap gap-2 mb-4 justify-center md:justify-start">
                    {director.expertise.map((skill) => (
                      <span key={skill} className="px-3 py-1 bg-lsc-cream dark:bg-lsc-brown text-lsc-orange dark:text-lsc-dark/50 text-sm rounded-full">
                        {skill}
                      </span>
                    ))}
                  </div>
                  <a href={`mailto:${director.email}`} className="inline-flex items-center text-lsc-orange dark:text-lsc-orange hover:text-lsc-orange dark:hover:text-lsc-orange300 transition-colors">
                    <Mail aria-hidden="true" className="w-4 h-4 mr-2" />
                    {director.email}
                  </a>
                </div>
              </div>
            </div>
          </div>

          {/* Other Staff Members */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-6xl mx-auto">
            {otherStaff.map((member) => (
              <div key={member.name} className="bg-lsc-cream dark:bg-lsc-brown rounded-2xl p-6 shadow-sm hover:shadow-md transition-shadow">
                <div className="flex items-start gap-4">
                  <div className={`w-16 h-16 ${member.color} rounded-full flex items-center justify-center flex-shrink-0 shadow-md`}>
                    <span className="text-xl font-bold text-white">{member.initials}</span>
                  </div>
                  <div className="flex-1">
                    <h3 className="text-lg font-bold text-lsc-dark dark:text-lsc-cream">
                      {member.name}
                      {member.nickname && (
                        <span className="text-lsc-orange dark:text-lsc-orange font-normal text-sm">
                          {' "'}{member.nickname}{'"'}
                        </span>
                      )}
                    </h3>
                    <p className="text-lsc-orange dark:text-lsc-orange text-sm font-medium mb-2">{member.role}</p>
                    <p className="text-lsc-dark/70 dark:text-lsc-border text-sm mb-3 leading-relaxed">{member.bio}</p>
                    <div className="flex flex-wrap gap-1.5 mb-3">
                      {member.expertise.map((skill) => (
                        <span key={skill} className="px-2 py-0.5 bg-lsc-cream dark:bg-lsc-brown text-lsc-orange dark:text-lsc-dark/50 text-xs rounded-full">
                          {skill}
                        </span>
                      ))}
                    </div>
                    <a href={`mailto:${member.email}`} className="inline-flex items-center text-sm text-lsc-orange dark:text-lsc-orange hover:text-lsc-orange dark:hover:text-lsc-orange300 transition-colors">
                      <Mail aria-hidden="true" className="w-3.5 h-3.5 mr-1.5" />
                      {member.email}
                    </a>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Board of Trustees */}
      <section className="py-16 bg-lsc-cream dark:bg-lsc-dark">
        <div className="container mx-auto px-4 max-w-4xl">
          <div className="text-center mb-12">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-white dark:bg-lsc-brown rounded-full mb-6 shadow-sm">
              <Award aria-hidden="true" className="w-8 h-8 text-lsc-orange dark:text-lsc-orange" />
            </div>
            <h2 className="text-3xl font-bold text-lsc-dark dark:text-lsc-cream">
              Board of Trustees
            </h2>
            <p className="text-lsc-dark/70 dark:text-lsc-border mt-4">
              Our volunteer board provides governance and strategic direction for the library.
            </p>
          </div>
          <div className="bg-white dark:bg-lsc-brown rounded-2xl shadow-md p-8">
            <ul className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {boardMembers.map((member) => (
                <li key={member} className="flex items-center text-lsc-dark dark:text-lsc-dark/50">
                  <Sparkles aria-hidden="true" className="w-5 h-5 text-lsc-cream0 dark:text-lsc-orange mr-3 flex-shrink-0" />
                  {member}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Hours and Contact */}
      <section className="py-16 bg-white dark:bg-earth-800">
        <div className="container mx-auto px-4 max-w-4xl">
          <h2 className="text-3xl font-bold text-lsc-dark dark:text-lsc-cream text-center mb-12">
            Visit Us
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="bg-lsc-cream dark:bg-lsc-brown rounded-2xl p-6">
              <div className="flex items-center mb-4">
                <Clock aria-hidden="true" className="w-6 h-6 text-lsc-orange dark:text-lsc-orange mr-3" />
                <h3 className="text-xl font-bold text-lsc-dark dark:text-lsc-cream">Library Hours</h3>
              </div>
              <ul className="space-y-2 text-lsc-dark dark:text-lsc-dark/50">
                <li className="flex justify-between">
                  <span>Monday - Thursday</span>
                  <span className="font-medium">9:00 AM - 8:00 PM</span>
                </li>
                <li className="flex justify-between">
                  <span>Friday</span>
                  <span className="font-medium">9:00 AM - 6:00 PM</span>
                </li>
                <li className="flex justify-between">
                  <span>Saturday</span>
                  <span className="font-medium">10:00 AM - 5:00 PM</span>
                </li>
                <li className="flex justify-between">
                  <span>Sunday</span>
                  <span className="font-medium">1:00 PM - 5:00 PM</span>
                </li>
              </ul>
            </div>

            <div className="bg-lsc-cream dark:bg-lsc-brown rounded-2xl p-6">
              <div className="flex items-center mb-4">
                <Building2 className="w-6 h-6 text-lsc-orange dark:text-lsc-orange mr-3" />
                <h3 className="text-xl font-bold text-lsc-dark dark:text-lsc-cream">Contact Information</h3>
              </div>
              <ul className="space-y-4 text-lsc-dark dark:text-lsc-dark/50">
                <li className="flex items-start">
                  <MapPin aria-hidden="true" className="w-5 h-5 text-lsc-cream0 dark:text-lsc-orange mr-3 mt-0.5 flex-shrink-0" />
                  <span>123 Main Street<br />Little Schitt Creek, ON K0A 1A0</span>
                </li>
                <li className="flex items-center">
                  <Phone aria-hidden="true" className="w-5 h-5 text-lsc-cream0 dark:text-lsc-orange mr-3 flex-shrink-0" />
                  <span>(613) 555-1234</span>
                </li>
                <li className="flex items-center">
                  <Mail aria-hidden="true" className="w-5 h-5 text-lsc-cream0 dark:text-lsc-orange mr-3 flex-shrink-0" />
                  <span>howdy@littleschitt.com</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Footer CTA */}
      <section className="py-12 bg-lsc-orange dark:bg-lsc-brown">
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-2xl font-bold text-white mb-4">Ready to Explore?</h2>
          <p className="text-lsc-border mb-6 max-w-xl mx-auto">
            Get your free library card today and discover everything we have to offer.
          </p>
          <a href="/register" className="inline-flex items-center px-6 py-3 bg-lsc-cream0 hover:bg-lsc-orange text-white font-semibold rounded-2xl transition-colors">
            Get a Library Card
          </a>
        </div>
      </section>
    </div>
  );
}
