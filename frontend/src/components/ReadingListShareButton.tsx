import React, { useState } from 'react';
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  TextField,
  Box,
  IconButton,
  Tooltip,
  Alert,
  CircularProgress,
  Stack,
} from '@mui/material';
import { SUCCESS_FEEDBACK_DURATION_MS } from '@/constants/timeouts';
import { Copy as CopyIcon, Share as ShareIcon } from 'lucide-react';
import { trackShare } from '@/api/share-service';

interface ReadingListShareButtonProps {
  listId: number;
  listName: string;
  isPublic: boolean;
  onShareTokenGenerated?: (token: string, url: string) => void;
}

export const ReadingListShareButton: React.FC<ReadingListShareButtonProps> = ({
  listId,
  listName,
  isPublic,
  onShareTokenGenerated,
}) => {
  const [openDialog, setOpenDialog] = useState(false);
  const [shareToken, setShareToken] = useState<string | null>(null);
  const [shareUrl, setShareUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const handleOpenDialog = () => {
    setOpenDialog(true);
    setError(null);
    setCopied(false);
  };

  const handleCloseDialog = () => {
    setOpenDialog(false);
  };

  const generateShareToken = async () => {
    if (!isPublic) {
      setError('This list must be public to generate a share token.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const response = await fetch(
        `/api/v1/lists/${listId}/share/generate-token`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(
          errorData.detail || 'Failed to generate share token'
        );
      }

      const data = await response.json();
      setShareToken(data.share_token);
      setShareUrl(data.share_url);

      // Callback for parent component
      if (onShareTokenGenerated) {
        onShareTokenGenerated(data.share_token, data.share_url);
      }
    } catch (_err) {
      const errorMessage =
        _err instanceof Error ? _err.message : 'Failed to generate share token';
      setError(errorMessage);
      console.error('Error generating share token:', _err);
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = async () => {
    if (!shareUrl) return;

    try {
      // Create full URL
      const fullUrl = `${window.location.origin}${shareUrl}`;

      await navigator.clipboard.writeText(fullUrl);
      setCopied(true);

      // Track the share event for analytics
      trackShare('reading_list', listId, 'copy_link').catch(() => {
        // Non-blocking — don't prevent sharing if tracking fails
      });

      // Reset copied indicator after feedback duration
      setTimeout(() => setCopied(false), SUCCESS_FEEDBACK_DURATION_MS);
    } catch (_err) {
      console.error('Failed to copy to clipboard:', _err);
      setError('Failed to copy to clipboard');
    }
  };

  // Disable button if list is not public
  const isDisabled = !isPublic;

  return (
    <>
      <Tooltip
        title={
          isDisabled
            ? 'Make the list public to enable sharing'
            : 'Generate a public share link'
        }
      >
        <span>
          <Button
            variant="outlined"
            size="small"
            startIcon={<ShareIcon size={18} />}
            onClick={handleOpenDialog}
            disabled={isDisabled}
          >
            Share
          </Button>
        </span>
      </Tooltip>

      <Dialog open={openDialog} onClose={handleCloseDialog} maxWidth="sm" fullWidth>
        <DialogTitle>Share Reading List: {listName}</DialogTitle>

        <DialogContent>
          <Stack spacing={3} sx={{ pt: 2 }}>
            {!isPublic && (
              <Alert severity="warning">
                This list is not public yet. Make it public to generate a share
                link.
              </Alert>
            )}

            {error && <Alert severity="error">{error}</Alert>}

            {shareToken && shareUrl ? (
              <Box>
                <Alert severity="success" sx={{ mb: 2 }}>
                  Share link generated successfully!
                </Alert>

                <TextField
                  fullWidth
                  label="Share URL"
                  value={`${window.location.origin}${shareUrl}`}
                  readOnly
                  multiline
                  maxRows={3}
                  variant="outlined"
                  InputProps={{
                    endAdornment: (
                      <Tooltip
                        title={copied ? 'Copied!' : 'Copy to clipboard'}
                      >
                        <IconButton
                          size="small"
                          onClick={copyToClipboard}
                          color={copied ? 'success' : 'default'}
                          edge="end"
                        >
                          <CopyIcon size={18} />
                        </IconButton>
                      </Tooltip>
                    ),
                  }}
                />

                <Box sx={{ mt: 2 }}>
                  <TextField
                    fullWidth
                    label="Share Token"
                    value={shareToken}
                    readOnly
                    variant="outlined"
                    size="small"
                    helperText="Share this token to give access to your reading list"
                  />
                </Box>

                <Alert severity="info" sx={{ mt: 2 }}>
                  Anyone with this link can view your public reading list and
                  its contents. They do not need to log in.
                </Alert>
              </Box>
            ) : (
              <Alert severity="info">
                Click "Generate Share Link" to create a public, shareable link
                for this reading list.
              </Alert>
            )}
          </Stack>
        </DialogContent>

        <DialogActions>
          <Button onClick={handleCloseDialog}>Close</Button>
          {!shareToken && (
            <Button
              onClick={generateShareToken}
              variant="contained"
              disabled={loading || isDisabled}
            >
              {loading ? (
                <>
                  <CircularProgress size={20} sx={{ mr: 1 }} />
                  Generating...
                </>
              ) : (
                'Generate Share Link'
              )}
            </Button>
          )}
        </DialogActions>
      </Dialog>
    </>
  );
};

export default ReadingListShareButton;
