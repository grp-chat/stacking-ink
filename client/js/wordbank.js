(() => {
  const appApi = window.StackingInkApp;
  if (!appApi || typeof appApi.registerView !== "function") return;

  let activeSocket = null;
  let historyOpen = false;
  let latestHistory = {
    currentGame: 1,
    games: { 1: [] },
    remaining: 0,
    cycleCount: 1,
  };

  function escapeHtml(text) {
    return String(text)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function renderHistorySections(games) {
    const gameKeys = Object.keys(games || {})
      .map(Number)
      .sort((a, b) => a - b);

    if (gameKeys.length === 0) {
      return `<p class="wordbank-empty">No words popped yet.</p>`;
    }

    return gameKeys
      .map((gameNum) => {
        const list = Array.isArray(games[gameNum]) ? games[gameNum] : [];
        const pills =
          list.length > 0
            ? list
                .map(
                  (w, idx) =>
                    `<span class="wordbank-pill">#${idx + 1} ${escapeHtml(w)}</span>`
                )
                .join("")
            : `<span class="wordbank-empty-inline">No words drawn yet</span>`;

        return `
          <div class="wordbank-game-block">
            <div class="wordbank-game-title">
              Game ${gameNum} <span>(${list.length} word${list.length === 1 ? "" : "s"})</span>
            </div>
            <div class="wordbank-pill-list">${pills}</div>
          </div>
        `;
      })
      .join("");
  }

  function render(container) {
    const totalUsed = Object.values(latestHistory.games || {}).reduce(
      (sum, arr) => sum + (Array.isArray(arr) ? arr.length : 0),
      0
    );

    container.innerHTML = `
      <section class="wordbank-view">
        <div class="wordbank-header">
          <div>
            <h2>Word Bank</h2>
            <p class="wordbank-meta">
              Current Game: <strong>Game ${latestHistory.currentGame}</strong> ·
              Used This Session: <strong>${totalUsed}</strong> ·
              Deck Remaining: <strong>${latestHistory.remaining}</strong>
            </p>
          </div>
          <button id="toggleUsedWordsBtn" type="button" class="btn-stage wordbank-history-btn">
            ${historyOpen ? "Hide Used Words" : "Used Words by Game"}
          </button>
        </div>

        <div id="usedWordsPanel" class="wordbank-panel ${historyOpen ? "" : "hidden"}">
          ${renderHistorySections(latestHistory.games)}
        </div>
      </section>
    `;

    const toggleBtn = container.querySelector("#toggleUsedWordsBtn");
    const panel = container.querySelector("#usedWordsPanel");

    if (toggleBtn && panel) {
      toggleBtn.addEventListener("click", () => {
        historyOpen = !historyOpen;
        panel.classList.toggle("hidden", !historyOpen);
        toggleBtn.textContent = historyOpen ? "Hide Used Words" : "Used Words by Game";
        if (historyOpen && activeSocket) {
          activeSocket.emit("get-word-history");
        }
      });
    }
  }

  function handleHistoryUpdate(payload) {
    if (!payload || typeof payload !== "object") return;
    latestHistory = {
      currentGame: payload.currentGame || 1,
      games: payload.games || { 1: [] },
      remaining: typeof payload.remaining === "number" ? payload.remaining : 0,
      cycleCount: payload.cycleCount || 1,
    };

    const panel = document.getElementById("usedWordsPanel");
    if (panel) {
      const container = document.getElementById("appContainer");
      if (container && container.querySelector(".wordbank-view")) {
        render(container);
      }
    }
  }

  appApi.registerView("word-bank", {
    mount(container, socket) {
      activeSocket = socket;
      render(container);
      socket.off("word-history", handleHistoryUpdate);
      socket.on("word-history", handleHistoryUpdate);
      socket.emit("get-word-history");
    },
    unmount() {
      if (activeSocket) {
        activeSocket.off("word-history", handleHistoryUpdate);
      }
      activeSocket = null;
    },
  });
})();