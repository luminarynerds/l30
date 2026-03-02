/* ============================================================
   LSC Alt Frontend - App.js
   Hash-based SPA router, API client, page renderers
   All user-provided data is sanitized via esc() before rendering.
   ============================================================ */

(function () {
  'use strict';

  const API = '/api/v1';

  // --- API Client ---
  async function api(path) {
    const res = await fetch(API + path);
    if (!res.ok) throw new Error(`API ${res.status}: ${path}`);
    return res.json();
  }

  // --- Router ---
  const routes = {
    '/': renderHome,
    '/catalog': renderCatalog,
    '/events': renderEvents,
    '/branches': renderBranches,
    '/rooms': renderRooms,
    '/programs': renderPrograms,
    '/cannabis': renderCannabis,
    '/help': renderHelp,
    '/about': renderAbout,
    '/contact': renderContact,
  };

  function getRoute() {
    const hash = location.hash.slice(1) || '/';
    return hash.split('?')[0];
  }

  function getParams() {
    const hash = location.hash.slice(1) || '/';
    const idx = hash.indexOf('?');
    if (idx === -1) return {};
    return Object.fromEntries(new URLSearchParams(hash.slice(idx + 1)));
  }

  function navigate() {
    const route = getRoute();
    const app = document.getElementById('app');
    const tmplId = 'tmpl-' + (route === '/' ? 'home' : route.slice(1));
    const tmpl = document.getElementById(tmplId);

    if (tmpl) {
      app.textContent = '';
      app.appendChild(tmpl.content.cloneNode(true));
      const handler = routes[route];
      if (handler) handler(getParams());
    } else {
      app.textContent = '';
      const wrap = document.createElement('div');
      wrap.className = 'section';
      const inner = document.createElement('div');
      inner.className = 'container';
      const h = document.createElement('h1');
      h.textContent = 'Page Not Found';
      const p = document.createElement('p');
      const a = document.createElement('a');
      a.href = '#/';
      a.textContent = 'Return home';
      p.appendChild(a);
      inner.appendChild(h);
      inner.appendChild(p);
      wrap.appendChild(inner);
      app.appendChild(wrap);
    }

    // Update active nav link
    document.querySelectorAll('.nav-links a').forEach(function(a) {
      var href = a.getAttribute('href');
      var isActive = href === '#' + route || (route === '/' && href === '#/');
      a.classList.toggle('active', isActive);
      if (isActive) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });

    // Close mobile nav
    document.getElementById('nav-links').classList.remove('open');

    // Scroll to top
    window.scrollTo(0, 0);
  }

  window.addEventListener('hashchange', navigate);

  // --- Helpers ---
  function $(id) { return document.getElementById(id); }

  // XSS-safe HTML escaping: creates a text node and extracts its escaped value
  function esc(str) {
    if (str == null) return '';
    var d = document.createElement('div');
    d.textContent = String(str);
    return d.innerHTML;
  }

  function truncate(str, len) {
    if (!str) return '';
    return str.length > len ? str.slice(0, len) + '...' : str;
  }

  function formatDate(d) {
    if (!d) return '';
    var dt = new Date(d);
    return dt.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
  }

  function formatTime(d) {
    if (!d) return '';
    var dt = new Date(d);
    return dt.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  }

  // Safe DOM element creation helpers
  function el(tag, attrs, children) {
    var node = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function(k) {
        if (k === 'className') node.className = attrs[k];
        else if (k === 'textContent') node.textContent = attrs[k];
        else node.setAttribute(k, attrs[k]);
      });
    }
    if (children) {
      if (typeof children === 'string') node.textContent = children;
      else if (Array.isArray(children)) children.forEach(function(c) { if (c) node.appendChild(c); });
      else node.appendChild(children);
    }
    return node;
  }

  // Build card using safe DOM methods. Returns an HTML string where all dynamic
  // values have been escaped via esc().
  function badgeHtml(text, type) {
    return '<span class="badge badge-' + (type || 'gray') + '">' + esc(text) + '</span>';
  }

  function setContent(container, htmlStr) {
    // All dynamic values in htmlStr are pre-escaped via esc() before interpolation.
    // This is safe because esc() converts all HTML-special characters to entities.
    container.innerHTML = htmlStr; // eslint-disable-line
  }

  function showLoading(elem) {
    elem.textContent = '';
    var d = document.createElement('div');
    d.className = 'loading';
    d.textContent = 'Loading...';
    elem.appendChild(d);
  }

  function showEmpty(elem, msg) {
    elem.textContent = '';
    var d = document.createElement('div');
    d.className = 'empty-state';
    d.textContent = msg || 'Nothing to show yet.';
    elem.appendChild(d);
  }

  function showError(elem, msg) {
    elem.textContent = '';
    var d = document.createElement('div');
    d.className = 'error-state';
    d.textContent = msg || 'Something went wrong.';
    elem.appendChild(d);
  }

  // --- Card Renderers (all dynamic data escaped) ---

  function eventCardHtml(ev) {
    var img = ev.image_url || ev.image;
    var imgHtml = img ? '<img class="card-img" src="' + esc(img) + '" alt="" loading="lazy">' : '';
    var date = ev.start_time || ev.start_date || ev.date;
    var audience = ev.audience || ev.age_group;
    return '<div class="card">'
      + imgHtml
      + '<div class="card-body">'
      + '<div class="card-meta">' + esc(formatDate(date)) + (date ? ' &middot; ' + esc(formatTime(date)) : '') + '</div>'
      + '<h3 class="card-title">' + esc(ev.title || ev.name) + '</h3>'
      + '<p class="card-desc">' + esc(truncate(ev.description, 120)) + '</p>'
      + '</div>'
      + '<div class="card-footer">'
      + (ev.category ? badgeHtml(ev.category, 'teal') : '')
      + (audience ? badgeHtml(audience, 'gold') : '')
      + (ev.location ? badgeHtml(ev.location, 'gray') : '')
      + '</div></div>';
  }

  function strainCardHtml(s) {
    var effects = s.effects || [];
    var flavors = s.flavors || [];
    var typeBadge = s.type ? badgeHtml(s.type, s.type === 'sativa' ? 'green' : s.type === 'indica' ? 'teal' : 'gold') : '';
    return '<div class="card"><div class="card-body">'
      + '<h3 class="card-title">' + esc(s.name) + '</h3>'
      + '<div class="strain-stats">'
      + (s.thc_content != null ? '<span class="strain-stat"><strong>THC:</strong> ' + esc(s.thc_content) + '%</span>' : '')
      + (s.cbd_content != null ? '<span class="strain-stat"><strong>CBD:</strong> ' + esc(s.cbd_content) + '%</span>' : '')
      + '</div>'
      + (effects.length ? '<div class="effects-list">' + effects.map(function(e) { return badgeHtml(e, 'green'); }).join('') + '</div>' : '')
      + (flavors.length ? '<div class="flavors-list">' + flavors.map(function(f) { return badgeHtml(f, 'gold'); }).join('') + '</div>' : '')
      + '</div><div class="card-footer">' + typeBadge + '</div></div>';
  }

  // --- Page Renderers ---

  // HOME
  async function renderHome() {
    // Load today's hours from Main Branch
    try {
      var data = await api('/branches');
      var branches = Array.isArray(data) ? data : (data.data || data.items || []);
      var main = branches.find(function(b) { return b.name === 'Main Branch Library' || b.branch_type === 'main'; });
      var hoursEl = $('hero-hours-value');
      if (main && main.hours) {
        var days = ['sunday','monday','tuesday','wednesday','thursday','friday','saturday'];
        var today = days[new Date().getDay()];
        var todayHours = main.hours[today] || main.hours[today.charAt(0).toUpperCase() + today.slice(1)];
        if (todayHours) {
          hoursEl.textContent = typeof todayHours === 'string' ? todayHours : todayHours.open + ' - ' + todayHours.close;
        } else {
          hoursEl.textContent = 'Check branch page';
        }
      } else {
        hoursEl.textContent = 'Mon-Sat 9AM-9PM, Sun 12-5PM';
      }
    } catch (e) {
      var fallback = $('hero-hours-value');
      if (fallback) fallback.textContent = 'Mon-Sat 9AM-9PM, Sun 12-5PM';
    }

    // Load upcoming events
    var eventsEl = $('home-events');
    showLoading(eventsEl);
    try {
      var evData = await api('/events?per_page=6&page=1');
      var events = evData.data || evData.items || [];
      if (events.length === 0) { showEmpty(eventsEl, 'No upcoming events.'); return; }
      setContent(eventsEl, events.slice(0, 6).map(eventCardHtml).join(''));
    } catch (e) {
      showError(eventsEl, 'Could not load events.');
    }
  }

  // CATALOG
  var catalogState = { q: '', page: 1, type: '' };

  async function renderCatalog(params) {
    if (params.q) catalogState.q = params.q;
    var form = $('catalog-search-form');
    var input = $('catalog-q');
    var results = $('catalog-results');
    var pagination = $('catalog-pagination');
    var filtersEl = $('catalog-filters');

    input.value = catalogState.q;

    form.onsubmit = function(e) {
      e.preventDefault();
      catalogState.q = input.value.trim();
      catalogState.page = 1;
      doCatalogSearch();
    };

    if (catalogState.q) doCatalogSearch();

    async function doCatalogSearch() {
      if (!catalogState.q) return;
      showLoading(results);
      pagination.textContent = '';
      try {
        var url = '/catalog/search?q=' + encodeURIComponent(catalogState.q) + '&per_page=12&page=' + catalogState.page;
        if (catalogState.type) url += '&type=' + encodeURIComponent(catalogState.type);
        var data = await api(url);
        var items = data.items || data.data || [];

        // Populate type filter from facets
        if (data.facets && data.facets.type) {
          var sel = $('filter-type');
          var optHtml = '<option value="">All</option>';
          Object.entries(data.facets.type).forEach(function(entry) {
            var t = entry[0], count = entry[1];
            optHtml += '<option value="' + esc(t) + '"' + (t === catalogState.type ? ' selected' : '') + '>' + esc(t) + ' (' + esc(count) + ')</option>';
          });
          setContent(sel, optHtml);
          sel.onchange = function() { catalogState.type = sel.value; catalogState.page = 1; doCatalogSearch(); };
          filtersEl.hidden = false;
        }

        if (items.length === 0) { showEmpty(results, 'No results found.'); return; }

        setContent(results, items.map(function(item) {
          var cover = item.cover_url || item.cover_image;
          var coverHtml = cover
            ? '<img class="catalog-cover" src="' + esc(cover) + '" alt="" loading="lazy">'
            : '<div class="catalog-cover-placeholder">&#128218;</div>';
          var status = item.status || item.availability_status;
          var statusBadge = status
            ? badgeHtml(status, status === 'available' ? 'green' : status === 'checked_out' ? 'red' : 'gray')
            : '';
          return '<div class="catalog-item">'
            + coverHtml
            + '<div class="catalog-info">'
            + '<h3>' + esc(item.title) + '</h3>'
            + '<div class="author">' + esc(item.author || item.authors || '') + '</div>'
            + (item.type ? badgeHtml(item.type, 'teal') : '') + ' ' + statusBadge
            + (item.isbn ? '<div class="card-meta">ISBN: ' + esc(item.isbn) + '</div>' : '')
            + '</div></div>';
        }).join(''));

        // Pagination
        var totalPages = data.pages || data.total_pages || 1;
        if (totalPages > 1) {
          var pgHtml = '';
          if (catalogState.page > 1) pgHtml += '<button data-page="' + (catalogState.page - 1) + '">&laquo; Prev</button>';
          for (var p = 1; p <= Math.min(totalPages, 7); p++) {
            pgHtml += '<button data-page="' + p + '"' + (p === catalogState.page ? ' class="active"' : '') + '>' + p + '</button>';
          }
          if (catalogState.page < totalPages) pgHtml += '<button data-page="' + (catalogState.page + 1) + '">Next &raquo;</button>';
          setContent(pagination, pgHtml);
          pagination.querySelectorAll('button').forEach(function(btn) {
            btn.onclick = function() { catalogState.page = +btn.dataset.page; doCatalogSearch(); };
          });
        }
      } catch (e) {
        showError(results, 'Search failed. Please try again.');
      }
    }
  }

  // EVENTS
  async function renderEvents() {
    var grid = $('events-grid');
    var pagination = $('events-pagination');
    var filters = $('event-filters');
    var page = 1;
    var activeFilter = 'all';

    async function loadEvents() {
      showLoading(grid);
      try {
        var data = await api('/events?per_page=12&page=' + page);
        var events = data.data || data.items || [];
        if (events.length === 0) { showEmpty(grid, 'No upcoming events.'); return; }

        // Build filter buttons from categories
        var cats = [];
        var seen = {};
        events.forEach(function(e) {
          if (e.category && !seen[e.category]) { cats.push(e.category); seen[e.category] = true; }
        });
        if (cats.length > 0 && filters.children.length <= 1) {
          cats.forEach(function(cat) {
            var btn = document.createElement('button');
            btn.className = 'filter-btn';
            btn.dataset.filter = cat;
            btn.textContent = cat;
            filters.appendChild(btn);
          });
        }
        filters.querySelectorAll('.filter-btn').forEach(function(btn) {
          btn.classList.toggle('active', btn.dataset.filter === activeFilter);
          btn.onclick = function() {
            activeFilter = btn.dataset.filter;
            renderFiltered(events);
            filters.querySelectorAll('.filter-btn').forEach(function(b) { b.classList.toggle('active', b.dataset.filter === activeFilter); });
          };
        });

        renderFiltered(events);

        // Pagination
        var totalPages = (data.pagination && data.pagination.pages) || data.pages || 1;
        if (totalPages > 1) {
          var pgHtml = '';
          if (page > 1) pgHtml += '<button data-page="' + (page - 1) + '">&laquo; Prev</button>';
          for (var p = 1; p <= Math.min(totalPages, 7); p++) {
            pgHtml += '<button data-page="' + p + '"' + (p === page ? ' class="active"' : '') + '>' + p + '</button>';
          }
          if (page < totalPages) pgHtml += '<button data-page="' + (page + 1) + '">Next &raquo;</button>';
          setContent(pagination, pgHtml);
          pagination.querySelectorAll('button').forEach(function(btn) {
            btn.onclick = function() { page = +btn.dataset.page; loadEvents(); };
          });
        }
      } catch (e) {
        showError(grid, 'Could not load events.');
      }
    }

    function renderFiltered(events) {
      var filtered = activeFilter === 'all' ? events : events.filter(function(e) { return e.category === activeFilter; });
      setContent(grid, filtered.map(eventCardHtml).join(''));
    }

    loadEvents();
  }

  // BRANCHES
  async function renderBranches() {
    var grid = $('branches-grid');
    showLoading(grid);
    try {
      var data = await api('/branches');
      var branches = Array.isArray(data) ? data : (data.data || data.items || []);
      if (branches.length === 0) { showEmpty(grid, 'No branch information available.'); return; }

      setContent(grid, branches.map(function(b) {
        var hoursHtml = '';
        if (b.hours && typeof b.hours === 'object') {
          hoursHtml = '<dl class="branch-hours">';
          Object.keys(b.hours).forEach(function(day) {
            var hrs = b.hours[day];
            hoursHtml += '<dt>' + esc(day) + ':</dt><dd>' + esc(typeof hrs === 'string' ? hrs : hrs.open + ' - ' + hrs.close) + '</dd>';
          });
          hoursHtml += '</dl>';
        }
        var amenities = b.amenities || [];
        var amenityHtml = amenities.length
          ? '<div class="amenity-list">' + amenities.map(function(a) { return badgeHtml(a, 'teal'); }).join('') + '</div>'
          : '';

        return '<div class="card"><div class="card-body">'
          + '<h3 class="card-title">' + esc(b.name) + '</h3>'
          + '<div class="card-meta">' + esc(b.address || '') + '</div>'
          + (b.phone ? '<div class="card-meta">Phone: <a href="tel:' + esc(b.phone) + '">' + esc(b.phone) + '</a></div>' : '')
          + hoursHtml
          + amenityHtml
          + '</div></div>';
      }).join(''));
    } catch (e) {
      showError(grid, 'Could not load branch information.');
    }
  }

  // ROOMS
  async function renderRooms() {
    var grid = $('rooms-grid');
    showLoading(grid);
    try {
      var data = await api('/rooms');
      var rooms = data.items || data.data || [];
      if (rooms.length === 0) { showEmpty(grid, 'No meeting rooms available.'); return; }

      setContent(grid, rooms.map(function(r) {
        var amenities = r.amenities || [];
        return '<div class="card"><div class="card-body">'
          + '<h3 class="card-title">' + esc(r.name) + '</h3>'
          + (r.capacity ? '<div class="room-capacity">Capacity: ' + esc(r.capacity) + ' people</div>' : '')
          + '<p class="card-desc">' + esc(r.description || '') + '</p>'
          + (amenities.length ? '<div class="amenity-list">' + amenities.map(function(a) { return badgeHtml(a, 'teal'); }).join('') + '</div>' : '')
          + '</div><div class="card-footer">'
          + (r.availability ? badgeHtml('Available', 'green') : badgeHtml('Check availability', 'gray'))
          + '</div></div>';
      }).join(''));
    } catch (e) {
      showError(grid, 'Could not load meeting rooms.');
    }
  }

  // PROGRAMS
  async function renderPrograms() {
    var grid = $('programs-grid');
    showLoading(grid);
    try {
      var data = await api('/reading-programs');
      var programs = data.items || data.data || [];
      if (programs.length === 0) { showEmpty(grid, 'No reading programs available.'); return; }

      setContent(grid, programs.map(function(p) {
        var goals = p.goals || [];
        var goalsHtml = '';
        if (goals.length) {
          goalsHtml = '<ul style="margin-top:0.5rem;padding-left:1.25rem;font-size:0.9rem">'
            + goals.map(function(g) { return '<li>' + esc(typeof g === 'string' ? g : g.description || g.name || '') + '</li>'; }).join('')
            + '</ul>';
        }
        return '<div class="card"><div class="card-body">'
          + '<h3 class="card-title">' + esc(p.name) + '</h3>'
          + '<p class="card-desc">' + esc(truncate(p.description, 150)) + '</p>'
          + goalsHtml
          + '</div><div class="card-footer">'
          + (p.type ? badgeHtml(p.type, 'teal') : '')
          + (p.age_group ? badgeHtml(p.age_group, 'gold') : '')
          + '</div></div>';
      }).join(''));
    } catch (e) {
      showError(grid, 'Could not load reading programs.');
    }
  }

  // CANNABIS
  async function renderCannabis() {
    var popularEl = $('cannabis-popular');
    var strainsEl = $('cannabis-strains');
    var eventsEl = $('cannabis-events');

    showLoading(popularEl);
    showLoading(strainsEl);
    showLoading(eventsEl);

    // Popular strains
    try {
      var data = await api('/cannabis/strains/popular?limit=6');
      var strains = data.items || data.data || [];
      if (strains.length === 0) { showEmpty(popularEl, 'No popular strains yet.'); }
      else { setContent(popularEl, strains.map(strainCardHtml).join('')); }
    } catch (e) { showError(popularEl, 'Could not load popular strains.'); }

    // All strains
    try {
      var data2 = await api('/cannabis/strains?per_page=12');
      var strains2 = data2.items || data2.data || [];
      if (strains2.length === 0) { showEmpty(strainsEl, 'No strains available.'); }
      else { setContent(strainsEl, strains2.map(strainCardHtml).join('')); }
    } catch (e) { showError(strainsEl, 'Could not load strains.'); }

    // Cannabis events
    try {
      var data3 = await api('/cannabis/events');
      var events = data3.items || data3.data || [];
      if (events.length === 0) { showEmpty(eventsEl, 'No cannabis events scheduled.'); }
      else { setContent(eventsEl, events.map(eventCardHtml).join('')); }
    } catch (e) { showError(eventsEl, 'Could not load cannabis events.'); }
  }

  // HELP (static content from template)
  function renderHelp() { /* template handles all content */ }

  // ABOUT (static content from template)
  function renderAbout() { /* template handles all content */ }

  // CONTACT
  async function renderContact() {
    var branchesEl = $('contact-branches');
    var form = $('contact-form');

    showLoading(branchesEl);
    try {
      var data = await api('/branches');
      var branches = Array.isArray(data) ? data : (data.data || data.items || []);
      if (branches.length === 0) { showEmpty(branchesEl); return; }

      var SHOW_INITIAL = 5;
      var branchItems = branches.map(function(b) {
        return '<div class="contact-branch-item">'
          + '<h3>' + esc(b.name) + '</h3>'
          + '<p>' + esc(b.address || '') + '</p>'
          + (b.phone ? '<p><a href="tel:' + esc(b.phone) + '">' + esc(b.phone) + '</a></p>' : '')
          + '</div>';
      });
      var html = '<h2>Our Locations</h2>'
        + branchItems.slice(0, SHOW_INITIAL).join('')
        + (branches.length > SHOW_INITIAL
          ? '<div class="contact-branches-extra" id="contact-extra" hidden>' + branchItems.slice(SHOW_INITIAL).join('') + '</div>'
            + '<button class="contact-show-all" id="contact-show-all">Show all ' + esc(branches.length) + ' locations</button>'
          : '');
      setContent(branchesEl, html);
      var showBtn = $('contact-show-all');
      if (showBtn) {
        showBtn.onclick = function() {
          $('contact-extra').hidden = false;
          showBtn.hidden = true;
        };
      }
    } catch (e) { showError(branchesEl, 'Could not load contact info.'); }

    form.onsubmit = function(e) {
      e.preventDefault();
      form.textContent = '';
      var msg = document.createElement('p');
      msg.style.cssText = 'padding:2rem;text-align:center;color:#2d6a4f;font-weight:600';
      msg.textContent = "Thank you for your message! We'll be in touch soon.";
      form.appendChild(msg);
    };
  }

  // --- Mobile Nav Toggle ---
  document.getElementById('nav-toggle').addEventListener('click', function() {
    document.getElementById('nav-links').classList.toggle('open');
  });

  // --- Hero Search redirect ---
  document.addEventListener('submit', function(e) {
    if (e.target.id === 'hero-search') {
      e.preventDefault();
      var q = document.getElementById('hero-search-input').value.trim();
      if (q) location.hash = '#/catalog?q=' + encodeURIComponent(q);
    }
  });

  // --- Init ---
  if (!location.hash) location.hash = '#/';
  navigate();
})();
