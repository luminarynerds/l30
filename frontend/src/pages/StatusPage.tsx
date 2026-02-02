import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import {
  Activity,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Clock,
  RefreshCw,
  Server,
  Database,
  Globe,
  User,
  Book,
  Smartphone,
  Wifi,
  HelpCircle,
  ArrowRight,
  Calendar,
  Info
} from 'lucide-react'

type ServiceStatus = 'operational' | 'degraded' | 'outage' | 'maintenance'

interface Service {
  id: string
  name: string
  description: string
  status: ServiceStatus
  icon: React.ElementType
  lastChecked: Date
}

interface Incident {
  id: string
  title: string
  status: 'investigating' | 'identified' | 'monitoring' | 'resolved'
  severity: 'minor' | 'major' | 'critical'
  startedAt: Date
  updatedAt: Date
  description: string
  updates: Array<{
    timestamp: Date
    message: string
  }>
}

interface UptimeDay {
  date: Date
  status: ServiceStatus
  uptimePercent: number
}

// Mock data - in production this would come from an API
const mockServices: Service[] = [
  {
    id: 'catalog',
    name: 'Library Catalog',
    description: 'Search and browse our collection of books, media, and resources',
    status: 'operational',
    icon: Book,
    lastChecked: new Date(),
  },
  {
    id: 'accounts',
    name: 'Account System',
    description: 'Login, manage holds, renewals, and library card information',
    status: 'operational',
    icon: User,
    lastChecked: new Date(),
  },
  {
    id: 'digital',
    name: 'Digital Resources',
    description: 'eBooks, audiobooks, streaming media, and online databases',
    status: 'operational',
    icon: Smartphone,
    lastChecked: new Date(),
  },
  {
    id: 'website',
    name: 'Website',
    description: 'Main library website, events, and online services',
    status: 'operational',
    icon: Globe,
    lastChecked: new Date(),
  },
  {
    id: 'database',
    name: 'Database Services',
    description: 'Research databases, journals, and reference materials',
    status: 'operational',
    icon: Database,
    lastChecked: new Date(),
  },
  {
    id: 'wifi',
    name: 'Public WiFi',
    description: 'In-library wireless internet access',
    status: 'operational',
    icon: Wifi,
    lastChecked: new Date(),
  },
]

// Mock incidents - empty array means no current incidents
const mockIncidents: Incident[] = []

// Mock scheduled maintenance
const mockMaintenance: Array<{
  id: string
  title: string
  scheduledStart: Date
  scheduledEnd: Date
  affectedServices: string[]
  description: string
}> = []

// Generate mock uptime history (last 30 days, all operational for demo)
function generateUptimeHistory(): UptimeDay[] {
  const history: UptimeDay[] = []
  const today = new Date()

  for (let i = 29; i >= 0; i--) {
    const date = new Date(today)
    date.setDate(date.getDate() - i)
    history.push({
      date,
      status: 'operational',
      uptimePercent: 99.9 + Math.random() * 0.1, // 99.9% - 100%
    })
  }

  return history
}

const mockUptimeHistory = generateUptimeHistory()

function getStatusColor(status: ServiceStatus): string {
  switch (status) {
    case 'operational':
      return 'text-green-600 dark:text-green-400'
    case 'degraded':
      return 'text-yellow-600 dark:text-yellow-400'
    case 'outage':
      return 'text-red-600 dark:text-red-400'
    case 'maintenance':
      return 'text-blue-600 dark:text-blue-400'
    default:
      return 'text-gray-600 dark:text-gray-400'
  }
}

function getStatusBgColor(status: ServiceStatus): string {
  switch (status) {
    case 'operational':
      return 'bg-green-100 dark:bg-green-900/30'
    case 'degraded':
      return 'bg-yellow-100 dark:bg-yellow-900/30'
    case 'outage':
      return 'bg-red-100 dark:bg-red-900/30'
    case 'maintenance':
      return 'bg-blue-100 dark:bg-blue-900/30'
    default:
      return 'bg-gray-100 dark:bg-gray-900/30'
  }
}

function getStatusIcon(status: ServiceStatus): React.ElementType {
  switch (status) {
    case 'operational':
      return CheckCircle2
    case 'degraded':
      return AlertTriangle
    case 'outage':
      return XCircle
    case 'maintenance':
      return Clock
    default:
      return HelpCircle
  }
}

function getStatusLabel(status: ServiceStatus): string {
  switch (status) {
    case 'operational':
      return 'Operational'
    case 'degraded':
      return 'Degraded Performance'
    case 'outage':
      return 'Service Outage'
    case 'maintenance':
      return 'Under Maintenance'
    default:
      return 'Unknown'
  }
}

function formatTime(date: Date): string {
  return date.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  })
}

function formatDate(date: Date): string {
  return date.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  })
}

function formatDateTime(date: Date): string {
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  })
}

export default function StatusPage(): React.ReactElement {
  const [services, setServices] = useState<Service[]>(mockServices)
  const [incidents] = useState<Incident[]>(mockIncidents)
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date())
  const [isRefreshing, setIsRefreshing] = useState(false)

  // Calculate overall system status
  const getOverallStatus = (): ServiceStatus => {
    if (services.some((s: Service) => s.status === 'outage')) return 'outage'
    if (services.some((s: Service) => s.status === 'maintenance')) return 'maintenance'
    if (services.some((s: Service) => s.status === 'degraded')) return 'degraded'
    return 'operational'
  }

  const overallStatus = getOverallStatus()
  const OverallStatusIcon = getStatusIcon(overallStatus)

  // Calculate uptime percentage
  const uptimePercent = mockUptimeHistory.reduce((acc, day) => acc + day.uptimePercent, 0) / mockUptimeHistory.length

  // Simulate refresh
  const handleRefresh = async () => {
    setIsRefreshing(true)
    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 1000))
    setLastUpdated(new Date())
    setServices(services.map((s: Service) => ({ ...s, lastChecked: new Date() })))
    setIsRefreshing(false)
  }

  // Auto-refresh every 60 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      setLastUpdated(new Date())
    }, 60000)
    return () => clearInterval(interval)
  }, [])

  return (
    <div className="space-y-10 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <section className="text-center py-6">
        <div className="flex items-center justify-center gap-3 mb-4">
          <div className="w-12 h-12 rounded-xl bg-lsc-cream dark:bg-earth-800/30 flex items-center justify-center">
            <Activity aria-hidden="true" className="w-6 h-6 text-lsc-orange" />
          </div>
          <h1 className="text-3xl md:text-4xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
            System Status
          </h1>
        </div>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/80 max-w-2xl mx-auto">
          Real-time status of Little Schitt Creek Regional Library services.
          Check here to see if our systems are running smoothly.
        </p>
      </section>

      {/* Overall Status Banner */}
      <section
        className={`rounded-xl p-6 ${getStatusBgColor(overallStatus)} border ${
          overallStatus === 'operational' ? 'border-green-200 dark:border-green-800' :
          overallStatus === 'degraded' ? 'border-yellow-200 dark:border-yellow-800' :
          overallStatus === 'outage' ? 'border-red-200 dark:border-red-800' :
          'border-blue-200 dark:border-blue-800'
        }`}
        role="status"
        aria-live="polite"
      >
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-4">
            <div className={`w-14 h-14 rounded-full ${getStatusBgColor(overallStatus)} flex items-center justify-center`}>
              <OverallStatusIcon
                aria-hidden="true"
                className={`w-8 h-8 ${getStatusColor(overallStatus)}`}
              />
            </div>
            <div>
              <h2 className={`text-xl font-bold ${getStatusColor(overallStatus)}`}>
                {overallStatus === 'operational'
                  ? 'All Systems Operational'
                  : getStatusLabel(overallStatus)}
              </h2>
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                Last updated: {formatTime(lastUpdated)}
              </p>
            </div>
          </div>
          <button
            onClick={handleRefresh}
            disabled={isRefreshing}
            className="inline-flex items-center gap-2 px-4 py-2 bg-lsc-white dark:bg-earth-700 hover:bg-lsc-cream dark:hover:bg-earth-600 text-lsc-dark dark:text-lsc-cream text-sm font-medium rounded-xl border border-lsc-border dark:border-earth-600 transition-colors disabled:opacity-50"
            aria-label="Refresh status"
          >
            <RefreshCw
              aria-hidden="true"
              className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`}
            />
            {isRefreshing ? 'Refreshing...' : 'Refresh'}
          </button>
        </div>
      </section>

      {/* Active Incidents */}
      {incidents.length > 0 && (
        <section className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl p-6">
          <div className="flex items-center gap-2 mb-4">
            <AlertTriangle aria-hidden="true" className="w-5 h-5 text-red-600 dark:text-red-400" />
            <h2 className="font-serif font-bold text-xl text-red-800 dark:text-red-200">
              Active Incidents
            </h2>
          </div>
          <div className="space-y-4">
            {incidents.map((incident) => (
              <div key={incident.id} className="bg-white dark:bg-earth-800 rounded-lg p-4">
                <div className="flex items-start justify-between gap-4 mb-2">
                  <h3 className="font-medium text-lsc-dark dark:text-lsc-cream">
                    {incident.title}
                  </h3>
                  <span className={`text-xs font-medium px-2 py-1 rounded-full ${
                    incident.severity === 'critical' ? 'bg-red-100 text-red-700 dark:bg-red-900/50 dark:text-red-300' :
                    incident.severity === 'major' ? 'bg-orange-100 text-orange-700 dark:bg-orange-900/50 dark:text-orange-300' :
                    'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/50 dark:text-yellow-300'
                  }`}>
                    {incident.severity.charAt(0).toUpperCase() + incident.severity.slice(1)}
                  </span>
                </div>
                <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mb-2">
                  {incident.description}
                </p>
                <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">
                  Started: {formatDateTime(incident.startedAt)} | Status: {incident.status}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Scheduled Maintenance */}
      {mockMaintenance.length > 0 && (
        <section className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-xl p-6">
          <div className="flex items-center gap-2 mb-4">
            <Calendar aria-hidden="true" className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            <h2 className="font-serif font-bold text-xl text-blue-800 dark:text-blue-200">
              Scheduled Maintenance
            </h2>
          </div>
          <div className="space-y-4">
            {mockMaintenance.map((maintenance) => (
              <div key={maintenance.id} className="bg-white dark:bg-earth-800 rounded-lg p-4">
                <h3 className="font-medium text-lsc-dark dark:text-lsc-cream mb-2">
                  {maintenance.title}
                </h3>
                <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mb-2">
                  {maintenance.description}
                </p>
                <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">
                  {formatDateTime(maintenance.scheduledStart)} - {formatDateTime(maintenance.scheduledEnd)}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* No Issues Message */}
      {incidents.length === 0 && mockMaintenance.length === 0 && overallStatus === 'operational' && (
        <section className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-xl p-6">
          <div className="flex items-start gap-4">
            <div className="w-10 h-10 rounded-full bg-green-100 dark:bg-green-800/50 flex items-center justify-center flex-shrink-0">
              <CheckCircle2 aria-hidden="true" className="w-5 h-5 text-green-600 dark:text-green-400" />
            </div>
            <div>
              <h2 className="font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-2">No Current Issues</h2>
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
                All library systems are running normally. There are no active incidents or scheduled maintenance at this time.
              </p>
            </div>
          </div>
        </section>
      )}

      {/* Service Status List */}
      <section className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 shadow-sm">
        <div className="flex items-center gap-2 mb-6">
          <Server aria-hidden="true" className="w-5 h-5 text-lsc-orange" />
          <h2 className="font-serif font-bold text-xl text-lsc-dark dark:text-lsc-cream">
            Service Status
          </h2>
        </div>
        <div className="space-y-4">
          {services.map((service) => {
            const StatusIcon = getStatusIcon(service.status)
            const ServiceIcon = service.icon
            return (
              <div
                key={service.id}
                className="flex items-center justify-between p-4 bg-lsc-cream dark:bg-lsc-brown rounded-2xl border border-lsc-border dark:border-earth-700"
              >
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-xl bg-lsc-white dark:bg-earth-700 flex items-center justify-center">
                    <ServiceIcon aria-hidden="true" className="w-5 h-5 text-lsc-dark/70 dark:text-lsc-cream/70" />
                  </div>
                  <div>
                    <h3 className="font-medium text-lsc-dark dark:text-lsc-cream">
                      {service.name}
                    </h3>
                    <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                      {service.description}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <StatusIcon
                    aria-hidden="true"
                    className={`w-5 h-5 ${getStatusColor(service.status)}`}
                  />
                  <span className={`text-sm font-medium ${getStatusColor(service.status)}`}>
                    {getStatusLabel(service.status)}
                  </span>
                </div>
              </div>
            )
          })}
        </div>
      </section>

      {/* Uptime History */}
      <section className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 shadow-sm">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2">
            <Clock aria-hidden="true" className="w-5 h-5 text-lsc-orange" />
            <h2 className="font-serif font-bold text-xl text-lsc-dark dark:text-lsc-cream">
              30-Day Uptime History
            </h2>
          </div>
          <div className="text-right">
            <span className="text-2xl font-bold text-green-600 dark:text-green-400">
              {uptimePercent.toFixed(2)}%
            </span>
            <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">Average Uptime</p>
          </div>
        </div>

        {/* Uptime bars */}
        <div className="mb-4">
          <div className="flex gap-1" role="img" aria-label="30-day uptime history chart">
            {mockUptimeHistory.map((day, index) => (
              <div
                key={index}
                className={`flex-1 h-8 rounded ${
                  day.status === 'operational' ? 'bg-green-500 dark:bg-green-600' :
                  day.status === 'degraded' ? 'bg-yellow-500 dark:bg-yellow-600' :
                  day.status === 'outage' ? 'bg-red-500 dark:bg-red-600' :
                  'bg-blue-500 dark:bg-blue-600'
                }`}
                title={`${formatDate(day.date)}: ${day.uptimePercent.toFixed(2)}% uptime`}
              />
            ))}
          </div>
          <div className="flex justify-between mt-2 text-xs text-lsc-dark/70 dark:text-lsc-cream/70">
            <span>30 days ago</span>
            <span>Today</span>
          </div>
        </div>

        {/* Legend */}
        <div className="flex flex-wrap gap-4 text-sm">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded bg-green-500" />
            <span className="text-lsc-dark/70 dark:text-lsc-cream/80">Operational</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded bg-yellow-500" />
            <span className="text-lsc-dark/70 dark:text-lsc-cream/80">Degraded</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded bg-red-500" />
            <span className="text-lsc-dark/70 dark:text-lsc-cream/80">Outage</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded bg-blue-500" />
            <span className="text-lsc-dark/70 dark:text-lsc-cream/80">Maintenance</span>
          </div>
        </div>
      </section>

      {/* Information Section */}
      <section className="bg-lsc-cream dark:bg-earth-800/50 rounded-xl p-6 border border-lsc-border dark:border-earth-700">
        <div className="flex items-start gap-4">
          <div className="w-10 h-10 rounded-full bg-lsc-white dark:bg-earth-700 flex items-center justify-center flex-shrink-0">
            <Info aria-hidden="true" className="w-5 h-5 text-lsc-orange" />
          </div>
          <div>
            <h2 className="font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-2">
              About This Page
            </h2>
            <div className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80 space-y-2">
              <p>
                This page shows the current operational status of all library systems and services.
                We monitor our systems 24/7 and update this page automatically.
              </p>
              <p>
                <strong>What the statuses mean:</strong>
              </p>
              <ul className="list-disc list-inside space-y-1 ml-2">
                <li><span className="text-green-600 dark:text-green-400 font-medium">Operational</span> - The service is working normally</li>
                <li><span className="text-yellow-600 dark:text-yellow-400 font-medium">Degraded</span> - The service is working but may be slower than usual</li>
                <li><span className="text-red-600 dark:text-red-400 font-medium">Outage</span> - The service is not available</li>
                <li><span className="text-blue-600 dark:text-blue-400 font-medium">Maintenance</span> - Planned maintenance is in progress</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Contact Support CTA */}
      <section className="bg-gradient-to-br from-lsc-cream to-lsc-cream dark:from-earth-800 dark:to-earth-800 rounded-xl p-8 text-center">
        <div className="flex items-center justify-center gap-2 mb-4">
          <HelpCircle aria-hidden="true" className="w-6 h-6 text-lsc-orange" />
          <h2 className="font-serif font-bold text-xl text-lsc-dark dark:text-lsc-cream">
            Still Having Issues?
          </h2>
        </div>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/80 max-w-xl mx-auto mb-6">
          If everything shows as operational but you're still experiencing problems,
          our staff is here to help. Contact us and we'll get to the bottom of it.
        </p>
        <div className="flex flex-wrap justify-center gap-4">
          <Link
            to="/contact"
            className="inline-flex items-center gap-2 px-6 py-3 bg-lsc-orange hover:bg-lsc-orange/90 text-white font-medium rounded-2xl transition-colors"
          >
            Contact Support
            <ArrowRight className="w-4 h-4" />
          </Link>
          <a
            href="tel:5551234567"
            className="inline-flex items-center gap-2 px-6 py-3 bg-lsc-white dark:bg-earth-700 hover:bg-lsc-cream dark:hover:bg-earth-600 text-lsc-dark dark:text-lsc-cream font-medium rounded-2xl border border-lsc-border dark:border-earth-600 transition-colors"
          >
            Call (555) 123-4567
          </a>
        </div>
      </section>
    </div>
  )
}
