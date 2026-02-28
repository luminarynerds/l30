import { ImageOff } from 'lucide-react'
import { getCategoryColorClasses } from '@/pages/events/utils/eventCategoryColors'

export default function EventImagePlaceholder({ category }: { category: string | null }): React.ReactElement {
  const colorClasses = getCategoryColorClasses(category)
  return (
    <div className={`w-full h-full flex items-center justify-center ${colorClasses}`}>
      <ImageOff className="w-8 h-8 opacity-40" aria-hidden="true" />
    </div>
  )
}
