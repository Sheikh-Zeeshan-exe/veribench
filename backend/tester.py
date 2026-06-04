# tester.py — Sends a question to an LLM model via Groq and checks if it answers correctly.

import os
from dotenv import load_dotenv
from groq import Groq

# Load environment variables
load_dotenv()

# Initialize Groq client once at module level
client = Groq(api_key=os.environ.get("GROQ_API_KEY"))

# Only A-D for standard multiple choice
LETTERS = ['A', 'B', 'C', 'D']


def test_model(model_name: str, question: str, choices: list, correct_index: int) -> dict:
    """
    Tests an LLM model on a multiple choice question and evaluates its response.
    
    Args:
        model_name (str): The Groq model to test.
        question (str): The multiple choice question.
        choices (list): List of possible answers.
        correct_index (int): The index of the correct answer in the choices list.
        
    Returns:
        dict: Containing 'question', 'model_answer', 'correct_answer', 'is_correct', 'model_name'
    """
    # Format the choices
    formatted_choices = ""
    for i, choice in enumerate(choices):
        formatted_choices += f"{LETTERS[i]}. {choice}\n"
        
    prompt = (
        "Answer this multiple choice question by responding with ONLY the letter "
        "of the correct answer (A, B, C, or D). No explanation. No punctuation. "
        "Just the letter.\n\n"
        f"Question: {question}\n\n"
        f"{formatted_choices}\n"
        "Answer:"
    )
    
    try:
        response = client.chat.completions.create(
            messages=[
                {"role": "user", "content": prompt}
            ],
            model=model_name,
            temperature=0,  # Fully deterministic
            max_tokens=5,   # Shortest possible response length
        )
        
        raw_answer = response.choices[0].message.content.strip().upper()
        
        # Take the first alphabetic character to handle edge cases like "A."
        first_char = ""
        for char in raw_answer:
            if char.isalpha():
                first_char = char
                break
                
        # If it somehow failed to return any letter, keep the raw text
        if not first_char:
            first_char = raw_answer
        
        correct_letter = LETTERS[correct_index]
        
        # Check correctness
        is_correct = False
        if first_char in LETTERS:
            model_index = LETTERS.index(first_char)
            is_correct = (model_index == correct_index)
            
        return {
            "question": question,
            "model_answer": first_char,
            "correct_answer": correct_letter,
            "is_correct": is_correct,
            "model_name": model_name
        }
        
    except Exception as e:
        print(f"Error testing model: {e}")
        return {
            "question": question,
            "model_answer": "ERROR",
            "correct_answer": LETTERS[correct_index],
            "is_correct": False,
            "model_name": model_name
        }


if __name__ == "__main__":
    # Test block
    test_question = "What is the capital of France?"
    test_choices = ["Paris", "London", "Berlin", "Rome"]
    test_correct_index = 0
    test_model_name = "llama-3.1-8b-instant"
    
    print(f"--- Testing {test_model_name} ---")
    print(f"Question: {test_question}")
    print(f"Choices: {test_choices}")
    print(f"Correct Answer Index: {test_correct_index} ({test_choices[test_correct_index]})\n")
    
    result = test_model(
        model_name=test_model_name,
        question=test_question,
        choices=test_choices,
        correct_index=test_correct_index
    )
    
    print("Result Dictionary:")
    print(result)
