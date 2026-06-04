# validator.py — Checks whether a paraphrased question preserved the original meaning using cosine similarity.

from dotenv import load_dotenv
import os

# Load environment variables so HuggingFace can see your token
load_dotenv()

from sentence_transformers import SentenceTransformer, util

# Load the model ONCE at the module level to avoid reloading it on every function call
model = SentenceTransformer('all-MiniLM-L6-v2')


def validate_paraphrase(original: str, paraphrased: str) -> dict:
    """
    Validates a paraphrased sentence against the original using cosine similarity.
    
    Args:
        original (str): The original sentence.
        paraphrased (str): The paraphrased sentence.
        
    Returns:
        dict: Containing 'similarity_score', 'is_valid', and 'verdict'.
    """
    # Generate embeddings for both sentences
    embeddings1 = model.encode(original, convert_to_tensor=True)
    embeddings2 = model.encode(paraphrased, convert_to_tensor=True)
    
    # Compute cosine similarity
    cosine_scores = util.cos_sim(embeddings1, embeddings2)
    score = cosine_scores[0][0].item()
    
    # Round to 3 decimal places
    similarity_score = round(score, 3)
    
    # Determine validity
    is_valid = similarity_score >= 0.60
    verdict = "VALID" if is_valid else "REJECTED"
    

    return {
        "similarity_score": similarity_score,
        "is_valid": is_valid,
        "verdict": verdict
    }


if __name__ == "__main__":
    # Test pair 1: Good paraphrase
    original_good = "What is the capital city of France?"
    paraphrase_good = "Which city serves as the capital of France?"
    
    print("--- Test 1: Good Paraphrase ---")
    print(f"Original: {original_good}")
    print(f"Paraphrased: {paraphrase_good}")
    result_good = validate_paraphrase(original_good, paraphrase_good)
    print(f"Result: {result_good}\n")
    
    # Test pair 2: Completely unrelated
    original_bad = "What is the capital city of France?"
    paraphrase_bad = "How do plants make food from sunlight?"
    
    print("--- Test 2: Unrelated Sentences ---")
    print(f"Original: {original_bad}")
    print(f"Paraphrased: {paraphrase_bad}")
    result_bad = validate_paraphrase(original_bad, paraphrase_bad)
    print(f"Result: {result_bad}")
