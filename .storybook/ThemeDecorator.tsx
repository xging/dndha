import { useEffect, type ReactNode } from 'react'
import { ThemeProvider } from '../src/shared/theme/ThemeProvider'
import { useTheme } from '../src/shared/theme/ThemeContext'

const ThemeSelection = ({ id, children }: { id: string; children: ReactNode }) => {
  const context = useTheme()
  const setTheme = context?.setTheme
  useEffect(() => {
    if (id !== 'saved') setTheme?.(id)
  }, [id, setTheme])
  return children
}

export const ThemeDecorator = ({ id, children }: { id: string; children: ReactNode }) => (
  <ThemeProvider>
    <ThemeSelection id={id}>{children}</ThemeSelection>
  </ThemeProvider>
)
