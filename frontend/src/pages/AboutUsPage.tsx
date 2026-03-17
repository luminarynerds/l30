import { useQuery } from '@tanstack/react-query'
import { Users, Coffee, Cat, Lightbulb, BookOpen } from 'lucide-react'
import { getStaffBios, getLatestErnieSighting, getCurrentCookie } from '../api/api'
import { useTranslation } from '../i18n/I18nContext'
import {
  InfoCardSkeleton,
  ErnieSightingSkeleton,
  StaffBioSkeletonGrid,
} from '../components/skeletons'
import { usePageTitle } from '@/hooks/usePageTitle'

export default function AboutUsPage() {
  usePageTitle('About Us')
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
        <h1 className="text-3xl font-bold text-brand-dark dark:text-brand-cream mb-2">
          {t('aboutUs.pageTitle')}
        </h1>
        <p className="text-brand-dark/70 dark:text-brand-cream/80">
          {t('aboutUs.pageSubtitle')}
        </p>
      </div>

      {/* Cookie of the Week */}
      <section className="mb-12">
        <div className="flex items-center gap-2 mb-4">
          <Coffee className="w-6 h-6 text-brand-accent dark:text-brand-accent-light" />
          <h2 className="text-2xl font-semibold text-brand-dark dark:text-brand-cream">
            {t('aboutUs.cookieOfWeek')}
          </h2>
        </div>
        {cookieLoading ? (
          <InfoCardSkeleton />
        ) : cookie ? (
          <div className="bg-brand-cream dark:bg-brand-dark/20 rounded-xl p-6 border border-earth-200 dark:border-earth-700">
            <h3 className="text-xl font-semibold text-brand-dark dark:text-brand-cream mb-2">
              {cookie.flavor}
            </h3>
            {cookie.description && (
              <p className="text-brand-dark/70 dark:text-brand-cream/80 mb-3">{cookie.description}</p>
            )}
            <div className="flex flex-wrap gap-4 text-sm text-brand-dark/70 dark:text-brand-cream/80">
              <span>{t('aboutUs.available')}: {new Date(cookie.next_friday).toLocaleDateString()}</span>
              <span>•</span>
              <span>{t('aboutUs.setBy')}: {cookie.set_by}</span>
              {cookie.is_classic_recipe && (
                <>
                  <span>•</span>
                  <span className="text-brand-accent dark:text-brand-accent-light font-medium">{t('aboutUs.classicRecipe')}</span>
                </>
              )}
            </div>
            {cookie.recipe_url && (
              <a
                href={cookie.recipe_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-block mt-4 text-brand-accent dark:text-brand-accent-light hover:text-brand-accent800 dark:hover:text-brand-accent300 underline text-sm"
              >
                {t('aboutUs.viewRecipe')} →
              </a>
            )}
          </div>
        ) : (
          <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-6 border border-brand-border dark:border-earth-700">
            <p className="text-brand-dark/70 dark:text-brand-cream/80">{t('aboutUs.noCookieSet')}</p>
          </div>
        )}
      </section>

      {/* Ernie Sighting */}
      <section className="mb-12">
        <div className="flex items-center gap-2 mb-4">
          <Cat className="w-6 h-6 text-brand-accent dark:text-brand-accent-light" />
          <h2 className="text-2xl font-semibold text-brand-dark dark:text-brand-cream">
            {t('aboutUs.latestErnieSighting')}
          </h2>
        </div>
        {ernieLoading ? (
          <ErnieSightingSkeleton />
        ) : ernieSighting ? (
          <div className="bg-brand-cream dark:bg-brand-surface/20 rounded-xl p-6 border border-brand-border dark:border-earth-700">
            <div className="flex flex-col md:flex-row gap-6">
              {ernieSighting.photo_url && (
                <img
                  src={ernieSighting.photo_url}
                  alt={t('aboutUs.ernieAlt')}
                  className="w-full md:w-48 h-48 object-cover rounded-lg"
                />
              )}
              <div className="flex-1">
                <h3 className="text-lg font-semibold text-brand-dark dark:text-brand-cream mb-2">
                  {t('aboutUs.spotted')}: {ernieSighting.location}
                </h3>
                <p className="text-brand-dark dark:text-earth-300 mb-3">{ernieSighting.activity}</p>
                <div className="flex flex-wrap gap-4 text-sm text-brand-dark/70 dark:text-brand-cream/80">
                  <span>{t('aboutUs.reportedBy')}: {ernieSighting.reported_by}</span>
                  <span>•</span>
                  <span>{new Date(ernieSighting.spotted_at).toLocaleString()}</span>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-6 border border-brand-border dark:border-earth-700">
            <p className="text-brand-dark/70 dark:text-brand-cream/80">{t('aboutUs.noErnieSightings')}</p>
          </div>
        )}
      </section>

      {/* Staff Bios */}
      <section>
        <div className="flex items-center gap-2 mb-4">
          <Users className="w-6 h-6 text-brand-accent dark:text-brand-accent-light" />
          <h2 className="text-2xl font-semibold text-brand-dark dark:text-brand-cream">Meet Our Team</h2>
        </div>
        {staffLoading ? (
          <StaffBioSkeletonGrid count={4} />
        ) : staffBios && staffBios.length > 0 ? (
          <div className="grid md:grid-cols-2 gap-6">
            {staffBios.map((staff) => (
              <div
                key={staff.id}
                className="bg-brand-white dark:bg-earth-800 rounded-xl p-6 border border-brand-border dark:border-earth-700"
              >
                <div className="flex gap-4">
                  {staff.photo_url ? (
                    <img
                      src={staff.photo_url}
                      alt={staff.staff_name}
                      className="w-20 h-20 rounded-full object-cover"
                    />
                  ) : (
                    <div className="w-20 h-20 rounded-full bg-brand-cream dark:bg-brand-surface flex items-center justify-center">
                      <Users className="w-10 h-10 text-brand-dark/70 dark:text-brand-cream/70" />
                    </div>
                  )}
                  <div className="flex-1">
                    <h3 className="text-lg font-semibold text-brand-dark dark:text-brand-cream">
                      {staff.staff_name}
                    </h3>
                    <p className="text-brand-accent dark:text-brand-accent-light text-sm mb-2">{staff.role}</p>
                    {staff.years_of_service !== null && (
                      <p className="text-xs text-brand-dark/70 dark:text-brand-cream/80">
                        {staff.years_of_service} years of service
                      </p>
                    )}
                  </div>
                </div>
                <p className="text-brand-dark/70 dark:text-brand-cream/80 mt-4 text-sm leading-relaxed">{staff.bio}</p>
                {staff.fun_fact && (
                  <div className="mt-3 pt-3 border-t border-brand-border dark:border-earth-700">
                    <p className="text-xs text-brand-dark/70 dark:text-brand-cream/80 italic flex items-center gap-1">
                      <Lightbulb className="w-3 h-3 text-yellow-500" aria-hidden="true" />
                      Fun fact: {staff.fun_fact}
                    </p>
                  </div>
                )}
                {staff.favorite_book && (
                  <div className="mt-2">
                    <p className="text-xs text-brand-dark/70 dark:text-brand-cream/80 flex items-center gap-1">
                      <BookOpen className="w-3 h-3 text-brand-accent" aria-hidden="true" />
                      Favorite book: {staff.favorite_book}
                    </p>
                  </div>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-6 border border-brand-border dark:border-earth-700">
            <p className="text-brand-dark/70 dark:text-brand-cream/80">{t('aboutUs.noStaffBiosAvailableYet')}</p>
          </div>
        )}
      </section>
    </div>
  )
}
