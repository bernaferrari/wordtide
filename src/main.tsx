import { spring } from './spring'
import { Gallery } from './gallery/Gallery'
import { voyage, inPortuguese } from './voyage'
import { book } from './books'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import { Still } from './still/Still'
import './styles.css'
import './board.css'
import './dialogs.css'
import './library.css'
import './variations.css'
import './studio.css'
import { Shores } from './shores/Shores'

document.documentElement.style.setProperty('--spring', spring)
if (voyage) {
  document.documentElement.lang = inPortuguese ? 'pt-BR' : 'en'
  document.title = (inPortuguese ? 'Viagem' : 'Voyage') + ' · Wordtide'
}
if (book) {
  document.documentElement.lang = book.language
  document.title = book.title + ' · Wordtide'
}

const query = new URLSearchParams(window.location.search)
const gallery = ['glass', 'curiosities', 'garden'].some(k => query.has(k))
const still = query.has('still')
function opening() {
  if (query.has('shores')) return true
  if (location.search || location.hash) return false
  try {
    return !localStorage.getItem('wordtide.progress.1') || localStorage.getItem('wordtide.opening') === 'shores'
  } catch {
    return true
  }
}
const shores = opening()
try {
  if (shores || query.has('classic')) localStorage.setItem('wordtide.opening', shores ? 'shores' : 'classic')
} catch {
  /* URL navigation also works without storage. */
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>{gallery ? <Gallery /> : still ? <Still /> : shores ? <Shores /> : <App />}</StrictMode>,
)
