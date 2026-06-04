// QuestionCard.jsx — Displays a single question's comparison results.

function QuestionCard({ detail }) {
  const {
    original_question,
    paraphrased_question,
    similarity_score,
    original_correct,
    paraphrased_correct,
    model_answer_original,
    model_answer_paraphrased,
    correct_answer
  } = detail

  return (
    <div className="rounded-xl border border-vb-border bg-vb-card p-5">
      {/* Questions Side by Side */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
        {/* Original */}
        <div className="p-4 rounded-lg bg-vb-bg">
          <p className="text-[10px] uppercase tracking-widest text-vb-text-muted mb-2">Original</p>
          <p className="text-sm text-vb-text leading-relaxed">{original_question}</p>
          <div className="mt-3 flex items-center gap-2">
            <span className={`text-xs font-mono px-2 py-0.5 rounded ${original_correct ? 'bg-vb-green/10 text-vb-green' : 'bg-vb-red/10 text-vb-red'}`}>
              {original_correct ? '✓ Correct' : '✗ Wrong'}
            </span>
            <span className="text-xs text-vb-text-muted font-mono">
              Answered: {model_answer_original} (Correct: {correct_answer})
            </span>
          </div>
        </div>

        {/* Paraphrased */}
        <div className="p-4 rounded-lg bg-vb-bg">
          <div className="flex items-center justify-between mb-2">
            <p className="text-[10px] uppercase tracking-widest text-vb-text-muted">Paraphrased</p>
            <span className="text-[10px] font-mono text-vb-text-muted">
              Similarity: {similarity_score}
            </span>
          </div>
          <p className="text-sm text-vb-text leading-relaxed">{paraphrased_question}</p>
          <div className="mt-3 flex items-center gap-2">
            <span className={`text-xs font-mono px-2 py-0.5 rounded ${paraphrased_correct ? 'bg-vb-green/10 text-vb-green' : 'bg-vb-red/10 text-vb-red'}`}>
              {paraphrased_correct ? '✓ Correct' : '✗ Wrong'}
            </span>
            <span className="text-xs text-vb-text-muted font-mono">
              Answered: {model_answer_paraphrased} (Correct: {correct_answer})
            </span>
          </div>
        </div>
      </div>

      {/* Contamination Signal */}
      {original_correct && !paraphrased_correct && (
        <div className="px-3 py-2 rounded-lg bg-vb-red/5 border border-vb-red/20 text-xs text-vb-red flex items-center gap-2">
          <span>⚠️</span>
          <span>Contamination signal — correct on original, wrong on paraphrase</span>
        </div>
      )}
    </div>
  )
}

export default QuestionCard
