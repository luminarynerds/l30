/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useCallback, useId, useMemo, useState } from 'react'
import { Printer, Scale } from 'lucide-react'
import StandardPageLayout from '@/components/StandardPageLayout'
import { Button } from '@/components/ui/Button'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { VISIBLE_IN_DARK } from '@/components/what-gives/fields'
import { PrintedPage } from '@/components/what-gives/PrintedPage'
import { useWorksheetText } from '@/components/what-gives/useWorksheetText'
import { ShortForm } from '@/components/what-gives/ShortForm'
import { WorksheetForm } from '@/components/what-gives/WorksheetForm'
import { usePageMeta } from '@/hooks/usePageMeta'
import { useWhatGivesWorksheet } from '@/hooks/useWhatGivesWorksheet'
import { useTranslation } from '@/i18n'
import { calculate } from '@/lib/whatGives/calculate'
import { blankWorksheet } from '@/lib/whatGives/worksheet'

const STARTING_SERVICES = ['frontDesk', 'collection', 'programs', 'outreach', 'administration'] as const

/** Today in the reader's own time zone, as YYYY-MM-DD. */
function today(): string {
  const now = new Date()
  return [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((part) => String(part).padStart(2, '0')).join('-')
}

function printPage(): void {
  // Counts the press only. Nothing typed into the worksheet is sent.
  const { umami } = window as { umami?: { track?: (event: string) => void } }
  umami?.track?.('what-gives-print')
  window.print()
}

export default function WhatGivesPage(): React.ReactElement {
  const { t, language } = useTranslation()
  const { text, contentLanguage, isEnglishFallback } = useWorksheetText()
  const makeBlank = useCallback(
    () => blankWorksheet(STARTING_SERVICES.map((key) => text(`startingServices.${key}`)), today()),
    [text],
  )
  const { worksheet, update, startOver, isSaving } = useWhatGivesWorksheet(makeBlank)
  const result = useMemo(() => calculate(worksheet), [worksheet])
  const [isConfirming, setIsConfirming] = useState(false)
  // A new key clears half-typed text the fields hold themselves.
  const [formKey, setFormKey] = useState(0)
  const previewId = useId()

  usePageMeta({
    title: text('title'),
    description: text('metaDescription'),
    canonicalPath: '/tools/what-gives',
  })

  return (
    <>
      <div lang={contentLanguage}>
        <StandardPageLayout title={text('title')} subtitle={text('subtitle')} icon={Scale} maxWidth="read">
          <div className="space-y-2 text-base text-earth-700 dark:text-lsc-cream">
            {isEnglishFallback && <p lang={language}>{t('whatGives.englishOnly')}</p>}
            <p>{text('privacy')}</p>
          </div>

          <div key={formKey} className="space-y-6">
            {worksheet.detailed ? (
              <WorksheetForm
                worksheet={worksheet}
                result={result}
                update={update}
                text={text}
                language={contentLanguage}
              />
            ) : (
              <ShortForm worksheet={worksheet} update={update} text={text} />
            )}
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="-ml-3 text-left underline"
              onClick={() => update((w) => ({ ...w, detailed: !w.detailed }))}
            >
              {text(worksheet.detailed ? 'short.goShort' : 'short.goDetailed')}
            </Button>
          </div>

          {!isSaving && (
            <p role="alert" className="font-medium text-status-danger-700 dark:text-status-danger-300">
              {text('notSaving')}
            </p>
          )}

          {result.direction !== 'none' && (
          <section aria-labelledby={previewId} className="space-y-4">
            <h2 id={previewId} className="font-serif text-2xl text-earth-700 dark:text-lsc-cream">
              {text('preview.title')}
            </h2>
            <div className="flex flex-wrap gap-3">
              <Button type="button" leftIcon={<Printer className="h-5 w-5" />} onClick={printPage}>
                {text('print')}
              </Button>
              <Button type="button" variant="secondary" className={VISIBLE_IN_DARK} onClick={() => setIsConfirming(true)}>
                {text('startOver')}
              </Button>
            </div>
            <PrintedPage worksheet={worksheet} result={result} text={text} language={contentLanguage} />
          </section>
          )}
        </StandardPageLayout>
      </div>
      <ConfirmDialog
        open={isConfirming}
        title={text('startOverTitle')}
        body={text('startOverBody')}
        confirmLabel={text('startOver')}
        tone="danger"
        onCancel={() => setIsConfirming(false)}
        onConfirm={() => {
          startOver()
          setFormKey((key) => key + 1)
          setIsConfirming(false)
        }}
      />
    </>
  )
}
