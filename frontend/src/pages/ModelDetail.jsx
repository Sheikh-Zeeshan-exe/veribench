// ModelDetail.jsx — Deep dive into one model's results with question-by-question breakdown.

import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import axios from 'axios'
import ContaminationBar from '../components/ContaminationBar.jsx'
import QuestionCard from '../components/QuestionCard.jsx'

const API_URL = 'http://localhost:8000'

function ModelDetail() {
  const { modelName } = useParams()
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [filter, setFilter] = useState('all')

  useEffect(() => {
    fetchModelResults()
  }, [modelName])

  const fetchModelResults = async () => {
    setLoading(true)
    setError(null)
    try {
      const response = await axios.get(`${API_URL}/results/${encodeURIComponent(modelName)}`)
      if (response.data.error) {
        setError(response.data.error)
      } else {
        setResult(response.data)
      }
    } catch (err) {
      setError('Could not connect to backend. Is the server running?')
    } finally {
      setLoading(false)
    }
  }

  // Filter details based on selected filter
  const getFilteredDetails = () => {
    if (!result || !result.details) return []
    switch (filter) {
      case 'correct-wrong':
        return result.details.filter(d => d.original_correct && !d.paraphrased_correct)
      case 'correct-correct':
        return result.details.filter(d => d.original_correct && d.paraphrased_correct)
      case 'wrong-wrong':
        return result.details.filter(d => !d.original_correct && !d.paraphrased_correct)
      default:
        return result.details
    }
  }

  // Calculate insights
  const getInsights = () => {
    if (!result || !result.details) return []
    const details = result.details
    const total = details.length

    const correctToWrong = details.filter(d => d.original_correct && !d.paraphrased_correct).length
    const avgSimilarity = details.reduce((sum, d) => sum + d.similarity_score, 0) / total

    const insights = []
    insights.push(`Model answered ${result.original_accuracy.toFixed(1)}% of questions correctly on first attempt.`)

    if (correctToWrong > 0) {
      insights.push(`${correctToWrong} question${correctToWrong > 1 ? 's were' : ' was'} answered correctly originally but failed when rewritten — indicating possible memorisation.`)
    } else {
      insights.push('No questions showed the classic contamination pattern (correct → wrong). Good sign!')
    }

    insights.push(`Average paraphrase similarity score: ${avgSimilarity.toFixed(3)}`)

    return insights
  }

  // Loading state
  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="w-8 h-8 border-2 border-vb-green border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-vb-text-secondary text-sm">Loading model details...</p>
        </div>
      </div>
    )
  }

  // Error state
  if (error) {
    return (
      <div className="max-w-7xl mx-auto px-8 py-8">
        <div className="rounded-xl border border-vb-red/30 bg-vb-red/5 p-8 text-center">
          <p className="text-vb-red text-lg mb-2">⚠️ Error</p>
          <p className="text-vb-text-secondary text-sm mb-4">{error}</p>
          <div className="flex gap-3 justify-center">
            <button
              onClick={fetchModelResults}
              className="bg-vb-red/20 hover:bg-vb-red/30 text-vb-red px-6 py-2 rounded-lg text-sm transition-colors"
            >
              Retry
            </button>
            <Link
              to="/"
              className="bg-vb-card hover:bg-vb-card-hover text-vb-text-secondary px-6 py-2 rounded-lg text-sm transition-colors"
            >
              Back to Dashboard
            </Link>
          </div>
        </div>
      </div>
    )
  }

  if (!result) return null

  const filteredDetails = getFilteredDetails()
  const insights = getInsights()
  const filters = [
    { key: 'all', label: 'All' },
    { key: 'correct-wrong', label: 'Correct → Wrong' },
    { key: 'correct-correct', label: 'Correct → Correct' },
    { key: 'wrong-wrong', label: 'Wrong → Wrong' },
  ]

  const getScoreColor = (score) => {
    if (score < 10) return 'text-vb-green'
    if (score < 20) return 'text-vb-yellow'
    return 'text-vb-red'
  }

  return (
    <div className="max-w-7xl mx-auto px-8 py-8">
      {/* Back Link */}
      <Link to="/" className="text-vb-text-muted hover:text-vb-text text-sm mb-6 inline-block transition-colors">
        ← Back to Dashboard
      </Link>

      {/* SECTION 1 — Model Stats Header */}
      <div className="rounded-xl border border-vb-border bg-vb-card p-8 mb-10">
        <h1 className="font-mono text-2xl font-bold text-vb-text mb-6">{result.model}</h1>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
          {/* Original Accuracy */}
          <div className="p-5 rounded-lg bg-vb-bg text-center">
            <p className="text-xs text-vb-text-muted uppercase tracking-wider mb-2">Original Accuracy</p>
            <p className="font-mono text-3xl font-bold text-vb-blue">{result.original_accuracy.toFixed(1)}%</p>
          </div>

          {/* Paraphrased Accuracy */}
          <div className="p-5 rounded-lg bg-vb-bg text-center">
            <p className="text-xs text-vb-text-muted uppercase tracking-wider mb-2">Paraphrased Accuracy</p>
            <p className="font-mono text-3xl font-bold text-vb-green">{result.paraphrased_accuracy.toFixed(1)}%</p>
          </div>

          {/* Contamination Score */}
          <div className="p-5 rounded-lg bg-vb-bg text-center">
            <p className="text-xs text-vb-text-muted uppercase tracking-wider mb-2">Contamination Score</p>
            <p className={`font-mono text-3xl font-bold ${getScoreColor(result.contamination_score)}`}>
              {result.contamination_score.toFixed(1)}%
            </p>
          </div>
        </div>

        {/* Interpretation */}
        <div className="flex items-center gap-3">
          <ContaminationBar score={result.contamination_score} />
          <span className="text-sm text-vb-text-secondary whitespace-nowrap">{result.interpretation}</span>
        </div>

        {/* Meta Info */}
        <div className="flex gap-6 mt-4 text-xs text-vb-text-muted">
          <span>Dataset: {result.dataset}</span>
          <span>Processed: {result.total_processed}</span>
          <span>Skipped: {result.total_skipped}</span>
        </div>
      </div>

      {/* SECTION 2 — Question Breakdown */}
      <div className="mb-10">
        <div className="flex items-center justify-between mb-6">
          <h2 className="font-heading text-lg font-semibold text-vb-text">
            Question Breakdown
          </h2>
          <div className="flex gap-1">
            {filters.map((f) => (
              <button
                key={f.key}
                onClick={() => setFilter(f.key)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-200 ${
                  filter === f.key
                    ? 'bg-vb-green/10 text-vb-green border border-vb-green/30'
                    : 'text-vb-text-muted hover:text-vb-text hover:bg-vb-card border border-transparent'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {filteredDetails.length === 0 ? (
          <div className="rounded-xl border border-vb-border bg-vb-card p-8 text-center">
            <p className="text-vb-text-muted text-sm">No questions match this filter.</p>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {filteredDetails.map((detail, idx) => (
              <QuestionCard key={idx} detail={detail} />
            ))}
          </div>
        )}
      </div>

      {/* SECTION 3 — Insights */}
      <div className="rounded-xl border border-vb-border bg-vb-card p-6">
        <h2 className="font-heading text-lg font-semibold text-vb-text mb-4">
          Insights
        </h2>
        <div className="flex flex-col gap-3">
          {insights.map((insight, idx) => (
            <div key={idx} className="flex items-start gap-3 text-sm text-vb-text-secondary">
              <span className="text-vb-green mt-0.5">▸</span>
              <p>{insight}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export default ModelDetail
