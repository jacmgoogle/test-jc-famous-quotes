# Famous Quotes

A lightweight web application built with **Python Flask**, **HTML**, **CSS**, and **plain vanilla JavaScript** (no frontend frameworks or build tools) for exploring 100 well-known quotes.

## Features

- **Random Quote Display**: Loads a random quote on startup and avoids repeating the current quote on consecutive clicks when multiple matches exist.
- **Author & Keyword Search**: Live, case-insensitive search across both author names (with `<datalist>` autocomplete across 59 authors) and quote text.
- **Category Filtering**: Interactive category chips across 10 curated categories (`Courage`, `Creativity`, `Happiness`, `Inspiration`, `Leadership`, `Life`, `Perseverance`, `Science`, `Success`, `Wisdom`).
- **Combined Filtering**: Combine author search and category filters to narrow both the random quote pool and the matching results list.
- **Copy to Clipboard**: Copy button on the featured quote and every individual quote card.
- **Export to CSV**: Export all 100 quotes—or the currently filtered subset—as a downloadable CSV file.

## Project Structure

```text
famous-quotes/
├── app.py                  # Flask application & JSON API routes
├── quotes_store.py         # Data loading, filtering, random selection & metadata helpers
├── data/
│   └── quotes.json         # 100 curated well-known quotes
├── templates/
│   └── index.html          # Single-page HTML5 frontend
├── static/
│   ├── styles.css          # Responsive editorial styling
│   └── app.js              # Vanilla JS client
├── tests/
│   └── test_app.py         # Automated pytest suite
├── pytest.ini              # Pytest configuration
├── requirements.txt        # Python dependencies
└── LICENSE                 # Project license
```

## Getting Started

### Prerequisites

- Python 3.10+

### Setup & Run

```bash
git clone git@github.com:jacmgoogle/test-jc-famous-quotes.git
cd test-jc-famous-quotes

python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
.venv/bin/python app.py
```

Open `http://127.0.0.1:5000` in your browser.

## API Endpoints

| Endpoint | Method | Query Parameters | Description |
| :--- | :--- | :--- | :--- |
| `/` | `GET` | — | Renders the web UI |
| `/api/meta` | `GET` | — | Returns total quote count, sorted categories with counts, and sorted authors with counts |
| `/api/quotes/random` | `GET` | `q`, `author`, `category`, `exclude_id` | Returns a single random matching quote (`404` if none match) |
| `/api/quotes` | `GET` | `q`, `author`, `category` | Returns `{ "count": N, "quotes": [...] }` matching the filters |
| `/api/quotes/export.csv` | `GET` | `q`, `author`, `category` | Downloads matching quotes (or all 100 unfiltered) as a CSV file |

## Running Tests

```bash
.venv/bin/pytest -v
```

## License

See [LICENSE](LICENSE) for details.
