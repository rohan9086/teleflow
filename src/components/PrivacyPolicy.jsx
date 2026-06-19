/**
 * PrivacyPolicy — required page for Google Play Store.
 *
 * Hosted at:  /#/privacy
 * URL:        https://your-domain.com/privacy
 * (Hash routing keeps it SPA-friendly without pulling in react-router.)
 */
export default function PrivacyPolicy({ onBack }) {
  const lastUpdated = new Date().toLocaleDateString('en-US', {
    year: 'numeric', month: 'long', day: 'numeric',
  })

  return (
    <div className="w-full h-full bg-bg overflow-y-auto no-scrollbar">
      <div className="max-w-2xl mx-auto px-5 pt-safe pb-8">

        {/* Header */}
        <div className="flex items-center justify-between pt-4 pb-2 sticky top-0
                        bg-bg/95 backdrop-blur z-10 -mx-5 px-5 border-b border-white/5">
          <h1 className="text-2xl font-bold">Privacy Policy</h1>
          <button
            onClick={onBack}
            aria-label="Back to app"
            className="w-10 h-10 rounded-full bg-white/5 hover:bg-white/10
                       active:bg-white/15 flex items-center justify-center transition"
          >
            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none"
                 stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <line x1="18" y1="6"  x2="6"  y2="18" />
              <line x1="6"  y1="6"  x2="18" y2="18" />
            </svg>
          </button>
        </div>

        <p className="text-xs text-secondary mt-4">Last updated: {lastUpdated}</p>

        <Section title="Data We Collect">
          <p>
            TeleFlow does <strong>not</strong> collect, store, or transmit any
            personal data. All processing happens locally on your device.
            There is no account system, no cloud sync, and no analytics.
          </p>
        </Section>

        <Section title="Camera & Microphone">
          <p>
            TeleFlow requests access to your camera and microphone <em>only</em>{' '}
            to enable video recording while the app is in use. This data:
          </p>
          <ul className="list-disc pl-6 mt-2 space-y-1">
            <li>Stays on your device — it is <strong>never uploaded</strong>.</li>
            <li>Is only active while you are on the recording screen.</li>
            <li>
              The camera LED turns off automatically when you leave the
              recording screen or close the app.
            </li>
          </ul>
        </Section>

        <Section title="Recorded Videos">
          <p>
            Videos you record in TeleFlow are saved as local <code>.webm</code>{' '}
            files and made available to you via the standard browser download
            mechanism. We have <strong>no access</strong> to your recordings.
          </p>
        </Section>

        <Section title="No Third-Party Services">
          <p>
            TeleFlow contains no analytics, advertising SDKs, crash reporters,
            or third-party trackers of any kind. The app does not make any
            outbound network requests.
          </p>
        </Section>

        <Section title="Permissions">
          <p>The app requests the following permissions and only these:</p>
          <ul className="list-disc pl-6 mt-2 space-y-1">
            <li><strong>Camera</strong> — preview + recording</li>
            <li><strong>Microphone</strong> — recorded audio</li>
          </ul>
          <p className="mt-2">
            Both permissions are required. The app does not function without
            them. You can revoke either permission at any time in your device
            settings.
          </p>
        </Section>

        <Section title="Children's Privacy">
          <p>
            TeleFlow does not target children under 13 and does not knowingly
            collect any information from children.
          </p>
        </Section>

        <Section title="Changes to This Policy">
          <p>
            If we ever change this policy, we will update the "Last updated"
            date above. Because we collect no data, any change can only relate
            to clarification of the practices described here.
          </p>
        </Section>

        <Section title="Contact">
          <p>
            Questions about this policy? Email:{' '}
            <a
              href="mailto:support@teleflow.app"
              className="text-accent underline underline-offset-2"
            >
              support@teleflow.app
            </a>
          </p>
        </Section>

        <button
          onClick={onBack}
          className="mt-8 w-full py-3 rounded-2xl bg-accent hover:bg-accent/90
                     active:bg-accent/80 font-semibold text-white transition
                     flex items-center justify-center gap-2"
        >
          ← Back to TeleFlow
        </button>
      </div>
    </div>
  )
}

function Section({ title, children }) {
  return (
    <section className="mt-6">
      <h2 className="text-lg font-semibold text-white mb-2">{title}</h2>
      <div className="text-sm text-slate-300 leading-relaxed space-y-1">
        {children}
      </div>
    </section>
  )
}
