import React, { useState } from 'react'
import {
  AlertTriangle,
  Cloud,
  Zap,
  Users,
  Wrench,
  Plus,
  Copy,
  CheckCircle,
} from 'lucide-react'

interface ClosureTemplate {
  id: string
  label: string
  reason: string
  description: string
  icon: React.ReactNode
  documentation?: string
}

interface ClosureReasonTemplatesProps {
  onSelectReason?: (reason: string) => void
}

export const ClosureReasonTemplates: React.FC<
  ClosureReasonTemplatesProps
> = ({ onSelectReason }) => {
  const [customReason, setCustomReason] = useState('')
  const [showCustom, setShowCustom] = useState(false)
  const [selectedId, setSelectedId] = useState<string | null>(null)

  const templates: ClosureTemplate[] = [
    {
      id: 'weather',
      label: 'Severe Weather',
      reason: 'Severe Weather',
      description: 'For weather emergencies (storms, snow, extreme temps)',
      icon: <Cloud className="w-6 h-6" />,
      documentation:
        'Closure due to severe weather conditions posing safety risks to patrons and staff. All activities cancelled.',
    },
    {
      id: 'power',
      label: 'Power Outage',
      reason: 'Power Outage',
      description: 'For unexpected power failures or electrical issues',
      icon: <Zap className="w-6 h-6" />,
      documentation:
        'Emergency closure due to power outage. Services unavailable. Regular operations will resume when power is restored.',
    },
    {
      id: 'emergency',
      label: 'Emergency Closure',
      reason: 'Emergency Closure',
      description: 'For immediate unforeseen emergencies',
      icon: <AlertTriangle className="w-6 h-6" />,
      documentation:
        'Emergency closure due to unforeseen circumstances. Safety of patrons and staff is our priority.',
    },
    {
      id: 'staffing',
      label: 'Staffing Issue',
      reason: 'Insufficient Staffing',
      description: 'For unexpected staff shortages or emergencies',
      icon: <Users className="w-6 h-6" />,
      documentation:
        'Temporary closure due to unexpected staffing situation. We apologize for the inconvenience.',
    },
    {
      id: 'maintenance',
      label: 'Emergency Maintenance',
      reason: 'Emergency Maintenance',
      description: 'For equipment failures or urgent repairs',
      icon: <Wrench className="w-6 h-6" />,
      documentation:
        'Emergency maintenance closure for critical repairs. Operations will resume as soon as possible.',
    },
  ]

  const handleSelectTemplate = (template: ClosureTemplate) => {
    setSelectedId(template.id)
    onSelectReason?.(template.reason)
  }

  const handleCustomReason = () => {
    if (customReason.trim()) {
      onSelectReason?.(customReason)
      setShowCustom(false)
      setCustomReason('')
    }
  }

  return (
    <div className="space-y-6">
      {/* Templates Grid */}
      <div>
        <h3 className="text-lg font-bold text-earth-900 dark:text-earth-50 mb-4">
          Common Closure Reasons
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {templates.map((template) => (
            <button
              key={template.id}
              onClick={() => handleSelectTemplate(template)}
              className={`text-left p-4 rounded-lg border-2 transition ${
                selectedId === template.id
                  ? 'border-lsc-orange bg-earth-50 dark:bg-earth-800/20'
                  : 'border-earth-200 dark:border-earth-700 bg-white dark:bg-earth-800 hover:border-earth-300 dark:hover:border-earth-600'
              }`}
            >
              <div className="flex items-start gap-3">
                <div
                  className={`p-2 rounded ${
                    selectedId === template.id
                      ? 'bg-earth-100 dark:bg-earth-800/30 text-lsc-orange dark:text-lsc-orange-light'
                      : 'bg-earth-100 dark:bg-earth-700 text-earth-600 dark:text-earth-300'
                  }`}
                >
                  {template.icon}
                </div>

                <div className="flex-1">
                  <h4 className="font-bold text-earth-900 dark:text-earth-50">{template.label}</h4>
                  <p className="text-sm text-earth-600 dark:text-earth-300 mt-1">
                    {template.description}
                  </p>

                  {template.documentation && (
                    <div className="mt-3 p-2 bg-earth-50 dark:bg-earth-900 rounded text-xs text-earth-700 dark:text-earth-200 border-l-2 border-earth-300 dark:border-earth-500">
                      <p className="font-medium mb-1">Pre-filled documentation:</p>
                      <p>{template.documentation}</p>
                    </div>
                  )}
                </div>

                {selectedId === template.id && (
                  <CheckCircle className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light flex-shrink-0 mt-1" />
                )}
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Custom Reason */}
      <div className="border-t border-earth-200 dark:border-earth-700 pt-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold text-earth-900 dark:text-earth-50">Custom Reason</h3>
          <button
            onClick={() => setShowCustom(!showCustom)}
            className="px-3 py-2 text-earth-700 dark:text-earth-200 bg-earth-100 dark:bg-earth-700 hover:bg-earth-200 dark:hover:bg-earth-600 rounded font-medium flex items-center gap-2 transition text-sm"
          >
            <Plus className="w-4 h-4" />
            Add Custom
          </button>
        </div>

        {showCustom && (
          <div className="bg-earth-50 dark:bg-earth-900 border border-earth-200 dark:border-earth-700 rounded-lg p-4 space-y-3">
            <div>
              <label className="block text-sm font-medium text-earth-700 dark:text-earth-200 mb-2">
                Closure Reason
              </label>
              <input
                type="text"
                value={customReason}
                onChange={(e) => setCustomReason(e.target.value)}
                placeholder="Enter your custom closure reason..."
                maxLength={255}
                className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded focus:outline-none focus:ring-2 focus:ring-lsc-orange dark:focus:ring-lsc-orange-light dark:bg-earth-800 dark:text-white"
              />
              <p className="text-xs text-earth-600 dark:text-earth-300 mt-1">
                {customReason.length}/255 characters
              </p>
            </div>

            <div className="flex gap-2">
              <button
                onClick={handleCustomReason}
                disabled={!customReason.trim()}
                className="flex-1 py-2 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded font-medium transition disabled:opacity-50"
              >
                Use Custom Reason
              </button>
              <button
                onClick={() => {
                  setShowCustom(false)
                  setCustomReason('')
                }}
                className="flex-1 py-2 bg-earth-200 dark:bg-earth-600 hover:bg-earth-300 dark:hover:bg-earth-500 text-earth-700 dark:text-earth-200 rounded font-medium transition"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Reference Guide */}
      <div className="bg-earth-50 dark:bg-earth-800/20 border border-earth-200 dark:border-earth-700 rounded-lg p-4">
        <h4 className="font-medium text-earth-900 dark:text-earth-200 mb-2">Reason Selection Tips</h4>
        <ul className="text-sm text-earth-800 dark:text-lsc-orange-light space-y-1 list-disc list-inside">
          <li>Be concise but descriptive</li>
          <li>Use clear language patrons will understand</li>
          <li>Include timeframe if known</li>
          <li>Templates auto-populate documentation suggestions</li>
          <li>Custom reasons can be saved for future use</li>
        </ul>
      </div>
    </div>
  )
}
