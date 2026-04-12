import { useState, useEffect, useCallback } from "react"
import { useNavigate } from "react-router-dom"
import { useAuth } from "../contexts/AuthContext"
import { StaffLayout } from '../components/staff/StaffLayout'
import {
  listTags,
  createTag,
  updateTag,
  deleteTag,
  listGroups,
  createGroup,
  updateGroup,
  deleteGroup,
  getGroupDetail,
  getGroupStats,
  sendGroupMessage,
  exportGroupMembers,
  getTagColorClasses,
  TAG_COLORS,
  Tag,
  PatronGroup,
  GroupDetail,
  GroupStats,
} from "../api/patron-segmentation-api"
import {
  Tags,
  Users,
  Plus,
  Loader2,
  Search,
  Edit3,
  Trash2,
  Eye,
  X,
  Save,
  Mail,
  Download,
  RefreshCw,
  ChevronRight,
  AlertTriangle,
} from "lucide-react"
import toast from "react-hot-toast"
import { useTranslation} from '@/i18n'
import { clean } from '@/lib/utils'

type ViewMode = "tags" | "groups"
type ModalType = "tag" | "group" | "message" | "stats" | null

export default function StaffPatronSegmentationPage(): React.ReactElement {
  const { t } = useTranslation()
  const { user, token, isLoading: authLoading, isAuthenticated } = useAuth()
  const navigate = useNavigate()

  // View state
  const [viewMode, setViewMode] = useState<ViewMode>("tags")
  const [isLoading, setIsLoading] = useState(true)

  // Tags state
  const [tags, setTags] = useState<Tag[]>([])
  const [tagSearch, setTagSearch] = useState("")
  const [includeInactiveTags, setIncludeInactiveTags] = useState(false)

  // Groups state
  const [groups, setGroups] = useState<PatronGroup[]>([])
  const [groupSearch, setGroupSearch] = useState("")
  const [includeInactiveGroups, setIncludeInactiveGroups] = useState(false)
  const [selectedGroup, setSelectedGroup] = useState<GroupDetail | null>(null)
  const [groupStats, setGroupStats] = useState<GroupStats | null>(null)

  // Modal state
  const [modalType, setModalType] = useState<ModalType>(null)
  const [isEditing, setIsEditing] = useState(false)
  const [isSaving, setIsSaving] = useState(false)

  // Tag form
  const [tagForm, setTagForm] = useState({
    id: 0,
    name: "",
    color: "blue",
    description: "",
    is_active: true,
  })

  // Group form
  const [groupForm, setGroupForm] = useState({
    id: 0,
    name: "",
    description: "",
    allow_self_join: false,
    max_members: null as number | null,
    is_active: true,
  })

  // Message form
  const [messageForm, setMessageForm] = useState({
    subject: "",
    message: "",
  })

  // Delete confirmation
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [deletingItem, setDeletingItem] = useState<{ type: "tag" | "group"; id: number; name: string } | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)

  // Auth check
  useEffect(() => {
    if (!authLoading && (!user || user.role === "patron")) {
      toast.error(t('staffPatronSegmentation.toast.staffAccessRequired'))
      navigate("/account")
    }
  }, [authLoading, isAuthenticated, user, navigate])

  // Load tags
  const fetchTags = useCallback(async () => {
    if (!token) return
    setIsLoading(true)
    try {
      const response = await listTags(token, {
        ...(tagSearch ? { search: tagSearch } : {}),
        include_inactive: includeInactiveTags,
      })
      setTags(response.tags)
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : t('staffPatronSegmentation.toast.loadTagsFailed'))
    } finally {
      setIsLoading(false)
    }
  }, [token, tagSearch, includeInactiveTags])

  // Load groups
  const fetchGroups = useCallback(async () => {
    if (!token) return
    setIsLoading(true)
    try {
      const response = await listGroups(token, {
        ...(groupSearch ? { search: groupSearch } : {}),
        include_inactive: includeInactiveGroups,
      })
      setGroups(response.groups)
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : t('staffPatronSegmentation.toast.loadGroupsFailed'))
    } finally {
      setIsLoading(false)
    }
  }, [token, groupSearch, includeInactiveGroups])

  useEffect(() => {
    if (token && isAuthenticated) {
      if (viewMode === "tags") {
        fetchTags()
      } else {
        fetchGroups()
      }
    }
  }, [token, isAuthenticated, viewMode, fetchTags, fetchGroups])

  // Tag handlers
  const handleSaveTag = async () => {
    if (!token || !tagForm.name.trim()) {
      toast.error(t('staffPatronSegmentation.toast.nameRequired'))
      return
    }
    setIsSaving(true)
    try {
      if (isEditing) {
        await updateTag(token, tagForm.id, clean({
          name: tagForm.name.trim(),
          color: tagForm.color,
          description: tagForm.description.trim() || undefined,
          is_active: tagForm.is_active,
        }))
        toast.success(t('staffPatronSegmentation.toast.tagUpdated'))
      } else {
        await createTag(token, clean({
          name: tagForm.name.trim(),
          color: tagForm.color,
          description: tagForm.description.trim() || undefined,
        }))
        toast.success(t('staffPatronSegmentation.toast.tagCreated'))
      }
      setModalType(null)
      resetTagForm()
      fetchTags()
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : t('staffPatronSegmentation.toast.saveTagFailed'))
    } finally {
      setIsSaving(false)
    }
  }

  const handleDeleteTag = async () => {
    if (!token || !deletingItem || deletingItem.type !== "tag") return
    setIsDeleting(true)
    try {
      await deleteTag(token, deletingItem.id)
      toast.success(t('staffPatronSegmentation.toast.tagDeleted'))
      setShowDeleteConfirm(false)
      setDeletingItem(null)
      fetchTags()
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : t('staffPatronSegmentation.toast.deleteTagFailed'))
    } finally {
      setIsDeleting(false)
    }
  }

  // Group handlers
  const handleSaveGroup = async () => {
    if (!token || !groupForm.name.trim()) {
      toast.error(t('staffPatronSegmentation.toast.nameRequired'))
      return
    }
    setIsSaving(true)
    try {
      if (isEditing) {
        await updateGroup(token, groupForm.id, clean({
          name: groupForm.name.trim(),
          description: groupForm.description.trim() || undefined,
          allow_self_join: groupForm.allow_self_join,
          ...(groupForm.max_members ? { max_members: groupForm.max_members } : {}),
          is_active: groupForm.is_active,
        }))
        toast.success(t('staffPatronSegmentation.toast.groupUpdated'))
      } else {
        await createGroup(token, clean({
          name: groupForm.name.trim(),
          description: groupForm.description.trim() || undefined,
          allow_self_join: groupForm.allow_self_join,
          ...(groupForm.max_members ? { max_members: groupForm.max_members } : {}),
        }))
        toast.success(t('staffPatronSegmentation.toast.groupCreated'))
      }
      setModalType(null)
      resetGroupForm()
      fetchGroups()
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : t('staffPatronSegmentation.toast.saveGroupFailed'))
    } finally {
      setIsSaving(false)
    }
  }

  const handleDeleteGroup = async () => {
    if (!token || !deletingItem || deletingItem.type !== "group") return
    setIsDeleting(true)
    try {
      await deleteGroup(token, deletingItem.id)
      toast.success(t('staffPatronSegmentation.toast.groupDeleted'))
      setShowDeleteConfirm(false)
      setDeletingItem(null)
      if (selectedGroup?.id === deletingItem.id) {
        setSelectedGroup(null)
      }
      fetchGroups()
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : t('staffPatronSegmentation.toast.deleteGroupFailed'))
    } finally {
      setIsDeleting(false)
    }
  }

  const handleViewGroup = async (groupId: number) => {
    if (!token) return
    try {
      const detail = await getGroupDetail(token, groupId)
      setSelectedGroup(detail)
      const stats = await getGroupStats(token, groupId)
      setGroupStats(stats)
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : t('staffPatronSegmentation.toast.loadGroupDetailsFailed'))
    }
  }

  const handleSendMessage = async () => {
    if (!token || !selectedGroup || !messageForm.subject.trim() || !messageForm.message.trim()) {
      toast.error(t('staffPatronSegmentation.subjectAndMessageAreRequired'))
      return
    }
    setIsSaving(true)
    try {
      const response = await sendGroupMessage(token, selectedGroup.id, {
        subject: messageForm.subject.trim(),
        message: messageForm.message.trim(),
      })
      toast.success(t('staffPatronSegmentation.toast.messageSent', { count: response.recipient_count }))
      setModalType(null)
      setMessageForm({ subject: "", message: "" })
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : t('staffPatronSegmentation.toast.sendMessageFailed'))
    } finally {
      setIsSaving(false)
    }
  }

  const handleExportGroup = async (groupId: number) => {
    if (!token) return
    try {
      const data = await exportGroupMembers(token, groupId)
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" })
      const url = URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      a.download = `${data.group_name.replace(/\+/g, "_")}_members.json`
      a.click()
      URL.revokeObjectURL(url)
      toast.success(t('staffPatronSegmentation.toast.membersExported'))
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : t('staffPatronSegmentation.toast.exportMembersFailed'))
    }
  }

  const resetTagForm = () => {
    setTagForm({ id: 0, name: "", color: "blue", description: "", is_active: true })
    setIsEditing(false)
  }

  const resetGroupForm = () => {
    setGroupForm({ id: 0, name: "", description: "", allow_self_join: false, max_members: null, is_active: true })
    setIsEditing(false)
  }

  const openEditTag = (tag: Tag) => {
    setTagForm({
      id: tag.id,
      name: tag.name,
      color: tag.color,
      description: tag.description || "",
      is_active: tag.is_active,
    })
    setIsEditing(true)
    setModalType("tag")
  }

  const openEditGroup = (group: PatronGroup) => {
    setGroupForm({
      id: group.id,
      name: group.name,
      description: group.description || "",
      allow_self_join: group.allow_self_join,
      max_members: group.max_members,
      is_active: group.is_active,
    })
    setIsEditing(true)
    setModalType("group")
  }

  if (authLoading || isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-orange dark:text-lsc-orange-light" />
      </div>
    )
  }

  if (!user || user.role === "patron") {
    return <></>
  }

  return (
    <StaffLayout title="Patron Segmentation">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
                Patron Segmentation
              </h1>
              <p className="text-lsc-dark/70 dark:text-lsc-cream/80">
                Manage patron tags and groups for targeted communication
              </p>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={() => viewMode === "tags" ? fetchTags() : fetchGroups()}
                className="flex items-center gap-2 px-4 py-2 text-lsc-orange dark:text-lsc-orange-light hover:bg-lsc-cream dark:hover:bg-lsc-brown/20 rounded-xl transition-colors"
              >
                <RefreshCw className="w-4 h-4" />
                Refresh
              </button>
              <button
                onClick={() => {
                  if (viewMode === "tags") {
                    resetTagForm()
                    setModalType("tag")
                  } else {
                    resetGroupForm()
                    setModalType("group")
                  }
                }}
                className="flex items-center gap-2 px-4 py-2 bg-lsc-orange text-white rounded-xl hover:bg-lsc-orange/90 transition-colors"
              >
                <Plus className="w-4 h-4" />
                New {viewMode === "tags" ? "Tag" : "Group"}
              </button>
            </div>
          </div>

          {/* View toggle */}
          <div className="flex items-center gap-2 p-1 bg-lsc-cream dark:bg-earth-800 rounded-xl w-fit">
            <button
              onClick={() => setViewMode("tags")}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors ${
                viewMode === "tags"
                  ? "bg-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream shadow-sm"
                  : "text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark dark:hover:text-lsc-cream"
              }`}
            >
              <Tags className="w-4 h-4" />
              Tags
            </button>
            <button
              onClick={() => setViewMode("groups")}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors ${
                viewMode === "groups"
                  ? "bg-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream shadow-sm"
                  : "text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark dark:hover:text-lsc-cream"
              }`}
            >
              <Users className="w-4 h-4" />
              Groups
            </button>
          </div>

          {/* Search and filters */}
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex-1 min-w-[200px] max-w-md relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-lsc-dark/40 dark:text-lsc-cream/70" />
              <input
                type="text"
                placeholder={`Search ${viewMode}...`}
                value={viewMode === "tags" ? tagSearch : groupSearch}
                onChange={(e) => viewMode === "tags" ? setTagSearch(e.target.value) : setGroupSearch(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
              />
            </div>
            <label className="flex items-center gap-2 text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
              <input
                type="checkbox"
                checked={viewMode === "tags" ? includeInactiveTags : includeInactiveGroups}
                onChange={(e) => viewMode === "tags" ? setIncludeInactiveTags(e.target.checked) : setIncludeInactiveGroups(e.target.checked)}
                className="rounded border-lsc-border dark:border-earth-700 text-lsc-orange focus:ring-lsc-orange"
              />
              Show inactive
            </label>
          </div>

          {/* Content */}
          {viewMode === "tags" ? (
            // Tags view
            <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm overflow-hidden">
              {tags.length === 0 ? (
                <div className="p-8 text-center">
                  <Tags className="w-12 h-12 mx-auto text-lsc-dark/30 dark:text-lsc-cream/60 mb-4" />
                  <h3 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
                    No Tags Found
                  </h3>
                  <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mb-4">
                    Create tags to categorize and segment patrons
                  </p>
                  <button
                    onClick={() => {
                      resetTagForm()
                      setModalType("tag")
                    }}
                    className="inline-flex items-center gap-2 px-4 py-2 bg-lsc-orange text-white rounded-xl hover:bg-lsc-orange/90 transition-colors"
                  >
                    <Plus className="w-4 h-4" />
                    Create Tag
                  </button>
                </div>
              ) : (
                <div className="divide-y divide-lsc-border dark:divide-earth-700">
                  {tags.map((tag) => (
                    <div
                      key={tag.id}
                      className="p-4 flex items-center justify-between hover:bg-lsc-cream/50 dark:hover:bg-lsc-brown/20 transition-colors"
                    >
                      <div className="flex items-center gap-4">
                        <span className={`px-3 py-1 rounded-full text-sm font-medium ${getTagColorClasses(tag.color)}`}>
                          {tag.name}
                        </span>
                        <div>
                          {tag.description && (
                            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                              {tag.description}
                            </p>
                          )}
                          <div className="flex items-center gap-3 text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
                            <span>{tag.patron_count} patrons</span>
                            {!tag.is_active && (
                              <span className="px-2 py-0.5 bg-earth-100 dark:bg-earth-700 rounded text-earth-600 dark:text-earth-300">
                                Inactive
                              </span>
                            )}
                            {!tag.is_custom && (
                              <span className="px-2 py-0.5 bg-earth-100 dark:bg-earth-800/30 rounded text-lsc-orange dark:text-lsc-orange-light">
                                System
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => openEditTag(tag)}
                          className="p-2 text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-orange dark:hover:text-lsc-orange-light hover:bg-lsc-cream dark:hover:bg-lsc-brown/30 rounded-lg transition-colors"
                          title="Edit tag"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        {tag.is_custom && (
                          <button
                            onClick={() => {
                              setDeletingItem({ type: "tag", id: tag.id, name: tag.name })
                              setShowDeleteConfirm(true)
                            }}
                            className="p-2 text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-red-600 dark:hover:text-red-400 hover:bg-lsc-cream dark:hover:bg-lsc-brown/30 rounded-lg transition-colors"
                            title="Delete tag"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            // Groups view
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Groups list */}
              <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm overflow-hidden">
                <div className="p-4 border-b border-lsc-border dark:border-earth-700">
                  <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream">
                    Patron Groups ({groups.length})
                  </h3>
                </div>
                {groups.length === 0 ? (
                  <div className="p-8 text-center">
                    <Users className="w-12 h-12 mx-auto text-lsc-dark/30 dark:text-lsc-cream/60 mb-4" />
                    <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mb-4">
                      No groups found
                    </p>
                    <button
                      onClick={() => {
                        resetGroupForm()
                        setModalType("group")
                      }}
                      className="inline-flex items-center gap-2 px-4 py-2 bg-lsc-orange text-white rounded-xl hover:bg-lsc-orange/90 transition-colors"
                    >
                      <Plus className="w-4 h-4" />
                      Create Group
                    </button>
                  </div>
                ) : (
                  <div className="divide-y divide-lsc-border dark:divide-earth-700 max-h-[600px] overflow-auto">
                    {groups.map((group) => (
                      <button
                        key={group.id}
                        onClick={() => handleViewGroup(group.id)}
                        className={`w-full p-4 text-left hover:bg-lsc-cream/50 dark:hover:bg-lsc-brown/20 transition-colors ${
                          selectedGroup?.id === group.id ? "bg-lsc-cream dark:bg-lsc-brown/30" : ""
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-medium text-lsc-dark dark:text-lsc-cream">
                                {group.name}
                              </span>
                              {!group.is_active && (
                                <span className="px-2 py-0.5 bg-earth-100 dark:bg-earth-700 rounded text-xs text-earth-600 dark:text-earth-300">
                                  Inactive
                                </span>
                              )}
                            </div>
                            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
                              {group.member_count} members
                            </p>
                          </div>
                          <ChevronRight className="w-4 h-4 text-lsc-dark/40 dark:text-lsc-cream/70" />
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Group detail */}
              <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm overflow-hidden">
                {selectedGroup ? (
                  <>
                    <div className="p-4 border-b border-lsc-border dark:border-earth-700">
                      <div className="flex items-center justify-between">
                        <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream">
                          {selectedGroup.name}
                        </h3>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => openEditGroup(selectedGroup)}
                            className="p-2 text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-orange dark:hover:text-lsc-orange-light hover:bg-lsc-cream dark:hover:bg-lsc-brown/30 rounded-lg transition-colors"
                            title="Edit group"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => setModalType("message")}
                            className="p-2 text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-orange dark:hover:text-lsc-orange-light hover:bg-lsc-cream dark:hover:bg-lsc-brown/30 rounded-lg transition-colors"
                            title="Send message"
                          >
                            <Mail className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleExportGroup(selectedGroup.id)}
                            className="p-2 text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-orange dark:hover:text-lsc-orange-light hover:bg-lsc-cream dark:hover:bg-lsc-brown/30 rounded-lg transition-colors"
                            title="Export members"
                          >
                            <Download className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => {
                              setDeletingItem({ type: "group", id: selectedGroup.id, name: selectedGroup.name })
                              setShowDeleteConfirm(true)
                            }}
                            className="p-2 text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-red-600 dark:hover:text-red-400 hover:bg-lsc-cream dark:hover:bg-lsc-brown/30 rounded-lg transition-colors"
                            title="Delete group"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                      {selectedGroup.description && (
                        <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mt-2">
                          {selectedGroup.description}
                        </p>
                      )}
                    </div>

                    {/* Group stats */}
                    {groupStats && (
                      <div className="grid grid-cols-2 gap-4 p-4 bg-lsc-cream/50 dark:bg-lsc-brown/20">
                        <div>
                          <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">Members</p>
                          <p className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream">
                            {groupStats.member_count}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">Active Checkouts</p>
                          <p className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream">
                            {groupStats.active_checkouts}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">Total Checkouts</p>
                          <p className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream">
                            {groupStats.total_checkouts}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">Unpaid Fines</p>
                          <p className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream">
                            ${groupStats.unpaid_fines}
                          </p>
                        </div>
                      </div>
                    )}

                    {/* Members list */}
                    <div className="p-4">
                      <h4 className="font-medium text-lsc-dark dark:text-lsc-cream mb-3">
                        Members ({selectedGroup.members.length})
                      </h4>
                      <div className="space-y-2 max-h-[300px] overflow-auto">
                        {selectedGroup.members.map((member) => (
                          <div
                            key={member.id}
                            className="flex items-center justify-between p-2 rounded-lg bg-lsc-cream/50 dark:bg-lsc-brown/20"
                          >
                            <div>
                              <p className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">
                                {member.patron_name}
                              </p>
                              <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">
                                {member.patron_email}
                              </p>
                            </div>
                            {member.role && (
                              <span className="text-xs px-2 py-0.5 bg-earth-100 dark:bg-earth-800/30 text-lsc-orange dark:text-lsc-orange-light rounded">
                                {member.role}
                              </span>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="p-8 text-center">
                    <Eye className="w-12 h-12 mx-auto text-lsc-dark/30 dark:text-lsc-cream/60 mb-4" />
                    <p className="text-lsc-dark/70 dark:text-lsc-cream/80">
                      Select a group to view details
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}
      {/* Tag Modal */}
      {modalType === "tag" && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-lg max-w-md w-full">
            <div className="p-4 border-b border-lsc-border dark:border-earth-700 flex items-center justify-between">
              <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream">
                {isEditing ? "Edit Tag" : "Create Tag"}
              </h3>
              <button
                onClick={() => {
                  setModalType(null)
                  resetTagForm()
                }}
                className="p-1 text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark dark:hover:text-lsc-cream"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 space-y-4">
              <div>
                <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                  Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={tagForm.name}
                  onChange={(e) => setTagForm({ ...tagForm, name: e.target.value })}
                  placeholder={t('placeholder.staffPatronSegmentation.egVipPatron')}
                  className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                  Color
                </label>
                <div className="flex flex-wrap gap-2">
                  {TAG_COLORS.map((color) => (
                    <button
                      key={color.value}
                      onClick={() => setTagForm({ ...tagForm, color: color.value })}
                      className={`w-8 h-8 rounded-full ${color.classes} ${
                        tagForm.color === color.value ? "ring-2 ring-offset-2 ring-lsc-orange" : ""
                      }`}
                      title={color.label}
                    />
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                  Description
                </label>
                <textarea
                  value={tagForm.description}
                  onChange={(e) => setTagForm({ ...tagForm, description: e.target.value })}
                  placeholder={t('placeholder.staffPatronSegmentation.optionalDescription')}
                  rows={2}
                  className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
                />
              </div>
              {isEditing && (
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="tag-active"
                    checked={tagForm.is_active}
                    onChange={(e) => setTagForm({ ...tagForm, is_active: e.target.checked })}
                    className="rounded border-lsc-border dark:border-earth-700 text-lsc-orange focus:ring-lsc-orange"
                  />
                  <label htmlFor="tag-active" className="text-sm text-lsc-dark dark:text-lsc-cream">
                    Active
                  </label>
                </div>
              )}
            </div>
            <div className="p-4 border-t border-lsc-border dark:border-earth-700 flex justify-end gap-3">
              <button
                onClick={() => {
                  setModalType(null)
                  resetTagForm()
                }}
                className="px-4 py-2 text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-lsc-cream dark:hover:bg-lsc-brown/30 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveTag}
                disabled={isSaving || !tagForm.name.trim()}
                className="flex items-center gap-2 px-4 py-2 bg-lsc-orange text-white rounded-lg hover:bg-lsc-orange/90 transition-colors disabled:opacity-50"
              >
                {isSaving && <Loader2 className="w-4 h-4 motion-safe:animate-spin" />}
                <Save className="w-4 h-4" />
                {isEditing ? "Update" : "Create"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Group Modal */}
      {modalType === "group" && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-lg max-w-md w-full">
            <div className="p-4 border-b border-lsc-border dark:border-earth-700 flex items-center justify-between">
              <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream">
                {isEditing ? "Edit Group" : "Create Group"}
              </h3>
              <button
                onClick={() => {
                  setModalType(null)
                  resetGroupForm()
                }}
                className="p-1 text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark dark:hover:text-lsc-cream"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 space-y-4">
              <div>
                <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                  Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={groupForm.name}
                  onChange={(e) => setGroupForm({ ...groupForm, name: e.target.value })}
                  placeholder={t('placeholder.staffPatronSegmentation.egBookClubMembers')}
                  className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                  Description
                </label>
                <textarea
                  value={groupForm.description}
                  onChange={(e) => setGroupForm({ ...groupForm, description: e.target.value })}
                  placeholder={t('placeholder.staffPatronSegmentation.optionalDescription')}
                  rows={2}
                  className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                  Max Members (optional)
                </label>
                <input
                  type="number"
                  value={groupForm.max_members || ""}
                  onChange={(e) => setGroupForm({ ...groupForm, max_members: e.target.value ? parseInt(e.target.value) : null })}
                  placeholder={t('staffPatronSegmentation.leaveEmptyForUnlimited')}
                  min={1}
                  className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
                />
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="group-self-join"
                  checked={groupForm.allow_self_join}
                  onChange={(e) => setGroupForm({ ...groupForm, allow_self_join: e.target.checked })}
                  className="rounded border-lsc-border dark:border-earth-700 text-lsc-orange focus:ring-lsc-orange"
                />
                <label htmlFor="group-self-join" className="text-sm text-lsc-dark dark:text-lsc-cream">
                  Allow patrons to join themselves
                </label>
              </div>
              {isEditing && (
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="group-active"
                    checked={groupForm.is_active}
                    onChange={(e) => setGroupForm({ ...groupForm, is_active: e.target.checked })}
                    className="rounded border-lsc-border dark:border-earth-700 text-lsc-orange focus:ring-lsc-orange"
                  />
                  <label htmlFor="group-active" className="text-sm text-lsc-dark dark:text-lsc-cream">
                    Active
                  </label>
                </div>
              )}
            </div>
            <div className="p-4 border-t border-lsc-border dark:border-earth-700 flex justify-end gap-3">
              <button
                onClick={() => {
                  setModalType(null)
                  resetGroupForm()
                }}
                className="px-4 py-2 text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-lsc-cream dark:hover:bg-lsc-brown/30 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveGroup}
                disabled={isSaving || !groupForm.name.trim()}
                className="flex items-center gap-2 px-4 py-2 bg-lsc-orange text-white rounded-lg hover:bg-lsc-orange/90 transition-colors disabled:opacity-50"
              >
                {isSaving && <Loader2 className="w-4 h-4 motion-safe:animate-spin" />}
                <Save className="w-4 h-4" />
                {isEditing ? "Update" : "Create"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Message Modal */}
      {modalType === "message" && selectedGroup && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-lg max-w-md w-full">
            <div className="p-4 border-b border-lsc-border dark:border-earth-700 flex items-center justify-between">
              <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream">
                Send Message to {selectedGroup.name}
              </h3>
              <button
                onClick={() => {
                  setModalType(null)
                  setMessageForm({ subject: "", message: "" })
                }}
                className="p-1 text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark dark:hover:text-lsc-cream"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 space-y-4">
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                This message will be sent to {selectedGroup.member_count} members.
              </p>
              <div>
                <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                  Subject <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={messageForm.subject}
                  onChange={(e) => setMessageForm({ ...messageForm, subject: e.target.value })}
                  placeholder={t('placeholder.staffPatronSegmentation.messageSubject')}
                  className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                  Message <span className="text-red-500">*</span>
                </label>
                <textarea
                  value={messageForm.message}
                  onChange={(e) => setMessageForm({ ...messageForm, message: e.target.value })}
                  placeholder={t('placeholder.staffPatronSegmentation.yourMessage')}
                  rows={5}
                  className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
                />
              </div>
            </div>
            <div className="p-4 border-t border-lsc-border dark:border-earth-700 flex justify-end gap-3">
              <button
                onClick={() => {
                  setModalType(null)
                  setMessageForm({ subject: "", message: "" })
                }}
                className="px-4 py-2 text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-lsc-cream dark:hover:bg-lsc-brown/30 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleSendMessage}
                disabled={isSaving || !messageForm.subject.trim() || !messageForm.message.trim()}
                className="flex items-center gap-2 px-4 py-2 bg-lsc-orange text-white rounded-lg hover:bg-lsc-orange/90 transition-colors disabled:opacity-50"
              >
                {isSaving && <Loader2 className="w-4 h-4 motion-safe:animate-spin" />}
                <Mail className="w-4 h-4" />
                Send
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && deletingItem && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-lg max-w-md w-full">
            <div className="p-4 border-b border-lsc-border dark:border-earth-700">
              <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream">
                Delete {deletingItem.type === "tag" ? "Tag" : "Group"}
              </h3>
            </div>
            <div className="p-4">
              <div className="flex items-start gap-3">
                <AlertTriangle className="w-6 h-6 text-red-500 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="text-lsc-dark dark:text-lsc-cream">
                    Are you sure you want to delete "{deletingItem.name}"?
                  </p>
                  <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
                    This action cannot be undone.
                  </p>
                </div>
              </div>
            </div>
            <div className="p-4 border-t border-lsc-border dark:border-earth-700 flex justify-end gap-3">
              <button
                onClick={() => {
                  setShowDeleteConfirm(false)
                  setDeletingItem(null)
                }}
                className="px-4 py-2 text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-lsc-cream dark:hover:bg-lsc-brown/30 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => deletingItem.type === "tag" ? handleDeleteTag() : handleDeleteGroup()}
                disabled={isDeleting}
                className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50"
              >
                {isDeleting && <Loader2 className="w-4 h-4 motion-safe:animate-spin" />}
                <Trash2 className="w-4 h-4" />
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </StaffLayout>
  )
}
