// ContaminationBar.jsx — Reusable colored progress bar showing contamination score.

import { useState, useEffect } from 'react'

function ContaminationBar({ score, showLabel = true }) {
  const [width, setWidth] = useState(0)

  // Animate the bar fill on mount
  useEffect(() => {
    const timer = setTimeout(() => {
      setWidth(Math.min(score, 100))
    }, 100)
    return () => clearTimeout(timer)
  }, [score])

  // Determine color based on score
  const getColor = () => {
    if (score < 10) return 'bg-vb-green'
    if (score < 20) return 'bg-vb-yellow'
    return 'bg-vb-red'
  }

  const getTextColor = () => {
    if (score < 10) return 'text-vb-green'
    if (score < 20) return 'text-vb-yellow'
    return 'text-vb-red'
  }

  return (
    <div className="flex items-center gap-3 w-full">
      <div className="flex-1 h-2.5 bg-vb-bg rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full ${getColor()} transition-all duration-1000 ease-out`}
          style={{ width: `${width}%` }}
        />
      </div>
      {showLabel && (
        <span className={`font-mono text-sm font-bold min-w-[48px] text-right ${getTextColor()}`}>
          {score.toFixed(1)}%
        </span>
      )}
    </div>
  )
}

export default ContaminationBar
