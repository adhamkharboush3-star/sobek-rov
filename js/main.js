/* ==========================================================================
   SOBEK - main.js
   Site chrome (nav, header state, reveal), content rendering from
   js/content.js, the gallery filter + lightbox, and small shared helpers.
   No dependencies. Classic script so the site works from file://.
   ========================================================================== */
(function () {
  'use strict';

  var C = window.SOBEK || {};
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ------------------------------------------------------------ helpers */
  function qs(sel, root) { return (root || document).querySelector(sel); }
  function qsa(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  /* Any "[ADD: ...]" placeholder becomes a visible amber chip so nothing
     half-finished can slip through unnoticed. */
  function fmt(str) {
    return esc(str).replace(/\[ADD:[^\]]*\]/g, function (m) {
      return '<span class="ph">' + m + '</span>';
    });
  }

  function get(path, fallback) {
    var parts = path.split('.'), node = C;
    for (var i = 0; i < parts.length; i++) {
      if (node == null) return fallback;
      node = node[parts[i]];
    }
    return node == null ? fallback : node;
  }

  function initials(name) {
    var clean = String(name).replace(/^(Eng\.|Prof\.|Dr\.|Mr\.|Ms\.)\s*/g, '').replace(/\(.*?\)/g, '').trim();
    var parts = clean.split(/\s+/).filter(Boolean);
    if (!parts.length) return '--';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  /* ------------------------------------------------------ site chrome */
  function initHeader() {
    var header = qs('[data-header]');
    if (header) {
      var onScroll = function () {
        header.classList.toggle('is-stuck', window.scrollY > 8);
      };
      onScroll();
      window.addEventListener('scroll', onScroll, { passive: true });
    }

    var toggle = qs('[data-nav-toggle]');
    var drawer = qs('[data-nav-drawer]');
    if (!toggle || !drawer) return;

    function setOpen(open) {
      toggle.setAttribute('aria-expanded', String(open));
      drawer.hidden = !open;
      document.body.style.overflow = open ? 'hidden' : '';
    }
    toggle.addEventListener('click', function () {
      setOpen(toggle.getAttribute('aria-expanded') !== 'true');
    });
    qsa('a', drawer).forEach(function (a) {
      a.addEventListener('click', function () { setOpen(false); });
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
        setOpen(false);
        toggle.focus();
      }
    });
    window.addEventListener('resize', function () {
      if (window.innerWidth > 900 && toggle.getAttribute('aria-expanded') === 'true') setOpen(false);
    });
  }

  function initActiveNav() {
    var page = document.body.getAttribute('data-page');
    if (!page) return;
    qsa('[data-nav="' + page + '"]').forEach(function (a) {
      a.setAttribute('aria-current', 'page');
    });
  }

  function initTheme() {
    var root = document.documentElement;
    var btn = qs('[data-theme-toggle]');

    function apply(theme, persist) {
      root.setAttribute('data-theme', theme);
      if (persist) {
        try { localStorage.setItem('sobek-theme', theme); } catch (e) { /* private mode */ }
      }
      if (btn) {
        btn.setAttribute('aria-pressed', String(theme === 'dark'));
        btn.setAttribute('title', theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
      }
      (window.SOBEK_VIEWERS || []).forEach(function (v) {
        if (v.applyTheme) v.applyTheme(theme);
      });
    }

    apply(root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light', false);

    if (btn) {
      btn.addEventListener('click', function () {
        apply(root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark', true);
      });
    }
    window.SOBEK_THEME = { apply: apply };
  }

  function initYear() {
    qsa('[data-year]').forEach(function (el) {
      el.textContent = String(new Date().getFullYear());
    });
  }

  function initReveal() {
    var items = qsa('.reveal');
    if (!items.length) return;
    if (reduceMotion || !('IntersectionObserver' in window)) {
      items.forEach(function (el) { el.classList.add('is-in'); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    items.forEach(function (el) { io.observe(el); });
  }

  /* ---------------------------------------------------- text binding */
  function initBindings() {
    qsa('[data-bind]').forEach(function (el) {
      var value = get(el.getAttribute('data-bind'), '');
      el.innerHTML = fmt(value);
    });
    qsa('[data-bind-href]').forEach(function (el) {
      var value = get(el.getAttribute('data-bind-href'), '');
      if (value && value.indexOf('[ADD:') === -1) el.setAttribute('href', value);
    });
  }

  /* ------------------------------------------------------- renderers */
  var render = {};

  render.stats = function (root) {
    var items = C.stats || [];
    root.innerHTML = items.map(function (s) {
      var wide = String(s.value).length > 7 ? ' stat--wide' : '';
      return '<div class="stat' + wide + '">' +
        '<div class="stat__value">' + fmt(s.value) + (s.unit ? '<small>' + fmt(s.unit) + '</small>' : '') + '</div>' +
        '<div class="stat__label">' + fmt(s.label) + '</div>' +
        '</div>';
    }).join('');
  };

  render['hero-meta'] = function (root) {
    root.innerHTML = (C.hero && C.hero.meta || []).map(function (m) {
      return '<span>' + fmt(m) + '</span>';
    }).join('');
  };

  render.competitions = function (root) {
    root.innerHTML = (C.competitions || []).map(function (c) {
      var specs = (c.specs || []).map(function (row) {
        return '<div>' + fmt(row[0]) + '<b>' + fmt(row[1]) + '</b></div>';
      }).join('');
      return '<article class="comp' + (c.featured ? ' comp--featured' : '') + ' reveal">' +
        '<div class="comp__top">' +
          '<span class="comp__tag' + (c.featured ? ' comp__tag--flag' : '') + '">' + fmt(c.tag) + '</span>' +
          '<span class="comp__tag">' + (c.featured ? '01' : c.id === 'ranger' ? '02' : '03') + '</span>' +
        '</div>' +
        '<h3>' + fmt(c.name) + '</h3>' +
        '<p>' + fmt(c.summary) + '</p>' +
        '<div class="comp__specs">' + specs + '</div>' +
        '</article>';
    }).join('');
  };

  render['spec-tables'] = function (root) {
    var groups = (C.vehicle && C.vehicle.specGroups) || [];
    root.innerHTML = groups.map(function (g) {
      var rows = g.rows.map(function (r) {
        return '<tr><th scope="row">' + fmt(r[0]) + '</th><td>' + fmt(r[1]) + '</td></tr>';
      }).join('');
      return '<div class="table-wrap reveal">' +
        '<table class="spec"><caption>' + fmt(g.title) + '</caption><tbody>' + rows + '</tbody></table>' +
        '</div>';
    }).join('');
  };

  render['spec-table-single'] = function (root) {
    var groups = (C.vehicle && C.vehicle.specGroups) || [];
    root.innerHTML = groups.map(function (g) {
      var rows = g.rows.map(function (r) {
        return '<tr><th scope="row">' + fmt(r[0]) + '</th><td>' + fmt(r[1]) + '</td></tr>';
      }).join('');
      return '<table class="spec"><caption>' + fmt(g.title) + '</caption><tbody>' + rows + '</tbody></table>';
    }).join('');
  };

  render.subsystems = function (root) {
    var list = (C.vehicle && C.vehicle.subsystems) || [];
    root.innerHTML = list.map(function (s, i) {
      var specs = (s.specs || []).map(function (x) { return '<li>' + fmt(x) + '</li>'; }).join('');
      return '<article class="card subsystem reveal" id="sub-' + esc(s.id) + '" data-subsystem="' + esc(s.id) + '">' +
        '<div class="card__icon" aria-hidden="true">' + icon('node') + '</div>' +
        '<h3>' + fmt(s.name) + '</h3>' +
        '<p>' + fmt(s.body) + '</p>' +
        (specs ? '<ul class="card__list">' + specs + '</ul>' : '') +
        '<div class="card__meta"><span>0' + (i + 1) + '</span><span>Subsystem</span></div>' +
        '</article>';
    }).join('');
  };

  render['subsys-list'] = function (root) {
    var list = (C.vehicle && C.vehicle.subsystems) || [];
    root.innerHTML = list.map(function (s, i) {
      var specs = (s.specs || []).map(function (x) { return '<li>' + fmt(x) + '</li>'; }).join('');
      return '<button class="subsys" type="button" data-subsystem="' + esc(s.id) + '">' +
        '<span class="subsys__idx">' + (i + 1 < 10 ? '0' : '') + (i + 1) + '</span>' +
        '<span class="subsys__name">' + fmt(s.name) + '</span>' +
        '<span class="subsys__chev" aria-hidden="true">+</span>' +
        '<span class="subsys__body"><span>' + fmt(s.body) + '</span>' +
        (specs ? '<ul class="card__list">' + specs + '</ul>' : '') +
        '</span>' +
        '</button>';
    }).join('');
  };

  render.comparison = function (root) {
    var c = C.comparison || {};
    var cols = c.columns || [];
    var rows = c.rows || [];
    var head = '<thead><tr><th scope="col">Specification</th>' + cols.map(function (col) {
      return '<th scope="col">' + fmt(col) + '</th>';
    }).join('') + '</tr></thead>';
    var body = '<tbody>' + rows.map(function (r) {
      return '<tr><th scope="row" data-label="Specification">' + fmt(r.label) + '</th>' +
        (r.values || []).map(function (v, i) {
          return '<td data-label="' + esc(cols[i] || '') + '">' + fmt(v) + '</td>';
        }).join('') + '</tr>';
    }).join('') + '</tbody>';
    root.innerHTML = '<div class="cmp-wrap reveal"><table class="cmp">' +
      '<caption>Vehicle comparison</caption>' + head + body + '</table></div>';
    var intro = qs('[data-comparison-intro]');
    if (intro && c.intro) intro.innerHTML = fmt(c.intro);
  };

  render.team = function (root) {
    var list = (C.team && C.team.leadership) || [];
    root.innerHTML = list.map(function (p) {
      return '<article class="person reveal' + (p.lead ? ' person--lead' : '') + '">' +
        '<div class="person__avatar" aria-hidden="true">' + esc(initials(p.name)) + '</div>' +
        '<h3>' + fmt(p.name) + '</h3>' +
        '<div class="person__role">' + fmt(p.role) + '</div>' +
        '<div class="person__div">' + fmt(p.division) + '</div>' +
        '</article>';
    }).join('');
  };

  render['academic-sponsor'] = function (root) {
    var a = (C.team && C.team.academic) || {};
    var sup = (C.team && C.team.supervision) || [];
    root.innerHTML = '<div class="sponsor-hero reveal">' +
      '<div class="sponsor-hero__logo">' +
        '<div><b>' + fmt(a.org) + '</b>' +
        '<small>' + fmt(a.college) + '</small><br>' +
        '<small>' + fmt(a.department) + '</small></div>' +
      '</div>' +
      '<div>' +
        '<p class="eyebrow">' + fmt(a.role) + '</p>' +
        '<h3>' + fmt(a.department) + '</h3>' +
        '<p class="mt-s">Academic supervision from the department that hosts the team.</p>' +
        '<div class="grid grid--2 mt-m">' + sup.map(function (s) {
          return '<div class="flow__node"><b>' + fmt(s.name) + '</b><small>' + fmt(s.role) + '</small></div>';
        }).join('') + '</div>' +
      '</div>' +
      '</div>';
  };

  render['sponsor-tiers'] = function (root) {
    var tiers = (C.sponsors && C.sponsors.tiers) || [];
    root.innerHTML = tiers.map(function (t) {
      var benefits = (t.benefits || []).map(function (b) { return '<li>' + fmt(b) + '</li>'; }).join('');
      return '<article class="tier reveal' + (t.featured ? ' tier--focus' : '') + '">' +
        '<div class="tier__kicker">' + fmt(t.kicker) + '</div>' +
        '<h3>' + fmt(t.name) + '</h3>' +
        '<div class="tier__fee">' + fmt(t.fee) + '</div>' +
        '<p>' + fmt(t.focus) + '</p>' +
        '<ul>' + benefits + '</ul>' +
        '<a class="btn btn--ghost btn--sm" href="' + (C.contact && C.contact.email && C.contact.email.indexOf('[ADD:') === -1 ? 'mailto:' + esc(C.contact.email) : '#contact') + '">Discuss this tier</a>' +
        '</article>';
    }).join('');
  };

  render['sponsor-funds'] = function (root) {
    var funds = (C.sponsors && C.sponsors.funds) || [];
    root.innerHTML = funds.map(function (f, i) {
      return '<div class="flow__node flow__node--cyan"><b>' + fmt(f) + '</b><small>Line item ' + (i + 1 < 10 ? '0' : '') + (i + 1) + '</small></div>';
    }).join('');
  };

  render['contact-links'] = function (root) {
    var links = (C.contact && C.contact.links) || [];
    root.innerHTML = links.map(function (l) {
      var isReal = l.href && l.href.indexOf('[ADD:') === -1;
      var inner = '<span>' + fmt(l.label) + '</span>' +
        '<b>' + fmt(l.value) + '</b>';
      return isReal
        ? '<a class="contact-link" href="' + esc(l.href) + '" rel="noopener">' + inner + '</a>'
        : '<div class="contact-link is-empty">' + inner + '</div>';
    }).join('');
  };

  render['testing-results'] = function (root) {
    var items = (C.testing && C.testing.results) || [];
    root.innerHTML = items.map(function (r) {
      return '<div class="stat"><div class="stat__value">' + fmt(r.value) + '</div>' +
        '<div class="stat__label">' + fmt(r.label) + '</div></div>';
    }).join('');
  };

  render['testing-checkpoints'] = function (root) {
    var items = (C.testing && C.testing.checkpoints) || [];
    root.innerHTML = items.map(function (c, i) {
      return '<article class="timeline__item reveal">' +
        '<div class="timeline__marker" aria-hidden="true"></div>' +
        '<div class="timeline__body">' +
          '<div class="timeline__meta"><span>' + fmt(c.date) + '</span><span>Step 0' + (i + 1) + '</span></div>' +
          '<h3>' + fmt(c.title) + '</h3>' +
          '<p>' + fmt(c.body) + '</p>' +
          '<div class="timeline__result">' + fmt(c.result) + '</div>' +
        '</div>' +
        '</article>';
    }).join('');
  };

  render.challenges = function (root) {
    var items = (C.testing && C.testing.challenges) || [];
    root.innerHTML = items.map(function (c, i) {
      return '<article class="card reveal">' +
        '<div class="card__icon" aria-hidden="true">' + icon('bolt') + '</div>' +
        '<h3>' + fmt(c.title) + '</h3>' +
        '<p>' + fmt(c.body) + '</p>' +
        '<div class="card__meta"><span>0' + (i + 1) + '</span><span>Challenge</span></div>' +
        '</article>';
    }).join('');
  };

  /* ------------------------------------------------------------ gallery */
  var lightbox = { el: null, items: [], index: 0, lastFocus: null };

  function galleryItems() {
    return (C.gallery && C.gallery.items) || [];
  }

  function openLightbox(index) {
    lightbox.index = index;
    var item = lightbox.items[index];
    if (!item) return;
    var stage = qs('[data-lb-stage]', lightbox.el);
    var title = qs('[data-lb-title]', lightbox.el);
    var meta = qs('[data-lb-meta]', lightbox.el);
    var catLabel = (qs('[data-lb-cat]', lightbox.el));
    var cats = (C.gallery && C.gallery.categories) || [];
    var cat = cats.filter(function (c) { return c.id === item.cat; })[0];

    title.textContent = item.title;
    meta.textContent = 'Item ' + (index + 1) + ' of ' + lightbox.items.length;
    catLabel.textContent = cat ? cat.label : item.cat;

    if (item.src) {
      stage.innerHTML = item.kind === 'video'
        ? '<video src="' + esc(item.src) + '" controls playsinline></video>'
        : '<img src="' + esc(item.src) + '" alt="' + esc(item.title) + '">';
    } else {
      stage.innerHTML = '<div class="lightbox__placeholder">' + icon('frame') +
        '<h3>' + fmt(item.title) + '</h3>' +
        '<p>' + fmt(item.note) + '</p>' +
        '<p class="mt-s">Slot ready for a ' + (item.kind === 'video' ? 'video' : 'photo') +
        '. Drop the file into <code>assets/img/gallery/</code> and set <code>src</code> for this item in ' +
        '<code>js/content.js</code>.</p></div>';
    }

    lightbox.el.classList.add('is-open');
    lightbox.el.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    var close = qs('[data-lb-close]', lightbox.el);
    if (close) close.focus();
  }

  function closeLightbox() {
    lightbox.el.classList.remove('is-open');
    lightbox.el.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    if (lightbox.lastFocus) lightbox.lastFocus.focus();
  }

  function stepLightbox(dir) {
    if (!lightbox.items.length) return;
    lightbox.index = (lightbox.index + dir + lightbox.items.length) % lightbox.items.length;
    openLightbox(lightbox.index);
  }

  function initGallery() {
    var grid = qs('[data-gallery]');
    if (!grid) return;
    var items = galleryItems();
    var cats = (C.gallery && C.gallery.categories) || [];
    var filterRoot = qs('[data-filters]');

    function counts(id) {
      return id === 'all' ? items.length : items.filter(function (i) { return i.cat === id; }).length;
    }

    if (filterRoot) {
      filterRoot.innerHTML = cats.map(function (c) {
        return '<button class="filter" type="button" data-filter="' + esc(c.id) + '" aria-pressed="' +
          (c.id === 'all' ? 'true' : 'false') + '">' + fmt(c.label) +
          '<b>' + counts(c.id) + '</b></button>';
      }).join('');
      filterRoot.addEventListener('click', function (e) {
        var btn = e.target.closest('[data-filter]');
        if (!btn) return;
        var id = btn.getAttribute('data-filter');
        qsa('.filter', filterRoot).forEach(function (b) {
          b.setAttribute('aria-pressed', String(b === btn));
        });
        qsa('.tile', grid).forEach(function (tile) {
          var show = id === 'all' || tile.getAttribute('data-cat') === id;
          tile.classList.toggle('is-hidden', !show);
        });
      });
    }

    grid.innerHTML = items.map(function (item, i) {
      return '<button class="tile" type="button" data-cat="' + esc(item.cat) + '" data-index="' + i + '">' +
        '<div class="tile__inner">' +
          '<div class="tile__top"><span class="tile__cat">' + esc(labelFor(item.cat, cats)) + '</span>' +
          '<span class="tile__idx">' + (i + 1 < 10 ? '0' : '') + (i + 1) + '</span></div>' +
          '<div class="tile__mid">' + icon(item.kind === 'video' ? 'play-square' : 'frame') +
            '<span>[ADD: ' + esc(item.kind === 'video' ? 'video' : 'photo') + '] ' + fmt(item.note) + '</span></div>' +
          '<div class="tile__title">' + fmt(item.title) + '<small>' + esc(item.kind) + '</small></div>' +
        '</div>' +
        (item.kind === 'video' ? '<span class="tile__play" aria-hidden="true">' + icon('play') + '</span>' : '') +
        '</button>';
    }).join('');

    grid.addEventListener('click', function (e) {
      var tile = e.target.closest('.tile');
      if (!tile) return;
      var idx = parseInt(tile.getAttribute('data-index'), 10);
      lightbox.items = qsa('.tile:not(.is-hidden)', grid).map(function (t) {
        return items[parseInt(t.getAttribute('data-index'), 10)];
      }).filter(Boolean);
      var visibleIndex = qsa('.tile:not(.is-hidden)', grid).indexOf(tile);
      lightbox.lastFocus = tile;
      openLightbox(visibleIndex);
    });

    lightbox.el = qs('[data-lightbox]');
    if (!lightbox.el) return;
    qs('[data-lb-close]', lightbox.el).addEventListener('click', closeLightbox);
    qs('[data-lb-prev]', lightbox.el).addEventListener('click', function () { stepLightbox(-1); });
    qs('[data-lb-next]', lightbox.el).addEventListener('click', function () { stepLightbox(1); });
    lightbox.el.addEventListener('click', function (e) {
      if (e.target === lightbox.el) closeLightbox();
    });
    document.addEventListener('keydown', function (e) {
      if (!lightbox.el.classList.contains('is-open')) return;
      if (e.key === 'Escape') closeLightbox();
      if (e.key === 'ArrowRight') stepLightbox(1);
      if (e.key === 'ArrowLeft') stepLightbox(-1);
    });
  }

  function labelFor(id, cats) {
    var hit = cats.filter(function (c) { return c.id === id; })[0];
    return hit ? hit.label : id;
  }

  /* -------------------------------------------------------------- icons */
  var ICONS = {
    node: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><circle cx="12" cy="12" r="3.2"/><circle cx="5" cy="6" r="1.6"/><circle cx="19" cy="6" r="1.6"/><circle cx="5" cy="18" r="1.6"/><circle cx="19" cy="18" r="1.6"/><path d="M6.4 7.1 9.4 9.9M17.6 7.1 14.6 9.9M6.4 16.9l3-2.8M17.6 16.9l-3-2.8"/></svg>',
    bolt: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M13 2 4.5 13.5H11l-1 8.5 8.5-11.5H12l1-8.5Z"/></svg>',
    frame: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.3"><rect x="3.2" y="3.2" width="17.6" height="17.6" rx="1"/><path d="M3.2 8.4h17.6M3.2 15.6h17.6M8.4 3.2v17.6M15.6 3.2v17.6"/></svg>',
    play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13l11-6.5-11-6.5Z"/></svg>',
    'play-square': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.3"><rect x="3.2" y="4.6" width="17.6" height="14.8" rx="1"/><path d="M10.4 9.2v5.6l4.8-2.8-4.8-2.8Z" fill="currentColor" stroke="none"/></svg>',
    arrow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M4 12h15M13 6l6 6-6 6"/></svg>',
    close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    chevL: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M15 5l-7 7 7 7"/></svg>',
    chevR: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M9 5l7 7-7 7"/></svg>',
    download: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M12 3v12M7 11l5 5 5-5M4 20h16"/></svg>'
  };

  function icon(name) { return ICONS[name] || ''; }

  /* ---------------------------------------------------------- bootstrap */
  function init() {
    initHeader();
    initTheme();
    initActiveNav();
    initYear();
    initBindings();

    qsa('[data-render]').forEach(function (root) {
      var fn = render[root.getAttribute('data-render')];
      if (fn) fn(root);
    });

    qsa('[data-icon]').forEach(function (el) {
      el.insertAdjacentHTML('afterbegin', icon(el.getAttribute('data-icon')));
    });

    initGallery();
    initReveal();

    // Expose a couple of helpers for the viewer / telemetry scripts.
    window.SOBEK_UI = { fmt: fmt, esc: esc, icon: icon };
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
