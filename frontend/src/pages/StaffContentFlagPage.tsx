import React, { useState, useEffect } from 'react';
import { useAuth } from '../hooks/useAuth';
import { useApi } from '../hooks/useApi';
import {
  Box,
  Container,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Card,
  CardContent,
  CardHeader,
  Grid,
  Chip,
  LinearProgress,
  Alert,
  Pagination,
  FormControlLabel,
  Checkbox,
  Stack,
  Typography,
} from '@mui/material';
import { useState as useStateCallback } from 'react';

interface ContentFlag {
  id: number;
  review_id: number;
  review_type: string;
  flag_type: string;
  confidence_score: number;
  analysis_details: Record<string, unknown>;
  status: string;
  resolved_by?: string;
  resolved_at?: string;
  resolution_notes?: string;
  is_correct_flag?: boolean;
  staff_feedback?: string;
  created_at: string;
  updated_at: string;
}

interface FlagStatistics {
  total_flags: number;
  avg_confidence: number;
  high_confidence_flags: number;
  false_positives: number;
  false_negatives: number;
  false_positive_rate: number;
}

const StaffContentFlagPage: React.FC = () => {
  const { user } = useAuth();
  const { api } = useApi();

  const [flags, setFlags] = useState<ContentFlag[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(20);
  const [total, setTotal] = useState(0);
  const [statistics, setStatistics] = useState<FlagStatistics | null>(null);

  const [filterStatus, setFilterStatus] = useState('');
  const [filterReviewType, setFilterReviewType] = useState('');
  const [minScore, setMinScore] = useState(70);

  const [selectedFlag, setSelectedFlag] = useState<ContentFlag | null>(null);
  const [feedbackDialogOpen, setFeedbackDialogOpen] = useState(false);
  const [detailsDialogOpen, setDetailsDialogOpen] = useState(false);

  const [feedbackForm, setFeedbackForm] = useState({
    status: 'resolved',
    is_correct_flag: true,
    resolution_notes: '',
    staff_feedback: '',
  });

  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Check authorization
  useEffect(() => {
    if (user && !['STAFF', 'ADMIN', 'SUPER_ADMIN'].includes(user.role)) {
      // Redirect or show error
    }
  }, [user]);

  // Fetch flags
  useEffect(() => {
    const fetchFlags = async () => {
      try {
        setLoading(true);
        const response = await api.get('/api/v1/admin/content-flags/', {
          params: {
            page,
            per_page: perPage,
            status: filterStatus || undefined,
            review_type: filterReviewType || undefined,
            min_score: minScore,
          },
        });
        setFlags(response.data.items || []);
        setTotal(response.data.total || 0);
      } catch (error) {
        console.error('Failed to fetch flags:', error);
        setMessage({ type: 'error', text: 'Failed to fetch flagged content' });
      } finally {
        setLoading(false);
      }
    };

    fetchFlags();
  }, [page, perPage, filterStatus, filterReviewType, minScore, api]);

  // Fetch statistics
  useEffect(() => {
    const fetchStatistics = async () => {
      try {
        const response = await api.get('/api/v1/admin/content-flags/statistics/summary');
        setStatistics(response.data);
      } catch (error) {
        console.error('Failed to fetch statistics:', error);
      }
    };

    fetchStatistics();
  }, [api]);

  const handleResolveClick = (flag: ContentFlag) => {
    setSelectedFlag(flag);
    setFeedbackForm({
      status: flag.status === 'PENDING' ? 'resolved' : flag.status.toLowerCase(),
      is_correct_flag: flag.is_correct_flag !== false,
      resolution_notes: flag.resolution_notes || '',
      staff_feedback: flag.staff_feedback || '',
    });
    setFeedbackDialogOpen(true);
  };

  const handleDetailsClick = (flag: ContentFlag) => {
    setSelectedFlag(flag);
    setDetailsDialogOpen(true);
  };

  const handleSubmitFeedback = async () => {
    if (!selectedFlag) return;

    try {
      setSubmitting(true);
      await api.post(`/api/v1/admin/content-flags/${selectedFlag.id}/feedback`, feedbackForm);
      setMessage({ type: 'success', text: 'Flag feedback submitted successfully' });
      setFeedbackDialogOpen(false);

      // Refresh flags list
      const response = await api.get('/api/v1/admin/content-flags/', {
        params: { page, per_page: perPage },
      });
      setFlags(response.data.items || []);
    } catch (error) {
      console.error('Failed to submit feedback:', error);
      setMessage({ type: 'error', text: 'Failed to submit feedback' });
    } finally {
      setSubmitting(false);
    }
  };

  const getConfidenceColor = (score: number) => {
    if (score >= 80) return 'error';
    if (score >= 70) return 'warning';
    return 'info';
  };

  const getFlagTypeChip = (flagType: string) => {
    const colors: Record<string, unknown> = {
      SPAM: 'error',
      HATE_SPEECH: 'error',
      SUSPICIOUS_PATTERN: 'warning',
      EXCESSIVE_CAPS: 'warning',
      OFF_TOPIC: 'info',
      DUPLICATE: 'default',
    };
    return <Chip label={flagType} color={colors[flagType] || 'default'} size="small" />;
  };

  const getStatusColor = (status: string) => {
    const colors: Record<string, unknown> = {
      PENDING: 'warning',
      RESOLVED: 'success',
      FALSE_POSITIVE: 'info',
      FALSE_NEGATIVE: 'error',
    };
    return colors[status] || 'default';
  };

  if (!user || !['STAFF', 'ADMIN', 'SUPER_ADMIN'].includes(user.role)) {
    return (
      <Container>
        <Alert severity="error">You do not have permission to access this page.</Alert>
      </Container>
    );
  }

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Typography variant="h4" component="h1" gutterBottom>
        Content Flagging Dashboard
      </Typography>

      {message && (
        <Alert severity={message.type} onClose={() => setMessage(null)} sx={{ mb: 2 }}>
          {message.text}
        </Alert>
      )}

      {/* Statistics Cards */}
      {statistics && (
        <Grid container spacing={2} sx={{ mb: 4 }}>
          <Grid item xs={12} sm={6} md={3}>
            <Card>
              <CardContent>
                <Typography color="textSecondary" gutterBottom>
                  Total Flags
                </Typography>
                <Typography variant="h5">{statistics.total_flags}</Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <Card>
              <CardContent>
                <Typography color="textSecondary" gutterBottom>
                  Avg Confidence
                </Typography>
                <Typography variant="h5">{statistics.avg_confidence.toFixed(1)}%</Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <Card>
              <CardContent>
                <Typography color="textSecondary" gutterBottom>
                  High Confidence
                </Typography>
                <Typography variant="h5">{statistics.high_confidence_flags}</Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <Card>
              <CardContent>
                <Typography color="textSecondary" gutterBottom>
                  False Positive Rate
                </Typography>
                <Typography variant="h5">{statistics.false_positive_rate.toFixed(1)}%</Typography>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      )}

      {/* Filters */}
      <Paper sx={{ p: 3, mb: 3 }}>
        <Grid container spacing={2}>
          <Grid item xs={12} sm={6} md={3}>
            <FormControl fullWidth size="small">
              <InputLabel>Status</InputLabel>
              <Select
                value={filterStatus}
                onChange={(e) => {
                  setFilterStatus(e.target.value);
                  setPage(1);
                }}
                label="Status"
              >
                <MenuItem value="">All</MenuItem>
                <MenuItem value="PENDING">Pending</MenuItem>
                <MenuItem value="RESOLVED">Resolved</MenuItem>
                <MenuItem value="FALSE_POSITIVE">False Positive</MenuItem>
                <MenuItem value="FALSE_NEGATIVE">False Negative</MenuItem>
              </Select>
            </FormControl>
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <FormControl fullWidth size="small">
              <InputLabel>Review Type</InputLabel>
              <Select
                value={filterReviewType}
                onChange={(e) => {
                  setFilterReviewType(e.target.value);
                  setPage(1);
                }}
                label="Review Type"
              >
                <MenuItem value="">All</MenuItem>
                <MenuItem value="event_review">Event Review</MenuItem>
                <MenuItem value="indie_review">Indie Review</MenuItem>
                <MenuItem value="cannabis_review">Cannabis Review</MenuItem>
              </Select>
            </FormControl>
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <TextField
              fullWidth
              size="small"
              type="number"
              label="Min Score"
              value={minScore}
              onChange={(e) => {
                setMinScore(Number(e.target.value));
                setPage(1);
              }}
              inputProps={{ min: 0, max: 100 }}
            />
          </Grid>
        </Grid>
      </Paper>

      {/* Flags Table */}
      <Paper sx={{ mb: 3 }}>
        {loading && <LinearProgress />}
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow sx={{ backgroundColor: '#f5f5f5' }}>
                <TableCell>Review ID</TableCell>
                <TableCell>Type</TableCell>
                <TableCell>Flag Type</TableCell>
                <TableCell align="center">Confidence</TableCell>
                <TableCell>Status</TableCell>
                <TableCell>Created</TableCell>
                <TableCell align="center">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {flags.map((flag) => (
                <TableRow key={flag.id} hover>
                  <TableCell>{flag.review_id}</TableCell>
                  <TableCell>{flag.review_type}</TableCell>
                  <TableCell>{getFlagTypeChip(flag.flag_type)}</TableCell>
                  <TableCell align="center">
                    <Box sx={{ display: 'flex', alignItems: 'center' }}>
                      <LinearProgress
                        variant="determinate"
                        value={flag.confidence_score}
                        sx={{ mr: 1, flex: 1, maxWidth: 100 }}
                      />
                      <Typography variant="body2" fontWeight="bold">
                        {flag.confidence_score}%
                      </Typography>
                    </Box>
                  </TableCell>
                  <TableCell>
                    <Chip
                      label={flag.status}
                      color={getStatusColor(flag.status)}
                      size="small"
                    />
                  </TableCell>
                  <TableCell>{new Date(flag.created_at).toLocaleDateString()}</TableCell>
                  <TableCell align="center">
                    <Stack direction="row" spacing={1} justifyContent="center">
                      <Button
                        size="small"
                        variant="outlined"
                        onClick={() => handleDetailsClick(flag)}
                      >
                        Details
                      </Button>
                      {flag.status === 'PENDING' && (
                        <Button
                          size="small"
                          variant="contained"
                          onClick={() => handleResolveClick(flag)}
                        >
                          Resolve
                        </Button>
                      )}
                    </Stack>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>

      {/* Pagination */}
      <Box sx={{ display: 'flex', justifyContent: 'center', mb: 3 }}>
        <Pagination
          count={Math.ceil(total / perPage)}
          page={page}
          onChange={(_, newPage) => setPage(newPage)}
        />
      </Box>

      {/* Details Dialog */}
      <Dialog open={detailsDialogOpen} onClose={() => setDetailsDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Flag Details</DialogTitle>
        <DialogContent>
          {selectedFlag && (
            <Stack spacing={2} sx={{ mt: 2 }}>
              <Box>
                <Typography variant="subtitle2" fontWeight="bold">
                  Review ID: {selectedFlag.review_id}
                </Typography>
              </Box>
              <Box>
                <Typography variant="subtitle2" fontWeight="bold">
                  Flag Type:
                </Typography>
                {getFlagTypeChip(selectedFlag.flag_type)}
              </Box>
              <Box>
                <Typography variant="subtitle2" fontWeight="bold">
                  Confidence Score:
                </Typography>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <LinearProgress
                    variant="determinate"
                    value={selectedFlag.confidence_score}
                    sx={{ flex: 1 }}
                  />
                  <Typography>{selectedFlag.confidence_score}%</Typography>
                </Box>
              </Box>
              <Box>
                <Typography variant="subtitle2" fontWeight="bold">
                  Analysis Details:
                </Typography>
                <Paper sx={{ p: 2, backgroundColor: '#f5f5f5', maxHeight: 300, overflow: 'auto' }}>
                  <pre style={{ margin: 0, fontSize: '12px', fontFamily: 'monospace' }}>
                    {JSON.stringify(selectedFlag.analysis_details, null, 2)}
                  </pre>
                </Paper>
              </Box>
              {selectedFlag.staff_feedback && (
                <Box>
                  <Typography variant="subtitle2" fontWeight="bold">
                    Staff Feedback:
                  </Typography>
                  <Typography>{selectedFlag.staff_feedback}</Typography>
                </Box>
              )}
            </Stack>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDetailsDialogOpen(false)}>Close</Button>
        </DialogActions>
      </Dialog>

      {/* Feedback Dialog */}
      <Dialog open={feedbackDialogOpen} onClose={() => setFeedbackDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Submit Flag Feedback</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 2 }}>
            <FormControl fullWidth>
              <InputLabel>Resolution Status</InputLabel>
              <Select
                value={feedbackForm.status}
                onChange={(e) => setFeedbackForm({ ...feedbackForm, status: e.target.value })}
                label="Resolution Status"
              >
                <MenuItem value="resolved">Resolved</MenuItem>
                <MenuItem value="false_positive">False Positive</MenuItem>
                <MenuItem value="false_negative">False Negative</MenuItem>
              </Select>
            </FormControl>
            <FormControlLabel
              control={
                <Checkbox
                  checked={feedbackForm.is_correct_flag || false}
                  onChange={(e) => setFeedbackForm({ ...feedbackForm, is_correct_flag: e.target.checked })}
                />
              }
              label="This flag was correct"
            />
            <TextField
              fullWidth
              multiline
              rows={3}
              label="Resolution Notes"
              value={feedbackForm.resolution_notes}
              onChange={(e) => setFeedbackForm({ ...feedbackForm, resolution_notes: e.target.value })}
              placeholder="How was this flag resolved?"
            />
            <TextField
              fullWidth
              multiline
              rows={3}
              label="Staff Feedback for AI Improvement"
              value={feedbackForm.staff_feedback}
              onChange={(e) => setFeedbackForm({ ...feedbackForm, staff_feedback: e.target.value })}
              placeholder="Feedback to help improve the flagging model..."
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setFeedbackDialogOpen(false)}>Cancel</Button>
          <Button
            onClick={handleSubmitFeedback}
            variant="contained"
            disabled={submitting}
          >
            {submitting ? 'Submitting...' : 'Submit'}
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
};

export default StaffContentFlagPage;
