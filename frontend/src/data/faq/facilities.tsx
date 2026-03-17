/**
 * FAQ Category: Facilities & Services
 */
import { Link } from 'react-router-dom'
import { Building } from 'lucide-react'
import type { FAQCategory } from './types'
import { libraryConfig } from '@/config/library'

export const facilitiesCategory: FAQCategory = {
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
            <li>Online through our <Link to="/events" className="text-brand-accent hover:underline">Events page</Link></li>
            <li>Call <a href="tel:5558675309" className="text-brand-accent hover:underline">{libraryConfig.phone}</a></li>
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
            <div className="p-3 bg-brand-cream dark:bg-brand-surface/50 rounded-lg">
              <p className="font-medium">Network: LSC-Library-Guest</p>
              <p className="text-brand-accent font-bold">No password needed</p>
            </div>
            <div className="p-3 bg-brand-cream dark:bg-brand-surface/50 rounded-lg">
              <p className="font-medium">Network: LSC-Library-Plus (faster)</p>
              <p className="text-brand-accent font-bold">Password: Your library card number</p>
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
            <div className="p-2 bg-brand-cream dark:bg-brand-surface/50 rounded-lg flex justify-between">
              <span>Black & white printing/copying</span>
              <span className="font-bold">$0.10/page</span>
            </div>
            <div className="p-2 bg-brand-cream dark:bg-brand-surface/50 rounded-lg flex justify-between">
              <span>Color printing/copying</span>
              <span className="font-bold">$0.25/page</span>
            </div>
            <div className="p-2 bg-brand-cream dark:bg-brand-surface/50 rounded-lg flex justify-between">
              <span>Scanning</span>
              <span className="font-bold text-green-600 dark:text-green-400">Free</span>
            </div>
          </div>
          <p className="mt-4 p-3 bg-brand-cream dark:bg-brand-surface/50 rounded-lg text-sm">
            <strong>Print from your phone/laptop:</strong> Email your document to <a href={`mailto:print@${libraryConfig.domain}`} className="text-brand-accent hover:underline">{`print@${libraryConfig.domain}`}</a>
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
            <div className="p-2 bg-brand-cream dark:bg-brand-surface/50 rounded-lg">Portable WiFi hotspots</div>
            <div className="p-2 bg-brand-cream dark:bg-brand-surface/50 rounded-lg">E-readers</div>
            <div className="p-2 bg-brand-cream dark:bg-brand-surface/50 rounded-lg">Board games</div>
            <div className="p-2 bg-brand-cream dark:bg-brand-surface/50 rounded-lg">Lawn games</div>
            <div className="p-2 bg-brand-cream dark:bg-brand-surface/50 rounded-lg">Tools</div>
            <div className="p-2 bg-brand-cream dark:bg-brand-surface/50 rounded-lg">Baking pans</div>
            <div className="p-2 bg-brand-cream dark:bg-brand-surface/50 rounded-lg">Museum passes</div>
            <div className="p-2 bg-brand-cream dark:bg-brand-surface/50 rounded-lg">Fishing rods</div>
            <div className="p-2 bg-brand-cream dark:bg-brand-surface/50 rounded-lg">Telescopes</div>
            <div className="p-2 bg-brand-cream dark:bg-brand-surface/50 rounded-lg">And more!</div>
          </div>
          <p className="text-sm mt-3">Check our <Link to="/catalog" className="text-brand-accent hover:underline">catalog</Link> for the full list.</p>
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
          <div className="mt-4 p-3 bg-brand-cream dark:bg-brand-surface/50 rounded-lg text-sm space-y-1">
            <p><strong>Cost:</strong> Free with your library card</p>
            <p><strong>Orientations:</strong> Every Saturday at 10 AM</p>
          </div>
          <p className="text-sm mt-3">Learn more on our <Link to="/makerspace" className="text-brand-accent hover:underline">Makerspace page</Link>.</p>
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
          <div className="mt-4 p-3 bg-brand-cream dark:bg-brand-surface/50 rounded-lg text-sm space-y-1">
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
            <li>Bring your file on a USB drive, or email it to <a href={`mailto:makerspace@${libraryConfig.domain}`} className="text-brand-accent hover:underline">{`makerspace@${libraryConfig.domain}`}</a></li>
            <li>Staff review your file and add it to the print queue</li>
            <li>You'll be notified when your print is ready for pickup</li>
          </ol>
          <p className="font-medium mt-4">Good to know:</p>
          <ul className="list-disc list-inside space-y-1 ml-2">
            <li>Large or complex prints may take several hours</li>
            <li>Filament is provided — you don't need to supply your own</li>
            <li>A small material fee may apply for large prints</li>
            <li>3D printer certification is needed to submit jobs</li>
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
          <p className="mt-4 p-3 bg-earth-100 dark:bg-earth-800/30 rounded-lg text-earth-800 dark:text-brand-accent-light/80 text-sm">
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
            <li>Follow our <Link to="/contact" className="text-brand-accent hover:underline">code of conduct</Link></li>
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
          <p className="mt-4 p-3 bg-brand-cream dark:bg-brand-surface/50 rounded-lg text-sm">
            <strong>Tip:</strong> Story Time can get busy! Arrive early for the best stroller parking spots.
          </p>
        </div>
      ),
    },
  ],
}
