/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { usePageMeta } from '@/hooks/usePageMeta'

// Director-facing platform page. Deliberately uses the L30 marketing brand
// (purple/teal, Playfair + DM Mono) rather than the library product chrome:
// this is the "platform underneath" moment, visually continuous with the
// og share card a director clicks in from. Styling is self-contained here so
// it does not touch the product design system.

const C = {
  cream: '#F1EEE7',
  creamDeep: '#E8E4D8',
  ink: '#1C1B17',
  inkSoft: '#4A4840',
  purple: '#534AB7',
  teal: '#0F6E56',
  rule: '#C9C4B4',
  card: '#EAE6DA',
}
const display = "'Playfair Display', Georgia, serif"
const mono = "'DM Mono', 'Courier New', monospace"
const body = "Georgia, 'Times New Roman', serif"

function Eyebrow({ children }: { children: React.ReactNode }) {
  return <p style={{ fontFamily: body, fontStyle: 'italic', color: C.purple, fontSize: '1rem', marginBottom: '0.75rem' }}>{children}</p>
}

export default function ForLibrariesPage(): React.ReactElement {
  usePageMeta({
    title: 'L30 for libraries. Own your library system',
    description: 'L30 is a complete, open-source library system your library owns outright. Live in production today. No licensing fees, no vendor lock-in.',
    canonicalPath: '/for-libraries',
  })
  useEffect(() => {
    const link = document.createElement('link')
    link.rel = 'stylesheet'
    link.href = 'https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,500;0,700;1,500&family=DM+Mono:wght@400;500&display=swap'
    document.head.appendChild(link)
    return () => { document.head.removeChild(link) }
  }, [])
  return (
    <div style={{ background: C.cream, color: C.ink, fontFamily: body, fontSize: '1.0625rem', lineHeight: 1.6 }}>

      {/* Hero */}
      <header style={{ borderBottom: `1px solid ${C.rule}`, background: `linear-gradient(${C.creamDeep}, ${C.cream})` }}>
        <div style={{ maxWidth: '64rem', margin: '0 auto', padding: '5rem 1.75rem 4.5rem' }}>
          <Eyebrow>For library directors</Eyebrow>
          <h1 style={{ fontFamily: display, fontWeight: 700, fontSize: 'clamp(2.4rem, 6vw, 3.8rem)', lineHeight: 1.05, letterSpacing: '-0.01em', marginBottom: '0.6rem', maxWidth: '48rem' }}>
            Not a pitch deck. It&rsquo;s <span style={{ fontStyle: 'italic', color: C.purple }}>running</span>.
          </h1>
          <p style={{ fontFamily: display, fontStyle: 'italic', fontWeight: 500, fontSize: 'clamp(1.25rem, 2.6vw, 1.6rem)', color: C.inkSoft, marginBottom: '1.5rem' }}>
            A complete library system your library owns outright.
          </p>
          <p style={{ maxWidth: '38rem', marginBottom: '1.75rem' }}>
            L30 is a full, open-source library system: catalog, circulation, holds, ebooks, staff tools. The site you&rsquo;re on is a real, working library running on it, in production, today. No licensing fees. No vendor lock-in. Yours to keep.
          </p>
          <p style={{ fontFamily: mono, fontSize: '0.8rem', letterSpacing: '0.04em', color: C.teal, display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '1.75rem' }}>
            <span style={{ width: '9px', height: '9px', borderRadius: '50%', background: C.teal, boxShadow: `0 0 0 4px ${C.teal}22`, display: 'inline-block' }} />
            RUNNING LIVE. THE COMPLETE SYSTEM, IN THE OPEN.
          </p>
          <div style={{ display: 'flex', gap: '0.85rem', flexWrap: 'wrap', marginBottom: '1.75rem' }}>
            <Link to="/catalog" style={{ fontFamily: mono, fontSize: '0.8rem', letterSpacing: '0.08em', textTransform: 'uppercase', textDecoration: 'none', padding: '0.85rem 1.4rem', background: C.ink, color: C.cream }}>
              Tour the live demo &rarr;
            </Link>
            <a href="#partnership" style={{ fontFamily: mono, fontSize: '0.8rem', letterSpacing: '0.08em', textTransform: 'uppercase', textDecoration: 'none', padding: '0.85rem 1.4rem', border: `1px solid ${C.ink}`, color: C.ink }}>
              See the partnership &darr;
            </a>
          </div>
          <p style={{ fontFamily: mono, fontSize: '0.8rem', color: C.inkSoft }}>
            open-source (AGPL) &middot; own your catalog forever &middot; WCAG-native &middot; $0 per-seat
          </p>
        </div>
      </header>

      {/* The math */}
      <section style={{ borderBottom: `1px solid ${C.rule}` }}>
        <div style={{ maxWidth: '64rem', margin: '0 auto', padding: '4.5rem 1.75rem' }}>
          <Eyebrow>The math your board already knows</Eyebrow>
          <h2 style={{ fontFamily: display, fontWeight: 700, fontSize: 'clamp(1.7rem, 3.6vw, 2.3rem)', lineHeight: 1.15, marginBottom: '2rem', maxWidth: '36rem' }}>
            Licensed software rents you access. Owned software is yours.
          </h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1px', background: C.rule, border: `1px solid ${C.ink}`, maxWidth: '46rem' }}>
            <div style={{ background: C.cream, padding: '1.75rem 1.6rem' }}>
              <h3 style={{ fontFamily: mono, fontSize: '0.74rem', letterSpacing: '0.12em', textTransform: 'uppercase', marginBottom: '1.25rem', color: C.inkSoft }}>A vendor ILS</h3>
              {[
                ['Annual license', 'compounds, forever'],
                ['Your catalog data', 'export = fee, or hostage'],
                ['Source code', 'closed'],
                ['Users', 'priced per seat'],
                ['Leaving', 'migration lock-in'],
              ].map(([k, v]) => (
                <div key={k} style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem', fontFamily: mono, fontSize: '0.8rem', padding: '0.55rem 0', borderBottom: `1px dotted ${C.rule}`, color: C.inkSoft }}>
                  <span>{k}</span><span style={{ textAlign: 'right' }}>{v}</span>
                </div>
              ))}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', paddingTop: '1.25rem' }}>
                <span style={{ fontFamily: display, fontStyle: 'italic', color: C.inkSoft }}>You hold</span>
                <span style={{ fontFamily: display, fontWeight: 700, fontSize: '1.4rem', color: C.inkSoft }}>a contract</span>
              </div>
            </div>
            <div style={{ background: C.card, padding: '1.75rem 1.6rem' }}>
              <h3 style={{ fontFamily: mono, fontSize: '0.74rem', letterSpacing: '0.12em', textTransform: 'uppercase', marginBottom: '1.25rem', color: C.purple }}>L30</h3>
              {[
                ['License fee', '$0'],
                ['Your catalog data', 'yours, open formats'],
                ['Source code', 'AGPL, fork it'],
                ['Users', 'unlimited'],
                ['Leaving', 'self-host, anytime'],
              ].map(([k, v]) => (
                <div key={k} style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem', fontFamily: mono, fontSize: '0.8rem', padding: '0.55rem 0', borderBottom: `1px dotted ${C.rule}`, color: C.ink }}>
                  <span>{k}</span><span style={{ textAlign: 'right', fontWeight: 500 }}>{v}</span>
                </div>
              ))}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', paddingTop: '1.25rem' }}>
                <span style={{ fontFamily: display, fontStyle: 'italic', color: C.inkSoft }}>You hold</span>
                <span style={{ fontFamily: display, fontWeight: 700, fontSize: '1.4rem', color: C.teal }}>the software</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Proof */}
      <section style={{ borderBottom: `1px solid ${C.rule}`, background: C.ink, color: C.cream }}>
        <div style={{ maxWidth: '64rem', margin: '0 auto', padding: '4.5rem 1.75rem' }}>
          <p style={{ fontFamily: mono, fontSize: '0.76rem', letterSpacing: '0.08em', color: '#9C93E8', marginBottom: '0.9rem' }}>RUNNING LIVE. THE COMPLETE SYSTEM, IN THE OPEN.</p>
          <h2 style={{ fontFamily: display, fontWeight: 700, fontSize: 'clamp(1.7rem, 3.6vw, 2.3rem)', color: C.cream, marginBottom: '1rem' }}>
            This site is the proof.
          </h2>
          <p style={{ maxWidth: '40rem', color: '#CFCBBD', marginBottom: '1.5rem' }}>
            l30.org isn&rsquo;t a sandbox with three sample records. It&rsquo;s the entire system (catalog, circulation, holds, ebooks, staff tools), running live, production-grade. We built out a full fictional library so you can stress-test every workflow, as a patron and as staff, right now, without a sales call. What you&rsquo;re touching is exactly what your library would run.
          </p>
          <p style={{ fontFamily: mono, fontSize: '0.78rem', color: '#9C93E8', letterSpacing: '0.03em', marginBottom: '1.75rem' }}>
            catalog &middot; circulation &middot; holds &middot; ebooks (MetisLib) &middot; staff tools &middot; all live
          </p>
          <Link to="/" style={{ fontFamily: mono, fontSize: '0.8rem', letterSpacing: '0.08em', textTransform: 'uppercase', textDecoration: 'none', padding: '0.85rem 1.4rem', border: '1px solid #9C93E8', color: C.cream }}>
            Tour it as a patron &rarr;
          </Link>
        </div>
      </section>

      {/* What you own */}
      <section style={{ borderBottom: `1px solid ${C.rule}` }}>
        <div style={{ maxWidth: '64rem', margin: '0 auto', padding: '4.5rem 1.75rem' }}>
          <Eyebrow>What you actually get</Eyebrow>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1.25rem', marginTop: '1.5rem' }}>
            {[
              ['Open source, forever', 'AGPL. Fork it, self-host it, audit it. The software outlives any vendor, us included.'],
              ['Accessibility is the default', 'Built on Atkinson Hyperlegible with a neurodivergent-aware toolkit. WCAG is the floor, not a toggle you pay extra for.'],
              ['Own your ebooks too', 'Through MetisLib: buy a title once for $10, own it for good, $8 of every $10 to the author. Indie and independent-press titles, not a Big Five backlist. Runs alongside your existing ebook vendor. Additive, not a day-one OverDrive replacement.'],
              ['Your data, your formats', 'Open catalog feeds (OPDS), standard MARC records, export anytime. Nothing held hostage.'],
            ].map(([t, d]) => (
              <div key={t} style={{ background: C.card, padding: '1.6rem 1.5rem' }}>
                <h3 style={{ fontFamily: display, fontWeight: 700, fontSize: '1.2rem', marginBottom: '0.5rem' }}>{t}</h3>
                <p style={{ fontSize: '0.95rem', color: C.inkSoft }}>{d}</p>
              </div>
            ))}
          </div>
          <p style={{ fontSize: '0.85rem', color: C.inkSoft, marginTop: '1.75rem', maxWidth: '44rem', fontStyle: 'italic' }}>
            AGPL means self-host, modify, and fork freely. The one obligation: if you offer a modified version as a public network service, you share those changes back. For a library running its own catalog, that&rsquo;s effectively no constraint, your legal team can confirm in five minutes.
          </p>
        </div>
      </section>

      {/* Migration */}
      <section style={{ borderBottom: `1px solid ${C.rule}` }}>
        <div style={{ maxWidth: '64rem', margin: '0 auto', padding: '4.5rem 1.75rem' }}>
          <Eyebrow>Getting your data in</Eyebrow>
          <h2 style={{ fontFamily: display, fontWeight: 700, fontSize: 'clamp(1.6rem, 3.4vw, 2.1rem)', lineHeight: 1.15, marginBottom: '1.25rem', maxWidth: '34rem' }}>
            Migration is the part that keeps directors up at night. We don&rsquo;t wave it away.
          </h2>
          <p style={{ maxWidth: '40rem' }}>
            L30 imports standard MARC records (MARC21 and MARCXML) and common export formats, and the 90-day pilot includes hands-on migration help. We map and load your real catalog, and work through your patron and circulation data with you. You pilot on your actual collection, not a toy import.
          </p>
        </div>
      </section>

      {/* Bus factor */}
      <section style={{ borderBottom: `1px solid ${C.rule}` }}>
        <div style={{ maxWidth: '64rem', margin: '0 auto', padding: '4.5rem 1.75rem' }}>
          <Eyebrow>The question every director asks</Eyebrow>
          <h2 style={{ fontFamily: display, fontWeight: 700, fontSize: 'clamp(1.6rem, 3.4vw, 2.1rem)', lineHeight: 1.15, marginBottom: '1.25rem', maxWidth: '34rem' }}>
            What if you get hit by a bus?
          </h2>
          <p style={{ maxWidth: '40rem' }}>
            Fair question. The answer is the license. L30 is AGPL and self-hostable, so your library is never dependent on us existing. The code is yours to run, audit, and fork. For the founding cohort we provide hands-on setup and direct support, and because it&rsquo;s fully open, any developer or vendor can maintain it after that. You&rsquo;re not trusting a company to stay alive. You&rsquo;re holding software that can&rsquo;t be taken away.
          </p>
        </div>
      </section>

      {/* The ask */}
      <section id="partnership">
        <div style={{ maxWidth: '64rem', margin: '0 auto', padding: '5rem 1.75rem' }}>
          <Eyebrow>The offer</Eyebrow>
          <h2 style={{ fontFamily: display, fontWeight: 700, fontSize: 'clamp(1.9rem, 4vw, 2.7rem)', lineHeight: 1.1, marginBottom: '1.25rem', maxWidth: '34rem' }}>
            90-day founding partnership. No cost, no commitment.
          </h2>
          <p style={{ maxWidth: '38rem', marginBottom: '2rem' }}>
            We&rsquo;re recruiting a small cohort of pilot libraries, public libraries who want to own their stack instead of renting it. We help you stand it up, migrate your real data, and you run it for 90 days, then you decide. If it isn&rsquo;t better, you walk, and you keep your data either way.
          </p>
          <Link to="/connect" style={{ fontFamily: mono, fontSize: '0.85rem', letterSpacing: '0.08em', textTransform: 'uppercase', textDecoration: 'none', padding: '1rem 1.75rem', background: C.purple, color: C.cream, display: 'inline-block' }}>
            Start the conversation &rarr;
          </Link>
        </div>
      </section>
    </div>
  )
}
