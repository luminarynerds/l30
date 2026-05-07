/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
interface DemoBannerProps {
  isPublic: boolean
}

export default function DemoBanner({ isPublic }: DemoBannerProps) {
  const message = isPublic
    ? "You're exploring a live demo of L30."
    : "You're exploring a demo. Your changes won't be saved."

  return (
    <div className="fixed top-0 left-0 right-0 z-50 bg-amber-500 text-amber-950 px-4 py-2 text-center text-sm font-medium">
      <span>{message}</span>
      {!isPublic && (
        <a
          href="/setup"
          className="ml-4 inline-flex items-center rounded bg-amber-950 px-3 py-1 text-xs font-medium text-amber-100 hover:bg-amber-900"
        >
          Set Up My Library
        </a>
      )}
    </div>
  )
}
