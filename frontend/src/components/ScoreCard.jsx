// ScoreCard.jsx — Summary card showing a model's key metrics.

import { Link } from 'react-router-dom'
import ContaminationBar from './ContaminationBar.jsx'

function ScoreCard({ result, onDelete }) {
  const { model, contamination_score, original_accuracy, paraphrased_accuracy, interpretation } = result

  const getScoreColor = () => {
    if (contamination_score < 10) return 'text-vb-green'
    if (contamination_score < 20) return 'text-vb-yellow'
    return 'text-vb-red'
  }

  const getBorderColor = () => {
    if (contamination_score < 10) return 'border-vb-green/20'
    if (contamination_score < 20) return 'border-vb-yellow/20'
    return 'border-vb-red/20'
  }

  const handleDelete = (e) => {
    e.preventDefault()
    e.stopPropagation()
    if (window.confirm(`Are you sure you want to delete results for ${model}?`)) {
      onDelete(model)
    }
  }

  return (
    <div className={`relative rounded-xl border ${getBorderColor()} bg-vb-card p-6 hover:bg-vb-card-hover transition-all duration-300 group`}>
      {/* Delete Button */}
      <button
        onClick={handleDelete}
        className="absolute top-3 right-3 w-6 h-6 flex items-center justify-center rounded-md text-vb-text-muted/0 group-hover:text-vb-red/60 hover:!text-vb-red hover:!bg-vb-red/10 transition-all duration-200 text-xs"
        title="Delete results"
      >
        ×
      </button>

      {/* Model Name */}
      <h3 className="font-mono text-sm text-vb-text-secondary mb-4 truncate pr-6">
        {model}
      </h3>

      {/* Contamination Score */}
      <div className="mb-4">
        <p className={`font-mono text-4xl font-bold ${getScoreColor()}`}>
          {contamination_score.toFixed(1)}%
        </p>
        <p className="text-xs text-vb-text-muted mt-1">Contamination Score</p>
      </div>

      {/* Progress Bar */}
      <div className="mb-4">
        <ContaminationBar score={contamination_score} showLabel={false} />
      </div>

      {/* Accuracy Stats */}
      <div className="flex justify-between text-xs mb-4">
        <div>
          <p className="text-vb-text-muted">Original</p>
          <p className="font-mono text-vb-blue font-semibold">{original_accuracy.toFixed(1)}%</p>
        </div>
        <div className="text-right">
          <p className="text-vb-text-muted">Paraphrased</p>
          <p className="font-mono text-vb-green font-semibold">{paraphrased_accuracy.toFixed(1)}%</p>
        </div>
      </div>

      {/* View Details */}
      <Link
        to={`/model/${encodeURIComponent(model)}`}
        className="block text-center text-xs text-vb-text-muted group-hover:text-vb-green transition-colors duration-200"
      >
        View Details →
      </Link>
    </div>
  )
}

export default ScoreCard
