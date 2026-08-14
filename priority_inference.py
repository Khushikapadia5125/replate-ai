import os
import numpy as np
import joblib

MODEL_PATH = os.path.join(os.path.dirname(__file__), "priority_model.pkl")

_model = None


def _get_model():
    global _model
    if _model is None:
        _model = joblib.load(MODEL_PATH)
    return _model


def predict_priority_score(quantity, hours_remaining, freshness_confidence):
    model = _get_model()
    X = np.array([[quantity, hours_remaining, freshness_confidence]])
    score = float(model.predict(X)[0])
    return round(min(max(score, 0), 100), 1)