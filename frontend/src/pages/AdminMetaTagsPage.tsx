import { useState, useEffect, useCallback } from "react"
import { useNavigate } from "react-router-dom"
import { useAuth } from "../contexts/AuthContext"
import { StaffLayout } from '../components/staff/StaffLayout'
import { API_BASE } from '@/api/types';
import {
  Tag,
  Search,
  RefreshCw,
  Loader2,
  Plus,
  Save,
  Edit2,
  Trash2,
  Globe,
  X,
  Code,
  FileText,
  Image,
} from "lucide-react"
import toast from "react-hot-toast"
import ConfirmDialog from "../components/ConfirmDialog"
import { useTranslation} from '@/i18n'

interface MetaTag {
  id: number
  page_path: string
  page_name: string
  title?: string
  description?: string
  keywords?: string
  og_title?: string
  og_description?: string
  og_image?: string
  twitter_card?: string
  canonical_url?: string
  robots?: string
  is_active: boolean
  created_at: string
  updated_at?: string
}

interface MetaTagFormData {
  page_path: string
  page_name: string
  title: string
  description: string
  keywords: string
  og_title: string
  og_description: string
  og_image: string
  twitter_card: string
  canonical_url: string
  robots: string
}

export default function AdminMetaTagsPage(): React.ReactElement {
  const { t } = useTranslation()
  const { user, token, isLoading: authLoading, isAuthenticated } = useAuth()
  const navigate = useNavigate()

  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [metaTags, setMetaTags] = useState<MetaTag[]>([])
  const [searchQuery, setSearchQuery] = useState("")
  const [showEditModal, setShowEditModal] = useState(false)
  const [editingTag, setEditingTag] = useState<MetaTag | null>(null)
  const [deleteConfirm, setDeleteConfirm] = useState<number | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const [formData, setFormData] = useState<MetaTagFormData>({
    page_path: "",
    page_name: "",
    title: "",
    description: "",
    keywords: "",
    og_title: "",
    og_description: "",
    og_image: "",
    twitter_card: "summary_large_image",
    canonical_url: "",
    robots: "index, follow",
  })

  useEffect(() => {
    if (!authLoading && (!user || !["admin", "super_admin"].includes(user.role))) {
      toast.error(t('toast.adminAPIStatus.adminAccessRequired'))
      navigate("/account")
    }
  }, [authLoading, isAuthenticated, user, navigate])

  const fetchMetaTags = useCallback(async () => {
    if (!token) return
    setIsLoading(true)
    try {
      const response = await fetch(`${API_BASE}/meta-tags`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!response.ok) throw new Error("Failed to fetch meta tags")
      const data = await response.json()
      setMetaTags(data.tags || [])
    } catch (_error: unknown) {
      toast.error(t('admin.adminMetaTags.failedToLoadMetaTags'))
    } finally {
      setIsLoading(false)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token])

  useEffect(() => {
    if (token && isAuthenticated) {
      fetchMetaTags()
    }
  }, [token, isAuthenticated, fetchMetaTags])

  const handleOpenCreate = () => {
    setEditingTag(null)
    setFormData({
      page_path: "",
      page_name: "",
      title: "",
      description: "",
      keywords: "",
      og_title: "",
      og_description: "",
      og_image: "",
      twitter_card: "summary_large_image",
      canonical_url: "",
      robots: "index, follow",
    })
    setShowEditModal(true)
  }

  const handleOpenEdit = (tag: MetaTag) => {
    setEditingTag(tag)
    setFormData({
      page_path: tag.page_path,
      page_name: tag.page_name,
      title: tag.title || "",
      description: tag.description || "",
      keywords: tag.keywords || "",
      og_title: tag.og_title || "",
      og_description: tag.og_description || "",
      og_image: tag.og_image || "",
      twitter_card: tag.twitter_card || "summary_large_image",
      canonical_url: tag.canonical_url || "",
      robots: tag.robots || "index, follow",
    })
    setShowEditModal(true)
  }

  const handleSave = async () => {
    if (!token || !formData.page_path || !formData.page_name) {
      toast.error(t('admin.adminMetaTags.pathAndNameAreRequired'))
      return
    }
    setIsSaving(true)
    try {
      const url = editingTag
        ? `${API_BASE}/meta-tags/${editingTag.id}`
        : `${API_BASE}/meta-tags`
      const method = editingTag ? "PUT" : "POST"

      const response = await fetch(url, {
        method,
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(formData),
      })
      if (!response.ok) throw new Error("Failed to save meta tag")
      toast.success(editingTag ? t('toast.adminMetaTags.metaTagUpdated') : t('toast.adminMetaTags.metaTagCreated'))
      setShowEditModal(false)
      fetchMetaTags()
    } catch (_error: unknown) {
      toast.error(t('admin.adminMetaTags.failedToSaveMetaTag'))
    } finally {
      setIsSaving(false)
    }
  }

  const handleDelete = async (tagId: number) => {
    if (!token) return
    setIsDeleting(true)
    try {
      const response = await fetch(`${API_BASE}/meta-tags/${tagId}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!response.ok) throw new Error("Failed to delete meta tag")
      toast.success(t('toast.adminMetaTags.metaTagDeleted'))
      fetchMetaTags()
    } catch (_error: unknown) {
      toast.error(t('admin.adminMetaTags.failedToDeleteMetaTag'))
    } finally {
      setIsDeleting(false)
      setDeleteConfirm(null)
    }
  }

  const filteredTags = metaTags.filter(
    (tag) =>
      tag.page_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      tag.page_path.toLowerCase().includes(searchQuery.toLowerCase())
  )

  if (authLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-orange" />
      </div>
    )
  }

  if (!user || !["admin", "super_admin"].includes(user.role)) {
    return <></>
  }

  return (
    <StaffLayout title={t('admin.adminMetaTags.metaTagsSeoSettings')}>
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
                Meta Tags / SEO Settings
              </h1>
              <p className="text-lsc-dark/70 dark:text-lsc-cream/80">
                Manage page meta tags for search engine optimization
              </p>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={fetchMetaTags}
                className="flex items-center gap-2 px-4 py-2 text-lsc-orange dark:text-lsc-orange-light hover:bg-lsc-cream dark:hover:bg-lsc-brown/20 rounded-xl transition-colors"
              >
                <RefreshCw className="w-4 h-4" />
                Refresh
              </button>
              <button
                onClick={handleOpenCreate}
                className="flex items-center gap-2 px-4 py-2 bg-lsc-orange text-white rounded-xl hover:bg-lsc-orange/90 transition-colors"
              >
                <Plus className="w-4 h-4" />
                Add Meta Tag
              </button>
            </div>
          </div>

          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-lsc-dark/50 dark:text-lsc-cream/70" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t('admin.adminMetaTags.searchByPageNameOr')}
              aria-label={t('admin.adminMetaTags.searchByPageNameOr2')}
              className="w-full pl-10 pr-4 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream"
            />
          </div>

          {/* Meta Tags List */}
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm overflow-hidden">
            {isLoading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-orange" />
              </div>
            ) : filteredTags.length === 0 ? (
              <div className="p-8 text-center">
                <Tag className="w-12 h-12 mx-auto text-lsc-dark/30 dark:text-lsc-cream/60 mb-4" />
                <h3 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
                  No Meta Tags Found
                </h3>
                <p className="text-lsc-dark/70 dark:text-lsc-cream/80">
                  {searchQuery ? "No meta tags match your search." : "Start by adding your first meta tag."}
                </p>
              </div>
            ) : (
              <div className="divide-y divide-lsc-border dark:divide-earth-700">
                {filteredTags.map((tag) => (
                  <div key={tag.id} className="p-4">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <Globe className="w-4 h-4 text-lsc-dark/50 dark:text-lsc-cream/70" />
                          <span className="font-medium text-lsc-dark dark:text-lsc-cream">
                            {tag.page_name}
                          </span>
                          <span className={`px-2 py-0.5 text-xs font-medium rounded-full ${
                            tag.is_active
                              ? "bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400"
                              : "bg-earth-100 dark:bg-earth-700 text-earth-600 dark:text-earth-300"
                          }`}>
                            {tag.is_active ? "Active" : "Inactive"}
                          </span>
                        </div>
                        <p className="text-sm text-lsc-dark/50 dark:text-lsc-cream/70 mb-2">
                          {tag.page_path}
                        </p>
                        {tag.title && (
                          <p className="text-sm text-lsc-dark dark:text-lsc-cream">
                            <span className="font-medium">Title:</span> {tag.title}
                          </p>
                        )}
                        {tag.description && (
                          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 line-clamp-2">
                            <span className="font-medium">Description:</span> {tag.description}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleOpenEdit(tag)}
                          className="p-2 text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-lsc-cream dark:hover:bg-lsc-brown/30 rounded-lg"
                          title="Edit"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => setDeleteConfirm(tag.id)}
                          className="p-2 text-red-600 dark:text-red-400 hover:bg-red-50 dark:bg-red-900/20 dark:hover:bg-red-900/20 rounded-lg"
                          title="Delete"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

      {/* Edit/Create Modal */}
      {showEditModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-lg max-w-2xl w-full max-h-[90vh] overflow-auto">
            <div className="p-4 border-b border-lsc-border dark:border-earth-700 flex items-center justify-between">
              <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream">
                {editingTag ? "Edit Meta Tag" : "Add Meta Tag"}
              </h3>
              <button
                onClick={() => setShowEditModal(false)}
                className="p-1 text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark dark:hover:text-lsc-cream"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 space-y-4">
              {/* Basic Info */}
              <div className="space-y-4">
                <h4 className="font-medium text-lsc-dark dark:text-lsc-cream flex items-center gap-2">
                  <FileText className="w-4 h-4" />
                  Basic Information
                </h4>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                      Page Path <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={formData.page_path}
                      onChange={(e) => setFormData({ ...formData, page_path: e.target.value })}
                      placeholder={t('placeholder.adminMetaTags.catalog')}
                      className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                      Page Name <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={formData.page_name}
                      onChange={(e) => setFormData({ ...formData, page_name: e.target.value })}
                      placeholder={t('placeholder.adminMetaTags.catalog1')}
                      className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                    Title
                  </label>
                  <input
                    type="text"
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    placeholder={t('admin.adminMetaTags.pageTitleLibraryName')}
                    className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                    Description
                  </label>
                  <textarea
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    rows={2}
                    placeholder={t('admin.adminMetaTags.aBriefDescriptionOfThis')}
                    className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                    Keywords
                  </label>
                  <input
                    type="text"
                    value={formData.keywords}
                    onChange={(e) => setFormData({ ...formData, keywords: e.target.value })}
                    placeholder={t('placeholder.adminMetaTags.libraryBooksCatalog')}
                    className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream"
                  />
                </div>
              </div>

              {/* Open Graph */}
              <div className="space-y-4 pt-4 border-t border-lsc-border dark:border-earth-700">
                <h4 className="font-medium text-lsc-dark dark:text-lsc-cream flex items-center gap-2">
                  <Image className="w-4 h-4" />
                  Open Graph (Social Media)
                </h4>
                <div>
                  <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                    OG Title
                  </label>
                  <input
                    type="text"
                    value={formData.og_title}
                    onChange={(e) => setFormData({ ...formData, og_title: e.target.value })}
                    placeholder={t('admin.adminMetaTags.titleForSocialMediaShares')}
                    className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                    OG Description
                  </label>
                  <textarea
                    value={formData.og_description}
                    onChange={(e) => setFormData({ ...formData, og_description: e.target.value })}
                    rows={2}
                    placeholder={t('admin.adminMetaTags.descriptionForSocialMediaShares')}
                    className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                    OG Image URL
                  </label>
                  <input
                    type="url"
                    value={formData.og_image}
                    onChange={(e) => setFormData({ ...formData, og_image: e.target.value })}
                    placeholder={t('placeholder.indie.httpsexamplecomimagejpg')}
                    className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                    Twitter Card Type
                  </label>
                  <select
                    value={formData.twitter_card}
                    onChange={(e) => setFormData({ ...formData, twitter_card: e.target.value })}
                    className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream"
                  >
                    <option value="summary">Summary</option>
                    <option value="summary_large_image">Summary Large Image</option>
                    <option value="app">App</option>
                    <option value="player">Player</option>
                  </select>
                </div>
              </div>

              {/* Advanced */}
              <div className="space-y-4 pt-4 border-t border-lsc-border dark:border-earth-700">
                <h4 className="font-medium text-lsc-dark dark:text-lsc-cream flex items-center gap-2">
                  <Code className="w-4 h-4" />
                  Advanced Settings
                </h4>
                <div>
                  <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                    Canonical URL
                  </label>
                  <input
                    type="url"
                    value={formData.canonical_url}
                    onChange={(e) => setFormData({ ...formData, canonical_url: e.target.value })}
                    placeholder={t('placeholder.adminMetaTags.httpsexamplecompage')}
                    className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                    Robots Directive
                  </label>
                  <select
                    value={formData.robots}
                    onChange={(e) => setFormData({ ...formData, robots: e.target.value })}
                    className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream"
                  >
                    <option value="index, follow">index, follow</option>
                    <option value="noindex, follow">noindex, follow</option>
                    <option value="index, nofollow">index, nofollow</option>
                    <option value="noindex, nofollow">noindex, nofollow</option>
                  </select>
                </div>
              </div>
            </div>
            <div className="p-4 border-t border-lsc-border dark:border-earth-700 flex justify-end gap-3">
              <button
                onClick={() => setShowEditModal(false)}
                className="px-4 py-2 text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-lsc-cream dark:hover:bg-lsc-brown/30 rounded-lg"
              >
                Cancel
              </button>
              <button
                onClick={handleSave}
                disabled={isSaving}
                className="flex items-center gap-2 px-4 py-2 bg-lsc-orange text-white rounded-lg hover:bg-lsc-orange/90 disabled:opacity-50"
              >
                {isSaving ? <Loader2 className="w-4 h-4 motion-safe:animate-spin" /> : <Save className="w-4 h-4" />}
                {editingTag ? "Update" : "Create"}
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        isOpen={deleteConfirm !== null}
        title={t('admin.adminMetaTags.deleteThisMetaTag')}
        message="This will permanently remove this meta tag configuration. This action cannot be undone."
        confirmText="Yes, delete it"
        cancelText="Keep it"
        confirmVariant="danger"
        onConfirm={() => { if (deleteConfirm !== null) handleDelete(deleteConfirm) }}
        onCancel={() => setDeleteConfirm(null)}
        loading={isDeleting}
      />
      </div>
    </StaffLayout>
  )
}