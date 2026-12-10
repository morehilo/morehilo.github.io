(function () {
  "use strict";

  const cache = new Map();
  let writeups = [];
  let activeId = null;
  let activeRequestToken = 0;
  let savedScrollY = 0;
  let carouselIndex = 0;

  function loadWriteupsData() {
    const el = document.getElementById("writeups-data");
    if (!el) return [];
    try {
      return JSON.parse(el.textContent || "[]");
    } catch (err) {
      console.error("Error parsing writeups JSON:", err);
      return [];
    }
  }

  function escapeHtml(str) {
    const div = document.createElement("div");
    div.textContent = str == null ? "" : String(str);
    return div.innerHTML;
  }

  // Elimina el frontmatter YAML y la cabecera inicial redundante (ya mostrada en el lector)
  function prepareMarkdown(rawMd, title) {
    let md = String(rawMd || "").replace(/\r\n/g, "\n");
    const meta = {};

    const fmMatch = md.match(/^---\n([\s\S]*?)\n---\n?/);
    if (fmMatch) {
      const fmLines = fmMatch[1].split("\n");
      for (const line of fmLines) {
        const kv = line.match(/^([a-zA-Z0-9_-]+):\s*(.+)$/);
        if (kv) {
          meta[kv[1].trim().toLowerCase()] = kv[2].trim();
        }
      }
      md = md.slice(fmMatch[0].length);
    }

    const lines = md.split("\n");
    let i = 0;
    while (i < lines.length && lines[i].trim() === "") i++;

    if (i < lines.length && /^#\s+/.test(lines[i])) {
      const headingText = lines[i].replace(/^#\s+/, "").trim().toLowerCase();
      const normalizedTitle = String(title || "").toLowerCase().split(" ")[0];
      if (!normalizedTitle || headingText.includes(normalizedTitle)) {
        lines.splice(i, 1);
        while (i < lines.length && lines[i].trim() === "") lines.splice(i, 1);
        if (
          i < lines.length &&
          /^<img\b[^>]*width=["']?1[0-4]\d["']?[^>]*>$/i.test(lines[i].trim())
        ) {
          lines.splice(i, 1);
        }
      }
    }

    // Reemplaza espacios duros (\u00A0) para evitar fallos de parseo en negritas/cursivas
    md = lines.join("\n").replace(/\u00A0/g, " ");
    return { md, meta };
  }

  function resolveRelativeUrl(src, baseUrl) {
    if (!src) return src;
    const trimmed = src.trim();
    if (/^(https?:)?\/\//i.test(trimmed) || /^data:/i.test(trimmed)) {
      return trimmed;
    }
    const cleanPath = trimmed.replace(/^\.\//, "");
    try {
      return new URL(cleanPath, baseUrl).href;
    } catch (_) {
      return baseUrl + cleanPath;
    }
  }

  function slugify(text, usedSlugs) {
    const base =
      String(text || "section")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "") || "section";
    let slug = base;
    let counter = 2;
    while (usedSlugs.has(slug)) {
      slug = base + "-" + counter++;
    }
    usedSlugs.add(slug);
    return slug;
  }

  function enhanceRenderedArticle(container, item) {
    const images = container.querySelectorAll("img");
    images.forEach((img) => {
      const rawSrc = img.getAttribute("src");
      img.setAttribute("src", resolveRelativeUrl(rawSrc, item.base_url));
      img.removeAttribute("width");
      img.removeAttribute("height");
      img.setAttribute("loading", "lazy");
      img.classList.add("evidence-img");
      if (!img.getAttribute("alt")) {
        img.setAttribute("alt", "Evidencia de " + item.title);
      }
      img.addEventListener("click", () => openLightbox(img.src, img.alt));
    });

    const links = container.querySelectorAll("a");
    links.forEach((a) => {
      const href = a.getAttribute("href") || "";
      if (href && !href.startsWith("#")) {
        a.setAttribute("target", "_blank");
        a.setAttribute("rel", "noopener noreferrer");
      }
    });

    const tables = container.querySelectorAll("table");
    tables.forEach((table) => {
      if (table.parentElement && table.parentElement.classList.contains("table-scroll")) {
        return;
      }
      const wrapper = document.createElement("div");
      wrapper.className = "table-scroll";
      table.parentNode.insertBefore(wrapper, table);
      wrapper.appendChild(table);
    });

    const preBlocks = container.querySelectorAll("pre");
    preBlocks.forEach((pre) => {
      const codeEl = pre.querySelector("code");
      const langClass = codeEl
        ? Array.from(codeEl.classList).find((c) => c.startsWith("language-"))
        : null;
      const lang = langClass ? langClass.replace("language-", "").toUpperCase() : "TEXT";

      const wrapper = document.createElement("div");
      wrapper.className = "code-block-wrap";

      const bar = document.createElement("div");
      bar.className = "code-block-bar";
      bar.innerHTML = `<span class="code-lang">${escapeHtml(lang)}</span><button type="button" class="code-copy-btn">Copiar</button>`;

      const copyBtn = bar.querySelector(".code-copy-btn");
      copyBtn.addEventListener("click", async () => {
        const text = codeEl ? codeEl.textContent : pre.textContent;
        try {
          await navigator.clipboard.writeText(text);
          copyBtn.textContent = "Copiado ✓";
          setTimeout(() => {
            copyBtn.textContent = "Copiar";
          }, 1600);
        } catch (_) {
          copyBtn.textContent = "Error";
        }
      });

      pre.parentNode.insertBefore(wrapper, pre);
      wrapper.appendChild(bar);
      wrapper.appendChild(pre);
    });

    const tocEl = document.getElementById("reader-toc");
    if (tocEl) {
      const usedSlugs = new Set();
      const headings = Array.from(container.querySelectorAll("h1, h2"));
      const navItems = [];
      headings.forEach((h) => {
        const label = h.textContent.trim();
        if (!label) return;
        const id = slugify(label, usedSlugs);
        h.id = id;
        navItems.push({ id, label });
      });

      if (navItems.length > 1) {
        tocEl.innerHTML = navItems
          .map(
            (nav) =>
              `<button type="button" class="toc-pill" data-target="${escapeHtml(nav.id)}">${escapeHtml(nav.label)}</button>`
          )
          .join("");
        tocEl.hidden = false;
        tocEl.querySelectorAll(".toc-pill").forEach((btn) => {
          btn.addEventListener("click", () => {
            const target = document.getElementById(btn.getAttribute("data-target"));
            if (target) {
              target.scrollIntoView({ behavior: "smooth", block: "start" });
            }
          });
        });
      } else {
        tocEl.innerHTML = "";
        tocEl.hidden = true;
      }
    }
  }

  function renderWriteupContent(item, rawMd) {
    const contentEl = document.getElementById("reader-content");
    const dateEl = document.getElementById("reader-date");
    if (!contentEl) return;

    const { md, meta } = prepareMarkdown(rawMd, item.title);

    if (dateEl && meta.date) {
      dateEl.textContent = meta.date;
    }

    let html = "";
    if (window.marked && typeof window.marked.parse === "function") {
      html = window.marked.parse(md, { gfm: true, breaks: false });
    } else {
      html = `<pre>${escapeHtml(md)}</pre>`;
    }

    if (window.DOMPurify && typeof window.DOMPurify.sanitize === "function") {
      html = window.DOMPurify.sanitize(html, {
        USE_PROFILES: { html: true },
        ADD_ATTR: ["target", "rel"],
      });
    }

    // Resuelve las rutas relativas dentro de un <template> desconectado para evitar peticiones 404 previas
    const tpl = document.createElement("template");
    tpl.innerHTML = html;
    enhanceRenderedArticle(tpl.content, item);

    contentEl.innerHTML = "";
    contentEl.appendChild(tpl.content);
  }

  function updateReaderNavButtons(index) {
    const prevBtn = document.getElementById("reader-prev-btn");
    const nextBtn = document.getElementById("reader-next-btn");
    const prevFooterBtn = document.getElementById("reader-footer-prev");
    const nextFooterBtn = document.getElementById("reader-footer-next");

    const prevItem = index > 0 ? writeups[index - 1] : null;
    const nextItem = index < writeups.length - 1 ? writeups[index + 1] : null;

    [prevBtn, prevFooterBtn].forEach((btn) => {
      if (!btn) return;
      if (prevItem) {
        btn.disabled = false;
        btn.dataset.targetId = prevItem.id;
        btn.querySelector(".nav-label").textContent = prevItem.title;
      } else {
        btn.disabled = true;
        btn.dataset.targetId = "";
        btn.querySelector(".nav-label").textContent = "Inicio";
      }
    });

    [nextBtn, nextFooterBtn].forEach((btn) => {
      if (!btn) return;
      if (nextItem) {
        btn.disabled = false;
        btn.dataset.targetId = nextItem.id;
        btn.querySelector(".nav-label").textContent = nextItem.title;
      } else {
        btn.disabled = true;
        btn.dataset.targetId = "";
        btn.querySelector(".nav-label").textContent = "Final";
      }
    });
  }

  async function openWriteup(id, pushHistory = true) {
    const index = writeups.findIndex((w) => w.id === id);
    if (index === -1) return;

    const item = writeups[index];
    const portfolioView = document.getElementById("portfolio-view");
    const readerView = document.getElementById("writeup-reader");
    const contentEl = document.getElementById("reader-content");
    const tocEl = document.getElementById("reader-toc");
    if (!portfolioView || !readerView || !contentEl) return;

    if (!activeId) {
      savedScrollY = window.scrollY;
    }
    activeId = id;
    const requestToken = ++activeRequestToken;

    if (pushHistory) {
      const targetHash = "#writeup=" + encodeURIComponent(id);
      if (window.location.hash !== targetHash) {
        history.pushState({ writeup: id }, "", targetHash);
      }
    }

    document.getElementById("reader-case").textContent = item.case_code || "CASE";
    document.getElementById("reader-title").textContent = item.title;
    document.getElementById("reader-category").textContent = item.category || "";
    document.getElementById("reader-date").textContent = item.date || "";

    const logoEl = document.getElementById("reader-logo");
    logoEl.src = item.logo;
    logoEl.alt = "Logo de " + item.title;

    const featuresEl = document.getElementById("reader-features");
    featuresEl.innerHTML = (item.features || [])
      .map((f) => `<span class="feature-chip">${escapeHtml(f)}</span>`)
      .join("");

    const ghLink = document.getElementById("reader-github-link");
    if (ghLink) ghLink.href = item.github_url;

    updateReaderNavButtons(index);

    portfolioView.hidden = true;
    readerView.hidden = false;
    window.scrollTo({ top: 0, behavior: "smooth" });

    if (cache.has(id)) {
      renderWriteupContent(item, cache.get(id));
      return;
    }

    if (tocEl) {
      tocEl.innerHTML = "";
      tocEl.hidden = true;
    }

    contentEl.innerHTML = `
      <div class="reader-loading">
        <div class="loading-spinner"></div>
        <p>Cargando write-up de <strong>${escapeHtml(item.title)}</strong>...</p>
      </div>
    `;

    try {
      const response = await fetch(item.md_url, { cache: "default" });
      if (!response.ok) {
        throw new Error("HTTP " + response.status);
      }
      const rawMd = await response.text();
      cache.set(id, rawMd);

      if (requestToken !== activeRequestToken || activeId !== id) return;
      renderWriteupContent(item, rawMd);
    } catch (err) {
      if (requestToken !== activeRequestToken || activeId !== id) return;
      contentEl.innerHTML = `
        <div class="reader-error">
          <h3>No se pudo cargar el write-up embebido</h3>
          <p>No fue posible descargar el documento desde GitHub (${escapeHtml(err.message)}).</p>
          <div class="reader-error-actions">
            <button type="button" class="btn-retry" id="retry-writeup-btn">Reintentar</button>
            <a href="${escapeHtml(item.github_url)}" target="_blank" rel="noopener noreferrer" class="btn-secondary-link">Abrir en GitHub ↗</a>
          </div>
        </div>
      `;
      const retryBtn = document.getElementById("retry-writeup-btn");
      if (retryBtn) {
        retryBtn.addEventListener("click", () => {
          cache.delete(id);
          openWriteup(id, false);
        });
      }
    }
  }

  function closeWriteup(pushHistory = true) {
    const portfolioView = document.getElementById("portfolio-view");
    const readerView = document.getElementById("writeup-reader");
    if (!portfolioView || !readerView) return;

    activeId = null;
    activeRequestToken++;
    readerView.hidden = true;
    portfolioView.hidden = false;

    if (pushHistory && window.location.hash.startsWith("#writeup=")) {
      history.pushState({}, "", window.location.pathname + window.location.search);
    }

    const container = document.getElementById("writeups-container");
    if (container && container.classList.contains("carousel-view")) {
      updateCarouselState(false);
    }

    window.scrollTo({ top: savedScrollY, behavior: "auto" });
  }

  function openLightbox(src, alt) {
    const lightbox = document.getElementById("img-lightbox");
    const img = document.getElementById("lightbox-img");
    const caption = document.getElementById("lightbox-caption");
    if (!lightbox || !img) return;

    img.src = src;
    img.alt = alt || "";
    if (caption) caption.textContent = alt || "";
    lightbox.hidden = false;
    document.body.style.overflow = "hidden";
  }

  function closeLightbox() {
    const lightbox = document.getElementById("img-lightbox");
    if (!lightbox || lightbox.hidden) return;
    lightbox.hidden = true;
    document.body.style.overflow = "";
  }

  function updateCarouselState(smooth = true) {
    const container = document.getElementById("writeups-container");
    const prevBtn = document.getElementById("carousel-prev");
    const nextBtn = document.getElementById("carousel-next");
    const counter = document.getElementById("carousel-counter");
    if (!container) return;

    const total = container.querySelectorAll(".writeup-card").length;
    if (total === 0) return;

    carouselIndex = Math.max(0, Math.min(carouselIndex, total - 1));
    container.scrollTo({
      left: carouselIndex * container.clientWidth,
      behavior: smooth ? "smooth" : "auto",
    });

    if (counter) {
      counter.textContent = `${carouselIndex + 1} / ${total}`;
    }
    if (prevBtn) prevBtn.disabled = carouselIndex === 0;
    if (nextBtn) nextBtn.disabled = carouselIndex >= total - 1;
  }

  function setView(view) {
    const container = document.getElementById("writeups-container");
    const buttons = document.querySelectorAll(".btn-view");
    const carouselControls = document.getElementById("carousel-arrows");
    if (!container) return;

    buttons.forEach((btn) => {
      btn.classList.toggle("active", btn.getAttribute("data-view") === view);
    });

    container.classList.remove("carousel-view", "list-view");
    if (view === "carousel") {
      container.classList.add("carousel-view");
      if (carouselControls) carouselControls.hidden = false;
      updateCarouselState(false);
    } else {
      container.classList.add("list-view");
      container.scrollLeft = 0;
      if (carouselControls) carouselControls.hidden = true;
    }
  }

  function scrollCarousel(direction) {
    const container = document.getElementById("writeups-container");
    if (!container || !container.classList.contains("carousel-view")) return;
    carouselIndex += direction;
    updateCarouselState(true);
  }

  function syncFromHash() {
    const match = window.location.hash.match(/^#writeup=([^&]+)/);
    if (match) {
      const id = decodeURIComponent(match[1]);
      if (writeups.some((w) => w.id === id)) {
        if (activeId !== id) {
          openWriteup(id, false);
        }
        return;
      }
    }
    if (activeId) {
      closeWriteup(false);
    }
  }

  function init() {
    writeups = loadWriteupsData();

    document.querySelectorAll(".btn-view").forEach((btn) => {
      btn.addEventListener("click", () => setView(btn.getAttribute("data-view")));
    });

    const carPrev = document.getElementById("carousel-prev");
    const carNext = document.getElementById("carousel-next");
    if (carPrev) carPrev.addEventListener("click", () => scrollCarousel(-1));
    if (carNext) carNext.addEventListener("click", () => scrollCarousel(1));

    document.querySelectorAll(".writeup-card[data-id]").forEach((card) => {
      const id = card.getAttribute("data-id");
      card.addEventListener("click", (e) => {
        if (window.getSelection && window.getSelection().toString()) return;
        if (e.target.closest("a[data-external='true']")) return;
        e.preventDefault();
        openWriteup(id, true);
      });
    });

    document.querySelectorAll("[data-action='close-reader']").forEach((btn) => {
      btn.addEventListener("click", () => closeWriteup(true));
    });

    document.querySelectorAll("[data-action='nav-writeup']").forEach((btn) => {
      btn.addEventListener("click", () => {
        const targetId = btn.dataset.targetId;
        if (targetId) openWriteup(targetId, true);
      });
    });

    const lightbox = document.getElementById("img-lightbox");
    if (lightbox) {
      lightbox.addEventListener("click", (e) => {
        if (e.target === lightbox || e.target.closest("[data-action='close-lightbox']")) {
          closeLightbox();
        }
      });
    }

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        const lb = document.getElementById("img-lightbox");
        if (lb && !lb.hidden) {
          closeLightbox();
        } else if (activeId) {
          closeWriteup(true);
        }
      }
    });

    window.addEventListener("hashchange", syncFromHash);
    window.addEventListener("popstate", syncFromHash);
    window.addEventListener("resize", () => {
      const container = document.getElementById("writeups-container");
      if (container && container.classList.contains("carousel-view")) {
        updateCarouselState(false);
      }
    });

    window.setView = setView;

    syncFromHash();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
