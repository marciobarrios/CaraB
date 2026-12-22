import '@fontsource/shrikhand/latin.css'
import '@fontsource-variable/bricolage-grotesque'
import './style.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'

// Only Safari itself: other iPhone browsers have their own toolbars, and none of them sends "Version/".
if (/iPhone.*Version\/.*Safari\//.test(navigator.userAgent)) document.documentElement.classList.add('iphone-safari')

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
