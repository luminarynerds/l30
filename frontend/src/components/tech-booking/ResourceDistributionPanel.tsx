/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * Resource Distribution Panel
 *
 * Staff interface to select, preview, and send resource handouts.
 */

import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { Plus, Eye, Send, CheckCircle, BookOpen } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Checkbox } from '@/components/ui/checkbox'
import { Badge } from '@/components/ui/badge'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import * as techBookingAPI from '@/api/tech-booking-api'
import { useTranslation} from '@/i18n'

interface ResourceDistributionPanelProps {
  booking: techBookingAPI.BookingDetailResponse
  onResourcesSent: () => void
}

export function ResourceDistributionPanel({
  booking,
  onResourcesSent,
}: ResourceDistributionPanelProps) {
  const { t } = useTranslation()
  const [selectedResources, setSelectedResources] = useState<number[]>([])
  const [newResource, setNewResource] = useState({
    title: '',
    description: '',
    resource_url: '',
    resource_type: '',
  })
  const [previewResource, setPreviewResource] = useState<
    techBookingAPI.TechResourceHandout | null
  >(null)
  const [isAddingNew, setIsAddingNew] = useState(false)

  // Mock library resources - in real app, fetch from API
  const libraryResources: Partial<techBookingAPI.TechResourceHandout>[] = [
    {
      title: 'Email Basics Guide',
      description: t('components.techBooking.resourceDistributionPanel.stepByStepGuideTo'),
      resource_type: 'PDF Guide',
      resource_url: '#',
    },
    {
      title: 'Password Security Checklist',
      description: t('components.techBooking.resourceDistributionPanel.bestPracticesForCreatingAnd'),
      resource_type: 'Checklist',
      resource_url: '#',
    },
    {
      title: 'Smartphone Tips & Tricks',
      description: t('components.techBooking.resourceDistributionPanel.commonSmartphoneFeaturesAndHow'),
      resource_type: 'Video Playlist',
      resource_url: '#',
    },
    {
      title: 'Online Safety Resources',
      description: t('components.techBooking.resourceDistributionPanel.protectingYourselfFromScamsAnd'),
      resource_type: 'Website Link',
      resource_url: '#',
    },
    {
      title: 'Resume Building Template',
      description: t('components.techBooking.resourceDistributionPanel.templateAndTipsForCreating'),
      resource_type: 'Google Docs',
      resource_url: '#',
    },
  ]

  const addResourceMutation = useMutation({
    mutationFn: (data: Partial<techBookingAPI.TechResourceHandout>) =>
      techBookingAPI.addResourceHandout(booking.id, data),
    onSuccess: () => {
      toast.success(t('components.techBooking.resourceDistributionPanel.resourceAddedToBooking'))
      setNewResource({ title: '', description: '', resource_url: '', resource_type: '' })
      setIsAddingNew(false)
    },
    onError: (error: Error) => {
      toast.error(error?.message || t('toast.tech-booking.failedToAddResource'))
    },
  })

  const sendResourcesMutation = useMutation({
    mutationFn: () => techBookingAPI.sendResourcesToPatron(booking.id),
    onSuccess: () => {
      toast.success(t('components.techBooking.resourceDistributionPanel.resourcesSentToPatron'))
      setSelectedResources([])
      onResourcesSent()
    },
    onError: (error: Error) => {
      toast.error(error?.message || t('toast.tech-booking.failedToSendResources'))
    },
  })

  const toggleResource = (index: number) => {
    setSelectedResources((prev) =>
      prev.includes(index) ? prev.filter((i) => i !== index) : [...prev, index]
    )
  }

  const handleAddResource = () => {
    if (!newResource.title) {
      toast.error(t('components.techBooking.resourceDistributionPanel.pleaseEnterAResourceTitle'))
      return
    }

    addResourceMutation.mutate({
      title: newResource.title,
      ...(newResource.description ? { description: newResource.description } : {}),
      ...(newResource.resource_url ? { resource_url: newResource.resource_url } : {}),
      ...(newResource.resource_type ? { resource_type: newResource.resource_type } : {}),
      topics: [booking.topic],
    })
  }

  const handleSendResources = () => {
    if (selectedResources.length === 0) {
      toast.error(t('components.techBooking.resourceDistributionPanel.pleaseSelectAtLeastOne'))
      return
    }

    // In real app, would send selected resources
    sendResourcesMutation.mutate()
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BookOpen className="w-5 h-5" />
            <CardTitle>Resource Handouts</CardTitle>
          </div>
          <Badge variant="outline">
            {booking.resources?.length || 0} selected
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Library Resources */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <Label className="text-sm font-semibold">Library Resources</Label>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setIsAddingNew(!isAddingNew)}
            >
              <Plus className="w-4 h-4 mr-1" />
              Add Custom
            </Button>
          </div>

          {/* Add Custom Resource Form */}
          {isAddingNew && (
            <div className="p-3 bg-earth-50 dark:bg-earth-800/20 rounded border border-lsc-border dark:border-earth-700 space-y-2">
              <div>
                <Label htmlFor="title" className="text-xs">Title</Label>
                <Input
                  id="title"
                  value={newResource.title}
                  onChange={(e) =>
                    setNewResource({ ...newResource, title: e.target.value })
                  }
                  placeholder={t('placeholder.tech-booking.resourceTitle')}
                  className="mt-1 text-sm"
                />
              </div>
              <div>
                <Label htmlFor="description" className="text-xs">Description</Label>
                <Textarea
                  id="description"
                  value={newResource.description}
                  onChange={(e) =>
                    setNewResource({ ...newResource, description: e.target.value })
                  }
                  placeholder={t('placeholder.tech-booking.briefDescription')}
                  rows={2}
                  className="mt-1 text-sm"
                />
              </div>
              <div>
                <Label htmlFor="url" className="text-xs">URL (optional)</Label>
                <Input
                  id="url"
                  value={newResource.resource_url}
                  onChange={(e) =>
                    setNewResource({ ...newResource, resource_url: e.target.value })
                  }
                  placeholder={t('placeholder.admin.https1')}
                  className="mt-1 text-sm"
                />
              </div>
              <div className="flex gap-2">
                <Button
                  size="sm"
                  onClick={handleAddResource}
                  disabled={addResourceMutation.isPending}
                  className="flex-1"
                >
                  Add Resource
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setIsAddingNew(false)}
                  className="flex-1"
                >
                  Cancel
                </Button>
              </div>
            </div>
          )}

          {/* Resource List */}
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {libraryResources.map((resource, index) => (
              <div
                key={index}
                className="p-3 bg-earth-50 dark:bg-earth-900 rounded border border-lsc-border dark:border-earth-700 flex items-start gap-3"
              >
                <Checkbox
                  id={`resource-${index}`}
                  checked={selectedResources.includes(index)}
                  onCheckedChange={() => toggleResource(index)}
                  className="mt-1"
                />
                <div className="flex-1 min-w-0">
                  <Label
                    htmlFor={`resource-${index}`}
                    className="text-sm font-medium text-lsc-dark dark:text-lsc-cream cursor-pointer"
                  >
                    {resource.title}
                  </Label>
                  {resource.description && (
                    <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
                      {resource.description}
                    </p>
                  )}
                  {resource.resource_type && (
                    <Badge variant="secondary" className="text-xs mt-2">
                      {resource.resource_type}
                    </Badge>
                  )}
                </div>
                {resource.resource_url && (
                  <Button
                    size="sm"
                    variant="ghost"
                    // eslint-disable-next-line @typescript-eslint/no-explicit-any
                    onClick={() => setPreviewResource(resource as any)}
                  >
                    <Eye className="w-4 h-4" />
                  </Button>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Already Added Resources */}
        {booking.resources && booking.resources.length > 0 && (
          <div className="space-y-2 p-3 bg-status-success-50 dark:bg-status-success-900/20 rounded border border-status-success-200 dark:border-status-success-800">
            <div className="text-sm font-semibold text-status-success-900 dark:text-status-success-100">
              ✓ {booking.resources.length} Resource{booking.resources.length !== 1 ? 's' : ''} Ready
            </div>
            <div className="space-y-1">
              {booking.resources.map((resource) => (
                <div key={resource.id} className="text-xs text-status-success-800 dark:text-status-success-200 flex items-center gap-2">
                  <CheckCircle className="w-3 h-3" />
                  {resource.title}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Selection Summary */}
        {selectedResources.length > 0 && (
          <div className="p-3 bg-earth-50 dark:bg-earth-800/20 rounded border border-lsc-border dark:border-earth-700">
            <div className="text-sm font-semibold text-earth-900 dark:text-earth-200 mb-2">
              {selectedResources.length} resource{selectedResources.length !== 1 ? 's' : ''} selected
            </div>
            <div className="text-xs text-earth-800 dark:text-lsc-rose-light/80">
              These will be sent to {booking.contact_email || 'the patron'} via email
            </div>
          </div>
        )}

        {/* Send Button */}
        <Button
          onClick={handleSendResources}
          disabled={
            selectedResources.length === 0 || sendResourcesMutation.isPending
          }
          className="w-full bg-status-success-600 hover:bg-status-success-700 text-white"
          size="lg"
        >
          <Send className="w-4 h-4 mr-2" />
          {sendResourcesMutation.isPending
            ? 'Sending...'
            : `Send ${selectedResources.length || 'Resources'}`}
        </Button>
      </CardContent>

      {/* Preview Dialog */}
      <Dialog open={!!previewResource} onOpenChange={() => setPreviewResource(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{previewResource?.title}</DialogTitle>
            <DialogDescription>{previewResource?.description}</DialogDescription>
          </DialogHeader>

          {previewResource?.resource_url && (
            <div className="space-y-3">
              <div className="p-4 bg-earth-100 dark:bg-earth-700 rounded flex items-center justify-center min-h-64">
                <div className="text-center">
                  <BookOpen className="w-12 h-12 text-lsc-dark/70 dark:text-lsc-cream/70 mx-auto mb-2" />
                  <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                    Resource preview would display here
                  </p>
                  <a
                    href={previewResource.resource_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-3 inline-flex items-center justify-center gap-2 px-3 py-2 text-sm min-h-[44px] bg-transparent border-2 border-lsc-border dark:border-lsc-brown text-lsc-dark dark:text-lsc-cream hover:bg-lsc-cream dark:hover:bg-lsc-brown/50 rounded-lg font-medium transition-all"
                  >
                    Open Full Resource
                  </a>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </Card>
  )
}

export default ResourceDistributionPanel
