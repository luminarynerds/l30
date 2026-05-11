/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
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

  HandHeart,
  CircleHelp,
  Trophy,

  Users,
  CalendarDays,
  Gift,
} from 'lucide-react';
import { useTranslation } from '@/i18n'

type StressTag = 'verbally upset' | 'policy conflict' | 'high volume' | 'safety concern';

type Script = {
  title: string;
  line: string;
};

type RecognitionChannel =
  | 'peer kudos'
  | 'manager appreciation'
  | 'work anniversary'
  | 'caught doing good'
  | 'patron appreciation'
  | 'monthly highlight';

type PraiseVisibility = 'public' | 'private';

type RewardOption = 'coffee card' | 'extra break pass' | 'team lunch raffle' | 'no reward';

type RecognitionEntry = {
  id: number;
  from: string;
  to: string;
  channel: RecognitionChannel;
  visibility: PraiseVisibility;
  reward: RewardOption;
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
  const { t } = useTranslation()

  const peerSupportChannels = useMemo(() => [
    {
      title: 'Advice exchange forum',
      description: 'Trade practical tips for tough patron interactions.',
    },
    {
      title: 'New staff questions channel',
      description: 'Ask anything — no pressure, no judgment.',
    },
    {
      title: 'Veterans share wisdom',
      description: 'Long-time staff post real stories and advice.',
    },
    {
      title: 'Cross-branch connections',
      description: 'Match with colleagues at other branches for support.',
    },
  // eslint-disable-next-line react-hooks/exhaustive-deps
  ], [t])
  const [flaggedInteraction, setFlaggedInteraction] = useState(false);
  const [stressTags, setStressTags] = useState<StressTag[]>([]);
  const [breakRequested, setBreakRequested] = useState(false);
  const [peerMessage, setPeerMessage] = useState('Sarah had a rough one');
  const [hardDayStatus, setHardDayStatus] = useState(false);
  const [mentorFocus, setMentorFocus] = useState('');
  const [celebrationNote, setCelebrationNote] = useState('');
  const [celebrationShared, setCelebrationShared] = useState(false);
  const [breakCoverageOffered, setBreakCoverageOffered] = useState(false);
  const [ventEntry, setVentEntry] = useState('');
  const [reflection, setReflection] = useState('');
  const [submissions, setSubmissions] = useState(0);
  const [giverName, setGiverName] = useState('Front Desk Team');
  const [recipientName, setRecipientName] = useState('Sarah');
  const [recognitionMessage, setRecognitionMessage] = useState('Thanks for staying calm during a difficult interaction.');
  const [recognitionChannel, setRecognitionChannel] = useState<RecognitionChannel>('peer kudos');
  const [praiseVisibility, setPraiseVisibility] = useState<PraiseVisibility>('public');
  const [rewardOption, setRewardOption] = useState<RewardOption>('coffee card');
  const [recognitionLog, setRecognitionLog] = useState<RecognitionEntry[]>([]);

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

  const handleCelebrationShare = () => {
    if (!celebrationNote.trim()) return;
    setCelebrationShared(true);
    setCelebrationNote('');
  };

  const handleRecognitionShare = () => {
    if (!giverName.trim() || !recipientName.trim() || !recognitionMessage.trim()) return;

    setRecognitionLog((current) => [
      {
        id: Date.now(),
        from: giverName,
        to: recipientName,
        channel: recognitionChannel,
        visibility: praiseVisibility,
        reward: rewardOption,
      },
      ...current,
    ]);
    setSubmissions((current) => current + 1);
    setRecognitionMessage('');
  };

  return (
    <section className="bg-lsc-white dark:bg-earth-800 rounded-lg shadow-soft-lg overflow-hidden">
      <div className="border-b border-lsc-border dark:border-earth-700 px-6 py-4">
        <h2 className="font-serif text-xl font-bold text-lsc-dark dark:text-lsc-cream flex items-center gap-2">
          <HeartHandshake className="h-5 w-5 text-lsc-rose dark:text-lsc-rose-light" />
          Emotional Support & Recovery
        </h2>
        <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
          Acknowledge the emotional toll, support recovery, and normalize asking for backup.
        </p>
      </div>

      <div className="p-6 grid grid-cols-1 xl:grid-cols-2 gap-6">
        <div className="space-y-4">
          <div className="rounded-lg border border-lsc-border dark:border-earth-700 p-4 space-y-3">
            <div className="flex items-center gap-2 text-lsc-dark dark:text-lsc-cream font-semibold">
              <ShieldAlert className="h-4 w-4 text-status-warning-500" /> Post-Interaction Support
            </div>
            <label className="flex items-start gap-3 text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
              <input
                type="checkbox"
                checked={flaggedInteraction}
                onChange={(event) => setFlaggedInteraction(event.target.checked)}
                className="mt-0.5"
              />
              <span>
                Flagged interaction
                {flaggedInteraction && (
                  <span className="block mt-1 font-medium text-status-warning-700 dark:text-status-warning-400">
                    <Wind className="inline h-4 w-4 mr-1" />
                    Take a breather: step away for 3 minutes, hydrate, and reset.
                  </span>
                )}
              </span>
            </label>

            <div>
              <p className="text-xs uppercase tracking-wide text-lsc-dark/70 dark:text-lsc-cream/70 mb-2">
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
                          : 'bg-earth-100 text-earth-700 border-lsc-border dark:bg-earth-700 dark:text-earth-200 dark:border-earth-700'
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
              className="w-full px-4 py-2 rounded-lg bg-lsc-rose hover:bg-lsc-rose/90 text-white text-sm font-medium"
            >
              Automatic coverage request for break
            </button>
            {breakRequested && (
              <p className="text-xs text-lsc-rose dark:text-lsc-rose-light">
                Coverage ping sent to desk queue. You can take a short recovery break now.
              </p>
            )}
          </div>

          <div className="rounded-lg border border-lsc-border dark:border-earth-700 p-4 space-y-3">
            <div className="flex items-center gap-2 text-lsc-dark dark:text-lsc-cream font-semibold">
              <BellRing className="h-4 w-4 text-sky-500" /> Peer Support
            </div>
            <label className="flex items-start gap-3 text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
              <input
                type="checkbox"
                checked={hardDayStatus}
                onChange={(event) => setHardDayStatus(event.target.checked)}
                className="mt-0.5"
              />
              <span>
                Set “Having a hard day” status
                <span className="block text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
                  Teammates see your status and can step in with extra kindness.
                </span>
              </span>
            </label>
            {hardDayStatus && (
              <p className="text-xs text-status-warning-700 dark:text-status-warning-300 bg-status-warning-50 dark:bg-status-warning-900/20 rounded-lg px-3 py-2 border border-status-warning-200 dark:border-status-warning-800">
                Support mode is live: your team has been nudged to check in and offer backup.
              </p>
            )}

            <label className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 block">
              Mentor / buddy matching focus
              <input
                value={mentorFocus}
                onChange={(event) => setMentorFocus(event.target.value)}
                className="mt-2 w-full px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-900"
                placeholder={t('components.staff.emotionalSupportPanel.exampleDeEscalationConfidenceAt')}
              />
            </label>
            <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 flex items-center gap-1.5">
              <Users className="h-3.5 w-3.5" />
              {mentorFocus
                ? `Matching request queued for ${mentorFocus}.`
                : 'Find a mentor or buddy who has been through similar days.'}
            </p>

            <label className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 block">
              Peer support notification
              <input
                value={peerMessage}
                onChange={(event) => setPeerMessage(event.target.value)}
                className="mt-2 w-full px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-900"
              />
            </label>
            <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">
              Suggested message preview: “{peerMessage || 'Sarah had a rough one'}”
            </p>
            <button
              type="button"
              onClick={() => setBreakCoverageOffered(true)}
              className="w-full px-4 py-2 rounded-lg border border-sky-300 text-sky-700 dark:text-sky-300 text-sm font-medium"
            >
              Offer to cover a teammate’s break
            </button>
            {breakCoverageOffered && (
              <p className="text-xs text-sky-700 dark:text-sky-300">
                Thank you. Your “I can cover for 10 minutes” offer was shared with the desk queue.
              </p>
            )}

            <div className="rounded-lg border border-lsc-border dark:border-earth-700 p-3 space-y-2 bg-earth-50 dark:bg-earth-900">
              <p className="text-sm font-medium text-earth-800 dark:text-earth-200 flex items-center gap-1.5">
                <Trophy className="h-4 w-4 text-status-success-500" /> Celebration sharing
              </p>
              <input
                value={celebrationNote}
                onChange={(event) => setCelebrationNote(event.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-950"
                placeholder={t('components.staff.emotionalSupportPanel.shareAWinHelpedA')}
              />
              <button
                type="button"
                onClick={handleCelebrationShare}
                className="px-3 py-1.5 rounded-lg bg-status-success-600 hover:bg-status-success-700 text-white text-xs font-medium"
              >
                Share celebration
              </button>
              {celebrationShared && (
                <p className="text-xs text-status-success-700 dark:text-status-success-300">
                  Celebration posted 🎉 Team encouragement helps everyone keep going.
                </p>
              )}
            </div>

            <div className="rounded-lg border border-lsc-border dark:border-earth-700 p-3 space-y-2">
              <p className="text-sm font-medium text-earth-800 dark:text-earth-200 flex items-center gap-1.5">
                <CircleHelp className="h-4 w-4 text-violet-500" /> Peer learning spaces
              </p>
              <ul className="space-y-2">
                {peerSupportChannels.map((channel) => (
                  <li key={channel.title} className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">
                    <p className="font-semibold text-earth-800 dark:text-earth-200">{channel.title}</p>
                    <p>{channel.description}</p>
                  </li>
                ))}
              </ul>
            </div>

            <p className="text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/70 flex items-center gap-1.5">
              <HandHeart className="h-3.5 w-3.5 text-lsc-rose dark:text-lsc-rose-light" />
              We’re in this together: support without judgement, with colleagues who care about each other.
            </p>
          </div>

          <div className="rounded-lg border border-lsc-border dark:border-earth-700 p-4 space-y-3">
            <div className="flex items-center gap-2 text-lsc-dark dark:text-lsc-cream font-semibold">
              <Trophy className="h-4 w-4 text-status-warning-500" /> Recognition & Appreciation
            </div>
            <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">
              Feeling valued reduces stress. Make appreciation visible, consistent, and easy to share.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <label className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                From (track giver)
                <input
                  value={giverName}
                  onChange={(event) => setGiverName(event.target.value)}
                  className="mt-1 w-full px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-900"
                />
              </label>
              <label className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                To
                <input
                  value={recipientName}
                  onChange={(event) => setRecipientName(event.target.value)}
                  className="mt-1 w-full px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-900"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <label className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                Recognition program
                <select
                  value={recognitionChannel}
                  onChange={(event) => setRecognitionChannel(event.target.value as RecognitionChannel)}
                  className="mt-1 w-full px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-900"
                >
                  <option value="peer kudos">Peer-to-peer kudos</option>
                  <option value="manager appreciation">Manager appreciation</option>
                  <option value="work anniversary">{t('components.staff.emotionalSupportPanel.milestoneCelebrationWorkAnniversary')}</option>
                  <option value="caught doing good">Caught doing good</option>
                  <option value="patron appreciation">Patron appreciation forwarding</option>
                  <option value="monthly highlight">Monthly recognition highlight</option>
                </select>
              </label>

              <label className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                Praise visibility
                <select
                  value={praiseVisibility}
                  onChange={(event) => setPraiseVisibility(event.target.value as PraiseVisibility)}
                  className="mt-1 w-full px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-900"
                >
                  <option value="public">Public praise</option>
                  <option value="private">Private praise</option>
                </select>
              </label>

              <label className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                Small reward option
                <select
                  value={rewardOption}
                  onChange={(event) => setRewardOption(event.target.value as RewardOption)}
                  className="mt-1 w-full px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-900"
                >
                  <option value="coffee card">Coffee card</option>
                  <option value="extra break pass">Extra break pass</option>
                  <option value="team lunch raffle">Team lunch raffle</option>
                  <option value="no reward">No reward needed</option>
                </select>
              </label>
            </div>

            <label className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 block">
              Appreciation note
              <textarea
                rows={3}
                value={recognitionMessage}
                onChange={(event) => setRecognitionMessage(event.target.value)}
                placeholder={t('components.staff.emotionalSupportPanel.callOutWhatWasDone')}
                className="mt-1 w-full px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-900"
              />
            </label>

            <button
              type="button"
              onClick={handleRecognitionShare}
              className="px-4 py-2 rounded-lg bg-status-warning-600 hover:bg-status-warning-700 text-white text-sm font-medium"
            >
              Share recognition
            </button>

            <div className="rounded-lg bg-status-warning-50 dark:bg-status-warning-900/20 border border-status-warning-200 dark:border-status-warning-700 p-3 space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wide text-status-warning-800 dark:text-status-warning-200 flex items-center gap-1">
                <Users className="h-3.5 w-3.5" /> Build appreciation culture
              </p>
              <p className="text-xs text-status-warning-700 dark:text-status-warning-300">
                Mix daily kudos, manager appreciation, and monthly highlights so recognition is routine—not random.
              </p>
              <p className="text-xs text-status-warning-700 dark:text-status-warning-300 flex items-center gap-1">
                <CalendarDays className="h-3.5 w-3.5" /> Celebrate work anniversaries and "caught doing good" moments quickly.
              </p>
              <p className="text-xs text-status-warning-700 dark:text-status-warning-300 flex items-center gap-1">
                <Gift className="h-3.5 w-3.5" /> Pair praise with small rewards when it helps reinforce great service.
              </p>
            </div>

            {recognitionLog.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs uppercase tracking-wide text-lsc-dark/70 dark:text-lsc-cream/70">Recent recognition activity</p>
                <ul className="space-y-2">
                  {recognitionLog.slice(0, 4).map((entry) => (
                    <li
                      key={entry.id}
                      className="text-xs rounded-lg border border-lsc-border dark:border-earth-700 bg-earth-50 dark:bg-earth-900 px-3 py-2 text-lsc-dark/70 dark:text-lsc-cream/70"
                    >
                      <span className="font-medium">{entry.from}</span> recognized{' '}
                      <span className="font-medium">{entry.to}</span> via {entry.channel} ({entry.visibility}) · reward:{' '}
                      {entry.reward}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <div className="rounded-lg border border-lsc-border dark:border-earth-700 p-4 space-y-3">
            <div className="flex items-center gap-2 text-lsc-dark dark:text-lsc-cream font-semibold">
              <BookHeart className="h-4 w-4 text-status-success-500" /> De-escalation Script Library
            </div>
            <ul className="space-y-2">
              {deEscalationScripts.map((script) => (
                <li key={script.title} className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                  <p className="font-medium">{script.title}</p>
                  <p className="text-lsc-dark/70 dark:text-lsc-cream/70">“{script.line}”</p>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="space-y-4">
          <div className="rounded-lg border border-lsc-border dark:border-earth-700 p-4 space-y-3">
            <div className="flex items-center gap-2 text-lsc-dark dark:text-lsc-cream font-semibold">
              <NotebookPen className="h-4 w-4 text-violet-500" /> Post-Interaction Reflection
            </div>
            <ul className="list-disc list-inside text-sm text-lsc-dark/70 dark:text-lsc-cream/70 space-y-1">
              {reflectionPrompts.map((prompt) => (
                <li key={prompt}>{prompt}</li>
              ))}
            </ul>
            <textarea
              rows={3}
              value={reflection}
              onChange={(event) => setReflection(event.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-900"
              placeholder={t('components.staff.emotionalSupportPanel.captureAShortReflectionFor')}
            />
            <button
              type="button"
              onClick={handleReflectionSave}
              className="px-4 py-2 rounded-lg border border-violet-300 text-violet-700 dark:text-violet-300 text-sm font-medium"
            >
              Save reflection
            </button>
          </div>

          <div className="rounded-lg border border-lsc-border dark:border-earth-700 p-4 space-y-3">
            <div className="flex items-center gap-2 text-lsc-dark dark:text-lsc-cream font-semibold">
              <MessageSquareHeart className="h-4 w-4 text-lsc-rose dark:text-lsc-rose-light" /> Anonymous Venting Channel
            </div>
            <textarea
              rows={3}
              value={ventEntry}
              onChange={(event) => setVentEntry(event.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-900"
              placeholder={t('components.staff.emotionalSupportPanel.shareWhatHappenedThisEntry')}
            />
            <button
              type="button"
              onClick={handleAnonymousVent}
              className="px-4 py-2 rounded-lg bg-lsc-rose hover:bg-lsc-rose/80 text-white text-sm font-medium"
            >
              Submit anonymous vent
            </button>
          </div>

          <div className="rounded-lg border border-lsc-border dark:border-earth-700 p-4">
            <p className="text-sm font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
              EAP Quick Links
            </p>
            <div className="space-y-2 mb-4">
              {eapLinks.map((link) => (
                <a
                  key={link.label}
                  href={link.href}
                  className="flex items-center justify-between text-sm text-lsc-rose dark:text-lsc-rose-light hover:underline"
                >
                  {link.label}
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              ))}
            </div>

            <div className="rounded-lg bg-earth-50 dark:bg-earth-900 p-3 border border-lsc-border dark:border-earth-700">
              <p className="text-sm font-medium text-earth-800 dark:text-earth-200">
                Cumulative emotional labor score: {emotionalLaborScore}
              </p>
              <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
                Based on flagged interactions, stress tags, and support submissions.
              </p>
              {emotionalLaborScore >= 6 && (
                <p className="mt-2 text-xs text-status-success-700 dark:text-status-success-300 font-medium">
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
