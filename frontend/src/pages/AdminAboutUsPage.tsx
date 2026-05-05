import { Info } from "lucide-react"
import { AdminShell } from '../components/shells'

export default function AdminAboutUsPage() {
  return (
    <AdminShell
      title="Manage About Us"
      subtitle="Manage public-facing About Us content"
      icon={<Info className="w-7 h-7 text-lsc-orange" />}
      maxWidth="max-w-2xl"
    >
      <div className="bg-lsc-cream dark:bg-lsc-dark/20 rounded-xl p-6 border border-lsc-border dark:border-earth-700">
        <h2 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-4">
          About Us Content
        </h2>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/70">
          Staff bios can be managed from the Community Features section.
        </p>
      </div>
    </AdminShell>
  )
}
