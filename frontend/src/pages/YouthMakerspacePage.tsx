import { useState, useMemo } from 'react'
import {
  Hammer,
  Zap,
  Lock,
  Calendar,
  Clock,
  Users,
  CheckCircle,
  AlertCircle,
  Award,
  Wrench,
  Plus,
  ArrowRight,
} from 'lucide-react'
import { useTranslation } from '@/i18n'

interface Equipment {
  id: string
  name: string
  description: string
  category: string
  certificationRequired: boolean
  available: number
  total: number
  icon: React.ReactNode
}

interface Certification {
  id: string
  type: string
  description: string
  duration: string
  status: 'completed' | 'in_progress' | 'not_started'
  completedDate?: string
}

interface Reservation {
  id: string
  equipmentId: string
  equipmentName: string
  date: string
  timeSlot: string
  status: 'confirmed' | 'pending' | 'cancelled'
}

const mockReservations: Reservation[] = [
  {
    id: '1',
    equipmentId: '3d-printer-1',
    equipmentName: '3D Printer (Prusa)',
    date: '2024-02-18',
    timeSlot: '2:00 PM - 4:00 PM',
    status: 'confirmed',
  },
  {
    id: '2',
    equipmentId: 'vinyl-cutter',
    equipmentName: 'Vinyl Cutter',
    date: '2024-02-20',
    timeSlot: '3:00 PM - 5:00 PM',
    status: 'pending',
  },
]

function getStatusColor(status: string): string {
  switch (status) {
    case 'completed':
      return 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300'
    case 'in_progress':
      return 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-300'
    case 'not_started':
      return 'bg-earth-100 dark:bg-earth-900/30 text-earth-800 dark:text-earth-300'
    case 'confirmed':
      return 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300'
    case 'pending':
      return 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-300'
    default:
      return 'bg-earth-100 dark:bg-earth-900/30 text-earth-800 dark:text-earth-300'
  }
}

export default function YouthMakerspacePage(): React.ReactElement {
  const { t } = useTranslation()
  const equipment: Equipment[] = useMemo(() => [
    {
      id: '3d-printer-1',
      name: '3D Printer (Prusa)',
      description: t('youthMakerspace.highPrecisionFdmPrinterFor'),
      category: 'Printing',
      certificationRequired: true,
      available: 2,
      total: 3,
      icon: <Zap aria-hidden="true" className="w-6 h-6" />,
    },
    {
      id: 'laser-cutter',
      name: 'Laser Cutter',
      description: t('youthMakerspace.cutsAndEngravesWoodAcrylic'),
      category: 'Cutting',
      certificationRequired: true,
      available: 1,
      total: 1,
      icon: <Wrench aria-hidden="true" className="w-6 h-6" />,
    },
    {
      id: 'soldering-station',
      name: 'Soldering Station',
      description: t('youthMakerspace.forElectronicsAndCircuitBoard'),
      category: 'Electronics',
      certificationRequired: true,
      available: 4,
      total: 4,
      icon: <Zap aria-hidden="true" className="w-6 h-6" />,
    },
    {
      id: 'cnc-machine',
      name: 'CNC Machine',
      description: t('youthMakerspace.precisionMachiningForWoodAnd'),
      category: 'Machining',
      certificationRequired: true,
      available: 0,
      total: 1,
      icon: <Hammer aria-hidden="true" className="w-6 h-6" />,
    },
    {
      id: 'vinyl-cutter',
      name: 'Vinyl Cutter',
      description: t('youthMakerspace.cutVinylForDecalsStickers'),
      category: 'Cutting',
      certificationRequired: false,
      available: 2,
      total: 2,
      icon: <Wrench aria-hidden="true" className="w-6 h-6" />,
    },
    {
      id: 'sewing-machine',
      name: 'Sewing Machine',
      description: t('youthMakerspace.heavyDutySewingForTextile'),
      category: 'Textiles',
      certificationRequired: false,
      available: 3,
      total: 3,
      icon: <Hammer aria-hidden="true" className="w-6 h-6" />,
    },
  ], [t])
  const mockCertifications: Certification[] = useMemo(() => [
    {
      id: '1',
      type: '3D Printing Basics',
      description: t('youthMakerspace.learnSafeOperationOfD'),
      duration: '2 hours',
      status: 'completed',
      completedDate: '2024-01-15',
    },
    {
      id: '2',
      type: 'Laser Cutter Safety',
      description: t('youthMakerspace.masterLaserCutterSafetyAnd'),
      duration: '1.5 hours',
      status: 'in_progress',
    },
    {
      id: '3',
      type: 'Soldering & Electronics',
      description: t('youthMakerspace.learnSolderingBasicsAndCircuit'),
      duration: '2 hours',
      status: 'not_started',
    },
    {
      id: '4',
      type: 'CNC Machining Intro',
      description: t('youthMakerspace.introductionToCncMachineOperation'),
      duration: '3 hours',
      status: 'not_started',
    },
  ], [t])
  const [activeTab, setActiveTab] = useState<'equipment' | 'certifications' | 'reservations'>('equipment')
  const [selectedEquipment, setSelectedEquipment] = useState<string | null>(null)
  const [showReservationForm, setShowReservationForm] = useState(false)
  const [reservations, setReservations] = useState(mockReservations)

  const handleReserveEquipment = (equipmentId: string) => {
    setSelectedEquipment(equipmentId)
    setShowReservationForm(true)
  }

  const handleReservationSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const formData = new FormData(e.currentTarget)
    const newReservation: Reservation = {
      id: String(reservations.length + 1),
      equipmentId: selectedEquipment || '',
      equipmentName: equipment.find((e) => e.id === selectedEquipment)?.name || '',
      date: formData.get('date') as string,
      timeSlot: formData.get('timeSlot') as string,
      status: 'pending',
    }
    setReservations([...reservations, newReservation])
    setShowReservationForm(false)
  }

  return (
    <div className="min-h-screen bg-brand-cream dark:bg-brand-dark">
      {/* Header */}
      <div className="bg-brand-white dark:bg-earth-800 border-b border-brand-border dark:border-earth-700">
        <div className="max-w-6xl mx-auto px-4 py-8">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-brand-cream dark:bg-earth-800/30 rounded-xl">
              <Hammer aria-hidden="true" className="w-8 h-8 text-brand-accent dark:text-brand-accent-light" />
            </div>
            <div>
              <h1 className="text-3xl font-serif font-bold text-brand-dark dark:text-earth-50">
                Youth Makerspace
              </h1>
              <p className="text-brand-dark/70 dark:text-brand-cream/80 mt-1">
                Create, build, and innovate with our equipment and tools
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 py-8">
        {/* Info Banner */}
        <div className="bg-earth-50 dark:bg-earth-800/20 border border-earth-200 dark:border-earth-700 rounded-xl p-6 mb-8">
          <div className="flex gap-3">
            <AlertCircle aria-hidden="true" className="w-5 h-5 text-brand-accent dark:text-brand-accent-light flex-shrink-0 mt-0.5" />
            <div>
              <h3 className="font-semibold text-earth-900 dark:text-earth-200 mb-1">Youth Makerspace Hours</h3>
              <p className="text-earth-800 dark:text-brand-accent-light text-sm">
                Open Monday-Friday: 3 PM - 7 PM | Saturday: 10 AM - 4 PM | Closed Sundays. Most equipment requires certification. Sessions are free for library members!
              </p>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="border-b border-brand-border dark:border-earth-700 mb-8">
          <nav className="flex gap-6">
            {[
              { id: 'equipment', label: 'Equipment', icon: <Hammer aria-hidden="true" className="w-4 h-4" /> },
              { id: 'certifications', label: 'Certifications', icon: <Award aria-hidden="true" className="w-4 h-4" /> },
              { id: 'reservations', label: 'My Reservations', icon: <Calendar aria-hidden="true" className="w-4 h-4" /> },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as 'equipment' | 'certifications' | 'reservations')}
                className={`flex items-center gap-2 pb-3 border-b-2 transition-colors ${
                  activeTab === tab.id
                    ? 'border-earth-600 text-brand-accent dark:text-brand-accent-light'
                    : 'border-transparent text-brand-dark/70 dark:text-brand-cream/80 hover:text-brand-dark dark:hover:text-brand-border'
                }`}
              >
                {tab.icon}
                <span className="font-medium">{tab.label}</span>
              </button>
            ))}
          </nav>
        </div>

        {/* Equipment Tab */}
        {activeTab === 'equipment' && (
          <div className="grid md:grid-cols-2 gap-6">
            {equipment.map((item) => (
              <div
                key={item.id}
                className="bg-brand-white dark:bg-earth-800 rounded-xl p-6 border border-brand-border dark:border-earth-700 hover:shadow-md transition-shadow"
              >
                <div className="flex items-start justify-between mb-4">
                  <div className="p-3 bg-brand-cream dark:bg-earth-800/50 rounded-lg text-brand-accent dark:text-brand-accent-light">
                    {item.icon}
                  </div>
                  {item.certificationRequired && (
                    <span className="px-3 py-1 bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-300 rounded-full text-xs font-medium flex items-center gap-1">
                      <Lock aria-hidden="true" className="w-3 h-3" />
                      Cert Required
                    </span>
                  )}
                </div>

                <h3 className="text-lg font-semibold text-brand-dark dark:text-earth-50 mb-2">{item.name}</h3>
                <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80 mb-4">{item.description}</p>

                <div className="space-y-3 mb-4">
                  <div className="flex items-center gap-2 text-sm">
                    <span className="text-xs font-medium bg-brand-cream dark:bg-earth-800/50 text-brand-accent dark:text-brand-accent-light px-2 py-1 rounded">
                      {item.category}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2">
                      <Users aria-hidden="true" className="w-4 h-4 text-brand-dark/70 dark:text-brand-cream/80" />
                      <span className="text-brand-dark/70 dark:text-brand-cream/80">
                        {item.available}/{item.total} available
                      </span>
                    </div>
                    <div className="w-24 bg-brand-cream dark:bg-earth-800/50 rounded-full h-2">
                      <div
                        className="bg-brand-accent rounded-full h-2 transition-all"
                        style={{ width: `${(item.available / item.total) * 100}%` }}
                      />
                    </div>
                  </div>
                </div>

                <button
                  onClick={() => handleReserveEquipment(item.id)}
                  disabled={item.available === 0}
                  className={`w-full py-2 rounded-lg font-medium transition-colors flex items-center justify-center gap-2 ${
                    item.available === 0
                      ? 'bg-brand-border dark:bg-earth-700 text-brand-dark/50 dark:text-brand-cream/70 cursor-not-allowed'
                      : 'bg-brand-accent hover:bg-brand-accent/90 text-white'
                  }`}
                >
                  {item.available === 0 ? (
                    <>
                      <Lock aria-hidden="true" className="w-4 h-4" />
                      <span>Unavailable</span>
                    </>
                  ) : (
                    <>
                      <Plus aria-hidden="true" className="w-4 h-4" />
                      <span>Reserve</span>
                    </>
                  )}
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Certifications Tab */}
        {activeTab === 'certifications' && (
          <div className="space-y-4">
            {mockCertifications.map((cert) => (
              <div
                key={cert.id}
                className="bg-brand-white dark:bg-earth-800 rounded-xl p-6 border border-brand-border dark:border-earth-700"
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-start gap-4">
                    <div className="mt-1">
                      {cert.status === 'completed' ? (
                        <CheckCircle aria-hidden="true" className="w-6 h-6 text-green-600 dark:text-green-400" />
                      ) : cert.status === 'in_progress' ? (
                        <Clock aria-hidden="true" className="w-6 h-6 text-yellow-600 dark:text-yellow-400" />
                      ) : (
                        <Lock aria-hidden="true" className="w-6 h-6 text-brand-dark/50 dark:text-brand-cream/70" />
                      )}
                    </div>
                    <div className="flex-1">
                      <h3 className="font-semibold text-lg text-brand-dark dark:text-earth-50">{cert.type}</h3>
                      <p className="text-brand-dark/70 dark:text-brand-cream/80 text-sm mb-2">{cert.description}</p>
                      <p className="text-xs text-brand-dark/70 dark:text-brand-cream/80">Duration: {cert.duration}</p>
                      {cert.completedDate && (
                        <p className="text-xs text-green-600 dark:text-green-400 mt-1">
                          Completed: {cert.completedDate}
                        </p>
                      )}
                    </div>
                  </div>
                  <span className={`px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap ${getStatusColor(cert.status)}`}>
                    {cert.status === 'completed'
                      ? 'Completed'
                      : cert.status === 'in_progress'
                        ? 'In Progress'
                        : 'Not Started'}
                  </span>
                </div>

                <div className="flex gap-3 pt-4 border-t border-brand-border dark:border-earth-700">
                  {cert.status === 'not_started' && (
                    <button className="flex-1 px-4 py-2 bg-brand-accent hover:bg-brand-accent/90 text-white rounded-lg font-medium transition-colors flex items-center justify-center gap-2">
                      <Plus aria-hidden="true" className="w-4 h-4" />
                      Enroll
                    </button>
                  )}
                  {cert.status === 'in_progress' && (
                    <button className="flex-1 px-4 py-2 bg-brand-accent hover:bg-brand-accent/90 text-white rounded-lg font-medium transition-colors flex items-center justify-center gap-2">
                      <ArrowRight aria-hidden="true" className="w-4 h-4" />
                      Continue
                    </button>
                  )}
                  <button className="flex-1 px-4 py-2 bg-brand-cream dark:bg-earth-800/50 text-brand-dark dark:text-brand-cream/80 border border-brand-border dark:border-earth-700 rounded-lg font-medium hover:bg-brand-cream transition-colors">
                    Learn More
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Reservations Tab */}
        {activeTab === 'reservations' && (
          <div className="space-y-6">
            {!showReservationForm ? (
              <>
                <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-6 border border-brand-border dark:border-earth-700">
                  <h2 className="text-xl font-serif font-bold text-brand-dark dark:text-earth-50 mb-4">
                    Your Reservations ({reservations.length})
                  </h2>

                  {reservations.length > 0 ? (
                    <div className="space-y-4">
                      {reservations.map((reservation) => (
                        <div
                          key={reservation.id}
                          className="p-4 bg-brand-cream dark:bg-earth-800/50 rounded-lg border border-brand-border dark:border-earth-700 flex items-start justify-between"
                        >
                          <div className="flex-1">
                            <h3 className="font-semibold text-brand-dark dark:text-earth-50">{reservation.equipmentName}</h3>
                            <div className="flex flex-wrap gap-4 text-sm text-brand-dark/70 dark:text-brand-cream/80 mt-2">
                              <div className="flex items-center gap-2">
                                <Calendar aria-hidden="true" className="w-4 h-4" />
                                <span>{reservation.date}</span>
                              </div>
                              <div className="flex items-center gap-2">
                                <Clock aria-hidden="true" className="w-4 h-4" />
                                <span>{reservation.timeSlot}</span>
                              </div>
                            </div>
                          </div>
                          <span className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(reservation.status)}`}>
                            {reservation.status.charAt(0).toUpperCase() + reservation.status.slice(1)}
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-center py-8 text-brand-dark/70 dark:text-brand-cream/80">
                      You haven't made any reservations yet
                    </p>
                  )}
                </div>
              </>
            ) : (
              <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-6 border border-brand-border dark:border-earth-700">
                <h2 className="text-xl font-serif font-bold text-brand-dark dark:text-earth-50 mb-4">
                  Reserve {equipment.find((e) => e.id === selectedEquipment)?.name}
                </h2>
                <form onSubmit={handleReservationSubmit} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-brand-dark dark:text-earth-50 mb-2">Date</label>
                    <input
                      type="date"
                      name="date"
                      required
                      className="w-full px-4 py-2 border border-brand-border dark:border-earth-700 rounded-xl bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-earth-50 focus:ring-2 focus:ring-brand-accent focus:border-transparent"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-brand-dark dark:text-earth-50 mb-2">Time Slot</label>
                    <select
                      name="timeSlot"
                      required
                      className="w-full px-4 py-2 border border-brand-border dark:border-earth-700 rounded-xl bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-earth-50 focus:ring-2 focus:ring-brand-accent focus:border-transparent"
                    >
                      <option>3:00 PM - 5:00 PM</option>
                      <option>5:00 PM - 7:00 PM</option>
                      <option>10:00 AM - 12:00 PM (Saturday)</option>
                      <option>12:00 PM - 2:00 PM (Saturday)</option>
                    </select>
                  </div>
                  <div className="flex gap-3">
                    <button
                      type="submit"
                      className="flex-1 px-4 py-2 bg-brand-accent hover:bg-brand-accent/90 text-white rounded-lg font-medium transition-colors"
                    >
                      Confirm Reservation
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowReservationForm(false)}
                      className="flex-1 px-4 py-2 bg-brand-cream dark:bg-earth-800/50 text-brand-dark dark:text-brand-cream/80 border border-brand-border dark:border-earth-700 rounded-lg font-medium hover:bg-brand-cream transition-colors"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
