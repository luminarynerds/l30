/**
 * Staff Technology Assistance Management Page
 *
 * Allows staff to:
 * - Register and manage their tech expertise
 * - View and manage assigned bookings
 * - Complete sessions with notes, impact tracking, and follow-ups
 * - Add and auto-send resource handouts
 * - View patron history for session continuity
 * - Track volunteer tutors
 * - View workload statistics
 * - Trigger appointment reminders and no-show detection
 */

import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import {
  Calendar,
  FileText,
  Loader,
  CheckCircle,
  Send,
  Link as LinkIcon,
  UserSearch,
  Bell,
  AlertTriangle,
  ArrowRight,
  BookOpen,
  Star,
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
import { Checkbox } from '@/components/ui/checkbox'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'

export function StaffTechBookingPage() {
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
    <div className="min-h-screen bg-gradient-to-br from-earth-50 to-earth-100 dark:from-earth-900 dark:to-earth-800 py-8 px-4">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-earth-900 dark:text-earth-50 mb-2">Tech Assistance Management</h1>
          <p className="text-lg text-earth-600 dark:text-earth-300">Manage your tech help sessions and expertise</p>
        </div>

        {/* Expertise Registration Card */}
        {staffExpertise !== undefined && <ExpertiseCard staffExpertise={staffExpertise} />}
        {staffExpertise === undefined && <ExpertiseCard />}

        {/* Main Tabs */}
        <Tabs defaultValue="schedule" className="w-full mt-6">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="schedule" className="text-base">
              My Schedule
            </TabsTrigger>
            <TabsTrigger value="all-bookings" className="text-base">
              All Bookings
            </TabsTrigger>
            <TabsTrigger value="statistics" className="text-base">
              Statistics
            </TabsTrigger>
            <TabsTrigger value="admin" className="text-base">
              Admin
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
                    <p className="text-earth-600 dark:text-earth-300">No sessions scheduled for this date</p>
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

          {/* Admin Tab */}
          <TabsContent value="admin">
            <AdminActions />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}

function ExpertiseCard({ staffExpertise }: { staffExpertise?: techBookingAPI.TechAssistanceStaff }) {
  const queryClient = useQueryClient()
  const [isEditing, setIsEditing] = useState(false)
  const [topics] = useState<string[]>(staffExpertise?.expertise_topics || [])
  const [maxSessions, setMaxSessions] = useState(staffExpertise?.max_concurrent_sessions || 3)
  const [bio, setBio] = useState(staffExpertise?.bio || '')
  const [isCoordinator] = useState(staffExpertise?.is_volunteer_coordinator || false)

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
      ...(bio && { bio }),
      is_volunteer_coordinator: isCoordinator,
    })
  }

  return (
    <Card className="border-earth-200 dark:border-earth-700 bg-earth-50 dark:bg-earth-800/20">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-earth-900 dark:text-lsc-orange-light/80">Your Expertise</CardTitle>
            <CardDescription className="text-lsc-orange dark:text-lsc-orange-light">
              Manage topics you can teach and volunteer coordination
            </CardDescription>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsEditing(!isEditing)}
            className="text-lsc-orange dark:text-lsc-orange-light border-earth-200 dark:border-earth-700"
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
                <span className="text-sm font-medium text-earth-600 dark:text-earth-300">Topics:</span>
                <div className="flex flex-wrap gap-2 mt-1">
                  {staffExpertise.expertise_topics.map((topic) => (
                    <span
                      key={topic}
                      className="px-3 py-1 rounded-full bg-earth-200 text-earth-900 dark:text-lsc-orange-light/80 text-sm"
                    >
                      {topic.replace(/_/g, ' ')}
                    </span>
                  ))}
                </div>
              </div>
              {staffExpertise.bio && (
                <div>
                  <span className="text-sm font-medium text-earth-600 dark:text-earth-300">Bio:</span>
                  <p className="text-sm text-earth-700 dark:text-earth-200 mt-1">{staffExpertise.bio}</p>
                </div>
              )}
              <div className="text-sm text-earth-600 dark:text-earth-300">
                Max Concurrent: <span className="font-medium">{staffExpertise.max_concurrent_sessions}</span>
              </div>
              {staffExpertise.is_volunteer_coordinator && (
                <div className="text-sm text-lsc-orange dark:text-lsc-orange-light font-medium">
                  Volunteer Coordinator
                </div>
              )}
            </div>
          ) : (
            <p className="text-sm text-earth-600 dark:text-earth-300">Not registered yet. Click Edit to get started.</p>
          )
        ) : (
          <div className="space-y-4">
            <div>
              <Label className="text-sm font-medium">Teaching Topics</Label>
              <p className="text-sm text-earth-600 dark:text-earth-300 mt-1">Select topics you can teach</p>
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
  const [activePanel, setActivePanel] = useState<'none' | 'notes' | 'complete' | 'resource' | 'follow-up' | 'history'>('none')

  // Session notes form state
  const [noteContent, setNoteContent] = useState('')
  const [comprehensionLevel, setComprehensionLevel] = useState<number>(3)
  const [recommendations, setRecommendations] = useState('')
  const [challenges, setChallenges] = useState('')

  // Complete session form state
  const [confidenceBefore, setConfidenceBefore] = useState<number>(2)
  const [confidenceAfter, setConfidenceAfter] = useState<number>(4)
  const [goalAchieved, setGoalAchieved] = useState(false)
  const [satisfactionRating, setSatisfactionRating] = useState<number>(4)
  const [skillsLearned, setSkillsLearned] = useState('')
  const [wantsFollowUp, setWantsFollowUp] = useState(false)
  const [followUpReason, setFollowUpReason] = useState('')
  const [followUpTiming, setFollowUpTiming] = useState('1 week')

  // Resource form state
  const [resourceTitle, setResourceTitle] = useState('')
  const [resourceUrl, setResourceUrl] = useState('')
  const [resourceDescription, setResourceDescription] = useState('')

  // Add notes mutation
  const addNotesMutation = useMutation({
    mutationFn: (data: any) => techBookingAPI.addSessionNotes(booking.id, data),
    onSuccess: () => {
      toast.success('Session notes saved')
      setActivePanel('none')
      setNoteContent('')
      setRecommendations('')
      setChallenges('')
      queryClient.invalidateQueries({ queryKey: ['my-assigned-bookings'] })
    },
    onError: (error: any) => {
      toast.error(error?.message || 'Failed to save notes')
    },
  })

  // Complete session mutation
  const completeSessionMutation = useMutation({
    mutationFn: (data: techBookingAPI.CompleteSessionData) =>
      techBookingAPI.completeSession(booking.id, data),
    onSuccess: () => {
      toast.success('Session completed successfully!')
      setActivePanel('none')
      queryClient.invalidateQueries({ queryKey: ['my-assigned-bookings'] })
      queryClient.invalidateQueries({ queryKey: ['all-tech-bookings'] })
    },
    onError: (error: any) => {
      toast.error(error?.message || 'Failed to complete session')
    },
  })

  // Add resource mutation
  const addResourceMutation = useMutation({
    mutationFn: (data: Partial<techBookingAPI.TechResourceHandout>) =>
      techBookingAPI.addResourceHandout(booking.id, data),
    onSuccess: () => {
      toast.success('Resource added')
      setResourceTitle('')
      setResourceUrl('')
      setResourceDescription('')
      queryClient.invalidateQueries({ queryKey: ['my-assigned-bookings'] })
    },
    onError: (error: any) => {
      toast.error(error?.message || 'Failed to add resource')
    },
  })

  // Send resources mutation
  const sendResourcesMutation = useMutation({
    mutationFn: () => techBookingAPI.sendResourcesToPatron(booking.id),
    onSuccess: () => {
      toast.success('Resources sent to patron!')
      queryClient.invalidateQueries({ queryKey: ['my-assigned-bookings'] })
    },
    onError: (error: any) => {
      toast.error(error?.message || 'Failed to send resources')
    },
  })

  // Patron history query
  const { data: patronHistory, isLoading: historyLoading } = useQuery({
    queryKey: ['patron-history', booking.patron_id],
    queryFn: () => techBookingAPI.getPatronHistory(booking.patron_id!),
    enabled: activePanel === 'history' && !!booking.patron_id,
  })

  const handleSaveNotes = () => {
    if (!noteContent.trim()) {
      toast.error('Please enter session notes')
      return
    }
    addNotesMutation.mutate({
      content: noteContent,
      patron_comprehension_level: comprehensionLevel,
      recommendations: recommendations || undefined,
      challenges: challenges || undefined,
    })
  }

  const handleCompleteSession = () => {
    if (!noteContent.trim()) {
      toast.error('Please enter session notes')
      return
    }

    const parsedSkills = skillsLearned
      .split(',')
      .map((s) => s.trim())
      .filter((s) => s.length > 0)

    completeSessionMutation.mutate({
      notes: {
        content: noteContent,
        patron_comprehension_level: comprehensionLevel,
        recommendations: recommendations || undefined,
        challenges: challenges || undefined,
      },
      impact: {
        confidence_before: confidenceBefore,
        confidence_after: confidenceAfter,
        goal_achieved: goalAchieved,
        satisfaction_rating: satisfactionRating,
        skills_learned: parsedSkills.length > 0 ? parsedSkills : undefined,
      },
      follow_up_needed: wantsFollowUp,
      follow_up_reason: wantsFollowUp ? followUpReason : undefined,
      follow_up_timing: wantsFollowUp ? followUpTiming : undefined,
    })
  }

  const handleAddResource = () => {
    if (!resourceTitle.trim()) {
      toast.error('Please enter a resource title')
      return
    }
    addResourceMutation.mutate({
      title: resourceTitle,
      description: resourceDescription || undefined,
      resource_url: resourceUrl || undefined,
      resource_type: resourceUrl ? 'website' : 'document',
    })
  }

  const startTime = new Date(booking.start_time)
  const endTime = new Date(booking.end_time)
  const duration = Math.round((endTime.getTime() - startTime.getTime()) / (1000 * 60))

  return (
    <div className="border border-earth-200 dark:border-earth-700 rounded-lg p-4 bg-white dark:bg-earth-800 hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between mb-3">
        <div>
          <h3 className="text-lg font-semibold text-earth-900 dark:text-earth-50">
            {booking.topic.replace(/_/g, ' ').toUpperCase()}
          </h3>
          <p className="text-sm text-earth-600 dark:text-earth-300 mt-1">
            {format(startTime, 'h:mm a')} - {format(endTime, 'h:mm a')}
          </p>
        </div>
        <span
          className={`px-3 py-1 rounded-full text-sm font-medium ${
            booking.status === 'in_progress'
              ? 'bg-earth-100 dark:bg-earth-800/30 text-earth-800 dark:text-lsc-orange-light'
              : booking.status === 'confirmed'
                ? 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300'
                : booking.status === 'completed'
                  ? 'bg-purple-100 dark:bg-purple-900/30 text-purple-800 dark:text-purple-300'
                  : 'bg-earth-100 dark:bg-earth-700 text-earth-800 dark:text-earth-100'
          }`}
        >
          {booking.status.replace(/_/g, ' ')}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-3 mb-3 text-sm">
        <div>
          <span className="text-earth-600 dark:text-earth-300">Patron:</span>
          <span className="ml-2 font-medium">{booking.contact_name || 'N/A'}</span>
        </div>
        <div>
          <span className="text-earth-600 dark:text-earth-300">Skill Level:</span>
          <span className="ml-2 font-medium">{booking.skill_level}</span>
        </div>
        <div>
          <span className="text-earth-600 dark:text-earth-300">Duration:</span>
          <span className="ml-2 font-medium">{duration} min</span>
        </div>
        <div>
          <span className="text-earth-600 dark:text-earth-300">Checked In:</span>
          <span className="ml-2 font-medium">
            {booking.checked_in_at ? 'Yes' : '-'}
          </span>
        </div>
      </div>

      {booking.description && (
        <p className="text-sm text-earth-600 dark:text-earth-300 mb-3 italic">"{booking.description}"</p>
      )}

      {/* Existing session notes */}
      {booking.session_notes && booking.session_notes.length > 0 && (
        <div className="mb-3 p-2 bg-earth-50 dark:bg-earth-900 rounded border border-earth-200 dark:border-earth-700 text-sm">
          <div className="font-medium text-earth-700 dark:text-earth-200 mb-1">Previous Notes:</div>
          {booking.session_notes.map((note) => (
            <div key={note.id} className="text-earth-600 dark:text-earth-300">
              {note.content}
              {note.recommendations && (
                <div className="text-lsc-orange dark:text-lsc-orange-light mt-1">Next: {note.recommendations}</div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Existing resources */}
      {booking.resources && booking.resources.length > 0 && (
        <div className="mb-3 p-2 bg-green-50 dark:bg-green-900/20 rounded border border-green-200 dark:border-green-800 text-sm">
          <div className="font-medium text-green-800 dark:text-green-300 mb-1">
            Resources ({booking.resources.length}):
          </div>
          {booking.resources.map((r) => (
            <div key={r.id} className="text-green-700 dark:text-green-300 flex items-center gap-1">
              {r.resource_url ? (
                <a href={r.resource_url} target="_blank" rel="noopener noreferrer" className="underline">
                  {r.title}
                </a>
              ) : (
                <span>{r.title}</span>
              )}
              {r.sent_to_patron && <span className="text-xs text-green-600">(sent)</span>}
            </div>
          ))}
        </div>
      )}

      {/* Action Buttons */}
      <div className="flex flex-wrap gap-2 mb-2">
        {booking.status !== 'completed' && booking.status !== 'cancelled' && (
          <>
            <Button
              size="sm"
              variant={activePanel === 'notes' ? 'default' : 'outline'}
              onClick={() => setActivePanel(activePanel === 'notes' ? 'none' : 'notes')}
            >
              <FileText className="w-4 h-4 mr-1" />
              Notes
            </Button>
            <Button
              size="sm"
              variant={activePanel === 'complete' ? 'default' : 'outline'}
              onClick={() => setActivePanel(activePanel === 'complete' ? 'none' : 'complete')}
              className={activePanel !== 'complete' ? 'bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-300 border-green-200 dark:border-green-800 hover:bg-green-100' : ''}
            >
              <CheckCircle className="w-4 h-4 mr-1" />
              Complete Session
            </Button>
            <Button
              size="sm"
              variant={activePanel === 'resource' ? 'default' : 'outline'}
              onClick={() => setActivePanel(activePanel === 'resource' ? 'none' : 'resource')}
            >
              <LinkIcon className="w-4 h-4 mr-1" />
              Add Resource
            </Button>
          </>
        )}
        {booking.patron_id && (
          <Button
            size="sm"
            variant={activePanel === 'history' ? 'default' : 'outline'}
            onClick={() => setActivePanel(activePanel === 'history' ? 'none' : 'history')}
          >
            <UserSearch className="w-4 h-4 mr-1" />
            Patron History
          </Button>
        )}
        {booking.resources && booking.resources.length > 0 && !booking.resources.every((r) => r.sent_to_patron) && (
          <Button
            size="sm"
            variant="outline"
            className="bg-earth-50 dark:bg-earth-800/20 text-lsc-orange dark:text-lsc-orange-light border-earth-200 dark:border-earth-700 hover:bg-earth-100"
            disabled={sendResourcesMutation.isPending}
            onClick={() => sendResourcesMutation.mutate()}
          >
            <Send className="w-4 h-4 mr-1" />
            {sendResourcesMutation.isPending ? 'Sending...' : 'Send Resources'}
          </Button>
        )}
      </div>

      {/* Notes Panel */}
      {activePanel === 'notes' && (
        <div className="space-y-2 p-3 bg-earth-50 dark:bg-earth-900 rounded border border-earth-200 dark:border-earth-700 mt-2">
          <Textarea
            value={noteContent}
            onChange={(e) => setNoteContent(e.target.value)}
            placeholder="Summarize what was covered..."
            rows={3}
            className="text-sm"
          />
          <div className="grid grid-cols-2 gap-2">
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
          </div>
          <Textarea
            value={recommendations}
            onChange={(e) => setRecommendations(e.target.value)}
            placeholder="Recommendations for next session..."
            rows={2}
            className="text-sm"
          />
          <Textarea
            value={challenges}
            onChange={(e) => setChallenges(e.target.value)}
            placeholder="Challenges encountered..."
            rows={2}
            className="text-sm"
          />
          <div className="flex gap-2">
            <Button size="sm" disabled={addNotesMutation.isPending} onClick={handleSaveNotes} className="flex-1">
              {addNotesMutation.isPending ? <Loader className="w-4 h-4 motion-safe:animate-spin mr-1" /> : null}
              Save Notes
            </Button>
            <Button size="sm" variant="outline" onClick={() => setActivePanel('none')} className="flex-1">
              Cancel
            </Button>
          </div>
        </div>
      )}

      {/* Complete Session Panel */}
      {activePanel === 'complete' && (
        <div className="space-y-3 p-3 bg-green-50 dark:bg-green-900/20 rounded border border-green-200 dark:border-green-800 mt-2">
          <h4 className="font-semibold text-green-900 dark:text-green-200 text-sm">Complete Session</h4>

          {/* Session Notes */}
          <Textarea
            value={noteContent}
            onChange={(e) => setNoteContent(e.target.value)}
            placeholder="Session summary (required)..."
            rows={3}
            className="text-sm"
          />
          <div className="grid grid-cols-2 gap-2">
            <div>
              <Label className="text-sm">Comprehension</Label>
              <Select value={comprehensionLevel.toString()} onValueChange={(v) => setComprehensionLevel(parseInt(v))}>
                <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <SelectItem key={n} value={n.toString()}>{n}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-sm">Satisfaction</Label>
              <Select value={satisfactionRating.toString()} onValueChange={(v) => setSatisfactionRating(parseInt(v))}>
                <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <SelectItem key={n} value={n.toString()}>{n} <Star className="w-3 h-3 inline" /></SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Impact Tracking */}
          <div className="grid grid-cols-2 gap-2">
            <div>
              <Label className="text-sm">Confidence Before (1-5)</Label>
              <Input type="number" min="1" max="5" value={confidenceBefore}
                onChange={(e) => setConfidenceBefore(parseInt(e.target.value))} className="mt-1" />
            </div>
            <div>
              <Label className="text-sm">Confidence After (1-5)</Label>
              <Input type="number" min="1" max="5" value={confidenceAfter}
                onChange={(e) => setConfidenceAfter(parseInt(e.target.value))} className="mt-1" />
            </div>
          </div>

          <div>
            <Label className="text-sm">Skills Learned (comma-separated)</Label>
            <Input value={skillsLearned} onChange={(e) => setSkillsLearned(e.target.value)}
              placeholder="e.g., send email, add attachment, create contact" className="mt-1 text-sm" />
          </div>

          <div className="flex items-center space-x-2">
            <Checkbox id="goal" checked={goalAchieved} onCheckedChange={(c) => setGoalAchieved(c as boolean)} />
            <Label htmlFor="goal" className="text-sm cursor-pointer">Primary goal achieved</Label>
          </div>

          <Textarea value={recommendations} onChange={(e) => setRecommendations(e.target.value)}
            placeholder="Recommendations for next session..." rows={2} className="text-sm" />

          {/* Follow-Up */}
          <div className="p-2 bg-white dark:bg-earth-800 rounded border">
            <div className="flex items-center space-x-2 mb-2">
              <Checkbox id="followup" checked={wantsFollowUp} onCheckedChange={(c) => setWantsFollowUp(c as boolean)} />
              <Label htmlFor="followup" className="text-sm cursor-pointer font-medium">
                <ArrowRight className="w-3 h-3 inline mr-1" />
                Recommend follow-up session
              </Label>
            </div>
            {wantsFollowUp && (
              <div className="space-y-2 ml-6">
                <Input value={followUpReason} onChange={(e) => setFollowUpReason(e.target.value)}
                  placeholder="Why follow-up is needed..." className="text-sm" />
                <Select value={followUpTiming} onValueChange={setFollowUpTiming}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="3 days">3 days</SelectItem>
                    <SelectItem value="1 week">1 week</SelectItem>
                    <SelectItem value="2 weeks">2 weeks</SelectItem>
                    <SelectItem value="1 month">1 month</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>

          <div className="flex gap-2">
            <Button size="sm" disabled={completeSessionMutation.isPending} onClick={handleCompleteSession}
              className="flex-1 bg-green-600 hover:bg-green-700 text-white">
              {completeSessionMutation.isPending ? <Loader className="w-4 h-4 motion-safe:animate-spin mr-1" /> : <CheckCircle className="w-4 h-4 mr-1" />}
              Complete Session
            </Button>
            <Button size="sm" variant="outline" onClick={() => setActivePanel('none')} className="flex-1">
              Cancel
            </Button>
          </div>
        </div>
      )}

      {/* Add Resource Panel */}
      {activePanel === 'resource' && (
        <div className="space-y-2 p-3 bg-earth-50 dark:bg-earth-800/20 rounded border border-earth-200 dark:border-earth-700 mt-2">
          <h4 className="font-semibold text-earth-900 dark:text-lsc-orange-light/80 text-sm">Add Resource Handout</h4>
          <Input value={resourceTitle} onChange={(e) => setResourceTitle(e.target.value)}
            placeholder="Resource title..." className="text-sm" />
          <Input value={resourceUrl} onChange={(e) => setResourceUrl(e.target.value)}
            placeholder="URL (optional)..." className="text-sm" />
          <Textarea value={resourceDescription} onChange={(e) => setResourceDescription(e.target.value)}
            placeholder="Description..." rows={2} className="text-sm" />
          <div className="flex gap-2">
            <Button size="sm" disabled={addResourceMutation.isPending} onClick={handleAddResource} className="flex-1">
              {addResourceMutation.isPending ? <Loader className="w-4 h-4 motion-safe:animate-spin mr-1" /> : <LinkIcon className="w-4 h-4 mr-1" />}
              Add Resource
            </Button>
            <Button size="sm" variant="outline" onClick={() => setActivePanel('none')} className="flex-1">
              Cancel
            </Button>
          </div>
        </div>
      )}

      {/* Patron History Panel */}
      {activePanel === 'history' && (
        <div className="space-y-2 p-3 bg-purple-50 dark:bg-purple-900/20 rounded border border-purple-200 dark:border-purple-800 mt-2">
          <h4 className="font-semibold text-purple-900 dark:text-purple-200 text-sm flex items-center gap-1">
            <UserSearch className="w-4 h-4" />
            Patron Session History
          </h4>
          {historyLoading ? (
            <div className="flex justify-center py-4">
              <Loader className="w-5 h-5 motion-safe:animate-spin" />
            </div>
          ) : patronHistory && patronHistory.length > 0 ? (
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {patronHistory.map((past) => (
                <div key={past.id} className="p-2 bg-white dark:bg-earth-800 rounded border text-sm">
                  <div className="flex justify-between">
                    <span className="font-medium">{past.topic.replace(/_/g, ' ')}</span>
                    <span className="text-earth-600 dark:text-earth-300 text-xs">
                      {format(new Date(past.start_time), 'MMM d, yyyy')}
                    </span>
                  </div>
                  {past.session_notes?.map((n) => (
                    <div key={n.id} className="text-earth-600 dark:text-earth-300 mt-1">
                      <p>{n.content}</p>
                      {n.recommendations && (
                        <p className="text-lsc-orange dark:text-lsc-orange-light">Rec: {n.recommendations}</p>
                      )}
                      {n.patron_comprehension_level && (
                        <p className="text-earth-600 dark:text-earth-300">Comprehension: {n.patron_comprehension_level}/5</p>
                      )}
                    </div>
                  ))}
                  {past.impact_tracking && (
                    <div className="text-xs text-purple-700 dark:text-purple-300 mt-1">
                      Confidence: {past.impact_tracking.confidence_before} → {past.impact_tracking.confidence_after}
                      {past.impact_tracking.goal_achieved && ' | Goal achieved'}
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-purple-700 dark:text-purple-300">No previous sessions found for this patron.</p>
          )}
          <Button size="sm" variant="outline" onClick={() => setActivePanel('none')} className="w-full mt-2">
            Close
          </Button>
        </div>
      )}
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
          <p className="text-earth-600 dark:text-earth-300">No bookings found</p>
        ) : (
          <div className="space-y-2">
            {bookings.map((booking) => (
              <div key={booking.id} className="p-3 border rounded hover:bg-earth-50 dark:bg-earth-900 dark:hover:bg-earth-800">
                <div className="flex justify-between items-start">
                  <div>
                    <div className="font-medium">
                      {booking.topic.replace(/_/g, ' ')} - {booking.contact_name}
                    </div>
                    <div className="text-sm text-earth-600 dark:text-earth-300">
                      {format(new Date(booking.start_time), 'MMM d, yyyy h:mm a')}
                    </div>
                  </div>
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                    booking.status === 'confirmed' ? 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300'
                    : booking.status === 'completed' ? 'bg-earth-100 dark:bg-earth-800/30 text-earth-800 dark:text-lsc-orange-light'
                    : booking.status === 'cancelled' ? 'bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-300'
                    : 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-300'
                  }`}>
                    {booking.status.replace(/_/g, ' ')}
                  </span>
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
          <div className="text-3xl font-bold text-lsc-orange dark:text-lsc-orange-light">
            {workloadStats?.total_sessions || 0}
          </div>
          <p className="text-sm text-earth-600 dark:text-earth-300 mt-2">Last 30 days</p>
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
          <p className="text-sm text-earth-600 dark:text-earth-300 mt-2">Last 30 days</p>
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
          <p className="text-sm text-earth-600 dark:text-earth-300 mt-2">Minutes</p>
        </CardContent>
      </Card>
    </div>
  )
}

function AdminActions() {
  const queryClient = useQueryClient()

  const reminderMutation = useMutation({
    mutationFn: techBookingAPI.triggerReminders,
    onSuccess: (data) => {
      toast.success(data.message)
    },
    onError: (error: any) => {
      toast.error(error?.message || 'Failed to send reminders')
    },
  })

  const noShowMutation = useMutation({
    mutationFn: techBookingAPI.triggerNoShowDetection,
    onSuccess: (data) => {
      toast.success(data.message)
      queryClient.invalidateQueries({ queryKey: ['all-tech-bookings'] })
    },
    onError: (error: any) => {
      toast.error(error?.message || 'Failed to detect no-shows')
    },
  })

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Bell className="w-5 h-5" />
            Appointment Reminders
          </CardTitle>
          <CardDescription>
            Send reminder emails to patrons with sessions in the next 24 hours
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button
            onClick={() => reminderMutation.mutate()}
            disabled={reminderMutation.isPending}
            className="w-full"
          >
            {reminderMutation.isPending ? (
              <Loader className="w-4 h-4 motion-safe:animate-spin mr-2" />
            ) : (
              <Send className="w-4 h-4 mr-2" />
            )}
            Send Reminders
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <AlertTriangle className="w-5 h-5" />
            No-Show Detection
          </CardTitle>
          <CardDescription>
            Mark past bookings as no-show if the patron didn't check in (15-min grace period)
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button
            onClick={() => noShowMutation.mutate()}
            disabled={noShowMutation.isPending}
            variant="outline"
            className="w-full"
          >
            {noShowMutation.isPending ? (
              <Loader className="w-4 h-4 motion-safe:animate-spin mr-2" />
            ) : (
              <AlertTriangle className="w-4 h-4 mr-2" />
            )}
            Detect No-Shows
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}

export default StaffTechBookingPage
