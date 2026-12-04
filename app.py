"""Flask web application for browsing and searching 100 well-known quotes."""

from __future__ import annotations

import csv
import io
from pathlib import Path
from typing import Any

from flask import Flask, Response, jsonify, render_template, request

from quotes_store import (
    DEFAULT_DATA_PATH,
    filter_quotes,
    get_metadata,
    get_random_quote,
    load_quotes,
)


def create_app(data_path: Path = DEFAULT_DATA_PATH) -> Flask:
    """Create and configure the Flask application."""
    app = Flask(__name__)
    quotes: list[dict[str, Any]] = load_quotes(data_path)
    metadata = get_metadata(quotes)

    @app.get("/")
    def index():
        return render_template("index.html", total_quotes=metadata["total"])

    @app.get("/api/meta")
    def api_meta():
        return jsonify(metadata)

    @app.get("/api/quotes/random")
    def api_random_quote():
        author = request.args.get("author", "")
        category = request.args.get("category", "")
        query = request.args.get("q", "")
        exclude_raw = request.args.get("exclude_id", "").strip()

        exclude_id: int | None = None
        if exclude_raw:
            try:
                exclude_id = int(exclude_raw)
            except ValueError:
                return jsonify({"error": "exclude_id must be an integer."}), 400

        quote = get_random_quote(
            quotes,
            author=author,
            category=category,
            exclude_id=exclude_id,
            query=query,
        )
        if quote is None:
            return jsonify({"error": "No matching quotes found."}), 404
        return jsonify(quote)

    @app.get("/api/quotes")
    def api_quotes():
        author = request.args.get("author", "")
        category = request.args.get("category", "")
        query = request.args.get("q", "")
        matches = filter_quotes(
            quotes, author=author, category=category, query=query
        )
        return jsonify({"count": len(matches), "quotes": matches})

    @app.get("/api/quotes/export.csv")
    def api_export_csv():
        author = request.args.get("author", "")
        category = request.args.get("category", "")
        query = request.args.get("q", "")
        matches = filter_quotes(
            quotes, author=author, category=category, query=query
        )

        buffer = io.StringIO()
        writer = csv.writer(buffer)
        writer.writerow(["id", "text", "author", "categories"])
        for quote in matches:
            writer.writerow(
                [
                    quote["id"],
                    quote["text"],
                    quote["author"],
                    ", ".join(quote["categories"]),
                ]
            )

        return Response(
            buffer.getvalue(),
            mimetype="text/csv; charset=utf-8",
            headers={
                "Content-Disposition": 'attachment; filename="famous-quotes.csv"'
            },
        )

    return app


app = create_app()


if __name__ == "__main__":
    app.run(debug=True, port=5000)
