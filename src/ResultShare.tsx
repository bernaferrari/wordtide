import { t } from './books/copy'
import { useEffect, useState } from 'react'
import { Check, Copy, Download, Share2 } from 'lucide-react'
import { PreferenceSwitch } from './Dialogs'
import { keyOf } from './game/movement'
import { cells } from './game/rules'
import type { Level, Placement } from './game/types'
import { weekdays } from './game/daily'
import './result-share.css'

type Props = { level: Level; board: Placement[]; day?: number }

// Render just the game artwork, never the whole display. The export stays
// sharp on small phones and includes the actual solution the player made.
async function resultPNG({ level, board, day }: Props, letters: boolean) {
  const canvas = document.createElement('canvas')
  canvas.width = 1080
  canvas.height = 1350
  const ctx = canvas.getContext('2d')!
  const sky = document.querySelector<HTMLElement>('.victory-sky')!
  const styles = getComputedStyle(sky)
  const color = (name: string) => styles.getPropertyValue('--' + name).trim()
  const background = ctx.createLinearGradient(0, 0, 0, 1350)
  background.addColorStop(0, color('night'))
  background.addColorStop(0.55, color('deep'))
  background.addColorStop(0.73, color('night'))
  background.addColorStop(1, color('haze'))
  ctx.fillStyle = background
  ctx.fillRect(0, 0, 1080, 1350)

  // The built-in sky layers are self-contained SVG. Resolve their
  // inherited colors before loading them as local images for the canvas.
  function layer(name: string, width: number, height: number) {
    const svg = sky.querySelector<SVGSVGElement>('.' + name)!.cloneNode(true) as SVGSVGElement
    svg.setAttribute('width', String(width))
    svg.setAttribute('height', String(height))
    for (const key of ['ray', 'dawn', 'deep']) svg.style.setProperty('--' + key, color(key))
    const image = new Image()
    image.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(svg))
    return image
  }
  const aurora = layer('aurora', 1250, 510)
  const stars = layer('starlight', 540, 675)
  const inlet = layer('inlet', 3600, 390)
  const logo = document.querySelector<HTMLImageElement>('.brand img')!
  await Promise.all([document.fonts.ready, logo.decode(), aurora.decode(), stars.decode(), inlet.decode()])
  ctx.drawImage(aurora, -85, -36)
  ctx.drawImage(stars, 0, 0, 1080, 1350)
  ctx.drawImage(inlet, -1260, 960)
  ctx.fillStyle = '#fff'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.drawImage(logo, 368, 77, 56, 56)
  ctx.font = '500 33px Outfit'
  ctx.letterSpacing = '8px'
  ctx.fillText('WORDTIDE', 583, 107)
  ctx.font = '400 53px Outfit'
  ctx.letterSpacing = '1px'
  const title = level.custom && !letters ? 'A puzzle for you' : level.title
  ctx.fillText(day === undefined ? title : weekdays[day % 7] + ' · ' + title, 540, 217, 960)
  ctx.letterSpacing = '0px'

  const strips = board.map((p, i) => cells(level.words[i], p))
  const all = strips.flat()
  const xs = all.map(p => p.x),
    ys = all.map(p => p.y)
  const left = Math.min(...xs),
    top = Math.min(...ys)
  const width = Math.max(...xs) - left + 1,
    height = Math.max(...ys) - top + 1
  const size = Math.min(148, 910 / width, 695 / height)
  ctx.translate(540 - size * (left + (width - 1) / 2), 659 - size * (top + (height - 1) / 2))
  ctx.scale(size, size)
  const pieces = document.querySelectorAll<HTMLElement>('.board .word')
  const tiles = new Map<number, { x: number; y: number; letter: string; crossed: boolean }>()
  // Color by position when the answer is hidden, so alternate readings
  // of the same outline give identical pictures.
  const order = board
    .map((p, i) => ({ p, i }))
    .sort((a, b) => a.p.y - b.p.y || a.p.x - b.p.x || Number(a.p.vertical) - Number(b.p.vertical))
  order.forEach(({ i }, n) => {
    const paint = getComputedStyle(pieces[letters ? i : n])
    const path = strips[i]
    const start = path[0],
      end = path[path.length - 1]
    const gradient = ctx.createLinearGradient(start.x - 0.4, start.y - 0.4, end.x + 0.4, end.y + 0.4)
    gradient.addColorStop(0, paint.getPropertyValue('--start'))
    gradient.addColorStop(1, paint.getPropertyValue('--end'))
    ctx.lineWidth = 0.82
    ctx.lineCap = 'round'
    ctx.strokeStyle = gradient
    ctx.beginPath()
    ctx.moveTo(start.x, start.y)
    ctx.lineTo(end.x, end.y)
    ctx.stroke()
    path.forEach(({ x, y }, j) => {
      const key = keyOf({ x, y })
      tiles.set(key, { x, y, letter: level.words[i][j], crossed: tiles.has(key) })
    })
  })
  ctx.font = '500 48px Outfit'
  ctx.scale(0.01, 0.01)
  for (const { x, y, letter, crossed } of tiles.values()) {
    if (crossed || !letters) {
      ctx.fillStyle = crossed ? 'white' : '#ffffffa6'
      ctx.beginPath()
      ctx.arc(x * 100, y * 100, crossed ? 41 : 6, 0, 2 * Math.PI)
      ctx.fill()
    }
    if (letters) {
      ctx.fillStyle = crossed ? '#21183f' : 'white'
      ctx.fillText(letter, x * 100, y * 100 + 3)
    }
  }
  return new Promise<File>((resolve, reject) =>
    canvas.toBlob(
      blob =>
        blob ? resolve(new File([blob], 'Wordtide.png', { type: 'image/png' })) : reject(new Error('PNG unavailable')),
      'image/png',
    ),
  )
}

export function ResultShare({ level, board, day }: Props) {
  const [letters, setLetters] = useState(day === undefined && !level.custom)
  const [picture, setPicture] = useState<{ url: string; file: File }>()
  const [notice, setNotice] = useState('')
  const [copied, setCopied] = useState(false)
  useEffect(() => {
    let active = true
    let url: string | undefined
    resultPNG({ level, board, day }, letters)
      .then(file => {
        if (!active) return
        url = URL.createObjectURL(file)
        setPicture({ url, file })
      })
      .catch(() => {
        if (active) setNotice(t('Couldn’t prepare the image. Close and try again.'))
      })
    return () => {
      active = false
      if (url) URL.revokeObjectURL(url)
    }
  }, [level, board, day, letters])
  const native = picture && typeof navigator.share === 'function' && navigator.canShare?.({ files: [picture.file] })
  async function share() {
    if (!picture) return
    try {
      await navigator.share({ files: [picture.file], title: 'Wordtide' })
    } catch (error) {
      if ((error as Error).name !== 'AbortError') setNotice(t('Sharing is unavailable. Save the image instead.'))
    }
  }
  async function copy() {
    if (!picture) return
    try {
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': picture.file })])
      setCopied(true)
    } catch {
      setNotice(t('Couldn’t copy. Save the image instead.'))
    }
  }
  const save = (
    <a className={native ? 'save-picture' : 'primary'} href={picture?.url} download="Wordtide.png">
      <Download size={18} />
      {t('Save image')}
    </a>
  )
  return (
    <>
      <h2 id="share-title">{t('Share result')}</h2>
      <div className="picture-preview">
        {picture && (
          <img
            src={picture.url}
            alt={letters ? t('Solved crossword with letters') : t('Wordtide crossword with hidden letters')}
          />
        )}
      </div>
      <div className="picture-options">
        <PreferenceSwitch
          label={t('Show letters')}
          detail={letters ? t('The solution is visible.') : t('The solution is hidden.')}
          value={letters}
          onChange={() => {
            setPicture(undefined)
            setCopied(false)
            setNotice('')
            setLetters(!letters)
          }}
        />
        {picture &&
          (native ? (
            <button className="primary" onClick={share}>
              <Share2 size={18} />
              {t('Share image')}
            </button>
          ) : (
            save
          ))}
        {picture &&
          (native
            ? save
            : typeof ClipboardItem !== 'undefined' &&
              typeof navigator.clipboard?.write === 'function' && (
                <button className="save-picture" onClick={copy}>
                  {copied ? <Check size={18} /> : <Copy size={18} />}
                  {copied ? t('Copied') : t('Copy image')}
                </button>
              ))}
        {notice && <p role="alert">{notice}</p>}
      </div>
    </>
  )
}
