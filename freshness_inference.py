import os
import numpy as np
from PIL import Image
import tensorflow as tf

MODEL_PATH = os.path.join(os.path.dirname(__file__), "freshness_model.keras")
IMG_SIZE = (128, 128)

_model = None


def _get_model():
    global _model
    if _model is None:
        _model = tf.keras.models.load_model(MODEL_PATH)
    return _model


def predict_freshness_from_image(image_file):
    model = _get_model()

    img = Image.open(image_file).convert("RGB").resize(IMG_SIZE)
    arr = np.array(img, dtype=np.float32)
    arr = np.expand_dims(arr, axis=0)

    p_rotten = float(model.predict(arr, verbose=0)[0][0])
    p_fresh = 1.0 - p_rotten

    if p_fresh >= 0.66:
        label = "Fresh"
        confidence = round(p_fresh, 2)
    elif p_fresh >= 0.34:
        label = "Moderately Fresh"
        confidence = round(1.0 - abs(p_fresh - 0.5) * 2, 2)
    else:
        label = "Spoiled"
        confidence = round(p_rotten, 2)

    scores = {
        "Fresh": round(max(0.0, (p_fresh - 0.34) / 0.66), 2) if p_fresh > 0.34 else round(p_fresh * 0.3, 2),
        "Spoiled": round(max(0.0, (p_rotten - 0.34) / 0.66), 2) if p_rotten > 0.34 else round(p_rotten * 0.3, 2),
    }
    scores["Moderately Fresh"] = round(max(0.0, 1.0 - scores["Fresh"] - scores["Spoiled"]), 2)

    return {"label": label, "confidence": confidence, "scores": scores}