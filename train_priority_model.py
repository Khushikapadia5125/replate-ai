"""
Trains a Random Forest Regressor to predict a listing's pickup priority score
(0-100), replacing the earlier hand-written formula.

Why synthetic training data:
    We don't yet have enough real historical pickup data (with a ground-truth
    "was this actually urgent" label) to train from directly - the platform
    is new. Instead, we generate a large set of realistic (quantity,
    hoursRemaining, freshnessConfidence) combinations, label each one using
    our domain-expert-defined scoring rule (the same logic the old formula
    used) PLUS random noise to simulate real-world label imprecision, and
    train the Random Forest to learn that underlying relationship from
    examples rather than hard-coded if/else logic. This is standard practice
    when a new system has no historical labels yet.

Usage:
    python train_priority_model.py

Saves:
    - priority_model.pkl        (trained Random Forest)
    - priority_model_eval.png   (actual vs predicted + feature importance plots)
"""

import numpy as np
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from sklearn.ensemble import RandomForestRegressor
from sklearn.model_selection import train_test_split
from sklearn.metrics import mean_absolute_error, r2_score
import joblib

FEATURE_NAMES = ["quantity", "hoursRemaining", "freshnessConfidence"]
N_SAMPLES = 2000
RANDOM_SEED = 42


def domain_rule_score(quantity, hours_remaining, freshness_confidence):
    urgency_score = max(0, 100 - (hours_remaining * 10))
    freshness_urgency = (1 - freshness_confidence) * 100
    quantity_score = min(quantity, 100) * 0.2
    score = (urgency_score * 0.65) + (freshness_urgency * 0.15) + (quantity_score * 0.20)
    return min(max(score, 0), 100)


def generate_training_data(n_samples=N_SAMPLES, seed=RANDOM_SEED):
    rng = np.random.default_rng(seed)

    quantity = rng.uniform(1, 100, n_samples)
    hours_remaining = rng.uniform(0, 12, n_samples)
    freshness_confidence = rng.uniform(0, 1, n_samples)

    labels = np.array([
        domain_rule_score(q, h, f)
        for q, h, f in zip(quantity, hours_remaining, freshness_confidence)
    ])

    noise = rng.normal(0, 3, n_samples)
    labels = np.clip(labels + noise, 0, 100)

    X = np.column_stack([quantity, hours_remaining, freshness_confidence])
    return X, labels


def main():
    X, y = generate_training_data()

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=RANDOM_SEED
    )
    print(f"Train samples: {len(X_train)}, Test samples: {len(X_test)}")

    model = RandomForestRegressor(n_estimators=150, max_depth=8, random_state=RANDOM_SEED)
    model.fit(X_train, y_train)

    y_pred = model.predict(X_test)
    mae = mean_absolute_error(y_test, y_pred)
    r2 = r2_score(y_test, y_pred)
    print(f"\nTest MAE: {mae:.2f} points (out of 100)")
    print(f"Test R^2: {r2:.4f}")

    joblib.dump(model, "priority_model.pkl")
    print("\nModel saved to priority_model.pkl")

    fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(11, 4.5))

    ax1.scatter(y_test, y_pred, alpha=0.4, s=15, color="#1b4332")
    ax1.plot([0, 100], [0, 100], "r--", linewidth=1)
    ax1.set_xlabel("Actual priority score")
    ax1.set_ylabel("Predicted priority score")
    ax1.set_title(f"Actual vs Predicted (R\u00b2={r2:.3f})")

    importances = model.feature_importances_
    ax2.barh(FEATURE_NAMES, importances, color="#e3a72f")
    ax2.set_xlabel("Importance")
    ax2.set_title("Feature Importance")

    fig.tight_layout()
    fig.savefig("priority_model_eval.png", dpi=120)
    print("Evaluation plot saved to priority_model_eval.png")


if __name__ == "__main__":
    main()