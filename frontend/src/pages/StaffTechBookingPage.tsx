/**
 * Staff Technology Assistance Management Page
 *
 * Allows staff to:
 * - Register and manage their tech expertise
 * - View and manage assigned bookings
 * - Add session notes and resource handouts
 * - Track volunteer tutors
 * - View workload statistics
 */

import { useState, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import {
  Calendar,
  Clock,
  Users,
  BarChart3,
  FileText,
  BookOpen,
  Loader,
  Plus,
  CheckCircle,
  AlertCircle,
} from 'lucide-react'
import { format } from 'date-fns'

import * as techBookingAPI from '@/api/tech-booking-api'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { useAuth } from '../contexts/AuthContext'

export function StaffTechBookingPage() {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const [selectedDate, setSelectedDate] = useState<string>(format(new Date(), 'yyyy-MM-dd'))

  // Fetch staff expertise
  const { data: staffExpertise } = useQuery({
    queryKey: ['staff-expertise'],
    queryFn: techBookingAPI.getMyStaffExpertise,
  })

  // Fetch assigned bookings
  const { data: assignedBookings = [], isLoading: bookingsLoading } = useQuery({
    queryKey: ['my-assigned-bookings', selectedDate],
    queryFn: () => techBookingAPI.getMyAssignedBookings(undefined, selectedDate),
  })

  // Fetch workload stats
  const { data: workloadStats } = useQuery({
    queryKey: ['staff-workload'],
    queryFn: () => techBookingAPI.getStaffWorkload(),
  })

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 py-8 px-4">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-earth-900 mb-2">Tech Assistance Management</h1>
          <p className="text-lg text-earth-600">Manage your tech help sessions and expertise</p>
        </div>

        {/* Expertise Registration Card */}
        <ExpertiseCard staffExpertise={staffExpertise} />

        {/* Main Tabs */}
        <Tabs defaultValue="schedule" className="w-full mt-6">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="schedule" className="text-base">
              My Schedule
            </TabsTrigger>
            <TabsTrigger value="all-bookings" className="text-base">
              All Bookings
            </TabsTrigger>
            <TabsTrigger value="statistics" className="text-base">
              Statistics
            </TabsTrigger>
          </TabsList>

          {/* Schedule Tab */}
          <TabsContent value="schedule" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Today's Schedule</CardTitle>
                <CardDescription>
                  View and manage your assigned tech help sessions
                </CardDescription>
              </CardHeader>

              <CardContent>
                <div className="mb-4">
                  <Label htmlFor="date">Filter by Date</Label>
                  <Input
                    id="date"
                    type="date"
                    value={selectedDate}
                    onChange={(e) => setSelectedDate(e.target.value)}
                    className="mt-2 max-w-xs"
                  />
                </div>

                {bookingsLoading ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader className="w-6 h-6 motion-safe:animate-spin" />
                  </div>
                ) : assignedBookings.length === 0 ? (
                  <div className="text-center py-8">
                    <Calendar className="w-12 h-12 text-earth-300 mx-auto mb-3" />
                    <p className="text-earth-500">No sessions scheduled for this date</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {assignedBookings.map((booking) => (
                      <BookingCard key={booking.id} booking={booking} />
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* All Bookings Tab */}
          <TabsContent value="all-bookings">
            <AllBookingsView />
          </TabsContent>

          {/* Statistics Tab */}
          <TabsContent value="statistics">
            <StatisticsView workloadStats={workloadStats} />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}

function ExpertiseCard({ staffExpertise }: { staffExpertise?: techBookingAPI.TechAssistanceStaff }) {
  const queryClient = useQueryClient()
  const [isEditing, setIsEditing] = useState(false)
  const [topics, setTopics] = useState<string[]>(staffExpertise?.expertise_topics || [])
  const [maxSessions, setMaxSessions] = useState(staffExpertise?.max_concurrent_sessions || 3)
  const [bio, setBio] = useState(staffExpertise?.bio || '')
  const [isCoordinator, setIsCoordinator] = useState(staffExpertise?.is_volunteer_coordinator || false)

  const { data: availableTopics = [] } = useQuery({
    queryKey: ['tech-topics'],
    queryFn: () => {
      // This would need to fetch from API if not already available
      return Promise.resolve([
        { value: 'email', name: 'Email' },
        { value: 'smartphone', name: 'Smartphone' },
        { value: 'resume_building', name: 'Resume Building' },
        // ... etc
      ])
    },
  })

  const updateMutation = useMutation({
    mutationFn: (data: Partial<techBookingAPI.TechAssistanceStaff>) => {
      if (staffExpertise?.id) {
        return techBookingAPI.updateStaffExpertise(staffExpertise.id, data)
      }
      return techBookingAPI.registerStaffExpertise(data)
    },
    onSuccess: () => {
      toast.success('Expertise updated successfully')
      setIsEditing(false)
      queryClient.invalidateQueries({ queryKey: ['staff-expertise'] })
    },
    onError: (error: any) => {
      toast.error(error?.message || 'Failed to update expertise')
    },
  })

  const handleSave = async () => {
    if (topics.length === 0) {
      toast.error('Please select at least one topic')
      return
    }

    updateMutation.mutate({
      expertise_topics: topics,
      max_concurrent_sessions: maxSessions,
      bio: bio || undefined,
      is_volunteer_coordinator: isCoordinator,
    })
  }

  return (
    <Card className="border-blue-200 bg-blue-50">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-blue-900">Your Expertise</CardTitle>
            <CardDescription className="text-blue-700">
              Manage topics you can teach and volunteer coordination
            </CardDescription>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsEditing(!isEditing)}
            className="text-blue-600 border-blue-200"
          >
            {isEditing ? 'Cancel' : 'Edit'}
          </Button>
        </div>
      </CardHeader>

      <CardContent>
        {!isEditing ? (
          staffExpertise ? (
            <div className="space-y-3">
              <div>
                <span className="text-sm font-medium text-earth-600">Topics:</span>
                <div className="flex flex-wrap gap-2 mt-1">
                  {staffExpertise.expertise_topics.map((topic) => (
                    <span
                      key={topic}
                      className="px-3 py-1 rounded-full bg-blue-200 text-blue-900 text-sm"
                    >
                      {topic.replace(/_/g, ' ')}
                    </span>
                  ))}
                </div>
              </div>
              {staffExpertise.bio && (
                <div>
                  <span className="text-sm font-medium text-earth-600">Bio:</span>
                  <p className="text-sm text-earth-700 mt-1">{staffExpertise.bio}</p>
                </div>
              )}
              <div className="text-sm text-earth-600">
                Max Concurrent: <span className="font-medium">{staffExpertise.max_concurrent_sessions}</span>
              </div>
              {staffExpertise.is_volunteer_coordinator && (
                <div className="text-sm text-blue-700 font-medium">
                  ✓ Volunteer Coordinator
                </div>
              )}
            </div>
          ) : (
            <p className="text-sm text-earth-600">Not registered yet. Click Edit to get started.</p>
          )
        ) : (
          <div className="space-y-4">
            <div>
              <Label className="text-sm font-medium">Teaching Topics</Label>
              {/* Topic selection would go here */}
              <p className="text-sm text-earth-600 mt-1">Select topics you can teach</p>
            </div>

            <div>
              <Label htmlFor="max-sessions" className="text-sm font-medium">
                Max Concurrent Sessions
              </Label>
              <Input
                id="max-sessions"
                type="number"
                min="1"
                max="10"
                value={maxSessions}
                onChange={(e) => setMaxSessions(parseInt(e.target.value))}
                className="mt-1"
              />
            </div>

            <div>
              <Label htmlFor="bio" className="text-sm font-medium">
                Bio / Qualifications (optional)
              </Label>
              <Textarea
                id="bio"
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="e.g., 'I've been using email for 10 years and love helping others'"
                rows={3}
                className="mt-1"
              />
            </div>

            <Button
              onClick={handleSave}
              disabled={updateMutation.isPending}
              className="w-full"
            >
              {updateMutation.isPending ? <Loader className="w-4 h-4 motion-safe:animate-spin mr-2" /> : null}
              Save Changes
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

function BookingCard({ booking }: { booking: techBookingAPI.BookingDetailResponse }) {
  const queryClient = useQueryClient()
  const [showNotes, setShowNotes] = useState(false)
  const [noteContent, setNoteContent] = useState('')
  const [comprehensionLevel, setComprehensionLevel] = useState<number>(3)

  const addNotesMutation = useMutation({
    mutationFn: (data: any) => techBookingAPI.addSessionNotes(booking.id, data),
    onSuccess: () => {
      toast.success('Session notes saved')
      setShowNotes(false)
      setNoteContent('')
      queryClient.invalidateQueries({ queryKey: ['my-assigned-bookings'] })
    },
    onError: (error: any) => {
      toast.error(error?.message || 'Failed to save notes')
    },
  })

  const handleSaveNotes = () => {
    if (!noteContent.trim()) {
      toast.error('Please enter session notes')
      return
    }

    addNotesMutation.mutate({
      content: noteContent,
      patron_comprehension_level: comprehensionLevel,
    })
  }

  const startTime = new Date(booking.start_time)
  const endTime = new Date(booking.end_time)
  const duration = Math.round((endTime.getTime() - startTime.getTime()) / (1000 * 60))

  return (
    <div className="border border-earth-200 rounded-lg p-4 bg-white hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between mb-3">
        <div>
          <h3 className="text-lg font-semibold text-earth-900">
            {booking.topic.replace(/_/g, ' ').toUpperCase()}
          </h3>
          <p className="text-sm text-earth-600 mt-1">
            {format(startTime, 'h:mm a')} - {format(endTime, 'h:mm a')}
          </p>
        </div>
        <span
          className={`px-3 py-1 rounded-full text-sm font-medium ${
            booking.status === 'in_progress'
              ? 'bg-blue-100 text-blue-800'
              : booking.status === 'confirmed'
                ? 'bg-green-100 text-green-800'
                : 'bg-earth-100 text-earth-800'
          }`}
        >
          {booking.status.replace('_', ' ')}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-3 mb-3 text-sm">
        <div>
          <span className="text-earth-600">Patron:</span>
          <span className="ml-2 font-medium">{booking.contact_name || 'N/A'}</span>
        </div>
        <div>
          <span className="text-earth-600">Skill Level:</span>
          <span className="ml-2 font-medium">{booking.skill_level}</span>
        </div>
        <div>
          <span className="text-earth-600">Duration:</span>
          <span className="ml-2 font-medium">{duration} min</span>
        </div>
        <div>
          <span className="text-earth-600">Checked In:</span>
          <span className="ml-2 font-medium">
            {booking.checked_in_at ? '✓' : '-'}
          </span>
        </div>
      </div>

      {booking.description && (
        <p className="text-sm text-earth-600 mb-3 italic">"{booking.description}"</p>
      )}

      <div className="space-y-2">
        {!showNotes ? (
          <Button
            size="sm"
            variant="outline"
            onClick={() => setShowNotes(true)}
            className="w-full"
          >
            <FileText className="w-4 h-4 mr-2" />
            Add Session Notes
          </Button>
        ) : (
          <div className="space-y-2 p-3 bg-earth-50 rounded border border-earth-200">
            <Textarea
              value={noteContent}
              onChange={(e) => setNoteContent(e.target.value)}
              placeholder="Summarize what was covered, patron's understanding, and recommendations..."
              rows={3}
              className="text-sm"
            />
            <div>
              <Label className="text-sm">Comprehension Level</Label>
              <Select value={comprehensionLevel.toString()} onValueChange={(v) => setComprehensionLevel(parseInt(v))}>
                <SelectTrigger className="mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="1">1 - Minimal</SelectItem>
                  <SelectItem value="2">2 - Basic</SelectItem>
                  <SelectItem value="3">3 - Moderate</SelectItem>
                  <SelectItem value="4">4 - Good</SelectItem>
                  <SelectItem value="5">5 - Excellent</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex gap-2">
              <Button
                size="sm"
                disabled={addNotesMutation.isPending}
                onClick={handleSaveNotes}
                className="flex-1"
              >
                {addNotesMutation.isPending ? <Loader className="w-4 h-4 motion-safe:animate-spin mr-2" /> : null}
                Save Notes
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => setShowNotes(false)}
                className="flex-1"
              >
                Cancel
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

function AllBookingsView() {
  const { data: bookings = [], isLoading } = useQuery({
    queryKey: ['all-tech-bookings'],
    queryFn: () => techBookingAPI.getAllBookings(),
  })

  if (isLoading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-8">
          <Loader className="w-6 h-6 motion-safe:animate-spin" />
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>All Tech Bookings</CardTitle>
      </CardHeader>
      <CardContent>
        {bookings.length === 0 ? (
          <p className="text-earth-500">No bookings found</p>
        ) : (
          <div className="space-y-2">
            {bookings.map((booking) => (
              <div key={booking.id} className="p-3 border rounded hover:bg-earth-50">
                <div className="font-medium">
                  {booking.topic.replace(/_/g, ' ')} - {booking.contact_name}
                </div>
                <div className="text-sm text-earth-600">
                  {format(new Date(booking.start_time), 'MMM d, yyyy h:mm a')}
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}

function StatisticsView({ workloadStats }: { workloadStats?: any }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Total Sessions</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-3xl font-bold text-blue-600">
            {workloadStats?.total_sessions || 0}
          </div>
          <p className="text-sm text-earth-600 mt-2">Last 30 days</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Total Hours</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-3xl font-bold text-green-600">
            {Math.round((workloadStats?.total_minutes || 0) / 60)}
          </div>
          <p className="text-sm text-earth-600 mt-2">Last 30 days</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Avg Session Length</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-3xl font-bold text-purple-600">
            {workloadStats?.average_session_minutes || 0}m
          </div>
          <p className="text-sm text-earth-600 mt-2">Minutes</p>
        </CardContent>
      </Card>
    </div>
  )
}

export default StaffTechBookingPage
