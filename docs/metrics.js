"use strict";
(() => {
  // No page URL, referrer, search, customer data or stable visitor identifier.
  if (location.origin !== "https://zzclass.cc") return;
  const blocked =
    navigator.globalPrivacyControl || navigator.doNotTrack === "1";
  const preference = "ld.metrics.off",
    lastVisit = "ld.metrics.day";
  const button = document.querySelector("#usage-toggle");
  button.hidden = false;
  let enabled = false,
    disabled = blocked;
  try {
    disabled ||= !!localStorage.getItem(preference);
  } catch {
    disabled = true;
  }
  const notice = () => {
    button.textContent = disabled ? "操作统计已关闭" : "关闭操作统计";
    button.disabled = !!blocked;
  };
  notice();
  const pending = [];
  let generation = 0;
  function changePreference(off) {
    generation++;
    disabled = !!blocked || off;
    enabled = false;
    pending.length = 0;
    notice();
    if (!disabled) start();
  }
  window.addEventListener("storage", (event) => {
    if (event.key === preference) changePreference(!!event.newValue);
  });
  button.onclick = () => {
    try {
      if (disabled) localStorage.removeItem(preference);
      else {
        localStorage.setItem(preference, "1");
        localStorage.removeItem(lastVisit);
      }
      changePreference(!disabled);
    } catch {
      changePreference(true);
    }
  };
  function send(code) {
    if (!enabled || disabled) return;
    fetch("/_ldstats/event", {
      method: "POST",
      body: code,
      credentials: "omit",
      redirect: "error",
      referrerPolicy: "no-referrer",
      keepalive: true,
    }).catch(() => {});
  }
  const record = (code) => {
    if (disabled) return;
    if (!enabled) {
      if (pending.length < 10) pending.push(code);
      return;
    }
    send(code);
  };
  document.addEventListener(
    "click",
    (event) => {
      if (!event.isTrusted) return;
      const button = event.target.closest("a,button");
      if (!button) return;
      if (button.id === "installer" || button.dataset.download === "mac")
        record("mac");
      if (button.id === "installer-win" || button.dataset.download === "win")
        record("win");
      if (button.matches(".shop")) record("shop");
      if (button.matches(".resource-actions button")) record("preview");
      if (button.matches(".resource-actions a[download]")) {
        const id = new URL(location.href).searchParams.get("lesson");
        if (["words", "pairs", "milk-tea"].includes(id)) record(id);
      }
    },
    true,
  );
  if (document.querySelector(".shelf")) {
    // Count actual detail opens, including direct links and browser history.
    const dialog = document.querySelector("dialog");
    const series = () => {
      const id = new URL(location.href).searchParams.get("lesson");
      if (dialog.open && ["daily", "tones"].includes(id)) record(id);
    };
    new MutationObserver(series).observe(dialog, {
      attributes: true,
      attributeFilter: ["open"],
    });
    series();
  }
  async function start() {
    if (disabled) return;
    const attempt = generation;
    try {
      const r = await fetch("/_ldstats/status.json", {
        credentials: "omit",
        cache: "no-store",
        referrerPolicy: "no-referrer",
        redirect: "error",
      });
      if (!r.ok || disabled) return;
      const cfg = await r.json();
      if (attempt !== generation || disabled) return;
      if (!cfg.enabled || !/^\d{4}-\d\d-\d\d$/.test(cfg.day)) return;
      enabled = true;
      const update = () => {
        if (disabled || attempt !== generation) return;
        let gap = "unknown";
        try {
          const today = Date.parse(cfg.day) / 86400000;
          const last = localStorage.getItem(lastVisit);
          gap =
            last === null
              ? "new"
              : String(Math.min(7, Math.max(0, today - Number(last))));
          localStorage.setItem(lastVisit, String(today));
        } catch {
          gap = "unknown";
        }
        send((document.querySelector(".shelf") ? "shelf" : "home") + "|" + gap);
      };
      if (navigator.locks) await navigator.locks.request("ld-metrics", update);
      else update();
      if (attempt === generation) pending.splice(0).forEach(send);
    } catch {
      /* Never interrupt teaching or downloads for analytics. */
    }
  }
  start();
})();
