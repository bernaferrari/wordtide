import { type RefObject, useLayoutEffect, useState } from 'react'

export type Size = { width: number; height: number }

export function useSize(element: RefObject<HTMLElement | null>) {
  const [size, setSize] = useState<Size>({ width: window.innerWidth, height: window.innerHeight })
  useLayoutEffect(() => {
    const watch = new ResizeObserver(([entry]) =>
      setSize({ width: entry.contentRect.width, height: entry.contentRect.height }),
    )
    watch.observe(element.current!)
    return () => watch.disconnect()
  }, [element])
  return size
}
