import React, { useState } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { useToast } from '@/hooks/use-toast'
import {
  getPendingFocusTimeApprovals,
  approveFocusTimeRequest,
  rejectFocusTimeRequest,
  getFocusTimeBlock,
  FocusTimeApproval,
} from '@/api/focus-time-api'
import {
  Loader2,
  CheckCircle2,
  XCircle,
  Clock,
  User,
  AlertCircle,
  BookOpen,
} from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

interface ApprovalWithDetails extends FocusTimeApproval {
  staff_name?: string
  work_type?: string
  start_time?: string
  end_time?: string
  description?: string
}

export const FocusTimeApprovalDashboard: React.FC = () => {
  const { toast } = useToast()
  const [selectedApprovalId, setSelectedApprovalId] = useState<number | null>(null)
  const [decisionComment, setDecisionComment] = useState('')
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [pendingAction, setPendingAction] = useState<'approve' | 'reject' | null>(null)
  const [approvalDetails, setApprovalDetails] = useState<ApprovalWithDetails | null>(null)

  // Fetch pending approvals
  const { data: approvalsData, refetch: refetchApprovals } = useQuery({
    queryKey: ['pendingFocusTimeApprovals'],
    queryFn: getPendingFocusTimeApprovals,
    staleTime: 1000 * 60 * 2, // 2 minutes
  })

  // Approve mutation
  const approveMutation = useMutation({
    mutationFn: (approvalId: number) =>
      approveFocusTimeRequest(approvalId, {
        decision_comment: decisionComment || undefined,
      }),
    onSuccess: () => {
      toast({
        title: 'Approved',
        description: 'Focus time request approved successfully',
      })
      setDecisionComment('')
      setSelectedApprovalId(null)
      setIsModalOpen(false)
      setPendingAction(null)
      refetchApprovals()
    },
    onError: (error: any) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to approve focus time',
        variant: 'destructive',
      })
    },
  })

  // Reject mutation
  const rejectMutation = useMutation({
    mutationFn: (approvalId: number) =>
      rejectFocusTimeRequest(approvalId, decisionComment),
    onSuccess: () => {
      toast({
        title: 'Rejected',
        description: 'Focus time request rejected',
      })
      setDecisionComment('')
      setSelectedApprovalId(null)
      setIsModalOpen(false)
      setPendingAction(null)
      refetchApprovals()
    },
    onError: (error: any) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to reject focus time',
        variant: 'destructive',
      })
    },
  })

  const handleOpenApprovalModal = async (
    approval: FocusTimeApproval,
    action: 'approve' | 'reject'
  ) => {
    setSelectedApprovalId(approval.id)
    setPendingAction(action)
    setIsModalOpen(true)
    setDecisionComment('')

    // Fetch block details
    try {
      const blockDetails = await getFocusTimeBlock(approval.focus_block_id)
      if (blockDetails.block) {
        setApprovalDetails({
          ...approval,
          work_type: blockDetails.block.work_type,
          start_time: blockDetails.block.start_time,
          end_time: blockDetails.block.end_time,
          description: blockDetails.block.description,
        })
      }
    } catch (error) {
      console.error('Failed to fetch block details:', error)
    }
  }

  const handleSubmitDecision = () => {
    if (!selectedApprovalId || !pendingAction) return

    if (pendingAction === 'reject' && !decisionComment.trim()) {
      toast({
        title: 'Validation Error',
        description: 'Please provide a reason for rejection',
        variant: 'destructive',
      })
      return
    }

    if (pendingAction === 'approve') {
      approveMutation.mutate(selectedApprovalId)
    } else {
      rejectMutation.mutate(selectedApprovalId)
    }
  }

  const approvals = approvalsData?.pending_approvals || []

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold mb-2">Focus Time Approval Queue</h2>
        <p className="text-gray-600">
          Review and approve focus time requests from your team members
        </p>
      </div>

      {approvals.length === 0 ? (
        <Card>
          <CardContent className="pt-6">
            <div className="text-center py-8">
              <CheckCircle2 className="w-12 h-12 text-green-600 mx-auto mb-2" />
              <p className="text-gray-600">No pending focus time approvals</p>
            </div>
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
            <div>
              <h3 className="font-semibold text-blue-900">
                {approvals.length} pending request{approvals.length !== 1 ? 's' : ''}
              </h3>
              <p className="text-sm text-blue-800">
                Review each request and approve or reject with appropriate feedback
              </p>
            </div>
          </div>

          <div className="space-y-3">
            {approvals.map((approval) => (
              <Card key={approval.id} className="hover:shadow-md transition-shadow">
                <CardContent className="pt-6">
                  <div className="space-y-4">
                    {/* Header */}
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <Badge variant="secondary">PENDING</Badge>
                          <span className="text-sm text-gray-600">
                            Requested{' '}
                            {approval.requested_at
                              ? new Date(approval.requested_at).toLocaleDateString()
                              : 'Unknown'}
                          </span>
                        </div>
                        {approval.expires_at && (
                          <div className="flex items-center gap-1 text-sm text-orange-600 mt-1">
                            <Clock className="w-4 h-4" />
                            Expires{' '}
                            {new Date(approval.expires_at).toLocaleDateString()}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Details */}
                    <div className="bg-gray-50 rounded p-3 space-y-2">
                      {approvalDetails?.start_time && (
                        <div className="text-sm">
                          <span className="font-semibold">Time:</span>{' '}
                          {new Date(approvalDetails.start_time).toLocaleString()} -
                          {new Date(approvalDetails.end_time!).toLocaleTimeString()}
                        </div>
                      )}
                      {approvalDetails?.work_type && (
                        <div className="text-sm">
                          <span className="font-semibold">Work Type:</span>{' '}
                          {approvalDetails.work_type}
                        </div>
                      )}
                      {approvalDetails?.description && (
                        <div className="text-sm">
                          <span className="font-semibold">Description:</span>{' '}
                          {approvalDetails.description}
                        </div>
                      )}
                    </div>

                    {/* Actions */}
                    <div className="flex gap-2 pt-2">
                      <Button
                        onClick={() => handleOpenApprovalModal(approval, 'approve')}
                        className="bg-green-600 hover:bg-green-700 flex-1"
                      >
                        <CheckCircle2 className="w-4 h-4 mr-2" />
                        Approve
                      </Button>
                      <Button
                        onClick={() => handleOpenApprovalModal(approval, 'reject')}
                        variant="outline"
                        className="flex-1"
                      >
                        <XCircle className="w-4 h-4 mr-2" />
                        Reject
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </>
      )}

      {/* Decision Modal */}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {pendingAction === 'approve' ? 'Approve Focus Time' : 'Reject Focus Time'}
            </DialogTitle>
            <DialogDescription>
              {pendingAction === 'approve'
                ? 'This staff member will be able to protect their focus time with this approval.'
                : 'Provide feedback on why this focus time cannot be approved.'}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            {/* Block Details */}
            {approvalDetails && (
              <div className="bg-gray-50 rounded p-3 space-y-2 text-sm">
                {approvalDetails.start_time && (
                  <div>
                    <span className="font-semibold">Time:</span>{' '}
                    {new Date(approvalDetails.start_time).toLocaleString()}
                  </div>
                )}
                {approvalDetails.work_type && (
                  <div>
                    <span className="font-semibold">Work Type:</span> {approvalDetails.work_type}
                  </div>
                )}
              </div>
            )}

            {/* Comment */}
            <div className="space-y-2">
              <Label htmlFor="decision_comment">
                {pendingAction === 'approve'
                  ? 'Comment (optional)'
                  : 'Reason for rejection *'}
              </Label>
              <Textarea
                id="decision_comment"
                placeholder={
                  pendingAction === 'approve'
                    ? 'Add any notes for the staff member...'
                    : 'Explain why this focus time cannot be approved...'
                }
                value={decisionComment}
                onChange={(e) => setDecisionComment(e.target.value)}
                rows={3}
              />
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-2">
            {pendingAction === 'approve' ? (
              <Button
                onClick={handleSubmitDecision}
                disabled={approveMutation.isPending}
                className="bg-green-600 hover:bg-green-700 flex-1"
              >
                {approveMutation.isPending ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Approving...
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4 mr-2" />
                    Approve
                  </>
                )}
              </Button>
            ) : (
              <Button
                onClick={handleSubmitDecision}
                disabled={rejectMutation.isPending || !decisionComment.trim()}
                variant="destructive"
                className="flex-1"
              >
                {rejectMutation.isPending ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Rejecting...
                  </>
                ) : (
                  <>
                    <XCircle className="w-4 h-4 mr-2" />
                    Reject
                  </>
                )}
              </Button>
            )}
            <Button
              variant="outline"
              onClick={() => setIsModalOpen(false)}
              disabled={approveMutation.isPending || rejectMutation.isPending}
            >
              Cancel
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
