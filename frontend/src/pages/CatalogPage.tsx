import { CatalogPageContent } from './catalog/components'
import { usePageTitle } from '@/hooks/usePageTitle'

export default function CatalogPage(): React.ReactElement {
  usePageTitle('Browse the Catalog')
  return <CatalogPageContent />
}
