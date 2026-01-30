import { useQuery } from '@tanstack/react-query'
import { Users, Coffee, Cat, Lightbulb, BookOpen } from 'lucide-react'
import { getStaffBios, getLatestErnieSighting, getCurrentCookie } from '../services/api'
import { useTranslation } from '../i18n/I18nContext'

export default function AboutUsPage() {
  const { t } = useTranslation()
  const { data: staffBios, isLoading: staffLoading } = useQuery({
    queryKey: ['staffBios'],
    queryFn: getStaffBios,
  })

  const { data: ernieSighting, isLoading: ernieLoading } = useQuery({
    queryKey: ['ernieSighting'],
    queryFn: getLatestErnieSighting,
  })

  const { data: cookie, isLoading: cookieLoading } = useQuery({
    queryKey: ['cookie'],
    queryFn: getCurrentCookie,
  })

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-lsc-dark dark:text-lsc-cream mb-2">
          {t('aboutUs.pageTitle')}
        </h1>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/80">
          {t('aboutUs.pageSubtitle')}
        </p>
      </div>

      {/* Cookie of the Week */}
      <section className="mb-12">
        <div className="flex items-center gap-2 mb-4">
          <Coffee className="w-6 h-6 text-lsc-orange dark:text-lsc-orange-light" />
          <h2 className="text-2xl font-semibold text-lsc-dark dark:text-lsc-cream">
            {t('aboutUs.cookieOfWeek')}
          </h2>
        </div>
        {cookieLoading ? (
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700">
            <p className="text-lsc-dark/70 dark:text-lsc-cream/80">{t('aboutUs.loadingCookie')}</p>
          </div>
        ) : cookie ? (
          <div className="bg-lsc-cream dark:bg-lsc-dark/20 rounded-xl p-6 border border-lsc-200 dark:border-lsc-700">
            <h3 className="text-xl font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
              {cookie.flavor}
            </h3>
            {cookie.description && (
              <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mb-3">{cookie.description}</p>
            )}
            <div className="flex flex-wrap gap-4 text-sm text-lsc-dark/60 dark:text-lsc-cream/80">
              <span>{t('aboutUs.available')}: {new Date(cookie.next_friday).toLocaleDateString()}</span>
              <span>•</span>
              <span>{t('aboutUs.setBy')}: {cookie.set_by}</span>
              {cookie.is_classic_recipe && (
                <>
                  <span>•</span>
                  <span className="text-lsc-orange dark:text-lsc-orange-light font-medium">{t('aboutUs.classicRecipe')}</span>
                </>
              )}
            </div>
            {cookie.recipe_url && (
              <a
                href={cookie.recipe_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-block mt-4 text-lsc-orange dark:text-lsc-orange-light hover:text-lsc-orange800 dark:hover:text-lsc-orange300 underline text-sm"
              >
                {t('aboutUs.viewRecipe')} →
              </a>
            )}
          </div>
        ) : (
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700">
            <p className="text-lsc-dark/70 dark:text-lsc-cream/80">{t('aboutUs.noCookieSet')}</p>
          </div>
        )}
      </section>

      {/* Ernie Sighting */}
      <section className="mb-12">
        <div className="flex items-center gap-2 mb-4">
          <Cat className="w-6 h-6 text-lsc-orange dark:text-lsc-orange-light" />
          <h2 className="text-2xl font-semibold text-lsc-dark dark:text-lsc-cream">
            {t('aboutUs.latestErnieSighting')}
          </h2>
        </div>
        {ernieLoading ? (
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700">
            <p className="text-lsc-dark/70 dark:text-lsc-cream/80">{t('aboutUs.loadingErnie')}</p>
          </div>
        ) : ernieSighting ? (
          <div className="bg-lsc-cream dark:bg-lsc-brown/20 rounded-xl p-6 border border-lsc-border dark:border-lsc-700">
            <div className="flex flex-col md:flex-row gap-6">
              {ernieSighting.photo_url && (
                <img
                  src={ernieSighting.photo_url}
                  alt={t('aboutUs.ernieAlt')}
                  className="w-full md:w-48 h-48 object-cover rounded-lg"
                />
              )}
              <div className="flex-1">
                <h3 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
                  {t('aboutUs.spotted')}: {ernieSighting.location}
                </h3>
                <p className="text-lsc-dark dark:text-lsc-border mb-3">{ernieSighting.activity}</p>
                <div className="flex flex-wrap gap-4 text-sm text-lsc-dark/60 dark:text-lsc-cream/80">
                  <span>{t('aboutUs.reportedBy')}: {ernieSighting.reported_by}</span>
                  <span>•</span>
                  <span>{new Date(ernieSighting.spotted_at).toLocaleString()}</span>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700">
            <p className="text-lsc-dark/70 dark:text-lsc-cream/80">{t('aboutUs.noErnieSightings')}</p>
          </div>
        )}
      </section>

      {/* Staff Bios */}
      <section>
        <div className="flex items-center gap-2 mb-4">
          <Users className="w-6 h-6 text-lsc-orange dark:text-lsc-orange-light" />
          <h2 className="text-2xl font-semibold text-lsc-dark dark:text-lsc-cream">Meet Our Team</h2>
        </div>
        {staffLoading ? (
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700">
            <p className="text-lsc-dark/70 dark:text-lsc-cream/80">Loading staff bios...</p>
          </div>
        ) : staffBios && staffBios.length > 0 ? (
          <div className="grid md:grid-cols-2 gap-6">
            {staffBios.map((staff) => (
              <div
                key={staff.id}
                className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700"
              >
                <div className="flex gap-4">
                  {staff.photo_url ? (
                    <img
                      src={staff.photo_url}
                      alt={staff.staff_name}
                      className="w-20 h-20 rounded-full object-cover"
                    />
                  ) : (
                    <div className="w-20 h-20 rounded-full bg-lsc-cream dark:bg-lsc-brown flex items-center justify-center">
                      <Users className="w-10 h-10 text-lsc-dark/50 dark:text-lsc-cream/70" />
                    </div>
                  )}
                  <div className="flex-1">
                    <h3 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream">
                      {staff.staff_name}
                    </h3>
                    <p className="text-lsc-orange dark:text-lsc-orange-light text-sm mb-2">{staff.role}</p>
                    {staff.years_of_service !== null && (
                      <p className="text-xs text-lsc-dark/60 dark:text-lsc-cream/80">
                        {staff.years_of_service} years of service
                      </p>
                    )}
                  </div>
                </div>
                <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mt-4 text-sm leading-relaxed">{staff.bio}</p>
                {staff.fun_fact && (
                  <div className="mt-3 pt-3 border-t border-lsc-border dark:border-earth-700">
                    <p className="text-xs text-lsc-dark/60 dark:text-lsc-cream/80 italic flex items-center gap-1">
                      <Lightbulb className="w-3 h-3 text-yellow-500" aria-hidden="true" />
                      Fun fact: {staff.fun_fact}
                    </p>
                  </div>
                )}
                {staff.favorite_book && (
                  <div className="mt-2">
                    <p className="text-xs text-lsc-dark/60 dark:text-lsc-cream/80 flex items-center gap-1">
                      <BookOpen className="w-3 h-3 text-lsc-orange" aria-hidden="true" />
                      Favorite book: {staff.favorite_book}
                    </p>
                  </div>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700">
            <p className="text-lsc-dark/70 dark:text-lsc-cream/80">No staff bios available yet.</p>
          </div>
        )}
      </section>
    </div>
  )
}
