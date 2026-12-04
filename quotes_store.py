"""Data loading, filtering, random selection, and metadata helpers for quotes."""

from __future__ import annotations

import json
import random
from collections import Counter
from pathlib import Path
from typing import Any

DEFAULT_DATA_PATH = Path(__file__).resolve().parent / "data" / "quotes.json"


def load_quotes(path: Path = DEFAULT_DATA_PATH) -> list[dict[str, Any]]:
    """Load and return the list of quotes from a JSON file."""
    with Path(path).open("r", encoding="utf-8") as fh:
        quotes = json.load(fh)
    if not isinstance(quotes, list):
        raise ValueError("Quotes dataset must be a JSON array.")
    return quotes


def filter_quotes(
    quotes: list[dict[str, Any]],
    author: str = "",
    category: str = "",
    query: str = "",
) -> list[dict[str, Any]]:
    """Filter quotes by author substring, general keyword (author or text), and/or category."""
    author_query = author.strip().lower()
    category_query = category.strip().lower()
    keyword_query = query.strip().lower()

    results: list[dict[str, Any]] = []
    for quote in quotes:
        if author_query and author_query not in quote["author"].lower():
            continue
        if keyword_query and (
            keyword_query not in quote["author"].lower()
            and keyword_query not in quote["text"].lower()
        ):
            continue
        if category_query and not any(
            cat.lower() == category_query for cat in quote["categories"]
        ):
            continue
        results.append(quote)
    return results


def get_random_quote(
    quotes: list[dict[str, Any]],
    author: str = "",
    category: str = "",
    exclude_id: int | None = None,
    query: str = "",
) -> dict[str, Any] | None:
    """Return a random matching quote, avoiding exclude_id when alternatives exist."""
    candidates = filter_quotes(
        quotes, author=author, category=category, query=query
    )
    if not candidates:
        return None
    if exclude_id is not None and len(candidates) > 1:
        filtered = [q for q in candidates if q["id"] != exclude_id]
        if filtered:
            candidates = filtered
    return random.choice(candidates)


def get_metadata(quotes: list[dict[str, Any]]) -> dict[str, Any]:
    """Return total count plus sorted category and author summaries with counts."""
    category_counts: Counter[str] = Counter()
    author_counts: Counter[str] = Counter()

    for quote in quotes:
        author_counts[quote["author"]] += 1
        for category in quote["categories"]:
            category_counts[category] += 1

    categories = [
        {"name": name, "count": category_counts[name]}
        for name in sorted(category_counts)
    ]
    authors = [
        {"name": name, "count": author_counts[name]}
        for name in sorted(author_counts)
    ]

    return {
        "total": len(quotes),
        "categories": categories,
        "authors": authors,
    }
