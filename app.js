(() => {
  "use strict";

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  /* ---------- mobile menu ---------- */
  const menuBtn = $("#menuBtn");
  const navLinks = $("#navLinks");
  if (menuBtn && navLinks) {
    menuBtn.addEventListener("click", () => {
      const open = navLinks.classList.toggle("open");
      menuBtn.setAttribute("aria-expanded", String(open));
    });
    $$("a", navLinks).forEach((a) => a.addEventListener("click", () => {
      navLinks.classList.remove("open");
      menuBtn.setAttribute("aria-expanded", "false");
    }));
  }

  /* ---------- reveal on scroll ---------- */
  const revealItems = $$(".reveal");
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("in");
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08, rootMargin: "0px 0px -40px 0px" });
    revealItems.forEach((el, index) => {
      el.style.transitionDelay = `${Math.min(index % 4, 3) * 55}ms`;
      io.observe(el);
    });
  } else {
    revealItems.forEach((el) => el.classList.add("in"));
  }

  /* ---------- toast ---------- */
  const toast = $("#toast");
  let toastTimer = 0;
  const showToast = (message) => {
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add("show");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove("show"), 2600);
  };

  /* ---------- version manifest ---------- */
  const formatDate = (value) => {
    if (!value) return "";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return value;
    return new Intl.DateTimeFormat("ru-RU", {
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(date);
  };

  const setText = (selector, text) => {
    if (text === undefined || text === null || text === "") return;
    $$(selector).forEach((el) => { el.textContent = text; });
  };

  const applyVersion = (data) => {
    if (!data || typeof data !== "object") return;
    const version = String(data.versionName || "").trim();
    const code = data.versionCode;
    const size = String(data.apkSize || "").trim();

    if (version) {
      setText("[data-version]", version);
      setText("[data-version-pill]", `v${version}`);
    }
    if (code !== undefined && code !== null) setText("[data-code]", String(code));
    if (size) setText("[data-size]", size);
    if (data.apkSha256) {
      const hash = String(data.apkSha256).toLowerCase();
      const short = `${hash.slice(0, 8)}…${hash.slice(-4)}`;
      $$("[data-sha]").forEach((el) => {
        el.textContent = short;
        el.setAttribute("title", hash);
      });
    }
    if (data.publishedAt) {
      const formatted = formatDate(data.publishedAt);
      setText("[data-date]", formatted);
      $$("[data-date]").forEach((el) => el.setAttribute("datetime", data.publishedAt));
    }

    const apkUrl = (() => {
      const raw = String(data.apkUrl || "").trim();
      if (!raw) return "download/zalupa.apk";
      if (/^https?:\/\//i.test(raw)) return raw;
      return raw.replace(/^\/+/, "");
    })();

    $$("[data-download]").forEach((link) => {
      link.setAttribute("href", apkUrl);
      link.setAttribute("download", "");
    });

    const changelog = Array.isArray(data.changelog) ? data.changelog.filter(Boolean) : [];
    const list = $("[data-changelog]");
    if (list && changelog.length) {
      list.innerHTML = "";
      changelog.forEach((line) => {
        const li = document.createElement("li");
        li.textContent = String(line);
        list.appendChild(li);
      });
    }

    if (size) return;

    // If the manifest has no size, try to read it from the APK headers.
    fetch(apkUrl, { method: "HEAD", cache: "no-store" })
      .then((response) => {
        const length = Number(response.headers.get("content-length"));
        if (!response.ok || !Number.isFinite(length) || length <= 0) return;
        const megabytes = length / (1024 * 1024);
        setText("[data-size]", `≈ ${megabytes.toFixed(0)} МБ`);
      })
      .catch(() => {});
  };

  const loadVersion = async () => {
    try {
      const response = await fetch(`version.json?ts=${Date.now()}`, {
        cache: "no-store",
        headers: { Accept: "application/json" },
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = await response.json();
      applyVersion(data);
    } catch (error) {
      console.warn("ZALUPA: version.json not loaded", error);
      // Static fallback in HTML stays visible; downloads still work.
    }
  };
  loadVersion();

  /* ---------- copy download link ---------- */
  const copyBtn = $("#copyLink");
  if (copyBtn) {
    copyBtn.addEventListener("click", async () => {
      const apk = $("[data-download]")?.getAttribute("href") || "download/zalupa.apk";
      const url = new URL(apk, window.location.href).href;
      try {
        await navigator.clipboard.writeText(url);
        copyBtn.textContent = "Скопировано";
        showToast("Ссылка на APK скопирована");
        window.setTimeout(() => { copyBtn.textContent = "Скопировать ссылку"; }, 2200);
      } catch (error) {
        showToast(url);
      }
    });
  }

  /* ---------- footer year ---------- */
  const year = $("#year");
  if (year) year.textContent = String(new Date().getFullYear());

  /* ---------- smooth in-page nav with sticky header offset ---------- */
  $$('a[href^="#"]').forEach((link) => {
    link.addEventListener("click", (event) => {
      const id = link.getAttribute("href");
      if (!id || id === "#") return;
      const target = document.querySelector(id);
      if (!target) return;
      event.preventDefault();
      const top = target.getBoundingClientRect().top + window.scrollY - 78;
      window.scrollTo({ top, behavior: "smooth" });
      history.replaceState(null, "", id);
    });
  });
})();
