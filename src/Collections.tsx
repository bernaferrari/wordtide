import { ArrowLeft, Check, ChevronRight } from 'lucide-react'
import { library, book } from './books'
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
        {library.map(item => {
          const active = item.id === (book?.id ?? '')
          const chapter = 'chapters' in item ? item.chapters[0] : undefined
          return (
            <a
              key={item.id}
              className="collection"
              href={item.id ? '?book=' + item.id : window.location.pathname}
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
