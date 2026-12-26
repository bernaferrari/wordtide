import { book } from './books'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import './styles.css'
import './board.css'
import './dialogs.css'
import './library.css'
import './variations.css'
import './studio.css'

if (book) {
  document.documentElement.lang = book.language
  document.title = book.title + ' · Wordtide'
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
