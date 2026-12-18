const STEPS = [
  {
    number: '01',
    title: 'Connect Keyboard and Mouse',
    description:
      'Plug a wired or wireless dongle into your Android phone via a USB-C OTG hub, or pair Bluetooth keyboard and mouse devices directly in Android Settings. No root or custom kernel is required.',
    detail: 'Android 8.0+ (API 26) recommended for full pointer capture and multi-stroke gestures.',
  },
  {
    number: '02',
    title: 'Grant Overlay Permission',
    description:
      'Allow "Display over other apps" (SYSTEM_ALERT_WINDOW) so the subtle left-edge swipe trigger and floating toolbar can slide over any full-screen game without exiting to the home screen.',
    detail: 'Disable battery optimization for KeyPulse so Android keeps the overlay bar responsive.',
  },
  {
    number: '03',
    title: 'Enable No-Root Input Backend',
    description:
      'Choose between AccessibilityService (zero ADB setup, works everywhere via dispatchGesture) or Shizuku Wireless Debugging for lower-latency simultaneous multi-touch injection during fast FPS movement.',
    detail: 'Shizuku pairs once over Wi-Fi inside Developer Options -> Wireless Debugging.',
  },
  {
    number: '04',
    title: 'Swipe From Left & Calibrate Per Game',
    description:
      'Launch a game, swipe inward from the left screen edge, flip Edit Mode on, drag and resize each button/joystick over the game HUD, then press Save Profile. Portrait and landscape layouts save separately.',
    detail: 'Toggle Mouse Lock with tilde (~) or your bound key to switch cleanly between aiming and clicking menus.',
  },
];

const COMPARISON = [
  {
    capability: 'Root Required',
    accessibility: 'No',
    shizuku: 'No (Wireless ADB)',
  },
  {
    capability: 'Swipe-from-Left Overlay Bar',
    accessibility: 'Supported',
    shizuku: 'Supported',
  },
  {
    capability: 'Portrait & Landscape Auto-Switch',
    accessibility: 'Supported',
    shizuku: 'Supported',
  },
  {
    capability: 'Simultaneous Multi-Touch (WASD + Fire + Look)',
    accessibility: 'Stroke-chained (good)',
    shizuku: 'Native multi-pointer (best)',
  },
  {
    capability: 'Raw Mouse Look Capture',
    accessibility: 'API 26+ requestPointerCapture()',
    shizuku: 'API 26+ requestPointerCapture()',
  },
  {
    capability: 'Setup Time',
    accessibility: 'Under 1 minute',
    shizuku: '2–3 minutes once',
  },
];

export function SetupGuideView() {
  return (
    <div className="max-w-5xl mx-auto px-5 lg:px-8 py-8 space-y-10">
      <div className="border-b border-[#262c36] pb-5">
        <h1 className="font-display text-2xl font-semibold tracking-tight text-[#edf0f5]">
          No-Root Setup Guide
        </h1>
        <p className="mt-1 text-sm text-[#98a2b3] max-w-2xl">
          How to deploy the KeyPulse Android overlay app on a stock, unrooted device using standard
          Android APIs.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {STEPS.map((step) => (
          <div key={step.number} className="pb-5 border-b border-[#262c36] space-y-2">
            <div className="font-mono text-xs text-amber-400">{step.number}</div>
            <h2 className="font-display text-lg font-semibold text-[#edf0f5]">{step.title}</h2>
            <p className="text-sm text-[#c7cfdb] leading-relaxed">{step.description}</p>
            <p className="text-xs text-[#6b7688]">{step.detail}</p>
          </div>
        ))}
      </div>

      <div className="space-y-3">
        <h2 className="font-display text-lg font-semibold text-[#edf0f5]">
          No-Root Input Backend Comparison
        </h2>
        <div className="overflow-x-auto rounded-xl border border-[#262c36] bg-[#14171c]">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#262c36] text-xs text-[#98a2b3]">
                <th className="py-3 px-4 font-medium">Capability</th>
                <th className="py-3 px-4 font-medium">AccessibilityService</th>
                <th className="py-3 px-4 font-medium text-amber-400">Shizuku / Wireless ADB</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#262c36]">
              {COMPARISON.map((row) => (
                <tr key={row.capability} className="hover:bg-[#1b1f26]/60 transition-colors">
                  <td className="py-3 px-4 text-[#edf0f5] font-medium">{row.capability}</td>
                  <td className="py-3 px-4 text-[#c7cfdb]">{row.accessibility}</td>
                  <td className="py-3 px-4 text-[#edf0f5]">{row.shizuku}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="p-5 rounded-xl bg-[#14171c] border border-[#262c36] space-y-2">
        <h3 className="font-display text-base font-semibold text-[#edf0f5]">
          Exported Profile Format Note
        </h3>
        <p className="text-sm text-[#98a2b3] leading-relaxed">
          Profiles designed in the Mapper save normalized percentage coordinates (X/Y from 0% to
          100%) separately for portrait and landscape. That ensures a profile tuned on one phone
          resolution scales accurately across tablets, foldables, and compact screens without manual
          re-mapping.
        </p>
      </div>
    </div>
  );
}
