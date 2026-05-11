/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useState, useMemo } from 'react'
import {
  Hammer,
  Zap,
  Lock,
  Users,
  AlertCircle,
  Award,
  Wrench,
  Info,
  ArrowRight,
} from 'lucide-react'
import { useTranslation} from '@/i18n'
import YouthSubNav from '@/pages/youth/YouthSubNav'

interface Equipment {
  id: string
  name: string
  description: string
  category: string
  certificationRequired: boolean
  available: number
  total: number
  icon: React.ReactNode
}

export default function YouthMakerspacePage(): React.ReactElement {
  const { t } = useTranslation()
  const equipment: Equipment[] = useMemo(() => [
    {
      id: '3d-printer-1',
      name: '3D Printer (Prusa)',
      description: t('youthMakerspace.highPrecisionFdmPrinterFor'),
      category: 'Printing',
      certificationRequired: true,
      available: 2,
      total: 3,
      icon: <Zap aria-hidden="true" className="w-6 h-6" />,
    },
    {
      id: 'laser-cutter',
      name: 'Laser Cutter',
      description: t('youthMakerspace.cutsAndEngravesWoodAcrylic'),
      category: 'Cutting',
      certificationRequired: true,
      available: 1,
      total: 1,
      icon: <Wrench aria-hidden="true" className="w-6 h-6" />,
    },
    {
      id: 'soldering-station',
      name: 'Soldering Station',
      description: t('youthMakerspace.forElectronicsAndCircuitBoard'),
      category: 'Electronics',
      certificationRequired: true,
      available: 4,
      total: 4,
      icon: <Zap aria-hidden="true" className="w-6 h-6" />,
    },
    {
      id: 'cnc-machine',
      name: 'CNC Machine',
      description: t('youthMakerspace.precisionMachiningForWoodAnd'),
      category: 'Machining',
      certificationRequired: true,
      available: 0,
      total: 1,
      icon: <Hammer aria-hidden="true" className="w-6 h-6" />,
    },
    {
      id: 'vinyl-cutter',
      name: 'Vinyl Cutter',
      description: t('youthMakerspace.cutVinylForDecalsStickers'),
      category: 'Cutting',
      certificationRequired: false,
      available: 2,
      total: 2,
      icon: <Wrench aria-hidden="true" className="w-6 h-6" />,
    },
    {
      id: 'sewing-machine',
      name: 'Sewing Machine',
      description: t('youthMakerspace.heavyDutySewingForTextile'),
      category: 'Textiles',
      certificationRequired: false,
      available: 3,
      total: 3,
      icon: <Hammer aria-hidden="true" className="w-6 h-6" />,
    },
  ], [t])
  const [activeTab, setActiveTab] = useState<'equipment' | 'certifications'>('equipment')

  return (
    <div className="min-h-screen bg-lsc-cream dark:bg-lsc-dark">
      <YouthSubNav />
      {/* Header */}
      <div className="bg-lsc-white dark:bg-earth-800 border-b border-lsc-border dark:border-earth-700">
        <div className="max-w-6xl mx-auto px-4 py-8">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-lsc-cream dark:bg-earth-800/30 rounded-xl">
              <Hammer aria-hidden="true" className="w-8 h-8 text-lsc-rose dark:text-lsc-rose-light" />
            </div>
            <div>
              <h1 className="text-3xl font-serif font-bold text-lsc-dark dark:text-earth-50">
                Youth Makerspace
              </h1>
              <p className="text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
                Create, build, and innovate with our equipment and tools
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 py-8">
        {/* Info Banner */}
        <div className="bg-earth-50 dark:bg-earth-800/20 border border-lsc-border dark:border-earth-700 rounded-xl p-6 mb-8">
          <div className="flex gap-3">
            <AlertCircle aria-hidden="true" className="w-5 h-5 text-lsc-rose dark:text-lsc-rose-light flex-shrink-0 mt-0.5" />
            <div>
              <h3 className="font-serif font-semibold text-earth-900 dark:text-earth-200 mb-1">Youth Makerspace Hours</h3>
              <p className="text-earth-800 dark:text-lsc-rose-light text-sm">
                Open Monday-Friday: 3 PM - 7 PM | Saturday: 10 AM - 4 PM | Closed Sundays. Most equipment requires certification. Sessions are free for library members!
              </p>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="border-b border-lsc-border dark:border-earth-700 mb-8">
          <nav className="flex gap-6">
            {[
              { id: 'equipment', label: 'Equipment', icon: <Hammer aria-hidden="true" className="w-4 h-4" /> },
              { id: 'certifications', label: 'Certifications', icon: <Award aria-hidden="true" className="w-4 h-4" /> },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as 'equipment' | 'certifications')}
                className={`flex items-center gap-2 pb-3 border-b-2 transition-colors ${
                  activeTab === tab.id
                    ? 'border-earth-600 text-lsc-rose dark:text-lsc-rose-light'
                    : 'border-transparent text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark dark:hover:text-lsc-border'
                }`}
              >
                {tab.icon}
                <span className="font-medium">{tab.label}</span>
              </button>
            ))}
          </nav>
        </div>

        {/* Equipment Tab */}
        {activeTab === 'equipment' && (
          <div className="grid md:grid-cols-2 gap-6">
            {equipment.map((item) => (
              <div
                key={item.id}
                className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700 hover:shadow-md transition-shadow"
              >
                <div className="flex items-start justify-between mb-4">
                  <div className="p-3 bg-lsc-cream dark:bg-earth-800/50 rounded-lg text-lsc-rose dark:text-lsc-rose-light">
                    {item.icon}
                  </div>
                  {item.certificationRequired && (
                    <span className="px-3 py-1 bg-status-warning-100 dark:bg-status-warning-900/30 text-status-warning-800 dark:text-status-warning-300 rounded-full text-xs font-medium flex items-center gap-1">
                      <Lock aria-hidden="true" className="w-3 h-3" />
                      Cert Required
                    </span>
                  )}
                </div>

                <h3 className="font-serif text-lg font-semibold text-lsc-dark dark:text-earth-50 mb-2">{item.name}</h3>
                <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-4">{item.description}</p>

                <div className="space-y-3 mb-4">
                  <div className="flex items-center gap-2 text-sm">
                    <span className="text-xs font-medium bg-lsc-cream dark:bg-earth-800/50 text-lsc-rose dark:text-lsc-rose-light px-2 py-1 rounded">
                      {item.category}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2">
                      <Users aria-hidden="true" className="w-4 h-4 text-lsc-dark/70 dark:text-lsc-cream/70" />
                      <span className="text-lsc-dark/70 dark:text-lsc-cream/70">
                        {item.available}/{item.total} available
                      </span>
                    </div>
                    <div className="w-24 bg-lsc-cream dark:bg-earth-800/50 rounded-full h-2">
                      <div
                        className="bg-lsc-rose rounded-full h-2 transition-all"
                        style={{ width: `${(item.available / item.total) * 100}%` }}
                      />
                    </div>
                  </div>
                </div>

                <a
                  href="/makerspace"
                  className="w-full py-2 rounded-lg font-medium transition-colors flex items-center justify-center gap-2 bg-lsc-rose hover:bg-lsc-rose/90 text-white"
                >
                  <ArrowRight aria-hidden="true" className="w-4 h-4" />
                  <span>Reserve on Makerspace Page</span>
                </a>
              </div>
            ))}
          </div>
        )}

        {/* Certifications Tab */}
        {activeTab === 'certifications' && (
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-12 border border-lsc-border dark:border-earth-700 text-center max-w-2xl mx-auto">
            <Info aria-hidden="true" className="w-12 h-12 mx-auto text-lsc-rose dark:text-lsc-rose-light mb-4" />
            <h2 className="text-2xl font-serif font-bold text-lsc-dark dark:text-earth-50 mb-4">
              Certification Tracking -- Coming Soon
            </h2>
            <p className="text-lsc-dark/70 dark:text-lsc-cream/70 max-w-lg mx-auto">
              Certification tracking is being developed. Contact the makerspace staff for current certification info.
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
