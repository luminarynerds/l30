import {
  Heart,
  MapPin,
  Phone,
  Mail,
  BookOpen,
  Sparkles,
  Lightbulb,
  Target,
  Trophy,
  ArrowRight,
  ChevronRight,
  Lock,
  Users,
  Scale,
  AlertTriangle,
  Globe,
  Code,
} from 'lucide-react';
import StandardPageLayout from '@/components/StandardPageLayout'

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
    title: 'Founded',
    description: 'Opens in a donated storefront on Main Street with 500 books and volunteer staff.',
  },
  {
    year: '1985',
    title: 'New Home',
    description: 'Moves into our current building on Oak Street, with room to grow.',
  },
  {
    year: '1997',
    title: 'First Computers',
    description: 'Public internet access arrives. Patrons line up to explore this "world wide web" thing.',
  },
  {
    year: '2020',
    title: 'Pandemic Pivot',
    description: 'Curbside pickup, virtual story times, and WiFi hotspot lending keep us connected.',
  },
  {
    year: '2025',
    title: 'AI Soft Launch',
    description: 'Community-designed AI system goes live in November. Privacy-first, built on a server in our back closet.',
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
    bio: 'Local history and genealogy expert with 30+ years of experience.',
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
    name: 'Jamie Chick Community Annex',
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

export default function AboutPage(): React.ReactElement {
  return (
    <StandardPageLayout
      title="About the Library"
      subtitle="A small-town library that puts community first, not just the collection."
      icon={BookOpen}
    >

      {/* Our Story */}
      <section className="py-12 bg-white dark:bg-earth-800">
        <div className="container mx-auto px-4 max-w-5xl">
          <div className="grid md:grid-cols-2 gap-10 items-start">
            <div>
              <div className="flex items-center gap-3 mb-4">
                <div className="flex-shrink-0 w-10 h-10 bg-sage-100 dark:bg-sage-800 rounded-full flex items-center justify-center">
                  <Sparkles className="w-5 h-5 text-sage-600 dark:text-sage-400" />
                </div>
                <h2 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
                  Our Story
                </h2>
              </div>
              <p className="text-earth-700 dark:text-earth-300 leading-relaxed mb-4">
                In 1952, a group of book lovers pooled their personal collections, convinced a storefront owner to let them use his empty shop rent-free, and opened their doors with 500 books and boundless optimism. Seventy-plus years later, we've grown into a multi-branch system serving thousands of patrons, but we've never lost the scrappy, figure-it-out spirit of that first lending library.
              </p>
              <p className="text-earth-700 dark:text-earth-300 leading-relaxed">
                We're still a place where everyone belongs and questions are welcome. A living room for democracy, a launchpad for immigrants building new lives, a quiet refuge for neurodivergent minds, and a maker space where teenagers discover what they're capable of. We're also honest about what we're getting right and what we're still figuring out.
              </p>
            </div>
            <div className="space-y-4">
              {timelineEvents.map((event) => (
                <div key={event.year} className="flex gap-4">
                  <div className="flex-shrink-0 w-14 text-right">
                    <span className="font-bold text-lsc-orange dark:text-lsc-orange-light text-sm">{event.year}</span>
                  </div>
                  <div className="flex-1 border-l-2 border-sage-200 dark:border-sage-700 pl-4 relative pb-1">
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

      {/* By the Numbers */}
      <section className="py-10 bg-sage-100 dark:bg-sage-900">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 max-w-4xl mx-auto">
            {libraryStats.map((stat) => (
              <div key={stat.label} className="text-center">
                <div className="text-3xl md:text-4xl font-bold text-lsc-orange dark:text-lsc-orange-light mb-1">
                  {stat.value}
                </div>
                <div className="text-sm text-earth-600 dark:text-earth-300">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Why We're Leaving OverDrive */}
      <section className="py-16 bg-white dark:bg-earth-800">
        <div className="container mx-auto px-4 max-w-5xl">
          <div className="flex items-center gap-3 mb-6">
            <div className="flex-shrink-0 w-10 h-10 bg-amber-100 dark:bg-amber-900/50 rounded-full flex items-center justify-center">
              <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400" />
            </div>
            <h2 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
              Why We're Moving Away from OverDrive and Hoopla
            </h2>
          </div>

          <p className="text-earth-700 dark:text-earth-300 leading-relaxed mb-6 max-w-3xl">
            For years we used OverDrive (Libby) and Hoopla because our patrons needed digital access. But the economics were never fair to libraries, and the model has only gotten worse. We decided it was time to do something about it.
          </p>

          <div className="bg-lsc-cream dark:bg-lsc-dark/50 rounded-xl p-6 border border-lsc-border dark:border-earth-500 mb-6">
            <h4 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-4">The problem with the old model</h4>
            <div className="grid md:grid-cols-3 gap-6 text-sm">
              <div className="flex items-start gap-3">
                <span className="text-amber-600 dark:text-amber-400 font-bold whitespace-nowrap">$40-65</span>
                <span className="text-earth-600 dark:text-earth-300">per ebook license for us (you'd pay $10-15 for the same book)</span>
              </div>
              <div className="flex items-start gap-3">
                <span className="text-amber-600 dark:text-amber-400 font-bold whitespace-nowrap">26 loans</span>
                <span className="text-earth-600 dark:text-earth-300">or 2 years, then the license expires and we buy it again</span>
              </div>
              <div className="flex items-start gap-3">
                <span className="text-amber-600 dark:text-amber-400 font-bold whitespace-nowrap">1 copy</span>
                <span className="text-earth-600 dark:text-earth-300">per borrower, artificial scarcity for a file that could be copied infinitely</span>
              </div>
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            <div>
              <p className="text-earth-700 dark:text-earth-300 leading-relaxed mb-4">
                When you borrow a physical book, we buy it once and lend it until it falls apart. Simple. When you borrow an ebook through OverDrive, we're renting access under terms set by publishers who charge libraries 3-5x the consumer price. Some publishers won't sell to libraries at all, or they embargo new releases for months. Hoopla's pay-per-use model looks simpler, but costs add up fast and we have zero control over the catalog.
              </p>
              <p className="text-earth-700 dark:text-earth-300 leading-relaxed">
                Worse, these platforms control the relationship between our library and our patrons. The reading data, the recommendations, the interface: all of it belongs to a corporation, not to us and not to you. When OverDrive was acquired by KKR (a private equity firm), that made the stakes even clearer. Our patrons' reading habits shouldn't be a line item on a leveraged buyout spreadsheet.
              </p>
            </div>
            <div className="space-y-4">
              <div className="bg-lsc-cream dark:bg-earth-700 rounded-lg p-5 border border-lsc-border dark:border-earth-500">
                <h4 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-3">What we're doing instead</h4>
                <ul className="space-y-2 text-sm text-earth-600 dark:text-earth-300">
                  <li className="flex gap-2">
                    <span className="text-lsc-orange font-bold">→</span>
                    <span>Joining <strong>Palace Project</strong>, a free open-source platform built by libraries, for libraries</span>
                  </li>
                  <li className="flex gap-2">
                    <span className="text-lsc-orange font-bold">→</span>
                    <span>Building an <strong>indie author collection</strong> with DRM-free titles we actually own</span>
                  </li>
                  <li className="flex gap-2">
                    <span className="text-lsc-orange font-bold">→</span>
                    <span>Partnering directly with independent authors and small presses</span>
                  </li>
                  <li className="flex gap-2">
                    <span className="text-lsc-orange font-bold">→</span>
                    <span>Keeping our physical collection as the foundation</span>
                  </li>
                </ul>
              </div>
              <div className="bg-sage-50 dark:bg-sage-900/30 rounded-lg p-5 border border-sage-200 dark:border-sage-800">
                <h4 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-3">Why Palace Project?</h4>
                <ul className="space-y-2 text-sm text-earth-600 dark:text-earth-300">
                  <li className="flex gap-2">
                    <span className="text-sage-600 dark:text-sage-400 font-bold">✓</span>
                    <span>Built by LYRASIS, a nonprofit library cooperative</span>
                  </li>
                  <li className="flex gap-2">
                    <span className="text-sage-600 dark:text-sage-400 font-bold">✓</span>
                    <span>No per-circulation fees, no platform lock-in</span>
                  </li>
                  <li className="flex gap-2">
                    <span className="text-sage-600 dark:text-sage-400 font-bold">✓</span>
                    <span>Patron data stays with the library, not a vendor</span>
                  </li>
                  <li className="flex gap-2">
                    <span className="text-sage-600 dark:text-sage-400 font-bold">✓</span>
                    <span>Open source, so we can audit and contribute to the code</span>
                  </li>
                </ul>
              </div>
            </div>
          </div>

          <div className="bg-amber-50 dark:bg-amber-900/20 rounded-lg p-5 border border-amber-200 dark:border-amber-800 mt-6">
            <h4 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-2">Why indie authors?</h4>
            <p className="text-sm text-earth-700 dark:text-earth-300 leading-relaxed">
              The Big Five publishers set the terms that make digital lending so expensive. Independent authors, on the other hand, are often thrilled to work with libraries directly. We can negotiate fair prices, get DRM-free files we truly own, and introduce our patrons to voices they won't find on bestseller lists. It's better for authors (who get a real partnership instead of pennies from Amazon), better for patrons (who get a more diverse catalog), and better for our budget.
            </p>
          </div>

          <p className="text-earth-600 dark:text-earth-300 text-sm leading-relaxed mt-6 max-w-3xl">
            This transition won't happen overnight. We'll maintain some OverDrive access during the switch so nobody loses their digital holds. But we're committed to building a digital collection that we actually own, on a platform that answers to libraries instead of shareholders.
          </p>
        </div>
      </section>

      {/* Why We Built Our Own AI */}
      <section className="py-16 bg-lsc-cream dark:bg-lsc-dark">
        <div className="container mx-auto px-4 max-w-5xl">
          <div className="flex items-center gap-3 mb-3">
            <div className="flex-shrink-0 w-10 h-10 bg-sage-100 dark:bg-sage-800 rounded-full flex items-center justify-center">
              <Sparkles className="w-5 h-5 text-sage-600 dark:text-sage-400" />
            </div>
            <h2 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
              Why We Built Our Own AI
            </h2>
          </div>
          <p className="text-earth-600 dark:text-earth-300 mb-8 ml-[52px]">
            And what keeps us up at night about it
          </p>

          {/* The Problem */}
          <div className="bg-white dark:bg-earth-800 rounded-xl p-8 border border-lsc-border dark:border-earth-500 mb-6">
            <h3 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-4 flex items-center gap-2">
              <Target className="w-5 h-5 text-lsc-orange" />
              The Problem
            </h3>
            <div className="grid md:grid-cols-2 gap-6">
              <p className="text-earth-700 dark:text-earth-300 leading-relaxed">
                Our catalog search was broken. Digital resources lived in seven different places with seven different logins. Staff spent more time troubleshooting passwords than doing actual research. Seniors felt left behind. Parents couldn't find books reflecting their families' stories. Something had to change.
              </p>
              <div className="bg-lsc-cream dark:bg-lsc-dark/50 rounded-lg p-5">
                <div className="space-y-3 text-sm">
                  <div className="flex items-start gap-3">
                    <span className="text-lsc-orange font-bold">67%</span>
                    <span className="text-earth-600 dark:text-earth-300">of catalog searches ended without a checkout</span>
                  </div>
                  <div className="flex items-start gap-3">
                    <span className="text-lsc-orange font-bold">12 min</span>
                    <span className="text-earth-600 dark:text-earth-300">average time to resolve a "simple" question</span>
                  </div>
                  <div className="flex items-start gap-3">
                    <span className="text-lsc-orange font-bold">23%</span>
                    <span className="text-earth-600 dark:text-earth-300">of cardholders had ever used digital resources</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Our Approach */}
          <div className="bg-white dark:bg-earth-800 rounded-xl p-8 border border-lsc-border dark:border-earth-500 mb-6">
            <h3 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-4 flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-lsc-orange" />
              What We Did
            </h3>
            <p className="text-earth-700 dark:text-earth-300 leading-relaxed mb-6">
              We could have bought a vendor solution. We didn't. Big tech's off-the-shelf tools meant cloud storage of patron data, opaque algorithms, and zero community input. So we spent 18 months building our own system on a server in our back closet, guided by listening sessions with seniors, parents, teens, and staff.
            </p>
            <div className="grid md:grid-cols-3 gap-4">
              <div className="bg-lsc-cream dark:bg-lsc-dark/30 rounded-lg p-4 border border-lsc-border dark:border-earth-500">
                <h4 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-2 flex items-center gap-2">
                  <Heart className="w-4 h-4 text-lsc-orange" />
                  Community-Shaped
                </h4>
                <p className="text-sm text-earth-600 dark:text-earth-300">Listening sessions informed every decision, from how our AI talks to what biases we test for.</p>
              </div>
              <div className="bg-lsc-cream dark:bg-lsc-dark/30 rounded-lg p-4 border border-lsc-border dark:border-earth-500">
                <h4 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-2 flex items-center gap-2">
                  <Lock className="w-4 h-4 text-lsc-orange" />
                  Privacy First
                </h4>
                <p className="text-sm text-earth-600 dark:text-earth-300">Sessions are wiped when you close the tab. No search logging. No reading profiles. Your data stays on a server in our building, never in the cloud, never for sale.</p>
              </div>
              <div className="bg-lsc-cream dark:bg-lsc-dark/30 rounded-lg p-4 border border-lsc-border dark:border-earth-500">
                <h4 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-2 flex items-center gap-2">
                  <Lightbulb className="w-4 h-4 text-lsc-orange" />
                  Transparent
                </h4>
                <p className="text-sm text-earth-600 dark:text-earth-300">Every feature includes plain-language explanations. We publish our AI Evaluation Scorecard so you can hold us accountable.</p>
              </div>
            </div>
          </div>

          {/* Results + Honesty */}
          <div className="bg-white dark:bg-earth-800 rounded-xl p-8 border border-lsc-border dark:border-earth-500 mb-6">
            <h3 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-4 flex items-center gap-2">
              <Trophy className="w-5 h-5 text-lsc-orange" />
              What Happened
            </h3>
            <div className="grid md:grid-cols-3 gap-4 mb-6 text-center">
              <div>
                <div className="text-3xl font-bold text-lsc-orange mb-1">+34%</div>
                <p className="text-sm text-earth-600 dark:text-earth-300">Increase in circulation</p>
              </div>
              <div>
                <div className="text-3xl font-bold text-lsc-orange mb-1">+89%</div>
                <p className="text-sm text-earth-600 dark:text-earth-300">Digital resource usage</p>
              </div>
              <div>
                <div className="text-3xl font-bold text-lsc-orange mb-1">3 min</div>
                <p className="text-sm text-earth-600 dark:text-earth-300">Avg question resolution (was 12)</p>
              </div>
            </div>

            <p className="text-earth-700 dark:text-earth-300 leading-relaxed mb-4">
              <strong>We haven't cut a single position.</strong> Staff went from spending 60% of their time on routine queries (password resets, catalog navigation) to 25%. The time they got back went into 40+ new programs, community outreach, and actual research assistance: genealogy, local history, the work that made them want to be librarians.
            </p>

            <div className="bg-amber-50 dark:bg-amber-900/20 rounded-lg p-5 border border-amber-200 dark:border-amber-800 mb-6">
              <h4 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-2">What we worry about</h4>
              <p className="text-sm text-earth-700 dark:text-earth-300 leading-relaxed">
                Is it perfect? No. We worry about over-reliance on tools our small team has to maintain. We worry that future budget pressures could turn "staff have more time" into "we need fewer staff." We worry about the biases we haven't found yet. We publish our scorecard not because we're proud of every number, but because accountability requires sunlight. We'd rather you see where we fall short than trust us blindly.
              </p>
            </div>

            <div className="space-y-4">
              <div className="bg-lsc-cream/50 dark:bg-lsc-dark/30 rounded-lg p-5 border-l-4 border-lsc-orange">
                <p className="text-sm font-semibold text-lsc-dark dark:text-lsc-cream mb-1">Eleanor Chen, 74</p>
                <p className="text-earth-700 dark:text-earth-300 text-sm italic">"I used to be afraid of computers. Now I come in three times a week. She helped me find books about my mother's village in Taiwan, books I didn't even know existed. And she never makes me feel slow."</p>
              </div>
              <div className="bg-lsc-cream/50 dark:bg-lsc-dark/30 rounded-lg p-5 border-l-4 border-lsc-orange">
                <p className="text-sm font-semibold text-lsc-dark dark:text-lsc-cream mb-1">Marcus Williams, Parent</p>
                <p className="text-earth-700 dark:text-earth-300 text-sm italic">"My son asked for books with Black astronauts. The old system gave us nothing. The new recommendation tool gave us six titles, including one by a local author. We've read them all twice."</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Built for Everyone */}
      <section className="py-16 bg-white dark:bg-earth-800">
        <div className="container mx-auto px-4 max-w-5xl">
          <div className="flex items-center gap-3 mb-3">
            <div className="flex-shrink-0 w-10 h-10 bg-sage-100 dark:bg-sage-800 rounded-full flex items-center justify-center">
              <Globe className="w-5 h-5 text-sage-600 dark:text-sage-400" />
            </div>
            <h2 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
              Built for Everyone
            </h2>
          </div>
          <p className="text-earth-600 dark:text-earth-300 mb-8 ml-[52px]">
            Equity built into the architecture, not bolted on as an afterthought
          </p>

          <div className="grid md:grid-cols-2 gap-6 mb-6">
            <div className="bg-lsc-cream dark:bg-earth-700 rounded-xl p-6 border border-lsc-border dark:border-earth-500">
              <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-3">Accessibility presets</h3>
              <p className="text-sm text-earth-700 dark:text-earth-300 leading-relaxed mb-4">
                When a patron is struggling with the interface, staff can help them fix it in seconds. Eight one-click presets designed for the way different minds work:
              </p>
              <div className="flex flex-wrap gap-2">
                {['ADHD Focus', 'Dyslexia Support', 'Calm Mode', 'Sensory Friendly', 'Screen Reader', 'Motor Accessibility', 'Low Vision', 'Light Sensitive'].map((preset) => (
                  <span key={preset} className="inline-block text-xs px-3 py-1.5 bg-white dark:bg-earth-600 rounded-full text-earth-700 dark:text-earth-200 border border-earth-200 dark:border-earth-500">
                    {preset}
                  </span>
                ))}
              </div>
            </div>
            <div className="bg-lsc-cream dark:bg-earth-700 rounded-xl p-6 border border-lsc-border dark:border-earth-500">
              <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-3">Language &amp; literacy</h3>
              <p className="text-sm text-earth-700 dark:text-earth-300 leading-relaxed mb-4">
                Seven languages with full right-to-left support for Arabic. Plain language transformation at a 6th-grade reading level. Device lending programs that bridge the digital divide. Immigrant services from day one.
              </p>
              <p className="text-sm text-earth-700 dark:text-earth-300 leading-relaxed">
                The interface adapts to the patron, not the other way around.
              </p>
            </div>
          </div>

          <div className="bg-sage-50 dark:bg-sage-900/30 rounded-xl p-6 border border-sage-200 dark:border-sage-800">
            <div className="flex items-start gap-3">
              <Code className="w-5 h-5 text-sage-600 dark:text-sage-400 mt-0.5 flex-shrink-0" />
              <div>
                <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-2">Powered by open source</h3>
                <p className="text-sm text-earth-700 dark:text-earth-300 leading-relaxed">
                  Our library system is MIT-licensed and free forever. Your library's data and your library's future belong to you, permanently. We believe every library deserves software as committed to its community as its librarians are, and we built this to be given away.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* When Someone Wants a Book Removed */}
      <section className="py-16 bg-white dark:bg-earth-800">
        <div className="container mx-auto px-4 max-w-5xl">
          <div className="flex items-center gap-3 mb-6">
            <div className="flex-shrink-0 w-10 h-10 bg-sage-100 dark:bg-sage-800 rounded-full flex items-center justify-center">
              <Scale className="w-5 h-5 text-sage-600 dark:text-sage-400" />
            </div>
            <h2 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
              When Someone Wants a Book Removed
            </h2>
          </div>

          <p className="text-earth-700 dark:text-earth-300 leading-relaxed mb-6 max-w-3xl">
            It happens. People feel strongly about what's on our shelves, and we respect that enough to have a real process, not a rubber stamp in either direction.
          </p>

          <div className="grid md:grid-cols-2 gap-6 mb-6">
            <div className="bg-lsc-cream dark:bg-earth-700 rounded-xl p-6 border border-lsc-border dark:border-earth-500">
              <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-2">Our position</h3>
              <p className="text-earth-700 dark:text-earth-300 leading-relaxed text-sm">
                Every person has the right to choose what they read, and the right <em>not</em> to read something. No one has the right to make that choice for someone else. We curate our collection thoughtfully (that's our job), but we don't remove materials because they make some people uncomfortable. Discomfort and harm are different things.
              </p>
            </div>
            <div className="bg-lsc-cream dark:bg-earth-700 rounded-xl p-6 border border-lsc-border dark:border-earth-500">
              <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-4">The process</h3>
              <ol className="space-y-2 text-sm text-earth-600 dark:text-earth-300">
                <li className="flex gap-2">
                  <span className="text-lsc-orange font-bold flex-shrink-0">1.</span>
                  <span>Submit a formal Request for Reconsideration (front desk or online)</span>
                </li>
                <li className="flex gap-2">
                  <span className="text-lsc-orange font-bold flex-shrink-0">2.</span>
                  <span>Requester must have read the complete work</span>
                </li>
                <li className="flex gap-2">
                  <span className="text-lsc-orange font-bold flex-shrink-0">3.</span>
                  <span>A review committee (2 staff, 3 community members) reads it in full</span>
                </li>
                <li className="flex gap-2">
                  <span className="text-lsc-orange font-bold flex-shrink-0">4.</span>
                  <span>Committee evaluates against our collection development policy</span>
                </li>
                <li className="flex gap-2">
                  <span className="text-lsc-orange font-bold flex-shrink-0">5.</span>
                  <span>Written decision issued within 60 days</span>
                </li>
                <li className="flex gap-2">
                  <span className="text-lsc-orange font-bold flex-shrink-0">6.</span>
                  <span>The book stays on the shelf during review</span>
                </li>
              </ol>
            </div>
          </div>

          <div className="bg-sage-50 dark:bg-sage-900/30 rounded-xl p-6 border border-sage-200 dark:border-sage-800 mb-6">
            <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-4">Transparency report</h3>
            <div className="grid grid-cols-3 gap-4 text-center mb-4">
              <div>
                <div className="text-2xl font-bold text-sage-700 dark:text-sage-400">3</div>
                <p className="text-xs text-earth-600 dark:text-earth-300">Formal challenges received (2025-2026)</p>
              </div>
              <div>
                <div className="text-2xl font-bold text-sage-700 dark:text-sage-400">3</div>
                <p className="text-xs text-earth-600 dark:text-earth-300">Retained on shelf after review</p>
              </div>
              <div>
                <div className="text-2xl font-bold text-sage-700 dark:text-sage-400">0</div>
                <p className="text-xs text-earth-600 dark:text-earth-300">Books removed due to a challenge in our history</p>
              </div>
            </div>
          </div>

          <p className="text-earth-600 dark:text-earth-300 text-sm leading-relaxed max-w-3xl">
            We subscribe to the American Library Association's <em>Library Bill of Rights</em> and the <em>Freedom to Read Statement</em>. These aren't just posters on our wall. They're how we operate. If you have concerns about something in our collection, we genuinely want to hear from you. Start the conversation at the front desk or email us at{' '}
            <a href="mailto:howdy@littleschitt.com" className="text-lsc-orange hover:underline">howdy@littleschitt.com</a>.
          </p>
        </div>
      </section>

      {/* Meet the Staff */}
      <section className="py-16 bg-lsc-cream dark:bg-lsc-dark">
        <div className="container mx-auto px-4 max-w-5xl">
          <div className="flex items-center gap-3 mb-3">
            <div className="flex-shrink-0 w-10 h-10 bg-sage-100 dark:bg-sage-800 rounded-full flex items-center justify-center">
              <Users className="w-5 h-5 text-sage-600 dark:text-sage-400" />
            </div>
            <h2 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
              Meet the Staff
            </h2>
          </div>
          <p className="text-earth-600 dark:text-earth-300 mb-8 ml-[52px]">
            A ragtag band of book lovers, technology enthusiasts, and community champions.
          </p>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {staffMembers.map((member) => (
              <div
                key={member.name}
                className="bg-white dark:bg-earth-700 rounded-xl p-5 text-center border border-lsc-border dark:border-earth-500"
              >
                <div className={`w-14 h-14 ${member.color} rounded-full flex items-center justify-center mx-auto mb-3`}>
                  <span className="text-lg font-bold text-white">{member.initials}</span>
                </div>
                <h3 className="font-bold text-lsc-dark dark:text-lsc-cream text-sm">
                  {member.name}
                  {member.nickname && (
                    <span className="text-earth-600 dark:text-earth-300 font-normal"> "{member.nickname}"</span>
                  )}
                </h3>
                <p className="text-xs text-lsc-orange dark:text-lsc-orange-light font-medium mb-1">{member.role}</p>
                <p className="text-xs text-earth-600 dark:text-earth-300">{member.bio}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Our Locations */}
      <section className="py-12 bg-white dark:bg-earth-800">
        <div className="container mx-auto px-4 max-w-5xl">
          <div className="flex items-center gap-3 mb-8">
            <div className="flex-shrink-0 w-10 h-10 bg-sage-100 dark:bg-sage-800 rounded-full flex items-center justify-center">
              <MapPin className="w-5 h-5 text-sage-600 dark:text-sage-400" />
            </div>
            <h2 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
              Our Locations
            </h2>
          </div>

          <div className="space-y-3">
            {locations.map((location) => (
              <div
                key={location.name}
                className="bg-lsc-cream dark:bg-earth-700 rounded-xl p-5 border border-lsc-border dark:border-earth-500 hover:shadow-md transition-shadow group cursor-pointer"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-bold text-lsc-dark dark:text-lsc-cream">{location.name}</h3>
                    <p className="text-sm text-earth-600 dark:text-earth-300">
                      {location.address}, {location.city}
                    </p>
                    <p className="text-sm text-earth-600 dark:text-earth-300">
                      {location.hours}
                    </p>
                  </div>
                  <ChevronRight className="w-5 h-5 text-earth-500 dark:text-earth-300 group-hover:text-lsc-orange transition-colors" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Contact CTA */}
      <section className="py-12 bg-lsc-cream dark:bg-lsc-dark">
        <div className="container mx-auto px-4 max-w-2xl text-center">
          <h2 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-4">
            Come Say Hi
          </h2>
          <p className="text-earth-600 dark:text-earth-300 mb-8">
            Stop by, call, or email. We're happy to answer questions, recommend books, or just talk about what you're reading.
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
              className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-white dark:bg-earth-700 hover:bg-sage-50 dark:hover:bg-earth-600 text-lsc-dark dark:text-lsc-cream font-medium rounded-xl border border-lsc-border dark:border-earth-500 transition-colors"
            >
              See What's Happening
            </a>
          </div>

          <div className="flex items-center justify-center gap-6 text-sm text-earth-600 dark:text-earth-300">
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

    </StandardPageLayout>
  );
}
