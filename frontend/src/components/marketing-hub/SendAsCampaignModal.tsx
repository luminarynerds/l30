import { Modal } from '@/components/ui/Modal'
import type { SavedContent } from '@/api/marketing-hub-api'

export interface SendAsCampaignModalProps {
  savedContent: SavedContent | null
  token: string
  onClose: () => void
}

// Placeholder — to be replaced with full campaign-prefill flow.
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function SendAsCampaignModal({ savedContent, token: _token, onClose }: SendAsCampaignModalProps): React.ReactElement | null {
  if (!savedContent) return null
  return (
    <Modal isOpen={!!savedContent} onClose={onClose} title="Send as campaign" size="lg">
      <p className="text-lsc-dark/70 dark:text-lsc-cream/70">
        Coming soon — this will create a draft campaign prefilled with this content.
      </p>
    </Modal>
  )
}
