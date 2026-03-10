/**
 * Technology Assistance Booking Page
 *
 * Allows patrons to book one-on-one technology help sessions.
 * Features topic selection, skill level assessment, availability browsing,
 * session history for continuity, impact tracking, and follow-up management.
 */

import { useState } from 'react'
import ConfirmDialog from '@/components/ConfirmDialog'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import {
  Calendar,
  Clock,
  Users,
  BookOpen,
  CheckCircle,
  AlertCircle,
  Loader,
  XCircle,
  TrendingUp,
  Star,
  FileText,
  ArrowRight,
  ThumbsUp,
  ThumbsDown,
  History,
} from 'lucide-react'
import { format, addDays } from 'date-fns'

import * as techBookingAPI from '@/api/tech-booking-api'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useAuth } from '../contexts/AuthContext'

export function TechBookingPage() {
  const { user } = useAuth()
  const queryClient = useQueryClient()

  const [selectedDate, setSelectedDate] = useState<Date>(addDays(new Date(), 1))
  const [selectedTime, setSelectedTime] = useState<string>('09:00')
  const [selectedTopic, setSelectedTopic] = useState<string>('')
  const [skillLevel, setSkillLevel] = useState<string>('beginner')
  const [contactName, setContactName] = useState<string>(user?.full_name || '')
  const [contactEmail, setContactEmail] = useState<string>(user?.email || '')
  const [contactPhone, setContactPhone] = useState<string>('')
  const [description, setDescription] = useState<string>('')
  const [agreeToReminders, setAgreeToReminders] = useState(true)
  const [showCancelConfirm, setShowCancelConfirm] = useState(false)
  const [pendingCancelId, setPendingCancelId] = useState<string | null>(null)

  // Fetch available topics
  const { data: topics = [], isLoading: topicsLoading } = useQuery({
    queryKey: ['tech-topics'],
    queryFn: techBookingAPI.getTechTopics,
  })

  // Fetch skill levels
  const { data: skillLevels = [] } = useQuery({
    queryKey: ['skill-levels'],
    queryFn: techBookingAPI.getSkillLevels,
  })

  // Fetch volunteer tutors for selected topic
  const { data: tutors = [] } = useQuery({
    queryKey: ['volunteer-tutors', selectedTopic],
    queryFn: () => techBookingAPI.getVolunteerTutors(selectedTopic),
    enabled: !!selectedTopic,
  })

  // Create booking mutation
  const createBookingMutation = useMutation({
    mutationFn: (data: techBookingAPI.TechBookingCreate) =>
      techBookingAPI.createBooking(data),
    onSuccess: () => {
      toast.success('Tech help session booked successfully!')
      queryClient.invalidateQueries({ queryKey: ['my-bookings'] })
      queryClient.invalidateQueries({ queryKey: ['booking-history'] })
      // Reset form
      setSelectedTopic('')
      setSkillLevel('beginner')
      setDescription('')
      setSelectedDate(addDays(new Date(), 1))
      setSelectedTime('09:00')
    },
    onError: (error: any) => {
      toast.error(error?.message || 'Failed to book session')
    },
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!selectedTopic) {
      toast.error('Please select a topic')
      return
    }

    if (!contactName || !contactEmail) {
      toast.error('Please provide contact information')
      return
    }

    // Combine date and time
    const startTime = new Date(selectedDate)
    const [hours, minutes] = selectedTime.split(':')
    startTime.setHours(parseInt(hours), parseInt(minutes))

    const endTime = new Date(startTime)
    endTime.setHours(endTime.getHours() + 1) // Default 1 hour session

    createBookingMutation.mutate({
      start_time: startTime.toISOString(),
      end_time: endTime.toISOString(),
      topic: selectedTopic,
      skill_level: skillLevel,
      ...(description ? { description: description } : {}),
      contact_name: contactName,
      contact_email: contactEmail,
      ...(contactPhone ? { contact_phone: contactPhone } : {}),
    })
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 py-8 px-4">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-earth-900 dark:text-earth-50 mb-2">Technology Help</h1>
          <p className="text-xl text-earth-600 dark:text-earth-300">
            Build confidence with one-on-one technology assistance
          </p>
        </div>

        {/* Main Content */}
        <Tabs defaultValue="book" className="w-full">
          <TabsList className="grid w-full grid-cols-4 mb-6">
            <TabsTrigger value="book" className="text-base">
              Book a Session
            </TabsTrigger>
            <TabsTrigger value="my-bookings" className="text-base">
              My Bookings
            </TabsTrigger>
            <TabsTrigger value="history" className="text-base">
              History
            </TabsTrigger>
            <TabsTrigger value="progress" className="text-base">
              My Progress
            </TabsTrigger>
          </TabsList>

          {/* Book Session Tab */}
          <TabsContent value="book">
            <Card>
              <CardHeader>
                <CardTitle>Book Your Tech Help Session</CardTitle>
                <CardDescription>
                  Learn the technology skills you need with patient, personalized instruction
                </CardDescription>
              </CardHeader>

              <CardContent>
                <form onSubmit={handleSubmit} className="space-y-6">
                  {/* Topic Selection */}
                  <div>
                    <Label className="text-base font-semibold mb-3 flex items-center gap-2">
                      <BookOpen className="w-5 h-5" />
                      What would you like help with?
                    </Label>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-3">
                      {topicsLoading ? (
                        <div className="flex items-center justify-center col-span-2">
                          <Loader className="w-5 h-5 motion-safe:animate-spin" />
                        </div>
                      ) : (
                        topics.map((topic) => (
                          <Button variant="secondary"
                            key={topic.value}
                            type="button"
                            onClick={() => setSelectedTopic(topic.value)}
                          >
                            <div>{topic.name}</div>
                            <div>{topic.description}</div>
                          </Button>
                        ))
                      )}
                    </div>
                  </div>

                  {selectedTopic && (
                    <>
                      {/* Skill Level */}
                      <div>
                        <Label className="text-base font-semibold mb-3">Your Skill Level</Label>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mt-3">
                          {skillLevels.map((level) => (
                            <Button variant="secondary"
                              key={level.value}
                              type="button"
                              onClick={() => setSkillLevel(level.value)}
                            >
                              <div>{level.name}</div>
                              <div>{level.description}</div>
                            </Button>
                          ))}
                        </div>
                      </div>

                      {/* Date & Time */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <Label className="text-base font-semibold mb-2 flex items-center gap-2">
                            <Calendar className="w-5 h-5" />
                            Preferred Date
                          </Label>
                          <Input
                            type="date"
                            value={format(selectedDate, 'yyyy-MM-dd')}
                            onChange={(e) => setSelectedDate(new Date(e.target.value))}
                            min={format(addDays(new Date(), 1), 'yyyy-MM-dd')}
                            max={format(addDays(new Date(), 90), 'yyyy-MM-dd')}
                            className="mt-2"
                          />
                        </div>

                        <div>
                          <Label className="text-base font-semibold mb-2 flex items-center gap-2">
                            <Clock className="w-5 h-5" />
                            Preferred Time
                          </Label>
                          <Input
                            type="time"
                            value={selectedTime}
                            onChange={(e) => setSelectedTime(e.target.value)}
                            className="mt-2"
                          />
                        </div>
                      </div>

                      {/* Contact Information */}
                      <div className="space-y-3 p-3 bg-earth-50 dark:bg-earth-900 rounded-lg border border-earth-200 dark:border-earth-700">
                        <Label className="text-base font-semibold">Contact Information</Label>

                        <div>
                          <Label htmlFor="name" className="text-sm">
                            Name
                          </Label>
                          <Input
                            id="name"
                            value={contactName}
                            onChange={(e) => setContactName(e.target.value)}
                            required
                            placeholder="Your name"
                            className="mt-1"
                          />
                        </div>

                        <div>
                          <Label htmlFor="email" className="text-sm">
                            Email
                          </Label>
                          <Input
                            id="email"
                            type="email"
                            value={contactEmail}
                            onChange={(e) => setContactEmail(e.target.value)}
                            required
                            placeholder="your@email.com"
                            className="mt-1"
                          />
                        </div>

                        <div>
                          <Label htmlFor="phone" className="text-sm">
                            Phone (optional)
                          </Label>
                          <Input
                            id="phone"
                            type="tel"
                            value={contactPhone}
                            onChange={(e) => setContactPhone(e.target.value)}
                            placeholder="(555) 123-4567"
                            className="mt-1"
                          />
                        </div>
                      </div>

                      {/* Description */}
                      <div>
                        <Label htmlFor="description" className="text-base font-semibold mb-2">
                          What specific questions do you have? (optional)
                        </Label>
                        <Textarea
                          id="description"
                          value={description}
                          onChange={(e) => setDescription(e.target.value)}
                          placeholder="e.g., I want to learn how to send emails and attachments"
                          rows={3}
                          className="mt-2"
                        />
                      </div>

                      {/* Reminders */}
                      <div className="flex items-center space-x-2 p-3 bg-earth-50 dark:bg-earth-800/20 rounded-lg border border-earth-200 dark:border-earth-700">
                        <Checkbox
                          id="reminders"
                          checked={agreeToReminders}
                          onCheckedChange={setAgreeToReminders}
                        />
                        <Label htmlFor="reminders" className="text-sm cursor-pointer flex-1">
                          I want to receive a reminder email 24 hours before my session
                        </Label>
                      </div>

                      {/* Available Tutors */}
                      {tutors.length > 0 && (
                        <div className="p-3 bg-green-50 dark:bg-green-900/20 rounded-lg border border-green-200 dark:border-green-800">
                          <div className="flex items-center gap-2 mb-2">
                            <CheckCircle className="w-5 h-5 text-green-600" />
                            <span className="font-semibold text-green-900 dark:text-green-200">
                              {tutors.length} volunteer{tutors.length !== 1 ? 's' : ''} available for {selectedTopic.replace('_', ' ')}
                            </span>
                          </div>
                          <p className="text-sm text-green-800 dark:text-green-300">
                            Experienced volunteers are ready to help you learn!
                          </p>
                        </div>
                      )}

                      {/* Submit Button */}
                      <Button
                        type="submit"
                        disabled={createBookingMutation.isPending || !selectedTopic}
                        size="lg"
                        className="w-full bg-lsc-orange hover:bg-lsc-orange/90 text-white text-base py-6"
                      >
                        {createBookingMutation.isPending ? (
                          <Loader className="w-5 h-5 motion-safe:animate-spin mr-2" />
                        ) : (
                          <CheckCircle className="w-5 h-5 mr-2" />
                        )}
                        {createBookingMutation.isPending ? 'Booking...' : 'Book Your Session'}
                      </Button>

                      <p className="text-sm text-earth-600 dark:text-earth-300 text-center">
                        You'll receive a confirmation email with session details and a link to check in.
                      </p>
                    </>
                  )}
                </form>
              </CardContent>
            </Card>
          </TabsContent>

          {/* My Bookings Tab */}
          <TabsContent value="my-bookings">
            <MyTechBookings />
          </TabsContent>

          {/* History Tab */}
          <TabsContent value="history">
            <BookingHistory />
          </TabsContent>

          {/* Progress Tab */}
          <TabsContent value="progress">
            <ProgressView />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}

function MyTechBookings() {
  const queryClient = useQueryClient()

  const { data: bookings = [], isLoading } = useQuery({
    queryKey: ['my-bookings'],
    queryFn: techBookingAPI.getMyBookings,
  })

  const cancelMutation = useMutation({
    mutationFn: ({ id, reason }: { id: number; reason?: string }) =>
      techBookingAPI.cancelBooking(id, reason),
    onSuccess: () => {
      toast.success('Booking cancelled')
      queryClient.invalidateQueries({ queryKey: ['my-bookings'] })
    },
    onError: (error: any) => {
      toast.error(error?.message || 'Failed to cancel booking')
    },
  })

  const followUpAcceptMutation = useMutation({
    mutationFn: ({ bookingId, followUpId }: { bookingId: number; followUpId: number }) =>
      techBookingAPI.acceptFollowUp(bookingId, followUpId),
    onSuccess: () => {
      toast.success('Follow-up session accepted!')
      queryClient.invalidateQueries({ queryKey: ['my-bookings'] })
    },
  })

  const followUpDeclineMutation = useMutation({
    mutationFn: ({ bookingId, followUpId }: { bookingId: number; followUpId: number }) =>
      techBookingAPI.declineFollowUp(bookingId, followUpId),
    onSuccess: () => {
      toast.success('Follow-up declined')
      queryClient.invalidateQueries({ queryKey: ['my-bookings'] })
    },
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

  if (bookings.length === 0) {
    return (
      <Card>
        <CardContent className="py-8">
          <div className="text-center">
            <Users className="w-12 h-12 text-earth-300 mx-auto mb-3" />
            <h3 className="text-lg font-semibold text-earth-600 dark:text-earth-300 mb-1">No bookings yet</h3>
            <p className="text-earth-600 dark:text-earth-300">Book a tech help session to get started!</p>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-3">
      {bookings.map((booking) => (
        <Card key={booking.id} className="overflow-hidden">
          <CardContent className="p-4">
            <div className="flex items-start justify-between mb-3">
              <div>
                <h3 className="text-lg font-semibold text-earth-900 dark:text-earth-50">
                  {booking.topic.replace(/_/g, ' ').toUpperCase()}
                </h3>
                <p className="text-sm text-earth-600 dark:text-earth-300 mt-1">
                  {format(new Date(booking.start_time), 'EEE, MMM d, yyyy @ h:mm a')}
                </p>
              </div>
              <span
                className={`px-3 py-1 rounded-full text-sm font-medium ${
                  booking.status === 'confirmed'
                    ? 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300'
                    : booking.status === 'completed'
                      ? 'bg-earth-100 dark:bg-earth-800/30 text-earth-800 dark:text-lsc-orange-light'
                      : booking.status === 'cancelled'
                        ? 'bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-300'
                        : booking.status === 'in_progress'
                          ? 'bg-purple-100 dark:bg-purple-900/30 text-purple-800 dark:text-purple-300'
                          : 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-300'
                }`}
              >
                {booking.status.replace(/_/g, ' ').charAt(0).toUpperCase() + booking.status.replace(/_/g, ' ').slice(1)}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <span className="text-earth-600 dark:text-earth-300">Skill Level:</span>
                <span className="ml-2 font-medium">{booking.skill_level}</span>
              </div>
              <div>
                <span className="text-earth-600 dark:text-earth-300">Duration:</span>
                <span className="ml-2 font-medium">
                  {Math.round(
                    (new Date(booking.end_time).getTime() -
                      new Date(booking.start_time).getTime()) /
                      (1000 * 60),
                  )}{' '}
                  minutes
                </span>
              </div>
            </div>

            {/* Cancel Button for active bookings */}
            {['pending', 'confirmed'].includes(booking.status) && (
              <div className="mt-3 pt-3 border-t border-earth-200 dark:border-earth-700">
                <Button
                  variant="outline"
                  size="sm"
                  className="text-red-600 border-red-200 dark:border-red-800 hover:bg-red-50 dark:bg-red-900/20"
                  disabled={cancelMutation.isPending}
                  onClick={() => {
                    setPendingCancelId(booking.id)
                    setShowCancelConfirm(true)
                  }}
                >
                  <XCircle className="w-4 h-4 mr-1" />
                  Cancel Booking
                </Button>
              </div>
            )}

            {/* Follow-up recommendations */}
            {(booking as techBookingAPI.BookingDetailResponse).follow_ups?.map((followUp) => (
              followUp.status === 'pending' && !followUp.patron_agreed && (
                <div key={followUp.id} className="mt-3 pt-3 border-t border-earth-200 dark:border-earth-700">
                  <div className="p-3 bg-earth-50 dark:bg-earth-800/20 rounded-lg border border-earth-200 dark:border-earth-700">
                    <div className="flex items-center gap-2 mb-2">
                      <ArrowRight className="w-4 h-4 text-lsc-orange dark:text-lsc-orange-light" />
                      <span className="font-medium text-earth-900 dark:text-lsc-orange-light/80 text-sm">
                        Follow-Up Recommended
                      </span>
                    </div>
                    {followUp.reason && (
                      <p className="text-sm text-earth-800 dark:text-lsc-orange-light mb-2">{followUp.reason}</p>
                    )}
                    {followUp.suggested_topics && followUp.suggested_topics.length > 0 && (
                      <p className="text-sm text-lsc-orange dark:text-lsc-orange-light mb-2">
                        Topics: {followUp.suggested_topics.join(', ')}
                      </p>
                    )}
                    {followUp.suggested_timing && (
                      <p className="text-sm text-lsc-orange dark:text-lsc-orange-light mb-2">
                        Suggested timing: {followUp.suggested_timing}
                      </p>
                    )}
                    <div className="flex gap-2 mt-2">
                      <Button
                        size="sm"
                        className="bg-lsc-orange text-white"
                        disabled={followUpAcceptMutation.isPending}
                        onClick={() => followUpAcceptMutation.mutate({
                          bookingId: booking.id,
                          followUpId: followUp.id,
                        })}
                      >
                        <ThumbsUp className="w-3 h-3 mr-1" />
                        Accept
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={followUpDeclineMutation.isPending}
                        onClick={() => followUpDeclineMutation.mutate({
                          bookingId: booking.id,
                          followUpId: followUp.id,
                        })}
                      >
                        <ThumbsDown className="w-3 h-3 mr-1" />
                        Decline
                      </Button>
                    </div>
                  </div>
                </div>
              )
            ))}
          </CardContent>
        </Card>
      ))}
    </div>
  )
}

function BookingHistory() {
  const { data: history, isLoading } = useQuery({
    queryKey: ['booking-history'],
    queryFn: techBookingAPI.getBookingHistory,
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

  if (!history || history.bookings.length === 0) {
    return (
      <Card>
        <CardContent className="py-8">
          <div className="text-center">
            <History className="w-12 h-12 text-earth-300 mx-auto mb-3" />
            <h3 className="text-lg font-semibold text-earth-600 dark:text-earth-300 mb-1">No session history yet</h3>
            <p className="text-earth-600 dark:text-earth-300">Your completed sessions will appear here with notes and resources.</p>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-4">
      {/* Summary */}
      <Card className="bg-earth-50 dark:bg-earth-800/20 border-earth-200 dark:border-earth-700">
        <CardContent className="p-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
            <div>
              <div className="text-2xl font-bold text-earth-900 dark:text-lsc-orange-light/80">{history.total_sessions}</div>
              <div className="text-sm text-lsc-orange dark:text-lsc-orange-light">Total Sessions</div>
            </div>
            <div>
              <div className="text-2xl font-bold text-earth-900 dark:text-lsc-orange-light/80">
                {history.topics_covered.length}
              </div>
              <div className="text-sm text-lsc-orange dark:text-lsc-orange-light">Topics Explored</div>
            </div>
            <div>
              <div className="text-2xl font-bold text-earth-900 dark:text-lsc-orange-light/80">
                {history.impact_summary?.skills_learned.length || 0}
              </div>
              <div className="text-sm text-lsc-orange dark:text-lsc-orange-light">Skills Learned</div>
            </div>
            <div>
              <div className="text-2xl font-bold text-earth-900 dark:text-lsc-orange-light/80">
                {history.impact_summary
                  ? `${Math.round(history.impact_summary.goal_achievement_rate * 100)}%`
                  : '0%'}
              </div>
              <div className="text-sm text-lsc-orange dark:text-lsc-orange-light">Goals Achieved</div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Booking History List */}
      {history.bookings.map((booking) => (
        <Card key={booking.id}>
          <CardContent className="p-4">
            <div className="flex items-start justify-between mb-2">
              <div>
                <h3 className="font-semibold text-earth-900 dark:text-earth-50">
                  {booking.topic.replace(/_/g, ' ').toUpperCase()}
                </h3>
                <p className="text-sm text-earth-600 dark:text-earth-300">
                  {format(new Date(booking.start_time), 'EEE, MMM d, yyyy @ h:mm a')}
                </p>
              </div>
              <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                booking.status === 'completed'
                  ? 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300'
                  : 'bg-earth-100 dark:bg-earth-700 text-earth-800 dark:text-earth-100'
              }`}>
                {booking.status.replace(/_/g, ' ')}
              </span>
            </div>

            {/* Session Notes */}
            {booking.session_notes && booking.session_notes.length > 0 && (
              <div className="mt-3 p-3 bg-earth-50 dark:bg-earth-900 rounded border border-earth-200 dark:border-earth-700">
                <div className="flex items-center gap-1 mb-1 text-sm font-medium text-earth-700 dark:text-earth-200">
                  <FileText className="w-4 h-4" />
                  Session Notes
                </div>
                {booking.session_notes.map((note) => (
                  <div key={note.id} className="text-sm text-earth-600 dark:text-earth-300 mt-1">
                    <p>{note.content}</p>
                    {note.recommendations && (
                      <p className="mt-1 text-lsc-orange dark:text-lsc-orange-light">
                        Next steps: {note.recommendations}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* Resources */}
            {booking.resources && booking.resources.length > 0 && (
              <div className="mt-2 p-3 bg-green-50 dark:bg-green-900/20 rounded border border-green-200 dark:border-green-800">
                <div className="text-sm font-medium text-green-800 dark:text-green-300 mb-1">
                  Resources Provided
                </div>
                {booking.resources.map((resource) => (
                  <div key={resource.id} className="text-sm text-green-700 dark:text-green-300">
                    {resource.resource_url ? (
                      <a
                        href={resource.resource_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="underline hover:text-green-900 dark:text-green-200"
                      >
                        {resource.title}
                      </a>
                    ) : (
                      <span>{resource.title}</span>
                    )}
                    {resource.description && (
                      <span className="text-green-600"> - {resource.description}</span>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* Impact */}
            {booking.impact_tracking && (
              <div className="mt-2 p-3 bg-purple-50 dark:bg-purple-900/20 rounded border border-purple-200 dark:border-purple-800">
                <div className="text-sm font-medium text-purple-800 dark:text-purple-300 mb-1">
                  Session Impact
                </div>
                <div className="grid grid-cols-2 gap-2 text-sm text-purple-700 dark:text-purple-300">
                  {booking.impact_tracking.confidence_before != null && booking.impact_tracking.confidence_after != null && (
                    <div>
                      Confidence: {booking.impact_tracking.confidence_before} → {booking.impact_tracking.confidence_after}
                    </div>
                  )}
                  {booking.impact_tracking.goal_achieved && (
                    <div className="flex items-center gap-1">
                      <CheckCircle className="w-3 h-3" /> Goal achieved
                    </div>
                  )}
                  {booking.impact_tracking.skills_learned && booking.impact_tracking.skills_learned.length > 0 && (
                    <div className="col-span-2">
                      Skills: {booking.impact_tracking.skills_learned.join(', ')}
                    </div>
                  )}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      ))}
    </div>
  )
}

function ProgressView() {
  const { data: impact, isLoading } = useQuery({
    queryKey: ['impact-summary'],
    queryFn: techBookingAPI.getImpactSummary,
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

  if (!impact || impact.total_sessions === 0) {
    return (
      <Card>
        <CardContent className="py-8">
          <div className="text-center">
            <TrendingUp className="w-12 h-12 text-earth-300 mx-auto mb-3" />
            <h3 className="text-lg font-semibold text-earth-600 dark:text-earth-300 mb-1">No progress data yet</h3>
            <p className="text-earth-600 dark:text-earth-300">Complete a tech help session to start tracking your progress!</p>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <>
    <div className="space-y-4">
      {/* Progress Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className="bg-gradient-to-br from-blue-50 to-blue-100 border-earth-200 dark:border-earth-700">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg text-earth-900 dark:text-lsc-orange-light/80 flex items-center gap-2">
              <TrendingUp className="w-5 h-5" />
              Confidence Growth
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-lsc-orange dark:text-lsc-orange-light">
              +{impact.average_confidence_improvement.toFixed(1)}
            </div>
            <p className="text-sm text-lsc-orange dark:text-lsc-orange-light mt-1">Average confidence improvement per session</p>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-green-50 to-green-100 border-green-200 dark:border-green-800">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg text-green-900 dark:text-green-200 flex items-center gap-2">
              <CheckCircle className="w-5 h-5" />
              Goals Achieved
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-green-700 dark:text-green-300">
              {Math.round(impact.goal_achievement_rate * 100)}%
            </div>
            <p className="text-sm text-green-600 mt-1">
              of sessions achieved the primary goal
            </p>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-yellow-50 to-yellow-100 border-yellow-200 dark:border-yellow-800">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg text-yellow-900 dark:text-yellow-200 flex items-center gap-2">
              <Star className="w-5 h-5" />
              Satisfaction
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-yellow-700 dark:text-yellow-300">
              {impact.average_satisfaction.toFixed(1)}/5
            </div>
            <p className="text-sm text-yellow-600 mt-1">Average satisfaction rating</p>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-purple-50 to-purple-100 border-purple-200 dark:border-purple-800">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg text-purple-900 dark:text-purple-200 flex items-center gap-2">
              <BookOpen className="w-5 h-5" />
              Sessions Completed
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-purple-700 dark:text-purple-300">
              {impact.total_sessions}
            </div>
            <p className="text-sm text-purple-600 mt-1">Total tech help sessions</p>
          </CardContent>
        </Card>
      </div>

      {/* Skills Learned */}
      {impact.skills_learned.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <CheckCircle className="w-5 h-5 text-green-600" />
              Skills You've Learned
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {impact.skills_learned.map((skill) => (
                <span
                  key={skill}
                  className="px-3 py-1 rounded-full bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300 text-sm font-medium"
                >
                  {skill}
                </span>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Encouragement */}
      <Card className="bg-gradient-to-r from-indigo-500 to-blue-500 text-white">
        <CardContent className="py-6 text-center">
          <p className="text-lg font-medium">
            Patience + practice = tech confidence
          </p>
          <p className="text-sm mt-2 text-earth-100">
            Every session is a step forward. Keep learning at your own pace!
          </p>
        </CardContent>
      </Card>
    </div>

      <ConfirmDialog
        isOpen={showCancelConfirm}
        title="Cancel Booking"
        message="Are you sure you want to cancel this booking?"
        confirmText="Yes, cancel booking"
        cancelText="Go back"
        confirmVariant="danger"
        onConfirm={() => {
          if (pendingCancelId) {
            cancelMutation.mutate({ id: pendingCancelId })
          }
          setShowCancelConfirm(false)
          setPendingCancelId(null)
        }}
        onCancel={() => {
          setShowCancelConfirm(false)
          setPendingCancelId(null)
        }}
        loading={cancelMutation.isPending}
      />
    </>
  )
}

export default TechBookingPage
