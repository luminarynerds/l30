import { useState, useEffect } from 'react'
import { useTranslation } from '../i18n/I18nContext'
import toast from 'react-hot-toast'

interface LibraryVisit {
  id: string
  schoolName: string
  visitDate: string
  startTime: string
  endTime: string
  numberOfStudents: number
  gradeLevel: string
  classroomTeacher: string
  status: 'scheduled' | 'completed' | 'cancelled'
  activities: string[]
  notes?: string
}

interface VisitRequest {
  id: string
  schoolId: string
  schoolName: string
  requestedDate: string
  numberOfStudents: number
  gradeLevel: string
  teacherName: string
  purpose: string
  status: 'pending' | 'approved' | 'rejected' | 'scheduled'
  requestDate: string
}

export default function LibraryVisitSchedulingPage() {
  const { t } = useTranslation()
  const [loading, setLoading] = useState(true)
  const [visits, setVisits] = useState<LibraryVisit[]>([])
  const [requests, setRequests] = useState<VisitRequest[]>([])
  const [selectedSchoolId, setSelectedSchoolId] = useState<string>('')
  const [schools, setSchools] = useState<Array<{ id: string; name: string }>>([])
  const [showRequestModal, setShowRequestModal] = useState(false)
  const [requestedDate, setRequestedDate] = useState('')
  const [numberOfStudents, setNumberOfStudents] = useState('')
  const [gradeLevel, setGradeLevel] = useState('')
  const [teacherName, setTeacherName] = useState('')
  const [purpose, setPurpose] = useState('')
  const [view, setView] = useState<'scheduled' | 'requests'>('scheduled')

  useEffect(() => {
    fetchSchools()
  }, [])

  useEffect(() => {
    if (selectedSchoolId) {
      fetchVisits()
      fetchRequests()
    }
  }, [selectedSchoolId])

  const fetchSchools = async () => {
    try {
      const response = await fetch('/api/v1/school-partnerships/schools')
      if (response.ok) {
        const data = await response.json()
        setSchools(data.schools || [])
        if (data.schools && data.schools.length > 0) {
          setSelectedSchoolId(data.schools[0].id)
        }
      }
    } catch (error) {
      console.error('Error fetching schools:', error)
      toast.error('Failed to load schools')
    }
  }

  const fetchVisits = async () => {
    if (!selectedSchoolId) return
    setLoading(true)
    try {
      const response = await fetch(`/api/v1/school-partnerships/library-visits/${selectedSchoolId}`)
      if (response.ok) {
        const data = await response.json()
        setVisits(data.visits || [])
      }
    } catch (error) {
      console.error('Error fetching visits:', error)
      toast.error('Failed to load library visits')
    } finally {
      setLoading(false)
    }
  }

  const fetchRequests = async () => {
    if (!selectedSchoolId) return
    try {
      const response = await fetch(`/api/v1/school-partnerships/library-visits/requests/${selectedSchoolId}`)
      if (response.ok) {
        const data = await response.json()
        setRequests(data.requests || [])
      }
    } catch (error) {
      console.error('Error fetching requests:', error)
    }
  }

  const handleSubmitRequest = async () => {
    if (!selectedSchoolId || !requestedDate || !numberOfStudents || !gradeLevel || !teacherName || !purpose) {
      toast.error('Please fill in all required fields')
      return
    }

    try {
      const response = await fetch(`/api/v1/school-partnerships/library-visits/request`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          schoolId: selectedSchoolId,
          requestedDate,
          numberOfStudents: parseInt(numberOfStudents),
          gradeLevel,
          teacherName,
          purpose,
        }),
      })

      if (response.ok) {
        toast.success('Visit request submitted successfully!')
        setShowRequestModal(false)
        setRequestedDate('')
        setNumberOfStudents('')
        setGradeLevel('')
        setTeacherName('')
        setPurpose('')
        fetchRequests()
      }
    } catch (error) {
      console.error('Error submitting request:', error)
      toast.error('Failed to submit visit request')
    }
  }

  const handleCancelRequest = async (requestId: string) => {
    try {
      const response = await fetch(`/api/v1/school-partnerships/library-visits/requests/${requestId}`, {
        method: 'DELETE',
      })

      if (response.ok) {
        toast.success('Request cancelled')
        fetchRequests()
      }
    } catch (error) {
      console.error('Error cancelling request:', error)
      toast.error('Failed to cancel request')
    }
  }

  return (
    <div className="min-h-screen bg-earth-50 dark:bg-earth-900 p-4 md:p-8">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-earth-900 dark:text-earth-50 mb-4">
            Library Visit Scheduling
          </h1>
          <p className="text-earth-600 dark:text-earth-400">
            Schedule and track school visits to the library
          </p>
        </div>

        {/* Controls */}
        <div className="bg-white dark:bg-earth-800 rounded-xl shadow-lg p-6 mb-8">
          <div className="flex flex-col md:flex-row gap-4 items-end">
            <div className="flex-1">
              <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-2">
                School
              </label>
              <select
                value={selectedSchoolId}
                onChange={(e) => setSelectedSchoolId(e.target.value)}
                className="w-full px-4 py-2 border border-earth-300 dark:border-earth-600 rounded-lg dark:bg-earth-700 dark:text-earth-100"
              >
                <option value="">-- Choose a school --</option>
                {schools.map((school) => (
                  <option key={school.id} value={school.id}>
                    {school.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex gap-2 w-full md:w-auto">
              <button
                onClick={() => setView('scheduled')}
                className={`flex-1 px-4 py-2 rounded-lg font-medium transition ${
                  view === 'scheduled'
                    ? 'bg-earth-600 text-white'
                    : 'bg-earth-100 dark:bg-earth-700 text-earth-900 dark:text-earth-50'
                }`}
              >
                Scheduled Visits
              </button>
              <button
                onClick={() => setView('requests')}
                className={`flex-1 px-4 py-2 rounded-lg font-medium transition relative ${
                  view === 'requests'
                    ? 'bg-earth-600 text-white'
                    : 'bg-earth-100 dark:bg-earth-700 text-earth-900 dark:text-earth-50'
                }`}
              >
                My Requests
                {requests.filter((r) => r.status === 'pending').length > 0 && (
                  <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">
                    {requests.filter((r) => r.status === 'pending').length}
                  </span>
                )}
              </button>
              <button
                onClick={() => setShowRequestModal(true)}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition font-medium"
              >
                Request Visit
              </button>
            </div>
          </div>
        </div>

        {/* Scheduled Visits */}
        {view === 'scheduled' && (
          <div className="space-y-6">
            {loading ? (
              <div className="text-center py-12 text-earth-600 dark:text-earth-400">
                Loading visits...
              </div>
            ) : visits.length === 0 ? (
              <div className="bg-white dark:bg-earth-800 rounded-xl shadow-lg p-12 text-center">
                <p className="text-earth-600 dark:text-earth-400">
                  No scheduled visits yet. Request a visit to get started!
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {visits.map((visit) => (
                  <div key={visit.id} className="bg-white dark:bg-earth-800 rounded-xl shadow-lg p-6">
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <h3 className="text-lg font-bold text-earth-900 dark:text-earth-50 mb-1">
                          {visit.schoolName}
                        </h3>
                        <p className="text-sm text-earth-600 dark:text-earth-400">
                          {visit.gradeLevel} Class
                        </p>
                      </div>
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap ${
                          visit.status === 'scheduled'
                            ? 'bg-blue-100 text-blue-900'
                            : visit.status === 'completed'
                              ? 'bg-green-100 text-green-900'
                              : 'bg-red-100 text-red-900'
                        }`}
                      >
                        {visit.status.charAt(0).toUpperCase() + visit.status.slice(1)}
                      </span>
                    </div>

                    <div className="space-y-2 mb-4 p-3 bg-earth-50 dark:bg-earth-700 rounded-lg">
                      <div className="flex justify-between text-sm">
                        <span className="text-earth-600 dark:text-earth-400">Date:</span>
                        <span className="font-semibold text-earth-900 dark:text-earth-50">
                          {new Date(visit.visitDate).toLocaleDateString()}
                        </span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-earth-600 dark:text-earth-400">Time:</span>
                        <span className="font-semibold text-earth-900 dark:text-earth-50">
                          {visit.startTime} - {visit.endTime}
                        </span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-earth-600 dark:text-earth-400">Students:</span>
                        <span className="font-semibold text-earth-900 dark:text-earth-50">
                          {visit.numberOfStudents}
                        </span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-earth-600 dark:text-earth-400">Teacher:</span>
                        <span className="font-semibold text-earth-900 dark:text-earth-50">
                          {visit.classroomTeacher}
                        </span>
                      </div>
                    </div>

                    {visit.activities.length > 0 && (
                      <div className="mb-4">
                        <p className="text-sm text-earth-600 dark:text-earth-400 font-semibold mb-2">
                          Planned Activities:
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {visit.activities.map((activity, idx) => (
                            <span
                              key={idx}
                              className="px-2 py-1 text-xs rounded-full bg-green-100 dark:bg-green-900 text-green-900 dark:text-green-100"
                            >
                              {activity}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {visit.notes && (
                      <p className="text-sm text-earth-600 dark:text-earth-400 italic">
                        Notes: {visit.notes}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Requests */}
        {view === 'requests' && (
          <div className="bg-white dark:bg-earth-800 rounded-xl shadow-lg overflow-hidden">
            {requests.length === 0 ? (
              <div className="p-12 text-center text-earth-600 dark:text-earth-400">
                No visit requests submitted yet. Submit a request to schedule a visit!
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-earth-100 dark:bg-earth-700 border-b border-earth-300 dark:border-earth-600">
                    <tr>
                      <th className="px-6 py-3 text-left text-sm font-semibold text-earth-900 dark:text-earth-50">
                        Date Requested
                      </th>
                      <th className="px-6 py-3 text-left text-sm font-semibold text-earth-900 dark:text-earth-50">
                        Teacher
                      </th>
                      <th className="px-6 py-3 text-left text-sm font-semibold text-earth-900 dark:text-earth-50">
                        Grade/Students
                      </th>
                      <th className="px-6 py-3 text-left text-sm font-semibold text-earth-900 dark:text-earth-50">
                        Purpose
                      </th>
                      <th className="px-6 py-3 text-left text-sm font-semibold text-earth-900 dark:text-earth-50">
                        Status
                      </th>
                      <th className="px-6 py-3 text-right text-sm font-semibold text-earth-900 dark:text-earth-50">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-earth-200 dark:divide-earth-700">
                    {requests.map((request) => (
                      <tr key={request.id} className="hover:bg-earth-50 dark:hover:bg-earth-700 transition">
                        <td className="px-6 py-4 text-earth-600 dark:text-earth-400 text-sm">
                          {new Date(request.requestDate).toLocaleDateString()}
                        </td>
                        <td className="px-6 py-4 text-earth-900 dark:text-earth-50">{request.teacherName}</td>
                        <td className="px-6 py-4 text-earth-900 dark:text-earth-50 text-sm">
                          {request.gradeLevel} / {request.numberOfStudents} students
                        </td>
                        <td className="px-6 py-4 text-earth-600 dark:text-earth-400 text-sm">
                          {request.purpose}
                        </td>
                        <td className="px-6 py-4">
                          <span
                            className={`px-3 py-1 rounded-full text-sm font-semibold whitespace-nowrap ${
                              request.status === 'approved'
                                ? 'bg-green-100 text-green-900'
                                : request.status === 'scheduled'
                                  ? 'bg-blue-100 text-blue-900'
                                  : request.status === 'pending'
                                    ? 'bg-yellow-100 text-yellow-900'
                                    : 'bg-red-100 text-red-900'
                            }`}
                          >
                            {request.status.charAt(0).toUpperCase() + request.status.slice(1)}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-right">
                          {request.status === 'pending' && (
                            <button
                              onClick={() => handleCancelRequest(request.id)}
                              className="px-3 py-1 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded transition text-sm"
                            >
                              Cancel
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* Request Modal */}
        {showRequestModal && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50 overflow-y-auto">
            <div className="bg-white dark:bg-earth-800 rounded-xl shadow-2xl max-w-md w-full p-8 my-8">
              <h2 className="text-2xl font-bold text-earth-900 dark:text-earth-50 mb-6">
                Request Library Visit
              </h2>

              <div className="space-y-4 mb-6">
                <div>
                  <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-2">
                    Requested Date *
                  </label>
                  <input
                    type="date"
                    value={requestedDate}
                    onChange={(e) => setRequestedDate(e.target.value)}
                    className="w-full px-4 py-2 border border-earth-300 dark:border-earth-600 rounded-lg dark:bg-earth-700 dark:text-earth-100"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-2">
                    Teacher Name *
                  </label>
                  <input
                    type="text"
                    value={teacherName}
                    onChange={(e) => setTeacherName(e.target.value)}
                    placeholder="Your name"
                    className="w-full px-4 py-2 border border-earth-300 dark:border-earth-600 rounded-lg dark:bg-earth-700 dark:text-earth-100 placeholder-earth-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-2">
                    Grade Level *
                  </label>
                  <input
                    type="text"
                    value={gradeLevel}
                    onChange={(e) => setGradeLevel(e.target.value)}
                    placeholder="e.g., 3rd Grade"
                    className="w-full px-4 py-2 border border-earth-300 dark:border-earth-600 rounded-lg dark:bg-earth-700 dark:text-earth-100 placeholder-earth-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-2">
                    Number of Students *
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={numberOfStudents}
                    onChange={(e) => setNumberOfStudents(e.target.value)}
                    placeholder="Number of students"
                    className="w-full px-4 py-2 border border-earth-300 dark:border-earth-600 rounded-lg dark:bg-earth-700 dark:text-earth-100 placeholder-earth-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-2">
                    Purpose/Goals *
                  </label>
                  <textarea
                    value={purpose}
                    onChange={(e) => setPurpose(e.target.value)}
                    placeholder="What would you like to focus on during the visit?"
                    rows={3}
                    className="w-full px-4 py-2 border border-earth-300 dark:border-earth-600 rounded-lg dark:bg-earth-700 dark:text-earth-100 placeholder-earth-500"
                  />
                </div>
              </div>

              <div className="flex gap-4">
                <button
                  onClick={() => setShowRequestModal(false)}
                  className="flex-1 px-4 py-2 bg-earth-200 dark:bg-earth-700 text-earth-900 dark:text-earth-50 rounded-lg hover:bg-earth-300 dark:hover:bg-earth-600 transition"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSubmitRequest}
                  className="flex-1 px-4 py-2 bg-earth-600 text-white rounded-lg hover:bg-earth-700 transition font-medium"
                >
                  Submit Request
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
