/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { Wifi, Smartphone, Laptop, Eye, EyeOff, Copy, Check, AlertCircle, HelpCircle } from 'lucide-react'
import { useState } from 'react'
import toast from 'react-hot-toast'
import { COPY_FEEDBACK_DURATION_MS } from '@/constants/timeouts'
import { t } from '@/i18n'
import { usePageTitle } from '@/hooks/usePageTitle'
import { useBranding } from '@/contexts/BrandingContext'
import PageContainer from '@/components/layout/PageContainer'

export default function WiFiPage() {
  const branding = useBranding()
  usePageTitle('Free WiFi', `Connect to free high-speed WiFi at ${branding.library_short_name}. Network name, password, and connection instructions.`)
  const [showPassword, setShowPassword] = useState(false)
  const [copied, setCopied] = useState<string | null>(null)

  const networkName = 'L30-Public'
  const password = 'LibraryWifi2026'

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text)
    setCopied(label)
    toast.success(t('toast.wiFi.copiedLabel', { label: label }))
    setTimeout(() => setCopied(null), COPY_FEEDBACK_DURATION_MS)
  }

  return (
    <PageContainer width="read" className="py-8">
      {/* Header */}
      <div className="mb-12">
        <div className="inline-flex items-center gap-3 mb-4">
          <div className="p-3 bg-lsc-rose/10 rounded-full">
            <Wifi className="w-8 h-8 text-lsc-rose" />
          </div>
          <h1 className="font-serif text-4xl font-bold text-lsc-dark dark:text-lsc-cream">Free High-Speed WiFi</h1>
        </div>
        <p className="text-lg text-lsc-dark/70 dark:text-lsc-cream/70">
          Connect to our library network and enjoy high-speed internet access from anywhere in the building.
        </p>
      </div>

      {/* Connection Info */}
      <div className="grid gap-6 mb-8">
        {/* Network Name */}
        <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700">
          <h2 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-4">Network Name</h2>
          <div className="flex items-center justify-between gap-4 p-4 bg-lsc-cream/50 dark:bg-earth-700/50 rounded-lg">
            <code className="font-mono text-lg text-lsc-dark dark:text-lsc-cream">{networkName}</code>
            <button
              onClick={() => copyToClipboard(networkName, 'Network Name')}
              aria-label="Copy network name"
              className="p-2 hover:bg-lsc-border dark:hover:bg-earth-600 rounded-lg transition"
            >
              {copied === 'Network Name' ? (
                <Check className="w-5 h-5 text-status-success-600" />
              ) : (
                <Copy className="w-5 h-5 text-lsc-rose" />
              )}
            </button>
          </div>
        </div>

        {/* Password */}
        <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700">
          <h2 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-4">Password</h2>
          <div className="flex items-center justify-between gap-4 p-4 bg-lsc-cream/50 dark:bg-earth-700/50 rounded-lg">
            <code className="font-mono text-lg text-lsc-dark dark:text-lsc-cream">
              {showPassword ? password : '•'.repeat(password.length)}
            </code>
            <div className="flex gap-2">
              <button
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="p-2 hover:bg-lsc-border dark:hover:bg-earth-600 rounded-lg transition"
              >
                {showPassword ? (
                  <EyeOff className="w-5 h-5 text-lsc-rose" />
                ) : (
                  <Eye className="w-5 h-5 text-lsc-rose" />
                )}
              </button>
              <button
                onClick={() => copyToClipboard(password, 'Password')}
                aria-label="Copy password"
                className="p-2 hover:bg-lsc-border dark:hover:bg-earth-600 rounded-lg transition"
              >
                {copied === 'Password' ? (
                  <Check className="w-5 h-5 text-status-success-600" />
                ) : (
                  <Copy className="w-5 h-5 text-lsc-rose" />
                )}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Connection Guide */}
      <div className="bg-lsc-cream/30 dark:bg-lsc-dark/30 rounded-xl p-6 mb-8 border border-lsc-border dark:border-earth-700">
        <h2 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-6">How to Connect</h2>

        <div className="space-y-6">
          {/* iPhone/iPad */}
          <div className="border-l-4 border-lsc-rose pl-4">
            <div className="flex items-center gap-2 mb-3">
              <Smartphone className="w-5 h-5 text-lsc-rose" />
              <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream">iPhone/iPad</h3>
            </div>
            <ol className="space-y-2 text-lsc-dark/80 dark:text-lsc-cream/80 text-sm">
              <li>1. Open Settings → WiFi</li>
              <li>2. Select "L30-Public" from the network list</li>
              <li>3. Enter the password when prompted</li>
              <li>4. You're connected! 🎉</li>
            </ol>
          </div>

          {/* Android */}
          <div className="border-l-4 border-lsc-rose pl-4">
            <div className="flex items-center gap-2 mb-3">
              <Smartphone className="w-5 h-5 text-lsc-rose" />
              <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream">Android Phone/Tablet</h3>
            </div>
            <ol className="space-y-2 text-lsc-dark/80 dark:text-lsc-cream/80 text-sm">
              <li>1. Open Settings → WiFi</li>
              <li>2. Tap "L30-Public" from the available networks</li>
              <li>3. Enter the password</li>
              <li>4. Tap "Connect"</li>
            </ol>
          </div>

          {/* Laptop/Computer */}
          <div className="border-l-4 border-lsc-rose pl-4">
            <div className="flex items-center gap-2 mb-3">
              <Laptop className="w-5 h-5 text-lsc-rose" />
              <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream">Windows/Mac/Linux</h3>
            </div>
            <ol className="space-y-2 text-lsc-dark/80 dark:text-lsc-cream/80 text-sm">
              <li>1. Click the WiFi icon in your system tray/menu bar</li>
              <li>2. Select "L30-Public"</li>
              <li>3. Enter the password</li>
              <li>4. Open your browser - you may see a login page (optional)</li>
            </ol>
          </div>
        </div>
      </div>

      {/* Troubleshooting */}
      <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700">
        <div className="flex items-center gap-2 mb-6">
          <AlertCircle className="w-6 h-6 text-lsc-rose" />
          <h2 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream">Troubleshooting</h2>
        </div>

        <div className="space-y-4">
          <details className="border-b border-lsc-border dark:border-earth-700 pb-4">
            <summary className="font-semibold text-lsc-dark dark:text-lsc-cream cursor-pointer hover:text-lsc-rose">
              Can't see the WiFi network?
            </summary>
            <p className="mt-3 text-lsc-dark/70 dark:text-lsc-cream/70 text-sm">
              Try turning WiFi off and back on, or restart your device. If the network still doesn't appear, ask a staff member at the front desk - we may be experiencing a technical issue.
            </p>
          </details>

          <details className="border-b border-lsc-border dark:border-earth-700 pb-4">
            <summary className="font-semibold text-lsc-dark dark:text-lsc-cream cursor-pointer hover:text-lsc-rose">
              Wrong password error?
            </summary>
            <p className="mt-3 text-lsc-dark/70 dark:text-lsc-cream/70 text-sm">
              Double-check the password is entered exactly as shown above. Passwords are case-sensitive. If you're still having trouble, visit the front desk or tech support area.
            </p>
          </details>

          <details className="border-b border-lsc-border dark:border-earth-700 pb-4">
            <summary className="font-semibold text-lsc-dark dark:text-lsc-cream cursor-pointer hover:text-lsc-rose">
              Connected but no internet?
            </summary>
            <p className="mt-3 text-lsc-dark/70 dark:text-lsc-cream/70 text-sm">
              Try "forgetting" the network and reconnecting. Or restart your device. If the problem persists, speak with our tech support staff - they can help diagnose the issue.
            </p>
          </details>

          <details className="border-b border-lsc-border dark:border-earth-700 pb-4">
            <summary className="font-semibold text-lsc-dark dark:text-lsc-cream cursor-pointer hover:text-lsc-rose">
              Slow connection speed?
            </summary>
            <p className="mt-3 text-lsc-dark/70 dark:text-lsc-cream/70 text-sm">
              WiFi speed depends on how many people are connected. Try moving closer to a router or ask staff where the strongest signal is located. For demanding tasks, our public computers offer a wired connection.
            </p>
          </details>
        </div>
      </div>

      {/* Need Help */}
      <div className="mt-8 bg-lsc-rose/10 dark:bg-lsc-rose/20 rounded-xl p-6 border border-lsc-rose/30">
        <div className="flex items-center gap-3 mb-3">
          <HelpCircle className="w-6 h-6 text-lsc-rose" />
          <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream">Still having trouble?</h3>
        </div>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/70 mb-4">
          Our tech support team is here to help! Visit the tech support desk or ask any staff member for assistance.
        </p>
        <a href="/tech-support" className="inline-block px-4 py-2 bg-lsc-rose text-white rounded-lg hover:bg-lsc-rose/90 transition">
          Visit Tech Support
        </a>
      </div>
    </PageContainer>
  )
}
