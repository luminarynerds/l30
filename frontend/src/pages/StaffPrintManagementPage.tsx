import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { StaffLayout } from '../components/staff/StaffLayout'
import {
  Printer,
  Loader2,
  AlertTriangle,
  CheckCircle,
  RefreshCw,
  ListOrdered,
  Clock,
  FileText,
} from 'lucide-react'
import toast from 'react-hot-toast'
import api from '../api/api'
import { useTranslation } from '@/i18n'

interface PrinterData {
  id: number
  name: string
  location: string
  status: string
  black_toner_level?: number
  paper_level?: number
}

interface PrinterAlert {
  id: number
  printer_name: string
  printer_location: string
  alert_type: string
  severity: string
  message: string
}

interface PrintJob {
  id: number
  job_name: string
  pages: number
  status: string
  submitted_at: string
}

type TabId = 'printers' | 'queue'

export default function StaffPrintManagementPage() {
  const { t } = useTranslation()
  const { user, isLoading: authLoading } = useAuth()
  const navigate = useNavigate()
  const [printers, setPrinters] = useState<PrinterData[]>([])
  const [alerts, setAlerts] = useState<PrinterAlert[]>([])
  const [queue, setQueue] = useState<PrintJob[]>([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<TabId>('printers')

  useEffect(() => {
    if (!authLoading && (!user || user.role === 'PATRON')) {
      toast.error('Staff access required')
      navigate('/account')
    }
  }, [authLoading, user, navigate])

  const fetchData = async () => {
    try {
      const [printersRes, alertsRes, queueRes] = await Promise.all([
        api.get('/print/printers'),
        api.get('/print/alerts'),
        api.get('/print/queue'),
      ])

      setPrinters(printersRes.data)
      setAlerts(alertsRes.data)
      setQueue(queueRes.data.jobs || [])
    } catch {
      // Data may not be available
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (user && user.role !== 'PATRON') {
      fetchData()
      const interval = setInterval(fetchData, 30000)
      return () => clearInterval(interval)
    }
  }, [user])

  const handleResolveAlert = async (alertId: number) => {
    try {
      await api.post(`/print/alerts/${alertId}/resolve`)
      setAlerts((prev) => prev.filter((a) => a.id !== alertId))
      toast.success('Alert resolved')
    } catch {
      toast.error(t('staffPrintManagement.failedToResolveAlert'))
    }
  }

  const tabs: { id: TabId; label: string; icon: React.ReactNode; count: number }[] = [
    { id: 'printers', label: 'Printers', icon: <Printer className="w-4 h-4" />, count: printers.length },
    { id: 'queue', label: 'Print Queue', icon: <ListOrdered className="w-4 h-4" />, count: queue.length },
  ]

  if (authLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-8 h-8 motion-safe:animate-spin text-brand-accent dark:text-brand-accent-light" />
      </div>
    )
  }

  if (!user || user.role === 'PATRON') return <></>

  const onlinePrinters = printers.filter((p) => p.status === 'online').length

  return (
    <StaffLayout title="Print Management">
      <div>
          {/* Header */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-brand-cream dark:bg-earth-800/30 rounded-xl">
                <Printer className="w-6 h-6 text-brand-accent dark:text-brand-accent-light" />
              </div>
              <h1 className="text-2xl font-serif font-bold text-brand-dark dark:text-brand-cream">
                Print Management
              </h1>
            </div>
            <button
              onClick={() => { setLoading(true); fetchData() }}
              className="flex items-center gap-2 px-4 py-2 text-sm bg-brand-cream dark:bg-earth-800 hover:bg-brand-border dark:hover:bg-earth-700 text-brand-dark dark:text-brand-cream rounded-lg transition-colors"
            >
              <RefreshCw className="w-4 h-4" /> Refresh
            </button>
          </div>

          {/* Quick Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-4 border border-brand-border dark:border-earth-700">
              <p className="text-sm text-brand-dark/60 dark:text-brand-cream/60">Total Printers</p>
              <p className="text-2xl font-bold text-brand-dark dark:text-brand-cream">{printers.length}</p>
            </div>
            <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-4 border border-brand-border dark:border-earth-700">
              <p className="text-sm text-brand-dark/60 dark:text-brand-cream/60">Online</p>
              <p className="text-2xl font-bold text-green-700 dark:text-green-400">{onlinePrinters}</p>
            </div>
            <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-4 border border-brand-border dark:border-earth-700">
              <p className="text-sm text-brand-dark/60 dark:text-brand-cream/60">Queue</p>
              <p className="text-2xl font-bold text-brand-dark dark:text-brand-cream">{queue.length}</p>
            </div>
            <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-4 border border-brand-border dark:border-earth-700">
              <p className="text-sm text-brand-dark/60 dark:text-brand-cream/60">Active Alerts</p>
              <p className={`text-2xl font-bold ${alerts.length > 0 ? 'text-red-600 dark:text-red-400' : 'text-brand-dark dark:text-brand-cream'}`}>
                {alerts.length}
              </p>
            </div>
          </div>

          {/* Alerts */}
          {alerts.length > 0 && (
            <div className="bg-red-50 dark:bg-red-900/10 rounded-xl p-4 border border-red-200 dark:border-red-900/30">
              <h2 className="text-sm font-semibold text-red-800 dark:text-red-300 mb-3 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4" />
                Active Alerts ({alerts.length})
              </h2>
              <div className="space-y-2">
                {alerts.map((alert) => (
                  <div
                    key={alert.id}
                    className="flex items-center justify-between bg-brand-white dark:bg-earth-800 p-3 rounded-lg border border-brand-border dark:border-earth-700"
                  >
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-brand-dark dark:text-brand-cream text-sm">{alert.printer_name}</p>
                      <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70">{alert.message}</p>
                      <p className="text-xs text-brand-dark/50 dark:text-brand-cream/50 mt-0.5">{alert.printer_location}</p>
                    </div>
                    <button
                      onClick={() => handleResolveAlert(alert.id)}
                      className="shrink-0 ml-3 flex items-center gap-1 px-3 py-1.5 bg-green-600 hover:bg-green-700 text-white rounded-lg text-sm transition-colors"
                    >
                      <CheckCircle className="w-3.5 h-3.5" />
                      Resolve
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Tabs */}
          <div className="border-b border-brand-border dark:border-earth-700">
            <nav className="flex gap-4 overflow-x-auto">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2 pb-3 px-1 border-b-2 transition-colors whitespace-nowrap ${
                    activeTab === tab.id
                      ? 'border-brand-accent text-brand-accent dark:text-brand-accent-light'
                      : 'border-transparent text-brand-dark/70 dark:text-brand-cream/80 hover:text-brand-dark dark:hover:text-brand-cream'
                  }`}
                >
                  {tab.icon}
                  <span className="font-medium">{tab.label}</span>
                  <span className="text-xs bg-brand-cream dark:bg-earth-700 px-1.5 py-0.5 rounded-full">
                    {tab.count}
                  </span>
                </button>
              ))}
            </nav>
          </div>

          {/* Tab Content */}
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-6 h-6 animate-spin text-brand-accent" />
            </div>
          ) : (
            <>
              {/* Printers Tab */}
              {activeTab === 'printers' && (
                <div>
                  {printers.length === 0 ? (
                    <div className="text-center py-12 text-brand-dark/70 dark:text-brand-cream/70">
                      <Printer className="w-12 h-12 mx-auto mb-3 opacity-50" />
                      <p>No printers configured</p>
                    </div>
                  ) : (
                    <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {printers.map((printer) => (
                        <div
                          key={printer.id}
                          className={`bg-brand-white dark:bg-earth-800 rounded-xl p-5 border ${
                            printer.status === 'online'
                              ? 'border-brand-border dark:border-earth-700'
                              : 'border-red-200 dark:border-red-900/50'
                          }`}
                        >
                          <div className="flex justify-between items-start mb-4">
                            <div>
                              <h3 className="font-semibold text-brand-dark dark:text-brand-cream">{printer.name}</h3>
                              <p className="text-sm text-brand-dark/60 dark:text-brand-cream/60">{printer.location}</p>
                            </div>
                            <span
                              className={`px-2 py-0.5 rounded text-xs font-medium ${
                                printer.status === 'online'
                                  ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400'
                                  : 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400'
                              }`}
                            >
                              {printer.status.toUpperCase()}
                            </span>
                          </div>

                          <div className="space-y-3">
                            {printer.black_toner_level !== undefined && (
                              <div>
                                <div className="flex justify-between text-xs mb-1 text-brand-dark/70 dark:text-brand-cream/70">
                                  <span>Black Toner</span>
                                  <span className="font-medium">{printer.black_toner_level}%</span>
                                </div>
                                <div className="w-full bg-brand-cream dark:bg-earth-600 rounded-full h-2">
                                  <div
                                    className={`h-2 rounded-full transition-all ${
                                      printer.black_toner_level > 20 ? 'bg-brand-dark dark:bg-brand-cream' : 'bg-red-500'
                                    }`}
                                    style={{ width: `${printer.black_toner_level}%` }}
                                  />
                                </div>
                              </div>
                            )}

                            {printer.paper_level !== undefined && (
                              <div>
                                <div className="flex justify-between text-xs mb-1 text-brand-dark/70 dark:text-brand-cream/70">
                                  <span>Paper Level</span>
                                  <span className="font-medium">{printer.paper_level}%</span>
                                </div>
                                <div className="w-full bg-brand-cream dark:bg-earth-600 rounded-full h-2">
                                  <div
                                    className={`h-2 rounded-full transition-all ${
                                      printer.paper_level > 15 ? 'bg-brand-accent' : 'bg-amber-500'
                                    }`}
                                    style={{ width: `${printer.paper_level}%` }}
                                  />
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Queue Tab */}
              {activeTab === 'queue' && (
                <div>
                  {queue.length === 0 ? (
                    <div className="text-center py-12 text-brand-dark/70 dark:text-brand-cream/70">
                      <FileText className="w-12 h-12 mx-auto mb-3 opacity-50" />
                      <p>{t('staffPrintManagement.noJobsInQueue')}</p>
                    </div>
                  ) : (
                    <div className="bg-brand-white dark:bg-earth-800 rounded-xl border border-brand-border dark:border-earth-700 overflow-hidden">
                      <table className="w-full">
                        <thead className="bg-brand-cream/50 dark:bg-earth-700/50 border-b border-brand-border dark:border-earth-700">
                          <tr>
                            <th className="px-4 py-3 text-left text-xs font-semibold text-brand-dark/70 dark:text-brand-cream/70 uppercase tracking-wider">Job Name</th>
                            <th className="px-4 py-3 text-left text-xs font-semibold text-brand-dark/70 dark:text-brand-cream/70 uppercase tracking-wider">Pages</th>
                            <th className="px-4 py-3 text-left text-xs font-semibold text-brand-dark/70 dark:text-brand-cream/70 uppercase tracking-wider">Status</th>
                            <th className="px-4 py-3 text-left text-xs font-semibold text-brand-dark/70 dark:text-brand-cream/70 uppercase tracking-wider">Submitted</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-brand-border dark:divide-earth-700">
                          {queue.map((job) => (
                            <tr key={job.id} className="hover:bg-brand-cream/30 dark:hover:bg-earth-700/30 transition-colors">
                              <td className="px-4 py-3 text-sm text-brand-dark dark:text-brand-cream font-medium">{job.job_name}</td>
                              <td className="px-4 py-3 text-sm text-brand-dark/70 dark:text-brand-cream/70">{job.pages}</td>
                              <td className="px-4 py-3 text-sm">
                                <span className="px-2 py-0.5 bg-brand-cream dark:bg-earth-700 text-brand-dark dark:text-brand-cream rounded text-xs font-medium capitalize">
                                  {job.status}
                                </span>
                              </td>
                              <td className="px-4 py-3 text-sm text-brand-dark/60 dark:text-brand-cream/60 flex items-center gap-1">
                                <Clock className="w-3 h-3" />
                                {new Date(job.submitted_at).toLocaleTimeString('en-US', {
                                  hour: 'numeric',
                                  minute: '2-digit',
                                })}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
      </div>
                  )}
      </div>
              )}
            </>
          )}
      </div>
    </StaffLayout>
  )
}
