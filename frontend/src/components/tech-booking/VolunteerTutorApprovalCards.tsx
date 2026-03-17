/**
 * Volunteer Tutor Approval Cards
 *
 * Interactive cards for reviewing and approving volunteer tutors.
 */

import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import {
  User,
  Mail,
  Phone,
  Badge as BadgeIcon,
  CheckCircle,
  XCircle,
  Star,
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Checkbox } from '@/components/ui/checkbox'
import { Label } from '@/components/ui/label'
import * as techBookingAPI from '@/api/tech-booking-api'
import { useTranslation } from '@/i18n'

interface VolunteerTutorApprovalCardsProps {
  tutors: techBookingAPI.TechVolunteerTutor[]
  onApprovalChange: () => void
}

export function VolunteerTutorApprovalCards({
  tutors,
  onApprovalChange,
}: VolunteerTutorApprovalCardsProps) {
  const { t } = useTranslation()
  const [_selectedTutors, setSelectedTutors] = useState<number[]>([])
  const [expandedTutor, setExpandedTutor] = useState<number | null>(null)

  const approveMutation = useMutation({
    mutationFn: (tutorId: number) =>
      techBookingAPI.approveVolunteerTutor(tutorId),
    onSuccess: () => {
      toast.success('Tutor approved!')
      onApprovalChange()
    },
    onError: (error: any) => {
      toast.error(error?.message || 'Failed to approve tutor')
    },
  })

  const _updateMutation = useMutation({
    mutationFn: (data: { tutorId: number; updates: any }) =>
      techBookingAPI.updateVolunteerTutor(data.tutorId, data.updates),
    onSuccess: () => {
      toast.success('Tutor updated')
      onApprovalChange()
    },
    onError: (error: any) => {
      toast.error(error?.message || 'Failed to update tutor')
    },
  })

  const pendingTutors = tutors.filter((t) => t.approval_status === 'pending')
  const approvedTutors = tutors.filter((t) => t.approval_status === 'approved')

  if (pendingTutors.length === 0 && approvedTutors.length === 0) {
    return (
      <Card>
        <CardContent className="text-center py-8">
          <p className="text-earth-600 dark:text-earth-300">{t('components.techBooking.volunteerTutorApprovalCards.noVolunteerTutorsToReview')}</p>
        </CardContent>
      </Card>
    )
  }

  const renderTutorCard = (tutor: techBookingAPI.TechVolunteerTutor) => (
    <Card
      key={tutor.id}
      className={
        tutor.approval_status === 'pending'
          ? 'border-yellow-300 dark:border-yellow-700 bg-yellow-50 dark:bg-yellow-900/20'
          : 'border-green-300 dark:border-green-700 bg-green-50 dark:bg-green-900/20'
      }
    >
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <CardTitle className="text-base">{tutor.volunteer_id}</CardTitle>
            <div className="flex gap-2 mt-2 flex-wrap">
              {tutor.expertise_topics.map((topic) => (
                <Badge key={topic} variant="secondary" className="text-xs">
                  {topic.replace(/_/g, ' ')}
                </Badge>
              ))}
            </div>
          </div>
          <Badge
            className={
              tutor.approval_status === 'pending'
                ? 'bg-yellow-600'
                : 'bg-green-600'
            }
          >
            {tutor.approval_status === 'pending' ? 'Pending' : 'Approved'}
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-3">
        {/* Contact Info */}
        <div className="space-y-1 text-sm">
          {tutor.email && (
            <div className="flex items-center gap-2 text-earth-700 dark:text-earth-200">
              <Mail className="w-4 h-4 text-earth-500 dark:text-earth-300" />
              <a href={`mailto:${tutor.email}`} className="hover:underline">
                {tutor.email}
              </a>
            </div>
          )}
          {tutor.phone && (
            <div className="flex items-center gap-2 text-earth-700 dark:text-earth-200">
              <Phone className="w-4 h-4 text-earth-500 dark:text-earth-300" />
              <a href={`tel:${tutor.phone}`} className="hover:underline">
                {tutor.phone}
              </a>
            </div>
          )}
        </div>

        {/* Background */}
        {tutor.background && (
          <div className="p-2 bg-white dark:bg-earth-800 rounded border dark:border-earth-700 text-sm">
            <div className="font-semibold text-earth-900 dark:text-earth-50 mb-1">Background:</div>
            <p className="text-earth-700 dark:text-earth-200">{tutor.background}</p>
          </div>
        )}

        {/* Verification Status */}
        <div className="grid grid-cols-2 gap-2 text-sm">
          <div className="flex items-center gap-2">
            <Checkbox
              checked={tutor.has_background_check}
              disabled
              className="pointer-events-none"
            />
            <Label className="cursor-default">Background Check</Label>
          </div>
          <div className="flex items-center gap-2">
            <Checkbox
              checked={tutor.training_completed}
              disabled
              className="pointer-events-none"
            />
            <Label className="cursor-default">Training Complete</Label>
          </div>
        </div>

        {/* Statistics */}
        {tutor.total_sessions > 0 && (
          <div className="flex items-center justify-between text-sm p-2 bg-white dark:bg-earth-800 rounded border dark:border-earth-700">
            <div>
              <div className="text-earth-600 dark:text-earth-300">Sessions</div>
              <div className="font-bold text-lg">{tutor.total_sessions}</div>
            </div>
            <div className="flex items-center gap-1">
              <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
              <span className="font-semibold">
                {tutor.average_rating.toFixed(1)}
              </span>
            </div>
          </div>
        )}

        {/* Approval Actions */}
        {tutor.approval_status === 'pending' && (
          <div className="flex gap-2">
            <Button
              onClick={() => approveMutation.mutate(tutor.id)}
              disabled={approveMutation.isPending}
              className="flex-1 bg-green-600 hover:bg-green-700"
              size="sm"
            >
              <CheckCircle className="w-4 h-4 mr-1" />
              Approve
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setExpandedTutor(expandedTutor === tutor.id ? null : tutor.id)}
            >
              More Info
            </Button>
          </div>
        )}

        {/* Expanded Details */}
        {expandedTutor === tutor.id && (
          <div className="p-3 bg-white dark:bg-earth-800 rounded border-l-4 border-lsc-orange/50 space-y-3 mt-3">
            <div>
              <Label className="text-sm font-semibold">Topics (Edit)</Label>
              <div className="mt-1 flex flex-wrap gap-1">
                {tutor.expertise_topics.map((topic) => (
                  <Badge key={topic} variant="outline" className="text-xs">
                    {topic.replace(/_/g, ' ')}
                  </Badge>
                ))}
              </div>
            </div>

            {tutor.approval_status === 'pending' && (
              <>
                <div>
                  <Label htmlFor={`status-${tutor.id}`} className="text-sm">
                    Approval Status
                  </Label>
                  <Select
                    defaultValue="pending"
                    onValueChange={(value) => {
                      if (value === 'approved') {
                        approveMutation.mutate(tutor.id)
                      }
                    }}
                  >
                    <SelectTrigger id={`status-${tutor.id}`} className="mt-1">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="pending">Pending Review</SelectItem>
                      <SelectItem value="approved">Approve</SelectItem>
                      <SelectItem value="rejected">Reject</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <Button
                  onClick={() => setExpandedTutor(null)}
                  variant="outline"
                  size="sm"
                  className="w-full"
                >
                  Close
                </Button>
              </>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  )

  return (
    <div className="space-y-6">
      {/* Pending Tutors */}
      {pendingTutors.length > 0 && (
        <div>
          <h3 className="text-lg font-semibold text-yellow-900 dark:text-yellow-100 mb-3 flex items-center gap-2">
            <BadgeIcon className="w-5 h-5" />
            Pending Approval ({pendingTutors.length})
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {pendingTutors.map(renderTutorCard)}
          </div>
        </div>
      )}

      {/* Approved Tutors */}
      {approvedTutors.length > 0 && (
        <div>
          <h3 className="text-lg font-semibold text-green-900 dark:text-green-100 mb-3 flex items-center gap-2">
            <CheckCircle className="w-5 h-5" />
            Approved Tutors ({approvedTutors.length})
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {approvedTutors.map(renderTutorCard)}
          </div>
        </div>
      )}
    </div>
  )
}

export default VolunteerTutorApprovalCards
