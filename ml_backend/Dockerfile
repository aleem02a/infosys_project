# ─── HUGGING FACE SPACES DOCKERFILE ───
FROM python:3.11-slim

WORKDIR /app

# Install system utilities
RUN apt-get update && apt-get install -y --no-install-recommends \
    curl \
    && rm -rf /var/lib/apt-get/lists/*

# Copy requirements & install dependencies
COPY requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt

# Copy source code and artifacts
COPY . ./

# Hugging Face Spaces exposes port 7860 by default
EXPOSE 7860

# Start script handles downloading model from GDrive if missing & running uvicorn
CMD ["python", "start.py"]
