import { useEffect, type RefObject } from 'react'

type ModalFocusOptions<
  TContainer extends HTMLElement,
  TInitialFocus extends HTMLElement,
  TFallback extends HTMLElement,
> = {
  isOpen: boolean
  containerRef: RefObject<TContainer | null>
  initialFocusRef: RefObject<TInitialFocus | null>
  fallbackFocusRef: RefObject<TFallback | null>
  onClose: () => void
}

export const useModalFocus = <
  TContainer extends HTMLElement,
  TInitialFocus extends HTMLElement,
  TFallback extends HTMLElement,>({
  isOpen,
  containerRef,
  initialFocusRef,
  fallbackFocusRef,
  onClose,
}: ModalFocusOptions<TContainer, TInitialFocus, TFallback>) => {
  useEffect(() => {
    if (!isOpen) return
    const container = containerRef.current
    if (!container) return

    const previouslyFocused =
      document.activeElement instanceof HTMLElement ? document.activeElement : null
    const fallbackFocus = fallbackFocusRef.current
    initialFocusRef.current?.focus()

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onClose()
        return
      }

      if (event.key !== 'Tab') return

      const focusableElements = Array.from(
        container.querySelectorAll<HTMLElement>(
          'a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])',
        ),
      )
      const first = focusableElements[0]
      const last = focusableElements[focusableElements.length - 1]

      if (!first || !last) {
        event.preventDefault()
        container.focus()
      } else if (
        event.shiftKey
        && (document.activeElement === first || !container.contains(document.activeElement))
      ) {
        event.preventDefault()
        last.focus()
      } else if (
        !event.shiftKey
        && (document.activeElement === last || !container.contains(document.activeElement))
      ) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      const focusTarget = previouslyFocused?.isConnected && previouslyFocused !== document.body
        ? previouslyFocused
        : fallbackFocus
      focusTarget?.focus()
    }
  }, [containerRef, fallbackFocusRef, initialFocusRef, isOpen, onClose])
}
