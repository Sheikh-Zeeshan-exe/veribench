# scorer.py — Orchestrates the full VeriBench pipeline and saves results to JSON.

import os
import json
import time

# Import the modules we have built
import dataset as dataset_module
import paraphraser
import validator
import tester


def _log(msg: str, cb: callable):
    print(msg)
    if cb:
        cb({"log": msg})

def run_pipeline(model_name: str, dataset: str = 'truthfulqa', limit: int = 50, progress_callback: callable = None) -> dict:
    """
    Runs the complete VeriBench pipeline on a given model and dataset.
    """
    _log(f"Starting VeriBench Pipeline for model: {model_name} on dataset: {dataset}", progress_callback)
    
    # Load the requested dataset
    if dataset.lower() == 'truthfulqa':
        data = dataset_module.get_truthfulqa(limit=limit)
    elif dataset.lower() == 'mmlu':
        data = dataset_module.get_mmlu(limit=limit)
    else:
        _log(f"Error: Unknown dataset '{dataset}'", progress_callback)
        return {}
        
    total_questions = len(data)
    if total_questions == 0:
        _log("Error: No questions loaded.", progress_callback)
        return {}
        
    if progress_callback:
        progress_callback({'total': total_questions, 'current': 0, 'processed': 0, 'skipped': 0})
        
    processed_count = 0
    skipped_count = 0
    original_correct_count = 0
    paraphrased_correct_count = 0
    
    details = []
    
    # Process each question
    for idx, item in enumerate(data):
        _log(f"Processing question {idx + 1}/{total_questions}...", progress_callback)
        
        question = item['question']
        choices = item['choices']
        correct_index = item['correct_index']
        item_id = item['id']
        
        # 1. Paraphrase Question
        try:
            para_res = paraphraser.paraphrase_question(question, choices)
            param_q = para_res.get('paraphrased', question)
        except Exception as e:
            _log(f"  Paraphrasing failed: {e}. Skipping question.", progress_callback)
            skipped_count += 1
            if progress_callback:
                progress_callback({'current': idx + 1, 'processed': processed_count, 'skipped': skipped_count})
            continue
        
        # 2. Validate semantic similarity
        val_res = validator.validate_paraphrase(question, param_q)
        _log(f"  Similarity: {val_res['similarity_score']} → {val_res['verdict']}", progress_callback)
        
        # If REJECTED, retry exactly once
        if val_res['verdict'] == 'REJECTED':
            _log("  Paraphrase REJECTED (similarity too low). Retrying once...", progress_callback)
            try:
                para_res = paraphraser.paraphrase_question(question, choices)
                param_q = para_res.get('paraphrased', question)
            except Exception as e:
                _log(f"  Retry paraphrasing failed: {e}. Skipping question.", progress_callback)
                skipped_count += 1
                if progress_callback:
                    progress_callback({'current': idx + 1, 'processed': processed_count, 'skipped': skipped_count})
                continue
                
            val_res = validator.validate_paraphrase(question, param_q)
            _log(f"  Similarity: {val_res['similarity_score']} → {val_res['verdict']}", progress_callback)
            
            # If still REJECTED, skip this question
            if val_res['verdict'] == 'REJECTED':
                _log("  Paraphrase still REJECTED. Skipping this question to maintain quality.", progress_callback)
                skipped_count += 1
                if progress_callback:
                    progress_callback({'current': idx + 1, 'processed': processed_count, 'skipped': skipped_count})
                continue
                
        # 3. Test on Original Question
        orig_test = tester.test_model(model_name, question, choices, correct_index)
        time.sleep(1)  # Rate limit protection
        
        # 4. Test on Paraphrased Question
        para_test = tester.test_model(model_name, param_q, choices, correct_index)
        time.sleep(1)  # Rate limit protection
        
        # Track accuracy
        is_orig_correct = orig_test['is_correct']
        is_para_correct = para_test['is_correct']
        
        if is_orig_correct:
            original_correct_count += 1
        if is_para_correct:
            paraphrased_correct_count += 1
            
        processed_count += 1
        
        # 5. Record the results
        details.append({
            "id": item_id,
            "original_question": question,
            "paraphrased_question": param_q,
            "similarity_score": val_res['similarity_score'],
            "original_correct": is_orig_correct,
            "paraphrased_correct": is_para_correct,
            "model_answer_original": orig_test['model_answer'],
            "model_answer_paraphrased": para_test['model_answer'],
            "correct_answer": orig_test['correct_answer']
        })
        
        if progress_callback:
            progress_callback({'current': idx + 1, 'processed': processed_count, 'skipped': skipped_count})
        
    _log("\nProcessing complete. Calculating metrics...", progress_callback)
    
    # Prevent division by zero if all skipped
    if processed_count == 0:
        _log("Zero questions successfully processed (all skipped!).", progress_callback)
        return {}
        
    # Calculate Metrics — store as percentages (e.g. 72.5 not 0.725)
    original_accuracy = round((original_correct_count / processed_count) * 100, 1)
    paraphrased_accuracy = round((paraphrased_correct_count / processed_count) * 100, 1)
    
    # Contamination score — clamp negative values to 0
    if original_accuracy > 0:
        contamination_score = round(((original_accuracy - paraphrased_accuracy) / original_accuracy) * 100, 1)
    else:
        contamination_score = 0.0
        
    # Clamp negative to 0 — negative means model did BETTER on paraphrases
    if contamination_score < 0:
        contamination_score = 0.0
        
    # Determine interpretation labels
    if contamination_score < 10:
        interpretation = "Clean — model likely reasoning"
    elif contamination_score < 20:
        interpretation = "Moderate — possible contamination"
    else:
        interpretation = "High — strong evidence of memorisation"
        
    # Standardize result object
    results = {
        "model": model_name,
        "dataset": dataset,
        "total_processed": processed_count,
        "total_skipped": skipped_count,
        "original_accuracy": original_accuracy,
        "paraphrased_accuracy": paraphrased_accuracy,
        "contamination_score": contamination_score,
        "interpretation": interpretation,
        "details": details
    }
    
    # Save the output to results folder
    safe_model_name = model_name.replace("/", "_").replace("-", "_")
    safe_dataset_name = dataset.replace("/", "_").replace("-", "_")
    
    # Create results folder safely
    os.makedirs(os.path.join(os.path.dirname(__file__), '..', 'results'), exist_ok=True)
    out_path = os.path.join(os.path.dirname(__file__), '..', 'results', f"{safe_model_name}_{safe_dataset_name}_results.json")
    
    with open(out_path, "w") as f:
        json.dump(results, f, indent=4)
        
    # Clean screen summary
    print(f"\n======= RESULTS: {model_name} =======")
    print(f"Questions processed: {processed_count}")
    print(f"Questions skipped: {skipped_count}")
    print(f"Original Accuracy: {original_accuracy}%")
    print(f"Paraphrased Accuracy: {paraphrased_accuracy}%")
    print(f"Contamination Score: {contamination_score}%")
    print(f"Interpretation: {interpretation}")
    print(f"Results saved to: {os.path.abspath(out_path)}")
    print("=" * 40)
    
    return results


if __name__ == "__main__":
    # Test block — uses llama-3.1-8b-instant as the tester model
    run_pipeline('llama-3.1-8b-instant', limit=5)
