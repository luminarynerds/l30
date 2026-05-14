/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import * as Sentry from "@/lib/sentry-lazy"
import { useEffect, useState } from "react"
import toast from "react-hot-toast"
import { Plus, Edit, Trash2, Loader2, ExternalLink, BookOpen, Star } from "lucide-react"
import api from "../api/api"
import ConfirmDialog from "../components/ConfirmDialog"
import { AdminShell } from "../components/shells"

interface ExternalResource {
  id: number
  title: string
  description: string | null
  source_url: string
  provider: string
  resource_type: string
  difficulty: string
  topics: string[]
  access_level: string
  estimated_minutes: number | null
  source_organization: string | null
  is_featured: boolean
}

function ResourceForm({
  resource,
  onSave,
  onCancel,
}: {
  resource?: ExternalResource
  onSave: (data: Partial<ExternalResource>) => Promise<void>
  onCancel: () => void
}) {
  const [title, setTitle] = useState(resource?.title || "")
  const [description, setDescription] = useState(resource?.description || "")
  const [sourceUrl, setSourceUrl] = useState(resource?.source_url || "")
  const [provider, setProvider] = useState(resource?.provider || "")
  const [resourceType, setResourceType] = useState(resource?.resource_type || "course")
  const [difficulty, setDifficulty] = useState(resource?.difficulty || "beginner")
  const [topics, setTopics] = useState(resource?.topics?.join(", ") || "")
  const [estimatedMinutes, setEstimatedMinutes] = useState(resource?.estimated_minutes?.toString() || "")
  const [sourceOrganization, setSourceOrganization] = useState(resource?.source_organization || "")
  const [saving, setSaving] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      await onSave({
        title,
        description: description || null,
        source_url: sourceUrl,
        provider,
        resource_type: resourceType,
        difficulty,
        topics: topics.split(",").map(t => t.trim()).filter(Boolean),
        estimated_minutes: estimatedMinutes ? parseInt(estimatedMinutes) : null,
        source_organization: sourceOrganization || null,
      })
    } finally {
      setSaving(false)
    }
  }

  const inputClass = "w-full px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-rose focus:border-transparent"
  const labelClass = "block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1"

  return (
    <form onSubmit={handleSubmit} className="bg-lsc-white dark:bg-earth-800 border border-lsc-border dark:border-earth-700 rounded-lg p-6 mb-6 space-y-4">
      <h3 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream">
        {resource ? "Edit Resource" : "Add Resource"}
      </h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className={labelClass}>Title *</label>
          <input type="text" value={title} onChange={e => setTitle(e.target.value)} required className={inputClass} />
        </div>
        <div>
          <label className={labelClass}>URL *</label>
          <input type="url" value={sourceUrl} onChange={e => setSourceUrl(e.target.value)} required className={inputClass} />
        </div>
        <div>
          <label className={labelClass}>Provider *</label>
          <input type="text" value={provider} onChange={e => setProvider(e.target.value)} required className={inputClass} placeholder="e.g. Khan Academy" />
        </div>
        <div>
          <label className={labelClass}>Organization</label>
          <input type="text" value={sourceOrganization} onChange={e => setSourceOrganization(e.target.value)} className={inputClass} />
        </div>
        <div>
          <label className={labelClass}>Type</label>
          <select value={resourceType} onChange={e => setResourceType(e.target.value)} className={inputClass}>
            <option value="course">Course</option>
            <option value="toolkit">Toolkit</option>
            <option value="article">Article</option>
            <option value="playbook">Playbook</option>
          </select>
        </div>
        <div>
          <label className={labelClass}>Difficulty</label>
          <select value={difficulty} onChange={e => setDifficulty(e.target.value)} className={inputClass}>
            <option value="beginner">Beginner</option>
            <option value="intermediate">Intermediate</option>
            <option value="advanced">Advanced</option>
          </select>
        </div>
        <div>
          <label className={labelClass}>Estimated Minutes</label>
          <input type="number" value={estimatedMinutes} onChange={e => setEstimatedMinutes(e.target.value)} className={inputClass} min="1" />
        </div>
        <div>
          <label className={labelClass}>Topics (comma-separated)</label>
          <input type="text" value={topics} onChange={e => setTopics(e.target.value)} className={inputClass} placeholder="e.g. Math, algebra, geometry" />
        </div>
      </div>
      <div>
        <label className={labelClass}>Description</label>
        <textarea value={description} onChange={e => setDescription(e.target.value)} rows={2} className={inputClass} />
      </div>
      <div className="flex gap-2 justify-end">
        <button type="button" onClick={onCancel} className="px-4 py-2 rounded-lg border border-lsc-border dark:border-earth-700 text-lsc-dark dark:text-lsc-cream hover:bg-lsc-cream dark:hover:bg-earth-700">
          Cancel
        </button>
        <button type="submit" disabled={saving} className="px-4 py-2 rounded-lg bg-lsc-rose text-white hover:bg-lsc-rose/90 disabled:opacity-50 flex items-center gap-2">
          {saving && <Loader2 className="w-4 h-4 motion-safe:animate-spin" />}
          {resource ? "Save Changes" : "Add Resource"}
        </button>
      </div>
    </form>
  )
}

export default function AdminExternalResourcesPage() {
  const [resources, setResources] = useState<ExternalResource[]>([])
  const [loading, setLoading] = useState(true)
  const [deleteConfirm, setDeleteConfirm] = useState<{ id: number; title: string } | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [editingResource, setEditingResource] = useState<ExternalResource | null>(null)

  useEffect(() => {
    fetchResources()
  }, [])

  const fetchResources = async () => {
    try {
      setLoading(true)
      const response = await api.get("/learning/external-resources?limit=100")
      setResources(response.data || response)
    } catch (_err) {
      Sentry.captureException(_err instanceof Error ? _err : new Error(String(_err)))
    } finally {
      setLoading(false)
    }
  }

  const handleCreate = async (data: Partial<ExternalResource>) => {
    try {
      await api.post("/learning/external-resources", data)
      toast.success("Resource added")
      setShowForm(false)
      fetchResources()
    } catch (err: unknown) {
      const errorMessage = err && typeof err === "object" && "response" in err
        ? (err as { response?: { data?: { detail?: string } } }).response?.data?.detail
        : undefined
      toast.error(errorMessage || "Failed to add resource")
    }
  }

  const handleUpdate = async (data: Partial<ExternalResource>) => {
    if (!editingResource) return
    try {
      await api.patch(`/learning/external-resources/${editingResource.id}`, data)
      toast.success("Resource updated")
      setEditingResource(null)
      fetchResources()
    } catch (err: unknown) {
      const errorMessage = err && typeof err === "object" && "response" in err
        ? (err as { response?: { data?: { detail?: string } } }).response?.data?.detail
        : undefined
      toast.error(errorMessage || "Failed to update resource")
    }
  }

  const handleDelete = async (id: number) => {
    try {
      await api.delete(`/learning/external-resources/${id}`)
      setDeleteConfirm(null)
      toast.success("Resource deleted")
      fetchResources()
    } catch (err: unknown) {
      const errorMessage = err && typeof err === "object" && "response" in err
        ? (err as { response?: { data?: { detail?: string } } }).response?.data?.detail
        : undefined
      toast.error(errorMessage || "Failed to delete resource")
    }
  }

  const toggleFeatured = async (resource: ExternalResource) => {
    try {
      await api.patch(`/learning/external-resources/${resource.id}`, { is_featured: !resource.is_featured })
      toast.success(resource.is_featured ? "Removed from featured" : "Marked as featured")
      fetchResources()
    } catch {
      toast.error("Failed to update")
    }
  }

  return (
    <AdminShell
      title="Manage External Resources"
      subtitle="Learning resources linked from the Youth Homework Help page"
      icon={<BookOpen className="w-8 h-8" />}
      actions={
        !showForm && !editingResource ? (
          <button
            onClick={() => setShowForm(true)}
            className="bg-lsc-rose text-white px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-lsc-rose/90"
          >
            <Plus className="w-5 h-5" />
            Add Resource
          </button>
        ) : undefined
      }
    >
      {showForm && (
        <ResourceForm onSave={handleCreate} onCancel={() => setShowForm(false)} />
      )}
      {editingResource && (
        <ResourceForm resource={editingResource} onSave={handleUpdate} onCancel={() => setEditingResource(null)} />
      )}

      {loading ? (
        <div className="text-center py-12">
          <Loader2 className="w-8 h-8 motion-safe:animate-spin mx-auto text-lsc-rose" />
        </div>
      ) : resources.length === 0 ? (
        <div className="text-center py-12 text-lsc-dark/70 dark:text-lsc-cream/70">No external resources yet. Add one to get started.</div>
      ) : (
        <div className="bg-lsc-white dark:bg-earth-800 shadow-md rounded-lg overflow-hidden border border-lsc-border dark:border-earth-700">
          <table className="min-w-full divide-y divide-lsc-border dark:divide-earth-700">
            <thead className="bg-lsc-cream dark:bg-earth-700">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/70 uppercase">Title</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/70 uppercase">Provider</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/70 uppercase">Difficulty</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/70 uppercase">Topics</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/70 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-lsc-white dark:bg-earth-800 divide-y divide-lsc-border dark:divide-earth-700">
              {resources.map((resource) => (
                <tr key={resource.id}>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">{resource.title}</span>
                      {resource.is_featured && <Star className="w-4 h-4 text-status-warning-500 fill-status-warning-500" />}
                    </div>
                    {resource.description && (
                      <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/60 mt-0.5 line-clamp-1">{resource.description}</p>
                    )}
                  </td>
                  <td className="px-6 py-4 text-sm text-lsc-dark/70 dark:text-lsc-cream/70">{resource.provider}</td>
                  <td className="px-6 py-4">
                    <span className={`text-xs px-2 py-0.5 rounded-full ${
                      resource.difficulty === "beginner" ? "bg-status-success-100 text-status-success-700 dark:bg-status-success-900/30 dark:text-status-success-400" :
                      resource.difficulty === "intermediate" ? "bg-status-warning-100 text-status-warning-700 dark:bg-status-warning-900/30 dark:text-status-warning-400" :
                      "bg-status-danger-100 text-status-danger-700 dark:bg-status-danger-900/30 dark:text-status-danger-400"
                    }`}>
                      {resource.difficulty}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex flex-wrap gap-1">
                      {resource.topics.slice(0, 3).map(topic => (
                        <span key={topic} className="text-xs px-1.5 py-0.5 rounded bg-lsc-cream dark:bg-earth-700 text-lsc-dark/70 dark:text-lsc-cream/70">{topic}</span>
                      ))}
                      {resource.topics.length > 3 && (
                        <span className="text-xs text-lsc-dark/70 dark:text-lsc-cream/50">+{resource.topics.length - 3}</span>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex items-center justify-end gap-1">
                      <a
                        href={resource.source_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-2 rounded-lg hover:bg-lsc-cream dark:hover:bg-earth-700 text-lsc-dark/70 dark:text-lsc-cream/50 hover:text-lsc-rose"
                        title="Open URL"
                      >
                        <ExternalLink className="w-4 h-4" />
                      </a>
                      <button
                        onClick={() => toggleFeatured(resource)}
                        className={`p-2 rounded-lg hover:bg-lsc-cream dark:hover:bg-earth-700 ${resource.is_featured ? "text-status-warning-500" : "text-lsc-dark/70 dark:text-lsc-cream/50"} hover:text-status-warning-500`}
                        title={resource.is_featured ? "Remove from featured" : "Mark as featured"}
                      >
                        <Star className="w-4 h-4" fill={resource.is_featured ? "currentColor" : "none"} />
                      </button>
                      <button
                        onClick={() => { setEditingResource(resource); setShowForm(false) }}
                        className="p-2 rounded-lg hover:bg-lsc-cream dark:hover:bg-earth-700 text-lsc-dark/70 dark:text-lsc-cream/50 hover:text-lsc-rose"
                        title="Edit"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => setDeleteConfirm({ id: resource.id, title: resource.title })}
                        className="p-2 rounded-lg hover:bg-status-danger-50 dark:hover:bg-status-danger-900/20 text-lsc-dark/70 dark:text-lsc-cream/50 hover:text-status-danger-600"
                        title="Delete"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <ConfirmDialog
        isOpen={!!deleteConfirm}
        title="Delete Resource"
        message={`Are you sure you want to delete "${deleteConfirm?.title}"? This cannot be undone.`}
        onConfirm={() => { if (deleteConfirm) handleDelete(deleteConfirm.id) }}
        onCancel={() => setDeleteConfirm(null)}
      />
    </AdminShell>
  )
}
