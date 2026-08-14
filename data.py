import pandas as pd
from .mongo_client import get_db

def _oid_to_str(value):
    """Converts a MongoDB ObjectId (or None) to a plain string for easy merging in pandas."""
    return str(value) if value else None

def get_listings_df():
    db = get_db()
    listings = list(db.listings.find())

    if not listings:
        return pd.DataFrame(
            columns=["_id", "foodType", "quantity", "restaurant", "status", "priorityScore", "createdAt"]
        )

    df = pd.DataFrame(listings)
    df["_id"] = df["_id"].apply(_oid_to_str)
    df["restaurant"] = df["restaurant"].apply(_oid_to_str)
    df["createdAt"] = pd.to_datetime(df["createdAt"])

    # --- Data Cleaning step ---
    # Restaurants type foodType freely (e.g. "Rice and Curry" vs "rice and curry"),
    # which would otherwise be counted as two different categories in the charts.
    # Strip whitespace and normalize casing so these are correctly grouped together.
    # (Note: genuine spelling differences, e.g. "kadhi" vs "khadhi", are a separate
    # data-entry problem that normalization can't safely auto-correct - fixing that
    # requires either fuzzy matching, which risks merging genuinely different dishes,
    # or better input validation at entry time.)
    df["foodType"] = df["foodType"].astype(str).str.strip().str.title()

    return df

def get_users_df():
    db = get_db()
    users = list(db.users.find())

    if not users:
        return pd.DataFrame(columns=["_id", "name", "role", "isActive", "averageRating"])

    df = pd.DataFrame(users)
    df["_id"] = df["_id"].apply(_oid_to_str)
    return df

def get_pickups_df():
    db = get_db()
    pickups = list(db.pickuprequests.find())

    if not pickups:
        return pd.DataFrame(
            columns=["_id", "listing", "ngo", "volunteer", "status", "requestedAt", "completedAt"]
        )

    df = pd.DataFrame(pickups)
    df["_id"] = df["_id"].apply(_oid_to_str)
    df["listing"] = df["listing"].apply(_oid_to_str)
    df["ngo"] = df["ngo"].apply(_oid_to_str)
    df["volunteer"] = df["volunteer"].apply(_oid_to_str)
    df["requestedAt"] = pd.to_datetime(df["requestedAt"])
    if "completedAt" in df.columns:
        df["completedAt"] = pd.to_datetime(df["completedAt"])
    return df