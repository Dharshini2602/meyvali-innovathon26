from fastapi import FastAPI, File, UploadFile
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
def health_check():
    return {"status": "MeyVali AI Backend Running"}

@app.post("/detect")
async def detect_object(file: UploadFile = File(...)):
    return {
        "object": "chair",
        "direction": "on your left",
        "distance_steps": 2,
        "priority": "caution",
    }