from fastapi import FastAPI, File, UploadFile
from fastapi.middleware.cors import CORSMiddleware
import numpy as np
import cv2
from ultralytics import YOLO

app = FastAPI()

# Allow Expo app (web & phone) to connect
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Load lightweight YOLOv8 nano model (auto-downloads ~6 MB once)
model = YOLO("yolov8n.pt")


@app.get("/")
def health_check():
    return {"status": "MeyVali AI Backend Running (YOLOv8 Live)"}


@app.post("/detect")
async def detect_object(file: UploadFile = File(...)):
    contents = await file.read()
    nparr = np.frombuffer(contents, np.uint8)
    img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)

    if img is None:
        return {
            "object": "nothing clear",
            "direction": "ahead",
            "distance_steps": 0,
            "priority": "caution",
        }

    h, w, _ = img.shape
    results = model(img, verbose=False)

    best_box = None
    best_area = 0
    best_label = None

    for r in results:
        for box in r.boxes:
            x1, y1, x2, y2 = box.xyxy[0].tolist()
            area = (x2 - x1) * (y2 - y1)
            conf = float(box.conf[0])
            if conf > 0.35 and area > best_area:
                best_area = area
                best_box = (x1, y1, x2, y2)
                best_label = model.names[int(box.cls[0])]

    if best_box is None:
        return {
            "object": "clear path",
            "direction": "ahead",
            "distance_steps": 5,
            "priority": "caution",
        }

    x1, y1, x2, y2 = best_box
    cx = (x1 + x2) / 2
    box_height_ratio = (y2 - y1) / h

    # Direction based on horizontal position
    if cx < w * 0.33:
        direction = "on your left"
    elif cx > w * 0.66:
        direction = "on your right"
    else:
        direction = "ahead"

    # Rough distance estimate in steps based on box height
    if box_height_ratio > 0.6:
        distance_steps = 1
        priority = "stop"
    elif box_height_ratio > 0.35:
        distance_steps = 2
        priority = "caution"
    else:
        distance_steps = 4
        priority = "caution"

    return {
        "object": best_label,
        "direction": direction,
        "distance_steps": distance_steps,
        "priority": priority,
    }