/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useEffect, useRef } from 'react';
import {
  Book,
  Heart,
  Globe,
  BookOpen,
  RotateCcw,
  DoorOpen,
  Scissors,
  Sun,
  Calendar,
  Sparkles,
  Monitor,
  Users,
  Server,
  ArrowRight,
} from 'lucide-react';
import { usePageTitle } from '@/hooks/usePageTitle';
import '../styles/story-landing.css';

interface Scene {
  id: string;
  title: string;
  text: string;
  layout: 'centered' | 'split';
  icon: React.ReactNode;
  gradient: string;
  ariaLabel: string;
}

const scenes: Scene[] = [
  {
    id: 'familiar-struggle',
    title: 'The Familiar Struggle',
    text: 'A small library. A tight budget. A vendor contract that gets more expensive every year. Sound familiar?',
    layout: 'centered',
    icon: <Book size={48} strokeWidth={1.5} />,
    gradient: 'from-[#E8C8A0] to-[#C67B4E]',
    ariaLabel: 'A worn book representing the weight of outdated systems',
  },
  {
    id: 'the-turn',
    title: 'The Turn',
    text: "What if it didn't have to be this way?",
    layout: 'centered',
    icon: <Sparkles size={48} strokeWidth={1.5} />,
    gradient: 'from-[#5B7FA4] to-[#8FAE7E]',
    ariaLabel: 'A spark of possibility',
  },
  {
    id: 'everyone-belongs',
    title: 'Everyone Belongs',
    text: 'A patron switches to Quiet Mode. The screen softens. No flashing, no clutter, no overwhelm. Just what they need.',
    layout: 'split',
    icon: <Heart size={48} strokeWidth={1.5} />,
    gradient: 'from-[#8FAE7E] to-[#FDF6EC]',
    ariaLabel: 'A heart representing inclusive, accessible design',
  },
  {
    id: 'indie-discovery',
    title: 'Indie Discovery',
    text: 'A patron finds a book their friend recommended on TikTok — in Spanish. The library owns it forever. The author got paid fairly.',
    layout: 'split',
    icon: <Globe size={48} strokeWidth={1.5} />,
    gradient: 'from-[#C67B4E] to-[#E8C8A0]',
    ariaLabel: 'A globe representing global indie publishing discovery',
  },
  {
    id: 'effortless-circulation',
    title: 'Effortless Circulation',
    text: 'A librarian checks in a cart of returns before the doors open. Holds route themselves to the right shelf.',
    layout: 'split',
    icon: <RotateCcw size={48} strokeWidth={1.5} />,
    gradient: 'from-[#5B7FA4] to-[#8FAE7E]',
    ariaLabel: 'Circulation arrows representing smooth material flow',
  },
  {
    id: 'no-barriers',
    title: 'No Barriers',
    text: "A homebound patron gets their books delivered. A new resident signs up without needing to prove anything complicated.",
    layout: 'split',
    icon: <DoorOpen size={48} strokeWidth={1.5} />,
    gradient: 'from-[#8FAE7E] to-[#E8C8A0]',
    ariaLabel: 'An open door representing barrier-free access',
  },
  {
    id: 'teen-makerspace',
    title: 'Teen Makerspace',
    text: 'A teenager books the laser cutter for Saturday. No forms in triplicate. No phone calls.',
    layout: 'split',
    icon: <Scissors size={48} strokeWidth={1.5} />,
    gradient: 'from-[#C67B4E] to-[#5B7FA4]',
    ariaLabel: 'Maker tools representing creative teen spaces',
  },
  {
    id: 'summer-reading',
    title: 'Summer Reading',
    text: "Kids race to collect cards. Not because an app is tracking them — because it's fun.",
    layout: 'split',
    icon: <Sun size={48} strokeWidth={1.5} />,
    gradient: 'from-[#E8C8A0] to-[#C67B4E]',
    ariaLabel: 'A sun representing joyful summer reading programs',
  },
  {
    id: 'everything-just-works',
    title: 'Everything Just Works',
    text: 'An author visits for a talk. The room is booked, waivers are signed, the event page is live. Content warnings are in place. One system.',
    layout: 'split',
    icon: <Calendar size={48} strokeWidth={1.5} />,
    gradient: 'from-[#5B7FA4] to-[#E8C8A0]',
    ariaLabel: 'A calendar representing seamless event management',
  },
  {
    id: 'the-reveal',
    title: 'The Reveal',
    text: "This isn't a wish list. This is L30.",
    layout: 'centered',
    icon: <Sparkles size={48} strokeWidth={1.5} />,
    gradient: 'from-[#C67B4E] to-[#8FAE7E]',
    ariaLabel: 'L30 revealed',
  },
  {
    id: 'built-for-people',
    title: 'Built for the People Who Run It',
    text: "Switching systems is terrifying. We know. L30 was designed by a librarian — for the moment you're staring at a new screen on a Monday morning.",
    layout: 'split',
    icon: <Monitor size={48} strokeWidth={1.5} />,
    gradient: 'from-[#8FAE7E] to-[#5B7FA4]',
    ariaLabel: 'A monitor representing the librarian experience',
  },
  {
    id: 'not-alone',
    title: "You're Not Alone",
    text: "Contextual help everywhere. Plain language, not jargon. Learning paths built in — not a 200-page PDF you'll never read. And when you get stuck, real people answer.",
    layout: 'split',
    icon: <Users size={48} strokeWidth={1.5} />,
    gradient: 'from-[#C67B4E] to-[#E8C8A0]',
    ariaLabel: 'People representing community support',
  },
  {
    id: 'under-the-hood',
    title: 'Under the Hood',
    text: 'Open standards. Cooperative ownership. Runs on one server. Your data stays yours. Built for everyone from day one.',
    layout: 'split',
    icon: <Server size={48} strokeWidth={1.5} />,
    gradient: 'from-[#5B7FA4] to-[#3D3229]',
    ariaLabel: 'A server representing open, transparent infrastructure',
  },
  {
    id: 'the-invitation',
    title: 'The Invitation',
    text: "Your library's next chapter.",
    layout: 'centered',
    icon: <BookOpen size={48} strokeWidth={1.5} />,
    gradient: 'from-[#8FAE7E] to-[#C67B4E]',
    ariaLabel: 'An open book representing a new beginning',
  },
];

function IllustrationPlaceholder({
  gradient,
  icon,
  ariaLabel,
  large = false,
}: {
  gradient: string;
  icon: React.ReactNode;
  ariaLabel: string;
  large?: boolean;
}) {
  return (
    <div
      className={`bg-gradient-to-br ${gradient} rounded-2xl flex items-center justify-center text-white/80 ${
        large ? 'w-72 h-72 md:w-96 md:h-96' : 'w-56 h-56 md:w-72 md:h-72'
      }`}
      role="img"
      aria-label={ariaLabel}
    >
      {icon}
    </div>
  );
}

function SceneSection({
  scene,
  index,
}: {
  scene: Scene;
  index: number;
}) {
  const isReveal = scene.id === 'the-reveal';
  const isInvitation = scene.id === 'the-invitation';
  const sceneNumber = index + 1;
  const isOdd = sceneNumber % 2 !== 0;

  if (scene.layout === 'centered') {
    return (
      <section
        className="scene min-h-screen flex flex-col items-center justify-center px-6 py-20 text-center"
        aria-labelledby={`scene-heading-${scene.id}`}
        data-scene={scene.id}
      >
        <h2 id={`scene-heading-${scene.id}`} className="sr-only">
          {scene.title}
        </h2>

        <IllustrationPlaceholder
          gradient={scene.gradient}
          icon={scene.icon}
          ariaLabel={scene.ariaLabel}
          large={isReveal}
        />

        <div className="mt-10 max-w-2xl">
          {!isReveal && (
            <p className="story-heading">{scene.title}</p>
          )}

          {isReveal ? (
            <h1 className="story-text text-4xl md:text-6xl font-bold text-[#3D3229]">
              {scene.text}
            </h1>
          ) : (
            <p className="story-text">{scene.text}</p>
          )}

          {isInvitation && (
            <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
              <a href="/demo" className="story-cta">
                See it live
                <ArrowRight size={16} className="ml-2 inline" />
              </a>
              <a href="/waitlist" className="story-cta">
                Join the waitlist
              </a>
              <a href="/white-paper" className="story-cta">
                Read the white paper
              </a>
              <a href="/community" className="story-cta">
                Join the community
              </a>
            </div>
          )}
        </div>
      </section>
    );
  }

  const illustrationBlock = (
    <IllustrationPlaceholder
      gradient={scene.gradient}
      icon={scene.icon}
      ariaLabel={scene.ariaLabel}
    />
  );

  const textBlock = (
    <div className="max-w-md">
      <p className="story-heading">{scene.title}</p>
      <p className="story-text">{scene.text}</p>
    </div>
  );

  return (
    <section
      className="scene min-h-screen flex items-center justify-center px-6 py-20"
      aria-labelledby={`scene-heading-${scene.id}`}
      data-scene={scene.id}
    >
      <h2 id={`scene-heading-${scene.id}`} className="sr-only">
        {scene.title}
      </h2>

      <div className="flex flex-col md:flex-row items-center gap-10 md:gap-20 max-w-5xl w-full">
        {isOdd ? (
          <>
            {illustrationBlock}
            {textBlock}
          </>
        ) : (
          <>
            {textBlock}
            {illustrationBlock}
          </>
        )}
      </div>
    </section>
  );
}

export default function StoryLandingPage() {
  usePageTitle('L30 — Your Library, Reimagined');
  const articleRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    if (prefersReducedMotion) {
      const sections = articleRef.current?.querySelectorAll('.scene');
      sections?.forEach((section) => section.classList.add('scene-visible'));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('scene-visible');
          }
        });
      },
      { threshold: 0.2 }
    );

    const sections = articleRef.current?.querySelectorAll('.scene');
    sections?.forEach((section) => observer.observe(section));

    return () => observer.disconnect();
  }, []);

  return (
    <article ref={articleRef} className="bg-[#FDF6EC]">
      {scenes.map((scene, index) => (
        <SceneSection key={scene.id} scene={scene} index={index} />
      ))}
    </article>
  );
}
