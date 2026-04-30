import { useState } from "react"
import { useAuth } from "../contexts/AuthContext"
import { Cookie, Cat, Info } from "lucide-react"
import toast from "react-hot-toast"
import { useTranslation} from '@/i18n'
import { AdminShell } from '../components/shells'

interface CookieForm {
  flavor: string
  description: string
  recipe_url: string
  is_classic_recipe: boolean
}

interface ErnieForm {
  location: string
  activity: string
}

export default function AdminAboutUsPage() {
  const { t } = useTranslation()
  const { user, token } = useAuth()
  const [activeTab, setActiveTab] = useState<"cookie" | "ernie">("cookie")
  const [isLoading, setIsLoading] = useState(false)

  const [cookieForm, setCookieForm] = useState<CookieForm>({
    flavor: "",
    description: "",
    recipe_url: "",
    is_classic_recipe: false,
  })

  const [ernieForm, setErnieForm] = useState<ErnieForm>({
    location: "",
    activity: "",
  })

  const handleSetCookie = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!token || !cookieForm.flavor.trim()) {
      toast.error(t('admin.adminAboutUs.pleaseFillInRequiredFields'))
      return
    }

    setIsLoading(true)
    try {
      const res = await fetch(`${import.meta.env.VITE_API_BASE || '/api/v1'}/community/admin/cookie`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`,
        },
        body: JSON.stringify({
          flavor: cookieForm.flavor,
          description: cookieForm.description || undefined,
          recipe_url: cookieForm.recipe_url || undefined,
          is_classic_recipe: cookieForm.is_classic_recipe,
        }),
      })

      if (!res.ok) throw new Error("Failed to set cookie")
      toast.success(t('admin.adminAboutUs.cookieOfTheWeekUpdated'))
      setCookieForm({ flavor: "", description: "", recipe_url: "", is_classic_recipe: false })
    } catch (_err) {
      toast.error(_err instanceof Error ? _err.message : t('toast.adminAboutUs.errorSettingCookie'))
    } finally {
      setIsLoading(false)
    }
  }

  const handleReportErnie = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!token || !ernieForm.location.trim() || !ernieForm.activity.trim()) {
      toast.error(t('admin.adminAboutUs.pleaseFillInAllFields'))
      return
    }

    setIsLoading(true)
    try {
      const res = await fetch(`${import.meta.env.VITE_API_BASE || '/api/v1'}/community/ernie`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`,
        },
        body: JSON.stringify({
          location: ernieForm.location,
          activity: ernieForm.activity,
        }),
      })

      if (!res.ok) throw new Error("Failed to report sighting")
      toast.success(t('toast.adminAboutUs.ernieSightingReported'))
      setErnieForm({ location: "", activity: "" })
    } catch (_err) {
      toast.error(_err instanceof Error ? _err.message : t('toast.adminAboutUs.errorReportingSighting'))
    } finally {
      setIsLoading(false)
    }
  }

  if (!user || !["staff", "admin", "super_admin"].includes(user.role)) {
    return <div className="p-8 text-lsc-dark/70 dark:text-lsc-cream/70">This page is available to authorized staff. If you need access, please contact your administrator.</div>
  }

  return (
    <AdminShell
      title="Manage About Us"
      subtitle={t('admin.adminAboutUs.updateCookiesErnieSightingsAnd')}
      icon={<Info className="w-7 h-7 text-lsc-orange" />}
      maxWidth="max-w-2xl"
    >
      {/* Tabs */}
      <div className="flex gap-4 mb-8 border-b border-lsc-border dark:border-earth-700">
        <button
          onClick={() => setActiveTab("cookie")}
          className={`pb-4 px-4 font-semibold flex items-center gap-2 border-b-2 transition-colors ${
            activeTab === "cookie"
              ? "text-lsc-orange border-lsc-orange"
              : "text-lsc-dark/70 dark:text-lsc-cream/70 border-transparent"
          }`}
        >
          <Cookie className="w-5 h-5" />
          Cookie of Week
        </button>
        <button
          onClick={() => setActiveTab("ernie")}
          className={`pb-4 px-4 font-semibold flex items-center gap-2 border-b-2 transition-colors ${
            activeTab === "ernie"
              ? "text-lsc-orange border-lsc-orange"
              : "text-lsc-dark/70 dark:text-lsc-cream/70 border-transparent"
          }`}
        >
          <Cat className="w-5 h-5" />
          Report Ernie
        </button>
      </div>

      {/* Cookie Form */}
      {activeTab === "cookie" && (
        <div className="bg-lsc-cream dark:bg-lsc-dark/20 rounded-xl p-6 border border-lsc-border dark:border-earth-700">
          <h2 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-4">{t('admin.adminAboutUs.setCookieOfTheWeek')}</h2>
          <form onSubmit={handleSetCookie} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-2">
                Cookie Flavor *
              </label>
              <input
                type="text"
                value={cookieForm.flavor}
                onChange={(e) => setCookieForm({ ...cookieForm, flavor: e.target.value })}
                placeholder={t('placeholder.adminAboutUs.egDoubleChocolateChip')}
                className="w-full px-4 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-2">
                Description
              </label>
              <textarea
                value={cookieForm.description}
                onChange={(e) => setCookieForm({ ...cookieForm, description: e.target.value })}
                placeholder={t('placeholder.adminAboutUs.describeTheCookie')}
                rows={3}
                className="w-full px-4 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-2">
                Recipe URL
              </label>
              <input
                type="url"
                value={cookieForm.recipe_url}
                onChange={(e) => setCookieForm({ ...cookieForm, recipe_url: e.target.value })}
                placeholder={t('placeholder.admin.https1')}
                className="w-full px-4 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream"
              />
            </div>
            <div className="flex items-center gap-3">
              <input
                type="checkbox"
                id="classic"
                checked={cookieForm.is_classic_recipe}
                onChange={(e) => setCookieForm({ ...cookieForm, is_classic_recipe: e.target.checked })}
                className="w-4 h-4 rounded"
              />
              <label htmlFor="classic" className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">
                Classic Recipe
              </label>
            </div>
            <button
              type="submit"
              disabled={isLoading}
              className="w-full bg-lsc-orange hover:bg-lsc-orange/80 text-white font-semibold py-2 rounded-lg transition-colors disabled:opacity-50"
            >
              {isLoading ? "Updating..." : "Set Cookie"}
            </button>
          </form>
        </div>
      )}

      {/* Ernie Form */}
      {activeTab === "ernie" && (
        <div className="bg-lsc-cream dark:bg-lsc-dark/20 rounded-xl p-6 border border-lsc-border dark:border-earth-700">
          <h2 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-4">Report Ernie Sighting</h2>
          <form onSubmit={handleReportErnie} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-2">
                Location *
              </label>
              <input
                type="text"
                value={ernieForm.location}
                onChange={(e) => setErnieForm({ ...ernieForm, location: e.target.value })}
                placeholder={t('placeholder.adminAboutUs.egMainBranchChildrens')}
                className="w-full px-4 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-2">
                What was Ernie doing? *
              </label>
              <textarea
                value={ernieForm.activity}
                onChange={(e) => setErnieForm({ ...ernieForm, activity: e.target.value })}
                placeholder={t('placeholder.adminAboutUs.describeTheActivity')}
                rows={3}
                className="w-full px-4 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream"
              />
            </div>
            <button
              type="submit"
              disabled={isLoading}
              className="w-full bg-lsc-orange hover:bg-lsc-orange/80 text-white font-semibold py-2 rounded-lg transition-colors disabled:opacity-50"
            >
              {isLoading ? "Reporting..." : "Report Sighting"}
            </button>
          </form>
        </div>
      )}
    </AdminShell>
  )
}