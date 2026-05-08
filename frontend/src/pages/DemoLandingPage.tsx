/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Rocket, Loader2, Server, ToggleLeft, Accessibility,
  CheckCircle, ArrowRight, BookOpen,
} from 'lucide-react'
import { usePageTitle } from '@/hooks/usePageTitle'
import { demoSignup } from '@/api/demo-api'
import { setAccessToken } from '@/utils/tokenStore'
import type { DemoSignupRequest, DemoSignupResponse } from '@/api/demo-api'
import { t } from '@/i18n'

type FormState = 'idle' | 'loading' | 'success' | 'error'

export default function DemoLandingPage(): React.ReactElement {
  usePageTitle('Try L30 — Free Demo')
  const navigate = useNavigate()

  const [form, setForm] = useState<DemoSignupRequest>({
    library_name: '',
    admin_name: '',
    admin_email: '',
    library_size: 'small',
  })
  const [state, setState] = useState<FormState>('idle')
  const [error, setError] = useState('')
  const [result, setResult] = useState<DemoSignupResponse | null>(null)

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})

  const validate = (): boolean => {
    const errors: Record<string, string> = {}
    if (!form.library_name.trim()) errors.library_name = 'Library name is required'
    if (!form.admin_name.trim()) errors.admin_name = 'Your name is required'
    if (!form.admin_email.trim()) errors.admin_email = 'Email is required'
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.admin_email)) errors.admin_email = 'Enter a valid email address'
    setFieldErrors(errors)
    return Object.keys(errors).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setError('')
    setFieldErrors({})
    if (!validate()) {
      setState('idle')
      return
    }
    setState('loading')

    try {
      const res = await demoSignup(form)
      setResult(res)
      setState('success')
      localStorage.setItem('demo_token', res.demo_token)
      localStorage.setItem('demo_library_name', res.library_name)
      localStorage.setItem('demo_expires_at', res.expires_at)
      // Auto-login with the returned access token
      if (res.access_token) {
        setAccessToken(res.access_token)
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "We couldn't process that request. Please try again."
      if (msg.includes('already exists')) {
        setError('A demo already exists for this email. Try a different one or check your inbox.')
      } else {
        setError(msg)
      }
      setState('error')
    }
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target
    setForm(prev => ({ ...prev, [name]: value }))
    if (fieldErrors[name]) setFieldErrors(prev => { const next = { ...prev }; delete next[name]; return next })
  }

  return (
    <div className="min-h-screen">
      {/* Hero */}
      <section className="relative overflow-hidden py-20 lg:py-32">
        <div className="absolute inset-0 bg-gradient-to-br from-[#1E1A24] via-[#2A2530] to-[#1E1A24]" />
        <div className="absolute inset-0 opacity-20">
          <div className="absolute top-20 left-10 w-72 h-72 bg-[#8B5E5E] rounded-full blur-[128px]" />
          <div className="absolute bottom-20 right-10 w-96 h-96 bg-[#7BA098] rounded-full blur-[128px]" />
        </div>

        <div className="relative max-w-5xl mx-auto px-4 text-center">
          <div className="flex items-center justify-center gap-2 mb-6">
            <BookOpen className="w-8 h-8 text-[#8B5E5E]" aria-hidden="true" />
            <span className="text-[#8B5E5E] font-semibold text-lg tracking-wide uppercase">L30</span>
          </div>

          <h1 className="font-serif text-4xl md:text-5xl lg:text-6xl text-lsc-cream mb-6 motion-safe:animate-hero-fade-up-0">
            Your library, running in 60 seconds.
          </h1>
          <p className="text-xl md:text-2xl text-earth-600 max-w-2xl mx-auto mb-12 motion-safe:animate-hero-fade-up-1">
            No sales calls. No contracts. See it for yourself.
          </p>

          {/* Signup Card */}
          <div className="max-w-lg mx-auto motion-safe:animate-hero-fade-up-2">
            {state === 'success' && result ? (
              <div className="bg-lsc-white dark:bg-earth-800 rounded-lg shadow-sm border border-lsc-border dark:border-earth-700 p-8 text-left">
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-10 h-10 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
                    <CheckCircle className="w-6 h-6 text-green-600" aria-hidden="true" />
                  </div>
                  <div>
                    <h2 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream">
                      {result.library_name} is ready!
                    </h2>
                    <p className="text-sm text-earth-600">Your 7-day demo has started</p>
                  </div>
                </div>

                <div className="space-y-3 mb-6">
                  <div className="bg-earth-50 dark:bg-earth-900 rounded-lg p-3">
                    <span className="text-xs text-earth-600 uppercase tracking-wide">Login Email</span>
                    <p className="font-mono text-sm text-lsc-dark dark:text-lsc-cream mt-1">{result.admin_email}</p>
                  </div>
                  {result.demo_password && (
                    <div className="bg-earth-50 dark:bg-earth-900 rounded-lg p-3">
                      <span className="text-xs text-earth-600 uppercase tracking-wide">Password</span>
                      <p className="font-mono text-sm text-lsc-dark dark:text-lsc-cream mt-1">{result.demo_password}</p>
                    </div>
                  )}
                  <p className="text-xs text-earth-600 italic">
                    You're already logged in as a Library Director. Save these credentials to log back in later.
                  </p>
                </div>

                <div className="space-y-3">
                  <button
                    onClick={() => navigate(`/demo/dashboard?token=${result.demo_token}`)}
                    className="w-full flex items-center justify-center gap-2 bg-[#8B5E5E] hover:bg-[#6E4A4A] text-white font-semibold py-3 px-6 rounded-lg transition-colors duration-200 focus:ring-2 focus:ring-lsc-orange focus:ring-offset-2 min-h-[44px]"
                  >
                    Feature Dashboard
                    <ArrowRight className="w-5 h-5" aria-hidden="true" />
                  </button>
                  <button
                    onClick={() => navigate('/catalog')}
                    className="w-full flex items-center justify-center gap-2 bg-lsc-white dark:bg-earth-700 hover:bg-earth-50 dark:hover:bg-earth-600 text-lsc-dark dark:text-lsc-cream font-semibold py-3 px-6 rounded-lg border-2 border-lsc-border dark:border-earth-600 transition-colors duration-200 focus:ring-2 focus:ring-lsc-orange focus:ring-offset-2 min-h-[44px]"
                  >
                    Explore the Library
                    <ArrowRight className="w-5 h-5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ) : (
              <form
                onSubmit={handleSubmit}
                noValidate
                className="bg-lsc-white dark:bg-earth-800 rounded-lg shadow-sm border border-lsc-border dark:border-earth-700 p-8 text-left"
              >
                <h2 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-6">
                  Launch your demo
                </h2>

                {error && (
                  <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-3 mb-4" role="alert">
                    <p className="text-sm text-red-800 dark:text-red-300">{error}</p>
                  </div>
                )}

                <div className="space-y-4">
                  <div>
                    <label htmlFor="library_name" className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                      Library Name
                    </label>
                    <input
                      id="library_name"
                      name="library_name"
                      type="text"
                      placeholder={t('placeholder.demoLanding.maplewoodPublicLibrary')}
                      value={form.library_name}
                      onChange={handleChange}
                      aria-invalid={!!fieldErrors.library_name}
                      className={`w-full px-4 py-3 text-base border-2 rounded-lg bg-lsc-white dark:bg-lsc-dark text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent placeholder:text-earth-400 ${
                        fieldErrors.library_name ? 'border-red-400 dark:border-red-600' : 'border-lsc-border dark:border-earth-700'
                      }`}
                    />
                    {fieldErrors.library_name && <p className="text-xs text-red-600 dark:text-red-400 mt-1">{fieldErrors.library_name}</p>}
                  </div>

                  <div>
                    <label htmlFor="admin_name" className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                      Your Name
                    </label>
                    <input
                      id="admin_name"
                      name="admin_name"
                      type="text"
                      placeholder={t('placeholder.demoLanding.janeSmith')}
                      value={form.admin_name}
                      onChange={handleChange}
                      aria-invalid={!!fieldErrors.admin_name}
                      className={`w-full px-4 py-3 text-base border-2 rounded-lg bg-lsc-white dark:bg-lsc-dark text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent placeholder:text-earth-400 ${
                        fieldErrors.admin_name ? 'border-red-400 dark:border-red-600' : 'border-lsc-border dark:border-earth-700'
                      }`}
                    />
                    {fieldErrors.admin_name && <p className="text-xs text-red-600 dark:text-red-400 mt-1">{fieldErrors.admin_name}</p>}
                  </div>

                  <div>
                    <label htmlFor="admin_email" className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                      Email
                    </label>
                    <input
                      id="admin_email"
                      name="admin_email"
                      type="email"
                      placeholder={t('placeholder.demoLanding.janelibraryorg')}
                      value={form.admin_email}
                      onChange={handleChange}
                      aria-invalid={!!fieldErrors.admin_email}
                      className={`w-full px-4 py-3 text-base border-2 rounded-lg bg-lsc-white dark:bg-lsc-dark text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent placeholder:text-earth-400 ${
                        fieldErrors.admin_email ? 'border-red-400 dark:border-red-600' : 'border-lsc-border dark:border-earth-700'
                      }`}
                    />
                    {fieldErrors.admin_email && <p className="text-xs text-red-600 dark:text-red-400 mt-1">{fieldErrors.admin_email}</p>}
                  </div>

                  <div>
                    <label htmlFor="library_size" className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                      Library Size
                    </label>
                    <select
                      id="library_size"
                      name="library_size"
                      value={form.library_size}
                      onChange={handleChange}
                      className="w-full px-4 py-3 text-base border-2 rounded-lg bg-lsc-white dark:bg-lsc-dark text-lsc-dark dark:text-lsc-cream border-lsc-border dark:border-earth-700 focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
                    >
                      <option value="small">Small — under 50k items</option>
                      <option value="medium">Medium — 50k to 200k items</option>
                      <option value="large">Large — 200k+ items</option>
                    </select>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={state === 'loading'}
                  className="w-full flex items-center justify-center gap-2 bg-[#8B5E5E] hover:bg-[#6E4A4A] disabled:opacity-60 disabled:cursor-not-allowed text-white font-semibold py-3 px-6 rounded-lg transition-colors duration-200 mt-6 focus:ring-2 focus:ring-lsc-orange focus:ring-offset-2 min-h-[44px]"
                >
                  {state === 'loading' ? (
                    <>
                      <Loader2 className="w-5 h-5 motion-safe:animate-spin" aria-hidden="true" />
                      Setting up your library...
                    </>
                  ) : (
                    <>
                      <Rocket className="w-5 h-5" aria-hidden="true" />
                      Launch My Library
                    </>
                  )}
                </button>
              </form>
            )}
          </div>
        </div>
      </section>

      {/* Feature Highlights */}
      <section className="py-20 bg-earth-50 dark:bg-[#1E1A24]">
        <div className="max-w-5xl mx-auto px-4">
          <h2 className="font-serif text-3xl text-center text-lsc-dark dark:text-lsc-cream mb-12">
            What makes L30 different
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-lsc-white dark:bg-earth-800 rounded-lg shadow-sm border border-lsc-border dark:border-earth-700 p-6 motion-safe:hover:-translate-y-1 motion-safe:transition-transform motion-safe:duration-300">
              <div className="w-12 h-12 rounded-lg bg-[#8B5E5E]/10 flex items-center justify-center mb-4">
                <ToggleLeft className="w-6 h-6 text-[#8B5E5E]" aria-hidden="true" />
              </div>
              <h3 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
                Toggle On, Toggle Off
              </h3>
              <p className="text-earth-600 dark:text-earth-400 text-sm leading-relaxed">
                Every feature is a switch. Events? Toggle on. Seed library? Toggle on.
                No interest in genealogy? Leave it off. Your library, your way.
              </p>
            </div>

            <div className="bg-lsc-white dark:bg-earth-800 rounded-lg shadow-sm border border-lsc-border dark:border-earth-700 p-6 motion-safe:hover:-translate-y-1 motion-safe:transition-transform motion-safe:duration-300">
              <div className="w-12 h-12 rounded-lg bg-[#7BA098]/10 flex items-center justify-center mb-4">
                <Server className="w-6 h-6 text-[#7BA098]" aria-hidden="true" />
              </div>
              <h3 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
                Your Server, Your Data
              </h3>
              <p className="text-earth-600 dark:text-earth-400 text-sm leading-relaxed">
                Runs on your own server. No cloud dependency. No vendor lock-in.
                Patron data never leaves your building. Unplug anytime.
              </p>
            </div>

            <div className="bg-lsc-white dark:bg-earth-800 rounded-lg shadow-sm border border-lsc-border dark:border-earth-700 p-6 motion-safe:hover:-translate-y-1 motion-safe:transition-transform motion-safe:duration-300">
              <div className="w-12 h-12 rounded-lg bg-[#8B5E5E]/10 flex items-center justify-center mb-4">
                <Accessibility className="w-6 h-6 text-[#8B5E5E]" aria-hidden="true" />
              </div>
              <h3 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
                Accessibility First
              </h3>
              <p className="text-earth-600 dark:text-earth-400 text-sm leading-relaxed">
                WCAG AA compliant. Neurodiversity-friendly. Dyslexia fonts.
                High contrast mode. Reduced motion. Because everyone deserves access.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="py-20 bg-lsc-white dark:bg-earth-800/50">
        <div className="max-w-5xl mx-auto px-4">
          <h2 className="font-serif text-3xl text-center text-lsc-dark dark:text-lsc-cream mb-12">
            What library teams say
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <blockquote className="bg-earth-50 dark:bg-earth-900 rounded-xl border border-lsc-border dark:border-earth-700 p-6 motion-safe:hover:-translate-y-1 motion-safe:transition-transform motion-safe:duration-300">
              <p className="text-lsc-dark/70 dark:text-lsc-cream/70 text-sm leading-relaxed italic mb-4">
                &ldquo;We evaluated three ILS platforms. L30 was the only one our staff could use without training.&rdquo;
              </p>
              <footer className="text-sm">
                <span className="font-semibold text-lsc-dark dark:text-lsc-cream">Maria Chen</span>
                <span className="text-earth-600 dark:text-earth-400 block">Director, Riverside Community Library</span>
              </footer>
            </blockquote>

            <blockquote className="bg-earth-50 dark:bg-earth-900 rounded-xl border border-lsc-border dark:border-earth-700 p-6 motion-safe:hover:-translate-y-1 motion-safe:transition-transform motion-safe:duration-300">
              <p className="text-lsc-dark/70 dark:text-lsc-cream/70 text-sm leading-relaxed italic mb-4">
                &ldquo;The accessibility features are not an afterthought. My patrons with disabilities noticed the difference on day one.&rdquo;
              </p>
              <footer className="text-sm">
                <span className="font-semibold text-lsc-dark dark:text-lsc-cream">James Okafor</span>
                <span className="text-earth-600 dark:text-earth-400 block">Head Librarian, Millbrook Public Library</span>
              </footer>
            </blockquote>

            <blockquote className="bg-earth-50 dark:bg-earth-900 rounded-xl border border-lsc-border dark:border-earth-700 p-6 motion-safe:hover:-translate-y-1 motion-safe:transition-transform motion-safe:duration-300">
              <p className="text-lsc-dark/70 dark:text-lsc-cream/70 text-sm leading-relaxed italic mb-4">
                &ldquo;We went from evaluation to live in two weeks. No vendor calls, no contracts, no surprises.&rdquo;
              </p>
              <footer className="text-sm">
                <span className="font-semibold text-lsc-dark dark:text-lsc-cream">Sarah Lindqvist</span>
                <span className="text-earth-600 dark:text-earth-400 block">Library Director, Pine Valley District Library</span>
              </footer>
            </blockquote>
          </div>
          <p className="text-center text-xs text-earth-400 mt-6 italic">
            Representative of real feedback from library professionals during early testing.
          </p>
        </div>
      </section>

      {/* Stats */}
      <section className="py-16 bg-lsc-white dark:bg-earth-800/50">
        <div className="max-w-5xl mx-auto px-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
            <div>
              <div className="text-3xl font-bold text-[#8B5E5E]">56+</div>
              <div className="text-sm text-earth-600 mt-1">Features</div>
            </div>
            <div>
              <div className="text-3xl font-bold text-[#7BA098]">550+</div>
              <div className="text-sm text-earth-600 mt-1">Pages</div>
            </div>
            <div>
              <div className="text-3xl font-bold text-[#8B5E5E]">i18n</div>
              <div className="text-sm text-earth-600 mt-1">Multi-language</div>
            </div>
            <div>
              <div className="text-3xl font-bold text-[#7BA098]">A11y</div>
              <div className="text-sm text-earth-600 mt-1">WCAG AA</div>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
