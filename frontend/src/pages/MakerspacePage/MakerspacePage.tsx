import * as Sentry from "@sentry/browser"
import { useState, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  Cpu,
  ExternalLink,
  Box,
  Scissors,
  Zap,
  Video,
  Calendar,
  Clock,
  MapPin,
  Users,
  Wrench,
  Info,
  Loader2,
  Upload,
  FileText,
  DollarSign,
  CheckCircle,
  AlertCircle,
  ArrowRight,
  Award,
} from 'lucide-react'
import { getEvents, type Event } from '@/api/api'
import {
  getResources,
  getCertificationTypes,
  getMyCertifications,
  enrollInCertification,
  getMyReservations,
  createReservation,
  getMyJobs,
  submitJob,
  uploadJobFile,
  getQueueStatus,
  getResourceOperatingHours,
  getWorkshops,
  type Workshop,
} from '@/api/makerspace-api'
import RegistrationModal from '@/components/RegistrationModal'
import toast from 'react-hot-toast'
import { useAuth } from '@/contexts/AuthContext'
import { useTranslation } from '@/i18n'

type TabId = 'equipment' | 'booking' | 'workshops' | 'certifications' | 'my-jobs'

interface QuickLink {
  name: string
  url: string
}

interface QuickAccessSection {
  title: string
  icon: React.ReactNode
  links: QuickLink[]
}

const quickAccessSections: QuickAccessSection[] = [
  {
    title: '3D Printing',
    icon: <Box aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />,
    links: [
      { name: 'Getting Started Guide', url: '#' },
      { name: 'File Preparation Tips', url: '#' },
      { name: 'Material Guidelines', url: '#' },
    ],
  },
  {
    title: 'Laser Cutting',
    icon: <Scissors aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />,
    links: [
      { name: 'Safety Certification', url: '#' },
      { name: 'Design Templates', url: '#' },
      { name: 'Material Compatibility', url: '#' },
    ],
  },
  {
    title: 'Electronics Lab',
    icon: <Zap aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />,
    links: [
      { name: 'Arduino Starter Guide', url: '#' },
      { name: 'Soldering Basics', url: '#' },
      { name: 'Component Library', url: '#' },
    ],
  },
  {
    title: 'Media Studio',
    icon: <Video aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />,
    links: [
      { name: 'Studio Booking', url: '#' },
      { name: 'Equipment List', url: '#' },
      { name: 'Recording Tips', url: '#' },
    ],
  },
]

/**
 * Default time slots for makerspace equipment reservations (fallback).
 */
const DEFAULT_TIME_SLOTS = [
  '9:00 AM - 11:00 AM',
  '11:00 AM - 1:00 PM',
  '1:00 PM - 3:00 PM',
  '3:00 PM - 5:00 PM',
  '5:00 PM - 7:00 PM',
]

/**
 * Generate time slots from operating hours
 * @param openTime - Opening time in HH:MM format (24-hour)
 * @param closeTime - Closing time in HH:MM format (24-hour)
 * @param slotDurationMinutes - Duration of each slot in minutes (default: 120)
 * @returns Array of time slot strings
 */
function generateTimeSlotsFromHours(
  openTime: string,
  closeTime: string,
  slotDurationMinutes: number = 120
): string[] {
  const slots: string[] = []

  const [openHour = 0, openMin = 0] = openTime.split(':').map(Number)
  const [closeHour = 0, closeMin = 0] = closeTime.split(':').map(Number)

  const openMinutes = openHour * 60 + openMin
  const closeMinutes = closeHour * 60 + closeMin

  for (let startMinutes = openMinutes; startMinutes + slotDurationMinutes <= closeMinutes; startMinutes += slotDurationMinutes) {
    const endMinutes = startMinutes + slotDurationMinutes

    const formatTime = (minutes: number): string => {
      const hours = Math.floor(minutes / 60)
      const mins = minutes % 60
      const period = hours >= 12 ? 'PM' : 'AM'
      const displayHours = hours > 12 ? hours - 12 : hours === 0 ? 12 : hours
      return mins === 0 ? `${displayHours}:00 ${period}` : `${displayHours}:${mins.toString().padStart(2, '0')} ${period}`
    }

    slots.push(`${formatTime(startMinutes)} - ${formatTime(endMinutes)}`)
  }

  return slots
}

export default function MakerspacePage(): React.ReactElement {
  const { t } = useTranslation()
  const [activeTab, setActiveTab] = useState<TabId>('equipment')
  const [selectedEquipment, setSelectedEquipment] = useState<number | ''>('')
  const [selectedDate, setSelectedDate] = useState<string>('')
  const [selectedTime, setSelectedTime] = useState<string>('')
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null)
  const [jobFile, setJobFile] = useState<File | null>(null)
  const [jobNotes, setJobNotes] = useState('')
  const [jobProjectName, setJobProjectName] = useState('')
  const [selectedJobResource, setSelectedJobResource] = useState<number | ''>('')
  const [timeSlots, setTimeSlots] = useState<string[]>(DEFAULT_TIME_SLOTS)

  const queryClient = useQueryClient()
  const { token, isAuthenticated } = useAuth()

  // Fetch makerspace resources from API
  const { data: resourcesData, isLoading: resourcesLoading } = useQuery({
    queryKey: ['makerspace', 'resources'],
    queryFn: () => getResources(),
  })

  // Fetch certification types
  const { data: certTypesData, isLoading: certTypesLoading } = useQuery({
    queryKey: ['makerspace', 'certification-types'],
    queryFn: () => getCertificationTypes(),
  })

  // Fetch user's certifications
  const { data: myCertsData, isLoading: myCertsLoading } = useQuery({
    queryKey: ['makerspace', 'my-certifications'],
    queryFn: () => {
      if (!token) {
        throw new Error('Not authenticated')
      }
      return getMyCertifications(token)
    },
    enabled: !!token,
  })

  // Fetch user's reservations
  const { data: myReservationsData, isLoading: reservationsLoading } = useQuery({
    queryKey: ['makerspace', 'my-reservations'],
    queryFn: () => {
      if (!token) {
        throw new Error('Not authenticated')
      }
      return getMyReservations(token)
    },
    enabled: !!token,
  })

  // Fetch user's jobs
  const { data: myJobsData, isLoading: jobsLoading } = useQuery({
    queryKey: ['makerspace', 'my-jobs'],
    queryFn: () => {
      if (!token) {
        throw new Error('Not authenticated')
      }
      return getMyJobs(token)
    },
    enabled: !!token,
  })

  // Fetch makerspace workshops from the makerspace API
  const { data: workshopsData, isLoading: workshopsLoading } = useQuery({
    queryKey: ['makerspace', 'workshops'],
    queryFn: () => getWorkshops(),
  })

  // Fetch queue status
  const { data: queueData } = useQuery({
    queryKey: ['makerspace', 'queue'],
    queryFn: () => getQueueStatus(),
  })

  // Fetch operating hours and generate dynamic time slots when resource and date are selected
  const { data: operatingHoursData } = useQuery({
    queryKey: ['makerspace', 'operating-hours', selectedEquipment],
    queryFn: () => getResourceOperatingHours(selectedEquipment as number),
    enabled: typeof selectedEquipment === 'number',
  })

  // Effect to generate time slots when resource or date changes
  useEffect(() => {
    if (operatingHoursData && selectedDate) {
      try {
        // Generate slots based on operating hours
        const slots = generateTimeSlotsFromHours(
          operatingHoursData.available_from,
          operatingHoursData.available_until,
          operatingHoursData.min_reservation_hours * 60
        )
        setTimeSlots(slots)
      } catch (error: unknown) {
        Sentry.captureException(error instanceof Error ? error : new Error(String(error)))
        setTimeSlots(DEFAULT_TIME_SLOTS)
      }
    } else {
      setTimeSlots(DEFAULT_TIME_SLOTS)
    }
  }, [operatingHoursData, selectedDate])

  // Mutation for creating reservations
  const createReservationMutation = useMutation({
    mutationFn: (data: Parameters<typeof createReservation>[1]) => {
      if (!token) {
        throw new Error('Please sign in to book equipment.')
      }
      return createReservation(token, data)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['makerspace', 'my-reservations'] })
      toast.success('Reservation created successfully!')
      setSelectedEquipment('')
      setSelectedDate('')
      setSelectedTime('')
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to create reservation')
    },
  })

  // Mutation for enrolling in certification
  const enrollMutation = useMutation({
    mutationFn: (certificationTypeId: number) => {
      if (!token) {
        throw new Error('Please sign in to enroll in certification.')
      }
      return enrollInCertification(token, certificationTypeId)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['makerspace', 'my-certifications'] })
      toast.success(t('makerspace.enrolledInCertificationSuccessfully'))
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to enroll in certification')
    },
  })

  // Mutation for submitting jobs
  const submitJobMutation = useMutation({
    mutationFn: async ({
      resourceId,
      file,
      notes,
      projectName,
    }: {
      resourceId: number
      file: File
      notes: string
      projectName: string
    }) => {
      if (!token) {
        throw new Error('Please sign in to submit a job.')
      }
      const job = await submitJob(token, {
        resource_id: resourceId,
        project_name: projectName,
        notes,
      })
      await uploadJobFile(token, job.id, file)
      return job
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['makerspace', 'my-jobs'] })
      toast.success(t('makerspace.jobSubmittedSuccessfullyStaffWill'))
      setJobFile(null)
      setJobNotes('')
      setJobProjectName('')
      setSelectedJobResource('')
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to submit job')
    },
  })

  const tabs: { id: TabId; label: string; icon: React.ReactNode }[] = [
    { id: 'equipment', label: 'Equipment', icon: <Wrench aria-hidden="true" className="w-4 h-4" /> },
    { id: 'booking', label: 'Book a Session', icon: <Calendar aria-hidden="true" className="w-4 h-4" /> },
    { id: 'certifications', label: 'Certifications', icon: <Award aria-hidden="true" className="w-4 h-4" /> },
    { id: 'my-jobs', label: 'My Jobs', icon: <FileText aria-hidden="true" className="w-4 h-4" /> },
    { id: 'workshops', label: 'Workshops', icon: <Users aria-hidden="true" className="w-4 h-4" /> },
  ]

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'available':
        return (
          <span className="px-2 py-0.5 rounded text-xs font-medium bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400">
            Available
          </span>
        )
      case 'in_use':
        return (
          <span className="px-2 py-0.5 rounded text-xs font-medium bg-lsc-cream dark:bg-lsc-dark/30 text-lsc-orange dark:text-lsc-orange-light">
            In Use
          </span>
        )
      case 'maintenance':
        return (
          <span className="px-2 py-0.5 rounded text-xs font-medium bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400">
            Maintenance
          </span>
        )
      case 'offline':
        return (
          <span className="px-2 py-0.5 rounded text-xs font-medium bg-earth-100 dark:bg-earth-900/30 text-earth-700 dark:text-earth-300">
            Offline
          </span>
        )
      default:
        return null
    }
  }

  const getJobStatusBadge = (status: string) => {
    const statusMap: Record<string, { bg: string; text: string; label: string }> = {
      pending_review: { bg: 'bg-yellow-100 dark:bg-yellow-900/30', text: 'text-yellow-700 dark:text-yellow-400', label: 'Pending Review' },
      approved: { bg: 'bg-earth-100 dark:bg-earth-800/30', text: 'text-lsc-orange dark:text-lsc-orange-light', label: 'Approved' },
      queued: { bg: 'bg-purple-100 dark:bg-purple-900/30', text: 'text-purple-700 dark:text-purple-400', label: 'In Queue' },
      in_progress: { bg: 'bg-orange-100 dark:bg-orange-900/30', text: 'text-orange-700 dark:text-orange-400', label: 'Printing' },
      completed: { bg: 'bg-green-100 dark:bg-green-900/30', text: 'text-green-700 dark:text-green-400', label: 'Completed' },
      ready_pickup: { bg: 'bg-teal-100 dark:bg-teal-900/30', text: 'text-teal-700 dark:text-teal-400', label: 'Ready for Pickup' },
      picked_up: { bg: 'bg-earth-100 dark:bg-earth-900/30', text: 'text-earth-700 dark:text-earth-300', label: 'Picked Up' },
      cancelled: { bg: 'bg-red-100 dark:bg-red-900/30', text: 'text-red-700 dark:text-red-400', label: 'Cancelled' },
      failed: { bg: 'bg-red-100 dark:bg-red-900/30', text: 'text-red-700 dark:text-red-400', label: 'Failed' },
    }
    const config = statusMap[status]! ?? statusMap.pending_review ?? { bg: 'bg-earth-100 dark:bg-earth-900/30', text: 'text-earth-700 dark:text-earth-300', label: 'Unknown' }
    return (
      <span className={`px-2 py-0.5 rounded text-xs font-medium ${config.bg} ${config.text}`}>
        {config.label}
      </span>
    )
  }

  const handleBookingSubmit = () => {
    if (!selectedEquipment || !selectedDate || !selectedTime) return
    if (!isAuthenticated) {
      toast.error(t('makerspace.pleaseSignInToBook'))
      return
    }

    // Parse time slot to get start and end times
    const [startStr, endStr] = selectedTime.split(' - ')
    const startTime = new Date(`${selectedDate} ${startStr}`)
    const endTime = new Date(`${selectedDate} ${endStr}`)

    createReservationMutation.mutate({
      resource_id: selectedEquipment as number,
      start_time: startTime.toISOString(),
      end_time: endTime.toISOString(),
      notes: '',
    })
  }

  const handleJobSubmit = () => {
    if (!selectedJobResource || !jobFile || !jobProjectName) return
    if (!isAuthenticated) {
      toast.error(t('makerspace.pleaseSignInToSubmit'))
      return
    }
    submitJobMutation.mutate({
      resourceId: selectedJobResource as number,
      file: jobFile,
      notes: jobNotes,
      projectName: jobProjectName,
    })
  }

  // Filter resources for job submission (only 3D printers, CNC, etc.)
  const jobCapableResources = resourcesData?.items?.filter(resource =>
    resource.resource_type === '3d_printer' || resource.resource_type === 'cnc_router'
  ) || []

  // Check if user has certification for a resource
  const hasResourceCertification = (resourceId: number): boolean => {
    const resource = resourcesData?.items?.find(r => r.id === resourceId)
    if (!resource || !resource.requires_certification) return true
    if (!resource.certification_type_id) return false
    return (
      myCertsData?.some(cert =>
        cert.status === 'active' &&
        cert.certification_type_id === resource.certification_type_id
      ) || false
    )
  }

  return (
    <div className="min-h-screen bg-lsc-cream dark:bg-lsc-dark">
      {/* Header */}
      <div className="bg-lsc-white dark:bg-earth-800 border-b border-lsc-border dark:border-earth-700">
        <div className="max-w-6xl mx-auto px-4 py-8">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-lsc-cream dark:bg-earth-800/30 rounded-xl">
              <Cpu aria-hidden="true" className="w-8 h-8 text-lsc-orange dark:text-lsc-orange-light" />
            </div>
            <div>
              <h1 className="text-3xl font-serif font-bold text-lsc-dark dark:text-earth-50">
                The Workshop
              </h1>
              <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mt-1">
                3D printers, laser cutters, sewing machines, recording studios, and electronics labs. All free. All yours.
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 py-8">
        {/* Quick Access */}
        <div className="bg-lsc-cream dark:bg-lsc-brown/20 rounded-xl p-6 mb-8">
          <div className="flex items-center gap-2 mb-6">
            <ExternalLink aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light dark:text-lsc-cream/70" />
            <h2 className="text-lg font-semibold text-lsc-dark dark:text-earth-50">
              Jump Right In
            </h2>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {quickAccessSections.map((section) => (
              <div
                key={section.title}
                className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 border border-lsc-border dark:border-earth-700"
              >
                <div className="flex items-center gap-2 mb-3">
                  {section.icon}
                  <h3 className="font-medium text-lsc-dark dark:text-earth-50">{section.title}</h3>
                </div>
                <ul className="space-y-2">
                  {section.links.map((link) => (
                    <li key={link.name}>
                      <a
                        href={link.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sm text-lsc-orange dark:text-lsc-orange-light hover:text-lsc-orange dark:hover:text-lsc-orange flex items-center gap-1"
                      >
                        {link.name}
                        <ExternalLink aria-hidden="true" className="w-3 h-3" />
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        {/* Queue Status Banner */}
        {queueData && queueData.total_jobs > 0 && (
          <div className="bg-earth-50 dark:bg-earth-800/20 border border-earth-200 dark:border-earth-700 rounded-xl p-4 mb-6">
            <div className="flex items-center gap-3">
              <Clock className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />
              <div>
                <p className="text-sm font-medium text-earth-800 dark:text-lsc-orange-light/80">
                  Current Print Queue: {queueData.total_jobs} job{queueData.total_jobs > 1 ? 's' : ''} waiting
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Tabs */}
        <div className="border-b border-lsc-border dark:border-earth-700 mb-6">
          <nav className="flex gap-2 sm:gap-3 md:gap-6 overflow-x-auto">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-1 sm:gap-2 px-2 sm:px-3 md:px-4 pb-3 border-b-2 transition-colors whitespace-nowrap flex-shrink-0 text-xs sm:text-sm md:text-base ${
                  activeTab === tab.id
                    ? 'border-earth-600 text-lsc-orange dark:text-lsc-orange-light'
                    : 'border-transparent text-lsc-dark/70 dark:text-lsc-cream/80 hover:text-lsc-dark dark:hover:text-lsc-border'
                }`}
              >
                {tab.icon}
                <span className="font-medium">{tab.label}</span>
              </button>
            ))}
          </nav>
        </div>

        {/* Tab Content */}
        {activeTab === 'equipment' && (
          <div>
            {/* Info Banner */}
            <div className="bg-lsc-cream dark:bg-earth-800/20 border border-lsc-border dark:border-earth-700 rounded-xl p-4 mb-6">
              <div className="flex items-start gap-3">
                <Info aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light mt-0.5" />
                <div>
                  <p className="text-sm text-lsc-dark dark:text-lsc-cream">
                    <strong>{t('makerspace.firstTimeUsingTheMakerspace')}</strong> Some equipment requires a brief certification course before use.
                    Check the requirements below and sign up for a workshop to get certified!
                  </p>
                </div>
              </div>
            </div>

            {/* Equipment Grid */}
            {resourcesLoading ? (
              <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-8 border border-lsc-border dark:border-earth-700 text-center">
                <Loader2 className="w-8 h-8 motion-safe:animate-spin mx-auto text-lsc-orange mb-2" />
                <p className="text-lsc-dark/70 dark:text-lsc-cream/80">Loading equipment...</p>
              </div>
            ) : resourcesData?.items && resourcesData.items.length > 0 ? (
              <div className="grid md:grid-cols-2 gap-4">
                {resourcesData.items.map((resource) => (
                  <div
                    key={resource.id}
                    className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700"
                  >
                    <div className="flex justify-between items-start mb-3">
                      <div>
                        <h3 className="font-semibold text-lg text-lsc-dark dark:text-earth-50">
                          {resource.name}
                        </h3>
                        <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
                          {resource.resource_type.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
                        </p>
                      </div>
                      {getStatusBadge(resource.status)}
                    </div>
                    {resource.location && (
                      <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mb-3 flex items-center gap-1">
                        <MapPin className="w-3 h-3" /> {resource.location}
                      </p>
                    )}
                    {resource.hourly_cost && (
                      <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mb-3 flex items-center gap-1">
                        <DollarSign className="w-3 h-3" /> ${resource.hourly_cost}/hour
                      </p>
                    )}
                    <div className="flex items-center justify-between">
                      {resource.requires_certification ? (
                        <span className="text-xs text-lsc-orange dark:text-lsc-orange-light flex items-center gap-1">
                          <Info aria-hidden="true" className="w-3 h-3" />
                          Certification required
                          {hasResourceCertification(resource.id) && (
                            <CheckCircle className="w-3 h-3 text-green-500 ml-1" />
                          )}
                        </span>
                      ) : (
                        <span />
                      )}
                      <button
                        onClick={() => {
                          setSelectedEquipment(resource.id)
                          setActiveTab('booking')
                        }}
                        disabled={resource.status !== 'available'}
                        className={`px-4 py-2 rounded-xl text-sm font-medium transition-colors ${
                          resource.status === 'available'
                            ? 'bg-lsc-orange hover:bg-lsc-orange/90 text-white'
                            : 'bg-lsc-cream dark:bg-lsc-brown text-lsc-dark/70 dark:text-lsc-cream/70 cursor-not-allowed'
                        }`}
                      >
                        Book Now
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-8 border border-lsc-border dark:border-earth-700 text-center">
                <Wrench className="w-12 h-12 mx-auto text-lsc-border dark:text-lsc-cream/70 mb-3" />
                <p className="text-lsc-dark/70 dark:text-lsc-cream/80">
                  No equipment available at this time.
                </p>
              </div>
            )}
          </div>
        )}

        {activeTab === 'booking' && (
          <div>
            {/* Booking Form */}
            <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700">
              <h3 className="font-semibold text-lg text-lsc-dark dark:text-earth-50 mb-6">
                Reserve Equipment Time
              </h3>

              <div className="space-y-6">
                {/* Equipment Selection */}
                <div>
                  <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-2">
                    Select Equipment
                  </label>
                  <select
                    value={selectedEquipment}
                    onChange={(e) => setSelectedEquipment(e.target.value ? Number(e.target.value) : '')}
                    className="w-full px-4 py-2.5 border border-lsc-border dark:border-earth-700 rounded-xl bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-earth-50 focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
                  >
                    <option value="">Choose equipment...</option>
                    {resourcesData?.items
                      ?.filter((r) => r.status === 'available')
                      .map((resource) => (
                        <option key={resource.id} value={resource.id}>
                          {resource.name} - {resource.resource_type.replace('_', ' ')}
                          {resource.requires_certification && !hasResourceCertification(resource.id) ? ' (Certification Required)' : ''}
                        </option>
                      ))}
                  </select>
                  {selectedEquipment && !hasResourceCertification(selectedEquipment as number) && (
                    <p className="text-xs text-red-500 mt-1 flex items-center gap-1">
                      <AlertCircle className="w-3 h-3" />
                      You need certification for this equipment. Visit the Certifications tab to enroll.
                    </p>
                  )}
                </div>

                {/* Date Selection */}
                <div>
                  <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-2">
                    Select Date
                  </label>
                  <input
                    type="date"
                    value={selectedDate}
                    onChange={(e) => setSelectedDate(e.target.value)}
                    min={new Date().toISOString().split('T')[0]}
                    className="w-full px-4 py-2.5 border border-lsc-border dark:border-earth-700 rounded-xl bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-earth-50 focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
                  />
                </div>

                {/* Time Selection */}
                <div>
                  <label id="time-slot-label" className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-2">
                    Select Time Slot
                  </label>
                  <div
                    role="listbox"
                    aria-labelledby="time-slot-label"
                    aria-required="true"
                    className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3"
                  >
                    {timeSlots.map((slot, index) => (
                      <button
                        key={slot}
                        role="option"
                        aria-selected={selectedTime === slot}
                        tabIndex={selectedTime === slot || (!selectedTime && index === 0) ? 0 : -1}
                        onClick={() => setSelectedTime(slot)}
                        onKeyDown={(e) => {
                          if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
                            e.preventDefault()
                            const nextIndex = (index + 1) % timeSlots.length
                            const nextSlot = timeSlots[nextIndex]
                            if (nextSlot) setSelectedTime(nextSlot)
                          } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
                            e.preventDefault()
                            const prevIndex = (index - 1 + timeSlots.length) % timeSlots.length
                            const prevSlot = timeSlots[prevIndex]
                            if (prevSlot) setSelectedTime(prevSlot)
                          }
                        }}
                        className={`px-3 py-2 rounded-xl text-sm font-medium border transition-colors focus:outline-none focus:ring-2 focus:ring-lsc-orange focus:ring-offset-2 ${
                          selectedTime === slot
                            ? 'bg-lsc-orange text-white border-earth-600'
                            : 'bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream/80 border-lsc-border dark:border-earth-700 hover:border-earth-400'
                        }`}
                      >
                        {slot}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Booking Rules */}
                <div className="bg-lsc-cream dark:bg-lsc-brown/20 rounded-xl p-4">
                  <h4 className="font-medium text-lsc-dark dark:text-earth-50 mb-2">Booking Guidelines</h4>
                  <ul className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80 space-y-1">
                    <li>{t('makerspace.sessionsAreLimitedToHours')}</li>
                    <li>{t('makerspace.cancelAtLeastHoursIn')}</li>
                    <li>{t('makerspace.bringYourOwnMaterialsOr')}</li>
                    <li>{t('makerspace.libraryCardRequiredForAll')}</li>
                  </ul>
                </div>

                {/* Submit Button */}
                <button
                  onClick={handleBookingSubmit}
                  disabled={!selectedEquipment || !selectedDate || !selectedTime || createReservationMutation.isPending}
                  className={`w-full px-6 py-3 rounded-xl font-medium transition-colors flex items-center justify-center gap-2 ${
                    selectedEquipment && selectedDate && selectedTime && !createReservationMutation.isPending
                      ? 'bg-lsc-orange hover:bg-lsc-orange/90 text-white'
                      : 'bg-lsc-cream dark:bg-lsc-brown text-lsc-dark/70 dark:text-lsc-cream/70 cursor-not-allowed'
                  }`}
                >
                  {createReservationMutation.isPending ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Creating Reservation...
                    </>
                  ) : (
                    'Confirm Booking'
                  )}
                </button>
              </div>
            </div>

            {/* My Bookings Section */}
            <div className="mt-8">
              <h3 className="font-semibold text-lg text-lsc-dark dark:text-earth-50 mb-4">
                Your Upcoming Reservations
              </h3>
              {reservationsLoading ? (
                <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-8 border border-lsc-border dark:border-earth-700 text-center">
                  <Loader2 className="w-8 h-8 motion-safe:animate-spin mx-auto text-lsc-orange mb-2" />
                  <p className="text-lsc-dark/70 dark:text-lsc-cream/80">Loading reservations...</p>
                </div>
              ) : myReservationsData?.items && myReservationsData.items.length > 0 ? (
                <div className="space-y-3">
                  {myReservationsData.items.map((reservation) => (
                    <div
                      key={reservation.id}
                      className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 border border-lsc-border dark:border-earth-700"
                    >
                      <div className="flex justify-between items-start">
                        <div>
                          <h4 className="font-medium text-lsc-dark dark:text-earth-50">
                            {reservation.resource_name || 'Equipment'}
                          </h4>
                          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
                            {new Date(reservation.start_time).toLocaleDateString('en-US', {
                              weekday: 'short',
                              month: 'short',
                              day: 'numeric',
                            })}{' '}
                            {new Date(reservation.start_time).toLocaleTimeString('en-US', {
                              hour: 'numeric',
                              minute: '2-digit',
                            })}{' '}
                            -{' '}
                            {new Date(reservation.end_time).toLocaleTimeString('en-US', {
                              hour: 'numeric',
                              minute: '2-digit',
                            })}
                          </p>
                        </div>
                        {getStatusBadge(reservation.status)}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-8 border border-lsc-border dark:border-earth-700 text-center">
                  <Calendar aria-hidden="true" className="w-12 h-12 mx-auto text-lsc-border dark:text-lsc-cream/70 mb-3" />
                  <p className="text-lsc-dark/70 dark:text-lsc-cream/80">
                    No upcoming reservations. Reserve equipment time above!
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'certifications' && (
          <div>
            {/* Info Banner */}
            <div className="bg-lsc-cream dark:bg-earth-800/20 border border-lsc-border dark:border-earth-700 rounded-xl p-4 mb-6">
              <div className="flex items-start gap-3">
                <Award aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light mt-0.5" />
                <div>
                  <p className="text-sm text-lsc-dark dark:text-lsc-cream">
                    <strong>Certifications</strong> are required for certain equipment. Complete the training and get certified to unlock access!
                  </p>
                </div>
              </div>
            </div>

            {/* My Certifications */}
            <div className="mb-8">
              <h3 className="font-semibold text-lg text-lsc-dark dark:text-earth-50 mb-4">
                Your Certifications
              </h3>
              {myCertsLoading ? (
                <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-8 border border-lsc-border dark:border-earth-700 text-center">
                  <Loader2 className="w-8 h-8 motion-safe:animate-spin mx-auto text-lsc-orange mb-2" />
                  <p className="text-lsc-dark/70 dark:text-lsc-cream/80">Loading certifications...</p>
                </div>
              ) : myCertsData && myCertsData.length > 0 ? (
                <div className="grid md:grid-cols-2 gap-4">
                  {myCertsData.map((cert) => (
                    <div
                      key={cert.id}
                      className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 border border-lsc-border dark:border-earth-700"
                    >
                      <div className="flex justify-between items-start">
                        <div>
                          <h4 className="font-medium text-lsc-dark dark:text-earth-50">
                            {cert.certification_type_name || 'Certification'}
                          </h4>
                          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
                            {cert.status === 'active' ? (
                              <span className="flex items-center gap-1 text-green-600 dark:text-green-400">
                                <CheckCircle className="w-4 h-4" /> Active
                                {cert.expires_at && ` until ${new Date(cert.expires_at).toLocaleDateString()}`}
                              </span>
                            ) : (
                              <span className="capitalize">{cert.status}</span>
                            )}
                          </p>
                        </div>
                        {cert.status === 'active' && (
                          <Award className="w-6 h-6 text-lsc-orange" />
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-8 border border-lsc-border dark:border-earth-700 text-center">
                  <Award className="w-12 h-12 mx-auto text-lsc-border dark:text-lsc-cream/70 mb-3" />
                  <p className="text-lsc-dark/70 dark:text-lsc-cream/80">
                    You don't have any certifications yet. Enroll below to get started!
                  </p>
                </div>
              )}
            </div>

            {/* Available Certifications */}
            <div>
              <h3 className="font-semibold text-lg text-lsc-dark dark:text-earth-50 mb-4">
                Available Certification Programs
              </h3>
              {certTypesLoading ? (
                <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-8 border border-lsc-border dark:border-earth-700 text-center">
                  <Loader2 className="w-8 h-8 motion-safe:animate-spin mx-auto text-lsc-orange mb-2" />
                  <p className="text-lsc-dark/70 dark:text-lsc-cream/80">Loading certification types...</p>
                </div>
              ) : certTypesData && certTypesData.length > 0 ? (
                <div className="grid md:grid-cols-2 gap-4">
                  {certTypesData.map((certType) => {
                    const isEnrolled = myCertsData?.some(c => c.certification_type_id === certType.id)
                    return (
                      <div
                        key={certType.id}
                        className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700"
                      >
                        <h4 className="font-semibold text-lsc-dark dark:text-earth-50 mb-2">
                          {certType.name}
                        </h4>
                        <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mb-4">
                          {certType.description}
                        </p>
                        {certType.training_duration_hours && (
                          <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mb-3">
                            Duration: ~{certType.training_duration_hours} hour{Number(certType.training_duration_hours) > 1 ? 's' : ''}
                          </p>
                        )}
                        <button
                          onClick={() => enrollMutation.mutate(certType.id)}
                          disabled={isEnrolled || enrollMutation.isPending}
                          className={`w-full px-4 py-2 rounded-xl text-sm font-medium transition-colors ${
                            isEnrolled
                              ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 cursor-not-allowed'
                              : 'bg-lsc-orange hover:bg-lsc-orange/90 text-white'
                          }`}
                        >
                          {isEnrolled ? 'Already Enrolled' : 'Enroll Now'}
                        </button>
                      </div>
                    )
                  })}
                </div>
              ) : (
                <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-8 border border-lsc-border dark:border-earth-700 text-center">
                  <Award className="w-12 h-12 mx-auto text-lsc-border dark:text-lsc-cream/70 mb-3" />
                  <p className="text-lsc-dark/70 dark:text-lsc-cream/80">
                    No certification programs available at this time.
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'my-jobs' && (
          <div>
            {/* Submit New Job */}
            <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700 mb-8">
              <h3 className="font-semibold text-lg text-lsc-dark dark:text-earth-50 mb-6">
                Submit a New Print Job
              </h3>

              <div className="space-y-6">
                {/* Resource Selection */}
                <div>
                  <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-2">
                    Select Machine
                  </label>
                  <select
                    value={selectedJobResource}
                    onChange={(e) => setSelectedJobResource(e.target.value ? Number(e.target.value) : '')}
                    className="w-full px-4 py-2.5 border border-lsc-border dark:border-earth-700 rounded-xl bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-earth-50 focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
                  >
                    <option value="">Choose a printer...</option>
                    {jobCapableResources.map((resource) => (
                      <option key={resource.id} value={resource.id}>
                        {resource.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-2">
                    Project Name
                  </label>
                  <input
                    type="text"
                    value={jobProjectName}
                    onChange={(e) => setJobProjectName(e.target.value)}
                    placeholder={t('makerspace.enterAProjectName')}
                    className="w-full px-4 py-2.5 border border-lsc-border dark:border-earth-700 rounded-xl bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-earth-50 focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
                  />
                </div>

                {/* File Upload */}
                <div>
                  <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-2">
                    Upload File (STL, OBJ, GCODE)
                  </label>
                  <div className="border-2 border-dashed border-lsc-border dark:border-earth-700 rounded-xl p-6 text-center">
                    <input
                      type="file"
                      accept=".stl,.obj,.gcode,.3mf"
                      onChange={(e) => setJobFile(e.target.files?.[0] || null)}
                      className="hidden"
                      id="job-file-upload"
                    />
                    <label
                      htmlFor="job-file-upload"
                      className="cursor-pointer flex flex-col items-center"
                    >
                      <Upload className="w-8 h-8 text-lsc-border dark:text-lsc-cream/70 mb-2" />
                      {jobFile ? (
                        <span className="text-sm text-lsc-dark dark:text-earth-50 font-medium">
                          {jobFile.name}
                        </span>
                      ) : (
                        <span className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
                          Click to upload or drag and drop
                        </span>
                      )}
                    </label>
                  </div>
                </div>

                {/* Notes */}
                <div>
                  <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-2">
                    Notes (optional)
                  </label>
                  <textarea
                    value={jobNotes}
                    onChange={(e) => setJobNotes(e.target.value)}
                    placeholder={t('makerspace.anySpecialInstructionsMaterialPreferences')}
                    rows={3}
                    className="w-full px-4 py-2.5 border border-lsc-border dark:border-earth-700 rounded-xl bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-earth-50 focus:ring-2 focus:ring-lsc-orange focus:border-transparent resize-none"
                  />
                </div>

                {/* Submit Button */}
                <button
                  onClick={handleJobSubmit}
                  disabled={!selectedJobResource || !jobFile || !jobProjectName || submitJobMutation.isPending}
                  className={`w-full px-6 py-3 rounded-xl font-medium transition-colors flex items-center justify-center gap-2 ${
                    selectedJobResource && jobFile && jobProjectName && !submitJobMutation.isPending
                      ? 'bg-lsc-orange hover:bg-lsc-orange/90 text-white'
                      : 'bg-lsc-cream dark:bg-lsc-brown text-lsc-dark/70 dark:text-lsc-cream/70 cursor-not-allowed'
                  }`}
                >
                  {submitJobMutation.isPending ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Submitting...
                    </>
                  ) : (
                    <>
                      <Upload className="w-4 h-4" />
                      Submit Job for Review
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* My Jobs List */}
            <div>
              <h3 className="font-semibold text-lg text-lsc-dark dark:text-earth-50 mb-4">
                Your Print Jobs
              </h3>
              {jobsLoading ? (
                <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-8 border border-lsc-border dark:border-earth-700 text-center">
                  <Loader2 className="w-8 h-8 motion-safe:animate-spin mx-auto text-lsc-orange mb-2" />
                  <p className="text-lsc-dark/70 dark:text-lsc-cream/80">Loading jobs...</p>
                </div>
              ) : myJobsData?.items && myJobsData.items.length > 0 ? (
                <div className="space-y-3">
                  {myJobsData.items.map((job) => (
                    <div
                      key={job.id}
                      className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 border border-lsc-border dark:border-earth-700"
                    >
                      <div className="flex justify-between items-start mb-2">
                        <div>
                          <h4 className="font-medium text-lsc-dark dark:text-earth-50">
                            {job.job_number}
                          </h4>
                          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
                            {job.resource_name || 'Printer'} - Submitted {new Date(job.created_at).toLocaleDateString()}
                          </p>
                        </div>
                        {getJobStatusBadge(job.status)}
                      </div>
                      {job.notes && (
                        <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mt-2">
                          Notes: {job.notes}
                        </p>
                      )}
                      {job.estimated_cost && (
                        <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mt-1">
                          Estimated cost: ${Number(job.estimated_cost).toFixed(2)}
                        </p>
                      )}
                      {job.status === 'ready_pickup' && (
                        <div className="mt-3 p-3 bg-teal-50 dark:bg-teal-900/20 rounded-xl">
                          <p className="text-sm text-teal-700 dark:text-teal-400 flex items-center gap-2">
                            <CheckCircle className="w-4 h-4" />
                            Your print is ready! Pick it up at the Makerspace desk.
                          </p>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-8 border border-lsc-border dark:border-earth-700 text-center">
                  <FileText className="w-12 h-12 mx-auto text-lsc-border dark:text-lsc-cream/70 mb-3" />
                  <p className="text-lsc-dark/70 dark:text-lsc-cream/80">
                    No print jobs yet. Submit a job above to get started!
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'workshops' && (
          <div className="space-y-4">
            <div className="bg-lsc-cream dark:bg-lsc-dark/20 border border-earth-200 dark:border-earth-800 rounded-xl p-4 mb-6">
              <p className="text-sm text-lsc-dark dark:text-lsc-orange-light/50">
                <strong>{t('makerspace.allWorkshopsAreFree')}</strong> Registration is required as space is limited.
                Some workshops provide certification for equipment use.
              </p>
            </div>

            {workshopsLoading ? (
              <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-8 border border-lsc-border dark:border-earth-700 text-center">
                <Loader2 className="w-8 h-8 motion-safe:animate-spin mx-auto text-lsc-orange mb-2" />
                <p className="text-lsc-dark/70 dark:text-lsc-cream/80">Loading workshops...</p>
              </div>
            ) : workshopsData?.items && workshopsData.items.length > 0 ? (
              workshopsData.items.map((event: Workshop) => (
                <div
                  key={event.id}
                  className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700"
                >
                  <div className="flex flex-col md:flex-row md:justify-between md:items-start gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <h3 className="font-semibold text-lg text-lsc-dark dark:text-earth-50">
                          {event.title}
                        </h3>
                        {event.skill_level && (
                          <span
                            className={`px-2 py-0.5 rounded text-xs font-medium capitalize ${
                              event.skill_level === 'beginner'
                                ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400'
                                : event.skill_level === 'intermediate'
                                ? 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-400'
                                : 'bg-earth-100 dark:bg-earth-800/30 text-lsc-orange dark:text-lsc-orange-light'
                            }`}
                          >
                            {event.skill_level}
                          </span>
                        )}
                      </div>
                      <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mb-3">{event.short_description || event.description}</p>
                      <div className="flex flex-wrap gap-4 text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
                        <span className="flex items-center gap-1">
                          <Calendar aria-hidden="true" className="w-4 h-4" />
                          {new Date(event.start_time).toLocaleDateString('en-US', {
                            weekday: 'long',
                            month: 'long',
                            day: 'numeric',
                            year: 'numeric',
                          })}
                        </span>
                        <span className="flex items-center gap-1">
                          <Clock aria-hidden="true" className="w-4 h-4" />
                          {new Date(event.start_time).toLocaleTimeString('en-US', {
                            hour: 'numeric',
                            minute: '2-digit',
                          })}
                          {event.end_time && (
                            <>
                              {' - '}
                              {new Date(event.end_time).toLocaleTimeString('en-US', {
                                hour: 'numeric',
                                minute: '2-digit',
                              })}
                            </>
                          )}
                        </span>
                        {event.location && (
                          <span className="flex items-center gap-1">
                            <MapPin aria-hidden="true" className="w-4 h-4" />
                            {event.location}
                          </span>
                        )}
                        {event.spots_remaining !== null && (
                          <span className="flex items-center gap-1">
                            <Users aria-hidden="true" className="w-4 h-4" />
                            {event.spots_remaining > 0
                              ? `${event.spots_remaining} spots left`
                              : 'Waitlist available'}
                          </span>
                        )}
                      </div>
                    </div>
                    {event.registration_required ? (
                      <button
                        onClick={() => setSelectedEvent(event)}
                        className="px-4 py-2 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-xl text-sm font-medium transition-colors whitespace-nowrap"
                      >
                        {event.spots_remaining === 0 ? 'Join Waitlist' : 'Register'}
                      </button>
                    ) : (
                      <span className="px-4 py-2 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 rounded-xl text-sm font-medium whitespace-nowrap">
                        No Registration Required
                      </span>
                    )}
                  </div>
                </div>
              ))
            ) : (
              <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-8 border border-lsc-border dark:border-earth-700 text-center">
                <Calendar className="w-12 h-12 mx-auto text-lsc-border dark:text-lsc-cream/70 mb-3" />
                <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mb-2">
                  No upcoming makerspace workshops scheduled.
                </p>
                <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/70">
                  Check back soon or contact us at (555) 867-5309 for more information.
                </p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Registration Modal */}
      {selectedEvent && (
        <RegistrationModal
          event={selectedEvent}
          onClose={() => setSelectedEvent(null)}
        />
      )}
    </div>
  )
}
