# main.py — FastAPI REST API server that exposes VeriBench results to the frontend.

import os
import json
import glob
import threading
import requests
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

# Import our pipeline modules
import scorer

app = FastAPI(title="VeriBench API", version="1.0")

# Enable CORS for all origins (frontend is on different port during development)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Path to the results folder
RESULTS_DIR = os.path.join(os.path.dirname(__file__), '..', 'results')


# --- Request Models ---

class RunPipelineRequest(BaseModel):
    model_name: str
    dataset: str
    limit: int


# --- Global State ---
pipeline_progress = {
    "status": "idle",
    "model": "",
    "current": 0,
    "total": 0,
    "processed": 0,
    "skipped": 0,
    "logs": []
}


# --- API Endpoints ---

@app.get("/")
def root():
    """Health check endpoint."""
    return {"message": "VeriBench API is running", "version": "1.0"}


def _update_progress(progress_data: dict):
    global pipeline_progress
    if "total" in progress_data:
        pipeline_progress["total"] = progress_data["total"]
    if "current" in progress_data:
        pipeline_progress["current"] = progress_data["current"]
    if "processed" in progress_data:
        pipeline_progress["processed"] = progress_data["processed"]
    if "skipped" in progress_data:
        pipeline_progress["skipped"] = progress_data["skipped"]
    if "log" in progress_data:
        pipeline_progress["logs"].append(progress_data["log"])


def _run_pipeline_background(model_name: str, dataset: str, limit: int):
    global pipeline_progress
    try:
        scorer.run_pipeline(
            model_name, 
            dataset, 
            limit, 
            progress_callback=_update_progress
        )
    except Exception as e:
        print(f"Pipeline background error: {e}")
    finally:
        pipeline_progress["status"] = "idle"
        pipeline_progress["model"] = ""


@app.post("/run-pipeline")
def run_pipeline(request: RunPipelineRequest):
    global pipeline_progress
    
    if pipeline_progress["status"] == "running":
        raise HTTPException(status_code=400, detail="Analysis already running. Please wait.")
        
    pipeline_progress["status"] = "running"
    pipeline_progress["model"] = request.model_name
    pipeline_progress["current"] = 0
    pipeline_progress["total"] = 0
    pipeline_progress["processed"] = 0
    pipeline_progress["skipped"] = 0
    pipeline_progress["logs"] = []
    
    thread = threading.Thread(
        target=_run_pipeline_background, 
        args=(request.model_name, request.dataset, request.limit)
    )
    thread.start()
    
    return {"message": "Pipeline started", "status": "running"}


@app.get("/pipeline-status")
def get_pipeline_status():
    global pipeline_progress
    return pipeline_progress


@app.get("/results")
def get_all_results():
    """Reads all JSON files from the results folder and returns them as a list."""
    results = []
    
    if not os.path.exists(RESULTS_DIR):
        return []
    
    for filepath in glob.glob(os.path.join(RESULTS_DIR, "*.json")):
        try:
            with open(filepath, "r") as f:
                data = json.load(f)
                results.append(data)
        except (json.JSONDecodeError, IOError) as e:
            print(f"Warning: Could not read {filepath}: {e}")
            continue
    
    return results


@app.get("/results/{model_name}")
def get_model_results(model_name: str):
    """Reads the specific result file for a given model name."""
    if not os.path.exists(RESULTS_DIR):
        return {"error": "Results not found for this model"}
    
    # Convert model name to filename format (replace / and - with _)
    safe_name = model_name.replace("/", "_").replace("-", "_")
    
    # Search for any result file matching this model
    for filepath in glob.glob(os.path.join(RESULTS_DIR, "*.json")):
        try:
            with open(filepath, "r") as f:
                data = json.load(f)
                # Match by model name in the JSON data
                if data.get("model") == model_name:
                    return data
        except (json.JSONDecodeError, IOError):
            continue
    
    # Fallback: try matching by filename
    for filepath in glob.glob(os.path.join(RESULTS_DIR, f"{safe_name}_*.json")):
        try:
            with open(filepath, "r") as f:
                return json.load(f)
        except (json.JSONDecodeError, IOError):
            continue
    
    return {"error": "Results not found for this model"}


@app.get("/models")
def get_tested_models():
    """Returns the list of models that have been tested (have result files)."""
    models = []
    
    if not os.path.exists(RESULTS_DIR):
        return {"models": []}
    
    for filepath in glob.glob(os.path.join(RESULTS_DIR, "*.json")):
        try:
            with open(filepath, "r") as f:
                data = json.load(f)
                model_name = data.get("model")
                if model_name and model_name not in models:
                    models.append(model_name)
        except (json.JSONDecodeError, IOError):
            continue
    
    return {"models": models}


@app.delete("/results/{model_name}")
def delete_model_results(model_name: str):
    """Deletes the result file for a given model name."""
    if not os.path.exists(RESULTS_DIR):
        return {"error": "Not found"}
    
    # Search for the file matching this model
    for filepath in glob.glob(os.path.join(RESULTS_DIR, "*.json")):
        try:
            with open(filepath, "r") as f:
                data = json.load(f)
                if data.get("model") == model_name:
                    os.remove(filepath)
                    print(f"Deleted results file: {filepath}")
                    return {"message": "Deleted successfully"}
        except (json.JSONDecodeError, IOError):
            continue
    
    # Fallback: try matching by filename
    safe_name = model_name.replace("/", "_").replace("-", "_")
    for filepath in glob.glob(os.path.join(RESULTS_DIR, f"{safe_name}_*.json")):
        os.remove(filepath)
        print(f"Deleted results file: {filepath}")
        return {"message": "Deleted successfully"}
    
    return {"error": "Not found"}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
