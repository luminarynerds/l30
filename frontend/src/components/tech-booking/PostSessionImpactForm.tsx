/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * Post-Session Impact Form
 *
 * Staff fills out immediately after session to record outcomes and impact.
 */

import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { CheckCircle, Star, ThumbsUp } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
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
import * as techBookingAPI from '@/api/tech-booking-api'
import { useTranslation} from '@/i18n'

interface PostSessionImpactFormProps {
  booking: techBookingAPI.BookingDetailResponse
  onSubmit: () => void
}

export function PostSessionImpactForm({
  booking,
  onSubmit,
}: PostSessionImpactFormProps) {
  const { t } = useTranslation()
  const [confidenceBefore, setConfidenceBefore] = useState<string>('2')
  const [confidenceAfter, setConfidenceAfter] = useState<string>('4')
  const [independenceLevel, setIndependenceLevel] = useState<string>('3')
  const [goalAchieved, setGoalAchieved] = useState(true)
  const [satisfactionRating, setSatisfactionRating] = useState<string>('5')
  const [patronFeedback, setPatronFeedback] = useState('')
  const [interestedInFollowUp, setInterestedInFollowUp] = useState(false)
  const [staffRecommendation, setStaffRecommendation] = useState('')
  const [skillsLearned, setSkillsLearned] = useState<string>('')

  const submitMutation = useMutation({
    mutationFn: (data: Record<string, unknown>) => techBookingAPI.recordImpact(booking.id, data as Partial<techBookingAPI.TechSkillImpact>),
    onSuccess: () => {
      toast.success(t('toast.tech-booking.impactRecordedSuccessfully'))
      onSubmit()
    },
    onError: (error: Error) => {
      toast.error(error?.message || t('toast.tech-booking.failedToRecordImpact'))
    },
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    submitMutation.mutate({
      confidence_before: parseInt(confidenceBefore),
      confidence_after: parseInt(confidenceAfter),
      independence_level: parseInt(independenceLevel),
      goal_achieved: goalAchieved,
      satisfaction_rating: parseInt(satisfactionRating),
      patron_feedback: patronFeedback || undefined,
      interested_in_future_sessions: interestedInFollowUp,
      skills_learned: skillsLearned ? skillsLearned.split(',').map(s => s.trim()) : [],
      staff_recommendation: staffRecommendation || undefined,
    })
  }

  const ratingLabels = {
    '1': 'Not confident',
    '2': 'Slightly confident',
    '3': 'Somewhat confident',
    '4': 'Very confident',
    '5': 'Extremely confident',
  }

  return (
    <Card className="border-status-success-500 bg-status-success-50 dark:bg-status-success-900/20">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-status-success-900 dark:text-status-success-100">
          <CheckCircle className="w-5 h-5" />
          Record Session Impact
        </CardTitle>
        <p className="text-sm text-status-success-700 dark:text-status-success-300 mt-2">
          Help us measure success and plan follow-up support
        </p>
      </CardHeader>

      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Patron's Primary Goal */}
          <div className="space-y-3 p-3 bg-lsc-white dark:bg-earth-800 rounded border dark:border-earth-700">
            <Label className="font-semibold">{t('components.techBooking.postSessionImpactForm.wasThePrimaryGoalAchieved')}</Label>
            <div className="flex items-center space-x-2">
              <Checkbox
                id="goal-achieved"
                checked={goalAchieved}
                onCheckedChange={setGoalAchieved}
              />
              <Label htmlFor="goal-achieved" className="cursor-pointer">
                Yes, patron achieved their main learning goal
              </Label>
            </div>
          </div>

          {/* Confidence Levels */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="confidence-before" className="text-sm font-semibold">
                Confidence Before
              </Label>
              <Select value={confidenceBefore} onValueChange={setConfidenceBefore}>
                <SelectTrigger id="confidence-before">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(ratingLabels).map(([value, label]) => (
                    <SelectItem key={value} value={value}>
                      {value} - {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="confidence-after" className="text-sm font-semibold">
                Confidence After
              </Label>
              <Select value={confidenceAfter} onValueChange={setConfidenceAfter}>
                <SelectTrigger id="confidence-after">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(ratingLabels).map(([value, label]) => (
                    <SelectItem key={value} value={value}>
                      {value} - {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Improvement Display */}
          {parseInt(confidenceAfter) > parseInt(confidenceBefore) && (
            <div className="p-3 bg-status-success-100 dark:bg-status-success-900/30 border border-status-success-300 dark:border-status-success-700 rounded text-sm text-status-success-900 dark:text-status-success-100">
              <ThumbsUp className="w-4 h-4 inline mr-2" />
              Improvement of {parseInt(confidenceAfter) - parseInt(confidenceBefore)} level{parseInt(confidenceAfter) - parseInt(confidenceBefore) !== 1 ? 's' : ''}!
            </div>
          )}

          {/* Independence Level */}
          <div className="space-y-2">
            <Label htmlFor="independence" className="text-sm font-semibold">
              Independence Level (can patron do this alone?)
            </Label>
            <Select value={independenceLevel} onValueChange={setIndependenceLevel}>
              <SelectTrigger id="independence">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="1">1 - Completely dependent (needs help every step)</SelectItem>
                <SelectItem value="2">2 - Mostly dependent (needs frequent reminders)</SelectItem>
                <SelectItem value="3">3 - Somewhat independent (needs occasional help)</SelectItem>
                <SelectItem value="4">4 - Very independent (minor prompts needed)</SelectItem>
                <SelectItem value="5">5 - Fully independent (no assistance needed)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Satisfaction Rating */}
          <div className="space-y-2">
            <Label htmlFor="satisfaction" className="text-sm font-semibold">
              Patron Satisfaction
            </Label>
            <div className="flex items-center gap-2">
              <Select value={satisfactionRating} onValueChange={setSatisfactionRating}>
                <SelectTrigger id="satisfaction" className="w-40">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="1">1 - Very dissatisfied</SelectItem>
                  <SelectItem value="2">2 - Dissatisfied</SelectItem>
                  <SelectItem value="3">3 - Neutral</SelectItem>
                  <SelectItem value="4">4 - Satisfied</SelectItem>
                  <SelectItem value="5">5 - Very satisfied</SelectItem>
                </SelectContent>
              </Select>
              <span className="text-xl">
                {[...Array(parseInt(satisfactionRating))].map((_, i) => (
                  <Star key={i} className="w-5 h-5 fill-yellow-400 text-status-warning-400 inline" />
                ))}
              </span>
            </div>
          </div>

          {/* Skills Learned */}
          <div className="space-y-2">
            <Label htmlFor="skills" className="text-sm font-semibold">
              Skills/Concepts Taught (comma-separated)
            </Label>
            <Textarea
              id="skills"
              value={skillsLearned}
              onChange={(e) => setSkillsLearned(e.target.value)}
              placeholder={t('placeholder.tech-booking.egEmailCompositionSending')}
              rows={2}
            />
          </div>

          {/* Patron Feedback */}
          <div className="space-y-2">
            <Label htmlFor="feedback" className="text-sm font-semibold">
              Patron's Feedback (optional)
            </Label>
            <Textarea
              id="feedback"
              value={patronFeedback}
              onChange={(e) => setPatronFeedback(e.target.value)}
              placeholder={t('components.techBooking.postSessionImpactForm.whatDidTheySayAbout')}
              rows={3}
            />
          </div>

          {/* Staff Recommendation */}
          <div className="space-y-2">
            <Label htmlFor="recommendation" className="text-sm font-semibold">
              Your Recommendation for Next Steps
            </Label>
            <Textarea
              id="recommendation"
              value={staffRecommendation}
              onChange={(e) => setStaffRecommendation(e.target.value)}
              placeholder={t('components.techBooking.postSessionImpactForm.wouldAFollowUpSession')}
              rows={3}
            />
          </div>

          {/* Follow-up Interest */}
          <div className="space-y-3 p-3 bg-lsc-white dark:bg-earth-800 rounded border dark:border-earth-700">
            <Label className="font-semibold">Follow-up Interest</Label>
            <div className="flex items-center space-x-2">
              <Checkbox
                id="follow-up"
                checked={interestedInFollowUp}
                onCheckedChange={setInterestedInFollowUp}
              />
              <Label htmlFor="follow-up" className="cursor-pointer">
                Patron expressed interest in a follow-up session
              </Label>
            </div>
          </div>

          {/* Submit Button */}
          <Button
            type="submit"
            disabled={submitMutation.isPending}
            className="w-full bg-status-success-600 hover:bg-status-success-700 text-white"
            size="lg"
          >
            {submitMutation.isPending ? 'Saving...' : 'Save Impact & End Session'}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}

export default PostSessionImpactForm
