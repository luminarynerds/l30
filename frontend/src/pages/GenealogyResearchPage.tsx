import { useState, useEffect } from 'react'
import {
  GitBranch, FileText, Clock, Users, Search, Plus, ChevronRight,
  Lightbulb, Link2, Dna, FolderOpen, Settings, Eye, Edit3,
  Trash2, Check, X, AlertTriangle, Star, MessageSquare, Loader,
  Globe, BookOpen, ArrowRight, UserPlus, Shield, Filter, RefreshCw,
  Pin, CheckCircle, Circle
} from 'lucide-react'
import toast from 'react-hot-toast'
import { useAuth } from '@/contexts/AuthContext'
import {
  researchProjectsApi,
  collaboratorsApi,
  genealogySearchApi,
  type ResearchProject,
  type ProjectDashboard,
  type ProjectCollaborator,
  type SearchResult,
} from '@/api/genealogy-research-api'

type TabId = 'dashboard' | 'tree' | 'documents' | 'timeline' | 'notes' | 'record-links' | 'dna' | 'guidance' | 'settings'

export default function GenealogyResearchPage() {
  const { user } = useAuth()
  const [projects, setProjects] = useState<ResearchProject[]>([])
  const [selectedProject, setSelectedProject] = useState<ResearchProject | null>(null)
  const [activeTab, setActiveTab] = useState<TabId>('dashboard')
  const [loading, setLoading] = useState(true)
  const [showCreateModal, setShowCreateModal] = useState(false)

  useEffect(() => {
    loadProjects()
  }, [])

  async function loadProjects() {
    try {
      setLoading(true)
      const data = await researchProjectsApi.list()
      setProjects(data)
    } catch {
      toast.error('Failed to load research projects')
    } finally {
      setLoading(false)
    }
  }

  async function handleCreateProject(name: string, description: string, isPublic: boolean) {
    try {
      const project = await researchProjectsApi.create({ name, description, is_public: isPublic })
      setProjects(prev => [project, ...prev])
      setSelectedProject(project)
      setShowCreateModal(false)
      toast.success('Research project created')
    } catch {
      toast.error('Failed to create project')
    }
  }

  const tabs: { id: TabId; label: string; icon: React.ReactNode }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: <FolderOpen className="w-4 h-4" /> },
    { id: 'tree', label: 'Family Tree', icon: <GitBranch className="w-4 h-4" /> },
    { id: 'documents', label: 'Documents', icon: <FileText className="w-4 h-4" /> },
    { id: 'timeline', label: 'Timeline', icon: <Clock className="w-4 h-4" /> },
    { id: 'notes', label: 'Research Notes', icon: <MessageSquare className="w-4 h-4" /> },
    { id: 'record-links', label: 'Record Links', icon: <Link2 className="w-4 h-4" /> },
    { id: 'dna', label: 'DNA', icon: <Dna className="w-4 h-4" /> },
    { id: 'guidance', label: 'Guidance', icon: <Lightbulb className="w-4 h-4" /> },
    { id: 'settings', label: 'Settings', icon: <Settings className="w-4 h-4" /> },
  ]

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
            <p className="mt-2 text-earth-600 dark:text-earth-400">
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
            <GitBranch className="w-16 h-16 mx-auto text-earth-400 mb-4" />
            <h2 className="text-xl font-semibold text-earth-700 dark:text-earth-300 mb-2">
              No Research Projects Yet
            </h2>
            <p className="text-earth-500 dark:text-earth-400 mb-6 max-w-md mx-auto">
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
                  <p className="text-sm text-earth-600 dark:text-earth-400 mb-4 line-clamp-2">
                    {project.description}
                  </p>
                )}
                <div className="flex gap-4 text-xs text-earth-500 dark:text-earth-400">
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
          className="text-sm text-amber-600 hover:text-amber-700 font-medium"
        >
          All Projects
        </button>
        <ChevronRight className="w-4 h-4 text-earth-400" />
        <h1 className="text-2xl font-bold text-earth-900 dark:text-white">
          {selectedProject.name}
        </h1>
      </div>

      {/* Tabs */}
      <div className="border-b border-earth-200 dark:border-earth-700 mb-6 overflow-x-auto">
        <nav className="flex gap-1 -mb-px">
          {tabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 whitespace-nowrap transition-colors ${
                activeTab === tab.id
                  ? 'border-amber-500 text-amber-600 dark:text-amber-400'
                  : 'border-transparent text-earth-500 hover:text-earth-700 dark:text-earth-400 dark:hover:text-earth-300'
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
              className="w-full px-3 py-2 border border-earth-300 dark:border-earth-600 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white"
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
              placeholder="Brief description of your research goals..."
              className="w-full px-3 py-2 border border-earth-300 dark:border-earth-600 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white"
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
          <button onClick={onClose} className="px-4 py-2 text-earth-600 hover:text-earth-800 dark:text-earth-400">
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
      toast.error('Failed to load dashboard')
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
            <Users className="w-4 h-4 text-blue-500" />
            Recent People
          </h3>
          {dashboard.recent_persons.length === 0 ? (
            <p className="text-sm text-earth-500">No people added yet. Start building your family tree.</p>
          ) : (
            <div className="space-y-2">
              {dashboard.recent_persons.map(person => (
                <div key={person.id} className="flex items-center gap-3 p-2 rounded-lg hover:bg-earth-50 dark:hover:bg-earth-700">
                  <div className="w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center text-sm font-medium text-blue-600">
                    {person.given_names[0]}
                  </div>
                  <div>
                    <p className="text-sm font-medium text-earth-900 dark:text-white">
                      {person.given_names} {person.surname || ''}
                    </p>
                    <p className="text-xs text-earth-500">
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
            <p className="text-sm text-earth-500">No active suggestions. Add more people to generate research guidance.</p>
          ) : (
            <div className="space-y-3">
              {dashboard.active_guidance.map(suggestion => (
                <div key={suggestion.id} className="p-3 rounded-lg bg-amber-50 dark:bg-amber-900/10 border border-amber-200 dark:border-amber-800">
                  <div className="flex items-start gap-2">
                    <Lightbulb className="w-4 h-4 text-amber-500 mt-0.5 flex-shrink-0" />
                    <div>
                      <p className="text-sm font-medium text-earth-900 dark:text-white">{suggestion.title}</p>
                      <p className="text-xs text-earth-600 dark:text-earth-400 mt-1">{suggestion.description}</p>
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
        <p className="text-sm text-earth-500">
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
    blue: 'bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400',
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
      <p className="text-sm text-earth-500">{label}</p>
    </div>
  )
}

// ============================================================================
// Family Tree Tab
// ============================================================================

function FamilyTreeTab({ projectId }: { projectId: number }) {
  const [persons, setPersons] = useState<any[]>([])
  const [relationships, setRelationships] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [showAddPerson, setShowAddPerson] = useState(false)

  useEffect(() => {
    loadTree()
  }, [projectId])

  async function loadTree() {
    try {
      setLoading(true)
      const { personsApi, familyTreeApi } = await import('@/api/genealogy-research-api')
      const data = await familyTreeApi.get(projectId)
      setPersons(data.nodes || [])
      setRelationships(data.relationships || [])
    } catch {
      toast.error('Failed to load family tree')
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
          <GitBranch className="w-12 h-12 mx-auto text-earth-400 mb-3" />
          <p className="text-earth-600 dark:text-earth-400 mb-4">Your family tree is empty.</p>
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
            <div className="flex gap-6 text-xs text-earth-500">
              <span className="flex items-center gap-1">
                <span className="w-3 h-3 rounded-full bg-blue-400" /> Male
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
          <span className="text-[10px] px-1.5 py-0.5 bg-green-100 text-green-700 rounded">Living</span>
        )}
      </div>
      <p className="text-xs text-earth-500 dark:text-earth-400">
        {person.birth_date || '?'} &ndash; {person.is_living ? '' : (person.death_date || '?')}
      </p>
      <div className="flex gap-3 mt-2 text-[10px] text-earth-400">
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
      toast.error('Failed to add person')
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
              <label className="block text-xs font-medium text-earth-600 dark:text-earth-400 mb-1">Given Names *</label>
              <input type="text" value={formData.given_names} onChange={e => setFormData(p => ({ ...p, given_names: e.target.value }))}
                className="w-full px-3 py-2 border border-earth-300 dark:border-earth-600 rounded-lg bg-white dark:bg-earth-700 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-medium text-earth-600 dark:text-earth-400 mb-1">Surname</label>
              <input type="text" value={formData.surname} onChange={e => setFormData(p => ({ ...p, surname: e.target.value }))}
                className="w-full px-3 py-2 border border-earth-300 dark:border-earth-600 rounded-lg bg-white dark:bg-earth-700 text-sm" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-earth-600 dark:text-earth-400 mb-1">Gender</label>
            <select value={formData.gender} onChange={e => setFormData(p => ({ ...p, gender: e.target.value }))}
              className="w-full px-3 py-2 border border-earth-300 dark:border-earth-600 rounded-lg bg-white dark:bg-earth-700 text-sm">
              <option value="">Unknown</option>
              <option value="male">Male</option>
              <option value="female">Female</option>
              <option value="other">Other</option>
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-earth-600 dark:text-earth-400 mb-1">Birth Date</label>
              <input type="text" value={formData.birth_date} onChange={e => setFormData(p => ({ ...p, birth_date: e.target.value }))}
                placeholder="e.g., 15 Mar 1845" className="w-full px-3 py-2 border border-earth-300 dark:border-earth-600 rounded-lg bg-white dark:bg-earth-700 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-medium text-earth-600 dark:text-earth-400 mb-1">Birth Place</label>
              <input type="text" value={formData.birth_place} onChange={e => setFormData(p => ({ ...p, birth_place: e.target.value }))}
                className="w-full px-3 py-2 border border-earth-300 dark:border-earth-600 rounded-lg bg-white dark:bg-earth-700 text-sm" />
            </div>
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={formData.is_living} onChange={e => setFormData(p => ({ ...p, is_living: e.target.checked }))} className="rounded" />
            <span className="text-earth-700 dark:text-earth-300">Person is living</span>
          </label>
          {!formData.is_living && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-earth-600 dark:text-earth-400 mb-1">Death Date</label>
                <input type="text" value={formData.death_date} onChange={e => setFormData(p => ({ ...p, death_date: e.target.value }))}
                  className="w-full px-3 py-2 border border-earth-300 dark:border-earth-600 rounded-lg bg-white dark:bg-earth-700 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-medium text-earth-600 dark:text-earth-400 mb-1">Death Place</label>
                <input type="text" value={formData.death_place} onChange={e => setFormData(p => ({ ...p, death_place: e.target.value }))}
                  className="w-full px-3 py-2 border border-earth-300 dark:border-earth-600 rounded-lg bg-white dark:bg-earth-700 text-sm" />
              </div>
            </div>
          )}
          <div>
            <label className="block text-xs font-medium text-earth-600 dark:text-earth-400 mb-1">Occupation</label>
            <input type="text" value={formData.occupation} onChange={e => setFormData(p => ({ ...p, occupation: e.target.value }))}
              className="w-full px-3 py-2 border border-earth-300 dark:border-earth-600 rounded-lg bg-white dark:bg-earth-700 text-sm" />
          </div>
        </div>
        <div className="flex justify-end gap-3 mt-6">
          <button onClick={onClose} className="px-4 py-2 text-earth-600 hover:text-earth-800 dark:text-earth-400">Cancel</button>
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
      toast.error('Failed to load documents')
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
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-earth-400" />
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && loadDocuments()}
              placeholder="Search documents..."
              className="w-full pl-9 pr-3 py-2 border border-earth-300 dark:border-earth-600 rounded-lg bg-white dark:bg-earth-700 text-sm"
            />
          </div>
        </div>
        <select
          value={typeFilter}
          onChange={e => setTypeFilter(e.target.value)}
          className="px-3 py-2 border border-earth-300 dark:border-earth-600 rounded-lg bg-white dark:bg-earth-700 text-sm"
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
          <FileText className="w-12 h-12 mx-auto text-earth-400 mb-3" />
          <p className="text-earth-500">No documents found. Upload family records to get started.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {documents.map((doc: any) => (
            <div key={doc.id} className="bg-white dark:bg-earth-800 rounded-lg border border-earth-200 dark:border-earth-700 p-4">
              <div className="flex items-start gap-3">
                <FileText className="w-8 h-8 text-amber-500 flex-shrink-0" />
                <div className="min-w-0">
                  <p className="font-medium text-sm text-earth-900 dark:text-white truncate">{doc.title}</p>
                  <p className="text-xs text-earth-500 mt-0.5">{doc.document_type.replace(/_/g, ' ')}</p>
                  {doc.document_date && <p className="text-xs text-earth-400 mt-0.5">{doc.document_date}</p>}
                </div>
              </div>
              <div className="flex items-center gap-2 mt-3">
                <span className={`text-[10px] px-2 py-0.5 rounded-full ${
                  doc.status === 'verified' ? 'bg-green-100 text-green-700' :
                  doc.status === 'ocr_complete' ? 'bg-blue-100 text-blue-700' :
                  'bg-earth-100 text-earth-600'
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
      toast.error('Failed to load timeline')
    } finally {
      setLoading(false)
    }
  }

  const eventTypeColors: Record<string, string> = {
    birth: 'bg-green-500',
    death: 'bg-earth-500',
    marriage: 'bg-pink-500',
    immigration: 'bg-blue-500',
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
          <Clock className="w-12 h-12 mx-auto text-earth-400 mb-3" />
          <p className="text-earth-500">No timeline events yet. Add life events to see them visualized here.</p>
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
                    <span className="text-[10px] px-2 py-0.5 bg-earth-100 dark:bg-earth-700 rounded-full text-earth-500">
                      {event.event_type.replace(/_/g, ' ')}
                    </span>
                  </div>
                  <p className="font-medium text-sm text-earth-900 dark:text-white">{event.title}</p>
                  <p className="text-xs text-earth-500 mt-1">{event.person_name}</p>
                  {event.location && (
                    <p className="text-xs text-earth-400 mt-1 flex items-center gap-1">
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
// Research Notes Tab
// ============================================================================

function ResearchNotesTab({ projectId }: { projectId: number }) {
  const [notes, setNotes] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadNotes()
  }, [projectId])

  async function loadNotes() {
    try {
      setLoading(true)
      const { researchNotesApi } = await import('@/api/genealogy-research-api')
      const data = await researchNotesApi.list(projectId)
      setNotes(data)
    } catch {
      toast.error('Failed to load notes')
    } finally {
      setLoading(false)
    }
  }

  const noteTypeIcons: Record<string, React.ReactNode> = {
    observation: <Eye className="w-4 h-4 text-blue-500" />,
    hypothesis: <Lightbulb className="w-4 h-4 text-amber-500" />,
    brick_wall: <AlertTriangle className="w-4 h-4 text-red-500" />,
    breakthrough: <Star className="w-4 h-4 text-green-500" />,
    question: <Search className="w-4 h-4 text-purple-500" />,
    todo: <Check className="w-4 h-4 text-earth-500" />,
  }

  if (loading) {
    return <div className="flex justify-center py-12"><Loader className="w-6 h-6 animate-spin" /></div>
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-earth-900 dark:text-white">Research Notes</h2>
      </div>
      {notes.length === 0 ? (
        <div className="text-center py-12 bg-white dark:bg-earth-800 rounded-xl border border-earth-200 dark:border-earth-700">
          <MessageSquare className="w-12 h-12 mx-auto text-earth-400 mb-3" />
          <p className="text-earth-500">No research notes yet. Document your findings, hypotheses, and brick walls.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {notes.map((note: any) => (
            <div key={note.id} className={`bg-white dark:bg-earth-800 rounded-lg border p-4 ${
              note.is_pinned ? 'border-amber-300 dark:border-amber-700' : 'border-earth-200 dark:border-earth-700'
            }`}>
              <div className="flex items-start gap-3">
                {noteTypeIcons[note.note_type] || <MessageSquare className="w-4 h-4 text-earth-400" />}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <h4 className="font-medium text-sm text-earth-900 dark:text-white">{note.title}</h4>
                    {note.is_pinned && <Star className="w-3 h-3 text-amber-500" />}
                    {note.is_resolved && <Check className="w-3 h-3 text-green-500" />}
                  </div>
                  <p className="text-xs text-earth-600 dark:text-earth-400 mt-1 line-clamp-2">{note.content}</p>
                  <div className="flex items-center gap-3 mt-2 text-[10px] text-earth-400">
                    <span>{note.note_type.replace(/_/g, ' ')}</span>
                    <span>{new Date(note.created_at).toLocaleDateString()}</span>
                  </div>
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
// Record Links Tab
// ============================================================================

function RecordLinksTab({ projectId }: { projectId: number }) {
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
      toast.error('Failed to load record links')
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

      <p className="text-sm text-earth-500">
        The record linking engine uses fuzzy matching to automatically suggest connections between people and documents based on name, date, and location similarity.
      </p>

      {links.length === 0 ? (
        <div className="text-center py-12 bg-white dark:bg-earth-800 rounded-xl border border-earth-200 dark:border-earth-700">
          <Link2 className="w-12 h-12 mx-auto text-earth-400 mb-3" />
          <p className="text-earth-500">No record links yet. Click &quot;Find Matches&quot; to analyze your data.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {links.map((link: any) => (
            <div key={link.id} className="bg-white dark:bg-earth-800 rounded-lg border border-earth-200 dark:border-earth-700 p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold ${
                    link.similarity_score >= 0.8 ? 'bg-green-100 text-green-700' :
                    link.similarity_score >= 0.6 ? 'bg-amber-100 text-amber-700' :
                    'bg-red-100 text-red-700'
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
                      <p className="text-xs text-earth-500 mt-0.5">
                        Matched: {JSON.parse(link.match_reasons).join(', ')}
                      </p>
                    )}
                  </div>
                </div>
                {link.status === 'suggested' && (
                  <div className="flex gap-2">
                    <button onClick={() => handleReview(link.id, 'confirmed')}
                      className="p-1.5 text-green-600 hover:bg-green-50 rounded" title="Confirm">
                      <Check className="w-4 h-4" />
                    </button>
                    <button onClick={() => handleReview(link.id, 'rejected')}
                      className="p-1.5 text-red-600 hover:bg-red-50 rounded" title="Reject">
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                )}
                {link.status !== 'suggested' && (
                  <span className={`text-xs px-2 py-0.5 rounded-full ${
                    link.status === 'confirmed' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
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
      toast.error('Failed to load DNA profiles')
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
      <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
        <p className="text-sm text-blue-800 dark:text-blue-300">
          <strong>Future Integration Ready.</strong> This interface is designed to integrate with DNA testing services
          (AncestryDNA, 23andMe, etc.). You can record DNA profiles and matches now, and full automated matching
          will be available in a future update.
        </p>
      </div>
      {profiles.length === 0 ? (
        <div className="text-center py-12 bg-white dark:bg-earth-800 rounded-xl border border-earth-200 dark:border-earth-700">
          <Dna className="w-12 h-12 mx-auto text-earth-400 mb-3" />
          <p className="text-earth-500">No DNA profiles yet. Add DNA test information to start tracking genetic connections.</p>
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
              {profile.testing_company && <p className="text-xs text-earth-500">Provider: {profile.testing_company}</p>}
              {profile.haplogroup && <p className="text-xs text-earth-500">Haplogroup: {profile.haplogroup}</p>}
              {profile.kit_number && <p className="text-xs text-earth-500">Kit: {profile.kit_number}</p>}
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
      toast.error('Failed to load suggestions')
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
      toast.error('Failed to generate suggestions')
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
  const priorityColors = ['text-earth-500', 'text-amber-500', 'text-red-500']

  if (loading) {
    return <div className="flex justify-center py-12"><Loader className="w-6 h-6 animate-spin" /></div>
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-earth-900 dark:text-white">Research Guidance</h2>
          <p className="text-sm text-earth-500">AI-powered suggestions for your next research steps</p>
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
          <Lightbulb className="w-12 h-12 mx-auto text-earth-400 mb-3" />
          <p className="text-earth-500">No active suggestions. Click &quot;Generate Suggestions&quot; to get personalized research guidance.</p>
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
                    <p className="text-sm text-earth-600 dark:text-earth-400">{s.description}</p>
                    {s.rationale && (
                      <p className="text-xs text-earth-400 mt-2 italic">{s.rationale}</p>
                    )}
                    <div className="flex gap-3 mt-3 text-xs">
                      {s.suggested_database && (
                        <span className="px-2 py-0.5 bg-blue-50 text-blue-600 rounded">
                          {s.suggested_database}
                        </span>
                      )}
                      {s.suggested_record_type && (
                        <span className="px-2 py-0.5 bg-green-50 text-green-600 rounded">
                          {s.suggested_record_type.replace(/_/g, ' ')}
                        </span>
                      )}
                      {s.suggested_location && (
                        <span className="px-2 py-0.5 bg-purple-50 text-purple-600 rounded flex items-center gap-1">
                          <Globe className="w-3 h-3" /> {s.suggested_location}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                <div className="flex gap-1 flex-shrink-0">
                  <button onClick={() => handleComplete(s.id)}
                    className="p-1.5 text-green-600 hover:bg-green-50 rounded" title="Mark completed">
                    <Check className="w-4 h-4" />
                  </button>
                  <button onClick={() => handleDismiss(s.id)}
                    className="p-1.5 text-earth-400 hover:bg-earth-50 rounded" title="Dismiss">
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
// Settings Tab
// ============================================================================

function ProjectSettingsTab({ project, onUpdate }: {
  project: ResearchProject
  onUpdate: (project: ResearchProject) => void
}) {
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
      toast.error('Failed to load collaborators')
    } finally {
      setLoading(false)
    }
  }

  const roleColors: Record<string, string> = {
    owner: 'bg-purple-100 text-purple-700',
    admin: 'bg-red-100 text-red-700',
    editor: 'bg-blue-100 text-blue-700',
    viewer: 'bg-earth-100 text-earth-700',
  }

  return (
    <div className="space-y-6 max-w-2xl">
      <div className="bg-white dark:bg-earth-800 rounded-xl border border-earth-200 dark:border-earth-700 p-6">
        <h3 className="font-semibold text-earth-900 dark:text-white mb-4">Project Settings</h3>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-earth-600 dark:text-earth-400 mb-1">Project Name</label>
            <p className="text-earth-900 dark:text-white">{project.name}</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-earth-600 dark:text-earth-400 mb-1">Visibility</label>
            <p className="text-earth-900 dark:text-white flex items-center gap-2">
              {project.is_public ? <Globe className="w-4 h-4 text-green-500" /> : <Shield className="w-4 h-4 text-earth-500" />}
              {project.is_public ? 'Public' : 'Private'}
            </p>
          </div>
          <div>
            <label className="block text-sm font-medium text-earth-600 dark:text-earth-400 mb-1">License</label>
            <p className="text-earth-900 dark:text-white">{project.default_license}</p>
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-earth-800 rounded-xl border border-earth-200 dark:border-earth-700 p-6">
        <h3 className="font-semibold text-earth-900 dark:text-white mb-4 flex items-center gap-2">
          <Users className="w-4 h-4" />
          Collaborators
        </h3>
        <p className="text-sm text-earth-500 mb-4">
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
                  <div className="w-8 h-8 rounded-full bg-amber-100 flex items-center justify-center text-sm font-medium text-amber-700">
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
