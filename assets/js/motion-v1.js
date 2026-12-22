/* Microsites de palestra — movimento, vídeos, recortes e resumo. Formulário fica em lead-v1.js. */
(function () {
  'use strict';

  var doc = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var $ = function (sel, ctx) { return (ctx || document).querySelector(sel); };
  var $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); };

  function track(name, params) {
    try { if (typeof window.gtag === 'function') window.gtag('event', name, params || {}); } catch (e) { /* noop */ }
  }

  /* 1. Sequência de entrada do hero (o único movimento automático da página) */
  function ready() { doc.classList.add('is-ready'); }
  if (document.fonts && document.fonts.ready) {
    Promise.race([document.fonts.ready, new Promise(function (r) { setTimeout(r, 700); })])
      .then(function () { requestAnimationFrame(ready); });
  } else {
    ready();
  }

  /* 2. Header sólido após rolar + parallax leve (hero e retrato) */
  var header = $('[data-header]');
  var layers = $$('[data-parallax]').map(function (el) {
    return { el: el, speed: parseFloat(el.getAttribute('data-parallax')) || 0, host: el.parentElement };
  });
  var inner = $$('[data-parallax-inner]').map(function (el) {
    return { el: el, speed: parseFloat(el.getAttribute('data-parallax-inner')) || 0, host: el.parentElement };
  });
  var ticking = false;

  function frame() {
    ticking = false;
    if (header) header.classList.toggle('is-scrolled', window.scrollY > 24);
    if (reduce.matches) return;
    var vh = window.innerHeight;
    layers.forEach(function (l) {
      var r = l.host.getBoundingClientRect();
      if (r.bottom < 0 || r.top > vh) return;
      l.el.style.transform = 'translate3d(0,' + (-r.top * l.speed).toFixed(1) + 'px,0)';
    });
    inner.forEach(function (l) {
      var r = l.host.getBoundingClientRect();
      if (r.bottom < 0 || r.top > vh) return;
      var c = r.top + r.height / 2 - vh / 2;
      var max = r.height * 0.075;
      var y = Math.max(-max, Math.min(max, -c * l.speed));
      l.el.style.transform = 'translate3d(0,' + y.toFixed(1) + 'px,0)';
    });
  }
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });
  frame();

  /* 3. Dock de CTA no mobile: aparece depois do hero, some no formulário */
  var dock = $('[data-dock]');
  var hero = $('.hero');
  var ask = $('#proposta');
  if (dock && hero && ask && 'IntersectionObserver' in window) {
    var state = { hero: true, ask: false };
    var setDock = function () {
      var show = !state.hero && !state.ask;
      dock.classList.toggle('is-visible', show);
      dock.setAttribute('aria-hidden', show ? 'false' : 'true');
      var link = $('a', dock);
      if (link) link.tabIndex = show ? 0 : -1;
    };
    new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.target === hero) state.hero = e.isIntersecting;
        if (e.target === ask) state.ask = e.isIntersecting;
      });
      setDock();
    }, { threshold: 0.05 }).observe(hero);
    new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { state.ask = e.isIntersecting; });
      setDock();
    }, { threshold: 0.05 }).observe(ask);
  }

  /* 4. Vídeos: fachada leve, o iframe do YouTube só carrega no clique */
  $$('[data-yt]').forEach(function (frameEl) {
    var id = frameEl.getAttribute('data-yt');
    var img = $('img', frameEl);
    var fallback = function () {
      if (img && img.src.indexOf('hqdefault') === -1) img.src = 'https://i.ytimg.com/vi/' + id + '/hqdefault.jpg';
    };
    if (img) {
      img.addEventListener('error', fallback);
      // YouTube devolve um cinza 120x90 quando a capa maxres não existe
      img.addEventListener('load', function () { if (img.naturalWidth > 0 && img.naturalWidth <= 120) fallback(); });
      if (img.complete && img.naturalWidth === 0) fallback();
    }
    var btn = $('.video__play', frameEl);
    if (!btn) return;
    btn.addEventListener('click', function () {
      var iframe = document.createElement('iframe');
      var start = frameEl.getAttribute('data-start') || '';
      iframe.src = 'https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&rel=0&modestbranding=1&playsinline=1' + (start ? '&start=' + encodeURIComponent(start) : '');
      iframe.title = frameEl.getAttribute('data-title') || 'Vídeo';
      iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
      iframe.setAttribute('allowfullscreen', '');
      iframe.referrerPolicy = 'strict-origin-when-cross-origin';
      frameEl.replaceChildren(iframe);
      frameEl.classList.add('is-playing');
      iframe.focus();
      track('video_start', { video_provider: 'youtube', video_id: id });
    });
  });

  /* 5. Recortes: acordeão exclusivo (fallback para navegadores sem details[name]) */
  var talks = $$('details.talk');
  if (!('name' in HTMLDetailsElement.prototype)) {
    talks.forEach(function (d) {
      d.addEventListener('toggle', function () {
        if (!d.open) return;
        talks.forEach(function (o) { if (o !== d) o.open = false; });
      });
    });
  }
  function openTalk(hash, focus) {
    var d = hash && $(hash);
    if (!d || !d.classList.contains('talk')) return false;
    d.open = true;
    d.scrollIntoView({ behavior: reduce.matches ? 'auto' : 'smooth', block: 'start' });
    if (focus) { var s = $('summary', d); if (s) s.focus({ preventScroll: true }); }
    return true;
  }
  $$('a[href^="#recorte-"]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      if (openTalk(a.getAttribute('href'), true)) {
        e.preventDefault();
        history.replaceState(null, '', a.getAttribute('href'));
      }
    });
  });
  if (location.hash.indexOf('#recorte-') === 0) openTalk(location.hash, false);

  /* 6. "Quero este recorte" preenche o formulário e o resumo */
  var select = $('#f-recorte');
  var resumoRecorte = $('[data-resumo-recorte]');
  var DEFAULT_RECORTE = 'a definir conforme o objetivo do evento';
  function setRecorte(v) {
    if (select) select.value = v || '';
    if (resumoRecorte) resumoRecorte.textContent = v || DEFAULT_RECORTE;
  }
  $$('[data-recorte]').forEach(function (a) {
    a.addEventListener('click', function () {
      var v = a.getAttribute('data-recorte');
      setRecorte(v);
      track('select_content', { content_type: 'recorte', item_id: v });
    });
  });
  if (select) select.addEventListener('change', function () { setRecorte(select.value); });

  /* 7. Resumo para a diretoria: copiar e compartilhar */
  function textOf(sel) {
    var el = $(sel);
    if (!el) return '';
    return $$('p', el).map(function (p) { return p.textContent.replace(/\s+/g, ' ').trim(); }).join('\n');
  }
  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).then(function () { return true; }, function () { return legacyCopy(text); });
    }
    return Promise.resolve(legacyCopy(text));
  }
  function legacyCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    ta.remove();
    return ok;
  }
  var briefStatus = $('.brief__status');
  $$('[data-copy]').forEach(function (btn) {
    var label = btn.textContent;
    btn.addEventListener('click', function () {
      copyText(textOf(btn.getAttribute('data-copy'))).then(function (ok) {
        if (briefStatus) briefStatus.textContent = ok ? 'Copiado. Cole no e-mail ou no WhatsApp.' : 'Não deu para copiar. Selecione o texto e copie manualmente.';
        if (ok) {
          btn.textContent = 'Resumo copiado';
          setTimeout(function () { btn.textContent = label; }, 2400);
          track('copy_summary', { content_type: 'resumo_diretoria' });
        }
      });
    });
  });
  $$('[data-share]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var text = textOf(btn.getAttribute('data-share'));
      if (navigator.share) {
        navigator.share({ title: document.title, text: text })
          .then(function () { track('share', { method: 'web_share', content_type: 'resumo_diretoria' }); })
          .catch(function () { /* usuário cancelou */ });
      } else {
        window.open('https://wa.me/?text=' + encodeURIComponent(text), '_blank', 'noopener');
        track('share', { method: 'whatsapp', content_type: 'resumo_diretoria' });
      }
    });
  });

  /* 8. CTAs */
  $$('[data-cta]').forEach(function (a) {
    a.addEventListener('click', function () { track('cta_click', { location: a.getAttribute('data-cta') }); });
  });


  /* 10. Motion: reveal + subtle parallax */
  (function(){
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var coarse = window.matchMedia('(hover: none), (max-width: 760px)').matches;
    var reveal = $$('[data-reveal]');
    if (reveal.length) {
      var ro = new IntersectionObserver(function(entries){
        entries.forEach(function(entry){ if(entry.isIntersecting){ entry.target.classList.add('is-visible'); ro.unobserve(entry.target); } });
      }, { rootMargin: '0px 0px -12% 0px', threshold: .08 });
      reveal.forEach(function(el){ ro.observe(el); });
    }
    var sections = $$('[data-motion-section]');
    var parallax = $$('[data-parallax]');
    if (!reduce && sections.length) {
      var active = new Set();
      var ticking = false;
      var so = new IntersectionObserver(function(entries){ entries.forEach(function(e){ if(e.isIntersecting) active.add(e.target); else active.delete(e.target); }); }, { rootMargin: '180px 0px', threshold: 0 });
      sections.forEach(function(s){ so.observe(s); });
      function update(){
        ticking = false;
        active.forEach(function(section){
          var r = section.getBoundingClientRect();
          var progress = Math.max(-1, Math.min(1, (window.innerHeight/2 - (r.top + r.height/2)) / window.innerHeight));
          section.style.setProperty('--section-p', progress.toFixed(3));
          section.style.setProperty('--mx', '50%');
          section.style.setProperty('--my', String(20 + progress * 10) + '%');
        });
        if(!coarse){
          parallax.forEach(function(el){
            var sp = parseFloat(el.getAttribute('data-parallax') || '0');
            var r = el.getBoundingClientRect();
            if(r.bottom < -120 || r.top > window.innerHeight + 120) return;
            var off = Math.max(-42, Math.min(42, (window.innerHeight/2 - (r.top + r.height/2)) * sp));
            el.style.setProperty('--py', off.toFixed(1) + 'px');
          });
        }
      }
      window.addEventListener('scroll', function(){ if(!ticking){ ticking = true; requestAnimationFrame(update); } }, { passive:true });
      window.addEventListener('resize', function(){ if(!ticking){ ticking = true; requestAnimationFrame(update); } }, { passive:true });
      update();
    }
  })();

  /* 11. Ano no rodapé */
  $$('[data-year]').forEach(function (n) { n.textContent = String(new Date().getFullYear()); });
})();
