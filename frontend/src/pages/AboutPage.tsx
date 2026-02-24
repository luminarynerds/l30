import {
  Heart,
  MapPin,
  Phone,
  Mail,
  Library,
  Sparkles,
  BookMarked,
  Lightbulb,
  Target,
  Trophy,
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  Lock,
  Users,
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
  email: string;
  initials: string;
  color: string;
}

interface Location {
  name: string;
  address: string;
  city: string;
  phone: string;
  hours: string;
}

interface Stat {
  value: string;
  label: string;
}

const timelineEvents: TimelineEvent[] = [
  {
    year: '1952',
    title: 'A Small Beginning',
    description: 'Little Schitt Creek Library opens in a cozy storefront on Main Street with just 500 books and a dream.',
  },
  {
    year: '1968',
    title: 'Growing Pains',
    description: 'Book drives, bake sales, and generous donors help us expand to over 10,000 items. The children\'s section gets its own corner!',
  },
  {
    year: '1985',
    title: 'A New Home',
    description: 'We move into our current beautiful building on Oak Street, with room to breathe and space to grow.',
  },
  {
    year: '1997',
    title: 'Going Digital',
    description: 'Our first public computers arrive! Patrons line up to send their first emails and explore this "world wide web" thing.',
  },
  {
    year: '2007',
    title: 'Elmdale Branch Opens',
    description: 'We expand our reach with a second location to serve our growing community.',
  },
  {
    year: '2020',
    title: 'Pandemic Pivot',
    description: 'Curbside pickup, virtual story times, and WiFi hotspot lending keep us connected when we can\'t be together.',
  },
  {
    year: '2024',
    title: 'AI Initiative Launch',
    description: 'We launch our community-designed AI library system—privacy-first, transparency-focused, and built entirely on library property.',
  },
  {
    year: '2025',
    title: 'Makerspace Launch',
    description: 'Our state-of-the-art Makerspace opens with 3D printers, laser cutters, and creative tools for all ages.',
  },
];

const staffMembers: StaffMember[] = [
  {
    name: 'Marlene',
    role: 'Director',
    bio: 'Visionary leadership and strategic direction for all library operations.',
    email: 'marlene@littleschitt.com',
    initials: 'M',
    color: 'bg-lsc-orange',
  },
  {
    name: 'Stevie',
    role: 'Assistant Director',
    bio: 'Technology initiatives and AI integration projects.',
    email: 'stevie@littleschitt.com',
    initials: 'S',
    color: 'bg-blue-500',
  },
  {
    name: 'Patricia Williams',
    nickname: 'Pat',
    role: 'Reference Librarian',
    bio: 'Local history and genealogy expert with 20+ years of experience.',
    email: 'patricia@littleschitt.com',
    initials: 'PW',
    color: 'bg-amber-600',
  },
  {
    name: 'Sophie Martinez',
    role: "Children's Librarian",
    bio: 'Creates magical reading experiences. Fluent in English and Spanish.',
    email: 'sophie@littleschitt.com',
    initials: 'SM',
    color: 'bg-pink-500',
  },
  {
    name: 'Donna Fay Paquette',
    role: 'Elmdale Branch Manager',
    bio: 'Ensures excellent service at our Elmdale location.',
    email: 'donnafay@littleschitt.com',
    initials: 'DP',
    color: 'bg-green-600',
  },
  {
    name: 'Twyla Sands',
    role: 'Youth Services Librarian',
    bio: 'Sensory-friendly programming and inclusive story times.',
    email: 'twyla@littleschitt.com',
    initials: 'TS',
    color: 'bg-purple-500',
  },
  {
    name: 'Jordan Kim',
    role: 'Technology Specialist',
    bio: 'Makerspace coordination and digital literacy programs.',
    email: 'jordan@littleschitt.com',
    initials: 'JK',
    color: 'bg-sky-500',
  },
  {
    name: 'Thel',
    role: 'Circulation Manager',
    bio: 'Circulation operations and patron relations expert.',
    email: 'thel@littleschitt.com',
    initials: 'T',
    color: 'bg-rose-500',
  },
];

const locations: Location[] = [
  {
    name: 'Main Branch',
    address: '123 Oak Street',
    city: 'Little Schitt Creek, SN 12345',
    phone: '(555) 123-4567',
    hours: 'Mon-Thu 9-8, Fri 9-6, Sat 10-5, Sun 1-5',
  },
  {
    name: 'Elmdale Branch',
    address: '456 Maple Avenue',
    city: 'Elmdale, SN 12346',
    phone: '(555) 123-5678',
    hours: 'Mon-Fri 10-6, Sat 10-4',
  },
  {
    name: 'Jeff Chicken Community Annex',
    address: '789 Community Center Drive',
    city: 'Little Schitt Creek, SN 12345',
    phone: '(555) 123-9012',
    hours: 'Tue-Thu 2-7, Sat 10-2',
  },
  {
    name: 'Bookmobile',
    address: 'Various Stops Throughout the Region',
    city: 'See schedule for locations',
    phone: '(555) 123-3456',
    hours: 'Check our website for weekly schedule',
  },
];

const libraryStats: Stat[] = [
  { value: '67,432', label: 'Total Items' },
  { value: '847', label: 'Card Holders' },
  { value: '23', label: 'Loyal Patrons' },
  { value: '4', label: 'Feline Staff' },
];

const values = [
  'Free access to information for everyone-no barriers, no exceptions',
  'Programs for every age, interest, and ability level',
  'A judgment-free zone where curiosity is celebrated and all questions are welcome',
  'Both timeless wisdom and emerging knowledge-think books AND AI literacy',
  'A cozy, welcoming atmosphere where everyone feels at home',
  'Free WiFi, comfortable seating, and yes-you can drink your coffee here',
];

const challenges = [
  {
    icon: Target,
    title: 'Book the Bookmobile',
    description: 'Our mobile library (a bus that brings books to neighborhoods without a nearby library) is 25 years old and needs major repairs. We are fundraising $80,000 for a replacement vehicle so we can continue serving 200+ rural patrons.',
  },
  {
    icon: Lightbulb,
    title: 'Expand the Makerspace',
    description: 'The Makerspace (our creative workshop with 3D printers, laser cutters, and other tools) has been so popular that we need more equipment. Current wait time to use the 3D printer: 3 weeks.',
  },
  {
    icon: Trophy,
    title: 'What We\'ve Overcome',
    description: 'This year alone, we\'ve weathered a roof leak (RIP, mystery section ceiling tile), a surprise visit from a family of raccoons, and the Great Printer Paper Shortage of March.',
  },
];

export default function AboutPage(): React.ReactElement {
  return (
    <div className="min-h-screen bg-lsc-cream dark:bg-lsc-dark">
      {/* Header */}
      <header className="bg-lsc-cream dark:bg-lsc-dark pt-12 pb-8">
        <div className="container mx-auto px-4 text-center max-w-3xl">
          <h1 className="text-4xl md:text-5xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-4">
            About Our Library
          </h1>
          <p className="text-lg text-earth-600 dark:text-earth-400">
            From dusty card catalogs to cutting-edge Makerspaces, we've been here for it all.
          </p>
        </div>
      </header>

      {/* How It All Started */}
      <section className="py-12 bg-white dark:bg-earth-800">
        <div className="container mx-auto px-4 max-w-4xl">
          <div className="bg-lsc-cream/50 dark:bg-earth-700 rounded-xl p-8 border border-lsc-border dark:border-earth-600">
            <div className="flex items-start gap-4">
              <div className="flex-shrink-0 w-12 h-12 bg-sage-100 dark:bg-sage-800 rounded-full flex items-center justify-center">
                <Sparkles className="w-6 h-6 text-sage-600 dark:text-sage-400" />
              </div>
              <div>
                <h2 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-4">
                  How It All Started
                </h2>
                <div className="prose prose-earth dark:prose-invert max-w-none">
                  <p className="text-earth-700 dark:text-earth-300 leading-relaxed mb-4">
                    In 1952, a group of determined book lovers in Little Schitt Creek decided that their small town deserved big ideas. They pooled their personal collections, convinced the owner of an empty storefront to let them use it rent-free, and opened their doors with exactly 500 books, a card catalog, and boundless optimism.
                  </p>
                  <p className="text-earth-700 dark:text-earth-300 leading-relaxed mb-4">
                    Those early volunteers could never have imagined what their little lending library would become: a hub of learning, connection, and community spanning multiple locations and serving thousands of patrons each year.
                  </p>
                  <p className="text-earth-700 dark:text-earth-300 leading-relaxed">
                    We've come a long way from that first storefront-but we've never forgotten our roots. We're still a place where everyone belongs, where questions are always welcome, and where the love of reading brings us all together.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* What We're About */}
      <section className="py-12 bg-lsc-cream dark:bg-lsc-dark">
        <div className="container mx-auto px-4 max-w-4xl">
          <div className="bg-white dark:bg-earth-800 rounded-xl p-8 border border-lsc-border dark:border-earth-600">
            <div className="flex items-start gap-4">
              <div className="flex-shrink-0 w-12 h-12 bg-sage-100 dark:bg-sage-800 rounded-full flex items-center justify-center">
                <Heart className="w-6 h-6 text-sage-600 dark:text-sage-400" />
              </div>
              <div className="flex-1">
                <h2 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-6">
                  What We're About
                </h2>
                <p className="text-earth-600 dark:text-earth-400 mb-6">
                  We believe libraries are more than just books (though we really love books). Our guiding principles:
                </p>
                <ul className="space-y-4">
                  {values.map((value, index) => (
                    <li key={index} className="flex items-start gap-3">
                      <div className="flex-shrink-0 w-6 h-6 bg-sage-100 dark:bg-sage-800 rounded-full flex items-center justify-center mt-0.5">
                        <CheckCircle2 className="w-4 h-4 text-sage-600 dark:text-sage-400" />
                      </div>
                      <span className="text-earth-700 dark:text-earth-300">{value}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Our Locations */}
      <section className="py-12 bg-white dark:bg-earth-800">
        <div className="container mx-auto px-4 max-w-5xl">
          <h2 className="text-3xl font-serif font-bold text-lsc-dark dark:text-lsc-cream text-center mb-3">
            Our Locations
          </h2>
          <p className="text-earth-600 dark:text-earth-400 text-center mb-10 max-w-2xl mx-auto">
            Three branches (plus one bus!) serve our growing community. Come visit us!
          </p>

          <div className="space-y-4">
            {locations.map((location) => (
              <div
                key={location.name}
                className="bg-lsc-cream dark:bg-earth-700 rounded-xl p-5 border border-lsc-border dark:border-earth-600 hover:shadow-md transition-shadow group cursor-pointer"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="flex-shrink-0 w-10 h-10 bg-sage-100 dark:bg-sage-800 rounded-full flex items-center justify-center">
                      <MapPin className="w-5 h-5 text-sage-600 dark:text-sage-400" />
                    </div>
                    <div>
                      <h3 className="font-bold text-lsc-dark dark:text-lsc-cream">{location.name}</h3>
                      <p className="text-sm text-earth-600 dark:text-earth-400">
                        {location.address}, {location.city}
                      </p>
                      <p className="text-sm text-earth-600 dark:text-earth-400">
                        {location.hours}
                      </p>
                    </div>
                  </div>
                  <ChevronRight className="w-5 h-5 text-earth-500 dark:text-earth-400 group-hover:text-lsc-orange transition-colors" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* A Brief (Colorful) History */}
      <section className="py-16 bg-lsc-cream dark:bg-lsc-dark">
        <div className="container mx-auto px-4 max-w-5xl">
          <h2 className="text-3xl font-serif font-bold text-lsc-dark dark:text-lsc-cream text-center mb-3">
            A Brief (Colorful) History
          </h2>
          <p className="text-earth-600 dark:text-earth-400 text-center mb-12">
            The highlights, the hijinks, and the LSC milestones. It's all here, friends.
          </p>

          <div className="grid md:grid-cols-2 gap-8 items-start">
            {/* Left side - decorative illustration placeholder */}
            <div className="hidden md:flex items-center justify-center">
              <div className="w-64 h-64 bg-sage-100 dark:bg-sage-800 rounded-full flex items-center justify-center">
                <Library className="w-32 h-32 text-sage-300 dark:text-sage-600" />
              </div>
            </div>

            {/* Right side - timeline */}
            <div className="space-y-6">
              {timelineEvents.map((event) => (
                <div key={event.year} className="flex gap-4">
                  <div className="flex-shrink-0 w-16 text-right">
                    <span className="font-bold text-lsc-orange dark:text-lsc-orange-light">{event.year}</span>
                  </div>
                  <div className="flex-1 pb-6 border-l-2 border-sage-200 dark:border-sage-700 pl-4 relative">
                    <div className="absolute -left-[5px] top-1.5 w-2 h-2 bg-sage-400 dark:bg-sage-500 rounded-full" />
                    <p className="text-earth-700 dark:text-earth-300 text-sm leading-relaxed">
                      <span className="font-semibold">{event.title}:</span> {event.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Building the Library of the Future */}
      <section className="py-16 bg-gradient-to-br from-sage-50 to-lsc-cream dark:from-earth-700 dark:to-lsc-dark">
        <div className="container mx-auto px-4 max-w-5xl">
          <div className="mb-12">
            <h2 className="text-3xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-3">
              Building the Library of the Future
            </h2>
            <p className="text-earth-600 dark:text-earth-400 max-w-2xl">
              How we created an AI-powered library that puts community values first
            </p>
          </div>

          {/* The Challenge */}
          <div className="bg-white dark:bg-earth-800 rounded-xl p-8 border border-lsc-border dark:border-earth-600 mb-6">
            <h3 className="text-xl font-semibold text-lsc-dark dark:text-lsc-cream mb-4 flex items-center gap-2">
              <Target className="w-5 h-5 text-lsc-orange" />
              The Problem We Faced (2024)
            </h3>
            <div className="grid md:grid-cols-2 gap-6 mb-6">
              <div>
                <p className="text-earth-700 dark:text-earth-300 leading-relaxed mb-4">
                  Our patrons were struggling. Searches in our catalog returned confusing results. Digital resources—databases, ebooks, streaming—lived in seven different places with seven different logins. Our reference librarians spent more time troubleshooting passwords than doing actual research.
                </p>
                <p className="text-earth-700 dark:text-earth-300 leading-relaxed">
                  Seniors felt left behind by technology. Parents couldn't find books reflecting their families' stories without already knowing exactly what to search for. And our staff was drowning—simple questions took 12 minutes to answer.
                </p>
              </div>
              <div className="bg-lsc-cream dark:bg-lsc-dark/50 rounded-lg p-6">
                <div className="space-y-3 text-sm">
                  <div className="flex items-start gap-3">
                    <span className="text-lsc-orange font-bold">67%</span>
                    <span className="text-earth-600 dark:text-earth-400">of catalog searches ended without a checkout</span>
                  </div>
                  <div className="flex items-start gap-3">
                    <span className="text-lsc-orange font-bold">12 min</span>
                    <span className="text-earth-600 dark:text-earth-400">average time to resolve a "simple" question</span>
                  </div>
                  <div className="flex items-start gap-3">
                    <span className="text-lsc-orange font-bold">23%</span>
                    <span className="text-earth-600 dark:text-earth-400">of cardholders had ever used digital resources</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Our Approach */}
          <div className="bg-white dark:bg-earth-800 rounded-xl p-8 border border-lsc-border dark:border-earth-600 mb-6">
            <h3 className="text-xl font-semibold text-lsc-dark dark:text-lsc-cream mb-4 flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-lsc-orange" />
              What We Built: AI on Our Terms
            </h3>
            <p className="text-earth-700 dark:text-earth-300 leading-relaxed mb-6">
              We knew big tech's solutions weren't for us. No cloud storage of patron data. No training on your reading history. No mysterious black boxes we couldn't explain. So over 18 months, with a dedicated server in our back closet, we built our own AI system guided by community input and library values.
            </p>

            <div className="grid md:grid-cols-3 gap-4 mb-6">
              <div className="bg-lsc-cream dark:bg-lsc-dark/30 rounded-lg p-4 border border-lsc-border dark:border-earth-600">
                <h4 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-2 flex items-center gap-2">
                  <Heart className="w-4 h-4 text-lsc-orange" />
                  Community-Shaped
                </h4>
                <p className="text-sm text-earth-600 dark:text-earth-400">Listening sessions with seniors, parents, staff, and teens informed every decision—from how our AI assistant talks to what biases we test for.</p>
              </div>
              <div className="bg-lsc-cream dark:bg-lsc-dark/30 rounded-lg p-4 border border-lsc-border dark:border-earth-600">
                <h4 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-2 flex items-center gap-2">
                  <Lock className="w-4 h-4 text-lsc-orange" />
                  Privacy First
                </h4>
                <p className="text-sm text-earth-600 dark:text-earth-400">Sessions are wiped when you close the tab. No logging of searches. No profiles built from reading history. Your data never leaves the library network.</p>
              </div>
              <div className="bg-lsc-cream dark:bg-lsc-dark/30 rounded-lg p-4 border border-lsc-border dark:border-earth-600">
                <h4 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-2 flex items-center gap-2">
                  <Lightbulb className="w-4 h-4 text-lsc-orange" />
                  Completely Transparent
                </h4>
                <p className="text-sm text-earth-600 dark:text-earth-400">Every feature includes plain-language explanations. We publish our AI Evaluation Scorecard so others can hold us accountable.</p>
              </div>
            </div>
          </div>

          {/* The Results */}
          <div className="bg-white dark:bg-earth-800 rounded-xl p-8 border border-lsc-border dark:border-earth-600 mb-6">
            <h3 className="text-xl font-semibold text-lsc-dark dark:text-lsc-cream mb-4 flex items-center gap-2">
              <Trophy className="w-5 h-5 text-lsc-orange" />
              What Happened Next
            </h3>
            <div className="grid md:grid-cols-3 gap-4 mb-6 text-center">
              <div>
                <div className="text-3xl font-bold text-lsc-orange mb-1">+34%</div>
                <p className="text-sm text-earth-600 dark:text-earth-400">Increase in circulation</p>
              </div>
              <div>
                <div className="text-3xl font-bold text-lsc-orange mb-1">+89%</div>
                <p className="text-sm text-earth-600 dark:text-earth-400">Digital resource usage</p>
              </div>
              <div>
                <div className="text-3xl font-bold text-lsc-orange mb-1">3 min</div>
                <p className="text-sm text-earth-600 dark:text-earth-400">Average question resolution (down from 12)</p>
              </div>
            </div>

            <p className="text-earth-700 dark:text-earth-300 leading-relaxed mb-6">
              But numbers don't tell the whole story. Here's what actually changed for real people:
            </p>

            <div className="space-y-4">
              <div className="bg-lsc-cream/50 dark:bg-lsc-dark/30 rounded-lg p-5 border-l-4 border-lsc-orange">
                <p className="text-sm font-semibold text-lsc-dark dark:text-lsc-cream mb-1">Eleanor Chen, 74</p>
                <p className="text-earth-700 dark:text-earth-300 text-sm italic">"I used to be afraid of computers. Now I come in three times a week. She helped me find books about my mother's village in Taiwan—books I didn't even know existed. And she never makes me feel slow."</p>
              </div>

              <div className="bg-lsc-cream/50 dark:bg-lsc-dark/30 rounded-lg p-5 border-l-4 border-lsc-orange">
                <p className="text-sm font-semibold text-lsc-dark dark:text-lsc-cream mb-1">Marcus Williams, Parent</p>
                <p className="text-earth-700 dark:text-earth-300 text-sm italic">"My son asked for books with Black astronauts. The old system gave us nothing. The new recommendation tool gave us six titles, including one by a local author. We've read them all twice."</p>
              </div>

              <div className="bg-lsc-cream/50 dark:bg-lsc-dark/30 rounded-lg p-5 border-l-4 border-lsc-orange">
                <p className="text-sm font-semibold text-lsc-dark dark:text-lsc-cream mb-1">Jamie Torres, Reference Librarian</p>
                <p className="text-earth-700 dark:text-earth-300 text-sm italic">"I was the biggest skeptic on staff. I thought AI would replace us. Instead, it handles the routine questions so I can actually do reference work. Last month I helped someone trace their family back five generations."</p>
              </div>
            </div>
          </div>

          {/* Staff Impact */}
          <div className="bg-white dark:bg-earth-800 rounded-xl p-8 border border-lsc-border dark:border-earth-600">
            <h3 className="text-xl font-semibold text-lsc-dark dark:text-lsc-cream mb-4 flex items-center gap-2">
              <Users className="w-5 h-5 text-lsc-orange" />
              AI Didn't Replace Our Staff—It Let Them Be Librarians Again
            </h3>
            <p className="text-earth-700 dark:text-earth-300 leading-relaxed mb-6">
              Here's something we want to be absolutely clear about: <strong>we haven't cut a single position.</strong> Before AI, staff spent roughly 60% of their time on routine queries—password resets, catalog navigation, basic tech support. Now that number is closer to 25%.
            </p>
            <p className="text-earth-700 dark:text-earth-300 leading-relaxed mb-6">
              The time they got back? It went into the work that matters:
            </p>
            <ul className="space-y-3">
              <li className="flex gap-3">
                <span className="text-lsc-orange font-bold">→</span>
                <span className="text-earth-700 dark:text-earth-300"><strong>Programming:</strong> We added 40+ new programs last year, including coding clubs and tech help for seniors.</span>
              </li>
              <li className="flex gap-3">
                <span className="text-lsc-orange font-bold">→</span>
                <span className="text-earth-700 dark:text-earth-300"><strong>Outreach:</strong> Staff now visit the senior center, food bank, and high school regularly.</span>
              </li>
              <li className="flex gap-3">
                <span className="text-lsc-orange font-bold">→</span>
                <span className="text-earth-700 dark:text-earth-300"><strong>Deep Research:</strong> Librarians are doing actual research assistance again—genealogy, local history—instead of just pointing at computers.</span>
              </li>
              <li className="flex gap-3">
                <span className="text-lsc-orange font-bold">→</span>
                <span className="text-earth-700 dark:text-earth-300"><strong>Collection Development:</strong> More time to read reviews and build a collection that reflects our actual community.</span>
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* Meet the Staff */}
      <section className="py-16 bg-white dark:bg-earth-800">
        <div className="container mx-auto px-4 max-w-5xl">
          <h2 className="text-3xl font-serif font-bold text-lsc-dark dark:text-lsc-cream text-center mb-3">
            Meet the Staff
          </h2>
          <p className="text-earth-600 dark:text-earth-400 text-center mb-10 max-w-2xl mx-auto">
            A ragtag band of book lovers, technology enthusiasts, and community champions. We're here to help.
          </p>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {staffMembers.map((member) => (
              <div
                key={member.name}
                className="bg-lsc-cream dark:bg-earth-700 rounded-xl p-5 text-center border border-lsc-border dark:border-earth-600"
              >
                <div className={`w-16 h-16 ${member.color} rounded-full flex items-center justify-center mx-auto mb-4`}>
                  <span className="text-xl font-bold text-white">{member.initials}</span>
                </div>
                <h3 className="font-bold text-lsc-dark dark:text-lsc-cream">
                  {member.name}
                  {member.nickname && (
                    <span className="text-earth-600 dark:text-earth-400 font-normal"> "{member.nickname}"</span>
                  )}
                </h3>
                <p className="text-sm text-lsc-orange dark:text-lsc-orange-light font-medium mb-2">{member.role}</p>
                <p className="text-sm text-earth-600 dark:text-earth-400">{member.bio}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* A Note on the Stacks */}
      <section className="py-12 bg-lsc-cream dark:bg-lsc-dark">
        <div className="container mx-auto px-4 max-w-4xl">
          <div className="bg-white dark:bg-earth-800 rounded-xl p-8 border border-lsc-border dark:border-earth-600">
            <div className="flex items-start gap-4">
              <div className="flex-shrink-0 w-12 h-12 bg-sage-100 dark:bg-sage-800 rounded-full flex items-center justify-center">
                <BookMarked className="w-6 h-6 text-sage-600 dark:text-sage-400" />
              </div>
              <div>
                <h2 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-4">
                  A Note on the Stacks
                </h2>
                <div className="prose prose-earth dark:prose-invert max-w-none">
                  <p className="text-earth-700 dark:text-earth-300 leading-relaxed mb-4">
                    Since 1952, our library has been a home for over 67,000 items: from hardcovers to streaming films, from audiobooks to ukuleles (yes, really!). But what matters more than our collection is how we use it.
                  </p>
                  <p className="text-earth-700 dark:text-earth-300 leading-relaxed mb-4">
                    Our collection philosophy is simple: <strong>something for everyone</strong>. We balance classics with contemporary voices, bestsellers with hidden gems, and popular demand with diverse perspectives. We believe libraries should challenge, comfort, educate, and entertain-sometimes all at once.
                  </p>
                  <p className="text-earth-700 dark:text-earth-300 leading-relaxed">
                    If you can't find what you're looking for, just ask! We love a good book hunt, and if we don't have it, we can probably get it through interlibrary loan. (We've made some weird requests. Try us.)
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* By the Numbers */}
      <section className="py-10 bg-sage-100 dark:bg-sage-900">
        <div className="container mx-auto px-4">
          <h2 className="text-xl font-serif font-bold text-lsc-dark dark:text-lsc-cream text-center mb-8">
            By the Numbers
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 max-w-4xl mx-auto">
            {libraryStats.map((stat) => (
              <div key={stat.label} className="text-center">
                <div className="text-3xl md:text-4xl font-bold text-lsc-orange dark:text-lsc-orange-light mb-1">
                  {stat.value}
                </div>
                <div className="text-sm text-earth-600 dark:text-earth-400">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Current Challenges */}
      <section className="py-16 bg-white dark:bg-earth-800">
        <div className="container mx-auto px-4 max-w-4xl">
          <div className="flex items-center gap-3 mb-8">
            <div className="flex-shrink-0 w-10 h-10 bg-lsc-orange rounded-full flex items-center justify-center">
              <Target className="w-5 h-5 text-white" />
            </div>
            <h2 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
              Current Challenges
            </h2>
          </div>

          <p className="text-earth-600 dark:text-earth-400 mb-8">
            Every year brings new adventures (and new challenges). Here's what we're working on-and what we've already conquered.
          </p>

          <div className="space-y-6">
            {challenges.map((challenge) => (
              <div
                key={challenge.title}
                className="bg-lsc-cream dark:bg-earth-700 rounded-xl p-6 border border-lsc-border dark:border-earth-600"
              >
                <div className="flex items-start gap-4">
                  <div className="flex-shrink-0 w-10 h-10 bg-sage-100 dark:bg-sage-800 rounded-full flex items-center justify-center">
                    <challenge.icon className="w-5 h-5 text-sage-600 dark:text-sage-400" />
                  </div>
                  <div>
                    <h3 className="font-bold text-lsc-dark dark:text-lsc-cream mb-2">{challenge.title}</h3>
                    <p className="text-earth-600 dark:text-earth-400 text-sm leading-relaxed">
                      {challenge.description}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Newsletter / Contact CTA */}
      <section className="py-16 bg-lsc-cream dark:bg-lsc-dark">
        <div className="container mx-auto px-4 max-w-2xl text-center">
          <h2 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-4">
            Come Say Hi
          </h2>
          <p className="text-earth-600 dark:text-earth-400 mb-8">
            We'd love to meet you! Stop by any of our locations, give us a call, or send us a message. We're always happy to answer questions, recommend books, or just chat about what you're reading.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center mb-8">
            <a
              href="/contact"
              className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-lsc-orange hover:bg-lsc-orange/90 text-white font-medium rounded-xl transition-colors"
            >
              Contact Us
              <ArrowRight className="w-4 h-4" />
            </a>
            <a
              href="/events"
              className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-white dark:bg-earth-700 hover:bg-sage-50 dark:hover:bg-earth-600 text-lsc-dark dark:text-lsc-cream font-medium rounded-xl border border-lsc-border dark:border-earth-600 transition-colors"
            >
              See What's Happening
            </a>
          </div>

          <div className="flex items-center justify-center gap-6 text-sm text-earth-600 dark:text-earth-400">
            <a href="mailto:howdy@littleschitt.com" className="flex items-center gap-2 hover:text-lsc-orange hover:underline transition-colors">
              <Mail className="w-4 h-4" />
              howdy@littleschitt.com
            </a>
            <a href="tel:5551234567" className="flex items-center gap-2 hover:text-lsc-orange hover:underline transition-colors">
              <Phone className="w-4 h-4" />
              (555) 123-4567
            </a>
          </div>
        </div>
      </section>

      {/* Footer attribution */}
      <footer className="py-6 bg-sage-100 dark:bg-sage-900 text-center">
        <p className="text-sm text-earth-600 dark:text-earth-400">
          © {new Date().getFullYear()} Little Schitt Creek Regional Library System, Somewhere North
        </p>
      </footer>
    </div>
  );
}
