(() => {
  "use strict";

  const state = {
    query: "",
    category: "",
    currentQuote: null,
    matchingQuotes: [],
    totalQuotes: 0,
    showAllUnfiltered: false,
    debounceTimer: null,
  };

  const els = {
    quoteCard: document.querySelector(".quote-card"),
    quoteText: document.getElementById("quote-text"),
    quoteAuthor: document.getElementById("quote-author"),
    quoteCategories: document.getElementById("quote-categories"),
    filterStatus: document.getElementById("filter-status"),
    randomBtn: document.getElementById("random-btn"),
    copyBtn: document.getElementById("copy-btn"),
    authorInput: document.getElementById("author-input"),
    authorList: document.getElementById("author-list"),
    clearBtn: document.getElementById("clear-btn"),
    categoryChips: document.getElementById("category-chips"),
    resultsHeading: document.getElementById("results-heading"),
    exportCsvBtn: document.getElementById("export-csv-btn"),
    toggleAllBtn: document.getElementById("toggle-all-btn"),
    emptyState: document.getElementById("empty-state"),
    resultsGrid: document.getElementById("results-grid"),
    totalBadge: document.getElementById("total-badge"),
    themeToggle: document.getElementById("theme-toggle"),
    themeToggleLabel: document.getElementById("theme-toggle-label"),
  };

  function hasActiveFilters() {
    return Boolean(state.query.trim() || state.category.trim());
  }

  function buildFilterParams(extra = {}) {
    const params = new URLSearchParams();
    if (state.query.trim()) params.set("q", state.query.trim());
    if (state.category.trim()) params.set("category", state.category.trim());
    Object.entries(extra).forEach(([key, value]) => {
      if (value !== null && value !== undefined && value !== "") {
        params.set(key, String(value));
      }
    });
    return params;
  }

  function renderFeaturedQuote(quote) {
    state.currentQuote = quote;
    els.quoteCategories.textContent = "";

    if (!quote) {
      els.quoteText.textContent = "No quotes match your current filters.";
      els.quoteAuthor.textContent = "";
      els.copyBtn.disabled = true;
      els.randomBtn.disabled = true;
      updateFilterStatus();
      highlightFeaturedCard();
      return;
    }

    els.quoteText.textContent = quote.text;
    els.quoteAuthor.textContent = `— ${quote.author}`;
    els.copyBtn.disabled = false;
    els.randomBtn.disabled = false;

    quote.categories.forEach((cat) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "tag";
      btn.textContent = cat;
      btn.title = `Filter by ${cat}`;
      btn.addEventListener("click", () => selectCategory(cat));
      els.quoteCategories.appendChild(btn);
    });

    updateFilterStatus();
    highlightFeaturedCard();
  }

  function updateFilterStatus() {
    const count = state.matchingQuotes.length;
    if (!hasActiveFilters()) {
      els.filterStatus.textContent = `Drawing from all ${state.totalQuotes || count} quotes`;
      return;
    }

    const parts = [];
    if (state.query.trim()) parts.push(`search "${state.query.trim()}"`);
    if (state.category.trim()) parts.push(`category "${state.category.trim()}"`);
    const label = count === 1 ? "1 matching quote" : `${count} matching quotes`;
    els.filterStatus.textContent = `${label} for ${parts.join(" & ")}`;
  }

  function highlightFeaturedCard() {
    const featuredId = state.currentQuote ? String(state.currentQuote.id) : null;
    els.resultsGrid.querySelectorAll(".result-card").forEach((card) => {
      card.classList.toggle("is-featured", card.dataset.quoteId === featuredId);
    });
  }

  function renderCategoryChips(categories) {
    els.categoryChips.textContent = "";

    const allBtn = createChip("All", state.totalQuotes, "");
    els.categoryChips.appendChild(allBtn);

    categories.forEach(({ name, count }) => {
      els.categoryChips.appendChild(createChip(name, count, name));
    });

    updateActiveChipStyles();
  }

  function createChip(label, count, value) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "chip";
    btn.dataset.category = value;

    const textNode = document.createTextNode(label);
    const countSpan = document.createElement("span");
    countSpan.className = "chip-count";
    countSpan.textContent = `(${count})`;

    btn.appendChild(textNode);
    btn.appendChild(countSpan);
    btn.addEventListener("click", () => selectCategory(value));
    return btn;
  }

  function updateActiveChipStyles() {
    els.categoryChips.querySelectorAll(".chip").forEach((chip) => {
      const isActive = chip.dataset.category === state.category;
      chip.classList.toggle("is-active", isActive);
      chip.setAttribute("aria-pressed", String(isActive));
    });
  }

  function renderAuthorDatalist(authors) {
    els.authorList.textContent = "";
    authors.forEach(({ name }) => {
      const option = document.createElement("option");
      option.value = name;
      els.authorList.appendChild(option);
    });
  }

  function renderResultsList() {
    const active = hasActiveFilters();
    els.clearBtn.hidden = !active;
    els.resultsGrid.textContent = "";
    els.exportCsvBtn.disabled = state.matchingQuotes.length === 0;

    const shouldRenderList = active || state.showAllUnfiltered;
    els.toggleAllBtn.hidden = active;
    els.toggleAllBtn.textContent = state.showAllUnfiltered
      ? "Hide all quotes"
      : `Show all ${state.totalQuotes} quotes`;

    if (active) {
      const count = state.matchingQuotes.length;
      els.resultsHeading.textContent =
        count === 1 ? "Matching Quotes (1)" : `Matching Quotes (${count})`;
    } else {
      els.resultsHeading.textContent = state.showAllUnfiltered
        ? `All Quotes (${state.matchingQuotes.length})`
        : "Browse Quotes";
    }

    if (!shouldRenderList) {
      els.emptyState.hidden = true;
      return;
    }

    if (state.matchingQuotes.length === 0) {
      els.emptyState.hidden = false;
      return;
    }

    els.emptyState.hidden = true;
    const fragment = document.createDocumentFragment();

    state.matchingQuotes.forEach((quote) => {
      const card = document.createElement("article");
      card.className = "result-card";
      card.tabIndex = 0;
      card.dataset.quoteId = String(quote.id);

      const textEl = document.createElement("p");
      textEl.className = "result-quote";
      textEl.textContent = `“${quote.text}”`;

      const footer = document.createElement("div");
      footer.className = "result-footer";

      const authorEl = document.createElement("span");
      authorEl.className = "result-author";
      authorEl.textContent = quote.author;

      const tagsEl = document.createElement("div");
      tagsEl.className = "result-tags";
      quote.categories.forEach((cat) => {
        const tag = document.createElement("span");
        tag.className = "mini-tag";
        tag.textContent = cat;
        tagsEl.appendChild(tag);
      });

      const actionsEl = document.createElement("div");
      actionsEl.className = "result-actions";

      const copyBtn = document.createElement("button");
      copyBtn.type = "button";
      copyBtn.className = "card-copy-btn";
      copyBtn.textContent = "Copy to Clipboard";
      copyBtn.addEventListener("click", (event) => {
        event.stopPropagation();
        copyQuoteToClipboard(quote, copyBtn);
      });

      actionsEl.appendChild(copyBtn);
      footer.appendChild(authorEl);
      footer.appendChild(tagsEl);
      card.appendChild(textEl);
      card.appendChild(footer);
      card.appendChild(actionsEl);

      const selectCard = () => {
        renderFeaturedQuote(quote);
        els.quoteCard.scrollIntoView({ behavior: "smooth", block: "nearest" });
      };

      card.addEventListener("click", selectCard);
      card.addEventListener("keydown", (event) => {
        if (event.target === card && (event.key === "Enter" || event.key === " ")) {
          event.preventDefault();
          selectCard();
        }
      });

      fragment.appendChild(card);
    });

    els.resultsGrid.appendChild(fragment);
    highlightFeaturedCard();
  }

  async function fetchRandomQuote() {
    els.quoteCard.classList.add("is-loading");
    try {
      const excludeId = state.currentQuote ? state.currentQuote.id : null;
      const params = buildFilterParams({ exclude_id: excludeId });
      const res = await fetch(`/api/quotes/random?${params.toString()}`);

      if (res.status === 404) {
        renderFeaturedQuote(null);
        return;
      }
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const quote = await res.json();
      renderFeaturedQuote(quote);
    } catch (err) {
      els.quoteText.textContent = "Unable to load quote. Please try again.";
      els.quoteAuthor.textContent = "";
      console.error("Failed to fetch random quote:", err);
    } finally {
      els.quoteCard.classList.remove("is-loading");
    }
  }

  async function fetchMatchingQuotes() {
    const params = buildFilterParams();
    const res = await fetch(`/api/quotes?${params.toString()}`);
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    const data = await res.json();
    state.matchingQuotes = data.quotes;
    renderResultsList();
    updateFilterStatus();
  }

  async function applyFilters() {
    try {
      await fetchMatchingQuotes();
      const stillMatches =
        state.currentQuote &&
        state.matchingQuotes.some((q) => q.id === state.currentQuote.id);

      if (!stillMatches) {
        await fetchRandomQuote();
      } else {
        updateFilterStatus();
      }
    } catch (err) {
      console.error("Failed to apply filters:", err);
    }
  }

  function selectCategory(category) {
    state.category = category;
    updateActiveChipStyles();
    applyFilters();
  }

  function clearFilters() {
    state.query = "";
    state.category = "";
    els.authorInput.value = "";
    updateActiveChipStyles();
    applyFilters();
  }

  async function copyQuoteToClipboard(quote, buttonEl) {
    if (!quote) return;
    const formatted = `"${quote.text}" — ${quote.author}`;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(formatted);
      } else {
        const helper = document.createElement("textarea");
        helper.value = formatted;
        helper.setAttribute("readonly", "");
        helper.style.position = "fixed";
        helper.style.opacity = "0";
        document.body.appendChild(helper);
        helper.select();
        document.execCommand("copy");
        document.body.removeChild(helper);
      }
      const original = buttonEl.dataset.originalLabel || buttonEl.textContent;
      buttonEl.dataset.originalLabel = original;
      buttonEl.textContent = "Copied!";
      clearTimeout(Number(buttonEl.dataset.copyTimer));
      const timerId = setTimeout(() => {
        buttonEl.textContent = original;
      }, 1400);
      buttonEl.dataset.copyTimer = String(timerId);
    } catch (err) {
      console.error("Clipboard copy failed:", err);
    }
  }

  function exportQuotesToCsv() {
    if (state.matchingQuotes.length === 0) return;
    const params = buildFilterParams();
    const query = params.toString();
    const url = query ? `/api/quotes/export.csv?${query}` : "/api/quotes/export.csv";
    const link = document.createElement("a");
    link.href = url;
    link.download = "famous-quotes.csv";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  function applyTheme(theme) {
    const isDark = theme === "dark";
    document.documentElement.dataset.theme = isDark ? "dark" : "light";
    if (els.themeToggle) {
      els.themeToggle.setAttribute("aria-checked", String(isDark));
    }
    if (els.themeToggleLabel) {
      els.themeToggleLabel.textContent = isDark ? "Dark mode" : "Light mode";
    }
  }

  function initTheme() {
    const current = document.documentElement.dataset.theme === "dark" ? "dark" : "light";
    applyTheme(current);
    if (els.themeToggle) {
      els.themeToggle.addEventListener("click", () => {
        const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
        applyTheme(next);
        try {
          localStorage.setItem("theme", next);
        } catch (err) {
          // Ignore storage errors in restricted browsing modes
        }
      });
    }
  }

  function bindEvents() {
    els.randomBtn.addEventListener("click", fetchRandomQuote);
    els.copyBtn.addEventListener("click", () =>
      copyQuoteToClipboard(state.currentQuote, els.copyBtn)
    );
    els.exportCsvBtn.addEventListener("click", exportQuotesToCsv);
    els.clearBtn.addEventListener("click", clearFilters);

    els.toggleAllBtn.addEventListener("click", () => {
      state.showAllUnfiltered = !state.showAllUnfiltered;
      renderResultsList();
    });

    els.authorInput.addEventListener("input", () => {
      clearTimeout(state.debounceTimer);
      state.debounceTimer = setTimeout(() => {
        state.query = els.authorInput.value;
        applyFilters();
      }, 200);
    });

    els.authorInput.addEventListener("keydown", (event) => {
      if (event.key === "Enter") {
        clearTimeout(state.debounceTimer);
        state.query = els.authorInput.value;
        applyFilters();
      }
    });
  }

  async function init() {
    initTheme();
    bindEvents();
    try {
      const metaRes = await fetch("/api/meta");
      if (!metaRes.ok) throw new Error(`HTTP ${metaRes.status}`);
      const meta = await metaRes.json();
      state.totalQuotes = meta.total;
      els.totalBadge.textContent = `${meta.total} quotes`;
      renderCategoryChips(meta.categories);
      renderAuthorDatalist(meta.authors);

      await Promise.all([fetchMatchingQuotes(), fetchRandomQuote()]);
    } catch (err) {
      els.quoteText.textContent = "Unable to initialize the quotes app.";
      console.error("Initialization error:", err);
    }
  }

  document.addEventListener("DOMContentLoaded", init);
})();
