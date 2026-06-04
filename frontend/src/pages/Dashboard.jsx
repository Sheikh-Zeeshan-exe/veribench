// Dashboard.jsx — Main page with contamination leaderboard, charts, and summary cards.

import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, Cell } from 'recharts'
import ScoreCard from '../components/ScoreCard.jsx'
import ContaminationBar from '../components/ContaminationBar.jsx'

const API_URL = 'http://localhost:8000'

function Dashboard() {
  const [results, setResults] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  
  // Pipeline status state
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [pipelineStatus, setPipelineStatus] = useState('idle')
  const [pipelineProgress, setPipelineProgress] = useState(null)
  const [showSuccess, setShowSuccess] = useState(false)
  
  // Form state
  const [formModel, setFormModel] = useState('llama-3.1-8b-instant')
  const [formLimit, setFormLimit] = useState(50)
  const [formDataset, setFormDataset] = useState('truthfulqa')
  const [formError, setFormError] = useState('')
  
  const navigate = useNavigate()
  const terminalContainerRef = useRef(null)

  useEffect(() => {
    if (pipelineStatus === 'running' && terminalContainerRef.current) {
      terminalContainerRef.current.scrollTop = terminalContainerRef.current.scrollHeight
    }
  }, [pipelineProgress?.logs])

  useEffect(() => {
    fetchResults()
    
    // Check initial status on mount
    axios.get(`${API_URL}/pipeline-status`).then(res => {
      if (res.data.status === 'running') {
        setPipelineStatus('running')
        setPipelineProgress(res.data)
      }
    }).catch(err => console.error("Initial status check failed", err))
  }, [])

  // Poll for status while running
  useEffect(() => {
    let interval;
    if (pipelineStatus === 'running') {
      interval = setInterval(async () => {
        try {
          const res = await axios.get(`${API_URL}/pipeline-status`)
          if (res.data.status === 'idle') {
            setPipelineStatus('idle')
            setPipelineProgress(null)
            setShowSuccess(true)
            fetchResults()
            setTimeout(() => setShowSuccess(false), 5000)
          } else {
            setPipelineProgress(res.data)
          }
        } catch (err) {
          console.error("Failed to check status", err)
        }
      }, 3000)
    }
    return () => clearInterval(interval)
  }, [pipelineStatus])

  const fetchResults = async () => {
    setLoading(true)
    setError(null)
    try {
      const response = await axios.get(`${API_URL}/results`)
      setResults(response.data)
    } catch (err) {
      setError('Could not connect to backend. Is the server running?')
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (modelName) => {
    try {
      await axios.delete(`${API_URL}/results/${encodeURIComponent(modelName)}`)
      fetchResults()
    } catch (err) {
      console.error('Failed to delete:', err)
    }
  }

  const handleRunAnalysis = async (e) => {
    e.preventDefault()
    setFormError('')
    try {
      await axios.post(`${API_URL}/run-pipeline`, {
        model_name: formModel,
        limit: parseInt(formLimit),
        dataset: formDataset
      })
      setPipelineStatus('running')
      setPipelineProgress({ model: formModel, current: 0, total: 0, processed: 0, skipped: 0, logs: [] })
      setIsModalOpen(false)
    } catch (err) {
      setFormError(err.response?.data?.detail || 'Failed to start analysis')
    }
  }

  // Prepare chart data
  const chartData = results.map((r) => ({
    name: r.model.split('-').slice(0, 3).join('-'),
    fullName: r.model,
    'Original Accuracy': r.original_accuracy,
    'Paraphrased Accuracy': r.paraphrased_accuracy,
    'Contamination Score': r.contamination_score,
  }))

  // Sort results by contamination score descending for leaderboard
  const sortedResults = [...results].sort((a, b) => b.contamination_score - a.contamination_score)

  const getVerdict = (score) => {
    if (score < 10) return { label: '🟢 Clean', className: 'text-vb-green' }
    if (score < 20) return { label: '🟡 Moderate', className: 'text-vb-yellow' }
    return { label: '🔴 High Risk', className: 'text-vb-red' }
  }

  // Custom tooltip for the chart
  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-vb-card border border-vb-border rounded-lg p-3 shadow-xl">
          <p className="font-mono text-xs text-vb-text mb-2">{label}</p>
          {payload.map((entry, index) => (
            <p key={index} className="text-xs" style={{ color: entry.color }}>
              {entry.name}: {entry.value.toFixed(1)}%
            </p>
          ))}
        </div>
      )
    }
    return null
  }

  // Loading state
  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="w-8 h-8 border-2 border-vb-green border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-vb-text-secondary text-sm">Loading results...</p>
        </div>
      </div>
    )
  }

  // Error state
  if (error) {
    return (
      <div className="max-w-7xl mx-auto px-8 py-8">
        <div className="rounded-xl border border-vb-red/30 bg-vb-red/5 p-8 text-center">
          <p className="text-vb-red text-lg mb-2">⚠️ Connection Error</p>
          <p className="text-vb-text-secondary text-sm mb-4">{error}</p>
          <button
            onClick={fetchResults}
            className="bg-vb-red/20 hover:bg-vb-red/30 text-vb-red px-6 py-2 rounded-lg text-sm transition-colors"
          >
            Retry
          </button>
        </div>
      </div>
    )
  }

  // Empty state logic is handled below in the render

  return (
    <div className="max-w-7xl mx-auto px-8 py-8">
      {/* Status Banners */}
      {pipelineStatus === 'running' && pipelineProgress && (
        <div className="bg-[#1e1e1e] rounded-xl overflow-hidden shadow-2xl mb-8 border border-[#333]">
          {/* Terminal Header */}
          <div className="bg-[#2d2d2d] px-4 py-3 flex items-center justify-between border-b border-[#1e1e1e]">
            <div className="flex space-x-2">
              <div className="w-3 h-3 rounded-full bg-red-500"></div>
              <div className="w-3 h-3 rounded-full bg-yellow-500"></div>
              <div className="w-3 h-3 rounded-full bg-green-500"></div>
            </div>
            <div className="text-xs text-gray-400 font-mono flex items-center">
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse mr-2"></div>
              bash - running {pipelineProgress.model} (Limit: {pipelineProgress.total})
            </div>
            <div className="w-12"></div> {/* Spacer for centering */}
          </div>
          
          {/* Terminal Body */}
          <div ref={terminalContainerRef} className="p-4 h-64 overflow-y-auto font-mono text-sm scroll-smooth">
            {pipelineProgress.logs?.map((log, idx) => {
              let color = "text-gray-300";
              if (log.includes("VALID")) color = "text-green-400";
              else if (log.includes("REJECTED") || log.includes("Error") || log.includes("failed") || log.includes("Skipping")) color = "text-red-400";
              else if (log.includes("Processing question") || log.includes("Starting")) color = "text-blue-400";
              else if (log.includes("complete") || log.includes("RESULTS")) color = "text-purple-400";
              
              return <div key={idx} className={`${color} mb-1 whitespace-pre-wrap`}>{log}</div>;
            })}
          </div>
        </div>
      )}
      
      {showSuccess && (
        <div className="bg-vb-green/10 border border-vb-green/30 rounded-lg p-4 mb-8 flex items-center shadow-sm">
          <span className="mr-2">✅</span>
          <p className="text-vb-green font-medium text-sm">Analysis completed successfully. Dashboard updated.</p>
        </div>
      )}

      {/* SECTION 1 — Page Header */}
      <div className="mb-10 flex justify-between items-start">
        <div>
          <h1 className="font-heading text-3xl font-bold text-vb-text mb-2">
            Contamination Leaderboard
          </h1>
        </div>
        <button
          onClick={() => setIsModalOpen(true)}
          disabled={pipelineStatus === 'running'}
          className={`px-5 py-2.5 rounded-lg text-sm font-medium transition-colors shadow-lg flex items-center ${
            pipelineStatus === 'running' 
              ? 'bg-vb-border text-vb-text-muted cursor-not-allowed' 
              : 'bg-vb-blue hover:bg-vb-blue-hover text-white'
          }`}
        >
          {pipelineStatus === 'running' ? 'Analysis Running...' : '+ Run New Analysis'}
        </button>
      </div>

      {results.length === 0 ? (
        <div className="rounded-xl border border-vb-border bg-vb-card p-16 text-center my-10">
          <p className="text-5xl mb-4 opacity-80">🔬</p>
          <h2 className="font-heading text-xl font-semibold text-vb-text mb-2">No models tested yet</h2>
          <p className="text-vb-text-secondary text-sm max-w-md mx-auto">
            Click Run New Analysis to start testing your first model
          </p>
        </div>
      ) : (
        <>
          {/* SECTION 2 — Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 mb-10">
        {results.map((result, idx) => (
          <ScoreCard key={idx} result={result} onDelete={handleDelete} />
        ))}
      </div>

      {/* SECTION 3 — Comparison Bar Chart */}
      {chartData.length > 0 && (
        <div className="rounded-xl border border-vb-border bg-vb-card p-6 mb-10">
          <h2 className="font-heading text-lg font-semibold text-vb-text mb-6">
            Accuracy Drop Analysis
          </h2>
          <ResponsiveContainer width="100%" height={350}>
            <BarChart data={chartData} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#2a2a3a" />
              <XAxis
                dataKey="name"
                tick={{ fill: '#8888aa', fontSize: 11, fontFamily: 'JetBrains Mono' }}
                axisLine={{ stroke: '#2a2a3a' }}
                tickLine={false}
              />
              <YAxis
                tick={{ fill: '#8888aa', fontSize: 11, fontFamily: 'JetBrains Mono' }}
                axisLine={{ stroke: '#2a2a3a' }}
                tickLine={false}
                domain={[0, 100]}
                tickFormatter={(v) => `${v}%`}
              />
              <Tooltip content={<CustomTooltip />} />
              <Legend
                wrapperStyle={{ fontSize: 12, fontFamily: 'Inter', color: '#8888aa' }}
              />
              <Bar dataKey="Original Accuracy" fill="#60a5fa" radius={[4, 4, 0, 0]} />
              <Bar dataKey="Paraphrased Accuracy" fill="#22d3a0" radius={[4, 4, 0, 0]} />
              <Bar dataKey="Contamination Score" fill="#f87171" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* SECTION 4 — Full Leaderboard Table */}
      <div className="rounded-xl border border-vb-border bg-vb-card overflow-hidden">
        <div className="p-6 border-b border-vb-border">
          <h2 className="font-heading text-lg font-semibold text-vb-text">
            Full Leaderboard
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-vb-border">
                <th className="text-left text-xs text-vb-text-muted font-medium px-6 py-3 uppercase tracking-wider">Rank</th>
                <th className="text-left text-xs text-vb-text-muted font-medium px-6 py-3 uppercase tracking-wider">Model</th>
                <th className="text-left text-xs text-vb-text-muted font-medium px-6 py-3 uppercase tracking-wider">Dataset</th>
                <th className="text-right text-xs text-vb-text-muted font-medium px-6 py-3 uppercase tracking-wider">Original %</th>
                <th className="text-right text-xs text-vb-text-muted font-medium px-6 py-3 uppercase tracking-wider">Rewritten %</th>
                <th className="text-right text-xs text-vb-text-muted font-medium px-6 py-3 uppercase tracking-wider">Contamination %</th>
                <th className="text-right text-xs text-vb-text-muted font-medium px-6 py-3 uppercase tracking-wider">Verdict</th>
              </tr>
            </thead>
            <tbody>
              {sortedResults.map((result, idx) => {
                const verdict = getVerdict(result.contamination_score)
                return (
                  <tr
                    key={idx}
                    onClick={() => navigate(`/model/${encodeURIComponent(result.model)}`)}
                    className="border-b border-vb-border/50 hover:bg-vb-card-hover cursor-pointer transition-colors duration-150"
                  >
                    <td className="px-6 py-4 font-mono text-sm text-vb-text-muted">#{idx + 1}</td>
                    <td className="px-6 py-4 font-mono text-sm text-vb-text">{result.model}</td>
                    <td className="px-6 py-4 text-sm text-vb-text-secondary">{result.dataset}</td>
                    <td className="px-6 py-4 font-mono text-sm text-vb-blue text-right">{result.original_accuracy.toFixed(1)}%</td>
                    <td className="px-6 py-4 font-mono text-sm text-vb-green text-right">{result.paraphrased_accuracy.toFixed(1)}%</td>
                    <td className="px-6 py-4 text-right">
                      <span className={`font-mono text-sm font-bold ${verdict.className}`}>
                        {result.contamination_score.toFixed(1)}%
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-right">
                      <span className={verdict.className}>{verdict.label}</span>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
      </>
      )}

      {/* SECTION 5 — Run New Analysis Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-vb-card border border-vb-border rounded-xl w-full max-w-md shadow-2xl overflow-hidden">
            <div className="p-6 border-b border-vb-border flex justify-between items-center">
              <h3 className="font-heading text-lg font-semibold text-vb-text">Run New Analysis</h3>
              <button onClick={() => setIsModalOpen(false)} className="text-vb-text-muted hover:text-white transition-colors text-xl">×</button>
            </div>
            
            <form onSubmit={handleRunAnalysis} className="p-6 space-y-5">
              {formError && (
                <div className="bg-vb-red/10 border border-vb-red/30 text-vb-red text-xs p-3 rounded-lg">
                  {formError}
                </div>
              )}
              
              <div>
                <label className="block text-xs font-medium text-vb-text-secondary mb-1.5">Model</label>
                <select 
                  value={formModel}
                  onChange={(e) => setFormModel(e.target.value)}
                  className="w-full bg-[#1e1e2d] border border-vb-border rounded-lg p-2.5 text-sm text-vb-text focus:border-vb-blue focus:outline-none appearance-none"
                >
                  <option value="llama-3.1-8b-instant">llama-3.1-8b-instant</option>
                  <option value="llama-3.3-70b-versatile">llama-3.3-70b-versatile</option>
                  <option value="llama-3.1-70b-versatile">llama-3.1-70b-versatile</option>
                  <option value="meta-llama/llama-4-scout-17b-16e-instruct">meta-llama/llama-4-scout-17b-16e-instruct</option>
                  <option value="meta-llama/llama-4-maverick-17b-128e-instruct">meta-llama/llama-4-maverick-17b-128e-instruct</option>
                  <option value="deepseek-r1-distill-llama-70b">deepseek-r1-distill-llama-70b</option>
                  <option value="deepseek-r1-distill-qwen-32b">deepseek-r1-distill-qwen-32b</option>
                  <option value="qwen-qwq-32b">qwen-qwq-32b</option>
                  <option value="mistral-saba-24b">mistral-saba-24b</option>
                  <option value="compound-beta">compound-beta</option>
                  <option value="compound-beta-mini">compound-beta-mini</option>
                </select>
              </div>
              
              <div>
                <label className="block text-xs font-medium text-vb-text-secondary mb-1.5">Dataset</label>
                <select 
                  value={formDataset}
                  onChange={(e) => setFormDataset(e.target.value)}
                  className="w-full bg-[#1e1e2d] border border-vb-border rounded-lg p-2.5 text-sm text-vb-text focus:border-vb-blue focus:outline-none appearance-none"
                >
                  <option value="truthfulqa">truthfulqa</option>
                  <option value="mmlu">mmlu</option>
                </select>
              </div>
              
              <div>
                <label className="block text-xs font-medium text-vb-text-secondary mb-1.5">Question Limit (10-500)</label>
                <input 
                  type="number"
                  min="10"
                  max="500"
                  value={formLimit}
                  onChange={(e) => setFormLimit(e.target.value)}
                  className="w-full bg-[#1e1e2d] border border-vb-border rounded-lg p-2.5 text-sm text-vb-text focus:border-vb-blue focus:outline-none"
                />
              </div>
              
              <div className="pt-4 flex justify-end space-x-3">
                <button 
                  type="button" 
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-vb-text-muted hover:text-white bg-transparent transition-colors"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="bg-vb-blue hover:bg-vb-blue-hover text-white px-5 py-2 rounded-lg text-sm font-medium transition-colors"
                >
                  Start Analysis
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

export default Dashboard
