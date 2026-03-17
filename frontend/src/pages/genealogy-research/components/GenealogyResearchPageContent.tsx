import { useEffect, useState} from 'react'
import {
  GitBranch, FileText, Clock, Users, Search, Plus, ChevronRight,
  Lightbulb, Link2, Dna, _FolderOpen, Settings, Eye, Edit3,
  _Trash2, Check, X, AlertTriangle, Star, MessageSquare, Loader,
  Globe, _BookOpen, ArrowRight, UserPlus, Shield, Filter, RefreshCw,
  _Pin, CheckCircle, Circle
} from 'lucide-react'
import {
  researchProjectsApi,
  collaboratorsApi,
  genealogySearchApi,
  type ResearchProject,
  type ProjectDashboard,
  type ProjectCollaborator,
  type SearchResult,
} from '@/api/genealogy-research-api'

import toast from 'react-hot-toast'
import { useGenealogyProjects } from '@/pages/genealogy-research/hooks/useGenealogyProjects'
import { GENEALOGY_TABS, type TabId } from '@/pages/genealogy-research/utils/genealogyTabs'
import { useTranslation } from '@/i18n'

export default function GenealogyResearchPage() {
  const { t } = useTranslation()
  const {
    projects,
    selectedProject,
    setSelectedProject,
    loading,
    showCreateModal,
    setShowCreateModal,
    handleCreateProject,
  } = useGenealogyProjects()
  const [activeTab, setActiveTab] = useState<TabId>('dashboard')

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader className="w-8 h-8 animate-spin text-amber-600" />
      </div>
    )
  }

  if (!selectedProject) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-earth-900 dark:text-white">
              Genealogy Research Platform
            </h1>
            <p className="mt-2 text-earth-600 dark:text-earth-300">
              Collaborative family history research with document management, record linking, and AI-powered guidance.
            </p>
          </div>
          <button
            onClick={() => setShowCreateModal(true)}
            className="flex items-center gap-2 px-4 py-2 bg-amber-600 text-white rounded-lg hover:bg-amber-700 transition-colors"
          >
            <Plus className="w-5 h-5" />
            New Project
          </button>
        </div>

        {projects.length === 0 ? (
          <div className="text-center py-16 bg-white dark:bg-earth-800 rounded-xl border border-earth-200 dark:border-earth-700">
            <GitBranch className="w-16 h-16 mx-auto text-earth-500 dark:text-earth-300 mb-4" />
            <h2 className="text-xl font-semibold text-earth-700 dark:text-earth-300 mb-2">
              No Research Projects Yet
            </h2>
            <p className="text-earth-600 dark:text-earth-300 mb-6 max-w-md mx-auto">
              Create your first genealogy research project to start building family trees,
              managing documents, and collaborating with others.
            </p>
            <button
              onClick={() => setShowCreateModal(true)}
              className="px-6 py-3 bg-amber-600 text-white rounded-lg hover:bg-amber-700"
            >
              Create Your First Project
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {projects.map(project => (
              <button
                key={project.id}
                onClick={() => setSelectedProject(project)}
                className="text-left p-6 bg-white dark:bg-earth-800 rounded-xl border border-earth-200 dark:border-earth-700 hover:border-amber-400 hover:shadow-lg transition-all"
              >
                <div className="flex items-start justify-between mb-3">
                  <h3 className="font-semibold text-lg text-earth-900 dark:text-white">
                    {project.name}
                  </h3>
                  {project.is_public && (
                    <Globe className="w-4 h-4 text-green-500 flex-shrink-0" />
                  )}
                </div>
                {project.description && (
                  <p className="text-sm text-earth-600 dark:text-earth-300 mb-4 line-clamp-2">
                    {project.description}
                  </p>
                )}
                <div className="flex gap-4 text-xs text-earth-600 dark:text-earth-300">
                  <span className="flex items-center gap-1">
                    <Users className="w-3 h-3" />
                    {project.person_count} people
                  </span>
                  <span className="flex items-center gap-1">
                    <FileText className="w-3 h-3" />
                    {project.document_count} docs
                  </span>
                  <span className="flex items-center gap-1">
                    <GitBranch className="w-3 h-3" />
                    {project.generation_count} gen
                  </span>
                </div>
              </button>
            ))}
          </div>
        )}

        {showCreateModal && (
          <CreateProjectModal
            onClose={() => setShowCreateModal(false)}
            onCreate={handleCreateProject}
          />
        )}
      </div>
    )
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-6">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <button
          onClick={() => setSelectedProject(null)}
          className="text-sm text-amber-600 hover:text-amber-700 dark:text-amber-300 font-medium"
        >
          All Projects
        </button>
        <ChevronRight className="w-4 h-4 text-earth-500 dark:text-earth-300" />
        <h1 className="text-2xl font-bold text-earth-900 dark:text-white">
          {selectedProject.name}
        </h1>
      </div>

      {/* Tabs */}
      <div className="border-b border-earth-200 dark:border-earth-700 mb-6 overflow-x-auto">
        <nav className="flex gap-1 -mb-px">
          {GENEALOGY_TABS.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 whitespace-nowrap transition-colors ${
                activeTab === tab.id
                  ? 'border-amber-500 text-amber-600 dark:text-amber-400'
                  : 'border-transparent text-earth-600 hover:text-earth-700 dark:text-earth-300 dark:hover:text-earth-300'
              }`}
            >
              {tab.icon}
              {tab.label}
            </button>
          ))}
        </nav>
      </div>

      {/* Tab Content */}
      {activeTab === 'dashboard' && <ProjectDashboardTab projectId={selectedProject.id} />}
      {activeTab === 'tree' && <FamilyTreeTab projectId={selectedProject.id} />}
      {activeTab === 'documents' && <DocumentsTab projectId={selectedProject.id} />}
      {activeTab === 'timeline' && <TimelineTab projectId={selectedProject.id} />}
      {activeTab === 'notes' && <ResearchNotesTab projectId={selectedProject.id} />}
      {activeTab === 'record-links' && <RecordLinksTab projectId={selectedProject.id} />}
      {activeTab === 'dna' && <DNATab projectId={selectedProject.id} />}
      {activeTab === 'guidance' && <GuidanceTab projectId={selectedProject.id} />}
      {activeTab === 'search' && <ProjectSearchTab projectId={selectedProject.id} />}
      {activeTab === 'settings' && <ProjectSettingsTab project={selectedProject} onUpdate={p => setSelectedProject(p)} />}
    </div>
  )
}

// ============================================================================
// Create Project Modal
// ============================================================================

function CreateProjectModal({ onClose, onCreate }: {
  onClose: () => void
  onCreate: (name: string, description: string, isPublic: boolean) => void
}) {
  const { t } = useTranslation()
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [isPublic, setIsPublic] = useState(false)

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-earth-800 rounded-xl max-w-lg w-full p-6">
        <h2 className="text-xl font-bold mb-4 text-earth-900 dark:text-white">
          New Research Project
        </h2>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">
              Project Name
            </label>
            <input
              type="text"
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="e.g., Johnson Family Research"
              className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">
              Description
            </label>
            <textarea
              value={description}
              onChange={e => setDescription(e.target.value)}
              rows={3}
              placeholder={t('genealogyResearchPageContent.briefDescriptionOfYourResearch')}
              className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white"
            />
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={isPublic}
              onChange={e => setIsPublic(e.target.checked)}
              className="rounded"
            />
            <span className="text-earth-700 dark:text-earth-300">
              Make this project publicly viewable
            </span>
          </label>
        </div>
        <div className="flex justify-end gap-3 mt-6">
          <button onClick={onClose} className="px-4 py-2 text-earth-600 hover:text-earth-800 dark:text-earth-300">
            Cancel
          </button>
          <button
            onClick={() => onCreate(name, description, isPublic)}
            disabled={!name.trim()}
            className="px-4 py-2 bg-amber-600 text-white rounded-lg hover:bg-amber-700 disabled:opacity-50"
          >
            Create Project
          </button>
        </div>
      </div>
    </div>
  )
}

// ============================================================================
// Dashboard Tab
// ============================================================================

function ProjectDashboardTab({ projectId }: { projectId: number }) {
  const { t } = useTranslation();
  const [dashboard, setDashboard] = useState<ProjectDashboard | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadDashboard()
  }, [projectId])

  async function loadDashboard() {
    try {
      setLoading(true)
      const data = await researchProjectsApi.getDashboard(projectId)
      setDashboard(data)
    } catch {
      toast.error(t('genealogyResearchPageContent.failedToLoadDashboard'))
    } finally {
      setLoading(false)
    }
  }

  if (loading || !dashboard) {
    return <div className="flex justify-center py-12"><Loader className="w-6 h-6 animate-spin" /></div>
  }

  return (
    <div className="space-y-6">
      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard icon={<Users className="w-5 h-5" />} label="People" value={dashboard.project.person_count} color="blue" />
        <StatCard icon={<FileText className="w-5 h-5" />} label="Documents" value={dashboard.project.document_count} color="green" />
        <StatCard icon={<Link2 className="w-5 h-5" />} label="Pending Links" value={dashboard.pending_record_links} color="amber" />
        <StatCard icon={<MessageSquare className="w-5 h-5" />} label="Open Notes" value={dashboard.unresolved_notes} color="purple" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Persons */}
        <div className="bg-white dark:bg-earth-800 rounded-xl border border-earth-200 dark:border-earth-700 p-5">
          <h3 className="font-semibold text-earth-900 dark:text-white mb-4 flex items-center gap-2">
            <Users className="w-4 h-4 text-earth-500" />
            Recent People
          </h3>
          {dashboard.recent_persons.length === 0 ? (
            <p className="text-sm text-earth-600 dark:text-earth-300">{t('genealogyResearchPageContent.noPeopleAddedYetStart')}</p>
          ) : (
            <div className="space-y-2">
              {dashboard.recent_persons.map(person => (
                <div key={person.id} className="flex items-center gap-3 p-2 rounded-lg hover:bg-earth-50 dark:bg-earth-900 dark:hover:bg-earth-700">
                  <div className="w-8 h-8 rounded-full bg-earth-100 dark:bg-earth-800/30 flex items-center justify-center text-sm font-medium text-lsc-orange dark:text-lsc-orange-light">
                    {person.given_names[0]}
                  </div>
                  <div>
                    <p className="text-sm font-medium text-earth-900 dark:text-white">
                      {person.given_names} {person.surname || ''}
                    </p>
                    <p className="text-xs text-earth-600 dark:text-earth-300">
                      {person.birth_date || 'Unknown'} - {person.is_living ? 'Living' : (person.death_date || 'Unknown')}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Research Guidance */}
        <div className="bg-white dark:bg-earth-800 rounded-xl border border-earth-200 dark:border-earth-700 p-5">
          <h3 className="font-semibold text-earth-900 dark:text-white mb-4 flex items-center gap-2">
            <Lightbulb className="w-4 h-4 text-amber-500" />
            Research Suggestions
          </h3>
          {dashboard.active_guidance.length === 0 ? (
            <p className="text-sm text-earth-600 dark:text-earth-300">{t('genealogyResearchPageContent.noActiveSuggestionsAddMore')}</p>
          ) : (
            <div className="space-y-3">
              {dashboard.active_guidance.map(suggestion => (
                <div key={suggestion.id} className="p-3 rounded-lg bg-amber-50 dark:bg-amber-900/10 border border-amber-200 dark:border-amber-800">
                  <div className="flex items-start gap-2">
                    <Lightbulb className="w-4 h-4 text-amber-500 mt-0.5 flex-shrink-0" />
                    <div>
                      <p className="text-sm font-medium text-earth-900 dark:text-white">{suggestion.title}</p>
                      <p className="text-xs text-earth-600 dark:text-earth-300 mt-1">{suggestion.description}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Collaborators */}
      <div className="bg-white dark:bg-earth-800 rounded-xl border border-earth-200 dark:border-earth-700 p-5">
        <h3 className="font-semibold text-earth-900 dark:text-white mb-2 flex items-center gap-2">
          <Shield className="w-4 h-4 text-green-500" />
          Team ({dashboard.collaborator_count} member{dashboard.collaborator_count !== 1 ? 's' : ''})
        </h3>
        <p className="text-sm text-earth-600 dark:text-earth-300">
          Invite collaborators from the Settings tab to research together.
        </p>
      </div>
    </div>
  )
}

function StatCard({ icon, label, value, color }: {
  icon: React.ReactNode
  label: string
  value: number
  color: string
}) {
  const colorClasses: Record<string, string> = {
    blue: 'bg-earth-50 dark:bg-earth-800/20 text-lsc-orange dark:text-lsc-orange-light',
    green: 'bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400',
    amber: 'bg-amber-50 dark:bg-amber-900/20 text-amber-600 dark:text-amber-400',
    purple: 'bg-purple-50 dark:bg-purple-900/20 text-purple-600 dark:text-purple-400',
  }
  return (
    <div className="bg-white dark:bg-earth-800 rounded-xl border border-earth-200 dark:border-earth-700 p-4">
      <div className={`inline-flex p-2 rounded-lg mb-2 ${colorClasses[color]}`}>
        {icon}
      </div>
      <p className="text-2xl font-bold text-earth-900 dark:text-white">{value}</p>
      <p className="text-sm text-earth-600 dark:text-earth-300">{label}</p>
    </div>
  )
}

// ============================================================================
// Family Tree Tab
// ============================================================================

function FamilyTreeTab({ projectId }: { projectId: number }) {
  const { t } = useTranslation();
  const [persons, setPersons] = useState<any[]>([])
  const [_relationships, setRelationships] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [showAddPerson, setShowAddPerson] = useState(false)

  useEffect(() => {
    loadTree()
  }, [projectId])

  async function loadTree() {
    try {
      setLoading(true)
      const { _personsApi, familyTreeApi } = await import('@/api/genealogy-research-api')
      const data = await familyTreeApi.get(projectId)
      setPersons(data.nodes || [])
      setRelationships(data.relationships || [])
    } catch {
      toast.error(t('genealogyResearchPageContent.failedToLoadFamilyTree'))
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return <div className="flex justify-center py-12"><Loader className="w-6 h-6 animate-spin" /></div>
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-earth-900 dark:text-white">
          Family Tree ({persons.length} people)
        </h2>
        <button
          onClick={() => setShowAddPerson(true)}
          className="flex items-center gap-2 px-3 py-2 bg-amber-600 text-white rounded-lg hover:bg-amber-700 text-sm"
        >
          <Plus className="w-4 h-4" />
          Add Person
        </button>
      </div>

      {persons.length === 0 ? (
        <div className="text-center py-16 bg-white dark:bg-earth-800 rounded-xl border border-earth-200 dark:border-earth-700">
          <GitBranch className="w-12 h-12 mx-auto text-earth-500 dark:text-earth-300 mb-3" />
          <p className="text-earth-600 dark:text-earth-300 mb-4">{t('genealogyResearchPageContent.yourFamilyTreeIsEmpty')}</p>
          <button
            onClick={() => setShowAddPerson(true)}
            className="px-4 py-2 bg-amber-600 text-white rounded-lg hover:bg-amber-700"
          >
            Add First Person
          </button>
        </div>
      ) : (
        <div className="bg-white dark:bg-earth-800 rounded-xl border border-earth-200 dark:border-earth-700 overflow-hidden">
          {/* Tree Visualization */}
          <div className="p-6 min-h-[500px]">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {persons.map((node: any) => (
                <PersonCard
                  key={node.person.id}
                  person={node.person}
                  parentCount={node.parents.length}
                  childCount={node.children.length}
                  spouseCount={node.spouses.length}
                />
              ))}
            </div>
          </div>

          {/* Legend */}
          <div className="border-t border-earth-200 dark:border-earth-700 px-6 py-3 bg-earth-50 dark:bg-earth-900/50">
            <div className="flex gap-6 text-xs text-earth-600 dark:text-earth-300">
              <span className="flex items-center gap-1">
                <span className="w-3 h-3 rounded-full bg-earth-400" /> Male
              </span>
              <span className="flex items-center gap-1">
                <span className="w-3 h-3 rounded-full bg-pink-400" /> Female
              </span>
              <span className="flex items-center gap-1">
                <span className="w-3 h-3 rounded-full bg-earth-400" /> Other/Unknown
              </span>
            </div>
          </div>
        </div>
      )}

      {showAddPerson && (
        <AddPersonModal
          projectId={projectId}
          onClose={() => setShowAddPerson(false)}
          onCreated={() => { setShowAddPerson(false); loadTree() }}
        />
      )}
    </div>
  )
}

function PersonCard({ person, parentCount, childCount, spouseCount }: {
  person: any
  parentCount: number
  childCount: number
  spouseCount: number
}) {
  const genderColor = person.gender === 'male' ? 'border-l-blue-400' :
                      person.gender === 'female' ? 'border-l-pink-400' : 'border-l-earth-400'

  return (
    <div className={`border-l-4 ${genderColor} p-4 bg-earth-50 dark:bg-earth-700/50 rounded-r-lg`}>
      <div className="flex items-center gap-2 mb-1">
        <p className="font-semibold text-sm text-earth-900 dark:text-white">
          {person.given_names} {person.surname || ''}
        </p>
        {person.is_living && (
          <span className="text-[10px] px-1.5 py-0.5 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 rounded">Living</span>
        )}
      </div>
      <p className="text-xs text-earth-600 dark:text-earth-300">
        {person.birth_date || '?'} &ndash; {person.is_living ? '' : (person.death_date || '?')}
      </p>
      <div className="flex gap-3 mt-2 text-[10px] text-earth-500 dark:text-earth-300">
        {parentCount > 0 && <span>{parentCount} parent{parentCount > 1 ? 's' : ''}</span>}
        {childCount > 0 && <span>{childCount} child{childCount > 1 ? 'ren' : ''}</span>}
        {spouseCount > 0 && <span>{spouseCount} spouse{spouseCount > 1 ? 's' : ''}</span>}
      </div>
    </div>
  )
}

function AddPersonModal({ projectId, onClose, onCreated }: {
  projectId: number
  onClose: () => void
  onCreated: () => void
}) {
  const { t } = useTranslation()
  const [formData, setFormData] = useState({
    given_names: '',
    surname: '',
    birth_date: '',
    birth_place: '',
    death_date: '',
    death_place: '',
    gender: '' as string,
    is_living: false,
    occupation: '',
  })
  const [saving, setSaving] = useState(false)

  async function handleSubmit() {
    if (!formData.given_names.trim()) return
    try {
      setSaving(true)
      const { personsApi } = await import('@/api/genealogy-research-api')
      await personsApi.create(projectId, {
        ...formData,
        ...(formData.gender ? { gender: formData.gender } : {}),
      } as any)
      toast.success('Person added')
      onCreated()
    } catch {
      toast.error(t('genealogyResearchPageContent.failedToAddPerson'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-earth-800 rounded-xl max-w-lg w-full p-6 max-h-[90vh] overflow-y-auto">
        <h2 className="text-xl font-bold mb-4 text-earth-900 dark:text-white">Add Person</h2>
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-earth-600 dark:text-earth-300 mb-1">Given Names *</label>
              <input type="text" value={formData.given_names} onChange={e => setFormData(p => ({ ...p, given_names: e.target.value }))}
                className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-medium text-earth-600 dark:text-earth-300 mb-1">Surname</label>
              <input type="text" value={formData.surname} onChange={e => setFormData(p => ({ ...p, surname: e.target.value }))}
                className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-sm" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-earth-600 dark:text-earth-300 mb-1">Gender</label>
            <select value={formData.gender} onChange={e => setFormData(p => ({ ...p, gender: e.target.value }))}
              className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-sm">
              <option value="">Unknown</option>
              <option value="male">Male</option>
              <option value="female">Female</option>
              <option value="other">Other</option>
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-earth-600 dark:text-earth-300 mb-1">Birth Date</label>
              <input type="text" value={formData.birth_date} onChange={e => setFormData(p => ({ ...p, birth_date: e.target.value }))}
                placeholder="e.g., 15 Mar 1845" className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-medium text-earth-600 dark:text-earth-300 mb-1">Birth Place</label>
              <input type="text" value={formData.birth_place} onChange={e => setFormData(p => ({ ...p, birth_place: e.target.value }))}
                className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-sm" />
            </div>
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={formData.is_living} onChange={e => setFormData(p => ({ ...p, is_living: e.target.checked }))} className="rounded" />
            <span className="text-earth-700 dark:text-earth-300">Person is living</span>
          </label>
          {!formData.is_living && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-earth-600 dark:text-earth-300 mb-1">Death Date</label>
                <input type="text" value={formData.death_date} onChange={e => setFormData(p => ({ ...p, death_date: e.target.value }))}
                  className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-medium text-earth-600 dark:text-earth-300 mb-1">Death Place</label>
                <input type="text" value={formData.death_place} onChange={e => setFormData(p => ({ ...p, death_place: e.target.value }))}
                  className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-sm" />
              </div>
            </div>
          )}
          <div>
            <label className="block text-xs font-medium text-earth-600 dark:text-earth-300 mb-1">Occupation</label>
            <input type="text" value={formData.occupation} onChange={e => setFormData(p => ({ ...p, occupation: e.target.value }))}
              className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-sm" />
          </div>
        </div>
        <div className="flex justify-end gap-3 mt-6">
          <button onClick={onClose} className="px-4 py-2 text-earth-600 hover:text-earth-800 dark:text-earth-300">Cancel</button>
          <button onClick={handleSubmit} disabled={!formData.given_names.trim() || saving}
            className="px-4 py-2 bg-amber-600 text-white rounded-lg hover:bg-amber-700 disabled:opacity-50">
            {saving ? 'Adding...' : 'Add Person'}
          </button>
        </div>
      </div>
    </div>
  )
}

// ============================================================================
// Documents Tab
// ============================================================================

function DocumentsTab({ projectId }: { projectId: number }) {
  const { t } = useTranslation();
  const [documents, setDocuments] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState('')

  useEffect(() => {
    loadDocuments()
  }, [projectId, typeFilter])

  async function loadDocuments() {
    try {
      setLoading(true)
      const { documentsApi } = await import('@/api/genealogy-research-api')
      const data = await documentsApi.list(projectId, { ...(typeFilter ? { document_type: typeFilter } : {}), ...(search ? { search: search } : {}),})
      setDocuments(data)
    } catch {
      toast.error(t('genealogyResearchPageContent.failedToLoadDocuments'))
    } finally {
      setLoading(false)
    }
  }

  const documentTypes = [
    'birth_certificate', 'death_certificate', 'marriage_certificate', 'census_record',
    'immigration_record', 'military_record', 'photograph', 'letter', 'newspaper_clipping',
  ]

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3 flex-wrap">
        <div className="flex-1 min-w-[200px]">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-earth-500 dark:text-earth-300" />
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && loadDocuments()}
              placeholder="Search documents..."
              aria-label="Search documents"
              className="w-full pl-9 pr-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-sm"
            />
          </div>
        </div>
        <select
          value={typeFilter}
          onChange={e => setTypeFilter(e.target.value)}
          className="px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-sm"
        >
          <option value="">All Types</option>
          {documentTypes.map(t => (
            <option key={t} value={t}>{t.replace(/_/g, ' ')}</option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="flex justify-center py-12"><Loader className="w-6 h-6 animate-spin" /></div>
      ) : documents.length === 0 ? (
        <div className="text-center py-12 bg-white dark:bg-earth-800 rounded-xl border border-earth-200 dark:border-earth-700">
          <FileText className="w-12 h-12 mx-auto text-earth-500 dark:text-earth-300 mb-3" />
          <p className="text-earth-600 dark:text-earth-300">{t('genealogyResearchPageContent.noDocumentsFoundUploadFamily')}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {documents.map((doc: any) => (
            <div key={doc.id} className="bg-white dark:bg-earth-800 rounded-lg border border-earth-200 dark:border-earth-700 p-4">
              <div className="flex items-start gap-3">
                <FileText className="w-8 h-8 text-amber-500 flex-shrink-0" />
                <div className="min-w-0">
                  <p className="font-medium text-sm text-earth-900 dark:text-white truncate">{doc.title}</p>
                  <p className="text-xs text-earth-600 dark:text-earth-300 mt-0.5">{doc.document_type.replace(/_/g, ' ')}</p>
                  {doc.document_date && <p className="text-xs text-earth-500 dark:text-earth-300 mt-0.5">{doc.document_date}</p>}
                </div>
              </div>
              <div className="flex items-center gap-2 mt-3">
                <span className={`text-[10px] px-2 py-0.5 rounded-full ${
                  doc.status === 'verified' ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300' :
                  doc.status === 'ocr_complete' ? 'bg-earth-100 dark:bg-earth-800/30 text-lsc-orange dark:text-lsc-orange-light' :
                  'bg-earth-100 dark:bg-earth-700 text-earth-600 dark:text-earth-300'
                }`}>
                  {doc.status.replace(/_/g, ' ')}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

// ============================================================================
// Timeline Tab
// ============================================================================

function TimelineTab({ projectId }: { projectId: number }) {
  const { t } = useTranslation();
  const [events, setEvents] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadTimeline()
  }, [projectId])

  async function loadTimeline() {
    try {
      setLoading(true)
      const { personsApi } = await import('@/api/genealogy-research-api')
      const persons = await personsApi.list(projectId)
      // Load timelines for all persons
      const allEvents: any[] = []
      for (const person of persons.slice(0, 20)) {
        try {
          const timeline = await personsApi.getTimeline(projectId, person.id)
          if (timeline.events) {
            allEvents.push(...timeline.events.map((e: any) => ({
              ...e,
              person_name: `${person.given_names} ${person.surname || ''}`.trim(),
            })))
          }
        } catch {
          // Skip persons without timeline events
        }
      }
      allEvents.sort((a, b) => (a.event_date || '').localeCompare(b.event_date || ''))
      setEvents(allEvents)
    } catch {
      toast.error(t('genealogyResearchPageContent.failedToLoadTimeline'))
    } finally {
      setLoading(false)
    }
  }

  const eventTypeColors: Record<string, string> = {
    birth: 'bg-green-500',
    death: 'bg-earth-500',
    marriage: 'bg-pink-500',
    immigration: 'bg-earth-500',
    military_service: 'bg-red-500',
    education: 'bg-purple-500',
    occupation: 'bg-amber-500',
    residence: 'bg-teal-500',
  }

  if (loading) {
    return <div className="flex justify-center py-12"><Loader className="w-6 h-6 animate-spin" /></div>
  }

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-semibold text-earth-900 dark:text-white">Family Timeline</h2>
      {events.length === 0 ? (
        <div className="text-center py-12 bg-white dark:bg-earth-800 rounded-xl border border-earth-200 dark:border-earth-700">
          <Clock className="w-12 h-12 mx-auto text-earth-500 dark:text-earth-300 mb-3" />
          <p className="text-earth-600 dark:text-earth-300">{t('genealogyResearchPageContent.noTimelineEventsYetAdd')}</p>
        </div>
      ) : (
        <div className="relative">
          <div className="absolute left-6 top-0 bottom-0 w-0.5 bg-earth-200 dark:bg-earth-700" />
          <div className="space-y-6">
            {events.map((event: any, i: number) => (
              <div key={`${event.id}-${i}`} className="relative flex gap-4 pl-4">
                <div className={`w-5 h-5 rounded-full ${eventTypeColors[event.event_type] || 'bg-earth-400'} flex-shrink-0 z-10 ring-4 ring-white dark:ring-earth-900`} />
                <div className="bg-white dark:bg-earth-800 rounded-lg border border-earth-200 dark:border-earth-700 p-4 flex-1">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-medium text-amber-600 dark:text-amber-400">
                      {event.event_date || 'Unknown date'}
                    </span>
                    <span className="text-[10px] px-2 py-0.5 bg-earth-100 dark:bg-earth-700 rounded-full text-earth-600 dark:text-earth-300">
                      {event.event_type.replace(/_/g, ' ')}
                    </span>
                  </div>
                  <p className="font-medium text-sm text-earth-900 dark:text-white">{event.title}</p>
                  <p className="text-xs text-earth-600 dark:text-earth-300 mt-1">{event.person_name}</p>
                  {event.location && (
                    <p className="text-xs text-earth-500 dark:text-earth-300 mt-1 flex items-center gap-1">
                      <Globe className="w-3 h-3" /> {event.location}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

// ============================================================================
// Research Notes Tab (enhanced with creation, resolution, search)
// ============================================================================

function ResearchNotesTab({ projectId }: { projectId: number }) {
  const { t } = useTranslation();
  const [notes, setNotes] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [showAddNote, setShowAddNote] = useState(false)
  const [typeFilter, setTypeFilter] = useState('')
  const [unresolvedOnly, setUnresolvedOnly] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')

  useEffect(() => {
    loadNotes()
  }, [projectId, typeFilter, unresolvedOnly])

  async function loadNotes() {
    try {
      setLoading(true)
      const { researchNotesApi } = await import('@/api/genealogy-research-api')
      const data = await researchNotesApi.list(projectId, {
        ...(typeFilter ? { note_type: typeFilter } : {}),
        ...(unresolvedOnly ? { unresolved_only: true } : {}),
      })
      setNotes(data)
    } catch {
      toast.error(t('genealogyResearchPageContent.failedToLoadNotes'))
    } finally {
      setLoading(false)
    }
  }

  async function handleToggleResolved(note: any) {
    try {
      const { researchNotesApi } = await import('@/api/genealogy-research-api')
      await researchNotesApi.update(projectId, note.id, { is_resolved: !note.is_resolved })
      toast.success(note.is_resolved ? 'Marked as unresolved' : 'Marked as resolved')
      loadNotes()
    } catch {
      toast.error(t('genealogyResearchPageContent.failedToUpdateNote'))
    }
  }

  async function handleTogglePinned(note: any) {
    try {
      const { researchNotesApi } = await import('@/api/genealogy-research-api')
      await researchNotesApi.update(projectId, note.id, { is_pinned: !note.is_pinned })
      loadNotes()
    } catch {
      toast.error(t('genealogyResearchPageContent.failedToUpdateNote2'))
    }
  }

  const noteTypeIcons: Record<string, React.ReactNode> = {
    observation: <Eye className="w-4 h-4 text-earth-500" />,
    hypothesis: <Lightbulb className="w-4 h-4 text-amber-500" />,
    brick_wall: <AlertTriangle className="w-4 h-4 text-red-500" />,
    breakthrough: <Star className="w-4 h-4 text-green-500" />,
    question: <Search className="w-4 h-4 text-purple-500" />,
    todo: <Check className="w-4 h-4 text-earth-600 dark:text-earth-300" />,
  }

  const noteTypeColors: Record<string, string> = {
    observation: 'border-l-blue-400',
    hypothesis: 'border-l-amber-400',
    brick_wall: 'border-l-red-500',
    breakthrough: 'border-l-green-500',
    question: 'border-l-purple-400',
    todo: 'border-l-earth-400',
  }

  const filteredNotes = searchQuery
    ? notes.filter(n =>
        n.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        n.content.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : notes

  const unresolvedCount = notes.filter(n => !n.is_resolved).length

  if (loading) {
    return <div className="flex justify-center py-12"><Loader className="w-6 h-6 animate-spin" /></div>
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-earth-900 dark:text-white">Research Notes</h2>
          {unresolvedCount > 0 && (
            <p className="text-sm text-amber-600 dark:text-amber-400 mt-0.5">
              {unresolvedCount} unresolved note{unresolvedCount !== 1 ? 's' : ''}
            </p>
          )}
        </div>
        <button
          onClick={() => setShowAddNote(true)}
          className="flex items-center gap-2 px-3 py-2 bg-amber-600 text-white rounded-lg hover:bg-amber-700 text-sm"
        >
          <Plus className="w-4 h-4" />
          Add Note
        </button>
      </div>

      {/* Filters */}
      <div className="flex gap-3 flex-wrap">
        <div className="relative flex-1 min-w-[180px]">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-earth-500 dark:text-earth-300" />
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Filter notes..."
            aria-label="Filter notes"
            className="w-full pl-9 pr-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-sm text-earth-900 dark:text-white"
          />
        </div>
        <select value={typeFilter} onChange={e => setTypeFilter(e.target.value)}
          className="px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-sm text-earth-900 dark:text-white">
          <option value="">All Types</option>
          {['observation', 'hypothesis', 'brick_wall', 'breakthrough', 'question', 'todo'].map(t => (
            <option key={t} value={t}>{t.replace(/_/g, ' ')}</option>
          ))}
        </select>
        <label className="flex items-center gap-2 text-sm text-earth-700 dark:text-earth-300 cursor-pointer">
          <input type="checkbox" checked={unresolvedOnly} onChange={e => setUnresolvedOnly(e.target.checked)} className="rounded accent-amber-500" />
          Unresolved only
        </label>
      </div>

      {filteredNotes.length === 0 ? (
        <div className="text-center py-12 bg-white dark:bg-earth-800 rounded-xl border border-earth-200 dark:border-earth-700">
          <MessageSquare className="w-12 h-12 mx-auto text-earth-500 dark:text-earth-300 mb-3" />
          <p className="text-earth-600 dark:text-earth-300 mb-4">
            {notes.length === 0
              ? 'No research notes yet. Document your findings, hypotheses, and brick walls.'
              : 'No notes match your current filters.'}
          </p>
          {notes.length === 0 && (
            <button onClick={() => setShowAddNote(true)} className="px-4 py-2 bg-amber-600 text-white rounded-lg hover:bg-amber-700">
              Add First Note
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {filteredNotes.map((note: any) => (
            <div key={note.id} className={`bg-white dark:bg-earth-800 rounded-lg border-l-4 border border-earth-200 dark:border-earth-700 p-4 ${
              note.is_pinned ? 'border-l-amber-400 !border-amber-200 dark:border-amber-800 dark:!border-amber-800' : (noteTypeColors[note.note_type] || 'border-l-earth-400')
            } ${note.is_resolved ? 'opacity-60' : ''}`}>
              <div className="flex items-start gap-3">
                <div className="flex-shrink-0 mt-0.5">
                  {noteTypeIcons[note.note_type] || <MessageSquare className="w-4 h-4 text-earth-500 dark:text-earth-300" />}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h4 className={`font-medium text-sm ${note.is_resolved ? 'line-through text-earth-600' : 'text-earth-900 dark:text-white'}`}>
                      {note.title}
                    </h4>
                    {note.is_pinned && <Star className="w-3 h-3 text-amber-500" />}
                    {note.is_resolved && <span className="text-[10px] px-1.5 py-0.5 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 rounded-full">Resolved</span>}
                    {note.priority > 0 && (
                      <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${
                        note.priority >= 2 ? 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300' :
                        note.priority >= 1 ? 'bg-amber-100 text-amber-700' : 'bg-earth-100 dark:bg-earth-700 text-earth-600 dark:text-earth-300'
                      }`}>
                        {['Low', 'Medium', 'High'][note.priority]} priority
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-earth-600 dark:text-earth-300 mt-1 line-clamp-2">{note.content}</p>
                  <div className="flex items-center gap-3 mt-2 text-[10px] text-earth-500 dark:text-earth-300">
                    <span className="capitalize">{note.note_type.replace(/_/g, ' ')}</span>
                    <span>{new Date(note.created_at).toLocaleDateString()}</span>
                  </div>
                </div>
                <div className="flex gap-1 flex-shrink-0">
                  <button
                    onClick={() => handleToggleResolved(note)}
                    className={`p-1.5 rounded hover:bg-earth-50 dark:bg-earth-900 dark:hover:bg-earth-700 ${note.is_resolved ? 'text-green-500' : 'text-earth-500 dark:text-earth-300'}`}
                    title={note.is_resolved ? 'Mark unresolved' : 'Mark resolved'}
                  >
                    {note.is_resolved ? <CheckCircle className="w-4 h-4" /> : <Circle className="w-4 h-4" />}
                  </button>
                  <button
                    onClick={() => handleTogglePinned(note)}
                    className={`p-1.5 rounded hover:bg-earth-50 dark:bg-earth-900 dark:hover:bg-earth-700 ${note.is_pinned ? 'text-amber-500' : 'text-earth-500 dark:text-earth-300'}`}
                    title={note.is_pinned ? 'Unpin' : 'Pin note'}
                  >
                    <Star className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {showAddNote && (
        <AddNoteModal
          projectId={projectId}
          onClose={() => setShowAddNote(false)}
          onCreated={() => { setShowAddNote(false); loadNotes() }}
        />
      )}
    </div>
  )
}

function AddNoteModal({ projectId, onClose, onCreated }: {
  projectId: number
  onClose: () => void
  onCreated: () => void
}) {
  const { t } = useTranslation()
  const [formData, setFormData] = useState({
    title: '',
    content: '',
    note_type: 'observation',
    priority: 1,
    is_pinned: false,
    sources: '',
  })
  const [saving, setSaving] = useState(false)

  async function handleSubmit() {
    if (!formData.title.trim() || !formData.content.trim()) return
    try {
      setSaving(true)
      const { researchNotesApi } = await import('@/api/genealogy-research-api')
      await researchNotesApi.create(projectId, {
        ...formData,
        project_id: projectId,
        is_resolved: false,
      } as any)
      toast.success('Research note created')
      onCreated()
    } catch {
      toast.error(t('genealogyResearchPageContent.failedToCreateNote'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-earth-800 rounded-xl max-w-lg w-full p-6 max-h-[90vh] overflow-y-auto">
        <h2 className="text-xl font-bold mb-5 text-earth-900 dark:text-white">New Research Note</h2>
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-earth-600 dark:text-earth-300 mb-1">Title *</label>
            <input type="text" value={formData.title} onChange={e => setFormData(p => ({ ...p, title: e.target.value }))}
              placeholder={t('genealogyResearchPageContent.briefTitleForThisNote')}
              className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-medium text-earth-600 dark:text-earth-300 mb-1">Note Type</label>
            <select value={formData.note_type} onChange={e => setFormData(p => ({ ...p, note_type: e.target.value }))}
              className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-sm">
              {[
                { value: 'observation', label: t('genealogyResearchPageContent.observationWhatYouFound') },
                { value: 'hypothesis', label: t('genealogyResearchPageContent.hypothesisTheoryToTest') },
                { value: 'brick_wall', label: t('genealogyResearchPageContent.brickWallResearchObstacle') },
                { value: 'breakthrough', label: 'Breakthrough – Key discovery' },
                { value: 'question', label: 'Question – Open question' },
                { value: 'todo', label: 'To-Do – Action item' },
              ].map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-earth-600 dark:text-earth-300 mb-1">Content *</label>
            <textarea value={formData.content} onChange={e => setFormData(p => ({ ...p, content: e.target.value }))}
              rows={5} placeholder={t('genealogyResearchPageContent.detailedNoteContentObservationsOr')}
              className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-sm resize-none" />
          </div>
          <div>
            <label className="block text-xs font-medium text-earth-600 dark:text-earth-300 mb-1">
              Priority: {['Low', 'Medium', 'High'][formData.priority]}
            </label>
            <input type="range" min={0} max={2} value={formData.priority}
              onChange={e => setFormData(p => ({ ...p, priority: Number(e.target.value) }))}
              className="w-full accent-amber-500" />
          </div>
          <div>
            <label className="block text-xs font-medium text-earth-600 dark:text-earth-300 mb-1">Sources</label>
            <input type="text" value={formData.sources} onChange={e => setFormData(p => ({ ...p, sources: e.target.value }))}
              placeholder={t('genealogyResearchPageContent.documentIdsUrlsOrCitations')}
              className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-sm" />
          </div>
          <label className="flex items-center gap-2 text-sm text-earth-700 dark:text-earth-300 cursor-pointer">
            <input type="checkbox" checked={formData.is_pinned} onChange={e => setFormData(p => ({ ...p, is_pinned: e.target.checked }))} className="rounded accent-amber-500" />
            Pin this note to the top
          </label>
        </div>
        <div className="flex justify-end gap-3 mt-6">
          <button onClick={onClose} className="px-4 py-2 text-earth-600 dark:text-earth-300 hover:text-earth-800">Cancel</button>
          <button onClick={handleSubmit} disabled={!formData.title.trim() || !formData.content.trim() || saving}
            className="px-5 py-2 bg-amber-600 text-white rounded-lg hover:bg-amber-700 disabled:opacity-50 font-medium">
            {saving ? 'Saving...' : 'Save Note'}
          </button>
        </div>
      </div>
    </div>
  )
}

// ============================================================================
// Record Links Tab
// ============================================================================

function RecordLinksTab({ projectId }: { projectId: number }) {
  const { t } = useTranslation();
  const [links, setLinks] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [analyzing, setAnalyzing] = useState(false)

  useEffect(() => {
    loadLinks()
  }, [projectId])

  async function loadLinks() {
    try {
      setLoading(true)
      const { recordLinkingApi } = await import('@/api/genealogy-research-api')
      const data = await recordLinkingApi.list(projectId)
      setLinks(data)
    } catch {
      toast.error(t('genealogyResearchPageContent.failedToLoadRecordLinks'))
    } finally {
      setLoading(false)
    }
  }

  async function handleAnalyze() {
    try {
      setAnalyzing(true)
      const { recordLinkingApi } = await import('@/api/genealogy-research-api')
      const newLinks = await recordLinkingApi.analyze(projectId)
      toast.success(`Found ${newLinks.length} potential matches`)
      loadLinks()
    } catch {
      toast.error('Analysis failed')
    } finally {
      setAnalyzing(false)
    }
  }

  async function handleReview(linkId: number, status: string) {
    try {
      const { recordLinkingApi } = await import('@/api/genealogy-research-api')
      await recordLinkingApi.review(projectId, linkId, { status })
      toast.success(status === 'confirmed' ? 'Link confirmed' : 'Link rejected')
      loadLinks()
    } catch {
      toast.error('Review failed')
    }
  }

  if (loading) {
    return <div className="flex justify-center py-12"><Loader className="w-6 h-6 animate-spin" /></div>
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-earth-900 dark:text-white">Record Linking Engine</h2>
        <button
          onClick={handleAnalyze}
          disabled={analyzing}
          className="flex items-center gap-2 px-3 py-2 bg-amber-600 text-white rounded-lg hover:bg-amber-700 text-sm disabled:opacity-50"
        >
          {analyzing ? <Loader className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
          {analyzing ? 'Analyzing...' : 'Find Matches'}
        </button>
      </div>

      <p className="text-sm text-earth-600 dark:text-earth-300">
        The record linking engine uses fuzzy matching to automatically suggest connections between people and documents based on name, date, and location similarity.
      </p>

      {links.length === 0 ? (
        <div className="text-center py-12 bg-white dark:bg-earth-800 rounded-xl border border-earth-200 dark:border-earth-700">
          <Link2 className="w-12 h-12 mx-auto text-earth-500 dark:text-earth-300 mb-3" />
          <p className="text-earth-600 dark:text-earth-300">{t('genealogyResearchPageContent.noRecordLinksYetClick')}</p>
        </div>
      ) : (
        <div className="space-y-3">
          {links.map((link: any) => (
            <div key={link.id} className="bg-white dark:bg-earth-800 rounded-lg border border-earth-200 dark:border-earth-700 p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold ${
                    link.similarity_score >= 0.8 ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300' :
                    link.similarity_score >= 0.6 ? 'bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300' :
                    'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300'
                  }`}>
                    {Math.round(link.similarity_score * 100)}%
                  </div>
                  <div>
                    <p className="text-sm font-medium text-earth-900 dark:text-white">
                      {link.source_person_id ? `Person #${link.source_person_id}` : `Doc #${link.source_document_id}`}
                      {' '}<ArrowRight className="w-3 h-3 inline" />{' '}
                      {link.target_person_id ? `Person #${link.target_person_id}` : `Doc #${link.target_document_id}`}
                    </p>
                    {link.match_reasons && (
                      <p className="text-xs text-earth-600 dark:text-earth-300 mt-0.5">
                        Matched: {JSON.parse(link.match_reasons).join(', ')}
                      </p>
                    )}
                  </div>
                </div>
                {link.status === 'suggested' && (
                  <div className="flex gap-2">
                    <button onClick={() => handleReview(link.id, 'confirmed')}
                      className="p-1.5 text-green-600 hover:bg-green-50 dark:bg-green-900/20 rounded" title="Confirm">
                      <Check className="w-4 h-4" />
                    </button>
                    <button onClick={() => handleReview(link.id, 'rejected')}
                      className="p-1.5 text-red-600 hover:bg-red-50 dark:bg-red-900/20 rounded" title="Reject">
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                )}
                {link.status !== 'suggested' && (
                  <span className={`text-xs px-2 py-0.5 rounded-full ${
                    link.status === 'confirmed' ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300' : 'bg-red-100 text-red-700'
                  }`}>
                    {link.status}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

// ============================================================================
// DNA Tab
// ============================================================================

function DNATab({ projectId }: { projectId: number }) {
  const { t } = useTranslation();
  const [profiles, setProfiles] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadProfiles()
  }, [projectId])

  async function loadProfiles() {
    try {
      setLoading(true)
      const { dnaApi } = await import('@/api/genealogy-research-api')
      const data = await dnaApi.listProfiles(projectId)
      setProfiles(data)
    } catch {
      toast.error(t('genealogyResearchPageContent.failedToLoadDnaProfiles'))
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return <div className="flex justify-center py-12"><Loader className="w-6 h-6 animate-spin" /></div>
  }

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-semibold text-earth-900 dark:text-white">DNA Matching Interface</h2>
      <div className="bg-earth-50 dark:bg-earth-800/20 border border-earth-200 dark:border-earth-700 rounded-lg p-4">
        <p className="text-sm text-earth-800 dark:text-lsc-orange-light">
          <strong>Future Integration Ready.</strong> This interface is designed to integrate with DNA testing services
          (AncestryDNA, 23andMe, etc.). You can record DNA profiles and matches now, and full automated matching
          will be available in a future update.
        </p>
      </div>
      {profiles.length === 0 ? (
        <div className="text-center py-12 bg-white dark:bg-earth-800 rounded-xl border border-earth-200 dark:border-earth-700">
          <Dna className="w-12 h-12 mx-auto text-earth-500 dark:text-earth-300 mb-3" />
          <p className="text-earth-600 dark:text-earth-300">{t('genealogyResearchPageContent.noDnaProfilesYetAdd')}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {profiles.map((profile: any) => (
            <div key={profile.id} className="bg-white dark:bg-earth-800 rounded-lg border border-earth-200 dark:border-earth-700 p-4">
              <div className="flex items-center gap-3 mb-2">
                <Dna className="w-5 h-5 text-purple-500" />
                <span className="font-medium text-sm text-earth-900 dark:text-white">
                  {profile.test_type.replace(/_/g, ' ').toUpperCase()}
                </span>
              </div>
              {profile.testing_company && <p className="text-xs text-earth-600 dark:text-earth-300">Provider: {profile.testing_company}</p>}
              {profile.haplogroup && <p className="text-xs text-earth-600 dark:text-earth-300">Haplogroup: {profile.haplogroup}</p>}
              {profile.kit_number && <p className="text-xs text-earth-600 dark:text-earth-300">Kit: {profile.kit_number}</p>}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

// ============================================================================
// Guidance Tab
// ============================================================================

function GuidanceTab({ projectId }: { projectId: number }) {
  const { t } = useTranslation();
  const [suggestions, setSuggestions] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [generating, setGenerating] = useState(false)

  useEffect(() => {
    loadSuggestions()
  }, [projectId])

  async function loadSuggestions() {
    try {
      setLoading(true)
      const { guidanceApi } = await import('@/api/genealogy-research-api')
      const data = await guidanceApi.list(projectId)
      setSuggestions(data)
    } catch {
      toast.error(t('genealogyResearchPageContent.failedToLoadSuggestions'))
    } finally {
      setLoading(false)
    }
  }

  async function handleGenerate() {
    try {
      setGenerating(true)
      const { guidanceApi } = await import('@/api/genealogy-research-api')
      const newSuggestions = await guidanceApi.generate(projectId)
      toast.success(`Generated ${newSuggestions.length} new suggestions`)
      loadSuggestions()
    } catch {
      toast.error(t('genealogyResearchPageContent.failedToGenerateSuggestions'))
    } finally {
      setGenerating(false)
    }
  }

  async function handleDismiss(id: number) {
    try {
      const { guidanceApi } = await import('@/api/genealogy-research-api')
      await guidanceApi.dismiss(projectId, id)
      setSuggestions(prev => prev.filter(s => s.id !== id))
    } catch {
      toast.error('Failed to dismiss')
    }
  }

  async function handleComplete(id: number) {
    try {
      const { guidanceApi } = await import('@/api/genealogy-research-api')
      await guidanceApi.complete(projectId, id)
      setSuggestions(prev => prev.filter(s => s.id !== id))
      toast.success('Marked as completed')
    } catch {
      toast.error('Failed to complete')
    }
  }

  const priorityLabels = ['Low', 'Medium', 'High']
  const priorityColors = ['text-earth-600 dark:text-earth-300', 'text-amber-500', 'text-red-500']

  if (loading) {
    return <div className="flex justify-center py-12"><Loader className="w-6 h-6 animate-spin" /></div>
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-earth-900 dark:text-white">Research Guidance</h2>
          <p className="text-sm text-earth-600 dark:text-earth-300">{t('genealogyResearchPageContent.aiPoweredSuggestionsForYour')}</p>
        </div>
        <button
          onClick={handleGenerate}
          disabled={generating}
          className="flex items-center gap-2 px-3 py-2 bg-amber-600 text-white rounded-lg hover:bg-amber-700 text-sm disabled:opacity-50"
        >
          {generating ? <Loader className="w-4 h-4 animate-spin" /> : <Lightbulb className="w-4 h-4" />}
          {generating ? 'Generating...' : 'Generate Suggestions'}
        </button>
      </div>

      {suggestions.length === 0 ? (
        <div className="text-center py-12 bg-white dark:bg-earth-800 rounded-xl border border-earth-200 dark:border-earth-700">
          <Lightbulb className="w-12 h-12 mx-auto text-earth-500 dark:text-earth-300 mb-3" />
          <p className="text-earth-600 dark:text-earth-300">{t('genealogyResearchPageContent.noActiveSuggestionsClickQuot')}</p>
        </div>
      ) : (
        <div className="space-y-3">
          {suggestions.map((s: any) => (
            <div key={s.id} className="bg-white dark:bg-earth-800 rounded-lg border border-earth-200 dark:border-earth-700 p-5">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-3">
                  <Lightbulb className="w-5 h-5 text-amber-500 mt-0.5 flex-shrink-0" />
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <h4 className="font-medium text-sm text-earth-900 dark:text-white">{s.title}</h4>
                      <span className={`text-[10px] font-medium ${priorityColors[s.priority]}`}>
                        {priorityLabels[s.priority]}
                      </span>
                    </div>
                    <p className="text-sm text-earth-600 dark:text-earth-300">{s.description}</p>
                    {s.rationale && (
                      <p className="text-xs text-earth-500 dark:text-earth-300 mt-2 italic">{s.rationale}</p>
                    )}
                    <div className="flex gap-3 mt-3 text-xs">
                      {s.suggested_database && (
                        <span className="px-2 py-0.5 bg-earth-50 dark:bg-earth-800/20 text-lsc-orange dark:text-lsc-orange-light rounded">
                          {s.suggested_database}
                        </span>
                      )}
                      {s.suggested_record_type && (
                        <span className="px-2 py-0.5 bg-green-50 dark:bg-green-900/20 text-green-600 rounded">
                          {s.suggested_record_type.replace(/_/g, ' ')}
                        </span>
                      )}
                      {s.suggested_location && (
                        <span className="px-2 py-0.5 bg-purple-50 dark:bg-purple-900/20 text-purple-600 rounded flex items-center gap-1">
                          <Globe className="w-3 h-3" /> {s.suggested_location}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                <div className="flex gap-1 flex-shrink-0">
                  <button onClick={() => handleComplete(s.id)}
                    className="p-1.5 text-green-600 hover:bg-green-50 dark:bg-green-900/20 rounded" title="Mark completed">
                    <Check className="w-4 h-4" />
                  </button>
                  <button onClick={() => handleDismiss(s.id)}
                    className="p-1.5 text-earth-500 dark:text-earth-300 hover:bg-earth-50 dark:bg-earth-900 dark:hover:bg-earth-800 rounded" title="Dismiss">
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

// ============================================================================
// Search Tab (full-text search across project entities)
// ============================================================================

function ProjectSearchTab({ projectId }: { projectId: number }) {
  const { t } = useTranslation();
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<SearchResult[]>([])
  const [loading, setLoading] = useState(false)
  const [searched, setSearched] = useState(false)
  const [searchPersons, setSearchPersons] = useState(true)
  const [searchDocuments, setSearchDocuments] = useState(true)
  const [searchNotes, setSearchNotes] = useState(true)

  async function handleSearch() {
    if (!query.trim()) return
    try {
      setLoading(true)
      setSearched(true)
      const response = await genealogySearchApi.search(projectId, query, {
        search_persons: searchPersons,
        search_documents: searchDocuments,
        search_notes: searchNotes,
      }) as { query: string; total_results: number; results: SearchResult[] }
      setResults(response.results || [])
    } catch {
      toast.error('Search failed')
    } finally {
      setLoading(false)
    }
  }

  const typeColors: Record<string, string> = {
    person: 'bg-earth-100 text-lsc-orange dark:bg-earth-800/30 dark:text-lsc-orange-light',
    document: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300',
    note: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300',
  }
  const typeIcons: Record<string, React.ReactNode> = {
    person: <Users className="w-4 h-4 text-earth-500" />,
    document: <FileText className="w-4 h-4 text-amber-500" />,
    note: <MessageSquare className="w-4 h-4 text-purple-500" />,
  }

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-lg font-semibold text-earth-900 dark:text-white mb-1">Full-Text Search</h2>
        <p className="text-sm text-earth-600 dark:text-earth-300">
          Search across all persons, documents (including OCR text), and research notes in this project.
        </p>
      </div>

      {/* Search Input */}
      <div className="bg-white dark:bg-earth-800 rounded-xl border border-earth-200 dark:border-earth-700 p-5">
        <div className="flex gap-3 mb-4">
          <div className="flex-1 relative">
            <Search className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-earth-500 dark:text-earth-300" />
            <input
              type="text"
              value={query}
              onChange={e => setQuery(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleSearch()}
              placeholder={t('genealogyResearchPageContent.searchNamesDatesPlacesDocument')}
              aria-label={t('genealogyResearchPageContent.searchNamesDatesPlacesDocument2')}
              className="w-full pl-10 pr-4 py-2.5 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white"
            />
          </div>
          <button
            onClick={handleSearch}
            disabled={!query.trim() || loading}
            className="px-5 py-2.5 bg-amber-600 text-white rounded-lg hover:bg-amber-700 disabled:opacity-50 font-medium flex items-center gap-2"
          >
            {loading ? <Loader className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
            Search
          </button>
        </div>

        {/* Search Scope */}
        <div className="flex gap-4 text-sm">
          <label className="flex items-center gap-2 text-earth-700 dark:text-earth-300 cursor-pointer">
            <input type="checkbox" checked={searchPersons} onChange={e => setSearchPersons(e.target.checked)} className="rounded accent-amber-500" />
            Persons
          </label>
          <label className="flex items-center gap-2 text-earth-700 dark:text-earth-300 cursor-pointer">
            <input type="checkbox" checked={searchDocuments} onChange={e => setSearchDocuments(e.target.checked)} className="rounded accent-amber-500" />
            Documents
          </label>
          <label className="flex items-center gap-2 text-earth-700 dark:text-earth-300 cursor-pointer">
            <input type="checkbox" checked={searchNotes} onChange={e => setSearchNotes(e.target.checked)} className="rounded accent-amber-500" />
            Notes
          </label>
        </div>
      </div>

      {/* Results */}
      {loading ? (
        <div className="flex justify-center py-12">
          <Loader className="w-6 h-6 animate-spin text-amber-500" />
        </div>
      ) : searched && results.length === 0 ? (
        <div className="text-center py-12 bg-white dark:bg-earth-800 rounded-xl border border-earth-200 dark:border-earth-700">
          <Search className="w-12 h-12 mx-auto text-earth-300 mb-3" />
          <p className="text-earth-600 dark:text-earth-300">No results found for "{query}"</p>
          <p className="text-earth-500 dark:text-earth-300 text-sm mt-1">{t('genealogyResearchPageContent.tryDifferentSearchTermsOr')}</p>
        </div>
      ) : results.length > 0 ? (
        <div className="space-y-3">
          <p className="text-sm text-earth-600 dark:text-earth-300">{results.length} result{results.length !== 1 ? 's' : ''} for "{query}"</p>
          {results.map((result, i) => (
            <div key={`${result.result_type}-${result.id}-${i}`}
              className="bg-white dark:bg-earth-800 rounded-lg border border-earth-200 dark:border-earth-700 p-4">
              <div className="flex items-start gap-3">
                <div className="flex-shrink-0 mt-0.5">
                  {typeIcons[result.result_type] || <FileText className="w-4 h-4 text-earth-500 dark:text-earth-300" />}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <h4 className="font-medium text-sm text-earth-900 dark:text-white">{result.title}</h4>
                    <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${typeColors[result.result_type] || 'bg-earth-100 dark:bg-earth-700 text-earth-600 dark:text-earth-300'}`}>
                      {result.result_type}
                    </span>
                    {result.relevance_score > 0 && (
                      <span className="text-[10px] text-earth-500 dark:text-earth-300">
                        {Math.round(result.relevance_score * 100)}% relevance
                      </span>
                    )}
                  </div>
                  {result.snippet && (
                    <p className="text-xs text-earth-600 dark:text-earth-300 leading-relaxed"
                      dangerouslySetInnerHTML={{ __html: result.snippet.replace(/\*\*(.*?)\*\*/g, '<mark class="bg-amber-200 dark:bg-amber-900/50 px-0.5 rounded">$1</mark>') }}
                    />
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  )
}

// ============================================================================
// Settings Tab
// ============================================================================

function ProjectSettingsTab({ project, onUpdate: _onUpdate }: {
  project: ResearchProject
  onUpdate: (project: ResearchProject) => void
}) {
  const { t } = useTranslation()
  const [collaborators, setCollaborators] = useState<ProjectCollaborator[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadCollaborators()
  }, [project.id])

  async function loadCollaborators() {
    try {
      setLoading(true)
      const data = await collaboratorsApi.list(project.id)
      setCollaborators(data)
    } catch {
      toast.error(t('genealogyResearchPageContent.failedToLoadCollaborators'))
    } finally {
      setLoading(false)
    }
  }

  const roleColors: Record<string, string> = {
    owner: 'bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300',
    admin: 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300',
    editor: 'bg-earth-100 dark:bg-earth-800/30 text-lsc-orange dark:text-lsc-orange-light',
    viewer: 'bg-earth-100 dark:bg-earth-700 text-earth-700 dark:text-earth-200',
  }

  return (
    <div className="space-y-6 max-w-2xl">
      <div className="bg-white dark:bg-earth-800 rounded-xl border border-earth-200 dark:border-earth-700 p-6">
        <h3 className="font-semibold text-earth-900 dark:text-white mb-4">Project Settings</h3>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-earth-600 dark:text-earth-300 mb-1">Project Name</label>
            <p className="text-earth-900 dark:text-white">{project.name}</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-earth-600 dark:text-earth-300 mb-1">Visibility</label>
            <p className="text-earth-900 dark:text-white flex items-center gap-2">
              {project.is_public ? <Globe className="w-4 h-4 text-green-500" /> : <Shield className="w-4 h-4 text-earth-600 dark:text-earth-300" />}
              {project.is_public ? 'Public' : 'Private'}
            </p>
          </div>
          <div>
            <label className="block text-sm font-medium text-earth-600 dark:text-earth-300 mb-1">License</label>
            <p className="text-earth-900 dark:text-white">{project.default_license}</p>
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-earth-800 rounded-xl border border-earth-200 dark:border-earth-700 p-6">
        <h3 className="font-semibold text-earth-900 dark:text-white mb-4 flex items-center gap-2">
          <Users className="w-4 h-4" />
          Collaborators
        </h3>
        <p className="text-sm text-earth-600 dark:text-earth-300 mb-4">
          Team members with access to this research project. Permission levels: Owner (full control),
          Admin (manage members), Editor (add/edit data), Viewer (read-only).
        </p>
        {loading ? (
          <Loader className="w-5 h-5 animate-spin" />
        ) : (
          <div className="space-y-2">
            {collaborators.map(c => (
              <div key={c.id} className="flex items-center justify-between p-3 rounded-lg bg-earth-50 dark:bg-earth-700/50">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center text-sm font-medium text-amber-700 dark:text-amber-300">
                    U
                  </div>
                  <span className="text-sm text-earth-900 dark:text-white">User #{c.user_id}</span>
                </div>
                <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${roleColors[c.role] || roleColors.viewer}`}>
                  {c.role}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
