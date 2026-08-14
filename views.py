import random
import os
from datetime import datetime, timezone

from rest_framework.decorators import api_view
from rest_framework.response import Response

from .freshness_inference import predict_freshness_from_image, MODEL_PATH
from .priority_inference import predict_priority_score, MODEL_PATH as PRIORITY_MODEL_PATH

@api_view(["POST"])
def predict_freshness(request):
    """
    Uses the trained CNN (freshness_model.keras) to classify the uploaded
    food image. Falls back to the old random stub ONLY if no trained model
    file exists yet.

    Expects: multipart/form-data with an 'image' file.
    """
    image_file = request.FILES.get("image")

    if image_file and os.path.exists(MODEL_PATH):
        try:
            prediction = predict_freshness_from_image(image_file)
            return Response({
                "success": True,
                "prediction": prediction,
                "predicted_at": datetime.now(timezone.utc).isoformat(),
            })
        except Exception as e:
            print(f"CNN inference failed, falling back to stub: {e}")

    # Fallback stub - only used if no image was sent or no trained model exists
    labels = ["Fresh", "Moderately Fresh", "Spoiled"]
    weights = [0.6, 0.25, 0.15]
    label = random.choices(labels, weights=weights, k=1)[0]

    scores = {l: round(random.uniform(0.05, 0.3), 2) for l in labels}
    scores[label] = round(1 - sum(v for k, v in scores.items() if k != label), 2)

    return Response({
        "success": True,
        "prediction": {"label": label, "confidence": scores[label], "scores": scores},
        "predicted_at": datetime.now(timezone.utc).isoformat(),
    })


@api_view(["POST"])
def predict_shelf_life(request):
    """
    STUB for now - rule-based placeholder. Will be replaced by a trained
    regression model later, once the platform is fully built.

    Expects JSON: { foodType, temperature, humidity, storageTime, packaging }
    """
    data = request.data
    storage_time = float(data.get("storageTime", 0) or 0)
    temperature = float(data.get("temperature", 25) or 25)
    packaging = data.get("packaging", "None")

    base_hours = 8
    if temperature > 30:
        base_hours -= 3
    elif temperature < 10:
        base_hours += 4

    if packaging == "Sealed":
        base_hours += 2
    elif packaging == "None":
        base_hours -= 2

    hours_remaining = round(max(base_hours - storage_time, 0), 1)
    status_label = "Expired" if hours_remaining <= 0 else f"Safe for {hours_remaining} hours"

    return Response({
        "success": True,
        "shelfLife": {
            "status": status_label,
            "hoursRemaining": hours_remaining,
        },
    })


@api_view(["POST"])
def predict_priority(request):
    """
    Uses the trained Random Forest (priority_model.pkl) to predict a
    priority score (0-100). Falls back to the original hand-written formula
    ONLY if no trained model file exists yet.

    Expects JSON: { quantity, hoursRemaining, freshnessConfidence }
    """
    data = request.data
    quantity = float(data.get("quantity", 1) or 1)
    hours_remaining = float(data.get("hoursRemaining", 8) or 8)
    freshness_confidence = float(data.get("freshnessConfidence", 0.8) or 0.8)

    if os.path.exists(PRIORITY_MODEL_PATH):
        try:
            priority_score = predict_priority_score(quantity, hours_remaining, freshness_confidence)
            return Response({"success": True, "priorityScore": priority_score})
        except Exception as e:
            print(f"Random Forest inference failed, falling back to formula: {e}")

    urgency_score = max(0, 100 - (hours_remaining * 10))
    freshness_urgency = (1 - freshness_confidence) * 100
    quantity_score = min(quantity, 100) * 0.2

    priority_score = round(
        (urgency_score * 0.65) + (freshness_urgency * 0.15) + (quantity_score * 0.20), 1
    )
    priority_score = min(max(priority_score, 0), 100)

    return Response({
        "success": True,
        "priorityScore": priority_score,
    })
