import React, { useState, useEffect } from 'react';
import {
  Box,
  Button,
  Card,
  Container,
  Grid,
  Stack,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tabs,
  Tooltip,
  Typography,
  Chip,
  LinearProgress,
  Alert,
} from '@mui/material';
import {
  Add,
  Share,
  MailOutline,
  LocalPrintshop,
  Facebook,
  Instagram,
  MoreVert,
  CheckCircle,
  Error,
  Schedule,
} from '@mui/icons-material';
import { useState as useAsyncState } from 'react';

interface Campaign {
  id: number;
  event_id: number;
  campaign_name: string;
  channels: string[];
  archive_status: string;
  created_at: string;
  updated_at: string;
}

interface Distribution {
  id: number;
  channel: string;
  status: string;
  posted_at: string | null;
  impressions: number;
  clicks: number;
}

const EVENT_MARKETING_API = '/api/v1/event-marketing';

export const EventMarketingDashboard: React.FC = () => {
  const [tabValue, setTabValue] = useState(0);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedCampaign, setSelectedCampaign] = useState<Campaign | null>(null);

  useEffect(() => {
    loadCampaigns();
  }, []);

  const loadCampaigns = async () => {
    setLoading(true);
    try {
      const response = await fetch(`${EVENT_MARKETING_API}/campaigns`);
      setCampaigns(response.data.data || []);
    } catch (error) {
      console.error('Failed to load campaigns:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleTabChange = (event: React.SyntheticEvent, newValue: number) => {
    setTabValue(newValue);
  };

  const activeCampaigns = campaigns.filter(c => c.archive_status === 'active');
  const archivedCampaigns = campaigns.filter(c => c.archive_status !== 'active');

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Stack spacing={3}>
        {/* Header */}
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Typography variant="h4" component="h1" sx={{ fontWeight: 600 }}>
            Event Marketing Automation
          </Typography>
          <Button
            variant="contained"
            startIcon={<Add />}
            href="/admin/events/new?marketing=true"
          >
            Create Campaign
          </Button>
        </Box>

        {/* Tabs */}
        <Tabs value={tabValue} onChange={handleTabChange}>
          <Tab label={`Active Campaigns (${activeCampaigns.length})`} />
          <Tab label={`Archived (${archivedCampaigns.length})`} />
        </Tabs>

        {/* Tab Content */}
        {tabValue === 0 && (
          <CampaignList
            campaigns={activeCampaigns}
            loading={loading}
            onSelectCampaign={setSelectedCampaign}
          />
        )}
        {tabValue === 1 && (
          <CampaignList
            campaigns={archivedCampaigns}
            loading={loading}
            onSelectCampaign={setSelectedCampaign}
          />
        )}

        {/* Campaign Detail */}
        {selectedCampaign && (
          <CampaignDetail
            campaign={selectedCampaign}
            onClose={() => setSelectedCampaign(null)}
            onRefresh={loadCampaigns}
          />
        )}
      </Stack>
    </Container>
  );
};

interface CampaignListProps {
  campaigns: Campaign[];
  loading: boolean;
  onSelectCampaign: (campaign: Campaign) => void;
}

const CampaignList: React.FC<CampaignListProps> = ({
  campaigns,
  loading,
  onSelectCampaign,
}) => {
  if (loading) {
    return <LinearProgress />;
  }

  if (campaigns.length === 0) {
    return (
      <Alert severity="info">
        No campaigns found. Create a new campaign to get started.
      </Alert>
    );
  }

  const getChannelIcon = (channel: string) => {
    const icons: { [key: string]: React.ReactNode } = {
      facebook: <Facebook fontSize="small" />,
      instagram: <Instagram fontSize="small" />,
      email: <MailOutline fontSize="small" />,
      print_flyer: <LocalPrintshop fontSize="small" />,
    };
    return icons[channel] || <Share fontSize="small" />;
  };

  return (
    <TableContainer component={Card}>
      <Table>
        <TableHead>
          <TableRow sx={{ backgroundColor: '#f5f5f5' }}>
            <TableCell><strong>Campaign Name</strong></TableCell>
            <TableCell><strong>Event ID</strong></TableCell>
            <TableCell><strong>Channels</strong></TableCell>
            <TableCell><strong>Created</strong></TableCell>
            <TableCell align="center"><strong>Actions</strong></TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {campaigns.map((campaign) => (
            <TableRow key={campaign.id} hover>
              <TableCell
                sx={{ cursor: 'pointer', fontWeight: 500 }}
                onClick={() => onSelectCampaign(campaign)}
              >
                {campaign.campaign_name}
              </TableCell>
              <TableCell>#{campaign.event_id}</TableCell>
              <TableCell>
                <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                  {campaign.channels.map((ch) => (
                    <Tooltip key={ch} title={ch}>
                      <Box sx={{ display: 'flex', alignItems: 'center' }}>
                        {getChannelIcon(ch)}
                      </Box>
                    </Tooltip>
                  ))}
                </Box>
              </TableCell>
              <TableCell>
                {new Date(campaign.created_at).toLocaleDateString()}
              </TableCell>
              <TableCell align="center">
                <Tooltip title="View Details">
                  <Button
                    size="small"
                    onClick={() => onSelectCampaign(campaign)}
                  >
                    Details
                  </Button>
                </Tooltip>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
};

interface CampaignDetailProps {
  campaign: Campaign;
  onClose: () => void;
  onRefresh: () => void;
}

const CampaignDetail: React.FC<CampaignDetailProps> = ({
  campaign,
  onClose,
  onRefresh,
}) => {
  const [distributions, setDistributions] = useState<Distribution[]>([]);
  const [loading, setLoading] = useState(false);
  const [tabValue, setTabValue] = useState(0);

  useEffect(() => {
    loadDistributions();
  }, [campaign.id]);

  const loadDistributions = async () => {
    setLoading(true);
    try {
      const response = await fetch(
        `${EVENT_MARKETING_API}/campaigns/${campaign.id}/distributions`
      );
      const data = await response.json();
      setDistributions(data.distributions || []);
    } catch (error) {
      console.error('Failed to load distributions:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDistribute = async () => {
    try {
      await fetch(
        `${EVENT_MARKETING_API}/campaigns/${campaign.id}/distribute`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ channels: campaign.channels })
        }
      );
      loadDistributions();
      onRefresh();
    } catch (error) {
      console.error('Failed to distribute:', error);
    }
  };

  const handleGenerateFlyer = async () => {
    try {
      await fetch(
        `${EVENT_MARKETING_API}/campaigns/${campaign.id}/flyers`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ size: 'letter' })
        }
      );
      alert('Flyer generated successfully!');
    } catch (error) {
      console.error('Failed to generate flyer:', error);
    }
  };

  const handleGenerateGraphics = async () => {
    try {
      await fetch(
        `${EVENT_MARKETING_API}/campaigns/${campaign.id}/graphics/generate-all`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' }
        }
      );
      alert('All graphics generated successfully!');
    } catch (error) {
      console.error('Failed to generate graphics:', error);
    }
  };

  const getStatusIcon = (status: string) => {
    if (status === 'posted') return <CheckCircle sx={{ color: 'green' }} />;
    if (status === 'failed') return <Error sx={{ color: 'red' }} />;
    if (status === 'scheduled') return <Schedule sx={{ color: 'orange' }} />;
    return <Schedule sx={{ color: 'gray' }} />;
  };

  return (
    <Card sx={{ mt: 3, p: 3 }}>
      <Stack spacing={3}>
        {/* Header */}
        <Box
          sx={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <Typography variant="h5" sx={{ fontWeight: 600 }}>
            {campaign.campaign_name}
          </Typography>
          <Button variant="outlined" onClick={onClose}>
            Close
          </Button>
        </Box>

        {/* Action Buttons */}
        <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
          <Button
            variant="contained"
            onClick={handleDistribute}
            startIcon={<Share />}
          >
            Distribute Now
          </Button>
          <Button
            variant="outlined"
            onClick={handleGenerateFlyer}
            startIcon={<LocalPrintshop />}
          >
            Generate Flyer
          </Button>
          <Button
            variant="outlined"
            onClick={handleGenerateGraphics}
            startIcon={<Share />}
          >
            Generate Graphics
          </Button>
        </Box>

        {/* Tabs */}
        <Tabs value={tabValue} onChange={(e, v) => setTabValue(v)}>
          <Tab label="Distribution Status" />
          <Tab label="Analytics" />
          <Tab label="Feedback" />
        </Tabs>

        {/* Tab Content */}
        {tabValue === 0 && (
          <DistributionStatus
            distributions={distributions}
            loading={loading}
          />
        )}
        {tabValue === 1 && (
          <CampaignAnalytics campaignId={campaign.id} />
        )}
        {tabValue === 2 && (
          <FeedbackSummary campaignId={campaign.id} />
        )}
      </Stack>
    </Card>
  );
};

interface DistributionStatusProps {
  distributions: Distribution[];
  loading: boolean;
}

const DistributionStatus: React.FC<DistributionStatusProps> = ({
  distributions,
  loading,
}) => {
  if (loading) return <LinearProgress />;

  return (
    <Grid container spacing={2}>
      {distributions.map((dist) => (
        <Grid item xs={12} sm={6} md={4} key={dist.id}>
          <Card sx={{ p: 2 }}>
            <Stack spacing={1}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                {getStatusIcon(dist.status)}
                <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                  {dist.channel}
                </Typography>
                <Chip
                  label={dist.status}
                  size="small"
                  color={dist.status === 'posted' ? 'success' : 'default'}
                />
              </Box>
              {dist.posted_at && (
                <Typography variant="caption" color="textSecondary">
                  Posted: {new Date(dist.posted_at).toLocaleString()}
                </Typography>
              )}
              <Box sx={{ display: 'flex', gap: 2, mt: 1 }}>
                <Typography variant="caption">
                  👁️ {dist.impressions}
                </Typography>
                <Typography variant="caption">
                  🖱️ {dist.clicks}
                </Typography>
              </Box>
            </Stack>
          </Card>
        </Grid>
      ))}
    </Grid>
  );
};

const getStatusIcon = (status: string) => {
  if (status === 'posted') return <CheckCircle sx={{ color: 'green' }} />;
  if (status === 'failed') return <Error sx={{ color: 'red' }} />;
  if (status === 'scheduled') return <Schedule sx={{ color: 'orange' }} />;
  return <Schedule sx={{ color: 'gray' }} />;
};

interface CampaignAnalyticsProps {
  campaignId: number;
}

const CampaignAnalytics: React.FC<CampaignAnalyticsProps> = ({
  campaignId,
}) => {
  const [analytics, setAnalytics] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadAnalytics();
  }, [campaignId]);

  const loadAnalytics = async () => {
    setLoading(true);
    try {
      const response = await fetch(
        `${EVENT_MARKETING_API}/campaigns/${campaignId}/analytics`
      );
      const data = await response.json();
      setAnalytics(data);
    } catch (error) {
      console.error('Failed to load analytics:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading || !analytics) {
    return <LinearProgress />;
  }

  return (
    <Grid container spacing={2}>
      <Grid item xs={12} sm={6} md={3}>
        <Card sx={{ p: 2, textAlign: 'center' }}>
          <Typography variant="h6" sx={{ fontWeight: 600 }}>
            {analytics.total_impressions}
          </Typography>
          <Typography variant="caption" color="textSecondary">
            Total Impressions
          </Typography>
        </Card>
      </Grid>
      <Grid item xs={12} sm={6} md={3}>
        <Card sx={{ p: 2, textAlign: 'center' }}>
          <Typography variant="h6" sx={{ fontWeight: 600 }}>
            {analytics.total_clicks}
          </Typography>
          <Typography variant="caption" color="textSecondary">
            Total Clicks
          </Typography>
        </Card>
      </Grid>
      <Grid item xs={12} sm={6} md={3}>
        <Card sx={{ p: 2, textAlign: 'center' }}>
          <Typography variant="h6" sx={{ fontWeight: 600 }}>
            {analytics.total_registrations}
          </Typography>
          <Typography variant="caption" color="textSecondary">
            Total Registrations
          </Typography>
        </Card>
      </Grid>
      <Grid item xs={12} sm={6} md={3}>
        <Card sx={{ p: 2, textAlign: 'center' }}>
          <Typography variant="h6" sx={{ fontWeight: 600 }}>
            {analytics.successful_distributions}/{analytics.total_distributions}
          </Typography>
          <Typography variant="caption" color="textSecondary">
            Channels Posted
          </Typography>
        </Card>
      </Grid>

      {/* Sources */}
      <Grid item xs={12}>
        <Card sx={{ p: 2 }}>
          <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 2 }}>
            Registration Sources
          </Typography>
          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell><strong>Source</strong></TableCell>
                  <TableCell align="right"><strong>Clicks</strong></TableCell>
                  <TableCell align="right"><strong>Conversions</strong></TableCell>
                  <TableCell align="right"><strong>Rate</strong></TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {analytics.sources.map((source: any, idx: number) => (
                  <TableRow key={idx}>
                    <TableCell>{source.source}</TableCell>
                    <TableCell align="right">{source.total_clicks}</TableCell>
                    <TableCell align="right">
                      {source.total_conversions}
                    </TableCell>
                    <TableCell align="right">
                      {source.conversion_rate}%
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Card>
      </Grid>
    </Grid>
  );
};

interface FeedbackSummaryProps {
  campaignId: number;
}

const FeedbackSummary: React.FC<FeedbackSummaryProps> = ({ campaignId }) => {
  const [summary, setSummary] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadFeedback();
  }, [campaignId]);

  const loadFeedback = async () => {
    setLoading(true);
    try {
      const response = await fetch(
        `${EVENT_MARKETING_API}/campaigns/${campaignId}/feedback/summary`
      );
      const data = await response.json();
      setSummary(data);
    } catch (error) {
      console.error('Failed to load feedback:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading || !summary) {
    return <LinearProgress />;
  }

  return (
    <Stack spacing={2}>
      <Grid container spacing={2}>
        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ p: 2, textAlign: 'center' }}>
            <Typography variant="h6" sx={{ fontWeight: 600 }}>
              {summary.total_responses}
            </Typography>
            <Typography variant="caption" color="textSecondary">
              Total Responses
            </Typography>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ p: 2, textAlign: 'center' }}>
            <Typography variant="h6" sx={{ fontWeight: 600 }}>
              {summary.average_rating?.toFixed(1) || 'N/A'} ⭐
            </Typography>
            <Typography variant="caption" color="textSecondary">
              Average Rating
            </Typography>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ p: 2, textAlign: 'center' }}>
            <Typography variant="h6" sx={{ fontWeight: 600 }}>
              {summary.would_attend_again_pct || 0}%
            </Typography>
            <Typography variant="caption" color="textSecondary">
              Would Attend Again
            </Typography>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ p: 2, textAlign: 'center' }}>
            <Typography variant="h6" sx={{ fontWeight: 600 }}>
              {summary.would_recommend_pct || 0}%
            </Typography>
            <Typography variant="caption" color="textSecondary">
              Would Recommend
            </Typography>
          </Card>
        </Grid>
      </Grid>

      {/* Top Sources */}
      {summary.top_sources?.length > 0 && (
        <Card sx={{ p: 2 }}>
          <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 2 }}>
            How They Heard About Event
          </Typography>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
            {summary.top_sources.map((source: any, idx: number) => (
              <Chip
                key={idx}
                label={`${source.source} (${source.count})`}
                variant="outlined"
              />
            ))}
          </Box>
        </Card>
      )}

      {/* Recent Comments */}
      {summary.recent_comments?.length > 0 && (
        <Card sx={{ p: 2 }}>
          <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 2 }}>
            Recent Feedback
          </Typography>
          <Stack spacing={1}>
            {summary.recent_comments.map((comment: any, idx: number) => (
              <Box key={idx} sx={{ pb: 1, borderBottom: '1px solid #eee' }}>
                <Box sx={{ display: 'flex', gap: 1, mb: 0.5 }}>
                  <Typography variant="caption">
                    {'⭐'.repeat(comment.rating)}
                  </Typography>
                </Box>
                {comment.what_liked && (
                  <Typography variant="caption" color="textSecondary">
                    <strong>Liked:</strong> {comment.what_liked}
                  </Typography>
                )}
                {comment.what_improve && (
                  <Typography variant="caption" color="textSecondary" display="block">
                    <strong>Improve:</strong> {comment.what_improve}
                  </Typography>
                )}
              </Box>
            ))}
          </Stack>
        </Card>
      )}
    </Stack>
  );
};

export default EventMarketingDashboard;
