import { useAuth } from '../../contexts/AuthContext'
import { Link } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import DocumentsSection from '../../components/board/DocumentsSection'

export default function BoardDocumentsPage() {
  const { token, user } = useAuth()
  const userRole = user?.role || 'PATRON'

  return (
    <div className="min-h-screen bg-brand-cream dark:bg-earth-900">
      <div className="max-w-6xl mx-auto px-4 py-8">
        <Link
          to="/board"
          className="inline-flex items-center gap-2 text-brand-accent hover:text-brand-accent/80 mb-6 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Board
        </Link>

        <DocumentsSection token={token} userRole={userRole} />
      </div>
    </div>
  )
}
