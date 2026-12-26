import { useEffect, useRef, useState } from 'react'
import { Check, Link2, Share2, X } from 'lucide-react'
import { puzzleHash } from './game/share'
import type { Draft } from './game/composer'
import { playSound } from './audio'

// A hosted build shares its own address, including a deployment subpath.
// Optional canonical URL for the standalone game, previews, or custom domains.
function gameAddress() {
  const address = import.meta.env.VITE_PUBLIC_GAME_URL || window.location.href
  try {
    const base = new URL(address)
    if (!['http:', 'https:'].includes(base.protocol)) return
    return base.origin + base.pathname
  } catch {
    return
  }
}
const base = gameAddress()
export const canLink = !!base
const local = base && /^(localhost|127\.\d+\.\d+\.\d+|0\.0\.0\.0|\[::1\])$/.test(new URL(base).hostname)
const nativeShare = !local && typeof navigator.share === 'function' && window.matchMedia('(pointer: coarse)').matches

export function SharePuzzle({ draft, disabled, label }: { draft: Draft; disabled?: boolean; label?: string }) {
  return <ShareLink suffix={puzzleHash(draft)} disabled={disabled} label={label} />
}

export function ShareLink({
  suffix,
  disabled,
  label,
  invitation,
}: {
  suffix: string
  disabled?: boolean
  label?: string
  invitation?: string
}) {
  const manual = useRef<HTMLDialogElement>(null)
  const [copied, setCopied] = useState('')
  useEffect(() => {
    if (!copied) return
    const timer = window.setTimeout(() => setCopied(''), 2600)
    return () => window.clearTimeout(timer)
  }, [copied])
  if (!base) return null
  const action = nativeShare ? (suffix.startsWith('?daily=') ? 'Share link' : 'Share') : 'Copy link'
  const url = base + suffix
  const done = copied === url
  async function share() {
    if (nativeShare) {
      try {
        await navigator.share({ title: 'Wordtide', url, ...(invitation && { text: invitation }) })
        return
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return
      }
    }
    try {
      await navigator.clipboard.writeText(url)
      playSound('tap')
      setCopied(url)
    } catch {
      manual.current?.showModal()
      manual.current?.querySelector('input')?.select()
    }
  }
  return (
    <>
      <button
        type="button"
        disabled={disabled}
        aria-label={label ? action + ' for ' + label : action}
        title={action}
        onClick={share}>
        {done ? <Check /> : nativeShare ? <Share2 /> : <Link2 />}
        {!label && (done ? 'Copied' : action)}
      </button>
      {done && (
        <span key={url} role="status" className="copy-toast">
          {local ? 'Link copied for this device only.' : 'Link copied. Anyone with it can play.'}
        </span>
      )}
      <dialog onCancel={e => e.stopPropagation()} className="manual-link" ref={manual} aria-label="Copy puzzle link">
        <button aria-label="Close link" onClick={() => manual.current?.close()}>
          <X />
        </button>
        <label>
          Copy puzzle link
          <input readOnly aria-label="Puzzle link" value={url} onClick={e => e.currentTarget.select()} />
        </label>
        <p>
          {local
            ? 'Local preview. This address only works on this device.'
            : 'Select the link and copy it to share this puzzle.'}
        </p>
      </dialog>
    </>
  )
}
