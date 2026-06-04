/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * Custom hook for MakerspacePage
 * Manages all queries, mutations, form state, and handlers
 */
import * as Sentry from "@/lib/sentry-lazy"
import { useState, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '../../contexts/AuthContext'
import { useTranslation } from '@/i18n'
import { friendlyErrorMessage } from '@/utils/friendlyError'
import toast from 'react-hot-toast'
import {
  getResources,
  getCertificationTypes,
  getMyCertifications,
  getMyReservations,
  getMyJobs,
  getWorkshops,
  getQueueStatus,
  getResourceOperatingHours,
  createReservation,
  enrollInCertification,
  submitJob,
  uploadJobFile,
  cancelJob,
} from '@/api/makerspace-api'
import type { Event } from '@/api/events-api'
import { generateTimeSlotsFromHours, DEFAULT_TIME_SLOTS } from './constants'

export function useMakerspace() {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const { token, isAuthenticated } = useAuth()

  // Tab & form state
  const [activeTab, setActiveTab] = useState<string>('equipment')
  const [selectedEquipment, setSelectedEquipment] = useState<number | ''>('')
  const [selectedDate, setSelectedDate] = useState('')
  const [selectedTime, setSelectedTime] = useState('')
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null)
  const [jobFile, setJobFile] = useState<File | null>(null)
  const [jobNotes, setJobNotes] = useState('')
  const [jobProjectName, setJobProjectName] = useState('')
  const [selectedJobResource, setSelectedJobResource] = useState<number | ''>('')
  const [timeSlots, setTimeSlots] = useState<string[]>(DEFAULT_TIME_SLOTS)

  // Queries
  const { data: resourcesData, isLoading: resourcesLoading } = useQuery({
    queryKey: ['makerspace', 'resources'],
    queryFn: () => getResources(),
  })

  const { data: certTypesData, isLoading: certTypesLoading } = useQuery({
    queryKey: ['makerspace', 'certification-types'],
    queryFn: () => getCertificationTypes(),
  })

  const { data: myCertsData, isLoading: myCertsLoading } = useQuery({
    queryKey: ['makerspace', 'my-certifications'],
    queryFn: () => {
      if (!token) throw new Error('Not authenticated')
      return getMyCertifications(token)
    },
    enabled: !!token,
  })

  const { data: myReservationsData, isLoading: reservationsLoading } = useQuery({
    queryKey: ['makerspace', 'my-reservations'],
    queryFn: () => {
      if (!token) throw new Error('Not authenticated')
      return getMyReservations(token)
    },
    enabled: !!token,
  })

  const { data: myJobsData, isLoading: jobsLoading } = useQuery({
    queryKey: ['makerspace', 'my-jobs'],
    queryFn: () => {
      if (!token) throw new Error('Not authenticated')
      return getMyJobs(token)
    },
    enabled: !!token,
  })

  const { data: workshopsData, isLoading: workshopsLoading } = useQuery({
    queryKey: ['makerspace', 'workshops'],
    queryFn: () => getWorkshops(),
  })

  const { data: queueData } = useQuery({
    queryKey: ['makerspace', 'queue'],
    queryFn: () => getQueueStatus(),
  })

  const { data: operatingHoursData } = useQuery({
    queryKey: ['makerspace', 'operating-hours', selectedEquipment],
    queryFn: () => getResourceOperatingHours(selectedEquipment as number),
    enabled: typeof selectedEquipment === 'number',
  })

  // Generate time slots from operating hours
  useEffect(() => {
    if (operatingHoursData && selectedDate) {
      try {
        const slots = generateTimeSlotsFromHours(
          operatingHoursData.available_from,
          operatingHoursData.available_until,
          operatingHoursData.min_reservation_hours * 60
        )
        // eslint-disable-next-line react-hooks/set-state-in-effect -- error path logs to Sentry; must stay in effect, not render
        setTimeSlots(slots)
      } catch (error: unknown) {
        Sentry.captureException(error instanceof Error ? error : new Error(String(error)))
        setTimeSlots(DEFAULT_TIME_SLOTS)
      }
    } else {
      setTimeSlots(DEFAULT_TIME_SLOTS)
    }
  }, [operatingHoursData, selectedDate])

  // Mutations
  const createReservationMutation = useMutation({
    mutationFn: (data: Parameters<typeof createReservation>[1]) => {
      if (!token) throw new Error('Please sign in to book equipment.')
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
      toast.error(friendlyErrorMessage(error))
    },
  })

  const enrollMutation = useMutation({
    mutationFn: (certificationTypeId: number) => {
      if (!token) throw new Error('Please sign in to enroll in certification.')
      return enrollInCertification(token, certificationTypeId)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['makerspace', 'my-certifications'] })
      toast.success(t('makerspace.enrolledInCertificationSuccessfully'))
    },
    onError: (error: Error) => {
      toast.error(friendlyErrorMessage(error))
    },
  })

  const submitJobMutation = useMutation({
    mutationFn: async ({ resourceId, file, notes, projectName }: {
      resourceId: number; file: File; notes: string; projectName: string
    }) => {
      if (!token) throw new Error('Please sign in to submit a job.')
      const job = await submitJob(token, { resource_id: resourceId, project_name: projectName, notes })
      try {
        await uploadJobFile(token, job.id, file)
      } catch (uploadError) {
        // Clean up the orphaned job record if file upload fails
        try { await cancelJob(token, job.id, 'File upload failed') } catch { /* best effort */ }
        throw uploadError
      }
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
      toast.error(friendlyErrorMessage(error))
    },
  })

  // Handlers
  const handleBookingSubmit = () => {
    if (!selectedEquipment || !selectedDate || !selectedTime) return
    if (!isAuthenticated) {
      toast.error(t('makerspace.pleaseSignInToBook'))
      return
    }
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

  // Derived
  const jobCapableResources = resourcesData?.items?.filter(resource =>
    resource.resource_type === '3d_printer' || resource.resource_type === 'cnc_router'
  ) || []

  const hasResourceCertification = (resourceId: number): boolean => {
    const resource = resourcesData?.items?.find(r => r.id === resourceId)
    if (!resource || !resource.requires_certification) return true
    if (!resource.certification_type_id) return false
    return myCertsData?.some(cert =>
      cert.status === 'active' && cert.certification_type_id === resource.certification_type_id
    ) || false
  }

  return {
    // Tab
    activeTab, setActiveTab,
    // Booking form
    selectedEquipment, setSelectedEquipment,
    selectedDate, setSelectedDate,
    selectedTime, setSelectedTime,
    timeSlots,
    // Workshop registration
    selectedEvent, setSelectedEvent,
    // Job form
    jobFile, setJobFile,
    jobNotes, setJobNotes,
    jobProjectName, setJobProjectName,
    selectedJobResource, setSelectedJobResource,
    // Query data
    resourcesData, resourcesLoading,
    certTypesData, certTypesLoading,
    myCertsData, myCertsLoading,
    myReservationsData, reservationsLoading,
    myJobsData, jobsLoading,
    workshopsData, workshopsLoading,
    queueData,
    // Mutations
    createReservationMutation,
    enrollMutation,
    submitJobMutation,
    // Derived
    jobCapableResources,
    isAuthenticated,
    // Handlers
    handleBookingSubmit,
    handleJobSubmit,
    hasResourceCertification,
  }
}
