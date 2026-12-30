import { useEffect, useRef } from 'react'

/** Open dialogs, topmost last: Escape must close only the one the player sees. */
const openDialogs: symbol[] = []

export const useDialogEscape = (onClose: () => void) => {
  const onCloseRef = useRef(onClose)
  useEffect(() => {
    onCloseRef.current = onClose
  }, [onClose])

  useEffect(() => {
    const id = Symbol('dialog')
    openDialogs.push(id)
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented || openDialogs.at(-1) !== id) return
      // Other dialogs listen to the same event; the topmost one has handled it.
      event.preventDefault()
      onCloseRef.current()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      openDialogs.splice(openDialogs.indexOf(id), 1)
    }
  }, [])
}
