import { useState } from 'react'
import { ChevronLeft, Wifi, AlertCircle, WifiOff, Lock, Signal, Gauge, Lightbulb } from 'lucide-react'
import { useTranslation } from '@/i18n'

type TroubleshootingPath = 'no-network' | 'connection-fails' | 'keeps-disconnecting' | 'slow-speed' | null

interface TroubleshootingStep {
  title: string
  content: string | React.ReactNode
  solutions: string[]
  tips?: string[]
}

export default function WiFiTroubleshootingGuide(): React.ReactElement {
  const { t } = useTranslation()
  const [selectedPath, setSelectedPath] = useState<TroubleshootingPath>(null)
  const [currentStep, setCurrentStep] = useState(0)

  const troubleshootingPaths: Record<NonNullable<TroubleshootingPath>, { name: string; steps: TroubleshootingStep[] }> = {
    'no-network': {
      name: "Can't See the WiFi Network",
      steps: [
        {
          title: t('wiFiTroubleshootingGuide.stepConfirmWifiIsEnabled'),
          content: `Make sure your device's WiFi is turned on:

Windows or Laptop:
• Look for a WiFi icon in the bottom right corner
• It should show a WiFi symbol (looks like curved lines)
• If grayed out, click it to turn WiFi ON

iPhone or iPad:
• Swipe down from top-right corner to open Control Center
• Look for the WiFi icon (looks like curved lines)
• If it's not filled in, tap it to turn WiFi ON

Android Phone:
• Swipe down twice to open full Quick Settings
• Find "WiFi" button
• Tap it if it's off (should turn blue when on)`,
          solutions: [
            'Turn WiFi off and back on (wait 10 seconds)',
            'Restart your device completely',
            'Check if airplane mode is ON - turn it OFF',
          ],
          tips: ['WiFi symbols are the same on all devices - curved lines', 'Airplane mode blocks all wireless - disable it first'],
        },
        {
          title: 'Step 2: Confirm You\'re Looking in the Right Place',
          content: `WiFi networks appear in a list. Make sure you\re looking at the complete list:

Windows:
• Click the WiFi icon in the bottom right
• A popup shows all available networks
• Scroll down if list is long
• Look for networks starting with "LSC_" or "Library"

iPhone/iPad:
• Go to Settings → WiFi
• Wait a few seconds for the full list to load
• Look for networks with "LSC_" or "Library" in the name

Android:
• Go to Settings → Network & Internet → WiFi
• Tap "See all" if you don't see many networks
• Look for networks starting with "LSC_" or "Library"`,
          solutions: [
            'Move closer to a library WiFi access point (near windows, public areas)',
            'Wait 30 seconds for the network list to fully load',
            'Scroll down in the network list - may be below other networks',
          ],
          tips: ['The library has multiple access points - you might see LSC_1, LSC_2, LSC_3, etc.', 'Choose the one with the strongest signal (full bars)'],
        },
        {
          title: t('wiFiTroubleshootingGuide.stepMoveCloserToThe'),
          content: `WiFi has range limits - closer is better!

Where to try:
• Near the main desk area
• In the computer lab
• By the windows
• In the public seating areas

What to avoid:
• Restrooms (no WiFi coverage)
• Storage areas (signal blocked by materials)
• Outer walls (weaker signal outside)
• Basement areas (if signal doesn't reach there)`,
          solutions: [
            'Walk around the library finding areas with good reception',
            'Ask staff "Where has the strongest WiFi?" - they know!',
            'Look for other patrons on devices - usually good signal there',
          ],
          tips: ['Concrete, brick, and many books block WiFi signals', 'Metal objects and microwaves can interfere with WiFi'],
        },
      ],
    },
    'connection-fails': {
      name: 'WiFi Asks for Password or Connection Fails',
      steps: [
        {
          title: t('wiFiTroubleshootingGuide.stepGetTheCorrectPassword'),
          content: `Our library WiFi might require a password. Here's how to get it:

Getting the Password:
• Ask any library staff member at the desk
• Password is usually posted at the front desk on a sign
• It may be on your library card receipt
• Staff can also provide it by phone

Common Password Hints:
• Usually includes the library name
• May have numbers
• Case-sensitive (UPPERCASE different from lowercase)
• No spaces typically`,
          solutions: [
            'Visit the front desk and ask for WiFi password',
            'Call the library and ask (staff will provide it)',
            'Check your library card receipt if you got one today',
          ],
          tips: ['Write down the password - you\'ll need it to reconnect', 'Different networks might have different passwords'],
        },
        {
          title: t('wiFiTroubleshootingGuide.stepEnterPasswordCorrectly'),
          content: `When connecting, carefully enter the password:

iPhone/iPad:
• Select the WiFi network
• Tap "Connect"
• When asked for password, type it exactly
• Check CAPS LOCK - often the problem!
• Tap "Connect"

Android:
• Select the WiFi network
• Tap "Connect"
• Enter password in the "Password" field
• Check that CAPS LOCK is OFF
• Tap "Connect"

Windows/Laptop:
• Right-click WiFi icon → Select network
• Click "Connect" on your network
• Enter password exactly as written
• Check for CAPS LOCK
• Click "OK"`,
          solutions: [
            'Copy/paste the password if possible to avoid typos',
            'Clear the field and re-enter it slowly',
            'Check if CAPS LOCK key is on - turn it OFF',
            'Make sure you\'re on "LSC_Public" or the right network',
          ],
          tips: ['One wrong character and it won\'t connect', 'If unsure about capitals, ask staff to write it down'],
        },
        {
          title: 'Step 3: "Forget" and Reconnect',
          content: `Sometimes your device "remembers" an incorrect password. Forget the network and try again:

iPhone/iPad:
• Go to Settings → WiFi
• Find "LSC_Public" (or your network)
• Tap the info button (a small letter i in a circle)
• Tap "Forget This Network"
• Then reconnect and enter password fresh

Android:
• Go to Settings → WiFi
• Long-press the network name
• Tap "Forget" or "Remove"
• Reconnect and enter password again

Windows:
• Right-click WiFi icon → Open Network settings
• Find "Manage known networks"
• Find your network and click "Forget"
• Reconnect and re-enter password`,
          solutions: [
            'Forgetting clears the "memory" of wrong passwords',
            'Restart device after forgetting and reconnecting',
            'Try a different WiFi network as a test',
          ],
          tips: ['Your device saves passwords - sometimes the old one is stuck', 'Forgetting fixes 60% of connection problems'],
        },
      ],
    },
    'keeps-disconnecting': {
      name: 'WiFi Keeps Disconnecting',
      steps: [
        {
          title: t('wiFiTroubleshootingGuide.stepCheckYourDistanceFrom'),
          content: `WiFi strength weakens with distance. Your device might be too far away:

Signs You're Too Far:
• WiFi shows only 1-2 bars
• Other devices stay connected when you move
• Connection drops in certain parts of the library

What to do:
• Move closer to the library center
• Ask staff where the nearest access point is
• Try sitting in a different area
• Move away from walls and doors`,
          solutions: [
            'Relocate to a different area of the library',
            'Move closer to windows or public areas',
            'Move at least 10-15 feet away from outer walls',
          ],
          tips: ['WiFi range is usually 30-50 feet in open areas', 'Walls cut range in half or more'],
        },
        {
          title: t('wiFiTroubleshootingGuide.stepReduceWifiInterference'),
          content: `Other wireless devices can interfere with WiFi:

Common Interference Sources:
• Microwave ovens (very strong interference!)
• Bluetooth devices very close by
• Cordless phones
• Baby monitors
• Radio stations
• Many devices on same WiFi network

What to do:
• Move away from the library kitchen area
• Turn off Bluetooth if you're not using it
• Move away from other people using WiFi heavily
• Suggest to staff if a microwave is near computers`,
          solutions: [
            'Disable Bluetooth when not needed',
            'Move to a different room away from kitchen',
            'Ask staff if they can help identify interference',
            'Suggest that staff check WiFi channel settings (5GHz vs 2.4GHz)',
          ],
          tips: ['Microwaves are notorious for WiFi interference', 'Bluetooth headphones/mice can interfere if too close'],
        },
        {
          title: t('wiFiTroubleshootingGuide.stepUpdateYourDevice'),
          content: `Outdated software can cause WiFi problems:

Check for Updates:

iPhone/iPad:
• Go to Settings → General → Software Update
• If an update is available, tap "Download and Install"
• Keep device plugged in during update

Android:
• Go to Settings → System → System Update
• Tap "Check for updates"
• If available, tap "Download and install"

Windows/Laptop:
• Click Start → Settings → Update & Security
• Click "Check for updates"
• Install any available updates`,
          solutions: [
            'Install the latest software updates',
            'Restart your device after updating',
            'Once updated, "forget" and reconnect to WiFi',
          ],
          tips: ['Updates often fix WiFi stability problems', 'Set updates to automatic if possible'],
        },
        {
          title: t('wiFiTroubleshootingGuide.stepResetNetworkSettingsLast'),
          content: `If nothing else works, reset your WiFi settings:

iPhone/iPad:
• Go to Settings → General → Reset
• Tap "Reset Network Settings"
• Your device will restart
• Reconnect to WiFi (you'll need the password)

Android:
• Go to Settings → System → Reset
• Tap "Reset WiFi, mobile & Bluetooth"
• Confirm when asked
• Reconnect to WiFi

Windows:
• Right-click WiFi icon → Open Network settings
• Scroll down to "Advanced network settings"
• Click "Network reset"
• Restart your device
• Reconnect to WiFi`,
          solutions: [
            'This removes all saved WiFi networks and resets settings',
            'You\'ll need to re-enter passwords for all networks',
            'Usually solves persistent connection issues',
          ],
          tips: ['Only do this if other steps don\'t work', 'You\'ll need all your WiFi passwords handy after doing this'],
        },
      ],
    },
    'slow-speed': {
      name: 'WiFi is Very Slow',
      steps: [
        {
          title: t('wiFiTroubleshootingGuide.stepCheckYourConnectionSpeed'),
          content: `First, confirm the WiFi is actually slow:

Quick Speed Test (requires already connected):
• Open your browser on the library computers
• Visit: speedtest.net
• Click "GO"
• Wait for results

What's "normal" library WiFi:
• Download: 5-25 Mbps (reasonable for library)
• Upload: 1-5 Mbps
• Below 5 Mbps = slow

If slow:
• Note the speed number
• Tell library staff (helps them troubleshoot)
• May indicate a network issue, not your device`,
          solutions: [
            'Check peak vs. off-peak times (mornings usually faster)',
            'Report speeds below 2 Mbps to staff',
            'Use library computers for critical tasks',
          ],
          tips: ['Speed varies based on how many people are online', 'Video streaming needs at least 2-3 Mbps'],
        },
        {
          title: 'Step 2: Check What You\'re Running',
          content: `Other apps using WiFi can slow everything down:

Close Unnecessary Apps:

iPhone/iPad:
• Look for apps using WiFi in the background
• Swipe up from bottom to close apps
• Especially: Video apps, cloud sync, social media

Android:
• Open Settings → Apps
• Check which apps use WiFi background data
• Go back and force-close heavy apps

Windows/Laptop:
• Look at taskbar for heavy apps
• Close web browsers with many tabs
• Pause cloud backup (OneDrive, Google Drive, iCloud)
• Close video/streaming apps`,
          solutions: [
            'Close web browser tabs you\'re not using',
            'Pause cloud backup during your visit',
            'Turn off video autoplay in social media',
            'Close background apps',
          ],
          tips: ['One streaming video uses as much bandwidth as 50 people browsing', 'Cloud sync (OneDrive, iCloud) runs in background'],
        },
        {
          title: t('wiFiTroubleshootingGuide.stepMoveCloserOrSwitch'),
          content: `WiFi strength affects speed:

If Connection is Weak:
• Move closer to the library center
• Find an area with 4-5 WiFi bars showing
• Move away from walls
• Try a different area entirely

Check Network Quality:

iPhone/iPad:
• Settings → WiFi
• Look at the number of bars next to the network name
• 4-5 bars = good speed
• 1-2 bars = slow

Android:
• Settings → WiFi
• Same - more bars = faster

Strength matters:
• At 1-2 bars: expect slow speeds
• At 4-5 bars: should be much faster`,
          solutions: [
            'Relocate to a stronger signal area',
            'Ask staff for the best spot to sit',
            'Try again during less busy hours',
          ],
          tips: ['Just because you\'re connected doesn\'t mean you have good signal', 'Moving 10 feet can make a huge difference'],
        },
        {
          title: 'Step 4: When to Ask for Help',
          content: `If speed is still poor after these steps:

Tell staff:
• "I'm getting 2-3 Mbps on the WiFi"
• Or "My WiFi keeps dropping when I move around"
• Or "WiFi works but videos won't play"

What staff can check:
• Network load (how many people are online)
• WiFi channel interference
• Your device's compatibility
• Whether it's a device problem or network problem

Next steps might be:
• Use a library computer instead
• Come back during quieter hours
• Get help with specific tasks`,
          solutions: [
            'Staff can identify if it\'s device or network issue',
            'May suggest using library computers instead',
            'Can escalate to IT if network is actually down',
          ],
          tips: ['Describing the problem clearly helps staff solve it faster', 'Speed varies throughout the day - early morning usually fastest'],
        },
      ],
    },
  }

  if (!selectedPath) {
    return (
      <div className="min-h-screen bg-lsc-cream dark:bg-lsc-dark">
        <div className="max-w-4xl mx-auto px-4 py-8">
          {/* Header */}
          <button
            onClick={() => window.history.back()}
            className="flex items-center gap-2 text-lsc-orange dark:text-lsc-orange-light hover:underline mb-6"
          >
            <ChevronLeft className="w-4 h-4" />
            Back
          </button>

          <div className="mb-8">
            <div className="flex items-center gap-4 mb-4">
              <div className="p-3 bg-lsc-cream dark:bg-earth-800/30 rounded-xl">
                <Wifi className="w-8 h-8 text-lsc-orange dark:text-lsc-orange-light" />
              </div>
              <div>
                <h1 className="text-3xl font-serif font-bold text-lsc-dark dark:text-earth-50">
                  WiFi Troubleshooting
                </h1>
                <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mt-1">
                  Can't connect or connection keeps dropping? Start here.
                </p>
                <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mt-2 text-sm">
                  Before you start, make sure:
                  • Your device is charged and turned on
                  • You are inside or near the library building
                  • You know your device type (phone, tablet, laptop)
                </p>
              </div>
            </div>
          </div>

          {/* Problem Selection */}
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700 mb-8">
            <h2 className="text-xl font-semibold text-lsc-dark dark:text-earth-50 mb-6">
              What's your WiFi problem?
            </h2>

            <div className="space-y-3">
              {[
                { key: 'no-network' as const, icon: <WifiOff aria-hidden="true" className="w-6 h-6 text-lsc-orange" />, label: "I can't see the WiFi network at all" },
                { key: 'connection-fails' as const, icon: <Lock aria-hidden="true" className="w-6 h-6 text-lsc-orange" />, label: 'WiFi asks for password or won\'t connect' },
                { key: 'keeps-disconnecting' as const, icon: <Signal aria-hidden="true" className="w-6 h-6 text-lsc-orange" />, label: t('wiFiTroubleshootingGuide.wifiKeepsDisconnectingOrDropping') },
                { key: 'slow-speed' as const, icon: <Gauge aria-hidden="true" className="w-6 h-6 text-lsc-orange" />, label: t('wiFiTroubleshootingGuide.wifiIsConnectedButVery') },
              ].map((problem) => (
                <button
                  key={problem.key}
                  onClick={() => {
                    setSelectedPath(problem.key)
                    setCurrentStep(0)
                  }}
                  className="w-full text-left p-4 rounded-xl border-2 border-lsc-border dark:border-earth-700 hover:border-lsc-orange dark:hover:border-lsc-orange-light hover:bg-lsc-cream dark:hover:bg-earth-700/50 motion-safe:transition-all group"
                >
                  <div className="flex items-center gap-3">
                    {problem.icon}
                    <div>
                      <p className="font-medium text-lsc-dark dark:text-earth-50 group-hover:text-lsc-orange dark:group-hover:text-lsc-orange-light">
                        {problem.label}
                      </p>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Quick Tips */}
          <div className="bg-earth-50 dark:bg-earth-800/20 border border-earth-200 dark:border-earth-800/50 rounded-xl p-6">
            <h3 className="font-semibold text-earth-900 dark:text-earth-200 mb-3 flex items-center gap-2">
              <AlertCircle className="w-5 h-5" />
              Quick Fixes to Try First
            </h3>
            <ul className="space-y-2 text-sm text-earth-800 dark:text-lsc-orange-light/80">
              <li>✓ Turn WiFi OFF and back ON (wait 10 seconds)</li>
              <li>✓ Restart your device completely</li>
              <li>✓ Move closer to the library's main area</li>
              <li>✓ Ask staff for the WiFi network name and password</li>
              <li>✓ Check if airplane mode is turned OFF</li>
            </ul>
          </div>
        </div>
      </div>
    )
  }

  const path = troubleshootingPaths[selectedPath]
  const step = path.steps[currentStep]!
  const isLastStep = currentStep === path.steps.length - 1

  return (
    <div className="min-h-screen bg-lsc-cream dark:bg-lsc-dark">
      <div className="max-w-3xl mx-auto px-4 py-8">
        {/* Header */}
        <button
          onClick={() => {
            setSelectedPath(null)
            setCurrentStep(0)
          }}
          className="flex items-center gap-2 text-lsc-orange dark:text-lsc-orange-light hover:underline mb-6"
        >
          <ChevronLeft className="w-4 h-4" />
          Change problem
        </button>

        <div className="mb-6">
          <h1 className="text-2xl font-serif font-bold text-lsc-dark dark:text-earth-50 mb-2">
            {path.name}
          </h1>
          <p className="text-lsc-dark/70 dark:text-lsc-cream/80">
            Step {currentStep + 1} of {path.steps.length}
          </p>
        </div>

        {/* Progress */}
        <div className="w-full bg-lsc-border dark:bg-earth-700 rounded-full h-2 mb-8">
          <div
            className="bg-lsc-orange h-2 rounded-full motion-safe:transition-all duration-300"
            style={{ width: `${((currentStep + 1) / path.steps.length) * 100}%` }}
          />
        </div>

        {/* Content */}
        <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-8 border border-lsc-border dark:border-earth-700 mb-8">
          <h2 className="text-2xl font-semibold text-lsc-dark dark:text-earth-50 mb-4">
            {step.title}
          </h2>

          <div className="prose dark:prose-invert max-w-none mb-6">
            {typeof step.content === 'string' ? (
              <p className="text-lsc-dark dark:text-lsc-cream whitespace-pre-wrap">{step.content}</p>
            ) : (
              step.content
            )}
          </div>

          {/* Solutions */}
          <div className="bg-lsc-cream dark:bg-lsc-brown/20 rounded-xl p-4 mb-6">
            <h3 className="font-semibold text-lsc-dark dark:text-earth-50 mb-3">Try these solutions:</h3>
            <ul className="space-y-2">
              {step.solutions.map((solution, index) => (
                <li key={index} className="text-sm text-lsc-dark dark:text-lsc-cream flex gap-2">
                  <span className="text-lsc-orange">→</span>
                  <span>{solution}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Tips */}
          {step.tips && (
            <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-900/50 rounded-xl p-4">
              <h3 className="font-semibold text-yellow-900 dark:text-yellow-100 mb-2 flex items-center gap-2"><Lightbulb aria-hidden="true" className="w-4 h-4" /> Helpful Tips</h3>
              <ul className="space-y-1">
                {step.tips.map((tip, index) => (
                  <li key={index} className="text-sm text-yellow-800 dark:text-yellow-200">
                    • {tip}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Navigation */}
        <div className="flex gap-4 justify-between">
          <button
            onClick={() => setCurrentStep(currentStep - 1)}
            disabled={currentStep === 0}
            className="px-6 py-3 rounded-xl border border-lsc-border dark:border-earth-700 text-lsc-dark dark:text-lsc-cream hover:bg-lsc-cream dark:hover:bg-earth-700 disabled:opacity-50 disabled:cursor-not-allowed motion-safe:transition-colors"
          >
            ← Previous
          </button>

          <button
            onClick={() => setCurrentStep(currentStep + 1)}
            disabled={isLastStep}
            className="px-6 py-3 rounded-xl border border-lsc-border dark:border-earth-700 text-lsc-dark dark:text-lsc-cream hover:bg-lsc-cream dark:hover:bg-earth-700 disabled:opacity-50 disabled:cursor-not-allowed motion-safe:transition-colors"
          >
            Skip →
          </button>

          <button
            onClick={() => setCurrentStep(currentStep + 1)}
            className="px-6 py-3 rounded-xl bg-lsc-orange hover:bg-lsc-orange/90 text-white font-medium motion-safe:transition-colors"
          >
            {isLastStep ? 'Done!' : 'Next →'}
          </button>
        </div>

        {/* Still Need Help */}
        {isLastStep && (
          <div className="mt-8 bg-lsc-orange/10 dark:bg-lsc-orange/20 border border-lsc-orange/30 dark:border-lsc-orange/30 rounded-xl p-6 text-center">
            <p className="text-lsc-dark dark:text-earth-50 mb-3">
              If the problem persists, ask library staff for help. We're here to help.
            </p>
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
              Tech Help Desk: Mon, Wed, Fri 2-4 PM • Reference Desk
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
