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
const gallery =
  (!location.search && (!location.hash || location.hash.startsWith('#journey/'))) ||
  query.has('curiosities') ||
  query.has('garden')
const still = query.has('still')
const shores = query.has('shores')

createRoot(document.getElementById('root')!).render(
  <StrictMode>{gallery ? <Gallery /> : still ? <Still /> : shores ? <Shores /> : <App />}</StrictMode>,
)
