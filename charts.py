import base64
import io

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import seaborn as sns
import pandas as pd

FOREST = "#1b4332"
FOREST_LIGHT = "#2d6a4f"
AMBER = "#e3a72f"
CLAY = "#c9705a"
CHARCOAL = "#22261f"

sns.set_theme(style="whitegrid")
plt.rcParams["font.family"] = "sans-serif"
plt.rcParams["axes.edgecolor"] = "#e0ddd2"
plt.rcParams["text.color"] = CHARCOAL
plt.rcParams["axes.labelcolor"] = CHARCOAL
plt.rcParams["xtick.color"] = CHARCOAL
plt.rcParams["ytick.color"] = CHARCOAL


def _fig_to_base64(fig):
    buffer = io.BytesIO()
    fig.savefig(buffer, format="png", bbox_inches="tight", dpi=110, transparent=True)
    plt.close(fig)
    buffer.seek(0)
    encoded = base64.b64encode(buffer.read()).decode("utf-8")
    return f"data:image/png;base64,{encoded}"


def _empty_chart(message="No data yet"):
    fig, ax = plt.subplots(figsize=(6, 3.5))
    ax.text(0.5, 0.5, message, ha="center", va="center", fontsize=12, color=CHARCOAL)
    ax.axis("off")
    return _fig_to_base64(fig)


def monthly_donations_chart(listings_df):
    if listings_df.empty:
        return _empty_chart("No listings yet")

    monthly = listings_df.set_index("createdAt").resample("ME").size()
    if monthly.empty:
        return _empty_chart("No listings yet")

    labels = monthly.index.strftime("%b %Y")

    fig, ax = plt.subplots(figsize=(7, 4))
    ax.bar(labels, monthly.values, color=FOREST)
    ax.set_title("Monthly Food Listings", fontsize=13, fontweight="bold", color=FOREST)
    ax.set_ylabel("Listings created")
    plt.xticks(rotation=30, ha="right")
    fig.tight_layout()
    return _fig_to_base64(fig)


def top_restaurants_chart(listings_df, users_df):
    if listings_df.empty or users_df.empty:
        return _empty_chart("No listings yet")

    merged = listings_df.merge(
        users_df[["_id", "name"]], left_on="restaurant", right_on="_id", how="left"
    )
    totals = merged.groupby("name")["quantity"].sum().sort_values(ascending=False).head(5)

    if totals.empty:
        return _empty_chart("No listings yet")

    fig, ax = plt.subplots(figsize=(7, 4))
    sns.barplot(x=totals.values, y=totals.index, ax=ax, color=FOREST_LIGHT)
    ax.set_title("Top Donating Restaurants", fontsize=13, fontweight="bold", color=FOREST)
    ax.set_xlabel("Total servings donated")
    ax.set_ylabel("")
    fig.tight_layout()
    return _fig_to_base64(fig)


def food_categories_chart(listings_df):
    if listings_df.empty:
        return _empty_chart("No listings yet")

    counts = listings_df["foodType"].value_counts().head(6)

    fig, ax = plt.subplots(figsize=(7, 4))
    sns.barplot(x=counts.values, y=counts.index, ax=ax, color=AMBER)
    ax.set_title("Most Common Food Types", fontsize=13, fontweight="bold", color=FOREST)
    ax.set_xlabel("Number of listings")
    ax.set_ylabel("")
    fig.tight_layout()
    return _fig_to_base64(fig)


def status_breakdown_chart(listings_df):
    if listings_df.empty:
        return _empty_chart("No listings yet")

    counts = listings_df["status"].value_counts()
    colors_map = {
        "Completed": FOREST,
        "Available": FOREST_LIGHT,
        "Accepted": AMBER,
        "Requested": "#e9c46a",
        "Pending Prediction": "#d9d5c7",
        "Expired": CLAY,
    }
    colors = [colors_map.get(status, "#cccccc") for status in counts.index]

    fig, ax = plt.subplots(figsize=(5.5, 4.5))
    ax.pie(counts.values, labels=counts.index, autopct="%1.0f%%", colors=colors, startangle=90,
           textprops={"fontsize": 9, "color": CHARCOAL})
    ax.set_title("Listing Status Breakdown", fontsize=13, fontweight="bold", color=FOREST)
    fig.tight_layout()
    return _fig_to_base64(fig)


def ngo_performance_chart(pickups_df, users_df):
    if pickups_df.empty or users_df.empty:
        return _empty_chart("No completed pickups yet")

    completed = pickups_df[pickups_df["status"] == "Completed"]
    if completed.empty:
        return _empty_chart("No completed pickups yet")

    merged = completed.merge(users_df[["_id", "name"]], left_on="ngo", right_on="_id", how="left")
    counts = merged.groupby("name").size().sort_values(ascending=False).head(5)

    fig, ax = plt.subplots(figsize=(7, 4))
    sns.barplot(x=counts.values, y=counts.index, ax=ax, color=FOREST)
    ax.set_title("NGO Performance (Completed Pickups)", fontsize=13, fontweight="bold", color=FOREST)
    ax.set_xlabel("Completed pickups")
    ax.set_ylabel("")
    ax.xaxis.get_major_locator().set_params(integer=True)
    fig.tight_layout()
    return _fig_to_base64(fig)