import { Wifi, Smartphone, Laptop, Eye, EyeOff, Copy, Check, AlertCircle, HelpCircle } from 'lucide-react'
import { useState } from 'react'
import toast from 'react-hot-toast'
import { COPY_FEEDBACK_DURATION_MS } from '@/constants/timeouts'

export default function WiFiPage() {
  const [showPassword, setShowPassword] = useState(false)
  const [copied, setCopied] = useState<string | null>(null)

  const networkName = 'LSC-Public'
  const password = 'LibraryWifi2026'

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text)
    setCopied(label)
    toast.success(`Copied ${label}!`)
    setTimeout(() => setCopied(null), COPY_FEEDBACK_DURATION_MS)
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="mb-12">
        <div className="inline-flex items-center gap-3 mb-4">
          <div className="p-3 bg-brand-accent/10 rounded-full">
            <Wifi className="w-8 h-8 text-brand-accent" />
          </div>
          <h1 className="text-4xl font-bold text-brand-dark dark:text-brand-cream">Free High-Speed WiFi</h1>
        </div>
        <p className="text-lg text-brand-dark/70 dark:text-brand-cream/80">
          Connect to our library network and enjoy high-speed internet access from anywhere in the building.
        </p>
      </div>

      {/* Connection Info */}
      <div className="grid gap-6 mb-8">
        {/* Network Name */}
        <div className="bg-white dark:bg-earth-800 rounded-xl p-6 border border-brand-border dark:border-earth-700">
          <h2 className="text-lg font-semibold text-brand-dark dark:text-brand-cream mb-4">Network Name</h2>
          <div className="flex items-center justify-between gap-4 p-4 bg-brand-cream/50 dark:bg-earth-700/50 rounded-lg">
            <code className="font-mono text-lg text-brand-dark dark:text-brand-cream">{networkName}</code>
            <button
              onClick={() => copyToClipboard(networkName, 'Network Name')}
              className="p-2 hover:bg-brand-border dark:hover:bg-earth-600 rounded-lg transition"
            >
              {copied === 'Network Name' ? (
                <Check className="w-5 h-5 text-green-600" />
              ) : (
                <Copy className="w-5 h-5 text-brand-accent" />
              )}
            </button>
          </div>
        </div>

        {/* Password */}
        <div className="bg-white dark:bg-earth-800 rounded-xl p-6 border border-brand-border dark:border-earth-700">
          <h2 className="text-lg font-semibold text-brand-dark dark:text-brand-cream mb-4">Password</h2>
          <div className="flex items-center justify-between gap-4 p-4 bg-brand-cream/50 dark:bg-earth-700/50 rounded-lg">
            <code className="font-mono text-lg text-brand-dark dark:text-brand-cream">
              {showPassword ? password : '•'.repeat(password.length)}
            </code>
            <div className="flex gap-2">
              <button
                onClick={() => setShowPassword(!showPassword)}
                className="p-2 hover:bg-brand-border dark:hover:bg-earth-600 rounded-lg transition"
              >
                {showPassword ? (
                  <EyeOff className="w-5 h-5 text-brand-accent" />
                ) : (
                  <Eye className="w-5 h-5 text-brand-accent" />
                )}
              </button>
              <button
                onClick={() => copyToClipboard(password, 'Password')}
                className="p-2 hover:bg-brand-border dark:hover:bg-earth-600 rounded-lg transition"
              >
                {copied === 'Password' ? (
                  <Check className="w-5 h-5 text-green-600" />
                ) : (
                  <Copy className="w-5 h-5 text-brand-accent" />
                )}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Connection Guide */}
      <div className="bg-brand-cream/30 dark:bg-brand-dark/30 rounded-xl p-6 mb-8 border border-brand-border dark:border-earth-700">
        <h2 className="text-xl font-semibold text-brand-dark dark:text-brand-cream mb-6">How to Connect</h2>

        <div className="space-y-6">
          {/* iPhone/iPad */}
          <div className="border-l-4 border-brand-accent pl-4">
            <div className="flex items-center gap-2 mb-3">
              <Smartphone className="w-5 h-5 text-brand-accent" />
              <h3 className="font-semibold text-brand-dark dark:text-brand-cream">iPhone/iPad</h3>
            </div>
            <ol className="space-y-2 text-brand-dark/80 dark:text-brand-cream/80 text-sm">
              <li>1. Open Settings → WiFi</li>
              <li>2. Select "LSC-Public" from the network list</li>
              <li>3. Enter the password when prompted</li>
              <li>4. You're connected! 🎉</li>
            </ol>
          </div>

          {/* Android */}
          <div className="border-l-4 border-brand-accent pl-4">
            <div className="flex items-center gap-2 mb-3">
              <Smartphone className="w-5 h-5 text-brand-accent" />
              <h3 className="font-semibold text-brand-dark dark:text-brand-cream">Android Phone/Tablet</h3>
            </div>
            <ol className="space-y-2 text-brand-dark/80 dark:text-brand-cream/80 text-sm">
              <li>1. Open Settings → WiFi</li>
              <li>2. Tap "LSC-Public" from the available networks</li>
              <li>3. Enter the password</li>
              <li>4. Tap "Connect"</li>
            </ol>
          </div>

          {/* Laptop/Computer */}
          <div className="border-l-4 border-brand-accent pl-4">
            <div className="flex items-center gap-2 mb-3">
              <Laptop className="w-5 h-5 text-brand-accent" />
              <h3 className="font-semibold text-brand-dark dark:text-brand-cream">Windows/Mac/Linux</h3>
            </div>
            <ol className="space-y-2 text-brand-dark/80 dark:text-brand-cream/80 text-sm">
              <li>1. Click the WiFi icon in your system tray/menu bar</li>
              <li>2. Select "LSC-Public"</li>
              <li>3. Enter the password</li>
              <li>4. Open your browser - you may see a login page (optional)</li>
            </ol>
          </div>
        </div>
      </div>

      {/* Troubleshooting */}
      <div className="bg-white dark:bg-earth-800 rounded-xl p-6 border border-brand-border dark:border-earth-700">
        <div className="flex items-center gap-2 mb-6">
          <AlertCircle className="w-6 h-6 text-brand-accent" />
          <h2 className="text-xl font-semibold text-brand-dark dark:text-brand-cream">Troubleshooting</h2>
        </div>

        <div className="space-y-4">
          <details className="border-b border-brand-border dark:border-earth-700 pb-4">
            <summary className="font-semibold text-brand-dark dark:text-brand-cream cursor-pointer hover:text-brand-accent">
              Can't see the WiFi network?
            </summary>
            <p className="mt-3 text-brand-dark/70 dark:text-brand-cream/70 text-sm">
              Try turning WiFi off and back on, or restart your device. If the network still doesn't appear, ask a staff member at the front desk - we may be experiencing a technical issue.
            </p>
          </details>

          <details className="border-b border-brand-border dark:border-earth-700 pb-4">
            <summary className="font-semibold text-brand-dark dark:text-brand-cream cursor-pointer hover:text-brand-accent">
              Wrong password error?
            </summary>
            <p className="mt-3 text-brand-dark/70 dark:text-brand-cream/70 text-sm">
              Double-check the password is entered exactly as shown above. Passwords are case-sensitive. If you're still having trouble, visit the front desk or tech support area.
            </p>
          </details>

          <details className="border-b border-brand-border dark:border-earth-700 pb-4">
            <summary className="font-semibold text-brand-dark dark:text-brand-cream cursor-pointer hover:text-brand-accent">
              Connected but no internet?
            </summary>
            <p className="mt-3 text-brand-dark/70 dark:text-brand-cream/70 text-sm">
              Try "forgetting" the network and reconnecting. Or restart your device. If the problem persists, speak with our tech support staff - they can help diagnose the issue.
            </p>
          </details>

          <details className="border-b border-brand-border dark:border-earth-700 pb-4">
            <summary className="font-semibold text-brand-dark dark:text-brand-cream cursor-pointer hover:text-brand-accent">
              Slow connection speed?
            </summary>
            <p className="mt-3 text-brand-dark/70 dark:text-brand-cream/70 text-sm">
              WiFi speed depends on how many people are connected. Try moving closer to a router or ask staff where the strongest signal is located. For demanding tasks, our public computers offer a wired connection.
            </p>
          </details>
        </div>
      </div>

      {/* Need Help */}
      <div className="mt-8 bg-brand-accent/10 dark:bg-brand-accent/20 rounded-xl p-6 border border-brand-accent/30">
        <div className="flex items-center gap-3 mb-3">
          <HelpCircle className="w-6 h-6 text-brand-accent" />
          <h3 className="font-semibold text-brand-dark dark:text-brand-cream">Still having trouble?</h3>
        </div>
        <p className="text-brand-dark/70 dark:text-brand-cream/70 mb-4">
          Our tech support team is here to help! Visit the tech support desk or ask any staff member for assistance.
        </p>
        <a href="/tech-support" className="inline-block px-4 py-2 bg-brand-accent text-white rounded-lg hover:bg-brand-accent/90 transition">
          Visit Tech Support
        </a>
      </div>
    </div>
  )
}
