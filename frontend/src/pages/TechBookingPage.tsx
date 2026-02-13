/**
 * Technology Assistance Booking Page
 *
 * Allows patrons to book one-on-one technology help sessions.
 * Features topic selection, skill level assessment, and volunteer coordinator view.
 */

import { useState, useEffect } from 'react'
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
} from 'lucide-react'
import { format, addDays } from 'date-fns'

import * as techBookingAPI from '@/api/tech-booking-api'
import { Button } from '@/components/ui/button'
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
    onSuccess: (booking) => {
      toast.success('Tech help session booked successfully!')
      queryClient.invalidateQueries({ queryKey: ['my-bookings'] })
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
          <h1 className="text-4xl font-bold text-earth-900 mb-2">Technology Help</h1>
          <p className="text-xl text-earth-600">
            Build confidence with one-on-one technology assistance
          </p>
        </div>

        {/* Main Content */}
        <Tabs defaultValue="book" className="w-full">
          <TabsList className="grid w-full grid-cols-2 mb-6">
            <TabsTrigger value="book" className="text-base">
              Book a Session
            </TabsTrigger>
            <TabsTrigger value="my-bookings" className="text-base">
              My Bookings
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
                          <button
                            key={topic.value}
                            type="button"
                            onClick={() => setSelectedTopic(topic.value)}
                            className={`p-3 rounded-lg border-2 text-left transition-all ${
                              selectedTopic === topic.value
                                ? 'border-blue-500 bg-blue-50'
                                : 'border-earth-200 hover:border-earth-300'
                            }`}
                          >
                            <div className="font-medium">{topic.name}</div>
                            <div className="text-sm text-earth-600">{topic.description}</div>
                          </button>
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
                            <button
                              key={level.value}
                              type="button"
                              onClick={() => setSkillLevel(level.value)}
                              className={`p-3 rounded-lg border-2 text-left transition-all ${
                                skillLevel === level.value
                                  ? 'border-blue-500 bg-blue-50'
                                  : 'border-earth-200 hover:border-earth-300'
                              }`}
                            >
                              <div className="font-medium">{level.name}</div>
                              <div className="text-sm text-earth-600">{level.description}</div>
                            </button>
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
                      <div className="space-y-3 p-3 bg-earth-50 rounded-lg border border-earth-200">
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
                      <div className="flex items-center space-x-2 p-3 bg-blue-50 rounded-lg border border-blue-200">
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
                        <div className="p-3 bg-green-50 rounded-lg border border-green-200">
                          <div className="flex items-center gap-2 mb-2">
                            <CheckCircle className="w-5 h-5 text-green-600" />
                            <span className="font-semibold text-green-900">
                              {tutors.length} volunteer{tutors.length !== 1 ? 's' : ''} available for {selectedTopic.replace('_', ' ')}
                            </span>
                          </div>
                          <p className="text-sm text-green-800">
                            Experienced volunteers are ready to help you learn!
                          </p>
                        </div>
                      )}

                      {/* Submit Button */}
                      <Button
                        type="submit"
                        disabled={createBookingMutation.isPending || !selectedTopic}
                        size="lg"
                        className="w-full bg-blue-600 hover:bg-blue-700 text-white text-base py-6"
                      >
                        {createBookingMutation.isPending ? (
                          <Loader className="w-5 h-5 motion-safe:animate-spin mr-2" />
                        ) : (
                          <CheckCircle className="w-5 h-5 mr-2" />
                        )}
                        {createBookingMutation.isPending ? 'Booking...' : 'Book Your Session'}
                      </Button>

                      <p className="text-sm text-earth-600 text-center">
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
        </Tabs>
      </div>
    </div>
  )
}

function MyTechBookings() {
  const { data: bookings = [], isLoading } = useQuery({
    queryKey: ['my-bookings'],
    queryFn: techBookingAPI.getMyBookings,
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
            <h3 className="text-lg font-semibold text-earth-600 mb-1">No bookings yet</h3>
            <p className="text-earth-500">Book a tech help session to get started!</p>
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
                <h3 className="text-lg font-semibold text-earth-900">
                  {booking.topic.replace(/_/g, ' ').toUpperCase()}
                </h3>
                <p className="text-sm text-earth-600 mt-1">
                  {format(new Date(booking.start_time), 'EEE, MMM d, yyyy @ h:mm a')}
                </p>
              </div>
              <span
                className={`px-3 py-1 rounded-full text-sm font-medium ${
                  booking.status === 'confirmed'
                    ? 'bg-green-100 text-green-800'
                    : booking.status === 'completed'
                      ? 'bg-blue-100 text-blue-800'
                      : booking.status === 'cancelled'
                        ? 'bg-red-100 text-red-800'
                        : 'bg-yellow-100 text-yellow-800'
                }`}
              >
                {booking.status.charAt(0).toUpperCase() + booking.status.slice(1)}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <span className="text-earth-600">Skill Level:</span>
                <span className="ml-2 font-medium">{booking.skill_level}</span>
              </div>
              <div>
                <span className="text-earth-600">Duration:</span>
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
          </CardContent>
        </Card>
      ))}
    </div>
  )
}

export default TechBookingPage
