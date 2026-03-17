import React from 'react'
import {
  Cpu,
  ExternalLink,
  Box,
  Scissors,
  Zap,
  Video,
  Calendar,
  Clock,
  Wrench,
  FileText,
  Award,
  Users,
} from 'lucide-react'
import RegistrationModal from '@/components/RegistrationModal'
import { useMakerspace } from './useMakerspace'
import EquipmentTab from './EquipmentTab'
import BookingTab from './BookingTab'
import CertificationsTab from './CertificationsTab'
import PrintJobsTab from './PrintJobsTab'
import WorkshopsTab from './WorkshopsTab'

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
    icon: <Box aria-hidden="true" className="w-5 h-5 text-brand-accent dark:text-brand-accent-light" />,
    links: [
      { name: 'Getting Started Guide', url: '#' },
      { name: 'File Preparation Tips', url: '#' },
      { name: 'Material Guidelines', url: '#' },
    ],
  },
  {
    title: 'Laser Cutting',
    icon: <Scissors aria-hidden="true" className="w-5 h-5 text-brand-accent dark:text-brand-accent-light" />,
    links: [
      { name: 'Safety Certification', url: '#' },
      { name: 'Design Templates', url: '#' },
      { name: 'Material Compatibility', url: '#' },
    ],
  },
  {
    title: 'Electronics Lab',
    icon: <Zap aria-hidden="true" className="w-5 h-5 text-brand-accent dark:text-brand-accent-light" />,
    links: [
      { name: 'Arduino Starter Guide', url: '#' },
      { name: 'Soldering Basics', url: '#' },
      { name: 'Component Library', url: '#' },
    ],
  },
  {
    title: 'Media Studio',
    icon: <Video aria-hidden="true" className="w-5 h-5 text-brand-accent dark:text-brand-accent-light" />,
    links: [
      { name: 'Studio Booking', url: '#' },
      { name: 'Equipment List', url: '#' },
      { name: 'Recording Tips', url: '#' },
    ],
  },
]

const tabs: { id: TabId; label: string; icon: React.ReactNode }[] = [
  { id: 'equipment', label: 'Equipment', icon: <Wrench aria-hidden="true" className="w-4 h-4" /> },
  { id: 'booking', label: 'Book a Session', icon: <Calendar aria-hidden="true" className="w-4 h-4" /> },
  { id: 'certifications', label: 'Certifications', icon: <Award aria-hidden="true" className="w-4 h-4" /> },
  { id: 'my-jobs', label: 'My Jobs', icon: <FileText aria-hidden="true" className="w-4 h-4" /> },
  { id: 'workshops', label: 'Workshops', icon: <Users aria-hidden="true" className="w-4 h-4" /> },
]

export default function MakerspacePage(): React.ReactElement {
  const makerspace = useMakerspace()
  const { activeTab, setActiveTab, queueData, selectedEvent, setSelectedEvent } = makerspace

  return (
    <div className="min-h-screen bg-brand-cream dark:bg-brand-dark">
      {/* Header */}
      <div className="bg-brand-white dark:bg-earth-800 border-b border-brand-border dark:border-earth-700">
        <div className="max-w-6xl mx-auto px-4 py-8">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-brand-cream dark:bg-earth-800/30 rounded-xl">
              <Cpu aria-hidden="true" className="w-8 h-8 text-brand-accent dark:text-brand-accent-light" />
            </div>
            <div>
              <h1 className="text-3xl font-serif font-bold text-brand-dark dark:text-earth-50">
                The Workshop
              </h1>
              <p className="text-brand-dark/70 dark:text-brand-cream/80 mt-1">
                3D printers, laser cutters, sewing machines, recording studios, and electronics labs. All free. All yours.
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 py-8">
        {/* Quick Access */}
        <div className="bg-brand-cream dark:bg-brand-surface/20 rounded-xl p-6 mb-8">
          <div className="flex items-center gap-2 mb-6">
            <ExternalLink aria-hidden="true" className="w-5 h-5 text-brand-accent dark:text-brand-accent-light dark:text-brand-cream/70" />
            <h2 className="text-lg font-semibold text-brand-dark dark:text-earth-50">
              Jump Right In
            </h2>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {quickAccessSections.map((section) => (
              <div
                key={section.title}
                className="bg-brand-white dark:bg-earth-800 rounded-xl p-4 border border-brand-border dark:border-earth-700"
              >
                <div className="flex items-center gap-2 mb-3">
                  {section.icon}
                  <h3 className="font-medium text-brand-dark dark:text-earth-50">{section.title}</h3>
                </div>
                <ul className="space-y-2">
                  {section.links.map((link) => (
                    <li key={link.name}>
                      <a
                        href={link.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sm text-brand-accent dark:text-brand-accent-light hover:text-brand-accent dark:hover:text-brand-accent flex items-center gap-1"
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
              <Clock className="w-5 h-5 text-brand-accent dark:text-brand-accent-light" />
              <div>
                <p className="text-sm font-medium text-earth-800 dark:text-brand-accent-light/80">
                  Current Print Queue: {queueData.total_jobs} job{queueData.total_jobs > 1 ? 's' : ''} waiting
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Tabs */}
        <div className="border-b border-brand-border dark:border-earth-700 mb-6">
          <nav className="flex gap-2 sm:gap-3 md:gap-6 overflow-x-auto">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-1 sm:gap-2 px-2 sm:px-3 md:px-4 pb-3 border-b-2 transition-colors whitespace-nowrap flex-shrink-0 text-xs sm:text-sm md:text-base ${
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

        {/* Tab Content */}
        {activeTab === 'equipment' && (
          <EquipmentTab
            resourcesData={makerspace.resourcesData}
            resourcesLoading={makerspace.resourcesLoading}
            hasResourceCertification={makerspace.hasResourceCertification}
            setSelectedEquipment={makerspace.setSelectedEquipment}
            setActiveTab={makerspace.setActiveTab}
          />
        )}

        {activeTab === 'booking' && (
          <BookingTab
            resourcesData={makerspace.resourcesData}
            selectedEquipment={makerspace.selectedEquipment}
            setSelectedEquipment={makerspace.setSelectedEquipment}
            selectedDate={makerspace.selectedDate}
            setSelectedDate={makerspace.setSelectedDate}
            selectedTime={makerspace.selectedTime}
            setSelectedTime={makerspace.setSelectedTime}
            timeSlots={makerspace.timeSlots}
            myReservationsData={makerspace.myReservationsData}
            reservationsLoading={makerspace.reservationsLoading}
            hasResourceCertification={makerspace.hasResourceCertification}
            handleBookingSubmit={makerspace.handleBookingSubmit}
            createReservationMutation={makerspace.createReservationMutation}
          />
        )}

        {activeTab === 'certifications' && (
          <CertificationsTab
            myCertsData={makerspace.myCertsData}
            myCertsLoading={makerspace.myCertsLoading}
            certTypesData={makerspace.certTypesData}
            certTypesLoading={makerspace.certTypesLoading}
            enrollMutation={makerspace.enrollMutation}
          />
        )}

        {activeTab === 'my-jobs' && (
          <PrintJobsTab
            selectedJobResource={makerspace.selectedJobResource}
            setSelectedJobResource={makerspace.setSelectedJobResource}
            jobProjectName={makerspace.jobProjectName}
            setJobProjectName={makerspace.setJobProjectName}
            jobFile={makerspace.jobFile}
            setJobFile={makerspace.setJobFile}
            jobNotes={makerspace.jobNotes}
            setJobNotes={makerspace.setJobNotes}
            jobCapableResources={makerspace.jobCapableResources}
            myJobsData={makerspace.myJobsData}
            jobsLoading={makerspace.jobsLoading}
            handleJobSubmit={makerspace.handleJobSubmit}
            submitJobMutation={makerspace.submitJobMutation}
          />
        )}

        {activeTab === 'workshops' && (
          <WorkshopsTab
            workshopsData={makerspace.workshopsData}
            workshopsLoading={makerspace.workshopsLoading}
            setSelectedEvent={makerspace.setSelectedEvent}
          />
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
