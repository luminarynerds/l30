import React, { useMemo, useState } from 'react';
import {
  HeartHandshake,
  Wind,
  Tag,
  BellRing,
  BookHeart,
  NotebookPen,
  MessageSquareHeart,
  ExternalLink,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';

type StressTag = 'verbally upset' | 'policy conflict' | 'high volume' | 'safety concern';

type Script = {
  title: string;
  line: string;
};

const deEscalationScripts: Script[] = [
  {
    title: 'Validate + Slow Down',
    line: 'I can hear that this is frustrating. Let me slow down and walk through options with you.',
  },
  {
    title: 'Boundaries + Help',
    line: 'I want to help, and I need us to keep this respectful so we can solve it together.',
  },
  {
    title: 'Pause + Supervisor Support',
    line: 'I am going to bring in a colleague so we can support you quickly and safely.',
  },
];

const reflectionPrompts = [
  'What went well in how you handled this interaction?',
  'What boundary helped you stay grounded?',
  'What support would help before your next patron interaction?',
];

const eapLinks = [
  { label: '24/7 EAP hotline', href: 'tel:+18005551234' },
  { label: 'Schedule counseling session', href: '/staff/eap/counseling' },
  { label: 'Stress recovery resources', href: '/staff/eap/resources' },
];

const EmotionalSupportPanel: React.FC = () => {
  const [flaggedInteraction, setFlaggedInteraction] = useState(false);
  const [stressTags, setStressTags] = useState<StressTag[]>([]);
  const [breakRequested, setBreakRequested] = useState(false);
  const [peerMessage, setPeerMessage] = useState('Sarah had a rough one');
  const [ventEntry, setVentEntry] = useState('');
  const [reflection, setReflection] = useState('');
  const [submissions, setSubmissions] = useState(0);

  const emotionalLaborScore = useMemo(() => {
    const tagWeight = stressTags.length * 2;
    const flaggedWeight = flaggedInteraction ? 3 : 0;
    return tagWeight + flaggedWeight + submissions;
  }, [flaggedInteraction, stressTags.length, submissions]);

  const handleStressTagToggle = (tag: StressTag) => {
    setStressTags((current) =>
      current.includes(tag) ? current.filter((currentTag) => currentTag !== tag) : [...current, tag]
    );
  };

  const handleAnonymousVent = () => {
    if (!ventEntry.trim()) return;
    setVentEntry('');
    setSubmissions((current) => current + 1);
  };

  const handleReflectionSave = () => {
    if (!reflection.trim()) return;
    setReflection('');
    setSubmissions((current) => current + 1);
  };

  return (
    <section className="bg-white dark:bg-slate-800 rounded-lg shadow-lg overflow-hidden">
      <div className="border-b border-slate-200 dark:border-slate-700 px-6 py-4">
        <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <HeartHandshake className="h-5 w-5 text-rose-500" />
          Emotional Support & Recovery
        </h2>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          Acknowledge the emotional toll, support recovery, and normalize asking for backup.
        </p>
      </div>

      <div className="p-6 grid grid-cols-1 xl:grid-cols-2 gap-6">
        <div className="space-y-4">
          <div className="rounded-lg border border-slate-200 dark:border-slate-700 p-4 space-y-3">
            <div className="flex items-center gap-2 text-slate-900 dark:text-white font-semibold">
              <ShieldAlert className="h-4 w-4 text-amber-500" /> Post-Interaction Support
            </div>
            <label className="flex items-start gap-3 text-sm text-slate-700 dark:text-slate-300">
              <input
                type="checkbox"
                checked={flaggedInteraction}
                onChange={(event) => setFlaggedInteraction(event.target.checked)}
                className="mt-0.5"
              />
              <span>
                Flagged interaction
                {flaggedInteraction && (
                  <span className="block mt-1 font-medium text-amber-700 dark:text-amber-400">
                    <Wind className="inline h-4 w-4 mr-1" />
                    Take a breather: step away for 3 minutes, hydrate, and reset.
                  </span>
                )}
              </span>
            </label>

            <div>
              <p className="text-xs uppercase tracking-wide text-slate-500 mb-2">
                Quick stress tag for patron encounter
              </p>
              <div className="flex flex-wrap gap-2">
                {(['verbally upset', 'policy conflict', 'high volume', 'safety concern'] as StressTag[]).map(
                  (tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => handleStressTagToggle(tag)}
                      className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                        stressTags.includes(tag)
                          ? 'bg-rose-100 text-rose-700 border-rose-300 dark:bg-rose-900/30 dark:text-rose-200 dark:border-rose-700'
                          : 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-700 dark:text-slate-200 dark:border-slate-600'
                      }`}
                    >
                      <Tag className="inline h-3 w-3 mr-1" />
                      {tag}
                    </button>
                  )
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setBreakRequested(true)}
              className="w-full px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium"
            >
              Automatic coverage request for break
            </button>
            {breakRequested && (
              <p className="text-xs text-indigo-700 dark:text-indigo-300">
                Coverage ping sent to desk queue. You can take a short recovery break now.
              </p>
            )}
          </div>

          <div className="rounded-lg border border-slate-200 dark:border-slate-700 p-4 space-y-3">
            <div className="flex items-center gap-2 text-slate-900 dark:text-white font-semibold">
              <BellRing className="h-4 w-4 text-sky-500" /> Peer Support
            </div>
            <label className="text-sm text-slate-700 dark:text-slate-300 block">
              Peer support notification
              <input
                value={peerMessage}
                onChange={(event) => setPeerMessage(event.target.value)}
                className="mt-2 w-full px-3 py-2 rounded-md border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900"
              />
            </label>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Suggested message preview: “{peerMessage || 'Sarah had a rough one'}”
            </p>
          </div>

          <div className="rounded-lg border border-slate-200 dark:border-slate-700 p-4 space-y-3">
            <div className="flex items-center gap-2 text-slate-900 dark:text-white font-semibold">
              <BookHeart className="h-4 w-4 text-emerald-500" /> De-escalation Script Library
            </div>
            <ul className="space-y-2">
              {deEscalationScripts.map((script) => (
                <li key={script.title} className="text-sm text-slate-700 dark:text-slate-300">
                  <p className="font-medium">{script.title}</p>
                  <p className="text-slate-600 dark:text-slate-400">“{script.line}”</p>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="space-y-4">
          <div className="rounded-lg border border-slate-200 dark:border-slate-700 p-4 space-y-3">
            <div className="flex items-center gap-2 text-slate-900 dark:text-white font-semibold">
              <NotebookPen className="h-4 w-4 text-violet-500" /> Post-Interaction Reflection
            </div>
            <ul className="list-disc list-inside text-sm text-slate-700 dark:text-slate-300 space-y-1">
              {reflectionPrompts.map((prompt) => (
                <li key={prompt}>{prompt}</li>
              ))}
            </ul>
            <textarea
              rows={3}
              value={reflection}
              onChange={(event) => setReflection(event.target.value)}
              className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900"
              placeholder="Capture a short reflection for yourself or your supervisor."
            />
            <button
              type="button"
              onClick={handleReflectionSave}
              className="px-4 py-2 rounded-lg border border-violet-300 text-violet-700 dark:text-violet-300 text-sm font-medium"
            >
              Save reflection
            </button>
          </div>

          <div className="rounded-lg border border-slate-200 dark:border-slate-700 p-4 space-y-3">
            <div className="flex items-center gap-2 text-slate-900 dark:text-white font-semibold">
              <MessageSquareHeart className="h-4 w-4 text-pink-500" /> Anonymous Venting Channel
            </div>
            <textarea
              rows={3}
              value={ventEntry}
              onChange={(event) => setVentEntry(event.target.value)}
              className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900"
              placeholder="Share what happened. This entry is anonymous to peers."
            />
            <button
              type="button"
              onClick={handleAnonymousVent}
              className="px-4 py-2 rounded-lg bg-pink-600 hover:bg-pink-700 text-white text-sm font-medium"
            >
              Submit anonymous vent
            </button>
          </div>

          <div className="rounded-lg border border-slate-200 dark:border-slate-700 p-4">
            <p className="text-sm font-semibold text-slate-900 dark:text-white mb-2">
              EAP Quick Links
            </p>
            <div className="space-y-2 mb-4">
              {eapLinks.map((link) => (
                <a
                  key={link.label}
                  href={link.href}
                  className="flex items-center justify-between text-sm text-blue-700 dark:text-blue-300 hover:underline"
                >
                  {link.label}
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              ))}
            </div>

            <div className="rounded-md bg-slate-50 dark:bg-slate-900 p-3 border border-slate-200 dark:border-slate-700">
              <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
                Cumulative emotional labor score: {emotionalLaborScore}
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                Based on flagged interactions, stress tags, and support submissions.
              </p>
              {emotionalLaborScore >= 6 && (
                <p className="mt-2 text-xs text-emerald-700 dark:text-emerald-300 font-medium">
                  <Sparkles className="inline h-3.5 w-3.5 mr-1" />
                  Hard day recognized. Thank you for showing up with care today.
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default EmotionalSupportPanel;
