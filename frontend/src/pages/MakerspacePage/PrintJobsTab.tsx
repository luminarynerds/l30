/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import React from 'react'
import {
  Loader2,
  Upload,
  FileText,
  CheckCircle,
} from 'lucide-react'
import { useTranslation } from '@/i18n'
import { getJobStatusBadge } from './utils'
import type { useMakerspace } from './useMakerspace'

type MakerspaceReturn = ReturnType<typeof useMakerspace>

interface PrintJobsTabProps {
  selectedJobResource: MakerspaceReturn['selectedJobResource']
  setSelectedJobResource: MakerspaceReturn['setSelectedJobResource']
  jobProjectName: MakerspaceReturn['jobProjectName']
  setJobProjectName: MakerspaceReturn['setJobProjectName']
  jobFile: MakerspaceReturn['jobFile']
  setJobFile: MakerspaceReturn['setJobFile']
  jobNotes: MakerspaceReturn['jobNotes']
  setJobNotes: MakerspaceReturn['setJobNotes']
  jobCapableResources: MakerspaceReturn['jobCapableResources']
  myJobsData: MakerspaceReturn['myJobsData']
  jobsLoading: MakerspaceReturn['jobsLoading']
  handleJobSubmit: MakerspaceReturn['handleJobSubmit']
  submitJobMutation: MakerspaceReturn['submitJobMutation']
}

const PrintJobsTab: React.FC<PrintJobsTabProps> = ({
  selectedJobResource,
  setSelectedJobResource,
  jobProjectName,
  setJobProjectName,
  jobFile,
  setJobFile,
  jobNotes,
  setJobNotes,
  jobCapableResources,
  myJobsData,
  jobsLoading,
  handleJobSubmit,
  submitJobMutation,
}) => {
  const { t } = useTranslation()

  return (
    <div>
      {/* Submit New Job */}
      <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700 mb-8">
        <h3 className="font-serif font-semibold text-lg text-lsc-dark dark:text-earth-50 mb-6">
          Submit a New Print Job
        </h3>

        <div className="space-y-6">
          {/* Resource Selection */}
          <div>
            <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-2">
              Select Machine
            </label>
            <select
              value={selectedJobResource}
              onChange={(e) => setSelectedJobResource(e.target.value ? Number(e.target.value) : '')}
              className="w-full px-4 py-2.5 border border-lsc-border dark:border-earth-700 rounded-xl bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-earth-50 focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
            >
              <option value="">Choose a printer...</option>
              {jobCapableResources.map((resource) => (
                <option key={resource.id} value={resource.id}>
                  {resource.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-2">
              Project Name
            </label>
            <input
              type="text"
              value={jobProjectName}
              onChange={(e) => setJobProjectName(e.target.value)}
              placeholder={t('makerspace.enterAProjectName')}
              className="w-full px-4 py-2.5 border border-lsc-border dark:border-earth-700 rounded-xl bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-earth-50 focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
            />
          </div>

          {/* File Upload */}
          <div>
            <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-2">
              Upload File (STL, OBJ, GCODE)
            </label>
            <div className="border-2 border-dashed border-lsc-border dark:border-earth-700 rounded-xl p-6 text-center">
              <input
                type="file"
                accept=".stl,.obj,.gcode,.3mf"
                onChange={(e) => setJobFile(e.target.files?.[0] || null)}
                className="hidden"
                id="job-file-upload"
              />
              <label
                htmlFor="job-file-upload"
                className="cursor-pointer flex flex-col items-center"
              >
                <Upload className="w-8 h-8 text-lsc-border dark:text-lsc-cream/70 mb-2" />
                {jobFile ? (
                  <span className="text-sm text-lsc-dark dark:text-earth-50 font-medium">
                    {jobFile.name}
                  </span>
                ) : (
                  <span className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                    Click to upload or drag and drop
                  </span>
                )}
              </label>
            </div>
          </div>

          {/* Notes */}
          <div>
            <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-2">
              Notes (optional)
            </label>
            <textarea
              value={jobNotes}
              onChange={(e) => setJobNotes(e.target.value)}
              placeholder={t('makerspace.anySpecialInstructionsMaterialPreferences')}
              rows={3}
              className="w-full px-4 py-2.5 border border-lsc-border dark:border-earth-700 rounded-xl bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-earth-50 focus:ring-2 focus:ring-lsc-orange focus:border-transparent resize-none"
            />
          </div>

          {/* Submit Button */}
          <button
            onClick={handleJobSubmit}
            disabled={!selectedJobResource || !jobFile || !jobProjectName || submitJobMutation.isPending}
            className={`w-full px-6 py-3 rounded-xl font-medium transition-colors flex items-center justify-center gap-2 ${
              selectedJobResource && jobFile && jobProjectName && !submitJobMutation.isPending
                ? 'bg-lsc-orange hover:bg-lsc-orange/90 text-white'
                : 'bg-lsc-cream dark:bg-lsc-brown text-lsc-dark/70 dark:text-lsc-cream/70 cursor-not-allowed'
            }`}
          >
            {submitJobMutation.isPending ? (
              <>
                <Loader2 className="w-4 h-4 motion-safe:animate-spin" />
                Submitting...
              </>
            ) : (
              <>
                <Upload className="w-4 h-4" />
                Submit Job for Review
              </>
            )}
          </button>
        </div>
      </div>

      {/* My Jobs List */}
      <div>
        <h3 className="font-serif font-semibold text-lg text-lsc-dark dark:text-earth-50 mb-4">
          Your Print Jobs
        </h3>
        {jobsLoading ? (
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-8 border border-lsc-border dark:border-earth-700 text-center">
            <Loader2 className="w-8 h-8 motion-safe:animate-spin mx-auto text-lsc-orange mb-2" />
            <p className="text-lsc-dark/70 dark:text-lsc-cream/70">Loading jobs...</p>
          </div>
        ) : myJobsData?.items && myJobsData.items.length > 0 ? (
          <div className="space-y-3">
            {myJobsData.items.map((job) => (
              <div
                key={job.id}
                className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 border border-lsc-border dark:border-earth-700"
              >
                <div className="flex justify-between items-start mb-2">
                  <div>
                    <h4 className="font-medium text-lsc-dark dark:text-earth-50">
                      {job.job_number}
                    </h4>
                    <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                      {job.resource_name || 'Printer'} - Submitted {new Date(job.created_at).toLocaleDateString()}
                    </p>
                  </div>
                  {getJobStatusBadge(job.status)}
                </div>
                {job.notes && (
                  <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mt-2">
                    Notes: {job.notes}
                  </p>
                )}
                {job.estimated_cost && (
                  <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
                    Estimated cost: ${Number(job.estimated_cost).toFixed(2)}
                  </p>
                )}
                {job.status === 'ready_pickup' && (
                  <div className="mt-3 p-3 bg-teal-50 dark:bg-teal-900/20 rounded-xl">
                    <p className="text-sm text-teal-700 dark:text-teal-400 flex items-center gap-2">
                      <CheckCircle className="w-4 h-4" />
                      Your print is ready! Pick it up at the Makerspace desk.
                    </p>
                  </div>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-8 border border-lsc-border dark:border-earth-700 text-center">
            <FileText className="w-12 h-12 mx-auto text-lsc-border dark:text-lsc-cream/70 mb-3" />
            <p className="text-lsc-dark/70 dark:text-lsc-cream/70">
              No print jobs yet. Submit a job above to get started!
            </p>
          </div>
        )}
      </div>
    </div>
  )
}

export default PrintJobsTab
