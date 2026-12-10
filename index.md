---
layout: default
---

<div id="portfolio-view">
<section class="writeups-section" aria-label="Write-ups y Sherlocks">
  <h2 class="section-heading">Write-ups &amp; Sherlocks <span class="section-count">{{ site.data.writeups.size }}</span></h2>
  <p class="intro-text">
    Aquí documento mi viaje por Sherlocks y máquinas. Estos write-ups desglosan paso a paso cada máquina (sherlock), cubriendo estrategias de enumeración, análisis, detección y las lecciones clave de cada uno.
  </p>
  <div class="controls-bar">
    <div class="view-controls">
      <button type="button" class="btn-view" data-view="carousel">🎠 Carrusel</button>
      <button type="button" class="btn-view active" data-view="list">📋 Lista</button>
    </div>
    <div id="carousel-arrows" class="carousel-arrows" hidden>
      <button type="button" class="btn-carousel-arrow" id="carousel-prev" aria-label="Proyecto anterior">‹</button>
      <span id="carousel-counter" class="carousel-counter">1 / {{ site.data.writeups.size }}</span>
      <button type="button" class="btn-carousel-arrow" id="carousel-next" aria-label="Siguiente proyecto">›</button>
    </div>
  </div>
  <div class="writeups-container list-view" id="writeups-container">
  {% for item in site.data.writeups %}
  <article class="writeup-card" data-id="{{ item.id }}">
    <div class="card-case-tab">{{ item.case_code }}</div>
    <div class="card-layout">
      <div class="card-logo-wrap">
        <img src="{{ item.logo }}" alt="Logo de {{ item.title }}" class="card-logo" loading="lazy">
      </div>
      <div class="card-content">
        <div class="card-header-row">
          <div class="card-title-group">
            <h3>{{ item.title }}</h3>
          </div>
          <div class="card-meta">
            <span class="meta-badge">{{ item.category }}</span>
            <span class="meta-badge meta-date">{{ item.date }}</span>
          </div>
        </div>
        <p class="writeup-desc">{{ item.summary }}</p>
        <div class="tags-container">
          {% for feature in item.features %}
          <span class="tag">{{ feature }}</span>
          {% endfor %}
        </div>
        <div class="card-footer">
          <a href="#writeup={{ item.id }}" class="writeup-link">Leer Write-up →</a>
        </div>
      </div>
    </div>
  </article>
  {% endfor %}
  </div>
</section>
</div>

<section id="writeup-reader" class="writeup-reader" hidden>
  <div class="reader-topbar">
    <button type="button" class="btn-back" data-action="close-reader">← Volver a write-ups</button>
    <div class="reader-topbar-actions">
      <button type="button" class="btn-nav-sm" id="reader-prev-btn" data-action="nav-writeup" title="Write-up anterior">
        ‹ <span class="nav-label">Anterior</span>
      </button>
      <button type="button" class="btn-nav-sm" id="reader-next-btn" data-action="nav-writeup" title="Siguiente write-up">
        <span class="nav-label">Siguiente</span> ›
      </button>
      <a id="reader-github-link" href="#" target="_blank" rel="noopener noreferrer" class="btn-github-src">En GitHub</a>
    </div>
  </div>
  <div class="reader-hero">
    <div class="reader-logo-wrap">
      <img id="reader-logo" src="" alt="" class="reader-logo">
    </div>
    <div class="reader-hero-info">
      <div class="reader-hero-meta">
        <span id="reader-case" class="reader-case-pill"></span>
        <span id="reader-category" class="meta-badge"></span>
        <span id="reader-date" class="meta-badge meta-date"></span>
      </div>
      <h2 id="reader-title" class="reader-title"></h2>
      <div id="reader-features" class="reader-features"></div>
    </div>
  </div>
  <nav id="reader-toc" class="reader-toc" aria-label="Secciones del write-up" hidden></nav>
  <article id="reader-content" class="writeup-prose"></article>
  <div class="reader-footer-bar">
    <button type="button" class="btn-back" data-action="close-reader">← Volver a todos los write-ups</button>
    <div class="reader-footer-nav">
      <button type="button" class="btn-nav-sm" id="reader-footer-prev" data-action="nav-writeup">
        ‹ <span class="nav-label">Anterior</span>
      </button>
      <button type="button" class="btn-nav-sm" id="reader-footer-next" data-action="nav-writeup">
        <span class="nav-label">Siguiente</span> ›
      </button>
    </div>
  </div>
</section>

<div id="img-lightbox" class="img-lightbox" hidden role="dialog" aria-modal="true" aria-label="Vista ampliada de evidencia">
  <button type="button" class="lightbox-close" data-action="close-lightbox" aria-label="Cerrar imagen">✕</button>
  <div class="lightbox-frame">
    <img id="lightbox-img" src="" alt="">
    <p id="lightbox-caption" class="lightbox-caption"></p>
  </div>
</div>

<script type="application/json" id="writeups-data">{{ site.data.writeups | jsonify }}</script>
<script src="{{ '/assets/js/marked.min.js' | relative_url }}"></script>
<script src="{{ '/assets/js/purify.min.js' | relative_url }}"></script>
<script src="{{ '/assets/js/writeup-viewer.js' | relative_url }}"></script>
