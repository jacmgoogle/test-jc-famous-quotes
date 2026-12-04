"""Automated tests for the Famous Quotes dataset and Flask API."""

from __future__ import annotations

import csv
import io

import pytest

from app import create_app
from quotes_store import load_quotes


@pytest.fixture()
def client():
    app = create_app()
    app.config["TESTING"] = True
    return app.test_client()


def test_dataset_has_100_valid_unique_quotes():
    quotes = load_quotes()
    assert len(quotes) == 100

    ids = [q["id"] for q in quotes]
    assert ids == list(range(1, 101))

    texts = [q["text"].strip() for q in quotes]
    assert all(texts)
    assert len(set(texts)) == 100

    for quote in quotes:
        assert isinstance(quote["author"], str) and quote["author"].strip()
        assert isinstance(quote["categories"], list) and len(quote["categories"]) >= 1
        assert all(isinstance(c, str) and c.strip() for c in quote["categories"])


def test_index_route_returns_html(client):
    res = client.get("/")
    assert res.status_code == 200
    html = res.get_data(as_text=True)
    assert "Famous Quotes" in html
    assert "100 quotes" in html
    assert "Copy to Clipboard" in html
    assert "Export to CSV" in html
    assert 'id="theme-toggle"' in html
    assert "/static/app.js" in html
    assert "/static/styles.css" in html


def test_meta_endpoint(client):
    res = client.get("/api/meta")
    assert res.status_code == 200
    data = res.get_json()
    assert data["total"] == 100
    assert len(data["categories"]) >= 5
    assert len(data["authors"]) >= 20
    assert [c["name"] for c in data["categories"]] == sorted(
        c["name"] for c in data["categories"]
    )


def test_random_quote_unfiltered_and_exclude_id(client):
    res = client.get("/api/quotes/random")
    assert res.status_code == 200
    quote = res.get_json()
    assert {"id", "text", "author", "categories"} <= set(quote.keys())

    # Requesting random with exclude_id should return a different quote
    for _ in range(10):
        res2 = client.get(f"/api/quotes/random?exclude_id={quote['id']}")
        assert res2.status_code == 200
        assert res2.get_json()["id"] != quote["id"]


def test_random_quote_invalid_exclude_id_returns_400(client):
    res = client.get("/api/quotes/random?exclude_id=not-a-number")
    assert res.status_code == 400
    assert "error" in res.get_json()


def test_random_quote_with_filters_and_404(client):
    res = client.get("/api/quotes/random?author=einstein&category=science")
    assert res.status_code == 200
    quote = res.get_json()
    assert "einstein" in quote["author"].lower()
    assert "Science" in quote["categories"]

    res_missing = client.get("/api/quotes/random?author=NonexistentAuthorXYZ")
    assert res_missing.status_code == 404
    assert "error" in res_missing.get_json()


def test_quotes_search_by_author_and_category(client):
    all_res = client.get("/api/quotes")
    assert all_res.status_code == 200
    assert all_res.get_json()["count"] == 100

    author_res = client.get("/api/quotes?author=einstein")
    assert author_res.status_code == 200
    author_data = author_res.get_json()
    assert author_data["count"] >= 3
    assert all("einstein" in q["author"].lower() for q in author_data["quotes"])

    cat_res = client.get("/api/quotes?category=SCIENCE")
    assert cat_res.status_code == 200
    cat_data = cat_res.get_json()
    assert cat_data["count"] >= 5
    assert all("Science" in q["categories"] for q in cat_data["quotes"])

    combined_res = client.get("/api/quotes?author=einstein&category=science")
    assert combined_res.status_code == 200
    combined_data = combined_res.get_json()
    assert combined_data["count"] >= 2
    assert all(
        "einstein" in q["author"].lower() and "Science" in q["categories"]
        for q in combined_data["quotes"]
    )


def test_export_csv_unfiltered_and_filtered(client):
    res = client.get("/api/quotes/export.csv")
    assert res.status_code == 200
    assert res.mimetype == "text/csv"
    assert "famous-quotes.csv" in res.headers.get("Content-Disposition", "")

    rows = list(csv.reader(io.StringIO(res.get_data(as_text=True))))
    assert rows[0] == ["id", "text", "author", "categories"]
    assert len(rows) == 101  # header + 100 quotes

    filtered_res = client.get("/api/quotes/export.csv?author=einstein&category=science")
    assert filtered_res.status_code == 200
    filtered_rows = list(csv.reader(io.StringIO(filtered_res.get_data(as_text=True))))
    assert filtered_rows[0] == ["id", "text", "author", "categories"]
    assert len(filtered_rows) >= 3  # header + at least 2 Einstein science quotes
    assert all("einstein" in row[2].lower() for row in filtered_rows[1:])
    assert all("science" in row[3].lower() for row in filtered_rows[1:])


def test_keyword_search_across_text_and_author(client):
    res = client.get("/api/quotes?q=imagination")
    assert res.status_code == 200
    data = res.get_json()
    assert data["count"] >= 2
    assert all(
        "imagination" in q["text"].lower() or "imagination" in q["author"].lower()
        for q in data["quotes"]
    )

    random_res = client.get("/api/quotes/random?q=imagination&category=science")
    assert random_res.status_code == 200
    quote = random_res.get_json()
    assert "imagination" in quote["text"].lower()
    assert "Science" in quote["categories"]

    csv_res = client.get("/api/quotes/export.csv?q=imagination")
    assert csv_res.status_code == 200
    rows = list(csv.reader(io.StringIO(csv_res.get_data(as_text=True))))
    assert len(rows) == data["count"] + 1
