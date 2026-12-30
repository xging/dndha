import type { ReactNode } from 'react'

type AppLayoutProps = {
  children: ReactNode
}

export const AppLayout = ({ children }: AppLayoutProps) => {
  return (
    <div className="app-shell">
      <header className="app-header">
        <a className="brand" href="/" aria-label="DND Dashboard — главная">
          <span className="brand-mark" aria-hidden="true">
            D
          </span>
          <span>DND Dashboard</span>
        </a>
        <span className="header-caption">Панель приключений</span>
      </header>
      <main className="app-main">{children}</main>
    </div>
  )
};
