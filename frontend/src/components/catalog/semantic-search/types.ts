export type SearchMode = 'hybrid' | 'semantic' | 'cross-collection' | 'hidden-gems' | 'similar-authors'

export interface SearchModeConfig {
  id: SearchMode
  label: string
  description: string
  icon: React.ElementType
  color: string
  activeColor: string
}
