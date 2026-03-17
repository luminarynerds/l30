import {
  Briefcase,
  MapPin,
  Clock,
  DollarSign,
  Sparkles,
  BookOpen,
  Bot,
  Users,
  Heart,
  ArrowRight,
  CheckCircle2,
  Mail,
  Building2,
  GraduationCap,
  Brain,
  Library,
  FileText,
  Search,
  Lightbulb,
  BarChart3,
  Globe,
} from 'lucide-react';
import StandardPageLayout from '@/components/StandardPageLayout'
import { useTranslation } from '@/i18n'

interface JobListing {
  id: string;
  title: string;
  department: string;
  type: 'full-time' | 'part-time' | 'contract';
  location: string;
  salary: string;
  description: string;
  responsibilities: string[];
  qualifications: string[];
  preferred: string[];
  icon: React.ElementType;
  featured?: boolean;
}

const jobListings: JobListing[] = [
  {
    id: 'community-intelligence-librarian',
    title: 'Community Intelligence Librarian',
    department: 'Strategy & Services',
    type: 'full-time',
    location: 'Main Branch - Little Schitt Creek Regional Library',
    salary: '$68,000 - $85,000',
    description: 'This is our lead librarian role for a new era. You won\'t just answer reference questions — you\'ll orchestrate an ecosystem of AI-powered search, semantic discovery, reading analytics, and patron services that serves 30,000+ community members. You\'ll own the strategy for how humans and intelligent systems work together to make information accessible, from a grandmother learning to fact-check headlines to a teen building their first AI project in our Makerspace.',
    responsibilities: [
      'Own the patron experience across AI-assisted reference, semantic search, and personalized recommendations',
      'Design and evolve literacy programs spanning AI, legal resources, genealogy research, and digital citizenship',
      'Interpret reading analytics and circulation data to shape collection development and community programming',
      'Lead the "Ask a Librarian" service combining human expertise with AI-assisted research tools',
      'Manage relationships with consortium partners and school reading programs',
      'Develop staff training on emerging tools — from prompt engineering to privacy compliance (CIPA, GDPR/CCPA)',
      'Coordinate with the board on strategic direction, presenting data-driven service proposals',
      'Serve as the bridge between patrons who are tech-hesitant and patrons who are tech-native',
    ],
    qualifications: [
      'MLS/MLIS or equivalent professional experience (we value demonstrated skill over credentials)',
      '3+ years in public library services, community education, or information architecture',
      'Deep fluency with AI tools — not just using them, but evaluating, critiquing, and teaching them',
      'Track record of designing programs that serve diverse and multigenerational audiences',
      'Data literacy: comfortable interpreting analytics dashboards and translating insights into action',
      'Understanding of privacy regulations and ethical data stewardship',
    ],
    preferred: [
      'Experience managing or mentoring a team',
      'Background in legal information services, genealogy, or specialized reference',
      'Familiarity with linked data, BIBFRAME, or modern metadata standards',
      'Comfort navigating board governance and institutional partnerships',
    ],
    icon: Brain,
    featured: true,
  },
  {
    id: 'discovery-systems-librarian',
    title: 'Discovery & Systems Librarian',
    department: 'Technical Services & Platforms',
    type: 'full-time',
    location: 'Main Branch - Little Schitt Creek Regional Library',
    salary: '$62,000 - $78,000',
    description: 'You\'ll be the person who makes our catalog smart. L30 runs on semantic vector search, AI-enhanced metadata, MARC/BIBFRAME/Linked Data cataloging, RFID inventory management, and integrations with OverDrive, Z39.50, SIP2, and EDI vendor systems. This role is half librarian, half systems thinker — you understand why a subject heading matters AND why a vector embedding makes discovery better. You\'ll ensure that when a patron searches for "books like the one my book club read last month about resilience," they actually find what they need.',
    responsibilities: [
      'Manage and evolve our AI-powered semantic search and discovery systems (pgvector, embeddings)',
      'Maintain cataloging standards across MARC, BIBFRAME, and Linked Data workflows',
      'Oversee RFID inventory operations, batch processing, and collection analytics',
      'Manage vendor integrations: OverDrive webhooks, EDI transactions, Z39.50/SIP2 protocols',
      'Quality-check AI-generated metadata, subject headings, and recommendation outputs',
      'Drive the indie author platform\'s cataloging and discoverability pipeline',
      'Build and maintain collection analytics — weeding reports, acquisition trends, usage patterns',
      'Collaborate with acquisitions on data-driven selection and vendor management',
    ],
    qualifications: [
      'Strong understanding of library cataloging (MARC, RDA) and modern metadata standards',
      'Experience with integrated library systems — comfort with both the librarian and technical side',
      'Familiarity with search systems, relevance tuning, or information retrieval concepts',
      'Ability to evaluate AI-generated content for accuracy and bias',
      'Analytical mindset: comfortable with data, reports, and systems troubleshooting',
      'Collaborative approach — this role touches every department',
    ],
    preferred: [
      'Experience with BIBFRAME, Linked Data, or semantic web technologies',
      'Familiarity with vector databases or embedding-based search',
      'Background in digital preservation or digital asset management',
      'Experience with EDI, SIP2, or vendor integration workflows',
    ],
    icon: Search,
    featured: true,
  },
  {
    id: 'community-services-navigator',
    title: 'Community Services Navigator',
    department: 'Patron Services',
    type: 'full-time',
    location: 'All Branches',
    salary: '$48,000 - $60,000',
    description: 'Modern libraries are more than books — they\'re where people come for help. L30 supports legal aid (bankruptcy filing, document templates, legal clinics), genealogy and DNA research, home delivery for homebound patrons, and crisis response. This role is for someone who understands that a library card can be the most powerful tool a person owns. You\'ll guide patrons through complex life moments using our specialized service platforms, connecting technology with genuine human care.',
    responsibilities: [
      'Guide patrons through legal resource tools — document templates, provider directories, clinic scheduling',
      'Support genealogy and local history research using AI-enhanced tools and DNA resource guides',
      'Coordinate the home delivery program: volunteer scheduling, patron applications, route management',
      'Operate as a first responder during library emergency situations using our emergency ops platform',
      'Manage patron segmentation and outreach campaigns to reach underserved community members',
      'Facilitate reading programs, family reading challenges, and book club coordination',
      'Support accessibility needs using our neuro-inclusive and assistive technology tools',
      'Track and report on community impact metrics for board presentations and grant applications',
    ],
    qualifications: [
      'Experience in social services, community health, public library work, or nonprofit program delivery',
      'Genuine comfort working with people in vulnerable situations — legal stress, grief, isolation',
      'Strong organizational skills for managing volunteers, schedules, and multi-branch coordination',
      'Ability to learn and navigate complex software platforms quickly',
      'Cultural competency and multilingual ability (any language valued)',
      'Commitment to patron privacy and confidentiality',
    ],
    preferred: [
      'Background in legal aid, social work, or community health navigation',
      'Experience with genealogy research tools or local history archives',
      'Volunteer management or program coordination experience',
      'Familiarity with accessibility standards and assistive technologies',
    ],
    icon: Heart,
  },
  {
    id: 'creative-technology-librarian',
    title: 'Creative Technology Librarian',
    department: 'Innovation & Making',
    type: 'full-time',
    location: 'Main Branch - Little Schitt Creek Regional Library',
    salary: '$52,000 - $65,000',
    description: 'Our Makerspace, AI writing assistant, podcasting tools, indie author platform, and seed library aren\'t separate programs — they\'re all part of a creative ecosystem that helps people make things. You\'ll run this ecosystem. From a retiree self-publishing their memoir to a teenager learning to use AI for their first podcast, you\'ll help people move from consumer to creator. This role requires someone who is part teacher, part maker, and part cheerleader.',
    responsibilities: [
      'Manage the Makerspace: equipment training, project support, safety protocols, and scheduling',
      'Support indie authors through our publishing platform — listings, reviews, marketplace, lending systems',
      'Lead workshops on AI-assisted writing, podcasting, and creative tools',
      'Maintain the seed library and coordinate growing guides and community garden partnerships',
      'Develop maker programming for all ages — from kids\' STEM projects to adult digital literacy',
      'Curate and evaluate new creative technology tools for patron use',
      'Build partnerships with local artists, authors, and maker communities',
      'Track engagement and outcomes to demonstrate program value',
    ],
    qualifications: [
      'Hands-on experience with maker tools, creative technology, or digital media production',
      'Teaching or facilitation experience — you can make a 3D printer feel approachable',
      'Familiarity with self-publishing workflows and/or creative writing',
      'Comfort with AI creative tools (writing assistants, image generation, audio tools)',
      'Strong community-building instincts',
      'Ability to manage equipment, budgets, and vendor relationships',
    ],
    preferred: [
      'Experience running a makerspace, fab lab, or community workshop',
      'Background in digital media, journalism, or creative arts',
      'Knowledge of horticulture or seed saving (for our seed library)',
      'Experience with indie publishing platforms or author services',
    ],
    icon: Lightbulb,
  },
  {
    id: 'youth-futures-coordinator',
    title: 'Youth Futures Coordinator',
    department: 'Youth Services',
    type: 'full-time',
    location: 'All Branches',
    salary: '$48,000 - $58,000',
    description: 'The kids using our library today will graduate into a world where AI is as normal as the internet. This role exists to make sure they\'re ready — not just as users, but as critical thinkers, creators, and informed citizens. You\'ll design programs that go beyond "here\'s how ChatGPT works" into real digital citizenship, computational thinking, ethical reasoning, and creative confidence. You\'ll work across our AI tools, Makerspace, reading programs, and school partnerships.',
    responsibilities: [
      'Design and deliver AI literacy, digital citizenship, and computational thinking curricula for K-12',
      'Lead hands-on workshops in the Makerspace tailored for young makers and teen creators',
      'Develop age-appropriate programming around emerging tech, media literacy, and information evaluation',
      'Manage school reading partnerships and coordinate with local educators',
      'Run summer reading programs with integrated technology and creative components',
      'Create family-oriented programs that help parents and kids learn together',
      'Evaluate and curate age-appropriate digital tools, apps, and AI resources',
      'Train other youth services staff on technology integration and best practices',
    ],
    qualifications: [
      'Experience working with children and teens in educational or library settings',
      'Strong curriculum design skills — can translate complex ideas into engaging, age-appropriate activities',
      'Comfort with technology: AI tools, maker equipment, coding platforms, digital media',
      'Understanding of child development across age groups',
      'Excellent facilitation and classroom management skills',
      'Creative, energetic, and genuinely excited about young people\'s potential',
    ],
    preferred: [
      'Teaching certification or formal education background',
      'Experience with STEM/STEAM education programs',
      'Background in youth coding, robotics, or maker education',
      'Familiarity with children\'s and YA literature for readers\' advisory',
    ],
    icon: GraduationCap,
  },
  {
    id: 'data-privacy-operations-specialist',
    title: 'Data & Privacy Operations Specialist',
    department: 'Technology & Compliance',
    type: 'full-time',
    location: 'Main Branch - Little Schitt Creek Regional Library',
    salary: '$58,000 - $72,000',
    description: 'Libraries have always been guardians of intellectual freedom, and in 2030 that means data privacy. L30 handles patron reading histories, AI interaction logs, legal research records, and children\'s data — all of which require careful stewardship. You\'ll manage our compliance frameworks (CIPA, GDPR, CCPA), maintain our privacy infrastructure, oversee system health, and ensure that our AI tools serve patrons without surveilling them. This is a role for someone who believes privacy is a public good.',
    responsibilities: [
      'Manage CIPA, GDPR/CCPA compliance workflows including consent management and data deletion requests',
      'Oversee system health: monitoring dashboards, cache performance, API status, and incident response',
      'Audit AI systems for bias, data leakage, and privacy risks on a regular cadence',
      'Handle public records requests and coordinate with law enforcement within legal boundaries',
      'Maintain security protocols including patron data encryption, access controls, and threat monitoring',
      'Develop and deliver staff training on data privacy, security awareness, and incident reporting',
      'Manage the technology stack alongside vendors: system updates, integrations, and troubleshooting',
      'Document policies and procedures for data handling across all library services',
    ],
    qualifications: [
      'Experience in IT operations, data privacy, compliance, or information security',
      'Understanding of privacy regulations (CIPA, COPPA, GDPR, CCPA, or state equivalents)',
      'Comfort with system administration: monitoring tools, databases, API integrations',
      'Ability to translate technical privacy concepts for non-technical staff and patrons',
      'Meticulous attention to detail and documentation',
      'Strong ethical compass around data stewardship and intellectual freedom',
    ],
    preferred: [
      'Experience in library, education, or public sector IT/privacy',
      'Familiarity with Python, PostgreSQL, or Redis administration',
      'CIPP, CISSP, or similar certification',
      'Background in policy writing or compliance auditing',
    ],
    icon: FileText,
  },
];

const benefits = [
  'Comprehensive health, dental, and vision insurance',
  'Generous paid time off and sick leave',
  'State pension/retirement plan participation',
  'Professional development budget — conferences, certifications, courses (you choose)',
  'Tuition reimbursement for library science, IT, social work, or related degrees',
  'Flexible and hybrid scheduling where role allows',
  'Free library card with extended borrowing privileges',
  'Full access to Makerspace equipment and creative tools',
  'Dedicated learning time — 4 hours/month for professional growth on the clock',
  'Staff book club, wellness programs, and quiet reading time (really!)',
];

const values = [
  {
    icon: Heart,
    title: 'Community First',
    description: 'A library card should be the great equalizer. Every service we build — from AI search to legal aid to home delivery — exists to serve people who need it most.',
  },
  {
    icon: BookOpen,
    title: 'Radical Learning',
    description: 'We don\'t just help patrons learn — we learn constantly ourselves. Our staff are expected to grow, experiment, and stay curious about new tools and community needs.',
  },
  {
    icon: Users,
    title: 'Dignity & Privacy',
    description: 'What a patron reads, researches, or asks for help with is their business. We guard intellectual freedom and data privacy as core professional values.',
  },
  {
    icon: Sparkles,
    title: 'Technology as Care',
    description: 'We don\'t adopt technology to be impressive. We adopt it because it helps a homebound patron get books, a family find legal resources, or a kid discover a love of making.',
  },
];

export default function CareersPage(): React.ReactElement {
  const { t } = useTranslation()
  return (
    <StandardPageLayout
      title="Careers"
      subtitle={t('careers.helpUsBuildTheLibrary')}
      icon={Briefcase}
    >

      {/* Why Work Here */}
      <section className="py-12 bg-white dark:bg-earth-800">
        <div className="container mx-auto px-4 max-w-4xl">
          <div className="bg-lsc-cream/50 dark:bg-earth-700 rounded-xl p-8 border border-lsc-border dark:border-earth-500">
            <div className="flex items-start gap-4">
              <div className="flex-shrink-0 w-12 h-12 bg-sage-100 dark:bg-sage-800 rounded-full flex items-center justify-center">
                <Library className="w-6 h-6 text-sage-600 dark:text-sage-400" />
              </div>
              <div>
                <h2 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-4">
                  Why Work at Little Schitt Creek Regional Library?
                </h2>
                <div className="prose prose-earth dark:prose-invert max-w-none">
                  <p className="text-earth-700 dark:text-earth-300 leading-relaxed mb-4">
                    We're not your grandmother's library — though your grandmother would love it here, and she might be using our genealogy DNA tools to find a cousin she didn't know about.
                  </p>
                  <p className="text-earth-700 dark:text-earth-300 leading-relaxed mb-4">
                    L30 is a next-generation library platform that powers everything from AI-assisted research and semantic search to legal aid resources, indie author publishing, a seed library, Makerspace workshops, and home delivery for homebound patrons. Our team runs all of it — librarians, technologists, community navigators, makers, privacy specialists, and yes, four feline staff members.
                  </p>
                  <p className="text-earth-700 dark:text-earth-300 leading-relaxed">
                    We're hiring people who believe a library card is the most powerful tool in a community. People who can teach a teenager to evaluate AI outputs, help a retiree self-publish a memoir, guide a family through bankruptcy resources with dignity, and keep patron data safe while doing it all. If that sounds like you, keep reading.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Thinking About Becoming A Librarian */}
      <section className="py-12 bg-lsc-cream dark:bg-lsc-dark">
        <div className="container mx-auto px-4 max-w-4xl">
          <h2 className="text-3xl font-serif font-bold text-lsc-dark dark:text-lsc-cream text-center mb-3">
            Thinking About Becoming A Librarian?
          </h2>
          <p className="text-earth-600 dark:text-earth-300 text-center mb-10 max-w-2xl mx-auto">
            The 2030 librarian is part educator, part technologist, part community advocate. Here's what the pathway looks like.
          </p>

          <div className="grid md:grid-cols-3 gap-6 mb-8">
            {/* Education */}
            <div className="bg-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-500">
              <div className="w-12 h-12 bg-sage-100 dark:bg-sage-800 rounded-full flex items-center justify-center mb-4">
                <GraduationCap className="w-6 h-6 text-sage-600 dark:text-sage-400" />
              </div>
              <h3 className="font-bold text-lsc-dark dark:text-lsc-cream mb-3 text-lg">Education</h3>
              <p className="text-sm text-earth-600 dark:text-earth-300 mb-4">
                An MLS/MLIS opens doors, but we value demonstrated skill and diverse backgrounds. Library science, social work, IT, education, and community health all prepare you for this work.
              </p>
              <ul className="space-y-2 text-sm text-earth-600 dark:text-earth-300">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-sage-500 flex-shrink-0 mt-0.5" />
                  <span>{t('careers.typicallyYearsOfFullTime')}</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-sage-500 flex-shrink-0 mt-0.5" />
                  <span>{t('careers.someProgramsOfferOnlineOptions')}</span>
                </li>
              </ul>
            </div>

            {/* Career Paths */}
            <div className="bg-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-500">
              <div className="w-12 h-12 bg-sage-100 dark:bg-sage-800 rounded-full flex items-center justify-center mb-4">
                <BarChart3 className="w-6 h-6 text-sage-600 dark:text-sage-400" />
              </div>
              <h3 className="font-bold text-lsc-dark dark:text-lsc-cream mb-3 text-lg">Career Paths</h3>
              <p className="text-sm text-earth-600 dark:text-earth-300 mb-4">
                Modern library roles span community services, technology, data privacy, creative programming, and specialized reference — far beyond the traditional desk.
              </p>
              <ul className="space-y-2 text-sm text-earth-600 dark:text-earth-300">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-sage-500 flex-shrink-0 mt-0.5" />
                  <span>{t('careers.publicAcademicOrSpecialLibraries')}</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-sage-500 flex-shrink-0 mt-0.5" />
                  <span>{t('careers.digitalServicesAndTechnologyRoles')}</span>
                </li>
              </ul>
            </div>

            {/* Professional Growth */}
            <div className="bg-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-500">
              <div className="w-12 h-12 bg-sage-100 dark:bg-sage-800 rounded-full flex items-center justify-center mb-4">
                <Lightbulb className="w-6 h-6 text-sage-600 dark:text-sage-400" />
              </div>
              <h3 className="font-bold text-lsc-dark dark:text-lsc-cream mb-3 text-lg">Professional Growth</h3>
              <p className="text-sm text-earth-600 dark:text-earth-300 mb-4">
                The field is evolving fast. We invest in continuous learning — certifications, conferences, and dedicated on-the-clock growth time for every staff member.
              </p>
              <ul className="space-y-2 text-sm text-earth-600 dark:text-earth-300">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-sage-500 flex-shrink-0 mt-0.5" />
                  <span>Specialized certifications available</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-sage-500 flex-shrink-0 mt-0.5" />
                  <span>{t('careers.leadershipAndManagementOpportunities')}</span>
                </li>
              </ul>
            </div>
          </div>

          {/* Resources */}
          <div className="bg-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-500">
            <div className="flex items-start gap-4">
              <Globe className="w-6 h-6 text-lsc-orange flex-shrink-0" />
              <div>
                <h3 className="font-bold text-lsc-dark dark:text-lsc-cream mb-3">Learn More</h3>
                <p className="text-sm text-earth-600 dark:text-earth-300 mb-4">
                  Want to explore library science further? Here are some resources to get started:
                </p>
                <ul className="space-y-2 text-sm">
                  <li className="flex items-start gap-2 text-earth-600 dark:text-earth-300">
                    <ArrowRight className="w-4 h-4 text-lsc-orange flex-shrink-0 mt-0.5" />
                    <span>{t('careers.americanLibraryAssociationAla')} <a href="https://www.ala.org" target="_blank" rel="noopener noreferrer" className="text-lsc-orange hover:underline">www.ala.org</a></span>
                  </li>
                  <li className="flex items-start gap-2 text-earth-600 dark:text-earth-300">
                    <ArrowRight className="w-4 h-4 text-lsc-orange flex-shrink-0 mt-0.5" />
                    <span>{t('careers.alaAccreditedProgramsSearchFor')}</span>
                  </li>
                  <li className="flex items-start gap-2 text-earth-600 dark:text-earth-300">
                    <ArrowRight className="w-4 h-4 text-lsc-orange flex-shrink-0 mt-0.5" />
                    <span>{t('careers.libraryJobBoardsExploreOpportunities')}</span>
                  </li>
                  <li className="flex items-start gap-2 text-earth-600 dark:text-earth-300">
                    <ArrowRight className="w-4 h-4 text-lsc-orange flex-shrink-0 mt-0.5" />
                    <span>{t('careers.informationalInterviewsConnectWithLibrarians')}</span>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Our Values */}
      <section className="py-12 bg-lsc-cream dark:bg-lsc-dark">
        <div className="container mx-auto px-4 max-w-5xl">
          <h2 className="text-3xl font-serif font-bold text-lsc-dark dark:text-lsc-cream text-center mb-3">
            What We Value
          </h2>
          <p className="text-earth-600 dark:text-earth-300 text-center mb-10 max-w-2xl mx-auto">
            Our team is united by these core principles that guide everything we do.
          </p>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {values.map((value) => (
              <div
                key={value.title}
                className="bg-white dark:bg-earth-800 rounded-xl p-6 text-center border border-lsc-border dark:border-earth-500"
              >
                <div className="w-12 h-12 bg-sage-100 dark:bg-sage-800 rounded-full flex items-center justify-center mx-auto mb-4">
                  <value.icon className="w-6 h-6 text-sage-600 dark:text-sage-400" />
                </div>
                <h3 className="font-bold text-lsc-dark dark:text-lsc-cream mb-2">{value.title}</h3>
                <p className="text-sm text-earth-600 dark:text-earth-300">{value.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Open Positions */}
      <section className="py-16 bg-white dark:bg-earth-800">
        <div className="container mx-auto px-4 max-w-5xl">
          <h2 className="text-3xl font-serif font-bold text-lsc-dark dark:text-lsc-cream text-center mb-3">
            Open Positions
          </h2>
          <p className="text-earth-600 dark:text-earth-300 text-center mb-10 max-w-2xl mx-auto">
            Six roles. Each one reflects what a modern library actually needs — not just tech skills, but the human judgment to wield them well.
          </p>

          <div className="space-y-6">
            {jobListings.map((job) => (
              <details
                key={job.id}
                className={`group bg-lsc-cream dark:bg-earth-700 rounded-xl border ${
                  job.featured
                    ? 'border-lsc-orange dark:border-lsc-orange-light ring-2 ring-lsc-orange/20'
                    : 'border-lsc-border dark:border-earth-500'
                }`}
              >
                <summary className="p-6 cursor-pointer list-none">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start gap-4">
                      <div className={`flex-shrink-0 w-12 h-12 rounded-full flex items-center justify-center ${
                        job.featured ? 'bg-lsc-orange text-white' : 'bg-sage-100 dark:bg-sage-800'
                      }`}>
                        <job.icon className={`w-6 h-6 ${job.featured ? 'text-white' : 'text-sage-600 dark:text-sage-400'}`} />
                      </div>
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="font-bold text-lg text-lsc-dark dark:text-lsc-cream">{job.title}</h3>
                          {job.featured && (
                            <span className="px-2 py-0.5 text-xs font-medium bg-lsc-orange text-white rounded-full">
                              Featured
                            </span>
                          )}
                        </div>
                        <p className="text-sm text-lsc-orange dark:text-lsc-orange-light font-medium">{job.department}</p>
                        <div className="flex flex-wrap items-center gap-4 mt-2 text-sm text-earth-600 dark:text-earth-300">
                          <span className="flex items-center gap-1">
                            <MapPin className="w-4 h-4" />
                            {job.location}
                          </span>
                          <span className="flex items-center gap-1">
                            <Clock className="w-4 h-4" />
                            {job.type === 'full-time' ? 'Full-time' : job.type === 'part-time' ? 'Part-time' : 'Contract'}
                          </span>
                          <span className="flex items-center gap-1">
                            <DollarSign className="w-4 h-4" />
                            {job.salary}
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="flex-shrink-0">
                      <ArrowRight className="w-5 h-5 text-earth-500 dark:text-earth-300 group-open:rotate-90 transition-transform" />
                    </div>
                  </div>
                </summary>

                <div className="px-6 pb-6 pt-2 border-t border-lsc-border dark:border-earth-500 mt-4">
                  <p className="text-earth-700 dark:text-earth-300 mb-6">{job.description}</p>

                  <div className="grid md:grid-cols-2 gap-6">
                    <div>
                      <h4 className="font-bold text-lsc-dark dark:text-lsc-cream mb-3 flex items-center gap-2">
                        <Briefcase className="w-4 h-4 text-lsc-orange" />
                        Responsibilities
                      </h4>
                      <ul className="space-y-2">
                        {job.responsibilities.map((item, index) => (
                          <li key={index} className="flex items-start gap-2 text-sm text-earth-600 dark:text-earth-300">
                            <CheckCircle2 className="w-4 h-4 text-sage-500 flex-shrink-0 mt-0.5" />
                            {item}
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div>
                      <h4 className="font-bold text-lsc-dark dark:text-lsc-cream mb-3 flex items-center gap-2">
                        <GraduationCap className="w-4 h-4 text-lsc-orange" />
                        Qualifications
                      </h4>
                      <ul className="space-y-2 mb-4">
                        {job.qualifications.map((item, index) => (
                          <li key={index} className="flex items-start gap-2 text-sm text-earth-600 dark:text-earth-300">
                            <CheckCircle2 className="w-4 h-4 text-sage-500 flex-shrink-0 mt-0.5" />
                            {item}
                          </li>
                        ))}
                      </ul>

                      <h4 className="font-bold text-lsc-dark dark:text-lsc-cream mb-3 flex items-center gap-2">
                        <Sparkles className="w-4 h-4 text-lsc-orange" />
                        Preferred
                      </h4>
                      <ul className="space-y-2">
                        {job.preferred.map((item, index) => (
                          <li key={index} className="flex items-start gap-2 text-sm text-earth-600 dark:text-earth-300">
                            <span className="text-earth-500 dark:text-earth-300">•</span>
                            {item}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <div className="mt-6 pt-4 border-t border-lsc-border dark:border-earth-500">
                    <a
                      href={`mailto:howdy@littleschitt.com?subject=Application: ${job.title}`}
                      className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-lsc-orange hover:bg-lsc-orange/90 text-white font-medium rounded-xl transition-colors"
                    >
                      Apply for This Position
                      <ArrowRight className="w-4 h-4" />
                    </a>
                  </div>
                </div>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* Benefits */}
      <section className="py-12 bg-sage-100 dark:bg-sage-900">
        <div className="container mx-auto px-4 max-w-4xl">
          <h2 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream text-center mb-8">
            Benefits & Perks
          </h2>
          <div className="grid md:grid-cols-2 gap-4">
            {benefits.map((benefit, index) => (
              <div key={index} className="flex items-start gap-3">
                <div className="flex-shrink-0 w-6 h-6 bg-white dark:bg-earth-700 rounded-full flex items-center justify-center">
                  <CheckCircle2 className="w-4 h-4 text-sage-600 dark:text-sage-400" />
                </div>
                <span className="text-earth-700 dark:text-earth-300">{benefit}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How to Apply */}
      <section className="py-16 bg-white dark:bg-earth-800">
        <div className="container mx-auto px-4 max-w-4xl">
          <div className="bg-lsc-cream dark:bg-earth-700 rounded-xl p-8 border border-lsc-border dark:border-earth-500">
            <div className="flex items-start gap-4">
              <div className="flex-shrink-0 w-12 h-12 bg-lsc-orange rounded-full flex items-center justify-center">
                <Mail className="w-6 h-6 text-white" />
              </div>
              <div>
                <h2 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-4">
                  How to Apply
                </h2>
                <div className="prose prose-earth dark:prose-invert max-w-none">
                  <p className="text-earth-700 dark:text-earth-300 leading-relaxed mb-4">
                    Ready to join our team? Here's what we need from you:
                  </p>
                  <ul className="space-y-2 mb-6">
                    <li className="flex items-start gap-2 text-earth-700 dark:text-earth-300">
                      <CheckCircle2 className="w-5 h-5 text-sage-500 flex-shrink-0 mt-0.5" />
                      <span><strong>Resume/CV</strong> highlighting relevant experience</span>
                    </li>
                    <li className="flex items-start gap-2 text-earth-700 dark:text-earth-300">
                      <CheckCircle2 className="w-5 h-5 text-sage-500 flex-shrink-0 mt-0.5" />
                      <span><strong>Cover letter</strong> telling us why you're excited about this role</span>
                    </li>
                    <li className="flex items-start gap-2 text-earth-700 dark:text-earth-300">
                      <CheckCircle2 className="w-5 h-5 text-sage-500 flex-shrink-0 mt-0.5" />
                      <span><strong>Three professional references</strong> (we promise to be gentle)</span>
                    </li>
                  </ul>
                  <p className="text-earth-700 dark:text-earth-300 leading-relaxed mb-6">
                    Email your application materials to <a href="mailto:howdy@littleschitt.com" className="text-lsc-orange hover:underline">howdy@littleschitt.com</a> with the job title in the subject line. We review applications on a rolling basis and will contact qualified candidates for interviews.
                  </p>
                  <p className="text-earth-600 dark:text-earth-300 text-sm">
                    Little Schitt Creek Regional Library is an equal opportunity employer. We celebrate diversity and are committed to creating an inclusive environment for all employees.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Contact CTA */}
      <section className="py-16 bg-lsc-cream dark:bg-lsc-dark">
        <div className="container mx-auto px-4 max-w-2xl text-center">
          <h2 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-4">
            Questions About Working Here?
          </h2>
          <p className="text-earth-600 dark:text-earth-300 mb-8">
            We're happy to chat about our open positions, work culture, or anything else you'd like to know. Reach out anytime!
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center mb-8">
            <a
              href="mailto:howdy@littleschitt.com"
              className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-lsc-orange hover:bg-lsc-orange/90 text-white font-medium rounded-xl transition-colors"
            >
              <Mail className="w-4 h-4" />
              howdy@littleschitt.com
            </a>
            <a
              href="/about"
              className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-white dark:bg-earth-700 hover:bg-sage-50 dark:hover:bg-earth-600 text-lsc-dark dark:text-lsc-cream font-medium rounded-xl border border-lsc-border dark:border-earth-500 transition-colors"
            >
              <Building2 className="w-4 h-4" />
              Learn About Us
            </a>
          </div>
        </div>
      </section>

    </StandardPageLayout>
  );
}
