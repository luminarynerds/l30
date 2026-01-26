import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  HelpCircle,
  ChevronDown,
  CreditCard,
  BookOpen,
  Smartphone,
  Calendar,
  Building,
  Accessibility,
  Search,
  Users,
  ArrowRight,
  Heart,
  Baby,
  Globe,
  Shield,
  Volume2,
  Coffee,
  BatteryCharging
} from 'lucide-react'

interface FAQItem {
  question: string
  answer: React.ReactNode
  quickAnswer?: string
}

interface FAQCategory {
  id: string
  title: string
  icon: React.ReactNode
  description: string
  items: FAQItem[]
}

const faqCategories: FAQCategory[] = [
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
              <strong>No permanent address?</strong> We have options for you — see the next question below.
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
              <li><strong>Shelter address</strong> — if you're staying at a shelter, we accept their address</li>
              <li><strong>Social service agency letter</strong> — a letter from a social worker, case manager, or outreach worker</li>
              <li><strong>Use the library's address</strong> — we can use our address for your card</li>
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
              <strong>Need help?</strong> Ask for a supervisor at the circulation desk, or call ahead: <a href="tel:6135551234" className="text-lsc-orange hover:underline">(613) 555-1234</a>. We're here to help, not judge.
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
              <li><strong>Pay $50/year</strong> — gives full access to everything</li>
              <li><strong>Free card</strong> — if you live in Elmdale or Thornbury (we have a sharing agreement with these communities)</li>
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
            <p className="mt-4 text-sm">Or call us: <a href="tel:6135551234" className="text-lsc-orange hover:underline font-medium">(613) 555-1234</a></p>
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
              <li>Call <a href="tel:6135551234" className="text-lsc-orange hover:underline">(613) 555-1234</a></li>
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
        quickAnswer: 'Download Libby app → search our library → sign in with card number.',
        answer: (
          <div className="space-y-3">
            <p className="font-medium">4 steps to get started:</p>
            <ol className="list-decimal list-inside space-y-2 ml-2">
              <li>Download the <strong>Libby</strong> app (free)</li>
              <li>Search for "Little Schitt Creek Regional Library"</li>
              <li>Sign in with your library card number</li>
              <li>Start borrowing!</li>
            </ol>
            <p className="mt-4 p-3 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg text-sm">
              <strong>Limit:</strong> Up to 10 digital items at once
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
                <strong>Libby</strong> — eBooks and audiobooks
              </div>
              <div className="p-2 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg">
                <strong>Kanopy</strong> — Streaming films and documentaries
              </div>
              <div className="p-2 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg">
                <strong>LinkedIn Learning</strong> — Professional courses
              </div>
              <div className="p-2 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg">
                <strong>Mango Languages</strong> — Learn 70+ languages
              </div>
              <div className="p-2 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg">
                <strong>Consumer Reports</strong> — Product reviews
              </div>
              <div className="p-2 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg">
                <strong>Ancestry Library Edition</strong> — Genealogy (in-library only)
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
              <li><strong>There's a waitlist</strong> — you can place a hold</li>
              <li><strong>We don't own it yet</strong> — you can request a purchase</li>
            </ul>
            <p className="mt-4 text-sm">Digital books work differently than physical ones. Publishers often limit how many copies libraries can lend.</p>
          </div>
        ),
      },
      {
        question: 'How do I download eBooks to my e-reader?',
        quickAnswer: 'Kindle: send from Libby. Kobo/other: download ePub from Libby.',
        answer: (
          <div className="space-y-3">
            <p className="font-medium">For Kindle:</p>
            <ol className="list-decimal list-inside space-y-1 ml-2">
              <li>Find book in Libby</li>
              <li>Choose "Send to Kindle"</li>
              <li>Sign into Amazon to complete</li>
            </ol>
            <p className="font-medium mt-4">For Kobo and other e-readers:</p>
            <ol className="list-decimal list-inside space-y-1 ml-2">
              <li>Find book in Libby</li>
              <li>Download the ePub file</li>
              <li>Transfer to your device</li>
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
                <strong>Baby Bounce</strong> — Ages 0-18 months
              </div>
              <div className="p-2 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg">
                <strong>Toddler Time</strong> — Ages 18 months - 3 years
              </div>
              <div className="p-2 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg">
                <strong>Preschool Story Time</strong> — Ages 3-5 years
              </div>
              <div className="p-2 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg">
                <strong>Kids' Crafternoons</strong> — School-age
              </div>
              <div className="p-2 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg">
                <strong>Summer Reading Club</strong> — All ages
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
              <strong>Popular:</strong> Tech Tuesday — learn about smartphones and computers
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
              <li>Call <a href="tel:6135551234" className="text-lsc-orange hover:underline">(613) 555-1234</a></li>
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
        quickAnswer: 'Yes! 12 at Main, 6 at Elmdale. 60-min sessions.',
        answer: (
          <div className="space-y-3">
            <p><strong>Yes!</strong></p>
            <ul className="list-disc list-inside space-y-2 ml-2">
              <li><strong>Main branch:</strong> 12 computers</li>
              <li><strong>Elmdale:</strong> 6 computers</li>
              <li><strong>Session length:</strong> 60 minutes</li>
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
        question: 'Can I eat or drink in the library?',
        quickAnswer: 'Covered drinks OK everywhere. Food OK in designated areas only.',
        answer: (
          <div className="space-y-3">
            <p className="font-medium">Drinks:</p>
            <ul className="list-disc list-inside space-y-1 ml-2">
              <li><strong>Covered drinks</strong> (water bottles, travel mugs) — allowed everywhere</li>
              <li><strong>Open drinks</strong> — only in the café area</li>
            </ul>
            <p className="font-medium mt-4">Food:</p>
            <ul className="list-disc list-inside space-y-1 ml-2">
              <li><strong>Café area</strong> — food is welcome</li>
              <li><strong>Study rooms</strong> — snacks allowed</li>
              <li><strong>Main library floor</strong> — no food please</li>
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
              <li><strong>No purchase required</strong> — this isn't a coffee shop</li>
              <li><strong>No judgment</strong> — whether you're job hunting, studying, or just need a warm place</li>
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
              <li><strong>Charging stations</strong> — near the computer area (USB and outlets)</li>
              <li><strong>Charging cables</strong> — borrow at the desk (iPhone, Android, USB-C)</li>
              <li><strong>Portable chargers</strong> — available to borrow with your library card</li>
              <li><strong>Outlets throughout</strong> — feel free to use any open outlet</li>
            </ul>
            <p className="mt-4 text-sm">Leave your phone to charge while you browse — we have lockers available for valuables.</p>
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
              <li><strong>Main floor</strong> — near the elevator</li>
              <li><strong>Second floor</strong> — near the study rooms</li>
              <li><strong>Elmdale branch</strong> — near the entrance</li>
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
              <li><strong>Family room</strong> — near the children's area</li>
              <li>Comfortable seating</li>
              <li>Outlet for pumping</li>
              <li>Changing table</li>
              <li>Lockable door</li>
            </ul>
            <p className="mt-4 text-sm">No need to book — just ask at the children's desk if someone is using it.</p>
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
        question: 'Do you have materials for visually impaired patrons?',
        quickAnswer: 'Yes! Large print, audiobooks, DAISY, BARD service, screen readers.',
        answer: (
          <div className="space-y-3">
            <p><strong>Yes!</strong> We offer:</p>
            <ul className="list-disc list-inside space-y-2 ml-2">
              <li><strong>Large print books</strong></li>
              <li><strong>Audiobooks</strong></li>
              <li><strong>DAISY format materials</strong></li>
              <li><strong>Magnifying glasses</strong> (for in-library use)</li>
              <li><strong>BARD service</strong> — free access to thousands of audiobooks</li>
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
            <p className="text-sm mt-3">Just ask at the desk, or call ahead: <a href="tel:6135551234" className="text-lsc-orange hover:underline">(613) 555-1234</a></p>
          </div>
        ),
      },
      {
        question: 'Do you offer home delivery?',
        quickAnswer: 'Yes! Free "Books by Mail" for homebound patrons.',
        answer: (
          <div className="space-y-3">
            <p><strong>Yes!</strong> Our <strong>Books by Mail</strong> service is free.</p>
            <p className="font-medium mt-3">Who qualifies:</p>
            <ul className="list-disc list-inside space-y-1 ml-2">
              <li>Patrons who are homebound due to illness</li>
              <li>Patrons with disabilities</li>
              <li>Seniors who have difficulty traveling</li>
            </ul>
            <p className="mt-4 p-3 bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg text-sm">
              <strong>To register:</strong> Call <a href="tel:6135551234" className="text-lsc-orange hover:underline">(613) 555-1234</a>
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
              <li><strong>Quiet Reading Room</strong> — always available, no talking/phones</li>
              <li><strong>Study rooms</strong> — can be booked for private, quiet work</li>
              <li><strong>Second floor</strong> — generally quieter than main floor</li>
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
              <li><strong>Dyslexia-friendly books</strong> — special fonts, spacing, and paper color</li>
              <li><strong>Audiobooks</strong> — physical CDs and digital through Libby</li>
              <li><strong>Text-to-speech software</strong> — on select computers</li>
              <li><strong>Reading guides/rulers</strong> — to borrow or keep</li>
              <li><strong>Large print books</strong> — easier on the eyes</li>
              <li><strong>Bookshare access</strong> — for patrons with documented disabilities</li>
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
              <li>Foreign language films on DVD and Kanopy</li>
            </ul>
            <p className="font-medium mt-4">Language learning:</p>
            <ul className="list-disc list-inside space-y-1 ml-2">
              <li><strong>Mango Languages</strong> — free app with 70+ languages</li>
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
        question: 'I\'m new to Canada. What resources do you have?',
        quickAnswer: 'Settlement help, citizenship prep, language learning, and community connections.',
        answer: (
          <div className="space-y-3">
            <p className="p-3 bg-green-100 dark:bg-green-900/30 rounded-lg text-green-800 dark:text-green-200">
              <strong>Welcome to Canada!</strong> The library is here to help you settle in.
            </p>
            <p className="font-medium mt-4">Settlement resources:</p>
            <ul className="list-disc list-inside space-y-2 ml-2">
              <li><strong>Newcomer welcome kits</strong> — free at the circulation desk</li>
              <li><strong>Settlement agency referrals</strong> — we can connect you with local services</li>
              <li><strong>Help with forms</strong> — staff can assist with government paperwork</li>
              <li><strong>Job search help</strong> — resume writing, interview prep</li>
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
              <li><strong>Chosen name policy</strong> — we'll use your chosen name on your card</li>
              <li><strong>Private rooms</strong> — for confidential conversations or calls</li>
              <li><strong>Staff training</strong> — all staff trained in inclusivity</li>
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
              <li><strong>Borrowing history</strong> — deleted after items returned (unless you opt in to keep it)</li>
              <li><strong>Computer browsing</strong> — automatically cleared after each session</li>
              <li><strong>Search history</strong> — not tracked or stored</li>
              <li><strong>Personal information</strong> — never sold or shared</li>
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
]

export default function FAQPage(): React.ReactElement {
  const [openItems, setOpenItems] = useState<Record<string, number | null>>({})
  const [searchQuery, setSearchQuery] = useState('')
  const [activeCategory, setActiveCategory] = useState<string | null>(null)

  const toggleFAQ = (categoryId: string, index: number): void => {
    setOpenItems((prev) => ({
      ...prev,
      [categoryId]: prev[categoryId] === index ? null : index,
    }))
  }

  const searchInContent = (content: React.ReactNode): boolean => {
    if (typeof content === 'string') {
      return content.toLowerCase().includes(searchQuery.toLowerCase())
    }
    return false
  }

  const filteredCategories = faqCategories.map((category) => ({
    ...category,
    items: category.items.filter(
      (item) =>
        item.question.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (item.quickAnswer?.toLowerCase().includes(searchQuery.toLowerCase())) ||
        searchInContent(item.answer)
    ),
  })).filter((category) => category.items.length > 0)

  const displayCategories = activeCategory
    ? filteredCategories.filter((c) => c.id === activeCategory)
    : filteredCategories

  const totalQuestions = faqCategories.reduce((acc, cat) => acc + cat.items.length, 0)

  return (
    <div className="space-y-10">
      {/* Header */}
      <section className="text-center py-6">
        <div className="flex items-center justify-center gap-3 mb-4">
          <div className="w-12 h-12 rounded-xl bg-lsc-cream dark:bg-earth-800/30 flex items-center justify-center">
            <HelpCircle aria-hidden="true" className="w-6 h-6 text-lsc-orange" />
          </div>
          <h1 className="text-3xl md:text-4xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
            Frequently Asked Questions
          </h1>
        </div>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/80 max-w-2xl mx-auto">
          Find answers to common questions about the Little Schitt Creek Regional Library.
          Can't find what you're looking for? <Link to="/contact" className="text-lsc-orange hover:underline">Contact us</Link> and we'll be happy to help.
        </p>
      </section>

      {/* Search */}
      <section className="max-w-2xl mx-auto">
        <label htmlFor="faq-search" className="sr-only">Search FAQs</label>
        <div className="relative">
          <Search
            aria-hidden="true"
            className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-lsc-dark/40 dark:text-lsc-cream/50"
          />
          <input
            id="faq-search"
            type="text"
            placeholder="Search FAQs..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-12 pr-4 py-3 rounded-2xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream placeholder-lsc-dark/50 dark:placeholder-lsc-cream/50 focus:ring-2 focus:ring-lsc-orange focus:border-transparent transition-colors"
          />
        </div>
        {searchQuery && (
          <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/70 mt-2 text-center" aria-live="polite">
            Found {filteredCategories.reduce((acc, cat) => acc + cat.items.length, 0)} results for "{searchQuery}"
          </p>
        )}
      </section>

      {/* Category Pills */}
      <section aria-label="Filter by category" className="flex flex-wrap justify-center gap-2">
        <button
          onClick={() => setActiveCategory(null)}
          aria-pressed={activeCategory === null}
          className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
            activeCategory === null
              ? 'bg-lsc-orange text-white'
              : 'bg-lsc-cream dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream hover:bg-lsc-orange/10 dark:hover:bg-lsc-orange/20'
          }`}
        >
          All ({totalQuestions})
        </button>
        {faqCategories.map((category) => (
          <button
            key={category.id}
            onClick={() => setActiveCategory(activeCategory === category.id ? null : category.id)}
            aria-pressed={activeCategory === category.id}
            className={`px-4 py-2 rounded-full text-sm font-medium transition-colors flex items-center gap-2 ${
              activeCategory === category.id
                ? 'bg-lsc-orange text-white'
                : 'bg-lsc-cream dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream hover:bg-lsc-orange/10 dark:hover:bg-lsc-orange/20'
            }`}
          >
            {category.icon}
            {category.title} ({category.items.length})
          </button>
        ))}
      </section>

      {/* FAQ Categories */}
      <section className="space-y-8">
        {displayCategories.length === 0 ? (
          <div className="text-center py-12">
            <HelpCircle className="w-12 h-12 text-lsc-dark/30 dark:text-lsc-cream/30 mx-auto mb-4" />
            <p className="text-lsc-dark/60 dark:text-lsc-cream/70">
              No FAQs found matching your search. Try different keywords or{' '}
              <Link to="/contact" className="text-lsc-orange hover:underline">
                contact us
              </Link>{' '}
              with your question.
            </p>
          </div>
        ) : (
          displayCategories.map((category) => (
            <div key={category.id} className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 shadow-sm">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-10 h-10 rounded-xl bg-lsc-cream dark:bg-lsc-brown/30 flex items-center justify-center text-lsc-orange">
                  {category.icon}
                </div>
                <div>
                  <h2 className="font-serif font-bold text-xl text-lsc-dark dark:text-lsc-cream">
                    {category.title}
                  </h2>
                  <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/70">
                    {category.description}
                  </p>
                </div>
              </div>

              <div className="space-y-3 mt-6">
                {category.items.map((item, index) => (
                  <div
                    key={index}
                    className="border border-lsc-border dark:border-earth-700 rounded-2xl overflow-hidden"
                  >
                    <button
                      onClick={() => toggleFAQ(category.id, index)}
                      aria-expanded={openItems[category.id] === index}
                      className="w-full flex items-center justify-between p-4 text-left bg-lsc-cream dark:bg-lsc-brown hover:bg-lsc-white dark:hover:bg-lsc-brown/90 transition-colors"
                    >
                      <div className="pr-4">
                        <span className="font-medium text-lsc-dark dark:text-lsc-cream block">
                          {item.question}
                        </span>
                        {item.quickAnswer && (
                          <span className="text-sm text-lsc-dark/60 dark:text-lsc-cream/60 mt-1 block">
                            {item.quickAnswer}
                          </span>
                        )}
                      </div>
                      <ChevronDown
                        aria-hidden="true"
                        className={`w-5 h-5 text-lsc-dark/60 dark:text-lsc-cream/80 transition-transform flex-shrink-0 ${
                          openItems[category.id] === index ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {openItems[category.id] === index && (
                      <div className="p-4 bg-lsc-white dark:bg-earth-800 border-t border-lsc-border dark:border-earth-700">
                        <div className="text-lsc-dark/70 dark:text-lsc-cream/80 leading-relaxed">
                          {item.answer}
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ))
        )}
      </section>

      {/* Still Have Questions */}
      <section className="bg-gradient-to-br from-lsc-cream to-lsc-cream dark:from-earth-800 dark:to-earth-800 rounded-xl p-8 text-center">
        <div className="flex items-center justify-center gap-2 mb-4">
          <Users className="w-6 h-6 text-lsc-orange" />
          <h2 className="font-serif font-bold text-xl text-lsc-dark dark:text-lsc-cream">
            Still Have Questions?
          </h2>
        </div>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/80 max-w-xl mx-auto mb-6">
          Our friendly staff is here to help! Visit us in person, give us a call, or send us a message.
          We typically respond within 1-2 business days.
        </p>
        <div className="flex flex-wrap justify-center gap-4">
          <Link
            to="/contact"
            className="inline-flex items-center gap-2 px-6 py-3 bg-lsc-orange hover:bg-lsc-orange/90 text-white font-medium rounded-2xl transition-colors"
          >
            Contact Us
            <ArrowRight className="w-4 h-4" />
          </Link>
          <a
            href="tel:6135551234"
            className="inline-flex items-center gap-2 px-6 py-3 bg-lsc-white dark:bg-earth-700 hover:bg-lsc-cream dark:hover:bg-earth-600 text-lsc-dark dark:text-lsc-cream font-medium rounded-2xl border border-lsc-border dark:border-earth-600 transition-colors"
          >
            Call (613) 555-1234
          </a>
        </div>
      </section>
    </div>
  )
}
