/**
 * FAQ Data
 *
 * Contains all FAQ categories and items for the FAQ page.
 * Separated from the page component for better maintainability.
 */
import { Link } from 'react-router-dom'
import {
  CreditCard,
  BookOpen,
  Smartphone,
  Calendar,
  Building,
  Accessibility,
  Heart,
  Trophy,
  Bot,
  Bell,
  BookMarked,
  GraduationCap,
  Feather,
  Activity,
  Users,
  Scale,
  Leaf
} from 'lucide-react'

export interface FAQItem {
  question: string
  answer: React.ReactNode
  quickAnswer?: string
}

export interface FAQCategory {
  id: string
  title: string
  icon: React.ReactNode
  description: string
  items: FAQItem[]
}

export const faqCategories: FAQCategory[] = [
  {
    id: 'library-cards',
    title: 'Library Cards & Accounts',
    icon: <CreditCard className="w-5 h-5" />,
    description: 'Getting started with your library membership',
    items: [
      {
        question: 'How do I get a library card?',
        quickAnswer: 'Bring ID + proof of address. Free for residents. Options available if no fixed address.',
        answer: (
          <div className="space-y-3">
            <p className="font-medium">What to bring:</p>
            <ul className="list-disc list-inside space-y-1 ml-2">
              <li>Photo ID (driver's license, passport, etc.)</li>
              <li>Proof of address (utility bill, lease, or government mail)</li>
            </ul>
            <p className="font-medium mt-4">Cost:</p>
            <ul className="list-disc list-inside space-y-1 ml-2">
              <li><strong>Little Schitt Creek residents:</strong> Free</li>
              <li><strong>Non-residents:</strong> $50/year</li>
            </ul>
            <p className="mt-4 p-3 bg-blue-100 dark:bg-blue-900/30 rounded-lg text-blue-800 dark:text-blue-200 text-sm">
              <strong>No permanent address?</strong> We have options for you - see the next question below.
            </p>
            <p className="mt-3 text-sm">You can also start online through our <Link to="/account" className="text-lsc-orange hover:underline">Account page</Link>.</p>
          </div>
        ),
      },
      {
        question: "What if I don't have a permanent address?",
        quickAnswer: 'You can still get a card! Use a shelter, agency letter, or the library address.',
        answer: (
          <div className="space-y-3">
            <p className="p-3 bg-green-100 dark:bg-green-900/30 rounded-lg text-green-800 dark:text-green-200">
              <strong>Everyone is welcome at the library.</strong> You do not need a permanent home to get a library card.
            </p>
            <p className="font-medium mt-4">Options for proof of address:</p>
            <ul className="list-disc list-inside space-y-2 ml-2">
              <li><strong>Shelter address</strong> - if you're staying at a shelter, we accept their address</li>
              <li><strong>Social service agency letter</strong> - a letter from a social worker, case manager, or outreach worker</li>
              <li><strong>Use the library's address</strong> - we can use our address for your card</li>
            </ul>
            <p className="font-medium mt-4">What about ID?</p>
            <ul className="list-disc list-inside space-y-2 ml-2">
              <li>We accept expired ID</li>
              <li>We accept ID from other provinces/states</li>
              <li>A social service agency can help verify your identity if you have no ID</li>
            </ul>
            <p className="font-medium mt-4">What you can access:</p>
            <ul className="list-disc list-inside space-y-1 ml-2">
              <li>Borrow books, DVDs, and other materials</li>
              <li>Use computers and WiFi</li>
              <li>Access all programs and services</li>
              <li>Use digital resources (eBooks, audiobooks, etc.)</li>
            </ul>
            <p className="mt-4 p-3 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg text-sm">
              <strong>Need help?</strong> Ask for a supervisor at the circulation desk, or call ahead: <a href="tel:5551234567" className="text-lsc-orange hover:underline">(555) 123-4567</a>. We're here to help, not judge.
            </p>
          </div>
        ),
      },
      {
        question: "Can I get a library card if I don't live in Little Schitt Creek?",
        quickAnswer: 'Yes! $50/year, or free if you live in Elmdale or Thornbury.',
        answer: (
          <div className="space-y-3">
            <p><strong>Yes!</strong> Non-residents have two options:</p>
            <ul className="list-disc list-inside space-y-2 ml-2">
              <li><strong>Pay $50/year</strong> - gives full access to everything</li>
              <li><strong>Free card</strong> - if you live in Elmdale or Thornbury (we have a sharing agreement with these communities)</li>
            </ul>
          </div>
        ),
      },
      {
        question: 'How do I replace a lost library card?',
        quickAnswer: '$2 fee. Bring photo ID to the desk.',
        answer: (
          <div className="space-y-3">
            <p className="font-medium">Steps:</p>
            <ol className="list-decimal list-inside space-y-1 ml-2">
              <li>Come to the circulation desk</li>
              <li>Bring your photo ID</li>
              <li>Pay the $2 replacement fee</li>
            </ol>
            <p className="mt-4 p-3 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg text-sm">
              <strong>Tip:</strong> You can use our mobile app as a digital library card while you wait!
            </p>
          </div>
        ),
      },
      {
        question: 'Can children get their own library card?',
        quickAnswer: 'Yes, any age! Under 14 needs parent signature.',
        answer: (
          <div className="space-y-3">
            <p><strong>Yes!</strong> Children of any age can have their own card.</p>
            <ul className="list-disc list-inside space-y-2 ml-2">
              <li><strong>Ages 0-13:</strong> Parent/guardian must sign the application</li>
              <li><strong>Ages 14-17:</strong> Can sign themselves, plus get extra digital resources</li>
            </ul>
          </div>
        ),
      },
      {
        question: 'How do I update my contact information?',
        quickAnswer: 'Email/phone: update online. Address: visit in person.',
        answer: (
          <div className="space-y-3">
            <p className="font-medium">What you can update online:</p>
            <ul className="list-disc list-inside space-y-1 ml-2">
              <li>Email address</li>
              <li>Phone number</li>
            </ul>
            <p className="font-medium mt-4">What requires an in-person visit:</p>
            <ul className="list-disc list-inside space-y-1 ml-2">
              <li>Home address (bring proof of new address)</li>
            </ul>
            <p className="mt-4 text-sm">Or call us: <a href="tel:5551234567" className="text-lsc-orange hover:underline font-medium">(555) 123-4567</a></p>
          </div>
        ),
      },
    ],
  },
  {
    id: 'borrowing',
    title: 'Borrowing & Returns',
    icon: <BookOpen className="w-5 h-5" />,
    description: 'Loan periods, renewals, and returning items',
    items: [
      {
        question: 'What are the loan periods?',
        quickAnswer: 'Books: 3 weeks. DVDs: 1 week. Magazines: 2 weeks.',
        answer: (
          <div className="space-y-2">
            <div className="grid grid-cols-2 gap-2 text-sm">
              <div className="p-2 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg">
                <span className="font-medium">Books & Audiobooks</span>
                <span className="block text-lsc-orange font-bold">3 weeks</span>
              </div>
              <div className="p-2 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg">
                <span className="font-medium">DVDs & Blu-rays</span>
                <span className="block text-lsc-orange font-bold">1 week</span>
              </div>
              <div className="p-2 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg">
                <span className="font-medium">Magazines</span>
                <span className="block text-lsc-orange font-bold">2 weeks</span>
              </div>
              <div className="p-2 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg">
                <span className="font-medium">New Releases</span>
                <span className="block text-lsc-orange font-bold">2 weeks (no renewal)</span>
              </div>
              <div className="p-2 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg">
                <span className="font-medium">Digital Items</span>
                <span className="block text-lsc-orange font-bold">2-3 weeks</span>
              </div>
              <div className="p-2 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg">
                <span className="font-medium">Museum Passes</span>
                <span className="block text-lsc-orange font-bold">1 week</span>
              </div>
            </div>
          </div>
        ),
      },
      {
        question: 'How do I renew items?',
        quickAnswer: 'Online, by phone, app, or in person. Up to 2 renewals.',
        answer: (
          <div className="space-y-3">
            <p className="font-medium">4 ways to renew:</p>
            <ol className="list-decimal list-inside space-y-1 ml-2">
              <li>Online through your account</li>
              <li>Call <a href="tel:5551234567" className="text-lsc-orange hover:underline">(555) 123-4567</a></li>
              <li>Use our mobile app</li>
              <li>Visit us in person</li>
            </ol>
            <p className="mt-4 p-3 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg text-sm">
              <strong>Limits:</strong> Up to 2 renewals per item, unless someone else has placed a hold on it.
            </p>
          </div>
        ),
      },
      {
        question: 'What happens if I return items late?',
        quickAnswer: 'No daily fines! But 30+ days late = replacement charge.',
        answer: (
          <div className="space-y-3">
            <p className="p-3 bg-green-100 dark:bg-green-900/30 rounded-lg text-green-800 dark:text-green-200">
              <strong>Good news:</strong> We don't charge daily overdue fines!
            </p>
            <p className="font-medium mt-3">What you need to know:</p>
            <ul className="list-disc list-inside space-y-1 ml-2">
              <li>Items <strong>30+ days late</strong> are marked "lost"</li>
              <li>You'll be charged the replacement cost</li>
              <li><strong>Return the item</strong> and the charge goes away</li>
              <li>A small processing fee may still apply</li>
            </ul>
          </div>
        ),
      },
      {
        question: 'Do you offer interlibrary loan?',
        quickAnswer: "Yes! Free for books, 1-2 weeks to arrive.",
        answer: (
          <div className="space-y-3">
            <p><strong>Yes!</strong> If we don't have it, we can get it from another library.</p>
            <ul className="list-disc list-inside space-y-2 ml-2">
              <li><strong>Wait time:</strong> Usually 1-2 weeks</li>
              <li><strong>Cost for books:</strong> Free</li>
              <li><strong>Cost for special items:</strong> Small fee may apply (academic journals, etc.)</li>
            </ul>
          </div>
        ),
      },
      {
        question: 'Can I return items to any branch?',
        quickAnswer: 'Yes! Return anywhere, we handle the rest.',
        answer: (
          <div className="space-y-3">
            <p><strong>Yes!</strong> Return items to whichever branch is convenient.</p>
            <ul className="list-disc list-inside space-y-1 ml-2">
              <li>Main branch items → can return to Elmdale</li>
              <li>Elmdale items → can return to Main branch</li>
            </ul>
            <p className="text-sm mt-3">We automatically transfer items back to their home location.</p>
          </div>
        ),
      },
      {
        question: 'How do I place a hold on an item?',
        quickAnswer: "Search catalog → click 'Place Hold' → we'll notify you.",
        answer: (
          <div className="space-y-3">
            <p className="font-medium">3 steps:</p>
            <ol className="list-decimal list-inside space-y-2 ml-2">
              <li>Search our <Link to="/catalog" className="text-lsc-orange hover:underline">catalog</Link> (website or app)</li>
              <li>Click <strong>"Place Hold"</strong></li>
              <li>We'll email or text you when it's ready</li>
            </ol>
            <p className="mt-4 p-3 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg text-sm">
              <strong>Pickup window:</strong> 7 days from when we notify you
            </p>
          </div>
        ),
      },
      {
        question: 'What is the Book Drop?',
        quickAnswer: '24/7 return slot outside both branches.',
        answer: (
          <div className="space-y-3">
            <p>A slot where you can return items <strong>any time, day or night</strong>.</p>
            <ul className="list-disc list-inside space-y-2 ml-2">
              <li><strong>Main branch:</strong> To the right of the front entrance</li>
              <li><strong>Elmdale branch:</strong> Near the parking lot entrance</li>
            </ul>
            <p className="text-sm mt-3">Items returned after hours are checked in the next business day.</p>
          </div>
        ),
      },
    ],
  },
  {
    id: 'digital',
    title: 'Digital Resources',
    icon: <Smartphone className="w-5 h-5" />,
    description: 'eBooks, audiobooks, and online databases',
    items: [
      {
        question: 'How do I access eBooks and audiobooks?',
        quickAnswer: 'Use Hoopla (instant borrowing) or browse Project Gutenberg for free classics.',
        answer: (
          <div className="space-y-3">
            <p className="font-medium">Two great options:</p>
            <ol className="list-decimal list-inside space-y-2 ml-2">
              <li>Download the <strong>Hoopla</strong> app (free) - newer titles, audiobooks, movies, music</li>
              <li>Visit <strong>Project Gutenberg</strong> - 70,000+ free classic eBooks, no account needed</li>
              <li>Browse our <strong>Indie Author</strong> catalog - staff-vetted independent writers</li>
            </ol>
            <p className="mt-4 p-3 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg text-sm">
              <strong>Hoopla limit:</strong> Up to 10 items per month, always available instantly
            </p>
          </div>
        ),
      },
      {
        question: 'What digital resources are available?',
        quickAnswer: 'eBooks, movies, courses, languages, research databases, and more.',
        answer: (
          <div className="space-y-3">
            <div className="grid gap-2 text-sm">
              <div className="p-2 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg">
                <strong>Hoopla</strong> - eBooks, audiobooks, movies, music, comics
              </div>
              <div className="p-2 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg">
                <strong>Project Gutenberg</strong> - 70,000+ free classic eBooks
              </div>
              <div className="p-2 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg">
                <strong>Indie Authors</strong> - Staff-vetted independent writers
              </div>
              <div className="p-2 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg">
                <strong>LinkedIn Learning</strong> - Professional courses
              </div>
              <div className="p-2 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg">
                <strong>Mango Languages</strong> - Learn 70+ languages
              </div>
              <div className="p-2 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg">
                <strong>Consumer Reports</strong> - Product reviews
              </div>
              <div className="p-2 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg">
                <strong>Ancestry Library Edition</strong> - Genealogy (in-library only)
              </div>
            </div>
            <p className="text-sm mt-3">See the full list on our <Link to="/digital" className="text-lsc-orange hover:underline">Digital Resources page</Link>.</p>
          </div>
        ),
      },
      {
        question: 'Can I use digital resources from home?',
        quickAnswer: 'Most yes! Some (like Ancestry) are in-library only.',
        answer: (
          <div className="space-y-3">
            <p><strong>Most resources:</strong> Yes, use them anywhere with your library card.</p>
            <p className="font-medium mt-3">In-library only:</p>
            <ul className="list-disc list-inside space-y-1 ml-2">
              <li>Ancestry Library Edition</li>
              <li>Some specialized research databases</li>
            </ul>
            <p className="text-sm mt-3">(These have licensing rules that require in-person use.)</p>
          </div>
        ),
      },
      {
        question: "Why can't I find a specific eBook?",
        quickAnswer: "Digital licensing is limited. You can request we buy it or join the waitlist.",
        answer: (
          <div className="space-y-3">
            <p className="font-medium">Common reasons:</p>
            <ul className="list-disc list-inside space-y-2 ml-2">
              <li><strong>Publisher didn't make it available</strong> to libraries</li>
              <li><strong>There's a waitlist</strong> - you can place a hold</li>
              <li><strong>We don't own it yet</strong> - you can request a purchase</li>
            </ul>
            <p className="mt-4 text-sm">Digital books work differently than physical ones. Publishers often limit how many copies libraries can lend.</p>
          </div>
        ),
      },
      {
        question: 'How do I download eBooks to my e-reader?',
        quickAnswer: 'Hoopla: send to Kindle or download ePub. Gutenberg: download any format directly.',
        answer: (
          <div className="space-y-3">
            <p className="font-medium">From Hoopla:</p>
            <ol className="list-decimal list-inside space-y-1 ml-2">
              <li>Find book in Hoopla app</li>
              <li>Borrow and download for offline reading</li>
              <li>Returns automatically when lending period ends</li>
            </ol>
            <p className="font-medium mt-4">From Project Gutenberg:</p>
            <ol className="list-decimal list-inside space-y-1 ml-2">
              <li>Find book on gutenberg.org</li>
              <li>Download EPUB (most e-readers) or Kindle format</li>
              <li>Transfer to your device - it's yours to keep forever</li>
            </ol>
            <p className="mt-4 p-3 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg text-sm">
              <strong>Need help?</strong> We offer free one-on-one tutorials!
            </p>
          </div>
        ),
      },
    ],
  },
  {
    id: 'programs',
    title: 'Programs & Events',
    icon: <Calendar className="w-5 h-5" />,
    description: 'Story times, workshops, and community events',
    items: [
      {
        question: 'How do I register for programs?',
        quickAnswer: 'Most: register online. Some (like Story Time): just show up.',
        answer: (
          <div className="space-y-3">
            <p className="font-medium">Two types of programs:</p>
            <ul className="list-disc list-inside space-y-2 ml-2">
              <li><strong>Registration required:</strong> Sign up on our <Link to="/events" className="text-lsc-orange hover:underline">Events page</Link></li>
              <li><strong>Drop-in:</strong> Just show up! (Story Time, etc.)</li>
            </ul>
            <p className="mt-4 p-3 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg text-sm">
              <strong>Tip:</strong> Programs fill up fast! Register as soon as registration opens.
            </p>
          </div>
        ),
      },
      {
        question: 'Are your programs free?',
        quickAnswer: 'Most are free! Special workshops may have a small fee.',
        answer: (
          <div className="space-y-3">
            <p><strong>Most programs:</strong> Completely free</p>
            <p className="font-medium mt-3">Some programs have a small fee:</p>
            <ul className="list-disc list-inside space-y-1 ml-2">
              <li>Workshops with craft materials</li>
              <li>Events with visiting experts</li>
            </ul>
            <p className="text-sm mt-3">Any fee is always listed in the program description before you register.</p>
          </div>
        ),
      },
      {
        question: 'Do you have programs for children?',
        quickAnswer: 'Yes! Baby, toddler, preschool, and school-age programs.',
        answer: (
          <div className="space-y-3">
            <p><strong>Yes!</strong> Programs for every age:</p>
            <div className="grid gap-2 text-sm mt-2">
              <div className="p-2 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg">
                <strong>Baby Bounce</strong> - Ages 0-18 months
              </div>
              <div className="p-2 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg">
                <strong>Toddler Time</strong> - Ages 18 months - 3 years
              </div>
              <div className="p-2 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg">
                <strong>Preschool Story Time</strong> - Ages 3-5 years
              </div>
              <div className="p-2 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg">
                <strong>Kids' Crafternoons</strong> - School-age
              </div>
              <div className="p-2 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg">
                <strong>Summer Reading Club</strong> - All ages
              </div>
            </div>
            <p className="text-sm mt-3">Check our <Link to="/events" className="text-lsc-orange hover:underline">Events page</Link> for the current schedule.</p>
          </div>
        ),
      },
      {
        question: 'Do you offer programs for adults?',
        quickAnswer: 'Yes! Book clubs, tech help, crafts, author visits, and more.',
        answer: (
          <div className="space-y-3">
            <p><strong>Yes!</strong> Popular adult programs include:</p>
            <ul className="list-disc list-inside space-y-1 ml-2">
              <li>Book clubs</li>
              <li>Tech help sessions</li>
              <li>Craft workshops</li>
              <li>Author visits</li>
              <li>Genealogy assistance</li>
              <li>Job search help</li>
            </ul>
            <p className="mt-4 p-3 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg text-sm">
              <strong>Popular:</strong> Tech Tuesday - learn about smartphones and computers
            </p>
          </div>
        ),
      },
      {
        question: 'Can I suggest a program topic?',
        quickAnswer: 'Yes! Tell us through the Contact page or ask staff.',
        answer: (
          <div className="space-y-3">
            <p><strong>We love suggestions!</strong></p>
            <p className="font-medium mt-3">How to suggest:</p>
            <ul className="list-disc list-inside space-y-1 ml-2">
              <li>Submit an idea on our <Link to="/contact" className="text-lsc-orange hover:underline">Contact page</Link></li>
              <li>Talk to any staff member</li>
            </ul>
            <p className="text-sm mt-3">We plan programming based on what the community wants!</p>
          </div>
        ),
      },
    ],
  },
  {
    id: 'facilities',
    title: 'Facilities & Services',
    icon: <Building className="w-5 h-5" />,
    description: 'Meeting rooms, study spaces, and equipment',
    items: [
      {
        question: 'How do I book a meeting room?',
        quickAnswer: 'Online or call. Free for nonprofits, $25/hr for private events.',
        answer: (
          <div className="space-y-3">
            <p className="font-medium">How to book:</p>
            <ul className="list-disc list-inside space-y-1 ml-2">
              <li>Online through our <Link to="/events" className="text-lsc-orange hover:underline">Events page</Link></li>
              <li>Call <a href="tel:5551234567" className="text-lsc-orange hover:underline">(555) 123-4567</a></li>
            </ul>
            <p className="font-medium mt-4">Cost:</p>
            <ul className="list-disc list-inside space-y-1 ml-2">
              <li><strong>Non-profit groups:</strong> Free</li>
              <li><strong>Private events:</strong> $25/hour</li>
            </ul>
            <p className="text-sm mt-3">Booking opens 30 days in advance.</p>
          </div>
        ),
      },
      {
        question: 'What is the WiFi password?',
        quickAnswer: 'LSC-Library-Guest = no password. LSC-Library-Plus = your card number.',
        answer: (
          <div className="space-y-3">
            <div className="grid gap-2 text-sm">
              <div className="p-3 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg">
                <p className="font-medium">Network: LSC-Library-Guest</p>
                <p className="text-lsc-orange font-bold">No password needed</p>
              </div>
              <div className="p-3 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg">
                <p className="font-medium">Network: LSC-Library-Plus (faster)</p>
                <p className="text-lsc-orange font-bold">Password: Your library card number</p>
              </div>
            </div>
            <p className="text-sm mt-3">Free WiFi during all open hours.</p>
          </div>
        ),
      },
      {
        question: 'Do you have computers available?',
        quickAnswer: 'Yes! 12 at Main, 6 at Elmdale. Up to 2-hour sessions.',
        answer: (
          <div className="space-y-3">
            <p><strong>Yes!</strong></p>
            <ul className="list-disc list-inside space-y-2 ml-2">
              <li><strong>Main branch:</strong> 12 computers</li>
              <li><strong>Elmdale:</strong> 6 computers</li>
              <li><strong>Session length:</strong> Up to 2 hours</li>
              <li><strong>High-demand periods:</strong> Sessions may be shortened so everyone gets a turn</li>
              <li><strong>Extensions:</strong> Available if no one is waiting</li>
            </ul>
            <p className="text-sm mt-3">We also have laptops you can use inside the library.</p>
          </div>
        ),
      },
      {
        question: 'Can I print, scan, or make copies?',
        quickAnswer: 'Yes! B&W: 10¢. Color: 25¢. Scanning: Free.',
        answer: (
          <div className="space-y-3">
            <div className="grid gap-2 text-sm">
              <div className="p-2 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg flex justify-between">
                <span>Black & white printing/copying</span>
                <span className="font-bold">$0.10/page</span>
              </div>
              <div className="p-2 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg flex justify-between">
                <span>Color printing/copying</span>
                <span className="font-bold">$0.25/page</span>
              </div>
              <div className="p-2 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg flex justify-between">
                <span>Scanning</span>
                <span className="font-bold text-green-600 dark:text-green-400">Free</span>
              </div>
            </div>
            <p className="mt-4 p-3 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg text-sm">
              <strong>Print from your phone/laptop:</strong> Email your document to <a href="mailto:print@littleschitt.com" className="text-lsc-orange hover:underline">print@littleschitt.com</a>
            </p>
          </div>
        ),
      },
      {
        question: 'Do you have study rooms?',
        quickAnswer: '4 rooms at Main. Book up to 2 hours. Fits 4-8 people.',
        answer: (
          <div className="space-y-3">
            <p><strong>Main branch has 4 study rooms:</strong></p>
            <ul className="list-disc list-inside space-y-1 ml-2">
              <li>2 rooms fit <strong>4 people</strong></li>
              <li>2 rooms fit <strong>8 people</strong></li>
            </ul>
            <p className="font-medium mt-4">Booking:</p>
            <ul className="list-disc list-inside space-y-1 ml-2">
              <li>Up to 2 hours at a time</li>
              <li>Book online or at the circulation desk</li>
            </ul>
          </div>
        ),
      },
      {
        question: 'What equipment can I borrow?',
        quickAnswer: 'WiFi hotspots, e-readers, games, tools, museum passes, and more!',
        answer: (
          <div className="space-y-3">
            <p>Our <strong>Library of Things</strong> includes:</p>
            <div className="grid grid-cols-2 gap-2 text-sm mt-2">
              <div className="p-2 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg">Portable WiFi hotspots</div>
              <div className="p-2 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg">E-readers</div>
              <div className="p-2 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg">Board games</div>
              <div className="p-2 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg">Lawn games</div>
              <div className="p-2 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg">Tools</div>
              <div className="p-2 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg">Baking pans</div>
              <div className="p-2 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg">Museum passes</div>
              <div className="p-2 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg">Fishing rods</div>
              <div className="p-2 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg">Telescopes</div>
              <div className="p-2 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg">And more!</div>
            </div>
            <p className="text-sm mt-3">Check our <Link to="/catalog" className="text-lsc-orange hover:underline">catalog</Link> for the full list.</p>
          </div>
        ),
      },
      {
        question: 'What is the Makerspace?',
        quickAnswer: 'Creative workshop with 3D printers, laser cutters, sewing machines. Free!',
        answer: (
          <div className="space-y-3">
            <p>A creative workshop where you can make things!</p>
            <p className="font-medium mt-3">Equipment available:</p>
            <ul className="list-disc list-inside space-y-1 ml-2">
              <li>3D printers</li>
              <li>Laser cutters</li>
              <li>Sewing machines</li>
              <li>Cricut machines</li>
              <li>And more!</li>
            </ul>
            <div className="mt-4 p-3 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg text-sm space-y-1">
              <p><strong>Cost:</strong> Free with your library card</p>
              <p><strong>Orientations:</strong> Every Saturday at 10 AM</p>
            </div>
            <p className="text-sm mt-3">Learn more on our <Link to="/makerspace" className="text-lsc-orange hover:underline">Makerspace page</Link>.</p>
          </div>
        ),
      },
      {
        question: 'Do I need training to use Makerspace equipment?',
        quickAnswer: 'Some equipment requires a free orientation. 3D printers and laser cutters need certification.',
        answer: (
          <div className="space-y-3">
            <p>Certain pieces of equipment require a brief free orientation before you can use them independently.</p>
            <p className="font-medium mt-4">Certification required:</p>
            <ul className="list-disc list-inside space-y-2 ml-2">
              <li><strong>3D printers</strong> – orientation covering file prep and machine setup</li>
              <li><strong>Laser cutters</strong> – safety and software training</li>
              <li><strong>Cricut & vinyl cutters</strong> – software walkthrough</li>
            </ul>
            <p className="font-medium mt-4">No certification needed:</p>
            <ul className="list-disc list-inside space-y-1 ml-2">
              <li>Sewing machines</li>
              <li>General craft tools</li>
            </ul>
            <div className="mt-4 p-3 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg text-sm space-y-1">
              <p><strong>Free orientations:</strong> Every Saturday at 10 AM</p>
              <p><strong>Private sessions:</strong> Book at the Makerspace desk</p>
              <p><strong>Certification validity:</strong> One year from completion</p>
            </div>
          </div>
        ),
      },
      {
        question: 'How do I submit a 3D printing job?',
        quickAnswer: 'Bring your file on a USB drive or email it. Staff queue it for you and notify you when ready.',
        answer: (
          <div className="space-y-3">
            <p className="font-medium">Accepted file formats:</p>
            <ul className="list-disc list-inside space-y-1 ml-2">
              <li><strong>STL</strong> – most common, recommended</li>
              <li><strong>OBJ</strong></li>
              <li><strong>GCODE</strong> – if you've already sliced your model</li>
            </ul>
            <p className="font-medium mt-4">How to submit:</p>
            <ol className="list-decimal list-inside space-y-2 ml-2">
              <li>Bring your file on a USB drive, or email it to <a href="mailto:makerspace@littleschitt.com" className="text-lsc-orange hover:underline">makerspace@littleschitt.com</a></li>
              <li>Staff review your file and add it to the print queue</li>
              <li>You'll be notified when your print is ready for pickup</li>
            </ol>
            <p className="font-medium mt-4">Good to know:</p>
            <ul className="list-disc list-inside space-y-1 ml-2">
              <li>Large or complex prints may take several hours</li>
              <li>Filament is provided — you don't need to supply your own</li>
              <li>A small material fee may apply for large prints</li>
              <li>You must be 3D printer certified to submit jobs</li>
            </ul>
          </div>
        ),
      },
      {
        question: 'Can I eat or drink in the library?',
        quickAnswer: 'Covered drinks OK everywhere. Food OK in designated areas only.',
        answer: (
          <div className="space-y-3">
            <p className="font-medium">Drinks:</p>
            <ul className="list-disc list-inside space-y-1 ml-2">
              <li><strong>Covered drinks</strong> (water bottles, travel mugs) - allowed everywhere</li>
              <li><strong>Open drinks</strong> - only in the café area</li>
            </ul>
            <p className="font-medium mt-4">Food:</p>
            <ul className="list-disc list-inside space-y-1 ml-2">
              <li><strong>Café area</strong> - food is welcome</li>
              <li><strong>Study rooms</strong> - snacks allowed</li>
              <li><strong>Main library floor</strong> - no food please</li>
            </ul>
            <p className="mt-4 p-3 bg-blue-100 dark:bg-blue-900/30 rounded-lg text-blue-800 dark:text-blue-200 text-sm">
              <strong>Medical needs:</strong> If you need to eat for medical reasons (diabetes, etc.), please do so! Your health comes first. Let staff know if you need a quiet spot.
            </p>
          </div>
        ),
      },
      {
        question: 'Can I stay at the library all day?',
        quickAnswer: 'Yes! Stay as long as you like during open hours. No purchase required.',
        answer: (
          <div className="space-y-3">
            <p><strong>Yes!</strong> You're welcome to stay for the entire day.</p>
            <ul className="list-disc list-inside space-y-2 ml-2">
              <li><strong>No purchase required</strong> - this isn't a coffee shop</li>
              <li><strong>No judgment</strong> - whether you're job hunting, studying, or just need a warm place</li>
              <li><strong>Free WiFi</strong> all day</li>
              <li><strong>Washrooms</strong> always available</li>
            </ul>
            <p className="font-medium mt-4">We just ask that you:</p>
            <ul className="list-disc list-inside space-y-1 ml-2">
              <li>Keep noise to a reasonable level</li>
              <li>Leave spaces tidy for others</li>
              <li>Follow our <Link to="/contact" className="text-lsc-orange hover:underline">code of conduct</Link></li>
            </ul>
          </div>
        ),
      },
      {
        question: 'Do you have phone charging stations?',
        quickAnswer: 'Yes! Charging stations near computers. Cables available to borrow.',
        answer: (
          <div className="space-y-3">
            <p><strong>Yes!</strong> We know how important it is to stay connected.</p>
            <p className="font-medium mt-4">Charging options:</p>
            <ul className="list-disc list-inside space-y-2 ml-2">
              <li><strong>Charging stations</strong> - near the computer area (USB and outlets)</li>
              <li><strong>Charging cables</strong> - borrow at the desk (iPhone, Android, USB-C)</li>
              <li><strong>Portable chargers</strong> - available to borrow with your library card</li>
              <li><strong>Outlets throughout</strong> - feel free to use any open outlet</li>
            </ul>
            <p className="mt-4 text-sm">Leave your phone to charge while you browse - we have lockers available for valuables.</p>
          </div>
        ),
      },
      {
        question: 'Do you have gender-neutral washrooms?',
        quickAnswer: 'Yes! Single-stall gender-neutral washrooms on both floors.',
        answer: (
          <div className="space-y-3">
            <p><strong>Yes!</strong></p>
            <p className="font-medium mt-3">Locations:</p>
            <ul className="list-disc list-inside space-y-2 ml-2">
              <li><strong>Main floor</strong> - near the elevator</li>
              <li><strong>Second floor</strong> - near the study rooms</li>
              <li><strong>Elmdale branch</strong> - near the entrance</li>
            </ul>
            <p className="mt-4 text-sm">All are single-stall, fully private, and wheelchair accessible.</p>
          </div>
        ),
      },
      {
        question: 'Is there a space for nursing or feeding babies?',
        quickAnswer: 'Yes! Nursing welcome anywhere. Private room also available.',
        answer: (
          <div className="space-y-3">
            <p><strong>You are welcome to nurse or bottle-feed anywhere in the library.</strong></p>
            <p className="font-medium mt-4">If you prefer privacy:</p>
            <ul className="list-disc list-inside space-y-2 ml-2">
              <li><strong>Family room</strong> - near the children's area</li>
              <li>Comfortable seating</li>
              <li>Outlet for pumping</li>
              <li>Changing table</li>
              <li>Lockable door</li>
            </ul>
            <p className="mt-4 text-sm">No need to book - just ask at the children's desk if someone is using it.</p>
          </div>
        ),
      },
      {
        question: 'Can I bring a stroller?',
        quickAnswer: 'Yes! Stroller-friendly aisles. Parking area near children\'s section.',
        answer: (
          <div className="space-y-3">
            <p><strong>Yes!</strong> The library is stroller-friendly.</p>
            <ul className="list-disc list-inside space-y-2 ml-2">
              <li><strong>Wide aisles</strong> throughout the library</li>
              <li><strong>Automatic doors</strong> at entrance</li>
              <li><strong>Elevator</strong> to second floor</li>
              <li><strong>Stroller parking</strong> near the children's area</li>
            </ul>
            <p className="mt-4 p-3 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg text-sm">
              <strong>Tip:</strong> Story Time can get busy! Arrive early for the best stroller parking spots.
            </p>
          </div>
        ),
      },
    ],
  },
  {
    id: 'accessibility',
    title: 'Accessibility',
    icon: <Accessibility className="w-5 h-5" />,
    description: 'Services for patrons with disabilities',
    items: [
      {
        question: 'Is the library wheelchair accessible?',
        quickAnswer: 'Yes! Both branches have automatic doors, accessible washrooms, and elevators.',
        answer: (
          <div className="space-y-3">
            <p><strong>Yes!</strong> Both branches are fully wheelchair accessible.</p>
            <ul className="list-disc list-inside space-y-1 ml-2">
              <li>Automatic doors at entrances</li>
              <li>Accessible washrooms</li>
              <li>Elevator at main branch</li>
              <li>Accessible parking spots near entrance</li>
              <li>Barrier-free paths throughout</li>
            </ul>
          </div>
        ),
      },
      {
        question: 'Do you have materials for people with visual impairments?',
        quickAnswer: 'Yes! Large print, audiobooks, DAISY, BARD service, screen readers.',
        answer: (
          <div className="space-y-3">
            <p><strong>Yes!</strong> We offer:</p>
            <ul className="list-disc list-inside space-y-2 ml-2">
              <li><strong>Large print books</strong></li>
              <li><strong>Audiobooks</strong></li>
              <li><strong>DAISY format materials</strong></li>
              <li><strong>Magnifying glasses</strong> (for in-library use)</li>
              <li><strong>BARD service</strong> - free access to thousands of audiobooks</li>
              <li><strong>Screen readers</strong> on select computers</li>
            </ul>
          </div>
        ),
      },
      {
        question: 'Can I get help using library services?',
        quickAnswer: 'Yes! One-on-one help, item retrieval, recommendations. Just ask!',
        answer: (
          <div className="space-y-3">
            <p><strong>Our staff is always happy to help!</strong></p>
            <p className="font-medium mt-3">We can:</p>
            <ul className="list-disc list-inside space-y-1 ml-2">
              <li>Provide one-on-one technology help</li>
              <li>Retrieve items from shelves for you</li>
              <li>Help you find your next great read</li>
              <li>Assist with any library service</li>
            </ul>
            <p className="text-sm mt-3">Just ask at the desk, or call ahead: <a href="tel:5551234567" className="text-lsc-orange hover:underline">(555) 123-4567</a></p>
          </div>
        ),
      },
      {
        question: 'Do you offer home delivery?',
        quickAnswer: 'Yes! Free "Books by Mail" if you\'re homebound.',
        answer: (
          <div className="space-y-3">
            <p><strong>Yes!</strong> Our <strong>Books by Mail</strong> service is free.</p>
            <p className="font-medium mt-3">Who qualifies:</p>
            <ul className="list-disc list-inside space-y-1 ml-2">
              <li>Anyone who is homebound due to illness</li>
              <li>People with disabilities</li>
              <li>Seniors who have difficulty traveling</li>
            </ul>
            <p className="mt-4 p-3 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg text-sm">
              <strong>To register:</strong> Call <a href="tel:5551234567" className="text-lsc-orange hover:underline">(555) 123-4567</a>
            </p>
          </div>
        ),
      },
      {
        question: 'Are service animals allowed?',
        quickAnswer: 'Yes! Trained service animals are always welcome.',
        answer: (
          <div className="space-y-3">
            <p><strong>Trained service animals are always welcome.</strong></p>
            <p className="font-medium mt-3">We ask that:</p>
            <ul className="list-disc list-inside space-y-1 ml-2">
              <li>The animal stays under control</li>
              <li>The animal is on a leash or harness</li>
            </ul>
            <p className="mt-4 p-3 bg-yellow-100 dark:bg-yellow-900/30 rounded-lg text-yellow-800 dark:text-yellow-200 text-sm">
              <strong>Note:</strong> Emotional support animals that are not trained service animals are not permitted.
            </p>
          </div>
        ),
      },
      {
        question: 'Do you have quiet spaces or sensory-friendly times?',
        quickAnswer: 'Yes! Quiet Reading Room always available. Sensory-friendly hours: Tues/Thurs 9-11 AM.',
        answer: (
          <div className="space-y-3">
            <p className="p-3 bg-blue-100 dark:bg-blue-900/30 rounded-lg text-blue-800 dark:text-blue-200">
              <strong>We understand that libraries can be overwhelming.</strong> We have options for those who need a calmer environment.
            </p>
            <p className="font-medium mt-4">Quiet spaces:</p>
            <ul className="list-disc list-inside space-y-2 ml-2">
              <li><strong>Quiet Reading Room</strong> - always available, no talking/phones</li>
              <li><strong>Study rooms</strong> - can be booked for private, quiet work</li>
              <li><strong>Second floor</strong> - generally quieter than main floor</li>
            </ul>
            <p className="font-medium mt-4">Sensory-friendly hours:</p>
            <ul className="list-disc list-inside space-y-2 ml-2">
              <li><strong>Tuesday & Thursday, 9-11 AM</strong></li>
              <li>Reduced lighting in some areas</li>
              <li>No overhead announcements</li>
              <li>Quieter atmosphere throughout</li>
              <li>Fewer scheduled programs during this time</li>
            </ul>
            <p className="font-medium mt-4">We also offer:</p>
            <ul className="list-disc list-inside space-y-1 ml-2">
              <li>Noise-canceling headphones to borrow (ask at desk)</li>
              <li>Fidget tools available</li>
              <li>A sensory break space near the children's area</li>
            </ul>
          </div>
        ),
      },
      {
        question: 'Do you have resources for people with reading disabilities?',
        quickAnswer: 'Yes! Dyslexia-friendly books, text-to-speech, audiobooks, and more.',
        answer: (
          <div className="space-y-3">
            <p><strong>Yes!</strong> Reading should be accessible to everyone.</p>
            <p className="font-medium mt-4">Available resources:</p>
            <ul className="list-disc list-inside space-y-2 ml-2">
              <li><strong>Dyslexia-friendly books</strong> - special fonts, spacing, and paper color</li>
              <li><strong>Audiobooks</strong> - physical CDs and digital through Hoopla</li>
              <li><strong>Text-to-speech software</strong> - on select computers</li>
              <li><strong>Reading guides/rulers</strong> - to borrow or keep</li>
              <li><strong>Large print books</strong> - easier on the eyes</li>
              <li><strong>Bookshare access</strong> - for people with documented disabilities</li>
            </ul>
            <p className="font-medium mt-4">Technology help:</p>
            <ul className="list-disc list-inside space-y-1 ml-2">
              <li>Staff can help set up text-to-speech on your device</li>
              <li>We offer one-on-one tech sessions</li>
              <li>Tutorials on using audiobook apps</li>
            </ul>
            <p className="mt-4 p-3 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg text-sm">
              <strong>Ask us!</strong> Staff can help you find the right format for your needs.
            </p>
          </div>
        ),
      },
    ],
  },
  {
    id: 'welcome',
    title: 'Welcome & Inclusion',
    icon: <Heart className="w-5 h-5" />,
    description: 'Language services, newcomer resources, safety, and privacy',
    items: [
      {
        question: 'Do you have services for non-English speakers?',
        quickAnswer: 'Yes! Multilingual materials, translation help, and ESL resources.',
        answer: (
          <div className="space-y-3">
            <p><strong>Yes!</strong> The library serves everyone, regardless of language.</p>
            <p className="font-medium mt-4">Materials in other languages:</p>
            <ul className="list-disc list-inside space-y-1 ml-2">
              <li>Books in French, Spanish, Mandarin, Arabic, and more</li>
              <li>Multilingual children's books</li>
              <li>International newspapers and magazines</li>
              <li>Foreign language films on DVD and Hoopla</li>
            </ul>
            <p className="font-medium mt-4">Language learning:</p>
            <ul className="list-disc list-inside space-y-1 ml-2">
              <li><strong>Mango Languages</strong> - free app with 70+ languages</li>
              <li>ESL (English as a Second Language) materials</li>
              <li>Citizenship test prep materials</li>
            </ul>
            <p className="font-medium mt-4">Communication help:</p>
            <ul className="list-disc list-inside space-y-2 ml-2">
              <li>Staff can use translation apps to assist you</li>
              <li>Picture-based communication cards available</li>
              <li>Written instructions available in multiple languages</li>
            </ul>
          </div>
        ),
      },
      {
        question: 'I\'m new to North of Somewhere. What resources do you have?',
        quickAnswer: 'Settlement help, citizenship prep, language learning, and community connections.',
        answer: (
          <div className="space-y-3">
            <p className="p-3 bg-green-100 dark:bg-green-900/30 rounded-lg text-green-800 dark:text-green-200">
              <strong>Welcome to North of Somewhere!</strong> The library is here to help you settle in.
            </p>
            <p className="font-medium mt-4">Settlement resources:</p>
            <ul className="list-disc list-inside space-y-2 ml-2">
              <li><strong>Newcomer welcome kits</strong> - free at the circulation desk</li>
              <li><strong>Settlement agency referrals</strong> - we can connect you with local services</li>
              <li><strong>Help with forms</strong> - staff can assist with government paperwork</li>
              <li><strong>Job search help</strong> - resume writing, interview prep</li>
            </ul>
            <p className="font-medium mt-4">Citizenship preparation:</p>
            <ul className="list-disc list-inside space-y-1 ml-2">
              <li>Citizenship test study guides</li>
              <li>Canadian history and culture materials</li>
              <li>Practice tests online</li>
            </ul>
            <p className="font-medium mt-4">Connect with community:</p>
            <ul className="list-disc list-inside space-y-1 ml-2">
              <li>Conversation circles (practice English)</li>
              <li>Cultural programs and events</li>
              <li>Community bulletin board with local services</li>
            </ul>
            <p className="mt-4 text-sm">
              Visit our <Link to="/community" className="text-lsc-orange hover:underline">Community Resources page</Link> for more information.
            </p>
          </div>
        ),
      },
      {
        question: 'Is the library a safe space?',
        quickAnswer: 'Yes! We welcome everyone regardless of identity. Private spaces available.',
        answer: (
          <div className="space-y-3">
            <p className="p-3 bg-purple-100 dark:bg-purple-900/30 rounded-lg text-purple-800 dark:text-purple-200">
              <strong>The library is a safe, welcoming space for everyone.</strong>
            </p>
            <p className="font-medium mt-4">We welcome you regardless of:</p>
            <ul className="list-disc list-inside space-y-1 ml-2">
              <li>Race, ethnicity, or national origin</li>
              <li>Gender identity or expression</li>
              <li>Sexual orientation</li>
              <li>Religion or beliefs</li>
              <li>Disability</li>
              <li>Housing status</li>
              <li>Immigration status</li>
            </ul>
            <p className="font-medium mt-4">Safe space features:</p>
            <ul className="list-disc list-inside space-y-2 ml-2">
              <li><strong>Gender-neutral washrooms</strong> available</li>
              <li><strong>Chosen name policy</strong> - we'll use your chosen name on your card</li>
              <li><strong>Private rooms</strong> - for confidential conversations or calls</li>
              <li><strong>Staff training</strong> - all staff trained in inclusivity</li>
            </ul>
            <p className="font-medium mt-4">If you feel unsafe:</p>
            <ul className="list-disc list-inside space-y-1 ml-2">
              <li>Tell any staff member immediately</li>
              <li>We have a zero-tolerance policy for harassment</li>
              <li>Security is available during all open hours</li>
            </ul>
          </div>
        ),
      },
      {
        question: 'Is my library activity private?',
        quickAnswer: 'Yes! We protect your privacy. Browsing history is not tracked.',
        answer: (
          <div className="space-y-3">
            <p className="p-3 bg-green-100 dark:bg-green-900/30 rounded-lg text-green-800 dark:text-green-200">
              <strong>Your privacy is protected.</strong> What you read and browse is your business.
            </p>
            <p className="font-medium mt-4">What we protect:</p>
            <ul className="list-disc list-inside space-y-2 ml-2">
              <li><strong>Borrowing history</strong> - deleted after items returned (unless you opt in to keep it)</li>
              <li><strong>Computer browsing</strong> - automatically cleared after each session</li>
              <li><strong>Search history</strong> - not tracked or stored</li>
              <li><strong>Personal information</strong> - never sold or shared</li>
            </ul>
            <p className="font-medium mt-4">Your rights:</p>
            <ul className="list-disc list-inside space-y-1 ml-2">
              <li>You can request to see what data we have about you</li>
              <li>You can request deletion of your data</li>
              <li>We require a court order to share your information with anyone</li>
            </ul>
            <p className="mt-4 text-sm">
              Read our full <Link to="/privacy" className="text-lsc-orange hover:underline">Privacy Policy</Link> for details.
            </p>
          </div>
        ),
      },
    ],
  },
  {
    id: 'reading-programs',
    title: 'Reading Programs & Rewards',
    icon: <Trophy className="w-5 h-5" />,
    description: 'Reading challenges, badges, and the Read to Reduce program',
    items: [
      {
        question: 'What is the Read to Reduce program?',
        quickAnswer: 'Kids can reduce overdue fines by logging reading minutes!',
        answer: (
          <div className="space-y-3">
            <p className="p-3 bg-green-100 dark:bg-green-900/30 rounded-lg text-green-800 dark:text-green-200">
              <strong>Read to Reduce</strong> is our program that lets children reduce overdue fines by logging their reading time!
            </p>
            <p className="font-medium mt-4">How it works:</p>
            <ul className="list-disc list-inside space-y-2 ml-2">
              <li><strong>Log reading minutes</strong> in your account or the app</li>
              <li><strong>Earn credits</strong> that reduce any overdue fines</li>
              <li><strong>No limit</strong> on how much you can read!</li>
            </ul>
            <p className="font-medium mt-4">Who can participate:</p>
            <ul className="list-disc list-inside space-y-1 ml-2">
              <li>Children and teens with library cards</li>
              <li>Available year-round</li>
            </ul>
            <p className="mt-4 text-sm">
              Visit your <Link to="/account" className="text-lsc-orange hover:underline">Account page</Link> to start logging reading time.
            </p>
          </div>
        ),
      },
      {
        question: 'How do I log my reading time?',
        quickAnswer: 'Use the Reading Log in your account or the mobile app.',
        answer: (
          <div className="space-y-3">
            <p className="font-medium">3 ways to log reading:</p>
            <ol className="list-decimal list-inside space-y-2 ml-2">
              <li>Log in to your <Link to="/account" className="text-lsc-orange hover:underline">Account</Link> and go to Reading Log</li>
              <li>Use our mobile app</li>
              <li>Ask staff at the circulation desk</li>
            </ol>
            <p className="font-medium mt-4">What to log:</p>
            <ul className="list-disc list-inside space-y-1 ml-2">
              <li>Number of minutes read</li>
              <li>What you read (book title, optional)</li>
              <li>Date of reading session</li>
            </ul>
            <p className="mt-4 p-3 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg text-sm">
              <strong>Tip:</strong> Log your reading regularly to build up your streak!
            </p>
          </div>
        ),
      },
      {
        question: 'What are reading badges?',
        quickAnswer: 'Digital achievements you earn for reading milestones!',
        answer: (
          <div className="space-y-3">
            <p><strong>Reading badges</strong> are fun achievements you can earn by reaching reading goals!</p>
            <p className="font-medium mt-4">Examples of badges:</p>
            <div className="grid grid-cols-2 gap-2 text-sm mt-2">
              <div className="p-2 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg">
                <strong>Bookworm</strong> - Read for 100 minutes
              </div>
              <div className="p-2 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg">
                <strong>Dragon Slayer</strong> - Finish 5 books
              </div>
              <div className="p-2 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg">
                <strong>Reading Champion</strong> - 30-day streak
              </div>
              <div className="p-2 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg">
                <strong>Genre Explorer</strong> - Read from 5 genres
              </div>
            </div>
            <p className="text-sm mt-3">View your badges in your <Link to="/account" className="text-lsc-orange hover:underline">Account</Link> dashboard.</p>
          </div>
        ),
      },
      {
        question: 'What are reading streaks?',
        quickAnswer: 'Track how many days in a row you read!',
        answer: (
          <div className="space-y-3">
            <p><strong>Reading streaks</strong> track consecutive days of reading.</p>
            <p className="font-medium mt-4">Streak milestones:</p>
            <ul className="list-disc list-inside space-y-2 ml-2">
              <li><strong>3-day streak</strong> - Getting started!</li>
              <li><strong>7-day streak</strong> - One week strong!</li>
              <li><strong>30-day streak</strong> - Reading Champion badge</li>
            </ul>
            <p className="mt-4 p-3 bg-blue-100 dark:bg-blue-900/30 rounded-lg text-blue-800 dark:text-blue-200 text-sm">
              <strong>Keep your streak alive!</strong> Log at least a few minutes of reading each day to maintain your streak.
            </p>
          </div>
        ),
      },
      {
        question: 'What is Summer Reading?',
        quickAnswer: 'Annual reading challenge with prizes for all ages!',
        answer: (
          <div className="space-y-3">
            <p><strong>Summer Reading</strong> is our annual reading challenge running June through August.</p>
            <p className="font-medium mt-4">What you get:</p>
            <ul className="list-disc list-inside space-y-2 ml-2">
              <li><strong>Free registration</strong> - sign up online or in person</li>
              <li><strong>Reading goals</strong> - track your progress</li>
              <li><strong>Prizes</strong> - earn rewards for reaching milestones</li>
              <li><strong>Special events</strong> - programs just for participants</li>
            </ul>
            <p className="font-medium mt-4">Programs for:</p>
            <ul className="list-disc list-inside space-y-1 ml-2">
              <li>Kids (ages 0-12)</li>
              <li>Teens (ages 13-17)</li>
              <li>Adults</li>
            </ul>
            <p className="text-sm mt-3">Check our <Link to="/events" className="text-lsc-orange hover:underline">Events page</Link> for registration dates.</p>
          </div>
        ),
      },
      {
        question: 'What counts toward my reading log?',
        quickAnswer: 'Everything — physical books, eBooks, audiobooks, magazines, and more!',
        answer: (
          <div className="space-y-3">
            <p><strong>All types of reading count!</strong> We want to encourage reading in whatever form works for you.</p>
            <div className="grid gap-2 text-sm mt-2">
              <div className="p-2 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg">✓ <strong>Physical books</strong></div>
              <div className="p-2 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg">✓ <strong>eBooks</strong> – Hoopla, Indie Catalog, Project Gutenberg</div>
              <div className="p-2 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg">✓ <strong>Audiobooks</strong> – log your listening time</div>
              <div className="p-2 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg">✓ <strong>Magazines and newspapers</strong></div>
              <div className="p-2 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg">✓ <strong>Books from home</strong> or any source</div>
            </div>
            <p className="mt-4 p-3 bg-blue-100 dark:bg-blue-900/30 rounded-lg text-blue-800 dark:text-blue-200 text-sm">
              <strong>Honor system:</strong> We trust you to log your reading honestly. Even a few minutes a day adds up!
            </p>
          </div>
        ),
      },
      {
        question: 'What are Family Reading Challenges?',
        quickAnswer: 'School-partnered challenges for families with kids 3–18. Read together and earn prizes!',
        answer: (
          <div className="space-y-3">
            <p><strong>Family Reading Challenges</strong> are reading programs run in partnership with local schools for families with children ages 3–18.</p>
            <p className="font-medium mt-4">How it works:</p>
            <ol className="list-decimal list-inside space-y-2 ml-2">
              <li>Select your child's school on the Programs page</li>
              <li>Register with your family name and your child's age</li>
              <li>Read together and log reading minutes and books</li>
              <li>Track your family's progress toward the goal</li>
              <li>Earn prizes when you hit milestones!</li>
            </ol>
            <p className="font-medium mt-4">What's tracked:</p>
            <ul className="list-disc list-inside space-y-1 ml-2">
              <li>Total reading minutes toward the family goal</li>
              <li>Number of books completed</li>
              <li>Overall progress percentage</li>
            </ul>
            <p className="text-sm mt-3">Check the <Link to="/programs" className="text-lsc-orange hover:underline">Programs page</Link> for active challenges and school partnerships.</p>
          </div>
        ),
      },
    ],
  },
  {
    id: 'ai-tools',
    title: 'AI Tools & Assistants',
    icon: <Bot className="w-5 h-5" />,
    description: 'Ernie, book recommendations, and AI-powered library help',
    items: [
      {
        question: 'Who is Ernie?',
        quickAnswer: 'Our friendly AI library assistant who can help with questions!',
        answer: (
          <div className="space-y-3">
            <p className="p-3 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg">
              <strong>Ernie</strong> is our AI-powered library mascot and assistant!
            </p>
            <p className="font-medium mt-4">Ernie can help you:</p>
            <ul className="list-disc list-inside space-y-2 ml-2">
              <li>Find books and materials</li>
              <li>Answer questions about library services</li>
              <li>Get reading recommendations</li>
              <li>Learn about programs and events</li>
            </ul>
            <p className="mt-4 text-sm">
              Chat with Ernie on our website or ask staff about our AI tools!
            </p>
          </div>
        ),
      },
      {
        question: 'What AI tools does the library offer?',
        quickAnswer: 'Reader Advisory, Writing Assistant, and more AI-powered help.',
        answer: (
          <div className="space-y-3">
            <p>We offer several free AI tools to help you:</p>
            <div className="grid gap-2 text-sm mt-2">
              <div className="p-3 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg">
                <strong>Ernie</strong> - General library assistant
              </div>
              <div className="p-3 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg">
                <strong>Reader Advisory</strong> - Get personalized book recommendations
              </div>
              <div className="p-3 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg">
                <strong>Writing Assistant</strong> - Help with writing projects
              </div>
            </div>
            <p className="mt-4 p-3 bg-blue-100 dark:bg-blue-900/30 rounded-lg text-blue-800 dark:text-blue-200 text-sm">
              <strong>Note:</strong> AI tools are free with your library card. Your conversations are private and not stored.
            </p>
          </div>
        ),
      },
      {
        question: 'How do I get book recommendations?',
        quickAnswer: 'Use our Reader Advisory AI or ask a librarian!',
        answer: (
          <div className="space-y-3">
            <p className="font-medium">Ways to get recommendations:</p>
            <ul className="list-disc list-inside space-y-2 ml-2">
              <li><strong>Reader Advisory AI</strong> - Tell it what you like and get personalized suggestions</li>
              <li><strong>Ask a Librarian</strong> - Our staff love recommending books!</li>
              <li><strong>Read-Alikes</strong> - Find similar books in our catalog</li>
              <li><strong>Staff Picks</strong> - Browse curated recommendations</li>
            </ul>
            <p className="mt-4 text-sm">
              Visit our <Link to="/help" className="text-lsc-orange hover:underline">Knowledge Base</Link> for Read-Alikes and more.
            </p>
          </div>
        ),
      },
      {
        question: 'Is my AI chat history private?',
        quickAnswer: 'Yes! Conversations are not stored after your session.',
        answer: (
          <div className="space-y-3">
            <p className="p-3 bg-green-100 dark:bg-green-900/30 rounded-lg text-green-800 dark:text-green-200">
              <strong>Your privacy is protected.</strong> AI conversations are not stored or used for training.
            </p>
            <p className="font-medium mt-4">What we protect:</p>
            <ul className="list-disc list-inside space-y-1 ml-2">
              <li>Conversations are deleted after your session</li>
              <li>We don't track what you ask</li>
              <li>Your reading preferences stay private</li>
            </ul>
          </div>
        ),
      },
    ],
  },
  {
    id: 'account-features',
    title: 'Account Features',
    icon: <BookMarked className="w-5 h-5" />,
    description: 'Favorites, reading lists, author following, and notifications',
    items: [
      {
        question: 'How do I save favorites?',
        quickAnswer: 'Click the heart icon on any item to save it to your favorites.',
        answer: (
          <div className="space-y-3">
            <p className="font-medium">To save a favorite:</p>
            <ol className="list-decimal list-inside space-y-2 ml-2">
              <li>Find an item in the catalog</li>
              <li>Click the <strong>heart icon</strong></li>
              <li>It's saved to your favorites!</li>
            </ol>
            <p className="mt-4 text-sm">
              View all your favorites in your <Link to="/account" className="text-lsc-orange hover:underline">Account</Link> dashboard.
            </p>
          </div>
        ),
      },
      {
        question: 'Can I create reading lists?',
        quickAnswer: 'Yes! Create custom lists to organize books you want to read.',
        answer: (
          <div className="space-y-3">
            <p><strong>Reading lists</strong> help you organize books you want to read.</p>
            <p className="font-medium mt-4">What you can do:</p>
            <ul className="list-disc list-inside space-y-2 ml-2">
              <li><strong>Create multiple lists</strong> - "Summer Reads," "Book Club," etc.</li>
              <li><strong>Add items</strong> from the catalog</li>
              <li><strong>Share lists</strong> with friends (optional)</li>
              <li><strong>Track progress</strong> on what you've read</li>
            </ul>
            <p className="mt-4 text-sm">
              Manage your lists in your <Link to="/account" className="text-lsc-orange hover:underline">Account</Link>.
            </p>
          </div>
        ),
      },
      {
        question: 'What is Author Following?',
        quickAnswer: 'Get notified when your favorite authors release new books!',
        answer: (
          <div className="space-y-3">
            <p className="p-3 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg">
              <strong>Author Following</strong> lets you track your favorite authors and get notified about new releases!
            </p>
            <p className="font-medium mt-4">How it works:</p>
            <ol className="list-decimal list-inside space-y-2 ml-2">
              <li>Find an author in the catalog</li>
              <li>Click <strong>"Follow"</strong></li>
              <li>Get notified when they release new books</li>
            </ol>
            <p className="mt-4 p-3 bg-blue-100 dark:bg-blue-900/30 rounded-lg text-blue-800 dark:text-blue-200 text-sm">
              <strong>Release Radar:</strong> Check your Release Radar to see upcoming books from authors you follow!
            </p>
          </div>
        ),
      },
      {
        question: 'How do I manage my notification preferences?',
        quickAnswer: 'Go to Account Settings to customize what notifications you receive.',
        answer: (
          <div className="space-y-3">
            <p className="font-medium">Notifications you can customize:</p>
            <ul className="list-disc list-inside space-y-2 ml-2">
              <li><strong>Due date reminders</strong> - choose how many days before</li>
              <li><strong>Hold ready</strong> - when your hold is available</li>
              <li><strong>Hold expiring</strong> - reminder to pick up holds</li>
              <li><strong>Overdue notices</strong></li>
              <li><strong>Fine notices</strong></li>
              <li><strong>New releases</strong> from followed authors</li>
            </ul>
            <p className="font-medium mt-4">To update:</p>
            <ol className="list-decimal list-inside space-y-1 ml-2">
              <li>Go to your <Link to="/account" className="text-lsc-orange hover:underline">Account</Link></li>
              <li>Click <strong>Settings</strong></li>
              <li>Select <strong>Notification Preferences</strong></li>
            </ol>
          </div>
        ),
      },
      {
        question: 'Can I export or delete my data?',
        quickAnswer: 'Yes! You can export all your data or request account deletion.',
        answer: (
          <div className="space-y-3">
            <p className="p-3 bg-green-100 dark:bg-green-900/30 rounded-lg text-green-800 dark:text-green-200">
              <strong>You control your data.</strong> We support your right to data portability and deletion.
            </p>
            <p className="font-medium mt-4">Data export:</p>
            <ul className="list-disc list-inside space-y-1 ml-2">
              <li>Download all your personal data</li>
              <li>Includes reading history, holds, preferences</li>
              <li>Available in your Account Settings</li>
            </ul>
            <p className="font-medium mt-4">Account deletion:</p>
            <ul className="list-disc list-inside space-y-1 ml-2">
              <li>Request full account deletion</li>
              <li>All personal data is removed</li>
              <li>Process takes up to 30 days</li>
            </ul>
            <p className="mt-4 text-sm">
              Contact us at <a href="tel:5551234567" className="text-lsc-orange hover:underline">(555) 123-4567</a> or visit Account Settings.
            </p>
          </div>
        ),
      },
    ],
  },
  {
    id: 'learning',
    title: 'Learning & Courses',
    icon: <GraduationCap className="w-5 h-5" />,
    description: 'Online courses, certificates, and educational resources',
    items: [
      {
        question: 'Does the library offer online courses?',
        quickAnswer: 'Yes! Free courses on many topics with your library card.',
        answer: (
          <div className="space-y-3">
            <p><strong>Yes!</strong> We offer free online courses through our Learn portal.</p>
            <p className="font-medium mt-4">Course topics include:</p>
            <ul className="list-disc list-inside space-y-1 ml-2">
              <li>Digital literacy and computer skills</li>
              <li>Professional development</li>
              <li>Creative skills</li>
              <li>And more!</li>
            </ul>
            <p className="font-medium mt-4">Also available:</p>
            <ul className="list-disc list-inside space-y-1 ml-2">
              <li><strong>LinkedIn Learning</strong> - thousands of professional courses</li>
              <li><strong>Mango Languages</strong> - learn 70+ languages</li>
            </ul>
            <p className="text-sm mt-3">
              Visit our <Link to="/learn" className="text-lsc-orange hover:underline">Learn page</Link> to browse courses.
            </p>
          </div>
        ),
      },
      {
        question: 'How do I earn certificates?',
        quickAnswer: 'Complete a course and download your certificate!',
        answer: (
          <div className="space-y-3">
            <p className="font-medium">To earn a certificate:</p>
            <ol className="list-decimal list-inside space-y-2 ml-2">
              <li>Enroll in a course</li>
              <li>Complete all lessons and quizzes</li>
              <li>Download your certificate</li>
            </ol>
            <p className="mt-4 p-3 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg text-sm">
              <strong>Certificates are verifiable!</strong> Share your certificate link with employers or schools.
            </p>
          </div>
        ),
      },
      {
        question: 'What are the AI Labs?',
        quickAnswer: 'Fun interactive activities to learn about AI and misinformation.',
        answer: (
          <div className="space-y-3">
            <p>Our <strong>AI Labs</strong> are interactive learning experiences:</p>
            <div className="grid gap-2 text-sm mt-2">
              <div className="p-2 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg">
                <strong>"AI Said What"</strong> - Learn how AI generates text
              </div>
              <div className="p-2 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg">
                <strong>"Who Wrote This"</strong> - Guess if text is AI or human
              </div>
              <div className="p-2 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg">
                <strong>"Real or Fake"</strong> - Spot misinformation
              </div>
              <div className="p-2 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg">
                <strong>"Fix This Prompt"</strong> - Learn prompt engineering
              </div>
            </div>
            <p className="text-sm mt-3">
              Try them in our <Link to="/learn" className="text-lsc-orange hover:underline">Learn section</Link>!
            </p>
          </div>
        ),
      },
    ],
  },
  {
    id: 'indie-catalog',
    title: 'Indie Authors & eBooks',
    icon: <Feather className="w-5 h-5" />,
    description: 'Discover and support independent authors',
    items: [
      {
        question: 'What is the Indie Catalog?',
        quickAnswer: 'A collection of eBooks from independent and self-published authors.',
        answer: (
          <div className="space-y-3">
            <p>Our <strong>Indie Catalog</strong> features eBooks from independent and self-published authors.</p>
            <p className="font-medium mt-4">What you'll find:</p>
            <ul className="list-disc list-inside space-y-2 ml-2">
              <li>Unique stories from diverse voices</li>
              <li>Multiple genres and categories</li>
              <li>Curated collections</li>
              <li>Author profiles</li>
            </ul>
            <p className="text-sm mt-3">
              Browse the <Link to="/indie" className="text-lsc-orange hover:underline">Indie Catalog</Link> to discover new authors!
            </p>
          </div>
        ),
      },
      {
        question: 'How do I access indie eBooks?',
        quickAnswer: 'Browse the Indie Catalog on our website - free with your library card!',
        answer: (
          <div className="space-y-3">
            <p className="font-medium">To read indie eBooks:</p>
            <ol className="list-decimal list-inside space-y-2 ml-2">
              <li>Visit our <Link to="/indie" className="text-lsc-orange hover:underline">Indie Catalog</Link></li>
              <li>Browse or search for books</li>
              <li>Click to read - no app needed!</li>
            </ol>
            <p className="mt-4 p-3 bg-green-100 dark:bg-green-900/30 rounded-lg text-green-800 dark:text-green-200 text-sm">
              <strong>Free!</strong> All indie eBooks are available at no cost with your library card.
            </p>
          </div>
        ),
      },
      {
        question: 'Can I publish my book in the Indie Catalog?',
        quickAnswer: 'Yes! Authors can submit their eBooks for inclusion.',
        answer: (
          <div className="space-y-3">
            <p><strong>Yes!</strong> We welcome submissions from independent authors.</p>
            <p className="font-medium mt-4">Requirements:</p>
            <ul className="list-disc list-inside space-y-1 ml-2">
              <li>You must be the author or have publishing rights</li>
              <li>eBook format (ePub or PDF)</li>
              <li>Appropriate for public library audiences</li>
            </ul>
            <p className="font-medium mt-4">Process:</p>
            <ol className="list-decimal list-inside space-y-1 ml-2">
              <li>Submit through our author portal</li>
              <li>Staff reviews your submission</li>
              <li>If approved, your book is added to the catalog</li>
            </ol>
            <p className="mt-4 text-sm">
              <Link to="/contact" className="text-lsc-orange hover:underline">Contact us</Link> for author submission information.
            </p>
          </div>
        ),
      },
      {
        question: 'What file formats can I submit for the Indie Catalog?',
        quickAnswer: 'PDF, EPUB, or MOBI. EPUB is preferred for the best reading experience.',
        answer: (
          <div className="space-y-3">
            <p className="font-medium">Accepted formats:</p>
            <div className="grid gap-2 text-sm mt-2">
              <div className="p-2 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg">
                <strong>EPUB</strong> – preferred; works on all e-readers and devices
              </div>
              <div className="p-2 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg">
                <strong>MOBI</strong> – Kindle-compatible format
              </div>
              <div className="p-2 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg">
                <strong>PDF</strong> – accepted but may not reflow well on small screens
              </div>
            </div>
            <p className="mt-4 p-3 bg-blue-100 dark:bg-blue-900/30 rounded-lg text-blue-800 dark:text-blue-200 text-sm">
              <strong>Note:</strong> Indie author registration is temporarily paused while we improve the system. Email <a href="mailto:indie@littleschitt.com" className="text-lsc-orange hover:underline">indie@littleschitt.com</a> to express interest.
            </p>
          </div>
        ),
      },
      {
        question: 'What happens after I submit my book?',
        quickAnswer: 'Staff review in 1–2 days, then a quality check, then it goes live.',
        answer: (
          <div className="space-y-3">
            <p className="font-medium">Submission stages:</p>
            <ol className="list-decimal list-inside space-y-2 ml-2">
              <li><strong>Profile review</strong> – staff verify your author profile (usually 1–2 business days)</li>
              <li><strong>File upload</strong> – submit your book file (PDF, EPUB, or MOBI)</li>
              <li><strong>Quality check</strong> – automated review plus a human check for spam/scams</li>
              <li><strong>Approved</strong> – your book goes live and is visible to patrons!</li>
            </ol>
            <p className="mt-4 p-3 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg text-sm">
              <strong>If changes are needed:</strong> You'll receive clear feedback on exactly what to revise before resubmitting.
            </p>
            <p className="mt-4 text-sm">
              Questions? Email <a href="mailto:indie@littleschitt.com" className="text-lsc-orange hover:underline">indie@littleschitt.com</a> or visit our <Link to="/indie" className="text-lsc-orange hover:underline">Indie Catalog page</Link>.
            </p>
          </div>
        ),
      },
    ],
  },
  {
    id: 'system-status',
    title: 'System Status & Technical',
    icon: <Activity className="w-5 h-5" />,
    description: 'Check if services are working and understand how our APIs work',
    items: [
      {
        question: 'Is the system down? How do I check?',
        quickAnswer: 'Visit our System Status page to see if everything is working or if something is broken.',
        answer: (
          <div className="space-y-3">
            <p>Check <a href="/status" className="text-lsc-orange hover:underline font-medium">System Status</a> anytime to see if the library system is up and running.</p>
            <p className="mt-3">You'll see:</p>
            <ul className="list-disc list-inside space-y-1 ml-2">
              <li><strong>Overall status:</strong> Is everything working?</li>
              <li><strong>Database status:</strong> Can we reach our database?</li>
              <li><strong>Each API:</strong> Which specific services are online/offline</li>
            </ul>
            <p className="mt-4 p-3 bg-blue-100 dark:bg-blue-900/30 rounded-lg text-blue-800 dark:text-blue-200 text-sm">
              <strong>No login needed.</strong> Anyone can view the status page anytime.
            </p>
          </div>
        ),
      },
      {
        question: 'What does "System Status" mean?',
        quickAnswer: 'It shows real-time health of all our services - whether things are working or broken.',
        answer: (
          <div className="space-y-3">
            <p>Our System Status page tells you the instant health of the library system without needing technical knowledge.</p>
            <p className="font-medium mt-4">What you see:</p>
            <ul className="list-disc list-inside space-y-2 ml-2">
              <li><strong>"Operational":</strong> Everything is working normally</li>
              <li><strong>"Degraded":</strong> Some services aren't working</li>
              <li><strong>Database status:</strong> Shows if we can reach our data storage</li>
              <li><strong>Each API:</strong> Catalog, checkout, user accounts, etc. - shows which ones are up or down</li>
            </ul>
            <p className="mt-4">This is the same thing major companies (GitHub, Stripe, AWS) use to show their customers if they're up or down.</p>
          </div>
        ),
      },
      {
        question: 'Something seems broken. Where do I report it?',
        quickAnswer: 'Check System Status first. If it shows something is down, we already know. Otherwise, contact us.',
        answer: (
          <div className="space-y-3">
            <p className="font-medium">Step 1: Check System Status</p>
            <p>Visit <a href="/status" className="text-lsc-orange hover:underline">System Status</a> first. If a service shows "offline," we're already working on it.</p>
            <p className="font-medium mt-4">Step 2: If everything shows "operational" but something still seems broken</p>
            <p>Contact us directly:</p>
            <ul className="list-disc list-inside space-y-1 ml-2">
              <li>Call: <a href="tel:5551234567" className="text-lsc-orange hover:underline">(555) 123-4567</a></li>
              <li>Email: <a href="mailto:howdy@littleschitt.com" className="text-lsc-orange hover:underline">howdy@littleschitt.com</a></li>
              <li>Ask staff at the library</li>
            </ul>
            <p className="mt-4 p-3 bg-green-100 dark:bg-green-900/30 rounded-lg text-green-800 dark:text-green-200 text-sm">
              <strong>Describe what happened</strong> and what you were trying to do. That helps us fix it faster.
            </p>
          </div>
        ),
      },
    ],
  },
  {
    id: 'youth-resources',
    title: 'Youth & Homework Help',
    icon: <Users className="w-5 h-5" />,
    description: 'Homework resources, live tutoring, and coding programs for young people',
    items: [
      {
        question: 'What is the Homework Hub?',
        quickAnswer: 'Free subject-based resources — worksheets, videos, and guides for all grade levels.',
        answer: (
          <div className="space-y-3">
            <p>The <strong>Homework Hub</strong> is our free online collection of educational resources for students of all ages.</p>
            <p className="font-medium mt-4">Subjects covered:</p>
            <div className="grid grid-cols-2 gap-2 text-sm mt-2">
              <div className="p-2 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg">Math (245 resources)</div>
              <div className="p-2 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg">English (198 resources)</div>
              <div className="p-2 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg">Science (187 resources)</div>
              <div className="p-2 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg">History (156 resources)</div>
              <div className="p-2 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg">Languages (132 resources)</div>
              <div className="p-2 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg">Arts (98 resources)</div>
            </div>
            <p className="font-medium mt-4">Resource types:</p>
            <ul className="list-disc list-inside space-y-1 ml-2">
              <li>Worksheets</li>
              <li>Video lessons</li>
              <li>Study guides</li>
              <li>Practice problems</li>
            </ul>
            <p className="text-sm mt-3">Filter by grade level and difficulty to find exactly what you need.</p>
          </div>
        ),
      },
      {
        question: 'Is there live homework help available?',
        quickAnswer: 'Yes! Certified tutors are available Tuesdays & Thursdays, 4–6 PM.',
        answer: (
          <div className="space-y-3">
            <p className="p-3 bg-green-100 dark:bg-green-900/30 rounded-lg text-green-800 dark:text-green-200">
              <strong>Yes!</strong> We offer free live homework help sessions with certified tutors.
            </p>
            <p className="font-medium mt-4">Session details:</p>
            <ul className="list-disc list-inside space-y-2 ml-2">
              <li><strong>When:</strong> Tuesdays & Thursdays, 4–6 PM</li>
              <li><strong>Who:</strong> Certified tutors cover all major subjects</li>
              <li><strong>Cost:</strong> Free with your library card</li>
              <li><strong>How to join:</strong> Sign up through the Homework Hub page</li>
            </ul>
            <p className="mt-4 p-3 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg text-sm">
              <strong>Tip:</strong> Sessions can fill up — sign up early to secure your spot!
            </p>
          </div>
        ),
      },
      {
        question: 'Are there coding programs for youth?',
        quickAnswer: 'Yes! Youth coding tracks guide beginners through to advanced programming skills.',
        answer: (
          <div className="space-y-3">
            <p><strong>Yes!</strong> Our Youth Coding Tracks are progressive programs that teach programming skills from scratch.</p>
            <p className="font-medium mt-4">What's included:</p>
            <ul className="list-disc list-inside space-y-2 ml-2">
              <li>Beginner to advanced skill levels</li>
              <li>Hands-on projects at each stage</li>
              <li>Multiple programming languages covered</li>
              <li>Completion badges and certificates</li>
            </ul>
            <p className="mt-4 p-3 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg text-sm">
              <strong>Free:</strong> All youth coding programs are available at no cost with a library card.
            </p>
            <p className="text-sm mt-3">Ask staff or check the <Link to="/programs" className="text-lsc-orange hover:underline">Programs page</Link> for current availability.</p>
          </div>
        ),
      },
    ],
  },
  {
    id: 'intellectual-freedom',
    title: 'Intellectual Freedom & Book Challenges',
    icon: <Scale className="w-5 h-5" />,
    description: 'Our stance on challenged books and how the review process works',
    items: [
      {
        question: "What is the library's policy on challenged books?",
        quickAnswer: 'We support free access to all viewpoints. Challenged materials stay available while under review.',
        answer: (
          <div className="space-y-3">
            <p className="p-3 bg-purple-100 dark:bg-purple-900/30 rounded-lg text-purple-800 dark:text-purple-200">
              <strong>We are committed to intellectual freedom.</strong> Our collection represents a wide range of ideas, perspectives, and viewpoints.
            </p>
            <p className="font-medium mt-4">Our principles:</p>
            <ul className="list-disc list-inside space-y-2 ml-2">
              <li>We follow the <strong>ALA Library Bill of Rights</strong></li>
              <li>Challenged materials <strong>remain available</strong> during the review process</li>
              <li>Every challenge is reviewed by a <strong>Materials Review Committee</strong></li>
              <li>Decisions are made based on professional library standards</li>
            </ul>
            <p className="mt-4 text-sm">We celebrate <strong>Banned Books Week</strong> every year during the last week of September to highlight the importance of free access to ideas.</p>
          </div>
        ),
      },
      {
        question: 'How do I submit a concern about a specific book?',
        quickAnswer: "Fill out a 'Request for Reconsideration' form at the circulation desk.",
        answer: (
          <div className="space-y-3">
            <p>We welcome community feedback on our collection through our formal <strong>Request for Reconsideration</strong> process.</p>
            <p className="font-medium mt-4">Steps:</p>
            <ol className="list-decimal list-inside space-y-2 ml-2">
              <li><strong>Read or view</strong> the material in its entirety first</li>
              <li><strong>Pick up the form</strong> at the circulation desk</li>
              <li><strong>Complete and return</strong> the form to the Library Director</li>
              <li>The <strong>Materials Review Committee</strong> reviews the material</li>
              <li>You'll receive a <strong>written response within 30 days</strong></li>
            </ol>
            <p className="mt-4 p-3 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg text-sm">
              <strong>Note:</strong> The challenged material remains on shelves and available throughout the review period.
            </p>
          </div>
        ),
      },
      {
        question: 'Where can I find challenged or banned books?',
        quickAnswer: "We keep them on our shelves! Ask staff or check our Banned Books display.",
        answer: (
          <div className="space-y-3">
            <p><strong>Challenged and banned books are available in our regular collection.</strong> We do not remove books simply because they have been challenged elsewhere.</p>
            <p className="font-medium mt-4">How to find them:</p>
            <ul className="list-disc list-inside space-y-2 ml-2">
              <li>Search our <Link to="/catalog" className="text-lsc-orange hover:underline">catalog</Link> as usual</li>
              <li>Look for our <strong>Banned Books display</strong> (especially prominent in September)</li>
              <li>Ask any staff member for recommendations</li>
            </ul>
            <p className="mt-4 p-3 bg-blue-100 dark:bg-blue-900/30 rounded-lg text-blue-800 dark:text-blue-200 text-sm">
              <strong>Want to learn more?</strong> Our collection includes educational resources on censorship and intellectual freedom from the American Library Association.
            </p>
          </div>
        ),
      },
    ],
  },
  {
    id: 'cannabis-education',
    title: 'Cannabis Education Collection',
    icon: <Leaf className="w-5 h-5" />,
    description: 'Our 21+ educational resource on cannabis information',
    items: [
      {
        question: 'What is the Cannabis Education Collection?',
        quickAnswer: '500+ educational strain profiles, guides, and community discussions. For adults 21+ only.',
        answer: (
          <div className="space-y-3">
            <p>Our <strong>Cannabis Education Collection</strong> is a library resource that provides factual, educational information about cannabis — including strain profiles, terpene guides, and responsible use information.</p>
            <p className="font-medium mt-4">What's included:</p>
            <div className="grid gap-2 text-sm mt-2">
              <div className="p-2 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg"><strong>500+</strong> strain profiles (Indica, Sativa, Hybrid)</div>
              <div className="p-2 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg"><strong>100+</strong> educational articles on cannabis topics</div>
              <div className="p-2 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg">Terpene guides and cannabinoid information</div>
              <div className="p-2 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg">Responsible use guidelines</div>
              <div className="p-2 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg">Community discussions (1,000+ members)</div>
            </div>
            <p className="mt-4 p-3 bg-yellow-100 dark:bg-yellow-900/30 rounded-lg text-yellow-800 dark:text-yellow-200 text-sm">
              <strong>Age restriction:</strong> You must be 21 or older to access this collection. One-time age verification is required.
            </p>
          </div>
        ),
      },
      {
        question: 'Why do I need to verify my age to access it?',
        quickAnswer: 'The collection contains adult content. We require a one-time date-of-birth verification for 21+ access.',
        answer: (
          <div className="space-y-3">
            <p>Like other adult-only resources, the Cannabis Education Collection is restricted to patrons <strong>21 years of age or older</strong>.</p>
            <p className="font-medium mt-4">How verification works:</p>
            <ol className="list-decimal list-inside space-y-2 ml-2">
              <li>Enter your date of birth when prompted</li>
              <li>Accept the terms and privacy policy</li>
              <li>Access is granted — this is a one-time step</li>
            </ol>
            <p className="mt-4 p-3 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg text-sm">
              <strong>Privacy:</strong> Your date of birth is used only for age verification and is handled in accordance with our <Link to="/privacy" className="text-lsc-orange hover:underline">Privacy Policy</Link>.
            </p>
          </div>
        ),
      },
      {
        question: 'Does the library sell cannabis or cannabis products?',
        quickAnswer: 'No. This is an educational resource only. No products are sold or distributed.',
        answer: (
          <div className="space-y-3">
            <p className="p-3 bg-green-100 dark:bg-green-900/30 rounded-lg text-green-800 dark:text-green-200">
              <strong>No.</strong> The library does not sell, distribute, or endorse cannabis products of any kind.
            </p>
            <p className="mt-4">The Cannabis Education Collection is an <strong>educational resource only</strong> — the same way we offer books about cooking without selling food, or books about investing without selling stocks.</p>
            <p className="font-medium mt-4">Our purpose:</p>
            <ul className="list-disc list-inside space-y-1 ml-2">
              <li>Provide factual, unbiased information</li>
              <li>Support informed decision-making for adults</li>
              <li>Reduce harm through education</li>
            </ul>
          </div>
        ),
      },
    ],
  },
]
