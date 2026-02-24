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
    id: 'ai-librarian-specialist',
    title: 'AI Librarian Specialist',
    department: 'Digital Services',
    type: 'full-time',
    location: 'Main Branch - Little Schitt Creek',
    salary: '$52,000 - $68,000',
    description: 'Join our innovative Digital Services team as an AI Librarian Specialist! You\'ll be at the forefront of integrating artificial intelligence into library services, helping patrons navigate AI tools, and ensuring our community stays informed about emerging technologies. This is a unique opportunity to blend traditional library science with cutting-edge AI literacy.',
    responsibilities: [
      'Develop and lead AI literacy programs for patrons of all ages',
      'Assist patrons with AI-powered research tools and chatbots',
      'Curate and maintain our AI tools collection and digital resources',
      'Create educational materials about responsible AI use',
      'Collaborate with staff to integrate AI into existing library services',
      'Monitor AI trends and recommend new tools and services',
      'Lead workshops on topics like prompt engineering, AI ethics, and fact-checking AI outputs',
      'Support the "Ask a Librarian" AI-assisted reference service',
    ],
    qualifications: [
      'Master\'s degree in Library Science (MLS/MLIS) or related field',
      'Minimum 2 years of experience in public library services',
      'Demonstrated knowledge of AI tools and applications',
      'Strong communication and teaching skills',
      'Passion for technology and lifelong learning',
      'Commitment to equitable access to information',
    ],
    preferred: [
      'Experience with prompt engineering and large language models',
      'Background in digital literacy instruction',
      'Familiarity with AI ethics and bias issues',
      'Experience developing educational curricula',
    ],
    icon: Brain,
    featured: true,
  },
  {
    id: 'ai-reference-clerk',
    title: 'AI Reference Clerk',
    department: 'Reference Services',
    type: 'full-time',
    location: 'Main Branch - Little Schitt Creek',
    salary: '$38,000 - $46,000',
    description: 'We\'re looking for a tech-savvy Reference Clerk to join our team! You\'ll work alongside our AI Librarian Specialist to provide cutting-edge reference services, assist patrons with AI-powered research tools, and help demystify technology for our community. Perfect for someone who loves both books and bots!',
    responsibilities: [
      'Provide reference assistance using both traditional and AI-powered tools',
      'Help patrons evaluate AI-generated information for accuracy',
      'Assist with AI literacy program delivery and support',
      'Maintain and organize digital resources and AI tool subscriptions',
      'Document patron interactions and gather feedback on AI services',
      'Support the circulation desk during peak hours',
      'Assist with cataloging items enhanced with AI metadata',
      'Create user guides for AI tools in our collection',
    ],
    qualifications: [
      'Bachelor\'s degree in Library Science, Information Science, or related field',
      'Strong customer service orientation',
      'Comfortable using various AI tools and chatbots',
      'Excellent written and verbal communication skills',
      'Ability to explain complex technology in simple terms',
      'Basic understanding of research methodologies',
    ],
    preferred: [
      'Experience in public library settings',
      'Familiarity with integrated library systems (ILS)',
      'Interest in emerging technologies',
      'Multilingual skills (Spanish a plus)',
    ],
    icon: Bot,
  },
  {
    id: 'digital-collections-clerk',
    title: 'Digital Collections Clerk',
    department: 'Technical Services',
    type: 'full-time',
    location: 'Main Branch - Little Schitt Creek',
    salary: '$36,000 - $44,000',
    description: 'Help us bring our collections into the AI age! As Digital Collections Clerk, you\'ll work with our team to enhance catalog records using AI tools, manage digital assets, and ensure our patrons can discover the resources they need. If you love organizing information and working with technology, this role is for you.',
    responsibilities: [
      'Use AI tools to enhance catalog records with improved metadata',
      'Process and organize digital materials including eBooks and streaming content',
      'Assist with AI-powered batch processing of catalog updates',
      'Quality check AI-generated descriptions and subject headings',
      'Support interlibrary loan digital requests',
      'Maintain digital preservation standards',
      'Generate reports on collection usage and trends using AI analytics',
      'Collaborate with vendors on digital content integration',
    ],
    qualifications: [
      'Associate\'s degree or equivalent experience in library services',
      'Attention to detail and organizational skills',
      'Comfort with database systems and digital tools',
      'Basic understanding of cataloging principles',
      'Ability to work independently and as part of a team',
      'Interest in AI and automation technologies',
    ],
    preferred: [
      'Experience with MARC records and library cataloging',
      'Knowledge of Dublin Core or other metadata standards',
      'Experience with content management systems',
      'Background in data entry or records management',
    ],
    icon: FileText,
  },
  {
    id: 'youth-ai-literacy-coordinator',
    title: 'Youth AI Literacy Coordinator',
    department: 'Youth Services',
    type: 'part-time',
    location: 'All Branches',
    salary: '$22 - $28/hour',
    description: 'Inspire the next generation of critical thinkers! We\'re seeking a creative Youth AI Literacy Coordinator to develop and lead engaging programs that teach children and teens about artificial intelligence, digital citizenship, and critical thinking. Make learning about AI fun, accessible, and age-appropriate!',
    responsibilities: [
      'Design AI literacy curricula for K-12 age groups',
      'Lead hands-on workshops introducing kids to AI concepts',
      'Create interactive activities around AI ethics and critical thinking',
      'Develop summer reading program components focused on technology',
      'Collaborate with local schools on AI education initiatives',
      'Train other youth services staff on AI literacy basics',
      'Evaluate and recommend age-appropriate AI tools and resources',
      'Create take-home activities and family AI exploration guides',
    ],
    qualifications: [
      'Bachelor\'s degree in Education, Library Science, or related field',
      'Experience working with children and teens in educational settings',
      'Knowledge of child development and learning principles',
      'Enthusiasm for technology and its role in education',
      'Strong presentation and facilitation skills',
      'Creative approach to curriculum development',
    ],
    preferred: [
      'Teaching certification or experience',
      'Background in STEM education',
      'Experience with coding education for youth',
      'Familiarity with educational technology tools',
    ],
    icon: GraduationCap,
  },
  {
    id: 'ai-systems-assistant',
    title: 'AI Systems Assistant',
    department: 'Technology Services',
    type: 'part-time',
    location: 'Main Branch - Little Schitt Creek',
    salary: '$20 - $25/hour',
    description: 'Join our Technology Services team as an AI Systems Assistant! You\'ll help maintain our AI-powered services, troubleshoot technical issues, and ensure our digital tools run smoothly. Great opportunity for someone pursuing a career in library technology or information science.',
    responsibilities: [
      'Monitor and maintain AI-powered library systems',
      'Troubleshoot issues with AI chatbots and automated services',
      'Assist patrons with technical problems using AI tools',
      'Document system processes and create user guides',
      'Support the Technology Specialist with Makerspace equipment',
      'Help configure and test new AI tools before public release',
      'Gather and organize user feedback on AI services',
      'Assist with staff training on new technology',
    ],
    qualifications: [
      'Currently pursuing or completed degree in Computer Science, IT, or Library Science',
      'Basic understanding of AI/ML concepts',
      'Strong problem-solving skills',
      'Excellent communication abilities',
      'Customer service orientation',
      'Ability to learn new technologies quickly',
    ],
    preferred: [
      'Experience with Python or JavaScript',
      'Familiarity with API integrations',
      'Previous help desk or technical support experience',
      'Interest in library services and public service',
    ],
    icon: Sparkles,
  },
  {
    id: 'research-discovery-clerk',
    title: 'Research & Discovery Clerk',
    department: 'Reference Services',
    type: 'part-time',
    location: 'Elmdale Branch',
    salary: '$18 - $22/hour',
    description: 'Love helping people find information? As a Research & Discovery Clerk, you\'ll use a combination of traditional research skills and modern AI tools to help patrons discover resources, conduct research, and navigate our growing digital collections. Perfect for detail-oriented individuals who enjoy detective work!',
    responsibilities: [
      'Assist patrons with research questions using AI-enhanced search tools',
      'Help users navigate databases, eBooks, and streaming services',
      'Teach basic AI search and research techniques',
      'Create pathfinders and research guides on popular topics',
      'Support genealogy and local history research requests',
      'Maintain awareness of new AI research tools and databases',
      'Provide readers\' advisory using AI recommendation systems',
      'Document common research patterns to improve services',
    ],
    qualifications: [
      'Associate\'s degree or equivalent library experience',
      'Strong research and information literacy skills',
      'Customer service experience',
      'Comfort with digital tools and online databases',
      'Good communication and interpersonal skills',
      'Patience and willingness to teach',
    ],
    preferred: [
      'Experience with academic or public library research',
      'Familiarity with genealogy research',
      'Knowledge of local history resources',
      'Experience teaching or tutoring',
    ],
    icon: Search,
  },
];

const benefits = [
  'Comprehensive health, dental, and vision insurance',
  'Generous paid time off and sick leave',
  'State pension/retirement plan participation',
  'Professional development and conference funding',
  'Tuition reimbursement for library science degrees',
  'Flexible scheduling options',
  'Free library card with extended borrowing privileges',
  'Access to all Makerspace equipment and tools',
  'Staff book club and wellness programs',
  'Quiet reading time during slow periods (really!)',
];

const values = [
  {
    icon: Heart,
    title: 'Community First',
    description: 'We believe everyone deserves access to information and technology, regardless of their background or experience level.',
  },
  {
    icon: BookOpen,
    title: 'Lifelong Learning',
    description: 'We\'re committed to growing alongside our community, constantly learning about new technologies and ways to serve.',
  },
  {
    icon: Users,
    title: 'Inclusive Environment',
    description: 'Our library is a welcoming space for everyone. We value diverse perspectives and experiences on our team.',
  },
  {
    icon: Sparkles,
    title: 'Innovation with Heart',
    description: 'We embrace new technology not for its own sake, but because it helps us better serve our patrons.',
  },
];

export default function CareersPage(): React.ReactElement {
  return (
    <div className="min-h-screen bg-lsc-cream dark:bg-lsc-dark">
      {/* Header */}
      <header className="bg-lsc-cream dark:bg-lsc-dark pt-12 pb-8">
        <div className="container mx-auto px-4 text-center max-w-3xl">
          <h1 className="text-4xl md:text-5xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-4">
            Join Our Team
          </h1>
          <p className="text-lg text-earth-600 dark:text-earth-400">
            Help us build the library of the future-where books meet bots and everyone belongs.
          </p>
        </div>
      </header>

      {/* Why Work Here */}
      <section className="py-12 bg-white dark:bg-earth-800">
        <div className="container mx-auto px-4 max-w-4xl">
          <div className="bg-lsc-cream/50 dark:bg-earth-700 rounded-xl p-8 border border-lsc-border dark:border-earth-600">
            <div className="flex items-start gap-4">
              <div className="flex-shrink-0 w-12 h-12 bg-sage-100 dark:bg-sage-800 rounded-full flex items-center justify-center">
                <Library className="w-6 h-6 text-sage-600 dark:text-sage-400" />
              </div>
              <div>
                <h2 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-4">
                  Why Work at Little Schitt Creek Library?
                </h2>
                <div className="prose prose-earth dark:prose-invert max-w-none">
                  <p className="text-earth-700 dark:text-earth-300 leading-relaxed mb-4">
                    We're not your grandmother's library (though your grandmother would love it here). At Little Schitt Creek Regional Library, we're blending 70+ years of community service with cutting-edge AI technology to create something truly special.
                  </p>
                  <p className="text-earth-700 dark:text-earth-300 leading-relaxed mb-4">
                    Our team includes traditional librarians, tech enthusiasts, cat wranglers (we have four feline staff members), and everything in between. We believe that the best libraries combine the warmth of human connection with the power of modern technology.
                  </p>
                  <p className="text-earth-700 dark:text-earth-300 leading-relaxed">
                    Whether you're a seasoned library professional or someone passionate about AI and community service, we'd love to hear from you. We're growing our digital services team and looking for people who share our vision of accessible, innovative library services.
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
          <p className="text-earth-600 dark:text-earth-400 text-center mb-10 max-w-2xl mx-auto">
            Interested in a career in library science? Here's what you need to know about the pathway to becoming a professional librarian.
          </p>

          <div className="grid md:grid-cols-3 gap-6 mb-8">
            {/* Education */}
            <div className="bg-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-600">
              <div className="w-12 h-12 bg-sage-100 dark:bg-sage-800 rounded-full flex items-center justify-center mb-4">
                <GraduationCap className="w-6 h-6 text-sage-600 dark:text-sage-400" />
              </div>
              <h3 className="font-bold text-lsc-dark dark:text-lsc-cream mb-3 text-lg">Education</h3>
              <p className="text-sm text-earth-600 dark:text-earth-400 mb-4">
                Most librarian positions require a Master of Library Science (MLS) or Master of Library and Information Science (MLIS) degree from an ALA-accredited program.
              </p>
              <ul className="space-y-2 text-sm text-earth-600 dark:text-earth-400">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-sage-500 flex-shrink-0 mt-0.5" />
                  <span>Typically 2 years of full-time study</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-sage-500 flex-shrink-0 mt-0.5" />
                  <span>Some programs offer online options</span>
                </li>
              </ul>
            </div>

            {/* Career Paths */}
            <div className="bg-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-600">
              <div className="w-12 h-12 bg-sage-100 dark:bg-sage-800 rounded-full flex items-center justify-center mb-4">
                <BarChart3 className="w-6 h-6 text-sage-600 dark:text-sage-400" />
              </div>
              <h3 className="font-bold text-lsc-dark dark:text-lsc-cream mb-3 text-lg">Career Paths</h3>
              <p className="text-sm text-earth-600 dark:text-earth-400 mb-4">
                Librarians work in diverse settings and specializations, from public libraries to corporate research centers.
              </p>
              <ul className="space-y-2 text-sm text-earth-600 dark:text-earth-400">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-sage-500 flex-shrink-0 mt-0.5" />
                  <span>Public, academic, or special libraries</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-sage-500 flex-shrink-0 mt-0.5" />
                  <span>Digital services and technology roles</span>
                </li>
              </ul>
            </div>

            {/* Professional Growth */}
            <div className="bg-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-600">
              <div className="w-12 h-12 bg-sage-100 dark:bg-sage-800 rounded-full flex items-center justify-center mb-4">
                <Lightbulb className="w-6 h-6 text-sage-600 dark:text-sage-400" />
              </div>
              <h3 className="font-bold text-lsc-dark dark:text-lsc-cream mb-3 text-lg">Professional Growth</h3>
              <p className="text-sm text-earth-600 dark:text-earth-400 mb-4">
                Librarians engage in continuous learning and professional development throughout their careers.
              </p>
              <ul className="space-y-2 text-sm text-earth-600 dark:text-earth-400">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-sage-500 flex-shrink-0 mt-0.5" />
                  <span>Specialized certifications available</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-sage-500 flex-shrink-0 mt-0.5" />
                  <span>Leadership and management opportunities</span>
                </li>
              </ul>
            </div>
          </div>

          {/* Resources */}
          <div className="bg-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-600">
            <div className="flex items-start gap-4">
              <Globe className="w-6 h-6 text-lsc-orange flex-shrink-0" />
              <div>
                <h3 className="font-bold text-lsc-dark dark:text-lsc-cream mb-3">Learn More</h3>
                <p className="text-sm text-earth-600 dark:text-earth-400 mb-4">
                  Want to explore library science further? Here are some resources to get started:
                </p>
                <ul className="space-y-2 text-sm">
                  <li className="flex items-start gap-2 text-earth-600 dark:text-earth-400">
                    <ArrowRight className="w-4 h-4 text-lsc-orange flex-shrink-0 mt-0.5" />
                    <span>American Library Association (ALA) - <a href="https://www.ala.org" target="_blank" rel="noopener noreferrer" className="text-lsc-orange hover:underline">www.ala.org</a></span>
                  </li>
                  <li className="flex items-start gap-2 text-earth-600 dark:text-earth-400">
                    <ArrowRight className="w-4 h-4 text-lsc-orange flex-shrink-0 mt-0.5" />
                    <span>ALA-Accredited Programs - Search for MLIS programs near you</span>
                  </li>
                  <li className="flex items-start gap-2 text-earth-600 dark:text-earth-400">
                    <ArrowRight className="w-4 h-4 text-lsc-orange flex-shrink-0 mt-0.5" />
                    <span>Library Job Boards - Explore opportunities on professional job boards</span>
                  </li>
                  <li className="flex items-start gap-2 text-earth-600 dark:text-earth-400">
                    <ArrowRight className="w-4 h-4 text-lsc-orange flex-shrink-0 mt-0.5" />
                    <span>Informational Interviews - Connect with librarians in your community!</span>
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
          <p className="text-earth-600 dark:text-earth-400 text-center mb-10 max-w-2xl mx-auto">
            Our team is united by these core principles that guide everything we do.
          </p>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {values.map((value) => (
              <div
                key={value.title}
                className="bg-white dark:bg-earth-800 rounded-xl p-6 text-center border border-lsc-border dark:border-earth-600"
              >
                <div className="w-12 h-12 bg-sage-100 dark:bg-sage-800 rounded-full flex items-center justify-center mx-auto mb-4">
                  <value.icon className="w-6 h-6 text-sage-600 dark:text-sage-400" />
                </div>
                <h3 className="font-bold text-lsc-dark dark:text-lsc-cream mb-2">{value.title}</h3>
                <p className="text-sm text-earth-600 dark:text-earth-400">{value.description}</p>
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
          <p className="text-earth-600 dark:text-earth-400 text-center mb-10 max-w-2xl mx-auto">
            We're expanding our AI and digital services team. Find your perfect role below.
          </p>

          <div className="space-y-6">
            {jobListings.map((job) => (
              <details
                key={job.id}
                className={`group bg-lsc-cream dark:bg-earth-700 rounded-xl border ${
                  job.featured
                    ? 'border-lsc-orange dark:border-lsc-orange-light ring-2 ring-lsc-orange/20'
                    : 'border-lsc-border dark:border-earth-600'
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
                        <div className="flex flex-wrap items-center gap-4 mt-2 text-sm text-earth-600 dark:text-earth-400">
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
                      <ArrowRight className="w-5 h-5 text-earth-500 dark:text-earth-400 group-open:rotate-90 transition-transform" />
                    </div>
                  </div>
                </summary>

                <div className="px-6 pb-6 pt-2 border-t border-lsc-border dark:border-earth-600 mt-4">
                  <p className="text-earth-700 dark:text-earth-300 mb-6">{job.description}</p>

                  <div className="grid md:grid-cols-2 gap-6">
                    <div>
                      <h4 className="font-bold text-lsc-dark dark:text-lsc-cream mb-3 flex items-center gap-2">
                        <Briefcase className="w-4 h-4 text-lsc-orange" />
                        Responsibilities
                      </h4>
                      <ul className="space-y-2">
                        {job.responsibilities.map((item, index) => (
                          <li key={index} className="flex items-start gap-2 text-sm text-earth-600 dark:text-earth-400">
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
                          <li key={index} className="flex items-start gap-2 text-sm text-earth-600 dark:text-earth-400">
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
                          <li key={index} className="flex items-start gap-2 text-sm text-earth-600 dark:text-earth-400">
                            <span className="text-earth-500 dark:text-earth-400">•</span>
                            {item}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <div className="mt-6 pt-4 border-t border-lsc-border dark:border-earth-600">
                    <a
                      href={`mailto:careers@littleschitt.com?subject=Application: ${job.title}`}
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
          <div className="bg-lsc-cream dark:bg-earth-700 rounded-xl p-8 border border-lsc-border dark:border-earth-600">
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
                    Email your application materials to <a href="mailto:careers@littleschitt.com" className="text-lsc-orange hover:underline">careers@littleschitt.com</a> with the job title in the subject line. We review applications on a rolling basis and will contact qualified candidates for interviews.
                  </p>
                  <p className="text-earth-600 dark:text-earth-400 text-sm">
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
          <p className="text-earth-600 dark:text-earth-400 mb-8">
            We're happy to chat about our open positions, work culture, or anything else you'd like to know. Reach out anytime!
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center mb-8">
            <a
              href="mailto:careers@littleschitt.com"
              className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-lsc-orange hover:bg-lsc-orange/90 text-white font-medium rounded-xl transition-colors"
            >
              <Mail className="w-4 h-4" />
              careers@littleschitt.com
            </a>
            <a
              href="/about"
              className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-white dark:bg-earth-700 hover:bg-sage-50 dark:hover:bg-earth-600 text-lsc-dark dark:text-lsc-cream font-medium rounded-xl border border-lsc-border dark:border-earth-600 transition-colors"
            >
              <Building2 className="w-4 h-4" />
              Learn About Us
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
