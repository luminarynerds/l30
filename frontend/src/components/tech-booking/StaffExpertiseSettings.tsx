/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * Staff Expertise Settings
 *
 * Configure tech expertise and availability from staff profile.
 */

import { useState, useEffect } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { Save, Plus, X, Book, Users } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import * as techBookingAPI from '@/api/tech-booking-api'
import { useTranslation} from '@/i18n'

export function StaffExpertiseSettings() {
  const { t } = useTranslation()
  const [isEditing, setIsEditing] = useState(false)
  const [selectedTopics, setSelectedTopics] = useState<string[]>([])
  const [maxConcurrent, setMaxConcurrent] = useState('3')
  const [bio, setBio] = useState('')
  const [languages, setLanguages] = useState<string[]>([])
  const [isCoordinator, setIsCoordinator] = useState(false)
  const [newLanguage, setNewLanguage] = useState('')

  // Fetch tech topics
  const { data: availableTopics = [] } = useQuery({
    queryKey: ['tech-topics'],
    queryFn: techBookingAPI.getTechTopics,
  })

  // Fetch current staff expertise
  const { data: expertise, isLoading } = useQuery<techBookingAPI.TechAssistanceStaff>({
    queryKey: ['staff-expertise'],
    queryFn: techBookingAPI.getMyStaffExpertise,
  })

  // Update local state when expertise data is loaded
  useEffect(() => {
    if (expertise) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- seeding editable form state from async query data
      setSelectedTopics(expertise.expertise_topics)
      setMaxConcurrent(expertise.max_concurrent_sessions.toString())
      setBio(expertise.bio || '')
      setLanguages(expertise.languages || [])
      setIsCoordinator(expertise.is_volunteer_coordinator)
    }
  }, [expertise])

  const updateMutation = useMutation({
    mutationFn: (data: Partial<techBookingAPI.TechAssistanceStaff>) =>
      expertise?.id
        ? techBookingAPI.updateStaffExpertise(expertise.id, data)
        : techBookingAPI.registerStaffExpertise(data),
    onSuccess: () => {
      toast.success(t('toast.tech-booking.expertiseUpdatedSuccessfully'))
      setIsEditing(false)
    },
    onError: (error: Error) => {
      toast.error(error?.message || t('toast.tech-booking.failedToUpdateExpertise'))
    },
  })

  const handleSave = () => {
    if (selectedTopics.length === 0) {
      toast.error(t('components.techBooking.staffExpertiseSettings.pleaseSelectAtLeastOne'))
      return
    }

    updateMutation.mutate({
      expertise_topics: selectedTopics,
      max_concurrent_sessions: parseInt(maxConcurrent),
      ...(bio && { bio }),
      ...(languages.length > 0 && { languages }),
      is_volunteer_coordinator: isCoordinator,
    })
  }

  const toggleTopic = (topicValue: string) => {
    setSelectedTopics((prev) =>
      prev.includes(topicValue)
        ? prev.filter((t) => t !== topicValue)
        : [...prev, topicValue]
    )
  }

  const addLanguage = () => {
    if (newLanguage && !languages.includes(newLanguage)) {
      setLanguages([...languages, newLanguage])
      setNewLanguage('')
    }
  }

  if (isLoading) {
    return <div>Loading...</div>
  }

  return (
    <div className="space-y-6">
      {/* Current Status */}
      {expertise && !isEditing && (
        <Card className="border-lsc-border dark:border-earth-700 bg-earth-50 dark:bg-earth-800/20">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2 text-earth-900 dark:text-earth-200">
                <Book className="w-5 h-5" />
                Your Expertise Profile
              </CardTitle>
              <Button
                onClick={() => setIsEditing(true)}
                size="sm"
                variant="outline"
              >
                Edit
              </Button>
            </div>
          </CardHeader>

          <CardContent className="space-y-4">
            {/* Topics */}
            <div>
              <Label className="text-sm font-semibold text-earth-900 dark:text-earth-200">
                Teaching Topics
              </Label>
              <div className="flex flex-wrap gap-2 mt-2">
                {expertise.expertise_topics.map((topic) => (
                  <Badge key={topic} className="bg-earth-200 dark:bg-earth-800 text-earth-900 dark:text-earth-200">
                    {topic.replace(/_/g, ' ')}
                  </Badge>
                ))}
              </div>
            </div>

            {/* Bio */}
            {expertise.bio && (
              <div>
                <Label className="text-sm font-semibold text-earth-900 dark:text-earth-200">Bio</Label>
                <p className="text-sm text-earth-800 dark:text-lsc-rose-light/80 mt-1">{expertise.bio}</p>
              </div>
            )}

            {/* Other Info */}
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-lsc-rose dark:text-lsc-rose-light font-semibold">Max Concurrent:</span>
                <span className="ml-2">{expertise.max_concurrent_sessions}</span>
              </div>
              {expertise.languages && expertise.languages.length > 0 && (
                <div>
                  <span className="text-lsc-rose dark:text-lsc-rose-light font-semibold">Languages:</span>
                  <span className="ml-2">{expertise.languages.join(', ')}</span>
                </div>
              )}
              {expertise.is_volunteer_coordinator && (
                <div className="col-span-2">
                  <Badge className="bg-category-600">Volunteer Coordinator</Badge>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Edit Form */}
      {isEditing && (
        <Card>
          <CardHeader>
            <CardTitle>Edit Expertise Settings</CardTitle>
          </CardHeader>

          <CardContent className="space-y-6">
            {/* Topic Selection */}
            <div className="space-y-3">
              <Label className="text-base font-semibold flex items-center gap-2">
                <Book className="w-4 h-4" />
                Select Your Teaching Topics
              </Label>
              <div className="grid grid-cols-2 gap-3">
                {availableTopics.map((topic) => (
                  <button
                    key={topic.value}
                    onClick={() => toggleTopic(topic.value)}
                    className={`p-3 rounded border-2 text-left transition-all ${
                      selectedTopics.includes(topic.value)
                        ? 'border-lsc-rose/50 bg-earth-50 dark:bg-earth-800/20'
                        : 'border-lsc-border dark:border-earth-700 hover:border-lsc-border dark:hover:border-earth-600'
                    }`}
                  >
                    <div className="font-medium text-sm">{topic.name}</div>
                    <div className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
                      {topic.description}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Max Concurrent Sessions */}
            <div className="space-y-2">
              <Label htmlFor="max-concurrent" className="flex items-center gap-2">
                <Users className="w-4 h-4" />
                Max Concurrent Sessions
              </Label>
              <Select value={maxConcurrent} onValueChange={setMaxConcurrent}>
                <SelectTrigger id="max-concurrent">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {[1, 2, 3, 4, 5].map((num) => (
                    <SelectItem key={num} value={num.toString()}>
                      {num} session{num !== 1 ? 's' : ''}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">
                How many sessions can you conduct simultaneously?
              </p>
            </div>

            {/* Bio */}
            <div className="space-y-2">
              <Label htmlFor="bio">Bio / Qualifications (optional)</Label>
              <Textarea
                id="bio"
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder={t('placeholder.tech-booking.egIHave10')}
                rows={3}
              />
            </div>

            {/* Languages */}
            <div className="space-y-2">
              <Label>Languages Spoken (optional)</Label>
              <div className="flex gap-2">
                <Input
                  value={newLanguage}
                  onChange={(e) => setNewLanguage(e.target.value)}
                  placeholder={t('placeholder.tech-booking.egSpanish')}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      addLanguage()
                    }
                  }}
                />
                <Button onClick={addLanguage} variant="outline" size="sm">
                  <Plus className="w-4 h-4" />
                </Button>
              </div>
              {languages.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {languages.map((lang) => (
                    <Badge key={lang} variant="secondary" className="gap-1">
                      {lang}
                      <button
                        onClick={() =>
                          setLanguages(languages.filter((l) => l !== lang))
                        }
                        className="ml-1"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </Badge>
                  ))}
                </div>
              )}
            </div>

            {/* Volunteer Coordinator */}
            <div className="flex items-center space-x-2 p-3 bg-category-50 dark:bg-category-900/20 rounded border border-category-200 dark:border-category-800">
              <Checkbox
                id="coordinator"
                checked={isCoordinator}
                onCheckedChange={setIsCoordinator}
              />
              <Label htmlFor="coordinator" className="cursor-pointer flex-1">
                <div className="font-semibold text-category-900 dark:text-category-100">
                  I'm a Volunteer Tutor Coordinator
                </div>
                <div className="text-sm text-category-700 dark:text-category-300">
                  Help recruit, train, and manage volunteer tech tutors
                </div>
              </Label>
            </div>

            {/* Actions */}
            <div className="flex gap-2 pt-4 border-t">
              <Button
                onClick={handleSave}
                disabled={updateMutation.isPending}
                className="flex-1 bg-lsc-rose hover:bg-lsc-rose/90"
              >
                <Save className="w-4 h-4 mr-2" />
                {updateMutation.isPending ? 'Saving...' : 'Save Changes'}
              </Button>
              <Button
                onClick={() => setIsEditing(false)}
                variant="outline"
                className="flex-1"
              >
                Cancel
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Quick Stats */}
      {expertise && (
        <div className="grid grid-cols-3 gap-3">
          <Card>
            <CardContent className="pt-4">
              <div className="text-2xl font-bold text-lsc-rose dark:text-lsc-rose-light">
                {selectedTopics.length}
              </div>
              <div className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">Topics</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-4">
              <div className="text-2xl font-bold text-status-success-600">
                {maxConcurrent}
              </div>
              <div className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">Max Sessions</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-4">
              <div className="text-2xl font-bold text-category-600">
                {languages.length}
              </div>
              <div className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">Languages</div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
}

export default StaffExpertiseSettings
