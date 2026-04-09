import { Outlet, Link, useLocation } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Settings } from 'lucide-react'
import { useState } from 'react'
import { ApiKeyModal } from './ApiKeyModal'

const NAV_ITEMS = [
  { path: '/', label: 'Home' },
  { path: '/nl2vis', label: 'NL \u2192 Chart' },
  { path: '/report-gen', label: 'Reports' },
  { path: '/pbi-export', label: 'PBIR Export' },
  { path: '/dashboard', label: 'SQL Dashboard' },
]

export function Layout() {
  const location = useLocation()
  const [showApiModal, setShowApiModal] = useState(false)

  return (
    <div className="min-h-screen flex flex-col">
      <nav className="sticky top-0 z-50 border-b border-border bg-bg-primary/95 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-6 h-12 flex items-center justify-between">
          <Link
            to="/"
            className="no-underline"
            style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '0.9375rem', letterSpacing: '-0.03em', color: 'var(--color-text-primary)' }}
          >
            dataforge<span style={{ color: 'var(--color-accent)' }}>.</span>
          </Link>

          <div className="flex items-center gap-0.5">
            {NAV_ITEMS.map(({ path, label }) => {
              const isActive = location.pathname === path
              return (
                <Link
                  key={path}
                  to={path}
                  className="relative px-3 py-1.5 text-xs no-underline transition-colors"
                  style={{
                    fontFamily: 'var(--font-display)',
                    fontWeight: isActive ? 600 : 400,
                    color: isActive ? 'var(--color-text-primary)' : 'var(--color-text-secondary)',
                  }}
                >
                  {isActive && (
                    <motion.div
                      layoutId="nav-active"
                      className="absolute inset-x-1 -bottom-[7px] h-[2px]"
                      style={{ background: 'var(--color-accent)' }}
                      transition={{ type: 'spring', stiffness: 500, damping: 35 }}
                    />
                  )}
                  {label}
                </Link>
              )
            })}
            <button
              onClick={() => setShowApiModal(true)}
              className="ml-3 p-1.5 rounded text-text-muted hover:text-text-primary transition-colors"
              title="API Key"
            >
              <Settings size={14} />
            </button>
          </div>
        </div>
      </nav>

      <main className="flex-1">
        <Outlet />
      </main>

      {showApiModal && <ApiKeyModal onClose={() => setShowApiModal(false)} />}
    </div>
  )
}
