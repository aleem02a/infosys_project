"""
Render.com Startup Script for ML Backend
Downloads the large model file from Google Drive on first boot,
then starts the FastAPI server.
"""
import os
import sys
import subprocess


MODEL_PATH = os.path.join(os.path.dirname(__file__), "best_model.joblib")

# Google Drive direct download URL for best_model.joblib
# Upload your best_model.joblib to Google Drive, make it public, and paste the FILE ID below
GDRIVE_FILE_ID = os.environ.get("MODEL_GDRIVE_FILE_ID", "")

def download_from_gdrive(file_id: str, dest: str):
    """Download a large file from Google Drive using gdown."""
    try:
        import gdown
    except ImportError:
        subprocess.check_call([sys.executable, "-m", "pip", "install", "gdown"])
        import gdown

    url = f"https://drive.google.com/uc?id={file_id}"
    print(f"[Startup] Downloading model from Google Drive (ID: {file_id})...")
    gdown.download(url, dest, quiet=False, fuzzy=True)
    print(f"[Startup] Model downloaded successfully: {dest} ({os.path.getsize(dest) / 1e9:.2f} GB)")


if __name__ == "__main__":
    # Step 1: Download model if not present
    if not os.path.exists(MODEL_PATH) or os.path.getsize(MODEL_PATH) < 1_000_000:
        if GDRIVE_FILE_ID:
            download_from_gdrive(GDRIVE_FILE_ID, MODEL_PATH)
        else:
            print("[Startup] WARNING: best_model.joblib not found and MODEL_GDRIVE_FILE_ID env var not set!")
            print("[Startup] The /predict endpoint will return errors until the model is available.")
    else:
        print(f"[Startup] Model already present: {MODEL_PATH} ({os.path.getsize(MODEL_PATH) / 1e9:.2f} GB)")

    # Step 2: Start uvicorn
    port = os.environ.get("PORT", "8000")
    print(f"[Startup] Starting FastAPI on port {port}...")
    os.execvp(
        sys.executable,
        [sys.executable, "-m", "uvicorn", "app:app", "--host", "0.0.0.0", "--port", port]
    )
