(function () {
  const state = {
    activeTab: "ALL", // ALL | 01 | 02 | 03
    query: "",
    largeText: false,
    openLyrics: new Set(["01", "02", "03"]),
  };

  const els = {
    btnFontSize: document.getElementById("btnFontSize"),
    btnToggleAll: document.getElementById("btnToggleAll"),
    modeTabs: Array.from(document.querySelectorAll(".mode-tab")),
    searchInput: document.getElementById("searchInput"),
    btnClearSearch: document.getElementById("btnClearSearch"),
    resultCount: document.getElementById("resultCount"),
    songList: document.getElementById("songList"),
  };

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function matchesQuery(song, q) {
    if (!q) return true;
    const hay = [song.song, song.tune, song.yuji, song.deity, song.chorusNote, song.lyrics]
      .join("\n")
      .toLowerCase();
    return hay.includes(q);
  }

  function syncToggleAllButton(visibleSongs) {
    const allOpen =
      visibleSongs.length > 0 && visibleSongs.every((s) => state.openLyrics.has(s.id));
    els.btnToggleAll.setAttribute("aria-pressed", allOpen ? "true" : "false");
    els.btnToggleAll.textContent = allOpen ? "▲ 全部收合" : "▼ 全部展開";
  }

  function renderLyricsHtml(item) {
    const headerHtml = (item.headerLines || [])
      .map((line) => `<div>${escapeHtml(line)}</div>`)
      .join("");
    const sectionsHtml = (item.sections || [])
      .map(
        (sec) => `
          <div class="lyrics-section">
            <div class="section-num">${escapeHtml(sec.num)}</div>
            <div class="section-lines">
              ${sec.lines.map((l) => `<p class="lyric-line">${escapeHtml(l)}</p>`).join("")}
            </div>
          </div>
        `
      )
      .join("");

    return `
      ${headerHtml ? `<div class="lyrics-header">${headerHtml}</div>` : ""}
      ${sectionsHtml}
    `;
  }

  function render() {
    const q = state.query.trim().toLowerCase();
    const visibleSongs = STAGE_SONGS.filter(
      (s) => (state.activeTab === "ALL" || s.id === state.activeTab) && matchesQuery(s, q)
    );

    const totalStanzas = visibleSongs.reduce((sum, s) => sum + s.stanzas, 0);
    els.resultCount.textContent = `顯示 ${visibleSongs.length} 首曲目 · 共 ${totalStanzas} 段歌詞`;
    syncToggleAllButton(visibleSongs);

    if (visibleSongs.length === 0) {
      els.songList.innerHTML = `<div class="empty-state">找不到符合「${escapeHtml(state.query)}」的曲目或歌詞，請更換關鍵字。</div>`;
      return;
    }

    els.songList.innerHTML = visibleSongs
      .map((item) => {
        const isOpen = state.openLyrics.has(item.id);
        const cardClass = item.id === "01" ? "song-card rank-1" : "song-card rank-top3";
        const titleText =
          item.yuji && item.yuji !== item.song
            ? `《${escapeHtml(item.song)}》｜語寄：${escapeHtml(item.yuji)}`
            : `《${escapeHtml(item.song)}》`;

        return `
          <article class="${cardClass}">
            <div class="rank-badge" aria-label="曲目 ${escapeHtml(item.id)}">${escapeHtml(item.id)}</div>
            <div class="song-main">
              <h2 class="song-title">${titleText}</h2>
              <div class="song-meta">
                <span class="tag-deity">${escapeHtml(item.deity)}</span>
                <span class="tag-style">調寄：${escapeHtml(item.tune)}</span>
                <span class="tag-stanza">共 ${item.stanzas} 段</span>
              </div>
              <p class="pick-reason">${escapeHtml(item.chorusNote)}</p>
            </div>
            <div class="song-actions">
              <div class="card-action-row">
                <button
                  class="lyrics-toggle"
                  type="button"
                  data-id="${escapeHtml(item.id)}"
                  aria-expanded="${isOpen ? "true" : "false"}"
                >
                  ${isOpen ? "▲ 收合歌詞" : "📜 展開歌詞"}
                </button>
                <button
                  class="copy-btn"
                  type="button"
                  data-copy-id="${escapeHtml(item.id)}"
                >
                  📋 複製歌詞
                </button>
              </div>
            </div>
            <div class="lyrics-panel ${isOpen ? "" : "hidden"}">${renderLyricsHtml(item)}</div>
          </article>
        `;
      })
      .join("");

    els.songList.querySelectorAll(".lyrics-toggle").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-id");
        if (state.openLyrics.has(id)) {
          state.openLyrics.delete(id);
        } else {
          state.openLyrics.add(id);
        }
        render();
      });
    });

    els.songList.querySelectorAll(".copy-btn").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const id = btn.getAttribute("data-copy-id");
        const song = STAGE_SONGS.find((s) => s.id === id);
        if (!song) return;
        try {
          await navigator.clipboard.writeText(song.lyrics);
          btn.classList.add("copied");
          btn.textContent = "✓ 已複製";
          setTimeout(() => {
            btn.classList.remove("copied");
            btn.textContent = "📋 複製歌詞";
          }, 1600);
        } catch {
          btn.textContent = "複製失敗";
        }
      });
    });
  }

  els.modeTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      state.activeTab = tab.getAttribute("data-tab");
      els.modeTabs.forEach((t) => {
        const active = t === tab;
        t.classList.toggle("active", active);
        t.setAttribute("aria-selected", active ? "true" : "false");
      });
      render();
    });
  });

  els.btnToggleAll.addEventListener("click", () => {
    const q = state.query.trim().toLowerCase();
    const visibleSongs = STAGE_SONGS.filter(
      (s) => (state.activeTab === "ALL" || s.id === state.activeTab) && matchesQuery(s, q)
    );
    const allOpen =
      visibleSongs.length > 0 && visibleSongs.every((s) => state.openLyrics.has(s.id));
    if (allOpen) {
      visibleSongs.forEach((s) => state.openLyrics.delete(s.id));
    } else {
      visibleSongs.forEach((s) => state.openLyrics.add(s.id));
    }
    render();
  });

  els.searchInput.addEventListener("input", () => {
    state.query = els.searchInput.value;
    els.btnClearSearch.classList.toggle("hidden", !state.query);
    render();
  });

  els.btnClearSearch.addEventListener("click", () => {
    state.query = "";
    els.searchInput.value = "";
    els.btnClearSearch.classList.add("hidden");
    els.searchInput.focus();
    render();
  });

  els.btnFontSize.addEventListener("click", () => {
    state.largeText = !state.largeText;
    document.documentElement.classList.toggle("large-text", state.largeText);
    els.btnFontSize.setAttribute("aria-pressed", state.largeText ? "true" : "false");
    els.btnFontSize.textContent = state.largeText ? "Aa 標準字體" : "Aa 大字模式";
  });

  render();
})();
