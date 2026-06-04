// Navbar.jsx — Top navigation bar shown on all pages.

import { Link, useLocation } from 'react-router-dom'

function Navbar() {
  const location = useLocation()

  const isActive = (path) => {
    if (path === '/') return location.pathname === '/'
    return location.pathname.startsWith(path)
  }

  return (
    <nav className="sticky top-0 z-50 bg-vb-bg/80 backdrop-blur-xl border-b border-vb-border">
      <div className="max-w-7xl mx-auto px-8 py-4 flex items-center justify-between">
        {/* Logo */}
        <Link to="/" className="flex flex-col">
          <span className="font-mono text-xl font-bold text-vb-text tracking-tight">
            Veri<span className="text-vb-green">Bench</span>
          </span>
          <span className="text-[10px] text-vb-text-muted tracking-widest uppercase mt-0.5">
            LLM Benchmark Contamination Detector
          </span>
        </Link>

        {/* Navigation Links */}
        <div className="flex items-center gap-1">
          <Link
            to="/"
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
              isActive('/')
                ? 'bg-vb-card text-vb-green'
                : 'text-vb-text-secondary hover:text-vb-text hover:bg-vb-card/50'
            }`}
          >
            Dashboard
          </Link>
        </div>
      </div>
    </nav>
  )
}

export default Navbar
