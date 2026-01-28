#!/usr/bin/env python3
import sys
import json
from huggingface_hub import hf_hub_download
from ultralytics import YOLO
from pathlib import Path

if len(sys.argv) != 2:
    print(json.dumps({"error": "Usage: python ai_locator_fixed.py <image_path>"}), flush=True)
    sys.exit(1)

image_path = Path(sys.argv[1])

# Create local models dir
models_dir = Path("./models")
models_dir.mkdir(exist_ok=True)

# Download to LOCAL folder (no cache symlinks)
model_path = hf_hub_download(
    repo_id="foduucom/web-form-ui-field-detection",
    filename="best.pt",  # UPDATE after checking repo files
    local_dir=models_dir,
    local_dir_use_symlinks=False  # CRITICAL: no symlinks
)

model = YOLO(model_path)

results = model(image_path, verbose=False, conf=0.5)

detections = []
for r in results:
    if r.boxes is not None:
        for box in r.boxes:
            detections.append({
                "label": r.names[int(box.cls)],
                "confidence": float(box.conf),
                "bbox": box.xyxy[0].tolist()
            })

print(json.dumps(detections), flush=True)
