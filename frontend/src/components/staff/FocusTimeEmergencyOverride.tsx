import React, { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { useToast } from '@/hooks/use-toast'
import {
  createFocusTimeOverride,
  resolveFocusTimeOverride,
  FocusTimeOverride,
  OverrideReason,
} from '@/api/focus-time-api'
import {
  Loader2,
  AlertTriangle,
  Phone,
  AlertCircle,
  CheckCircle2,
  Clock,
} from 'lucide-react'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

interface FocusTimeEmergencyOverrideProps {
  focusBlockId: number
  backupContactId?: number
  onSuccess?: () => void
}

const OVERRIDE_REASONS: { value: OverrideReason; label: string; severity: string }[] = [
  { value: 'urgent_patron', label: 'Urgent Patron Issue', severity: 'high' },
  { value: 'system_issue', label: 'System/Technology Issue', severity: 'high' },
  { value: 'staffing_emergency', label: 'Staffing Emergency', severity: 'critical' },
  { value: 'emergency_operations', label: 'Emergency Operations', severity: 'critical' },
  { value: 'critical_incident', label: 'Critical Incident', severity: 'critical' },
  { value: 'management_override', label: 'Management Override', severity: 'high' },
  { value: 'urgent_meeting', label: 'Urgent Meeting Required', severity: 'medium' },
  { value: 'other', label: 'Other Emergency', severity: 'medium' },
]

export const FocusTimeEmergencyOverride: React.FC<FocusTimeEmergencyOverrideProps> = ({
  focusBlockId,
  backupContactId,
  onSuccess,
}) => {
  const { toast } = useToast()
  const [showWarning, setShowWarning] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [formData, setFormData] = useState({
    reason: '' as OverrideReason,
    description: '',
    urgency_level: 3,
    requires_escalation: false,
  })

  const overrideMutation = useMutation({
    mutationFn: () =>
      createFocusTimeOverride({
        focus_block_id: focusBlockId,
        reason: formData.reason,
        description: formData.description,
        urgency_level: formData.urgency_level,
        requires_escalation: formData.requires_escalation,
      }),
    onSuccess: () => {
      toast({
        title: 'Emergency Override Created',
        description: 'Focus time has been interrupted for emergency',
        variant: 'destructive',
      })
      setFormData({
        reason: '',
        description: '',
        urgency_level: 3,
        requires_escalation: false,
      })
      setShowConfirm(false)
      setShowWarning(false)
      onSuccess?.()
    },
    onError: (error: any) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to create override',
        variant: 'destructive',
      })
    },
  })

  const selectedReason = OVERRIDE_REASONS.find((r) => r.value === formData.reason)
  const isCritical = selectedReason?.severity === 'critical'

  const handleInitiateOverride = () => {
    if (!formData.reason) {
      toast({
        title: 'Validation Error',
        description: 'Please select a reason',
        variant: 'destructive',
      })
      return
    }

    if (!formData.description.trim()) {
      toast({
        title: 'Validation Error',
        description: 'Please describe the emergency',
        variant: 'destructive',
      })
      return
    }

    setShowWarning(true)
  }

  return (
    <>
      {/* Main Button - Only show if not already overridden */}
      <Button
        onClick={() => setShowWarning(true)}
        variant="outline"
        className="border-red-300 text-red-600 hover:bg-red-50"
      >
        <AlertTriangle className="w-4 h-4 mr-2" />
        Emergency Override
      </Button>

      {/* Initial Warning Dialog */}
      <Dialog open={showWarning} onOpenChange={setShowWarning}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-red-600">
              <AlertCircle className="w-5 h-5" />
              Emergency Override
            </DialogTitle>
            <DialogDescription>
              This will interrupt active focus time. Only use in genuine emergencies.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            {/* Warning Box */}
            <div className="bg-red-50 border border-red-300 rounded-lg p-3 space-y-2">
              <div className="font-semibold text-red-900">Important Reminders:</div>
              <ul className="text-sm text-red-800 space-y-1 ml-4 list-disc">
                <li>Only use for genuine emergencies</li>
                <li>Staff member may be frustrated by interruption</li>
                <li>This will be logged and tracked</li>
                <li>Manager will be notified</li>
              </ul>
            </div>

            {/* Reason Selection */}
            <div className="space-y-2">
              <Label htmlFor="reason">Emergency Reason *</Label>
              <Select value={formData.reason} onValueChange={(value) =>
                setFormData((prev) => ({ ...prev, reason: value as OverrideReason }))
              }>
                <SelectTrigger id="reason">
                  <SelectValue placeholder="Select reason..." />
                </SelectTrigger>
                <SelectContent>
                  {OVERRIDE_REASONS.map((r) => (
                    <SelectItem key={r.value} value={r.value}>
                      <div className="flex items-center gap-2">
                        {r.severity === 'critical' && (
                          <AlertTriangle className="w-4 h-4 text-red-600" />
                        )}
                        {r.label}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Description */}
            <div className="space-y-2">
              <Label htmlFor="description">Emergency Description *</Label>
              <Textarea
                id="description"
                placeholder="Explain the emergency and why interruption is necessary..."
                value={formData.description}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, description: e.target.value }))
                }
                rows={3}
              />
            </div>

            {/* Urgency Level */}
            <div className="space-y-2">
              <Label htmlFor="urgency">
                Urgency Level (1=low, 5=critical) *
              </Label>
              <Input
                id="urgency"
                type="range"
                min="1"
                max="5"
                value={formData.urgency_level}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    urgency_level: parseInt(e.target.value),
                  }))
                }
                className="w-full"
              />
              <div className="text-sm text-gray-600 text-center">
                Level {formData.urgency_level}
                {formData.urgency_level === 5 && ' (CRITICAL)'}
              </div>
            </div>

            {/* Escalation Checkbox */}
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="escalation"
                checked={formData.requires_escalation}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    requires_escalation: e.target.checked,
                  }))
                }
              />
              <Label htmlFor="escalation" className="text-sm">
                Escalate to management immediately
              </Label>
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-2">
            <Button
              onClick={handleInitiateOverride}
              className="bg-red-600 hover:bg-red-700 flex-1"
              disabled={!formData.reason || !formData.description.trim()}
            >
              <AlertTriangle className="w-4 h-4 mr-2" />
              Continue to Confirmation
            </Button>
            <Button variant="outline" onClick={() => setShowWarning(false)}>
              Cancel
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Confirmation Dialog */}
      <Dialog open={showConfirm} onOpenChange={setShowConfirm}>
        <DialogContent className="sm:max-w-md border-red-300">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-red-600 text-lg">
              <AlertTriangle className="w-6 h-6" />
              Confirm Emergency Override
            </DialogTitle>
          </DialogHeader>

          {/* Critical Warning */}
          {isCritical && (
            <div className="bg-red-100 border-2 border-red-600 rounded-lg p-4 space-y-2">
              <div className="flex items-center gap-2 font-bold text-red-900">
                <AlertTriangle className="w-5 h-5" />
                CRITICAL INCIDENT
              </div>
              <p className="text-sm text-red-800">
                This is a critical emergency. Ensure proper protocols are being followed.
              </p>
            </div>
          )}

          {/* Summary */}
          <div className="bg-gray-50 rounded p-3 space-y-2 text-sm">
            <div>
              <span className="font-semibold">Reason:</span> {selectedReason?.label}
            </div>
            <div>
              <span className="font-semibold">Urgency:</span> Level {formData.urgency_level}/5
            </div>
            <div>
              <span className="font-semibold">Description:</span>
              <p className="text-gray-700 mt-1">{formData.description}</p>
            </div>
            {formData.requires_escalation && (
              <div className="text-red-700 font-semibold">
                ⚠️ Management escalation enabled
              </div>
            )}
          </div>

          {/* Notification Info */}
          <div className="bg-blue-50 border border-blue-200 rounded p-3 text-sm text-blue-800">
            <div className="flex items-start gap-2">
              <Phone className="w-4 h-4 mt-0.5 flex-shrink-0" />
              <div>
                <strong>Notifications:</strong>
                <ul className="ml-4 mt-1 space-y-1 list-disc text-xs">
                  <li>Staff member will be notified immediately</li>
                  {backupContactId && <li>Backup contact will be called</li>}
                  <li>Manager will receive alert</li>
                  <li>Event will be logged for review</li>
                </ul>
              </div>
            </div>
          </div>

          {/* Final Confirmation */}
          <div className="space-y-2">
            <p className="text-sm font-semibold">
              Are you sure you want to interrupt this staff member's focus time?
            </p>
          </div>

          {/* Actions */}
          <div className="flex gap-2">
            <Button
              onClick={() => overrideMutation.mutate()}
              disabled={overrideMutation.isPending}
              className="bg-red-600 hover:bg-red-700 flex-1"
            >
              {overrideMutation.isPending ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Executing Override...
                </>
              ) : (
                <>
                  <AlertTriangle className="w-4 h-4 mr-2" />
                  Execute Override
                </>
              )}
            </Button>
            <Button
              variant="outline"
              onClick={() => {
                setShowConfirm(false)
                setShowWarning(false)
              }}
              disabled={overrideMutation.isPending}
            >
              Cancel
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}

/**
 * Override Resolution Component (for resolving completed overrides)
 */
interface FocusTimeOverrideResolutionProps {
  override: FocusTimeOverride
  onSuccess?: () => void
}

export const FocusTimeOverrideResolution: React.FC<FocusTimeOverrideResolutionProps> = ({
  override,
  onSuccess,
}) => {
  const { toast } = useToast()
  const [resolutionNotes, setResolutionNotes] = useState('')

  const resolveMutation = useMutation({
    mutationFn: () => resolveFocusTimeOverride(override.id, resolutionNotes),
    onSuccess: () => {
      toast({
        title: 'Override Resolved',
        description: 'Emergency override has been marked as resolved',
      })
      setResolutionNotes('')
      onSuccess?.()
    },
    onError: (error: any) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to resolve override',
        variant: 'destructive',
      })
    },
  })

  if (override.is_resolved) {
    return (
      <Card className="bg-green-50 border-green-300">
        <CardContent className="pt-6">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-green-600" />
            <div>
              <div className="font-semibold text-green-900">Resolved</div>
              <div className="text-sm text-green-800">
                {override.resolution_notes && (
                  <p className="mt-1">{override.resolution_notes}</p>
                )}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm flex items-center gap-2">
          <Clock className="w-4 h-4" />
          Resolve Emergency Override
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <Textarea
          placeholder="How was this emergency resolved? What actions were taken?"
          value={resolutionNotes}
          onChange={(e) => setResolutionNotes(e.target.value)}
          rows={3}
        />
        <Button
          onClick={() => resolveMutation.mutate()}
          disabled={resolveMutation.isPending || !resolutionNotes.trim()}
          className="w-full"
        >
          {resolveMutation.isPending ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              Resolving...
            </>
          ) : (
            <>
              <CheckCircle2 className="w-4 h-4 mr-2" />
              Mark as Resolved
            </>
          )}
        </Button>
      </CardContent>
    </Card>
  )
}
