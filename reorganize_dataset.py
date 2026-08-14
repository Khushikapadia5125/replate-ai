"""
The Kaggle "Fruits fresh and rotten for classification" dataset ships as:
    dataset/train/freshapples/, dataset/train/rottenapples/,
    dataset/train/freshbanana/, dataset/train/rottenbanana/, ... etc.

This script merges all "fresh*" folders into one "fresh/" folder and all
"rotten*" folders into one "rotten/" folder, copying images into the
structure train_freshness_model.py expects:

    data/
        train/fresh/
        train/rotten/
        val/fresh/
        val/rotten/

Run with:
    python reorganize_dataset.py
"""

import os
import shutil

SOURCE_DIR = "dataset"   # the folder containing "train" and "test"
OUTPUT_DIR = "data"

# Kaggle's folder is called "test" - we use it as our "val" split
SPLIT_MAP = {"train": "train", "test": "val"}


def reorganize():
    for kaggle_split, our_split in SPLIT_MAP.items():
        src_split_dir = os.path.join(SOURCE_DIR, kaggle_split)
        if not os.path.isdir(src_split_dir):
            print(f"Skipping missing folder: {src_split_dir}")
            continue

        for folder_name in os.listdir(src_split_dir):
            src_folder = os.path.join(src_split_dir, folder_name)
            if not os.path.isdir(src_folder):
                continue

            if folder_name.lower().startswith("fresh"):
                target_class = "fresh"
            elif folder_name.lower().startswith("rotten"):
                target_class = "rotten"
            else:
                print(f"Skipping unrecognized folder: {folder_name}")
                continue

            dest_dir = os.path.join(OUTPUT_DIR, our_split, target_class)
            os.makedirs(dest_dir, exist_ok=True)

            for filename in os.listdir(src_folder):
                src_path = os.path.join(src_folder, filename)
                dest_path = os.path.join(dest_dir, f"{folder_name}_{filename}")
                shutil.copy2(src_path, dest_path)

            print(f"Copied {folder_name} -> {our_split}/{target_class}")

    print("\nDone. Check the data/ folder before training.")


if __name__ == "__main__":
    reorganize()