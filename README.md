# VeriBench Benchmark Tool

VeriBench is a research and evaluation pipeline designed to assess Large Language Models (LLMs) on standard benchmarks (like TruthfulQA and MMLU) while introducing an automated paraphrasing augmentation layer.

## Project Structure & Changes Made

So far, we have successfully established the foundational backend modules for the project. Below is a comprehensive log of the files created and their specific roles:

### 1. Environment Secrets (`backend/.env`)
- **What it is**: A secure hidden file used to manage private API keys.
- **Changes**: We created this file and configured it to securely hold the `GROQ_API_KEY` and `HF_TOKEN`.

### 2. Dataset Ingestion (`backend/dataset.py`)
- **What it is**: The data loader component.
- **Changes**: 
  - Written to successfully connect to the Hugging Face hub.
  - Implemented the `get_truthfulqa()` and `get_mmlu()` routines to pull down benchmark questions.
  - Formatted and shuffled multiple choice questions to ensure unbiased evaluations.

### 3. Question Augmentation (`backend/paraphraser.py`)
- **What it is**: The semantic rephraser component powered by Groq.
- **Changes**:
  - Implemented `paraphrase_question()` using the `groq` Python SDK.
  - Configured to use the `llama-3.3-70b-versatile` model.
  - Created a robust zero-shot prompt that rewrites the question payload while perfectly maintaining the context of the choices and avoiding semantic drift.

### 4. Semantic Validation (`backend/validator.py`)
- **What it is**: The quality-control safety net.
- **Changes**:
  - Implemented `validate_paraphrase()` using the `sentence-transformers` library (`all-MiniLM-L6-v2` model).
  - Calculates cosine similarity embeddings between the original and paraphrased questions.
  - Enforces a strict score threshold of `>= 0.75` for a paraphrase to be flagged as `VALID` (discarding them as `REJECTED` if they score below).
  - Integrated `python-dotenv` before loading the model to authenticate with HuggingFace via the `HF_TOKEN`, eliminating anonymous rate-limit warnings.

---

## Next Steps
With the individual components fully tested and operational, the active next step is creating an overarching orchestration loop (e.g., `pipeline.py`) to stream the datasets through the paraphraser and instantly validate the outputs.
