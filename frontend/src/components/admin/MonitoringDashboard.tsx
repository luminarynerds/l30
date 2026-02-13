/**
 * Admin Monitoring Dashboard Component
 *
 * Displays real-time alerts for:
 * - Privacy change patterns (bulk changes, rapid toggles)
 * - Moderation queue status and overdue items
 * - System health metrics (database, API performance, errors)
 *
 * Features:
 * - Color-coded severity indicators (red/yellow/green)
 * - Live status updates
 * - Alert acknowledgment and management
 * - Historical trend charts
 * - Threshold configuration
 */

import React, { useEffect, useState } from 'react';
import {
  Box,
  Card,
  CardContent,
  CardHeader,
  Container,
  Grid,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Alert,
  CircularProgress,
  Typography,
  Tab,
  TabContext,
  TabList,
  TabPanel,
  Paper,
} from '@mui/material';
import {
  CheckCircle,
  Warning,
  Error as ErrorIcon,
  Refresh,
  Download,
} from '@mui/icons-material';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';

const SEVERITY_COLORS = {
  low: '#ffc107',        // Yellow
  medium: '#ff9800',     // Orange
  high: '#f44336',       // Red
  critical: '#b71c1c',   // Dark Red
};

const SEVERITY_BG_COLORS = {
  low: '#fff9c4',        // Light Yellow
  medium: '#ffe0b2',     // Light Orange
  high: '#ffcdd2',       // Light Red
  critical: '#ffebee',   // Lighter Red
};

const SEVERITY_ICONS = {
  low: <Warning sx={{ color: SEVERITY_COLORS.low }} />,
  medium: <Warning sx={{ color: SEVERITY_COLORS.medium }} />,
  high: <ErrorIcon sx={{ color: SEVERITY_COLORS.high }} />,
  critical: <ErrorIcon sx={{ color: SEVERITY_COLORS.critical }} />,
};

interface PrivacyAlert {
  id: number;
  user_id: number;
  alert_type: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  description: string;
  change_count: number;
  time_window_minutes: number;
  resource_type: string;
  detected_at: string;
  is_acknowledged: boolean;
}

interface ModerationAlert {
  id: number;
  alert_type: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  description: string;
  pending_count: number;
  overdue_count: number;
  oldest_item_age_hours: number;
  average_turnaround_hours: number;
  detected_at: string;
  is_acknowledged: boolean;
}

interface SystemHealth {
  status: 'healthy' | 'degraded' | 'unhealthy';
  status_reason: string;
  share_events_last_hour: number;
  share_events_last_24h: number;
  db_connection_active: number;
  db_connection_idle: number;
  db_slow_queries: number;
  db_query_avg_time_ms: number;
  error_count_last_hour: number;
  error_count_last_24h: number;
  error_rate_percent: number;
  api_response_p50_ms: number;
  api_response_p95_ms: number;
  api_response_p99_ms: number;
  cache_hit_rate_percent: number;
  created_at: string;
}

export const MonitoringDashboard: React.FC = () => {
  const [tabValue, setTabValue] = useState('1');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Privacy alerts
  const [privacyAlerts, setPrivacyAlerts] = useState<PrivacyAlert[]>([]);
  const [privacySummary, setPrivacySummary] = useState({
    total: 0,
    critical: 0,
    high: 0,
    medium: 0,
    low: 0,
  });

  // Moderation alerts
  const [moderationStatus, setModerationStatus] = useState({
    pending: 0,
    approved: 0,
    rejected: 0,
    total_processed: 0,
    average_turnaround_hours: 0,
    oldest_pending_hours: 0,
    alerts: [] as ModerationAlert[],
  });

  // System health
  const [systemHealth, setSystemHealth] = useState<SystemHealth | null>(null);
  const [healthTrend, setHealthTrend] = useState<SystemHealth[]>([]);

  // Dialog states
  const [selectedAlert, setSelectedAlert] = useState<PrivacyAlert | null>(null);
  const [acknowledgeDialog, setAcknowledgeDialog] = useState(false);
  const [acknowledgeNotes, setAcknowledgeNotes] = useState('');

  // Status colors
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'healthy':
        return '#4caf50';
      case 'degraded':
        return '#ff9800';
      case 'unhealthy':
        return '#f44336';
      default:
        return '#9e9e9e';
    }
  };

  const fetchData = async () => {
    try {
      setRefreshing(true);

      // Fetch privacy alerts
      const privacyRes = await fetch('/api/v1/admin/monitoring/privacy-alerts', {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` },
      });
      if (privacyRes.ok) {
        const data = await privacyRes.json();
        setPrivacyAlerts(data.alerts);
        setPrivacySummary({
          total: data.total_alerts,
          critical: data.critical_alerts,
          high: data.high_alerts,
          medium: data.medium_alerts,
          low: data.low_alerts,
        });
      }

      // Fetch moderation status
      const modRes = await fetch('/api/v1/admin/monitoring/moderation-queue-status', {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` },
      });
      if (modRes.ok) {
        const data = await modRes.json();
        setModerationStatus(data);
      }

      // Fetch system health
      const healthRes = await fetch('/api/v1/admin/monitoring/system-health', {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` },
      });
      if (healthRes.ok) {
        const data = await healthRes.json();
        setSystemHealth(data.current);
        setHealthTrend(data.trend_24h || []);
      }

      setLoading(false);
    } catch (error: unknown) {
      console.error('Error fetching monitoring data:', error);
      setLoading(false);
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 30000); // Refresh every 30 seconds
    return () => clearInterval(interval);
  }, []);

  const handleAcknowledge = async () => {
    if (!selectedAlert) return;

    try {
      const res = await fetch(
        `/api/v1/admin/monitoring/privacy-alerts/${selectedAlert.id}/acknowledge`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('token')}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ notes: acknowledgeNotes }),
        }
      );

      if (res.ok) {
        setAcknowledgeDialog(false);
        setAcknowledgeNotes('');
        fetchData();
      }
    } catch (error: unknown) {
      console.error('Error acknowledging alert:', error);
    }
  };

  const AlertSeverityBadge = ({ severity }: { severity: string }) => (
    <Chip
      icon={SEVERITY_ICONS[severity as keyof typeof SEVERITY_ICONS]}
      label={severity.toUpperCase()}
      size="small"
      sx={{
        backgroundColor: SEVERITY_BG_COLORS[severity as keyof typeof SEVERITY_BG_COLORS],
        color: SEVERITY_COLORS[severity as keyof typeof SEVERITY_COLORS],
        fontWeight: 'bold',
      }}
    />
  );

  const PrivacyAlertsTab = () => (
    <Stack spacing={2}>
      {/* Summary Cards */}
      <Grid container spacing={2}>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Typography color="textSecondary" gutterBottom>
                Total Alerts
              </Typography>
              <Typography variant="h5">{privacySummary.total}</Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ backgroundColor: SEVERITY_BG_COLORS.critical }}>
            <CardContent>
              <Typography color="textSecondary" gutterBottom>
                Critical
              </Typography>
              <Typography variant="h5" sx={{ color: SEVERITY_COLORS.critical }}>
                {privacySummary.critical}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ backgroundColor: SEVERITY_BG_COLORS.high }}>
            <CardContent>
              <Typography color="textSecondary" gutterBottom>
                High
              </Typography>
              <Typography variant="h5" sx={{ color: SEVERITY_COLORS.high }}>
                {privacySummary.high}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ backgroundColor: SEVERITY_BG_COLORS.medium }}>
            <CardContent>
              <Typography color="textSecondary" gutterBottom>
                Medium
              </Typography>
              <Typography variant="h5" sx={{ color: SEVERITY_COLORS.medium }}>
                {privacySummary.medium}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Alerts Table */}
      <Card>
        <CardHeader title="Recent Privacy Alerts" />
        <CardContent>
          {privacyAlerts.length === 0 ? (
            <Alert severity="success">No privacy alerts detected</Alert>
          ) : (
            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Severity</TableCell>
                    <TableCell>User ID</TableCell>
                    <TableCell>Type</TableCell>
                    <TableCell>Changes</TableCell>
                    <TableCell>Resource Type</TableCell>
                    <TableCell>Detected</TableCell>
                    <TableCell>Status</TableCell>
                    <TableCell>Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {privacyAlerts.map((alert) => (
                    <TableRow key={alert.id}>
                      <TableCell>
                        <AlertSeverityBadge severity={alert.severity} />
                      </TableCell>
                      <TableCell>{alert.user_id}</TableCell>
                      <TableCell>{alert.alert_type}</TableCell>
                      <TableCell>{alert.change_count}</TableCell>
                      <TableCell>{alert.resource_type}</TableCell>
                      <TableCell>
                        {new Date(alert.detected_at).toLocaleString()}
                      </TableCell>
                      <TableCell>
                        {alert.is_acknowledged ? (
                          <Chip label="Acknowledged" size="small" color="success" />
                        ) : (
                          <Chip label="Pending" size="small" color="warning" />
                        )}
                      </TableCell>
                      <TableCell>
                        <Button
                          size="small"
                          onClick={() => {
                            setSelectedAlert(alert);
                            setAcknowledgeDialog(true);
                          }}
                          disabled={alert.is_acknowledged}
                        >
                          Acknowledge
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </CardContent>
      </Card>
    </Stack>
  );

  const ModerationTab = () => (
    <Stack spacing={2}>
      {/* Queue Status Cards */}
      <Grid container spacing={2}>
        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ backgroundColor: '#fff3e0' }}>
            <CardContent>
              <Typography color="textSecondary" gutterBottom>
                Pending Reviews
              </Typography>
              <Typography variant="h5" sx={{ color: '#f57c00' }}>
                {moderationStatus.pending}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ backgroundColor: '#f3e5f5' }}>
            <CardContent>
              <Typography color="textSecondary" gutterBottom>
                Approved
              </Typography>
              <Typography variant="h5" sx={{ color: '#7b1fa2' }}>
                {moderationStatus.approved}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ backgroundColor: '#e8f5e9' }}>
            <CardContent>
              <Typography color="textSecondary" gutterBottom>
                Rejected
              </Typography>
              <Typography variant="h5" sx={{ color: '#388e3c' }}>
                {moderationStatus.rejected}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ backgroundColor: '#e0f2f1' }}>
            <CardContent>
              <Typography color="textSecondary" gutterBottom>
                Avg Turnaround (hrs)
              </Typography>
              <Typography variant="h5" sx={{ color: '#00897b' }}>
                {moderationStatus.average_turnaround_hours.toFixed(1)}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Oldest Pending Warning */}
      {moderationStatus.oldest_pending_hours > 24 && (
        <Alert severity="error">
          Oldest pending review is {moderationStatus.oldest_pending_hours} hours old.
          Immediate attention required!
        </Alert>
      )}

      {/* Queue Distribution Chart */}
      <Card>
        <CardHeader title="Queue Distribution" />
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart
              data={[
                {
                  name: 'Items',
                  pending: moderationStatus.pending,
                  approved: moderationStatus.approved,
                  rejected: moderationStatus.rejected,
                },
              ]}
            >
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Bar dataKey="pending" fill="#ff9800" />
              <Bar dataKey="approved" fill="#4caf50" />
              <Bar dataKey="rejected" fill="#f44336" />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Active Alerts */}
      {moderationStatus.alerts.length > 0 && (
        <Card>
          <CardHeader title="Active Moderation Alerts" />
          <CardContent>
            <Stack spacing={1}>
              {moderationStatus.alerts.map((alert) => (
                <Paper key={alert.id} sx={{ p: 2, backgroundColor: SEVERITY_BG_COLORS[alert.severity] }}>
                  <Stack direction="row" justifyContent="space-between" alignItems="center">
                    <Box>
                      <Stack direction="row" spacing={1} alignItems="center">
                        <AlertSeverityBadge severity={alert.severity} />
                        <Typography variant="subtitle2">{alert.alert_type}</Typography>
                      </Stack>
                      <Typography variant="body2" sx={{ mt: 1 }}>
                        {alert.description}
                      </Typography>
                    </Box>
                  </Stack>
                </Paper>
              ))}
            </Stack>
          </CardContent>
        </Card>
      )}
    </Stack>
  );

  const SystemHealthTab = () => (
    <Stack spacing={2}>
      {/* Health Status Card */}
      {systemHealth && (
        <Card>
          <CardContent>
            <Stack direction="row" alignItems="center" spacing={2}>
              <Box
                sx={{
                  width: 60,
                  height: 60,
                  borderRadius: '50%',
                  backgroundColor: getStatusColor(systemHealth.status),
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'white',
                }}
              >
                {systemHealth.status === 'healthy' && <CheckCircle />}
                {systemHealth.status === 'degraded' && <Warning />}
                {systemHealth.status === 'unhealthy' && <ErrorIcon />}
              </Box>
              <Box>
                <Typography variant="h6">
                  System Status: {systemHealth.status.toUpperCase()}
                </Typography>
                <Typography variant="body2" color="textSecondary">
                  {systemHealth.status_reason}
                </Typography>
              </Box>
            </Stack>
          </CardContent>
        </Card>
      )}

      {/* Metrics Grid */}
      <Grid container spacing={2}>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Typography color="textSecondary" gutterBottom>
                Share Events (1hr)
              </Typography>
              <Typography variant="h5">
                {systemHealth?.share_events_last_hour || 0}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Typography color="textSecondary" gutterBottom>
                Share Events (24hr)
              </Typography>
              <Typography variant="h5">
                {systemHealth?.share_events_last_24h || 0}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Typography color="textSecondary" gutterBottom>
                DB Connections
              </Typography>
              <Typography variant="body2">
                Active: {systemHealth?.db_connection_active || 0}
              </Typography>
              <Typography variant="body2">
                Idle: {systemHealth?.db_connection_idle || 0}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Typography color="textSecondary" gutterBottom>
                Error Rate
              </Typography>
              <Typography variant="h5" sx={{ color: '#f44336' }}>
                {systemHealth?.error_rate_percent.toFixed(2)}%
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Performance Metrics Chart */}
      {systemHealth && (
        <Card>
          <CardHeader title="API Response Time Percentiles" />
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart
                data={[
                  {
                    name: 'Response Time',
                    p50: systemHealth.api_response_p50_ms,
                    p95: systemHealth.api_response_p95_ms,
                    p99: systemHealth.api_response_p99_ms,
                  },
                ]}
              >
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis label={{ value: 'ms', angle: -90, position: 'insideLeft' }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="p50" fill="#4caf50" />
                <Bar dataKey="p95" fill="#ff9800" />
                <Bar dataKey="p99" fill="#f44336" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      {/* Trend Chart */}
      {healthTrend.length > 0 && (
        <Card>
          <CardHeader title="24-Hour Health Trend" />
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={healthTrend.slice(-24)}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="created_at" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="error_count_last_hour"
                  stroke="#f44336"
                  name="Errors/hr"
                />
                <Line
                  type="monotone"
                  dataKey="share_events_last_hour"
                  stroke="#4caf50"
                  name="Share Events/hr"
                />
                <Line
                  type="monotone"
                  dataKey="cache_hit_rate_percent"
                  stroke="#2196f3"
                  name="Cache Hit %"
                />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}
    </Stack>
  );

  if (loading) {
    return (
      <Container maxWidth="lg" sx={{ py: 4, display: 'flex', justifyContent: 'center' }}>
        <CircularProgress />
      </Container>
    );
  }

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      {/* Header */}
      <Stack
        direction="row"
        justifyContent="space-between"
        alignItems="center"
        sx={{ mb: 4 }}
      >
        <Typography variant="h4">Monitoring Dashboard</Typography>
        <Stack direction="row" spacing={1}>
          <Button
            variant="outlined"
            startIcon={<Refresh />}
            onClick={fetchData}
            disabled={refreshing}
          >
            {refreshing ? 'Refreshing...' : 'Refresh'}
          </Button>
          <Button variant="outlined" startIcon={<Download />}>
            Export
          </Button>
        </Stack>
      </Stack>

      {/* Tabs */}
      <Paper>
        <TabContext value={tabValue}>
          <TabList onChange={(_e: React.SyntheticEvent, newValue: string) => setTabValue(newValue)}>
            <Tab label="Privacy Alerts" value="1" />
            <Tab label="Moderation Queue" value="2" />
            <Tab label="System Health" value="3" />
          </TabList>

          <TabPanel value="1">
            <PrivacyAlertsTab />
          </TabPanel>

          <TabPanel value="2">
            <ModerationTab />
          </TabPanel>

          <TabPanel value="3">
            <SystemHealthTab />
          </TabPanel>
        </TabContext>
      </Paper>

      {/* Acknowledge Dialog */}
      <Dialog open={acknowledgeDialog} onClose={() => setAcknowledgeDialog(false)}>
        <DialogTitle>Acknowledge Alert</DialogTitle>
        <DialogContent sx={{ minWidth: 400 }}>
          <TextField
            autoFocus
            margin="dense"
            label="Notes"
            fullWidth
            multiline
            rows={4}
            variant="outlined"
            value={acknowledgeNotes}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setAcknowledgeNotes(e.target.value)}
            sx={{ mt: 2 }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setAcknowledgeDialog(false)}>Cancel</Button>
          <Button onClick={handleAcknowledge} variant="contained" color="primary">
            Acknowledge
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
};

export default MonitoringDashboard;
