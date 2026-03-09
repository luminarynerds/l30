import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './index.css'

// Theme CSS - load LSC theme
const theme = import.meta.env.VITE_THEME || 'lsc'
if (theme === 'lsc') {
  import('./styles/theme-lsc.css')
}

// Set data-theme attribute for CSS selectors
document.documentElement.setAttribute('data-theme', theme)

const root = document.getElementById('root')

if (!root) {
  throw new Error('Root element not found')
}

ReactDOM.createRoot(root).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
