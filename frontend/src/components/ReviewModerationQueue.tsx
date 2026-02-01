import React, { useState, useEffect } from 'react';
import {
  Box,
  Button,
  Card,
  CardContent,
  CardHeader,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  Grid,
  Paper,
  Rating,
  Skeleton,
  Stack,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tabs,
  TextField,
  Typography,
  Chip,
  Alert,
} from '@mui/material';
import { useState as useLocalState } from 'react';
import { getToken } from '../services/auth';

interface Review {
  id: number;
  event_id: number;
  event_title: string;
  patron_email: string;
  rating: number;
  comment: string | null;
  created_at: string;
  moderation_status: string;
}

interface ModerationStats {
  by_status: Record<string, number>;
  removed_count: number;
  total: number;
  pending: number;
  approved: number;
  rejected: number;
}

export const ReviewModerationQueue: React.FC = () => {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [stats, setStats] = useState<ModerationStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentTab, setCurrentTab] = useState<string>('PENDING');
  const [selectedReview, setSelectedReview] = useState<Review | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [actionType, setActionType] = useState<'approve' | 'reject' | 'remove'>('approve');
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [page, setPage] = useState(1);
  const [perPage] = useState(20);

  // Load reviews and stats
  useEffect(() => {
    loadReviews();
    loadStats();
  }, [currentTab, page]);

  const loadReviews = async () => {
    try {
      setLoading(true);
      setError(null);
      const token = getToken();
      const offset = (page - 1) * perPage;

      const response = await fetch(
        `/api/v1/events/moderation/queue?page=${page}&per_page=${perPage}&status_filter=${currentTab}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (!response.ok) {
        throw new Error(`Failed to load moderation queue: ${response.statusText}`);
      }

      const data = await response.json();
      setReviews(data);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to load reviews';
      setError(message);
      console.error('Error loading reviews:', err);
    } finally {
      setLoading(false);
    }
  };

  const loadStats = async () => {
    try {
      const token = getToken();
      const response = await fetch('/api/v1/events/reviews/stats', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        setStats(data);
      }
    } catch (err) {
      console.error('Error loading stats:', err);
    }
  };

  const handleOpenDialog = (review: Review, action: 'approve' | 'reject' | 'remove') => {
    setSelectedReview(review);
    setActionType(action);
    setReason('');
    setDialogOpen(true);
  };

  const handleCloseDialog = () => {
    setDialogOpen(false);
    setSelectedReview(null);
    setReason('');
  };

  const handleSubmitAction = async () => {
    if (!selectedReview) return;

    try {
      setSubmitting(true);
      const token = getToken();

      const response = await fetch(
        `/api/v1/events/reviews/${selectedReview.id}/moderate`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            action: actionType,
            reason: reason || null,
          }),
        }
      );

      if (!response.ok) {
        throw new Error(`Failed to moderate review: ${response.statusText}`);
      }

      // Refresh reviews
      await loadReviews();
      await loadStats();
      handleCloseDialog();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to moderate review';
      setError(message);
      console.error('Error moderating review:', err);
    } finally {
      setSubmitting(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'PENDING':
        return 'warning';
      case 'APPROVED':
        return 'success';
      case 'REJECTED':
        return 'error';
      default:
        return 'default';
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString() + ' ' +
           new Date(dateString).toLocaleTimeString();
  };

  return (
    <Box sx={{ p: 3 }}>
      <Typography variant="h4" gutterBottom>
        Event Review Moderation Queue
      </Typography>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      {/* Statistics Cards */}
      {stats && (
        <Grid container spacing={2} sx={{ mb: 3 }}>
          <Grid item xs={12} sm={6} md={2}>
            <Paper sx={{ p: 2, textAlign: 'center' }}>
              <Typography color="textSecondary" gutterBottom>
                Total Reviews
              </Typography>
              <Typography variant="h5">{stats.total}</Typography>
            </Paper>
          </Grid>
          <Grid item xs={12} sm={6} md={2}>
            <Paper sx={{ p: 2, textAlign: 'center' }}>
              <Typography color="textSecondary" gutterBottom>
                Pending
              </Typography>
              <Typography variant="h5" sx={{ color: 'warning.main' }}>
                {stats.pending}
              </Typography>
            </Paper>
          </Grid>
          <Grid item xs={12} sm={6} md={2}>
            <Paper sx={{ p: 2, textAlign: 'center' }}>
              <Typography color="textSecondary" gutterBottom>
                Approved
              </Typography>
              <Typography variant="h5" sx={{ color: 'success.main' }}>
                {stats.approved}
              </Typography>
            </Paper>
          </Grid>
          <Grid item xs={12} sm={6} md={2}>
            <Paper sx={{ p: 2, textAlign: 'center' }}>
              <Typography color="textSecondary" gutterBottom>
                Rejected
              </Typography>
              <Typography variant="h5" sx={{ color: 'error.main' }}>
                {stats.rejected}
              </Typography>
            </Paper>
          </Grid>
          <Grid item xs={12} sm={6} md={2}>
            <Paper sx={{ p: 2, textAlign: 'center' }}>
              <Typography color="textSecondary" gutterBottom>
                Removed
              </Typography>
              <Typography variant="h5">{stats.removed_count}</Typography>
            </Paper>
          </Grid>
        </Grid>
      )}

      {/* Tabs for filtering by status */}
      <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 2 }}>
        <Tabs value={currentTab} onChange={(_, value) => setCurrentTab(value)}>
          <Tab label="Pending" value="PENDING" />
          <Tab label="Approved" value="APPROVED" />
          <Tab label="Rejected" value="REJECTED" />
        </Tabs>
      </Box>

      {/* Reviews Table */}
      <TableContainer component={Paper}>
        <Table>
          <TableHead>
            <TableRow sx={{ backgroundColor: '#f5f5f5' }}>
              <TableCell>Event</TableCell>
              <TableCell>Email</TableCell>
              <TableCell align="center">Rating</TableCell>
              <TableCell>Comment</TableCell>
              <TableCell>Created</TableCell>
              <TableCell>Status</TableCell>
              <TableCell align="right">Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {loading ? (
              Array.from({ length: 5 }).map((_, idx) => (
                <TableRow key={idx}>
                  <TableCell><Skeleton /></TableCell>
                  <TableCell><Skeleton /></TableCell>
                  <TableCell><Skeleton /></TableCell>
                  <TableCell><Skeleton /></TableCell>
                  <TableCell><Skeleton /></TableCell>
                  <TableCell><Skeleton /></TableCell>
                  <TableCell><Skeleton /></TableCell>
                </TableRow>
              ))
            ) : reviews.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} align="center" sx={{ py: 3 }}>
                  <Typography color="textSecondary">
                    No reviews found for this status
                  </Typography>
                </TableCell>
              </TableRow>
            ) : (
              reviews.map((review) => (
                <TableRow key={review.id} hover>
                  <TableCell>
                    <Typography variant="body2">{review.event_title}</Typography>
                    <Typography variant="caption" color="textSecondary">
                      ID: {review.event_id}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2">{review.patron_email}</Typography>
                  </TableCell>
                  <TableCell align="center">
                    <Rating value={review.rating} readOnly size="small" />
                  </TableCell>
                  <TableCell>
                    <Typography
                      variant="body2"
                      sx={{
                        maxWidth: 300,
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                      title={review.comment || ''}
                    >
                      {review.comment || '(No comment)'}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Typography variant="caption">
                      {formatDate(review.created_at)}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Chip
                      label={review.moderation_status}
                      color={getStatusColor(review.moderation_status) as any}
                      size="small"
                      variant="outlined"
                    />
                  </TableCell>
                  <TableCell align="right">
                    <Stack direction="row" spacing={1} justifyContent="flex-end">
                      {review.moderation_status === 'PENDING' && (
                        <>
                          <Button
                            size="small"
                            variant="contained"
                            color="success"
                            onClick={() => handleOpenDialog(review, 'approve')}
                          >
                            Approve
                          </Button>
                          <Button
                            size="small"
                            variant="contained"
                            color="error"
                            onClick={() => handleOpenDialog(review, 'reject')}
                          >
                            Reject
                          </Button>
                        </>
                      )}
                      <Button
                        size="small"
                        variant="outlined"
                        color="warning"
                        onClick={() => handleOpenDialog(review, 'remove')}
                      >
                        Remove
                      </Button>
                    </Stack>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </TableContainer>

      {/* Moderation Action Dialog */}
      <Dialog open={dialogOpen} onClose={handleCloseDialog} maxWidth="sm" fullWidth>
        <DialogTitle>
          Moderate Review
          {selectedReview && (
            <Typography variant="caption" display="block" color="textSecondary">
              Review ID: {selectedReview.id}
            </Typography>
          )}
        </DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 2 }}>
            <Box>
              <Typography variant="subtitle2" gutterBottom>
                Action
              </Typography>
              <Typography variant="body2" color="textSecondary">
                {actionType === 'approve' && 'Approve this review for display'}
                {actionType === 'reject' && 'Reject this review (won\'t be displayed to patrons)'}
                {actionType === 'remove' && 'Remove inappropriate content'}
              </Typography>
            </Box>

            {selectedReview && (
              <Box sx={{ backgroundColor: '#f5f5f5', p: 2, borderRadius: 1 }}>
                <Typography variant="subtitle2" gutterBottom>
                  Review Preview
                </Typography>
                <Stack spacing={1}>
                  <Box>
                    <Typography variant="caption" color="textSecondary">
                      Rating
                    </Typography>
                    <Rating value={selectedReview.rating} readOnly size="small" />
                  </Box>
                  <Box>
                    <Typography variant="caption" color="textSecondary">
                      Comment
                    </Typography>
                    <Typography variant="body2">
                      {selectedReview.comment || '(No comment)'}
                    </Typography>
                  </Box>
                  <Box>
                    <Typography variant="caption" color="textSecondary">
                      Email
                    </Typography>
                    <Typography variant="body2">
                      {selectedReview.patron_email}
                    </Typography>
                  </Box>
                </Stack>
              </Box>
            )}

            <TextField
              label="Reason/Notes"
              multiline
              rows={4}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder={
                actionType === 'approve'
                  ? 'Optional: Add notes about approval'
                  : actionType === 'reject'
                  ? 'Required: Reason for rejection'
                  : 'Required: Reason for removal'
              }
              fullWidth
              disabled={submitting}
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseDialog} disabled={submitting}>
            Cancel
          </Button>
          <Button
            onClick={handleSubmitAction}
            variant="contained"
            color={
              actionType === 'approve'
                ? 'success'
                : actionType === 'reject'
                ? 'error'
                : 'warning'
            }
            disabled={submitting}
          >
            {submitting ? 'Processing...' : 'Confirm'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default ReviewModerationQueue;
