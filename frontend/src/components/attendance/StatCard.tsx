import { AdminShell } from '../shells/AdminShell'

export function StatCard({ label, value }: { label: string; value: string | number }) {
  return (

    <AdminShell title="Attendance Tracking">    <div className="text-center">
      <p className="text-xs text-gray-500 dark:text-gray-400">{label}</p>
      <p className="text-xl font-bold text-gray-900 dark:text-white">{value}</p>
    </div>
  </AdminShell>
  )
}
