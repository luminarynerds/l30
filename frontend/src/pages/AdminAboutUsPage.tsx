import { useState } from "react"
import { useAuth } from "../contexts/AuthContext"
import { Cookie, Cat } from "lucide-react"
import toast from "react-hot-toast"
import { API_BASE } from '@/api/types'
import { useTranslation } from '@/i18n'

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
      const res = await fetch(`${import.meta.env.VITE_API_BASE || "${API_BASE}"}/community/admin/cookie`, {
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
      toast.error(_err instanceof Error ? _err.message : "Error setting cookie")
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
      const res = await fetch(`${import.meta.env.VITE_API_BASE || "${API_BASE}"}/community/ernie`, {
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
      toast.success("Ernie sighting reported!")
      setErnieForm({ location: "", activity: "" })
    } catch (_err) {
      toast.error(_err instanceof Error ? _err.message : "Error reporting sighting")
    } finally {
      setIsLoading(false)
    }
  }

  if (!user || !["STAFF", "ADMIN", "SUPER_ADMIN"].includes(user.role)) {
    return <div className="p-8 text-brand-dark/70 dark:text-brand-cream/70">This page is available to authorized staff. If you need access, please contact your administrator.</div>
  }

  return (
    <div className="max-w-2xl mx-auto p-8">
      <h1 className="text-3xl font-bold text-brand-dark dark:text-brand-cream mb-2">Manage About Us</h1>
      <p className="text-brand-dark/70 dark:text-brand-cream/80 mb-8">{t('admin.adminAboutUs.updateCookiesErnieSightingsAnd')}</p>

      {/* Tabs */}
      <div className="flex gap-4 mb-8 border-b border-earth-200 dark:border-earth-700">
        <button
          onClick={() => setActiveTab("cookie")}
          className={`pb-4 px-4 font-semibold flex items-center gap-2 border-b-2 transition-colors ${
            activeTab === "cookie"
              ? "text-brand-accent border-brand-accent"
              : "text-brand-dark/70 dark:text-brand-cream/70 border-transparent"
          }`}
        >
          <Cookie className="w-5 h-5" />
          Cookie of Week
        </button>
        <button
          onClick={() => setActiveTab("ernie")}
          className={`pb-4 px-4 font-semibold flex items-center gap-2 border-b-2 transition-colors ${
            activeTab === "ernie"
              ? "text-brand-accent border-brand-accent"
              : "text-brand-dark/70 dark:text-brand-cream/70 border-transparent"
          }`}
        >
          <Cat className="w-5 h-5" />
          Report Ernie
        </button>
      </div>

      {/* Cookie Form */}
      {activeTab === "cookie" && (
        <div className="bg-brand-cream dark:bg-brand-dark/20 rounded-xl p-6 border border-earth-200 dark:border-earth-700">
          <h2 className="text-xl font-semibold text-brand-dark dark:text-brand-cream mb-4">{t('admin.adminAboutUs.setCookieOfTheWeek')}</h2>
          <form onSubmit={handleSetCookie} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-2">
                Cookie Flavor *
              </label>
              <input
                type="text"
                value={cookieForm.flavor}
                onChange={(e) => setCookieForm({ ...cookieForm, flavor: e.target.value })}
                placeholder="e.g., Double Chocolate Chip"
                className="w-full px-4 py-2 rounded-lg border border-earth-200 dark:border-earth-700 bg-white dark:bg-earth-900 text-brand-dark dark:text-brand-cream"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-2">
                Description
              </label>
              <textarea
                value={cookieForm.description}
                onChange={(e) => setCookieForm({ ...cookieForm, description: e.target.value })}
                placeholder="Describe the cookie..."
                rows={3}
                className="w-full px-4 py-2 rounded-lg border border-earth-200 dark:border-earth-700 bg-white dark:bg-earth-900 text-brand-dark dark:text-brand-cream"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-2">
                Recipe URL
              </label>
              <input
                type="url"
                value={cookieForm.recipe_url}
                onChange={(e) => setCookieForm({ ...cookieForm, recipe_url: e.target.value })}
                placeholder="https://..."
                className="w-full px-4 py-2 rounded-lg border border-earth-200 dark:border-earth-700 bg-white dark:bg-earth-900 text-brand-dark dark:text-brand-cream"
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
              <label htmlFor="classic" className="text-sm font-medium text-brand-dark dark:text-brand-cream">
                Classic Recipe
              </label>
            </div>
            <button
              type="submit"
              disabled={isLoading}
              className="w-full bg-brand-accent hover:bg-brand-accent800 text-white font-semibold py-2 rounded-lg transition-colors disabled:opacity-50"
            >
              {isLoading ? "Updating..." : "Set Cookie"}
            </button>
          </form>
        </div>
      )}

      {/* Ernie Form */}
      {activeTab === "ernie" && (
        <div className="bg-brand-cream dark:bg-brand-dark/20 rounded-xl p-6 border border-earth-200 dark:border-earth-700">
          <h2 className="text-xl font-semibold text-brand-dark dark:text-brand-cream mb-4">Report Ernie Sighting</h2>
          <form onSubmit={handleReportErnie} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-2">
                Location *
              </label>
              <input
                type="text"
                value={ernieForm.location}
                onChange={(e) => setErnieForm({ ...ernieForm, location: e.target.value })}
                placeholder="e.g., Main Branch - Children's Area"
                className="w-full px-4 py-2 rounded-lg border border-earth-200 dark:border-earth-700 bg-white dark:bg-earth-900 text-brand-dark dark:text-brand-cream"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-2">
                What was Ernie doing? *
              </label>
              <textarea
                value={ernieForm.activity}
                onChange={(e) => setErnieForm({ ...ernieForm, activity: e.target.value })}
                placeholder="Describe the activity..."
                rows={3}
                className="w-full px-4 py-2 rounded-lg border border-earth-200 dark:border-earth-700 bg-white dark:bg-earth-900 text-brand-dark dark:text-brand-cream"
              />
            </div>
            <button
              type="submit"
              disabled={isLoading}
              className="w-full bg-brand-accent hover:bg-brand-accent800 text-white font-semibold py-2 rounded-lg transition-colors disabled:opacity-50"
            >
              {isLoading ? "Reporting..." : "Report Sighting"}
            </button>
          </form>
        </div>
      )}
    </div>
  )
}