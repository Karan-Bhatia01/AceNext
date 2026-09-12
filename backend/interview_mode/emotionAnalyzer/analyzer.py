from deepface import DeepFace
import numpy as np
import cv2

def analyze_frame(frame_bytes: bytes) -> dict:
    try:
        nparr = np.frombuffer(frame_bytes, np.uint8)
        frame = cv2.imdecode(nparr, cv2.IMREAD_COLOR)

        result = DeepFace.analyze(
            frame, actions=['emotion'],
            enforce_detection=False, silent=True
        )
        return {
            "dominant_emotion": result[0]['dominant_emotion'],
            "scores": result[0]['emotion']
        }
    except Exception as e:
        return {"error": str(e)}