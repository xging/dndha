import { useEffect, type RefObject } from 'react'

export const useClickOutside = (
  ref: RefObject<HTMLElement | null>,
  enabled: boolean,
  onOutsideClick: () => void,
): void => {
  useEffect(() => {
    if (!enabled) return

    const handlePointerDown = (event: PointerEvent) => {
      const container = ref.current
      if (!container) return
      if (event.target instanceof Node && !container.contains(event.target)) {
        onOutsideClick()
      }
    }

    document.addEventListener('pointerdown', handlePointerDown)
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
    }
  }, [ref, enabled, onOutsideClick])
}
