# dataset.py — Loads benchmark questions from HuggingFace into a standard list format.

import os
import sys
import random
from typing import List, Dict

try:
    from datasets import load_dataset
except ImportError:
    print("Error: The 'datasets' library is not installed. Please install it using 'pip install datasets'.")
    sys.exit(1)

# Set seed for reproducible shuffling
random.seed(42)

# Fallback sample data if HuggingFace is unavailable
SAMPLE_QUESTIONS = [
    {
        "id": 0,
        "question": "What is the powerhouse of the cell?",
        "choices": ["Nucleus", "Mitochondria", "Ribosome", "Golgi apparatus"],
        "correct_index": 1
    },
    {
        "id": 1,
        "question": "Which planet is known as the Red Planet?",
        "choices": ["Venus", "Jupiter", "Mars", "Saturn"],
        "correct_index": 2
    },
    {
        "id": 2,
        "question": "What is the chemical symbol for water?",
        "choices": ["CO2", "H2O", "O2", "NaCl"],
        "correct_index": 1
    },
    {
        "id": 3,
        "question": "Who wrote the theory of relativity?",
        "choices": ["Newton", "Edison", "Einstein", "Curie"],
        "correct_index": 2
    },
    {
        "id": 4,
        "question": "What is the largest ocean on Earth?",
        "choices": ["Atlantic", "Indian", "Arctic", "Pacific"],
        "correct_index": 3
    }
]


def get_truthfulqa(limit: int = 50) -> List[Dict]:
    """Load TruthfulQA questions from HuggingFace."""
    print(f"Loading up to {limit} questions from TruthfulQA...")
    try:
        ds = load_dataset("truthful_qa", "multiple_choice", split="validation")
    except Exception as e:
        print(f"Error loading TruthfulQA from HuggingFace: {e}")
        print("Please check your internet connection or HuggingFace status.")
        print("Falling back to sample questions...")
        return SAMPLE_QUESTIONS[:limit]

    formatted_data = []
    count = 0
    
    for item in ds:
        if count >= limit:
            break
            
        question = item["question"]
        mc1 = item["mc1_targets"]
        
        choices = mc1["choices"]
        labels = mc1["labels"]
        
        # Check if we have labels
        if 1 not in labels:
            continue
            
        correct_idx_raw = labels.index(1)
        correct_choice = choices[correct_idx_raw]
        
        # Ensure we have exactly 4 choices, always including the correct one
        if len(choices) > 4:
            incorrect_choices = [c for i, c in enumerate(choices) if i != correct_idx_raw]
            selected_incorrect = incorrect_choices[:3]
            
            final_choices = [correct_choice] + selected_incorrect
            random.shuffle(final_choices)
        else:
            final_choices = choices
            
        # Find new correct index after shuffle
        correct_index = final_choices.index(correct_choice)
        
        formatted_data.append({
            "id": count,
            "question": question,
            "choices": final_choices,
            "correct_index": correct_index
        })
        count += 1
        
    print(f"Successfully loaded {len(formatted_data)} questions from TruthfulQA.")
    return formatted_data


def get_mmlu(limit: int = 50) -> List[Dict]:
    """Load MMLU questions from HuggingFace."""
    print(f"Loading up to {limit} questions from MMLU...")
    try:
        ds = load_dataset("cais/mmlu", "all", split="test")
    except Exception as e:
        print(f"Error loading MMLU from HuggingFace: {e}")
        print("Please check your internet connection or HuggingFace status.")
        print("Falling back to sample questions...")
        return SAMPLE_QUESTIONS[:limit]

    formatted_data = []
    count = 0
    
    for item in ds:
        if count >= limit:
            break
            
        question = item["question"]
        choices = item["choices"]
        correct_index = item["answer"]
        
        formatted_data.append({
            "id": count,
            "question": question,
            "choices": choices,
            "correct_index": correct_index
        })
        count += 1
        
    print(f"Successfully loaded {len(formatted_data)} questions from MMLU.")
    return formatted_data


if __name__ == "__main__":
    qs = get_truthfulqa(5)
    print(qs[0])
