"""
Trains a small CNN to classify food images as Fresh or Rotten.

Expects a folder structure like:
    dataset/
        fresh/
        rotten/

Usage:
    python train_freshness_model.py --data_dir data/train --epochs 8

Saves:
    - freshness_model.keras
    - training_history.png
"""

import argparse

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import tensorflow as tf
from tensorflow.keras import layers, models


def build_model(input_shape=(128, 128, 3)):
    model = models.Sequential([
        layers.Rescaling(1.0 / 255, input_shape=input_shape),
        layers.Conv2D(16, 3, activation="relu"),
        layers.MaxPooling2D(),
        layers.Conv2D(32, 3, activation="relu"),
        layers.MaxPooling2D(),
        layers.Conv2D(64, 3, activation="relu"),
        layers.MaxPooling2D(),
        layers.Flatten(),
        layers.Dense(64, activation="relu"),
        layers.Dropout(0.3),
        layers.Dense(1, activation="sigmoid"),  # 0 = fresh, 1 = rotten
    ])
    model.compile(optimizer="adam", loss="binary_crossentropy", metrics=["accuracy"])
    return model


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--data_dir", required=True)
    parser.add_argument("--epochs", type=int, default=8)
    parser.add_argument("--batch_size", type=int, default=32)
    parser.add_argument("--image_size", type=int, default=128)
    args = parser.parse_args()

    img_size = (args.image_size, args.image_size)

    train_ds = tf.keras.utils.image_dataset_from_directory(
        args.data_dir, validation_split=0.2, subset="training",
        seed=42, image_size=img_size, batch_size=args.batch_size,
    )
    val_ds = tf.keras.utils.image_dataset_from_directory(
        args.data_dir, validation_split=0.2, subset="validation",
        seed=42, image_size=img_size, batch_size=args.batch_size,
    )

    class_names = train_ds.class_names
    assert class_names == ["fresh", "rotten"], f"Expected ['fresh','rotten'], got: {class_names}"
    print(f"Class order: {class_names} (label 0 = fresh, label 1 = rotten)")

    train_ds = train_ds.prefetch(tf.data.AUTOTUNE)
    val_ds = val_ds.prefetch(tf.data.AUTOTUNE)

    model = build_model(input_shape=(args.image_size, args.image_size, 3))
    model.summary()

    history = model.fit(train_ds, validation_data=val_ds, epochs=args.epochs)

    final_val_acc = history.history["val_accuracy"][-1]
    print(f"\nFinal validation accuracy: {final_val_acc:.2%}")

    model.save("freshness_model.keras")
    print("Model saved to freshness_model.keras")

    fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(10, 4))
    ax1.plot(history.history["accuracy"], label="Train")
    ax1.plot(history.history["val_accuracy"], label="Validation")
    ax1.set_title("Accuracy over epochs")
    ax1.set_xlabel("Epoch")
    ax1.set_ylabel("Accuracy")
    ax1.legend()

    ax2.plot(history.history["loss"], label="Train")
    ax2.plot(history.history["val_loss"], label="Validation")
    ax2.set_title("Loss over epochs")
    ax2.set_xlabel("Epoch")
    ax2.set_ylabel("Loss")
    ax2.legend()

    fig.tight_layout()
    fig.savefig("training_history.png", dpi=120)
    print("Training history plot saved to training_history.png")


if __name__ == "__main__":
    main()