import { ArrowLeft, Check, ChevronRight } from 'lucide-react'
import { library, book, portuguese } from './books'
import { t } from './books/copy'
import { ChapterArt } from './ChapterArt'

export function Collections({ back }: { back: () => void }) {
  return (
    <div className="collections">
      <button className="journal-toggle" onClick={back} autoFocus>
        <ArrowLeft />
        {t('Back')}
      </button>
      <h2 id="dialog-title">{t('Collections')}</h2>
      <div className="collection-list">
        <a className="collection" href={portuguese ? '?shores&lang=pt' : '?shores'}>
          <ChapterArt chapter={3} />
          <span>
            <small>{portuguese ? '8 cartas' : '8 letters'}</small>
            <strong>{portuguese ? 'Duas margens' : 'Two Shores'}</strong>
          </span>
          <ChevronRight />
        </a>
        {!portuguese && (
          <a className="collection" href="?still">
            <ChapterArt chapter={0} />
            <span>
              <small>12 postcards · New</small>
              <strong>Still Water</strong>
            </span>
            <ChevronRight />
          </a>
        )}
        <a className="collection" href={portuguese ? '?voyage&lang=pt' : '?voyage'}>
          <ChapterArt chapter={3} />
          <span>
            <small>{portuguese ? '480 fases · 60 enigmas' : '480 puzzles · 60 riddles'}</small>
            <strong>{portuguese ? 'Viagem' : 'Voyage'}</strong>
          </span>
          <ChevronRight />
        </a>
        <a className="collection" href={portuguese ? '?curiosities&lang=pt' : '?curiosities'}>
          <ChapterArt chapter={4} />
          <span>
            <small>{portuguese ? '5 jogos' : '40 puzzles'}</small>
            <strong>{portuguese ? 'Curiosidades' : 'Curiosities'}</strong>
          </span>
          <ChevronRight />
        </a>
        <a className="collection" href="?curiosities=36">
          <ChapterArt chapter={2} />
          <span>
            <small>5 puzzles · English</small>
            <strong>Homecoming</strong>
          </span>
          <ChevronRight />
        </a>
        <a className="collection" href="?garden">
          <ChapterArt chapter={1} />
          <span>
            <small>Daily puzzles</small>
            <strong>Daily garden</strong>
          </span>
          <ChevronRight />
        </a>
        {library.map(item => {
          const active = item.id === (book?.id ?? '')
          const chapter = 'chapters' in item ? item.chapters[0] : undefined
          return (
            <a
              key={item.id}
              className="collection"
              href={item.id ? '?book=' + item.id : '?classic'}
              lang={item.language}
              aria-current={active ? 'page' : undefined}
              onClick={e => {
                if (active) {
                  e.preventDefault()
                  back()
                }
              }}>
              <ChapterArt chapter={chapter?.art ?? 0} subject={chapter?.subject} />
              <span>
                <small>
                  {item.language === 'pt-BR' ? 'Português' : 'English'} · {item.category}
                </small>
                <strong>{item.title}</strong>
              </span>
              {active ? <Check /> : <ChevronRight />}
            </a>
          )
        })}
      </div>
    </div>
  )
}
