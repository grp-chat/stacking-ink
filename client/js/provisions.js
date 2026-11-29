(() => {
  const appApi = window.StackingInkApp;
  if (!appApi || typeof appApi.registerView !== "function") return;

  let activeSocket = null;
  let provisions = {
    unlimitedInk: false,
    unlimitedTime: false,
  };

  function render(container) {
    container.innerHTML = `
      <section class="provisions-view">
        <div class="provisions-header">
          <div>
            <h2>Provisions</h2>
            <p class="provisions-meta">
              Toggle global game rules between games before starting the next round.
            </p>
          </div>
        </div>

        <div class="provisions-list">
          <div class="provisions-row">
            <div>
              <div class="provisions-title">Unlimited Ink</div>
              <div class="provisions-desc">Strokes do not drain ink or end the round from empty ink.</div>
            </div>
            <button
              id="toggleUnlimitedInkBtn"
              type="button"
              class="btn-stage provisions-toggle ${provisions.unlimitedInk ? "is-on" : ""}"
            >
              ${provisions.unlimitedInk ? "ON" : "OFF"}
            </button>
          </div>

          <div class="provisions-row">
            <div>
              <div class="provisions-title">Unlimited Time</div>
              <div class="provisions-desc">Round timer does not count down or end the round from time expiration.</div>
            </div>
            <button
              id="toggleUnlimitedTimeBtn"
              type="button"
              class="btn-stage provisions-toggle ${provisions.unlimitedTime ? "is-on" : ""}"
            >
              ${provisions.unlimitedTime ? "ON" : "OFF"}
            </button>
          </div>
        </div>
      </section>
    `;

    const inkBtn = container.querySelector("#toggleUnlimitedInkBtn");
    const timeBtn = container.querySelector("#toggleUnlimitedTimeBtn");

    if (inkBtn && activeSocket) {
      inkBtn.addEventListener("click", () => {
        activeSocket.emit("set-provisions", {
          unlimitedInk: !provisions.unlimitedInk,
        });
      });
    }

    if (timeBtn && activeSocket) {
      timeBtn.addEventListener("click", () => {
        activeSocket.emit("set-provisions", {
          unlimitedTime: !provisions.unlimitedTime,
        });
      });
    }
  }

  function applyProvisions(next) {
    if (!next || typeof next !== "object") return;
    provisions = {
      unlimitedInk: Boolean(next.unlimitedInk),
      unlimitedTime: Boolean(next.unlimitedTime),
    };
    const container = document.getElementById("appContainer");
    if (container && container.querySelector(".provisions-view")) {
      render(container);
    }
  }

  function onProvisionsUpdated(payload) {
    applyProvisions(payload);
  }

  function onRoundState(state) {
    if (!state || typeof state !== "object") return;
    if (
      typeof state.unlimitedInk === "boolean" ||
      typeof state.unlimitedTime === "boolean"
    ) {
      applyProvisions({
        unlimitedInk:
          typeof state.unlimitedInk === "boolean"
            ? state.unlimitedInk
            : provisions.unlimitedInk,
        unlimitedTime:
          typeof state.unlimitedTime === "boolean"
            ? state.unlimitedTime
            : provisions.unlimitedTime,
      });
    }
  }

  appApi.registerView("provisions", {
    mount(container, socket) {
      activeSocket = socket;
      render(container);
      socket.off("provisions-updated", onProvisionsUpdated);
      socket.off("round-state", onRoundState);
      socket.on("provisions-updated", onProvisionsUpdated);
      socket.on("round-state", onRoundState);
      socket.emit("get-provisions");
    },
    unmount() {
      if (activeSocket) {
        activeSocket.off("provisions-updated", onProvisionsUpdated);
        activeSocket.off("round-state", onRoundState);
      }
      activeSocket = null;
    },
  });
})();