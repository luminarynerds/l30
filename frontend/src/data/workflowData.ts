// Type definitions for legal resource workflows and county data

export interface Step {
  id: string;
  title: string;
  description: string;
  completed?: boolean;
}

export interface Workflow {
  id: string;
  name: string;
  description: string;
  steps: Step[];
  estimatedTime: string;
}

export interface CountyRecords {
  name: string;
  state: string;
  courtPortalUrl: string;
  availableRecordTypes: string[];
  timeEstimate: string;
}

// County data with legal resources information
export const counties: CountyRecords[] = [
  {
    name: 'Alameda County',
    state: 'CA',
    courtPortalUrl: 'https://www.alamedacourts.org',
    availableRecordTypes: ['civil', 'criminal', 'family', 'probate'],
    timeEstimate: '5-10 business days',
  },
  {
    name: 'Los Angeles County',
    state: 'CA',
    courtPortalUrl: 'https://www.lacourt.org',
    availableRecordTypes: ['civil', 'criminal', 'family', 'probate'],
    timeEstimate: '7-14 business days',
  },
  {
    name: 'San Diego County',
    state: 'CA',
    courtPortalUrl: 'https://www.sdcourt.ca.gov',
    availableRecordTypes: ['civil', 'criminal', 'family', 'probate'],
    timeEstimate: '5-10 business days',
  },
  {
    name: 'Ontario',
    state: 'CA',
    courtPortalUrl: 'https://www.sbcourts.org',
    availableRecordTypes: ['civil', 'criminal', 'family'],
    timeEstimate: '7-14 business days',
  },
  {
    name: 'New York County',
    state: 'NY',
    courtPortalUrl: 'https://www.nycourts.gov',
    availableRecordTypes: ['civil', 'criminal', 'family', 'probate'],
    timeEstimate: '10-15 business days',
  },
  {
    name: 'Kings County',
    state: 'NY',
    courtPortalUrl: 'https://www.nycourts.gov/courts/criminal/kings',
    availableRecordTypes: ['civil', 'criminal', 'family'],
    timeEstimate: '10-15 business days',
  },
  {
    name: 'Harris County',
    state: 'TX',
    courtPortalUrl: 'https://www.harriscountytx.gov/courts',
    availableRecordTypes: ['civil', 'criminal', 'family', 'probate'],
    timeEstimate: '5-10 business days',
  },
  {
    name: 'Travis County',
    state: 'TX',
    courtPortalUrl: 'https://www.austintexas.gov/travis-county-courts',
    availableRecordTypes: ['civil', 'criminal', 'family'],
    timeEstimate: '5-10 business days',
  },
  {
    name: 'Miami-Dade County',
    state: 'FL',
    courtPortalUrl: 'https://www.miamidadecourts.gov',
    availableRecordTypes: ['civil', 'criminal', 'family', 'probate'],
    timeEstimate: '7-14 business days',
  },
  {
    name: 'Hillsborough County',
    state: 'FL',
    courtPortalUrl: 'https://www.hillsboroughcourts.org',
    availableRecordTypes: ['civil', 'criminal', 'family', 'probate'],
    timeEstimate: '7-14 business days',
  },
];

// Library service workflows
export const workflows: Workflow[] = [
  {
    id: 'library-card-application',
    name: 'Get Your Library Card',
    description: 'Apply for a library card online and pick it up at our location. Complete access to 45,000+ titles and digital resources.',
    estimatedTime: '10-15 minutes',
    steps: [
      {
        id: 'step-1',
        title: 'Complete Application Form',
        description: 'Fill out the online application with your basic information (name, address, phone, email)',
        completed: false,
      },
      {
        id: 'step-2',
        title: 'Verify Identity',
        description: 'Upload or provide a photo ID to verify your identity and residency',
        completed: false,
      },
      {
        id: 'step-3',
        title: 'Receive Temporary Card Number',
        description: 'Get your temporary card number via email immediately. Start using digital resources right away!',
        completed: false,
      },
      {
        id: 'step-4',
        title: 'Pick Up Physical Card',
        description: 'Visit the circulation desk with ID to receive your physical card (optional but recommended)',
        completed: false,
      },
      {
        id: 'step-5',
        title: 'Set Up Your Account',
        description: 'Create a password and personalize your library account preferences',
        completed: false,
      },
    ],
  },
  {
    id: 'digital-resource-setup',
    name: 'Set Up Digital Resources',
    description: 'Access eBooks, audiobooks, streaming movies and more through Palace Project, Kanopy, Project Gutenberg, and other platforms.',
    estimatedTime: '5-10 minutes',
    steps: [
      {
        id: 'step-1',
        title: 'Download the App',
        description: 'Install the Palace Project app on your device or visit the website',
        completed: false,
      },
      {
        id: 'step-2',
        title: 'Sign In with Library Card',
        description: 'Use your library card number and PIN to authenticate',
        completed: false,
      },
      {
        id: 'step-3',
        title: 'Browse Catalog',
        description: 'Explore 45,000+ eBooks, audiobooks, and streaming movies',
        completed: false,
      },
      {
        id: 'step-4',
        title: 'Borrow Your First Item',
        description: 'Click "Borrow" on any item to add it to your library',
        completed: false,
      },
      {
        id: 'step-5',
        title: 'Learn Return Options',
        description: 'Most items auto-return when the loan period ends. You can also return early anytime',
        completed: false,
      },
    ],
  },
  {
    id: 'interlibrary-loan',
    name: 'Request Interlibrary Loan',
    description: 'Can\'t find a book locally? Request it from another library system.',
    estimatedTime: '5-7 minutes',
    steps: [
      {
        id: 'step-1',
        title: 'Search Our Catalog',
        description: 'First, check if the item is available in our catalog',
        completed: false,
      },
      {
        id: 'step-2',
        title: 'Click "Request via ILL"',
        description: 'If not available, select the "Request via Interlibrary Loan" option',
        completed: false,
      },
      {
        id: 'step-3',
        title: 'Confirm Request Details',
        description: 'Verify the title, author, ISBN, and any format preferences',
        completed: false,
      },
      {
        id: 'step-4',
        title: 'Receive Notification',
        description: 'Get notified by email when your requested item arrives (typically 5-14 business days)',
        completed: false,
      },
      {
        id: 'step-5',
        title: 'Pick Up at Desk',
        description: 'Bring your library card to the circulation desk to check out your item',
        completed: false,
      },
    ],
  },
  {
    id: 'book-purchase-suggestion',
    name: 'Suggest a Book Purchase',
    description: 'Help build our collection by suggesting titles you\'d like us to acquire.',
    estimatedTime: '3-5 minutes',
    steps: [
      {
        id: 'step-1',
        title: 'Check Catalog',
        description: 'Search our catalog to confirm the book isn\'t already available',
        completed: false,
      },
      {
        id: 'step-2',
        title: 'Navigate to Suggestions',
        description: 'Go to the "Suggest a Purchase" form in your library account',
        completed: false,
      },
      {
        id: 'step-3',
        title: 'Enter Book Details',
        description: 'Provide title, author, ISBN, and publication date if available',
        completed: false,
      },
      {
        id: 'step-4',
        title: 'Explain Your Request',
        description: 'Tell us why this book would benefit our patrons',
        completed: false,
      },
      {
        id: 'step-5',
        title: 'Wait for Decision',
        description: 'Our acquisitions team reviews your suggestion and emails you the decision',
        completed: false,
      },
    ],
  },
  {
    id: 'meeting-room-booking',
    name: 'Reserve a Meeting Room',
    description: 'Book our community spaces for meetings, classes, study groups, and more.',
    estimatedTime: '5-10 minutes',
    steps: [
      {
        id: 'step-1',
        title: 'Sign Into Your Account',
        description: 'Log in to your library account',
        completed: false,
      },
      {
        id: 'step-2',
        title: 'Access Room Booking',
        description: 'Navigate to "Meeting Rooms" and view availability calendar',
        completed: false,
      },
      {
        id: 'step-3',
        title: 'Select Date and Time',
        description: 'Choose available date, time, and room for your meeting',
        completed: false,
      },
      {
        id: 'step-4',
        title: 'Review Policies',
        description: 'Read and accept the community room policies',
        completed: false,
      },
      {
        id: 'step-5',
        title: 'Confirm Reservation',
        description: 'Receive confirmation email with room details and setup instructions',
        completed: false,
      },
    ],
  },
  {
    id: 'legal-court-forms',
    name: 'Access Legal Court Forms',
    description: 'Find and download court forms for civil, criminal, family, and probate cases.',
    estimatedTime: '10-15 minutes',
    steps: [
      {
        id: 'step-1',
        title: 'Identify Your Court',
        description: 'Determine which county court you need (civil, family, probate, etc.)',
        completed: false,
      },
      {
        id: 'step-2',
        title: 'Visit Court Portal',
        description: 'Click the link for your county court from our Legal Resources page',
        completed: false,
      },
      {
        id: 'step-3',
        title: 'Search for Your Form',
        description: 'Find the specific form you need (e.g., petition, motion, declaration)',
        completed: false,
      },
      {
        id: 'step-4',
        title: 'Download Form',
        description: 'Download the form as a PDF and review instructions',
        completed: false,
      },
      {
        id: 'step-5',
        title: 'Get Help from Librarian',
        description: 'Book a consultation with our legal resources librarian for guidance on completing the form',
        completed: false,
      },
    ],
  },
  {
    id: 'summer-reading',
    name: 'Join Summer Reading Program',
    description: 'Set reading goals, track progress, and earn prizes throughout the summer.',
    estimatedTime: '5-10 minutes',
    steps: [
      {
        id: 'step-1',
        title: 'Choose Your Program',
        description: 'Select the age-appropriate program (kids, teens, adults)',
        completed: false,
      },
      {
        id: 'step-2',
        title: 'Set Reading Goals',
        description: 'Choose how many books you want to read and your genres',
        completed: false,
      },
      {
        id: 'step-3',
        title: 'Download Reading Log',
        description: 'Get a reading log (paper or digital) to track your progress',
        completed: false,
      },
      {
        id: 'step-4',
        title: 'Update Your Progress',
        description: 'Log each book you read throughout the summer',
        completed: false,
      },
      {
        id: 'step-5',
        title: 'Earn Prizes',
        description: 'Complete your reading goal and visit us to claim your rewards',
        completed: false,
      },
    ],
  },
  {
    id: 'tech-support',
    name: 'Book Tech Support Appointment',
    description: 'Get help with computers, smartphones, and other technology.',
    estimatedTime: '5 minutes',
    steps: [
      {
        id: 'step-1',
        title: 'Browse Available Appointments',
        description: 'Check the Tech Support calendar for available time slots',
        completed: false,
      },
      {
        id: 'step-2',
        title: 'Select Your Device Type',
        description: 'Choose what you need help with (computer, phone, tablet, etc.)',
        completed: false,
      },
      {
        id: 'step-3',
        title: 'Choose Appointment Time',
        description: 'Select your preferred date and time for the consultation',
        completed: false,
      },
      {
        id: 'step-4',
        title: 'Describe Your Issue',
        description: 'Briefly explain what you need help with',
        completed: false,
      },
      {
        id: 'step-5',
        title: 'Come Prepared',
        description: 'Bring your device and any relevant passwords or accounts to access',
        completed: false,
      },
    ],
  },
  {
    id: 'makerspace-training',
    name: 'Get Makerspace Equipment Training',
    description: 'Learn to use 3D printers, laser cutters, and other creative equipment safely.',
    estimatedTime: '2-3 minutes to book',
    steps: [
      {
        id: 'step-1',
        title: 'Review Safety Guidelines',
        description: 'Read our comprehensive safety and etiquette guidelines',
        completed: false,
      },
      {
        id: 'step-2',
        title: 'Choose Equipment',
        description: 'Select the equipment you want training on (3D printer, laser cutter, etc.)',
        completed: false,
      },
      {
        id: 'step-3',
        title: 'Book Training Session',
        description: 'Reserve your mandatory training session with an equipment specialist',
        completed: false,
      },
      {
        id: 'step-4',
        title: 'Complete Safety Quiz',
        description: 'Pass a quick online safety quiz to demonstrate understanding',
        completed: false,
      },
      {
        id: 'step-5',
        title: 'Get Equipment Access',
        description: 'Receive your equipment access badge and start creating!',
        completed: false,
      },
    ],
  },
  {
    id: 'event-registration',
    name: 'Register for Library Events',
    description: 'Sign up for author talks, workshops, book clubs, and community events.',
    estimatedTime: '3-5 minutes',
    steps: [
      {
        id: 'step-1',
        title: 'Browse Events Calendar',
        description: 'Check our events page for upcoming programs and workshops',
        completed: false,
      },
      {
        id: 'step-2',
        title: 'Select an Event',
        description: 'Click on the event you want to attend for more details',
        completed: false,
      },
      {
        id: 'step-3',
        title: 'Click Register',
        description: 'Click the "Register" button for that event',
        completed: false,
      },
      {
        id: 'step-4',
        title: 'Provide Contact Information',
        description: 'Enter your name, email, and phone number',
        completed: false,
      },
      {
        id: 'step-5',
        title: 'Add to Calendar',
        description: 'Receive confirmation email with event details and directions',
        completed: false,
      },
    ],
  },
];
