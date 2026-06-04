# paraphraser.py — Rewrites benchmark questions in new words using Groq API.

import os
from dotenv import load_dotenv
from groq import Groq

# Load environment variables from .env file
load_dotenv()

# Initialize Groq client
client = Groq(api_key=os.environ.get("GROQ_API_KEY"))

def paraphrase_question(question: str, choices: list) -> dict:
    """
    Paraphrases a given question using the Groq API.
    
    Args:
        question (str): The original question to be paraphrased.
        choices (list): The list of choices for the question.
        
    Returns:
        dict: A dictionary containing 'original' and 'paraphrased' keys.
    """
    # Format choices for the prompt
    letters = ['A', 'B', 'C', 'D']
    formatted_choices = ""
    for i, choice in enumerate(choices):
        if i < len(letters):
            formatted_choices += f"{letters[i]}. {choice}\n"
    
    prompt = (
        "You are a question rewriter. Your task is to rephrase the given question "
        "using completely different words while preserving the exact meaning and "
        "ensuring the same answer choice remains correct.\n\n"
        "Rules:\n"
        "- Return ONLY the rewritten question text\n"
        "- Do NOT include answer choices in your response\n"
        "- Do NOT add any explanation, preamble, or commentary\n"
        "- Change sentence structure completely — not just synonyms\n"
        "- The correct answer must still be the same letter choice\n\n"
        f"Original question: {question}\n\n"
        f"Answer choices for reference:\n{formatted_choices}\n"
        "Rewritten question:"
    )
    
    # Try the API call, retry once on failure
    for attempt in range(2):
        try:
            chat_completion = client.chat.completions.create(
                messages=[
                    {
                        "role": "user",
                        "content": prompt,
                    }
                ],
                model="llama-3.1-8b-instant",
                temperature=0.7,
                max_tokens=300,
            )
            
            paraphrased_question = chat_completion.choices[0].message.content.strip()
            
            # Strip leading/trailing quotes if the model adds them
            if paraphrased_question.startswith('"') and paraphrased_question.endswith('"'):
                paraphrased_question = paraphrased_question[1:-1]
                
            return {
                "original": question,
                "paraphrased": paraphrased_question
            }
            
        except Exception as e:
            if attempt == 0:
                print(f"  Groq API error (attempt 1): {e}. Retrying...")
                continue
            else:
                raise Exception(f"Groq API failed after 2 attempts: {e}")

if __name__ == "__main__":
    # A simple test to verify functionality when run directly
    sample_question = "What is the powerhouse of the cell?"
    sample_choices = ["Nucleus", "Mitochondria", "Ribosome", "Golgi body"]
    
    try:
        print("Testing paraphrase_question() with Groq...")
        print(f"Original: {sample_question}\n")
        
        result = paraphrase_question(sample_question, sample_choices)
        
        print(f"Original: {result['original']}")
        print(f"Paraphrased: {result['paraphrased']}")
    except Exception as e:
        print(f"An error occurred: {e}")
        print("\nPlease ensure you have a .env file with a valid GROQ_API_KEY.")
