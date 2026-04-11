import { useAuth } from '../../contexts/AuthContext'
import { Link } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import MinutesSection from '../../components/board/MinutesSection'
import { StaffLayout } from '../../components/staff/StaffLayout'

export default function BoardMinutesPage() {
  const { token, user } = useAuth()
  const userRole = user?.role || 'patron'

  return (
    <StaffLayout title="Board Minutes">
    <div className="min-h-screen bg-lsc-cream dark:bg-earth-900">
      <div className="max-w-6xl mx-auto px-4 py-8">
        <Link
          to="/board"
          className="inline-flex items-center gap-2 text-lsc-orange hover:text-lsc-orange/80 mb-6 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Board
        </Link>

        <MinutesSection token={token} userRole={userRole} />
      </div>
    </div>
  </StaffLayout>
  )
}
