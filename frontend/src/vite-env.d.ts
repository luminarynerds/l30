/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_DYSLEXIC_FONT_CDN_URL?: string
  readonly VITE_API_URL?: string
  readonly VITE_THEME?: 'lsc'
  // Add other env variables here as needed
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
