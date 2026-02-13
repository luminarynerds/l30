import { MessageSquare } from "lucide-react"

interface PatronCommunicationTabProps {
  patronId: number
}

export function PatronCommunicationTab({ patronId }: PatronCommunicationTabProps) {
  return (
    <div className="space-y-6">
      <div className="text-center py-12 text-lsc-dark/70 dark:text-lsc-cream/70">
        <MessageSquare className="w-12 h-12 mx-auto mb-3 opacity-50" />
        <p>Communication features coming soon</p>
        <p className="text-sm mt-2">Patron ID: {patronId}</p>
      </div>
    </div>
  )
}
