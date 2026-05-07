/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { Card, CardHeader, CardTitle, CardContent } from '../../components/ui/card'

interface PrintPreviewProps {
  jobName: string
  pageCount: number
  previewUrl?: string | null
}

export function PrintPreview({ jobName, pageCount, previewUrl }: PrintPreviewProps) {
  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle>Preview: {jobName}</CardTitle>
      </CardHeader>
      <CardContent>
        {previewUrl ? (
          <div className="border border-lsc-border dark:border-earth-700 rounded-lg overflow-hidden">
            <img src={previewUrl} alt={`Preview of ${jobName}`} className="w-full" />
          </div>
        ) : (
          <div className="bg-earth-100 dark:bg-earth-800 rounded-lg p-8 text-center text-lsc-dark/70 dark:text-lsc-cream/70">
            <div className="text-lg mb-2">{jobName}</div>
            <div className="text-sm">{pageCount} page{pageCount !== 1 ? 's' : ''}</div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
