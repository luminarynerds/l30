import ConfirmDialog from '@/components/ConfirmDialog'
import { useState, useEffect, useCallback } from 'react'
import {
  GitBranch, Plus, X, Loader,
  Edit3, Trash2, User, Clock, Link2,
  ChevronDown, ChevronUp
} from 'lucide-react'
import toast from 'react-hot-toast'
import {
  personsApi,
  relationshipsApi,
  familyTreeApi,
  timelineApi,
  type Person,
  type PersonSummary,
  type FamilyTreeNode,
  type Relationship,
  type TimelineEvent,
} from '@/api/genealogy-research-api'
import { useTranslation} from '@/i18n'

interface FamilyTreePageProps {
  projectId: number
}

type RelationshipType = 'parent' | 'child' | 'spouse' | 'sibling'

export default function FamilyTreePage({ projectId }: FamilyTreePageProps) {
  const { t } = useTranslation()
  const [tree, setTree] = useState<{ nodes: FamilyTreeNode[]; relationships: Relationship[]; person_count: number } | null>(null)
  const [persons, setPersons] = useState<PersonSummary[]>([])
  const [selectedPerson, setSelectedPerson] = useState<Person | null>(null)
  const [selectedNodeId, setSelectedNodeId] = useState<number | null>(null)
  const [loading, setLoading] = useState(true)
  const [showAddPerson, setShowAddPerson] = useState(false)
  const [showAddRelationship, setShowAddRelationship] = useState(false)
  const [showPersonDetail, setShowPersonDetail] = useState(false)
  const [editingPerson, setEditingPerson] = useState<Person | null>(null)
  const [personTimeline, setPersonTimeline] = useState<TimelineEvent[]>([])
  const [timelineLoading, setTimelineLoading] = useState(false)
  const [showAddEvent, setShowAddEvent] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [pendingDeletePersonId, setPendingDeletePersonId] = useState<number | null>(null)

  const loadTree = useCallback(async () => {
    try {
      setLoading(true)
      const [treeData, personsData] = await Promise.all([
        familyTreeApi.get(projectId),
        personsApi.list(projectId),
      ])
      setTree(treeData as { nodes: FamilyTreeNode[]; relationships: Relationship[]; person_count: number })
      setPersons(personsData as PersonSummary[])
    } catch {
      toast.error(t('familyTree.failedToLoadFamilyTree'))
    } finally {
      setLoading(false)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projectId])

  useEffect(() => {
    loadTree()
  }, [loadTree])

  async function loadPersonDetail(personId: number) {
    try {
      const [personData, timelineData] = await Promise.all([
        personsApi.get(projectId, personId),
        personsApi.getTimeline(projectId, personId),
      ])
      setSelectedPerson(personData as Person)
      const timeline = timelineData as { events: TimelineEvent[] }
      setPersonTimeline(timeline.events || [])
      setShowPersonDetail(true)
    } catch {
      toast.error(t('familyTree.failedToLoadPersonDetails'))
    }
  }

  function handleDeletePerson(personId: number) {
    setPendingDeletePersonId(personId)
    setConfirmOpen(true)
  }

  async function handleDeletePersonConfirm() {
    if (pendingDeletePersonId === null) return
    setConfirmOpen(false)
    try {
      await personsApi.delete(projectId, pendingDeletePersonId)
      toast.success(t('familyTree.personRemovedFromTree'))
      setShowPersonDetail(false)
      setSelectedPerson(null)
      setSelectedNodeId(null)
      loadTree()
    } catch {
      toast.error(t('familyTree.failedToDeletePerson'))
    } finally {
      setPendingDeletePersonId(null)
    }
  }

  async function handleDeleteRelationship(relId: number) {
    try {
      await relationshipsApi.delete(projectId, relId)
      toast.success(t('toast.familyTree.relationshipRemoved'))
      loadTree()
    } catch {
      toast.error(t('familyTree.failedToRemoveRelationship'))
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader className="w-8 h-8 animate-spin text-amber-600" />
      </div>
    )
  }

  const nodes = tree?.nodes || []
  const relationships = tree?.relationships || []

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold text-earth-900 dark:text-white flex items-center gap-2">
            <GitBranch className="w-5 h-5 text-amber-500" />
            Family Tree
          </h2>
          <p className="text-sm text-earth-600 dark:text-earth-300 mt-1">
            {nodes.length} {nodes.length === 1 ? 'person' : 'people'} &bull; {relationships.length} relationships
          </p>
        </div>
        <div className="flex gap-2">
          {selectedNodeId && (
            <button
              onClick={() => setShowAddRelationship(true)}
              className="flex items-center gap-2 px-3 py-2 border border-earth-300 dark:border-earth-500 text-earth-700 dark:text-earth-300 rounded-lg hover:bg-earth-50 dark:bg-earth-900 dark:hover:bg-earth-700 text-sm"
            >
              <Link2 className="w-4 h-4" />
              Add Relationship
            </button>
          )}
          <button
            onClick={() => setShowAddPerson(true)}
            className="flex items-center gap-2 px-3 py-2 bg-amber-600 text-white rounded-lg hover:bg-amber-700 text-sm"
          >
            <Plus className="w-4 h-4" />
            Add Person
          </button>
        </div>
      </div>

      {nodes.length === 0 ? (
        <div className="text-center py-20 bg-white dark:bg-earth-800 rounded-xl border border-earth-200 dark:border-earth-700">
          <GitBranch className="w-16 h-16 mx-auto text-earth-300 mb-4" />
          <h3 className="text-lg font-semibold text-earth-700 dark:text-earth-300 mb-2">{t('familyTree.startYourFamilyTree')}</h3>
          <p className="text-earth-600 dark:text-earth-300 mb-6 max-w-sm mx-auto">
            Add your first family member to begin building the tree. You can connect people with parent, child, spouse, and sibling relationships.
          </p>
          <button
            onClick={() => setShowAddPerson(true)}
            className="px-6 py-2.5 bg-amber-600 text-white rounded-lg hover:bg-amber-700"
          >
            Add First Person
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Tree Visualization */}
          <div className="lg:col-span-2">
            <div className="bg-white dark:bg-earth-800 rounded-xl border border-earth-200 dark:border-earth-700 overflow-hidden">
              <div className="px-4 py-3 border-b border-earth-200 dark:border-earth-700 bg-earth-50 dark:bg-earth-900/50">
                <p className="text-xs text-earth-600 dark:text-earth-300">{t('familyTree.clickAPersonToView')}</p>
              </div>
              <div className="p-4">
                <TreeVisualization
                  nodes={nodes}
                  relationships={relationships}
                  selectedNodeId={selectedNodeId}
                  onSelectNode={(id) => {
                    setSelectedNodeId(id)
                    loadPersonDetail(id)
                  }}
                />
              </div>
            </div>

            {/* Relationships list */}
            {relationships.length > 0 && (
              <div className="mt-4 bg-white dark:bg-earth-800 rounded-xl border border-earth-200 dark:border-earth-700 p-4">
                <h3 className="font-medium text-earth-900 dark:text-white mb-3 flex items-center gap-2">
                  <Link2 className="w-4 h-4 text-earth-600" />
                  All Relationships
                </h3>
                <div className="space-y-2">
                  {relationships.map(rel => {
                    const person1 = persons.find(p => p.id === rel.person1_id)
                    const person2 = persons.find(p => p.id === rel.person2_id)
                    return (
                      <div key={rel.id} className="flex items-center justify-between py-1.5 px-3 rounded bg-earth-50 dark:bg-earth-700/50 text-sm">
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-earth-900 dark:text-white">
                            {person1 ? `${person1.given_names} ${person1.surname || ''}`.trim() : `#${rel.person1_id}`}
                          </span>
                          <RelationshipBadge type={rel.relationship_type} />
                          <span className="font-medium text-earth-900 dark:text-white">
                            {person2 ? `${person2.given_names} ${person2.surname || ''}`.trim() : `#${rel.person2_id}`}
                          </span>
                        </div>
                        <button
                          onClick={() => handleDeleteRelationship(rel.id)}
                          className="p-1 text-red-400 hover:text-red-600 hover:bg-red-50 dark:bg-red-900/20 dark:hover:bg-red-900/20 rounded"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Person Detail Panel */}
          <div>
            {selectedPerson && showPersonDetail ? (
              <PersonDetailPanel
                person={selectedPerson}
                timeline={personTimeline}
                timelineLoading={timelineLoading}
                projectId={projectId}
                onEdit={() => setEditingPerson(selectedPerson)}
                onDelete={() => handleDeletePerson(selectedPerson.id)}
                onClose={() => {
                  setShowPersonDetail(false)
                  setSelectedNodeId(null)
                }}
                onAddEvent={() => setShowAddEvent(true)}
                onTimelineRefresh={async () => {
                  if (selectedPerson) {
                    setTimelineLoading(true)
                    try {
                      const data = await personsApi.getTimeline(projectId, selectedPerson.id)
                      const tl = data as { events: TimelineEvent[] }
                      setPersonTimeline(tl.events || [])
                    } finally {
                      setTimelineLoading(false)
                    }
                  }
                }}
              />
            ) : (
              <div className="bg-white dark:bg-earth-800 rounded-xl border border-earth-200 dark:border-earth-700 p-6 text-center">
                <User className="w-12 h-12 mx-auto text-earth-300 mb-3" />
                <p className="text-earth-600 dark:text-earth-300 text-sm">{t('familyTree.clickAPersonInThe')}</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modals */}
      {showAddPerson && (
        <AddPersonModal
          projectId={projectId}
          onClose={() => setShowAddPerson(false)}
          onCreated={() => { setShowAddPerson(false); loadTree() }}
        />
      )}
      {showAddRelationship && selectedNodeId && (
        <AddRelationshipModal
          projectId={projectId}
          anchorPersonId={selectedNodeId}
          persons={persons}
          onClose={() => setShowAddRelationship(false)}
          onCreated={() => { setShowAddRelationship(false); loadTree() }}
        />
      )}
      {editingPerson && (
        <EditPersonModal
          projectId={projectId}
          person={editingPerson}
          onClose={() => setEditingPerson(null)}
          onSaved={async () => {
            setEditingPerson(null)
            await loadTree()
            if (selectedPerson) {
              await loadPersonDetail(selectedPerson.id)
            }
          }}
        />
      )}
      {showAddEvent && selectedPerson && (
        <AddTimelineEventModal
          projectId={projectId}
          personId={selectedPerson.id}
          onClose={() => setShowAddEvent(false)}
          onCreated={async () => {
            setShowAddEvent(false)
            if (selectedPerson) {
              setTimelineLoading(true)
              try {
                const data = await personsApi.getTimeline(projectId, selectedPerson.id)
                const tl = data as { events: TimelineEvent[] }
                setPersonTimeline(tl.events || [])
              } finally {
                setTimelineLoading(false)
              }
            }
          }}
        />
      )}

      <ConfirmDialog
        isOpen={confirmOpen}
        title="Delete this person?"
        message="This will remove them and all their relationships from the tree."
        confirmText="Delete"
        confirmVariant="danger"
        onConfirm={handleDeletePersonConfirm}
        onCancel={() => { setConfirmOpen(false); setPendingDeletePersonId(null) }}
      />
    </div>
  )
}

// ============================================================================
// Tree Visualization — simple hierarchical boxes-and-connectors layout
// ============================================================================

function TreeVisualization({
  nodes,
  relationships,
  selectedNodeId,
  onSelectNode,
}: {
  nodes: FamilyTreeNode[]
  relationships: Relationship[]
  selectedNodeId: number | null
  onSelectNode: (id: number) => void
}) {
  const { t } = useTranslation()
  // Group persons by generation using parent-child relationships
  const generations = computeGenerations(nodes, relationships)

  return (
    <div className="overflow-x-auto min-h-[300px]">
      <div className="space-y-8 min-w-full md:min-w-[600px] py-4">
        {generations.map((gen, genIdx) => (
          <div key={genIdx}>
            <div className="text-xs text-earth-600 dark:text-earth-300 mb-2 font-medium">
              {genIdx === 0 ? 'Earliest Generation' : genIdx === generations.length - 1 ? 'Latest Generation' : `Generation ${genIdx + 1}`}
            </div>
            <div className="flex gap-4 flex-wrap">
              {gen.map(nodeId => {
                const node = nodes.find(n => n.person.id === nodeId)
                if (!node) return null
                const { person } = node
                const isSelected = selectedNodeId === person.id
                const genderBorder = person.gender === 'male' ? 'border-l-blue-400' :
                                    person.gender === 'female' ? 'border-l-pink-400' : 'border-l-earth-400'
                return (
                  <button
                    key={person.id}
                    onClick={() => onSelectNode(person.id)}
                    className={`border-l-4 ${genderBorder} text-left p-3 rounded-r-lg transition-all min-w-[140px] max-w-[180px] ${
                      isSelected
                        ? 'bg-amber-50 dark:bg-amber-900/20 ring-2 ring-amber-400'
                        : 'bg-earth-50 dark:bg-earth-700/50 hover:bg-earth-100 dark:hover:bg-earth-700'
                    }`}
                  >
                    <p className="font-semibold text-xs text-earth-900 dark:text-white leading-tight">
                      {person.given_names} {person.surname || ''}
                    </p>
                    <p className="text-[10px] text-earth-600 dark:text-earth-300 mt-0.5">
                      {person.birth_date || '?'} – {person.is_living ? 'Living' : (person.death_date || '?')}
                    </p>
                    <div className="flex gap-1 mt-1.5 flex-wrap">
                      {node.parents.length > 0 && (
                        <span className="text-[9px] px-1 py-0.5 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 rounded">
                          {node.parents.length}P
                        </span>
                      )}
                      {node.children.length > 0 && (
                        <span className="text-[9px] px-1 py-0.5 bg-earth-100 dark:bg-earth-800/30 text-lsc-orange dark:text-lsc-orange-light rounded">
                          {node.children.length}C
                        </span>
                      )}
                      {node.spouses.length > 0 && (
                        <span className="text-[9px] px-1 py-0.5 bg-pink-100 dark:bg-pink-900/30 text-pink-700 dark:text-pink-300 rounded">
                          {node.spouses.length}S
                        </span>
                      )}
                      {node.siblings.length > 0 && (
                        <span className="text-[9px] px-1 py-0.5 bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300 rounded">
                          {node.siblings.length}Sib
                        </span>
                      )}
                    </div>
                  </button>
                )
              })}
            </div>
          </div>
        ))}
      </div>
      {/* Legend */}
      <div className="flex gap-4 text-[10px] text-earth-600 dark:text-earth-300 mt-4 pt-3 border-t border-earth-100 dark:border-earth-700">
        <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-sm bg-earth-400" /> Male</span>
        <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-sm bg-pink-400" /> Female</span>
        <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-sm bg-earth-400" /> Unknown</span>
        <span className="flex items-center gap-1">{t('familyTree.pParentsCChildrenS')}</span>
      </div>
    </div>
  )
}

function computeGenerations(nodes: FamilyTreeNode[], _relationships: Relationship[]): number[][] {
  if (nodes.length === 0) return []

  const nodeMap = new Map<number, FamilyTreeNode>()
  nodes.forEach(n => nodeMap.set(n.person.id, n))

  const generation = new Map<number, number>()
  const visited = new Set<number>()

  function assignGen(id: number, gen: number) {
    if (visited.has(id)) return
    visited.add(id)
    const current = generation.get(id)
    if (current === undefined || gen < current) {
      generation.set(id, gen)
    }
    const node = nodeMap.get(id)
    if (!node) return
    node.children.forEach(childId => assignGen(childId, gen + 1))
    node.parents.forEach(parentId => assignGen(parentId, gen - 1))
  }

  nodes.forEach(n => assignGen(n.person.id, 0))

  // Normalize: shift so min generation = 0
  const minGen = Math.min(...Array.from(generation.values()))
  const adjusted = new Map<number, number>()
  generation.forEach((gen, id) => adjusted.set(id, gen - minGen))

  const maxGen = Math.max(...Array.from(adjusted.values()))
  const result: number[][] = Array.from({ length: maxGen + 1 }, () => [])
  adjusted.forEach((gen, id) => (result[gen] ?? []).push(id))

  return result
}

function RelationshipBadge({ type }: { type: string }) {
  const colors: Record<string, string> = {
    parent: 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300',
    child: 'bg-earth-100 dark:bg-earth-800/30 text-lsc-orange dark:text-lsc-orange-light',
    spouse: 'bg-pink-100 dark:bg-pink-900/30 text-pink-700 dark:text-pink-300',
    sibling: 'bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300',
    partner: 'bg-orange-100 dark:bg-orange-900/30 text-orange-700 dark:text-orange-300',
  }
  return (
    <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-medium ${colors[type] || 'bg-earth-100 dark:bg-earth-700 text-earth-600 dark:text-earth-300'}`}>
      {type}
    </span>
  )
}

// ============================================================================
// Person Detail Panel
// ============================================================================

function PersonDetailPanel({
  person,
  timeline,
  timelineLoading,
  projectId: _projectId,
  onEdit,
  onDelete,
  onClose,
  onAddEvent,
  onTimelineRefresh: _onTimelineRefresh,
}: {
  person: Person
  timeline: TimelineEvent[]
  timelineLoading: boolean
  projectId: number
  onEdit: () => void
  onDelete: () => void
  onClose: () => void
  onAddEvent: () => void
  onTimelineRefresh: () => void
}) {
  const [showTimeline, setShowTimeline] = useState(true)

  const eventColors: Record<string, string> = {
    birth: 'bg-green-500',
    death: 'bg-earth-500',
    marriage: 'bg-pink-500',
    immigration: 'bg-earth-500',
    military_service: 'bg-red-500',
    education: 'bg-purple-500',
    occupation: 'bg-amber-500',
    residence: 'bg-teal-500',
    other: 'bg-earth-400',
  }

  return (
    <div className="bg-white dark:bg-earth-800 rounded-xl border border-earth-200 dark:border-earth-700 overflow-hidden">
      {/* Header */}
      <div className="px-4 py-3 border-b border-earth-200 dark:border-earth-700 flex items-start justify-between">
        <div className="flex-1 min-w-0">
          <h3 className="font-semibold text-earth-900 dark:text-white">
            {person.given_names} {person.surname || ''}
          </h3>
          {person.maiden_name && (
            <p className="text-xs text-earth-600 dark:text-earth-300">née {person.maiden_name}</p>
          )}
        </div>
        <div className="flex gap-1 flex-shrink-0">
          <button onClick={onEdit} className="p-1.5 text-earth-600 hover:bg-earth-50 dark:bg-earth-800/20 dark:hover:bg-earth-800/20 rounded" title="Edit">
            <Edit3 className="w-4 h-4" />
          </button>
          <button onClick={onDelete} className="p-1.5 text-red-500 hover:bg-red-50 dark:bg-red-900/20 dark:hover:bg-red-900/20 rounded" title="Delete">
            <Trash2 className="w-4 h-4" />
          </button>
          <button onClick={onClose} className="p-1.5 text-earth-600 dark:text-earth-300 hover:bg-earth-50 dark:bg-earth-900 dark:hover:bg-earth-700 rounded" title="Close">
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Details */}
      <div className="p-4 space-y-3">
        <div className="grid grid-cols-2 gap-3 text-sm">
          {person.gender && (
            <DetailRow label="Gender" value={person.gender} />
          )}
          {person.birth_date && (
            <DetailRow label="Born" value={`${person.birth_date}${person.birth_place ? `, ${person.birth_place}` : ''}`} />
          )}
          {!person.is_living && person.death_date && (
            <DetailRow label="Died" value={`${person.death_date}${person.death_place ? `, ${person.death_place}` : ''}`} />
          )}
          {person.is_living && (
            <DetailRow label="Status" value="Living" />
          )}
          {person.occupation && (
            <DetailRow label="Occupation" value={person.occupation} />
          )}
          {person.nationality && (
            <DetailRow label="Nationality" value={person.nationality} />
          )}
        </div>

        {person.biography && (
          <div className="mt-2">
            <p className="text-xs font-medium text-earth-600 dark:text-earth-300 mb-1">Biography</p>
            <p className="text-sm text-earth-700 dark:text-earth-300 leading-relaxed">{person.biography}</p>
          </div>
        )}

        {/* Confidence */}
        <div>
          <p className="text-xs font-medium text-earth-600 dark:text-earth-300 mb-1">Data Confidence</p>
          <div className="flex items-center gap-2">
            <div className="flex-1 h-1.5 bg-earth-200 dark:bg-earth-700 rounded-full overflow-hidden">
              <div
                className="h-full bg-amber-500 rounded-full"
                style={{ width: `${(person.confidence_level / 5) * 100}%` }}
              />
            </div>
            <span className="text-xs text-earth-600 dark:text-earth-300">{person.confidence_level}/5</span>
          </div>
        </div>
      </div>

      {/* Timeline */}
      <div className="border-t border-earth-200 dark:border-earth-700">
        <button
          onClick={() => setShowTimeline(!showTimeline)}
          className="w-full px-4 py-3 flex items-center justify-between text-sm font-medium text-earth-700 dark:text-earth-300 hover:bg-earth-50 dark:bg-earth-900 dark:hover:bg-earth-700/50"
        >
          <span className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-amber-500" />
            Timeline Events ({timeline.length})
          </span>
          {showTimeline ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>

        {showTimeline && (
          <div className="px-4 pb-4">
            {timelineLoading ? (
              <Loader className="w-4 h-4 animate-spin text-earth-600 dark:text-earth-300 mx-auto my-4" />
            ) : timeline.length === 0 ? (
              <p className="text-xs text-earth-600 dark:text-earth-300 italic text-center py-2">No events yet</p>
            ) : (
              <div className="space-y-2 mb-3">
                {timeline.map(event => (
                  <div key={event.id} className="flex gap-2.5 items-start">
                    <div className={`w-2 h-2 rounded-full mt-1.5 flex-shrink-0 ${eventColors[event.event_type] || eventColors.other}`} />
                    <div>
                      <p className="text-xs font-medium text-earth-800 dark:text-earth-200">{event.title}</p>
                      <p className="text-[10px] text-earth-600 dark:text-earth-300">
                        {event.event_date || 'Unknown date'}
                        {event.location ? ` · ${event.location}` : ''}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
            <button
              onClick={onAddEvent}
              className="flex items-center gap-1.5 text-xs text-amber-600 hover:text-amber-700 dark:text-amber-300 font-medium"
            >
              <Plus className="w-3 h-3" />
              Add Event
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-[10px] font-medium text-earth-600 dark:text-earth-300 uppercase tracking-wide">{label}</p>
      <p className="text-sm text-earth-800 dark:text-earth-200 capitalize">{value}</p>
    </div>
  )
}

// ============================================================================
// Add Person Modal
// ============================================================================

function AddPersonModal({ projectId, onClose, onCreated }: {
  projectId: number
  onClose: () => void
  onCreated: () => void
}) {
  const { t } = useTranslation()
  const [formData, setFormData] = useState({
    given_names: '',
    surname: '',
    maiden_name: '',
    birth_date: '',
    birth_place: '',
    death_date: '',
    death_place: '',
    gender: '',
    is_living: false,
    occupation: '',
    biography: '',
    confidence_level: 3,
  })
  const [saving, setSaving] = useState(false)

  async function handleSubmit() {
    if (!formData.given_names.trim()) return
    try {
      setSaving(true)
      await personsApi.create(projectId, {
        ...formData,
        ...(formData.gender ? {} : { gender: undefined }),
      } as Partial<Person>)
      toast.success(t('familyTree.personAddedToTree'))
      onCreated()
    } catch {
      toast.error(t('familyTree.failedToAddPerson'))
    } finally {
      setSaving(false)
    }
  }

  const field = (label: string, key: keyof typeof formData, type = 'text', placeholder = '') => (
    <div>
      <label className="block text-xs font-medium text-earth-600 dark:text-earth-300 mb-1">{label}</label>
      <input
        type={type}
        value={formData[key] as string}
        onChange={e => setFormData(p => ({ ...p, [key]: e.target.value }))}
        placeholder={placeholder}
        className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white text-sm"
      />
    </div>
  )

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-earth-800 rounded-xl max-w-xl w-full p-6 max-h-[90vh] overflow-y-auto">
        <h2 className="text-xl font-bold mb-5 text-earth-900 dark:text-white">Add Person</h2>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            {field('Given Names *', 'given_names', 'text', 'First and middle names')}
            {field('Surname', 'surname', 'text', 'Family name')}
          </div>
          {field('Maiden Name', 'maiden_name', 'text', 'Birth surname if changed')}
          <div>
            <label className="block text-xs font-medium text-earth-600 dark:text-earth-300 mb-1">Gender</label>
            <select
              value={formData.gender}
              onChange={e => setFormData(p => ({ ...p, gender: e.target.value }))}
              className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-sm"
            >
              <option value="">Unknown</option>
              <option value="male">Male</option>
              <option value="female">Female</option>
              <option value="other">Other</option>
            </select>
          </div>
          <label className="flex items-center gap-2 text-sm text-earth-700 dark:text-earth-300">
            <input type="checkbox" checked={formData.is_living} onChange={e => setFormData(p => ({ ...p, is_living: e.target.checked }))} className="rounded" />
            Person is living
          </label>
          <div className="grid grid-cols-2 gap-3">
            {field('Birth Date', 'birth_date', 'text', 'e.g., 15 Mar 1845')}
            {field('Birth Place', 'birth_place', 'text', 'City, County, Country')}
          </div>
          {!formData.is_living && (
            <div className="grid grid-cols-2 gap-3">
              {field('Death Date', 'death_date', 'text', 'e.g., 20 Jun 1912')}
              {field('Death Place', 'death_place', 'text', 'City, County, Country')}
            </div>
          )}
          {field('Occupation', 'occupation', 'text', 'Primary occupation or profession')}
          <div>
            <label className="block text-xs font-medium text-earth-600 dark:text-earth-300 mb-1">Biography</label>
            <textarea
              value={formData.biography}
              onChange={e => setFormData(p => ({ ...p, biography: e.target.value }))}
              rows={3}
              placeholder={t('familyTree.briefBiographyOrNotableFacts')}
              className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-sm resize-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-earth-600 dark:text-earth-300 mb-1">
              Data Confidence (1–5)
            </label>
            <input
              type="range" min={1} max={5} value={formData.confidence_level}
              onChange={e => setFormData(p => ({ ...p, confidence_level: Number(e.target.value) }))}
              className="w-full accent-amber-500"
            />
            <p className="text-xs text-earth-600 dark:text-earth-300 mt-1">
              {['', 'Very uncertain', 'Somewhat uncertain', 'Moderate confidence', 'High confidence', 'Verified/Proven'][formData.confidence_level]}
            </p>
          </div>
        </div>
        <div className="flex justify-end gap-3 mt-6">
          <button onClick={onClose} className="px-4 py-2 text-earth-600 dark:text-earth-300 hover:text-earth-800">Cancel</button>
          <button
            onClick={handleSubmit}
            disabled={!formData.given_names.trim() || saving}
            className="px-5 py-2 bg-amber-600 text-white rounded-lg hover:bg-amber-700 disabled:opacity-50 font-medium"
          >
            {saving ? 'Adding...' : 'Add Person'}
          </button>
        </div>
      </div>
    </div>
  )
}

// ============================================================================
// Edit Person Modal
// ============================================================================

function EditPersonModal({ projectId, person, onClose, onSaved }: {
  projectId: number
  person: Person
  onClose: () => void
  onSaved: () => void
}) {
  const { t } = useTranslation()
  const [formData, setFormData] = useState({
    given_names: person.given_names,
    surname: person.surname || '',
    maiden_name: person.maiden_name || '',
    birth_date: person.birth_date || '',
    birth_place: person.birth_place || '',
    death_date: person.death_date || '',
    death_place: person.death_place || '',
    gender: person.gender || '',
    is_living: person.is_living,
    occupation: person.occupation || '',
    biography: person.biography || '',
    confidence_level: person.confidence_level,
  })
  const [saving, setSaving] = useState(false)

  async function handleSubmit() {
    try {
      setSaving(true)
      await personsApi.update(projectId, person.id, formData as Partial<Person>)
      toast.success(t('toast.familyTree.personUpdated'))
      onSaved()
    } catch {
      toast.error(t('familyTree.failedToUpdatePerson'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-earth-800 rounded-xl max-w-xl w-full p-6 max-h-[90vh] overflow-y-auto">
        <h2 className="text-xl font-bold mb-5 text-earth-900 dark:text-white">Edit Person</h2>
        <div className="space-y-4">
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
          <label className="flex items-center gap-2 text-sm text-earth-700 dark:text-earth-300">
            <input type="checkbox" checked={formData.is_living} onChange={e => setFormData(p => ({ ...p, is_living: e.target.checked }))} className="rounded" />
            Person is living
          </label>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-earth-600 dark:text-earth-300 mb-1">Birth Date</label>
              <input type="text" value={formData.birth_date} onChange={e => setFormData(p => ({ ...p, birth_date: e.target.value }))}
                className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-medium text-earth-600 dark:text-earth-300 mb-1">Birth Place</label>
              <input type="text" value={formData.birth_place} onChange={e => setFormData(p => ({ ...p, birth_place: e.target.value }))}
                className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-sm" />
            </div>
          </div>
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
          <div>
            <label className="block text-xs font-medium text-earth-600 dark:text-earth-300 mb-1">Biography</label>
            <textarea value={formData.biography} onChange={e => setFormData(p => ({ ...p, biography: e.target.value }))}
              rows={3} className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-sm resize-none" />
          </div>
        </div>
        <div className="flex justify-end gap-3 mt-6">
          <button onClick={onClose} className="px-4 py-2 text-earth-600 dark:text-earth-300 hover:text-earth-800">Cancel</button>
          <button onClick={handleSubmit} disabled={!formData.given_names.trim() || saving}
            className="px-5 py-2 bg-amber-600 text-white rounded-lg hover:bg-amber-700 disabled:opacity-50 font-medium">
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </div>
    </div>
  )
}

// ============================================================================
// Add Relationship Modal
// ============================================================================

function AddRelationshipModal({ projectId, anchorPersonId, persons, onClose, onCreated }: {
  projectId: number
  anchorPersonId: number
  persons: PersonSummary[]
  onClose: () => void
  onCreated: () => void
}) {
  const { t } = useTranslation()
  const anchor = persons.find(p => p.id === anchorPersonId)
  const [targetPersonId, setTargetPersonId] = useState('')
  const [relationshipType, setRelationshipType] = useState<RelationshipType>('parent')
  const [marriageDate, setMarriageDate] = useState('')
  const [marriagePlace, setMarriagePlace] = useState('')
  const [saving, setSaving] = useState(false)

  const relationshipOptions: { value: RelationshipType; label: string; desc: string }[] = [
    { value: 'parent', label: 'Parent', desc: 'The selected person is a parent of the anchor person' },
    { value: 'child', label: 'Child', desc: 'The selected person is a child of the anchor person' },
    { value: 'spouse', label: 'Spouse / Partner', desc: 'The selected person is a spouse or partner' },
    { value: 'sibling', label: 'Sibling', desc: 'The selected person is a sibling' },
  ]

  async function handleSubmit() {
    if (!targetPersonId) return
    try {
      setSaving(true)
      await relationshipsApi.create(projectId, {
        person1_id: anchorPersonId,
        person2_id: Number(targetPersonId),
        relationship_type: relationshipType,
        ...(relationshipType === 'spouse' && marriageDate ? { marriage_date: marriageDate } : {}),
        ...(relationshipType === 'spouse' && marriagePlace ? { marriage_place: marriagePlace } : {}),
      })
      toast.success(t('toast.familyTree.relationshipCreated'))
      onCreated()
    } catch {
      toast.error(t('familyTree.failedToCreateRelationship'))
    } finally {
      setSaving(false)
    }
  }

  const otherPersons = persons.filter(p => p.id !== anchorPersonId)

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-earth-800 rounded-xl max-w-md w-full p-6">
        <h2 className="text-xl font-bold mb-5 text-earth-900 dark:text-white">Add Relationship</h2>
        <p className="text-sm text-earth-600 dark:text-earth-300 mb-4">
          Relating to: <span className="font-medium text-earth-900 dark:text-white">
            {anchor ? `${anchor.given_names} ${anchor.surname || ''}`.trim() : `Person #${anchorPersonId}`}
          </span>
        </p>
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-earth-600 dark:text-earth-300 mb-1">Relationship Type</label>
            <div className="space-y-2">
              {relationshipOptions.map(opt => (
                <label key={opt.value} className="flex items-start gap-3 p-2.5 rounded-lg border cursor-pointer hover:bg-earth-50 dark:bg-earth-900 dark:hover:bg-earth-700 transition-colors"
                  style={{ borderColor: relationshipType === opt.value ? 'var(--accent-orange)' : undefined }}>
                  <input type="radio" value={opt.value} checked={relationshipType === opt.value}
                    onChange={() => setRelationshipType(opt.value)} className="mt-0.5 accent-amber-500" />
                  <div>
                    <p className="text-sm font-medium text-earth-900 dark:text-white">{opt.label}</p>
                    <p className="text-xs text-earth-600 dark:text-earth-300">{opt.desc}</p>
                  </div>
                </label>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-earth-600 dark:text-earth-300 mb-1">Select Person</label>
            <select value={targetPersonId} onChange={e => setTargetPersonId(e.target.value)}
              className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-sm">
              <option value="">Choose a person...</option>
              {otherPersons.map(p => (
                <option key={p.id} value={p.id}>
                  {p.given_names} {p.surname || ''} {p.birth_date ? `(b. ${p.birth_date})` : ''}
                </option>
              ))}
            </select>
          </div>

          {relationshipType === 'spouse' && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-earth-600 dark:text-earth-300 mb-1">Marriage Date</label>
                <input type="text" value={marriageDate} onChange={e => setMarriageDate(e.target.value)}
                  placeholder={t('placeholder.familyTree.eg12Jun1878')}
                  className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-medium text-earth-600 dark:text-earth-300 mb-1">Marriage Place</label>
                <input type="text" value={marriagePlace} onChange={e => setMarriagePlace(e.target.value)}
                  className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-sm" />
              </div>
            </div>
          )}
        </div>

        <div className="flex justify-end gap-3 mt-6">
          <button onClick={onClose} className="px-4 py-2 text-earth-600 dark:text-earth-300 hover:text-earth-800">Cancel</button>
          <button onClick={handleSubmit} disabled={!targetPersonId || saving}
            className="px-5 py-2 bg-amber-600 text-white rounded-lg hover:bg-amber-700 disabled:opacity-50 font-medium">
            {saving ? 'Creating...' : 'Create Relationship'}
          </button>
        </div>
      </div>
    </div>
  )
}

// ============================================================================
// Add Timeline Event Modal
// ============================================================================

function AddTimelineEventModal({ projectId, personId, onClose, onCreated }: {
  projectId: number
  personId: number
  onClose: () => void
  onCreated: () => void
}) {
  const { t } = useTranslation()
  const [formData, setFormData] = useState({
    event_type: 'birth',
    title: '',
    description: '',
    event_date: '',
    location: '',
  })
  const [saving, setSaving] = useState(false)

  const eventTypes = [
    'birth', 'death', 'marriage', 'divorce', 'immigration', 'emigration',
    'military_service', 'education', 'occupation', 'residence', 'religious', 'other'
  ]

  async function handleSubmit() {
    if (!formData.title.trim()) return
    try {
      setSaving(true)
      await timelineApi.createEvent(projectId, {
        person_id: personId,
        project_id: projectId,
        ...formData,
      } as Partial<TimelineEvent>)
      toast.success(t('familyTree.eventAddedToTimeline'))
      onCreated()
    } catch {
      toast.error(t('familyTree.failedToAddEvent'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-earth-800 rounded-xl max-w-md w-full p-6">
        <h2 className="text-xl font-bold mb-5 text-earth-900 dark:text-white">Add Timeline Event</h2>
        <div className="space-y-3">
          <div>
            <label className="block text-xs font-medium text-earth-600 dark:text-earth-300 mb-1">Event Type</label>
            <select value={formData.event_type} onChange={e => setFormData(p => ({ ...p, event_type: e.target.value }))}
              className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-sm">
              {eventTypes.map(t => <option key={t} value={t}>{t.replace(/_/g, ' ')}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-earth-600 dark:text-earth-300 mb-1">Title *</label>
            <input type="text" value={formData.title} onChange={e => setFormData(p => ({ ...p, title: e.target.value }))}
              placeholder={t('placeholder.familyTree.egBornInCounty')}
              className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-sm" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-earth-600 dark:text-earth-300 mb-1">Date</label>
              <input type="text" value={formData.event_date} onChange={e => setFormData(p => ({ ...p, event_date: e.target.value }))}
                placeholder={t('placeholder.familyTree.eg15Mar1845')}
                className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-medium text-earth-600 dark:text-earth-300 mb-1">Location</label>
              <input type="text" value={formData.location} onChange={e => setFormData(p => ({ ...p, location: e.target.value }))}
                placeholder={t('placeholder.familyTree.cityCountyCountry')}
                className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-sm" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-earth-600 dark:text-earth-300 mb-1">Description</label>
            <textarea value={formData.description} onChange={e => setFormData(p => ({ ...p, description: e.target.value }))}
              rows={2} placeholder={t('placeholder.familyTree.additionalDetails')}
              className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-sm resize-none" />
          </div>
        </div>
        <div className="flex justify-end gap-3 mt-5">
          <button onClick={onClose} className="px-4 py-2 text-earth-600 dark:text-earth-300 hover:text-earth-800">Cancel</button>
          <button onClick={handleSubmit} disabled={!formData.title.trim() || saving}
            className="px-5 py-2 bg-amber-600 text-white rounded-lg hover:bg-amber-700 disabled:opacity-50 font-medium">
            {saving ? 'Adding...' : 'Add Event'}
          </button>
        </div>
      </div>
    </div>
  )
}
