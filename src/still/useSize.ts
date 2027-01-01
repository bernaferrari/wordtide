import { type RefObject, useLayoutEffect, useState } from 'react'

export type Size = { width: number; height: number }

export function useSize(element: RefObject<HTMLElement | null>, layoutKey?: boolean) {
  const [size, setSize] = useState<Size>({ width: window.innerWidth, height: window.innerHeight })
  useLayoutEffect(() => {
    // The first pointer can arrive before the first observer delivery.
    const measure = ({ width, height }: Size) =>
      setSize(prev => (prev.width === width && prev.height === height ? prev : { width, height }))
    measure(element.current!.getBoundingClientRect())
    const watch = new ResizeObserver(([entry]) => measure(entry.contentRect))
    watch.observe(element.current!)
    return () => watch.disconnect()
  }, [element, layoutKey])
  return size
}
