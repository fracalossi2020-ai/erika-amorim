/* Erika Amorim | site: animações e interações */
(function () {
  'use strict';
  window.__siteStarted = true;

  var root = document.documentElement;
  var reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hasGsap = typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined';
  var finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
  var lenis = null;

  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  // Desempenho: seções fora da tela pausam suas animações decorativas infinitas
  // (sem isso o celular recalcula a página inteira a cada quadro, e tudo trava)
  if ('IntersectionObserver' in window) {
    var offIO = new IntersectionObserver(function (es) {
      es.forEach(function (e) { e.target.classList.toggle('is-off', !e.isIntersecting); });
    }, { rootMargin: '120px 0px' });
    $$('main > section, .footer').forEach(function (s) { s.classList.add('is-off'); offIO.observe(s); });
  }

  // Anos de experiência (nutricionista desde 2007)
  var years = new Date().getFullYear() - 2007;
  $$('[data-years]').forEach(function (el) { el.textContent = years; if (el.hasAttribute('data-count')) el.setAttribute('data-count', years); });
  $$('[data-year]').forEach(function (el) { el.textContent = new Date().getFullYear(); });

  // Quebra um elemento em palavras, preservando elementos internos (ex.: .mark)
  function splitWords(el, cls) {
    var frag = document.createDocumentFragment();
    function build(node, parent) {
      if (node.nodeType === 3) {
        node.textContent.split(/(\s+)/).forEach(function (part) {
          if (!part) return;
          if (/^\s+$/.test(part)) { parent.appendChild(document.createTextNode(' ')); return; }
          var w = document.createElement('span');
          w.className = cls;
          if (cls === 'w') { var inner = document.createElement('span'); inner.textContent = part; w.appendChild(inner); }
          else w.textContent = part;
          parent.appendChild(w);
        });
      } else if (node.nodeType === 1) {
        var clone = node.cloneNode(false);
        Array.prototype.slice.call(node.childNodes).forEach(function (c) { build(c, clone); });
        parent.appendChild(clone);
      }
    }
    Array.prototype.slice.call(el.childNodes).forEach(function (c) { build(c, frag); });
    el.innerHTML = '';
    el.appendChild(frag);
  }

  /* ---------- Header ---------- */
  var header = $('#header');
  var lastY = 0;
  var scrolledNow = false;
  function onScroll(y) {
    // só troca de estado ao cruzar o limite (com folga), sem esconder/mostrar ao rolar: barra estável
    var s = scrolledNow ? y > 10 : y > 40;
    if (s !== scrolledNow) { scrolledNow = s; header.classList.toggle('is-scrolled', s); }
    lastY = y;
    hdrTone();
  }
  // a "pílula" do cabeçalho assume a cor da seção que está passando por baixo dela
  var toneSecs = $$('main > section'), toneCur = '';
  function hdrTone() {
    if (!toneSecs) return;
    var mid = header.offsetHeight / 2, bg = '';
    for (var i = 0; i < toneSecs.length; i++) {
      var r = toneSecs[i].getBoundingClientRect();
      if (r.top <= mid && r.bottom > mid) { bg = getComputedStyle(toneSecs[i]).getPropertyValue('--bg').trim(); break; }
    }
    if (bg && bg !== toneCur) { toneCur = bg; header.style.setProperty('--hdr', bg); }
  }
  window.addEventListener('scroll', function () { onScroll(window.scrollY); }, { passive: true });

  /* ---------- Menu mobile ---------- */
  var burger = $('#burger');
  function setMenu(open) {
    document.body.classList.toggle('menu-open', open);
    burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    burger.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
    if (lenis) { if (open) lenis.stop(); else lenis.start(); }
  }
  burger.addEventListener('click', function () { setMenu(!document.body.classList.contains('menu-open')); });
  $$('#nav a').forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setMenu(false); });

  /* ---------- Depoimentos em vídeo: cards + tela no estilo stories ---------- */
  var reels = $$('.reel');
  var st = $('#stories');
  var openStory = function () {};
  if (st && reels.length) (function stories() {
    var list = reels.map(function (r) { return { src: r.getAttribute('data-src'), poster: r.getAttribute('data-poster'), name: r.getAttribute('data-name'), tag: r.getAttribute('data-tag') }; });
    var n = list.length, cur = 0, raf = 0, holdT = 0, held = false, lastFocus = null;
    var video = $('.stories__video', st), card = $('.stories__card', st), bars = $('.stories__bars', st);
    var blur = $('.stories__blur', st), who = $('.stories__who b', st), tag = $('.stories__who small', st);
    var prevPeek = $('.stories__peek--prev', st), nextPeek = $('.stories__peek--next', st);
    bars.innerHTML = list.map(function () { return '<span><i></i></span>'; }).join('');
    var fills = $$('i', bars);

    function tick() {
      if (video.duration) fills[cur].style.transform = 'scaleX(' + Math.min(1, video.currentTime / video.duration) + ')';
      raf = requestAnimationFrame(tick);
    }
    function play() {
      st.classList.remove('is-paused');
      var pr = video.play();
      if (pr && pr.catch) pr.catch(function () { video.muted = true; st.classList.add('is-muted'); video.play().catch(function () {}); });
    }
    function show(i) {
      cur = (i + n) % n;
      var r = list[cur];
      video.src = r.src; video.poster = r.poster;
      who.textContent = r.name; tag.textContent = r.tag;
      blur.style.backgroundImage = 'url(' + r.poster + ')';
      fills.forEach(function (f, k) { f.style.transform = 'scaleX(' + (k < cur ? 1 : 0) + ')'; });
      var p = list[(cur - 1 + n) % n], q = list[(cur + 1) % n];
      $('img', prevPeek).src = p.poster; $('img', nextPeek).src = q.poster;
      card.style.animation = 'none'; void card.offsetWidth; card.style.animation = '';
      play();
    }
    function open(i) {
      lastFocus = document.activeElement;
      st.hidden = false;
      document.body.style.overflow = 'hidden';
      if (lenis) lenis.stop();
      reels.forEach(function (r) { var v = $('video', r); if (v) v.pause(); });
      show(i);
      cancelAnimationFrame(raf); tick();
      $('.stories__close', st).focus();
    }
    function close() {
      if (st.hidden) return;
      cancelAnimationFrame(raf);
      video.pause(); video.removeAttribute('src'); video.load();
      st.hidden = true;
      document.body.style.overflow = '';
      if (lenis) lenis.start();
      if (lastFocus) lastFocus.focus();
    }
    openStory = open;
    video.addEventListener('ended', function () { if (cur < n - 1) show(cur + 1); else close(); });
    $('.stories__tap--prev', st).addEventListener('click', function () { if (held) return; if (video.currentTime > 3) { video.currentTime = 0; play(); } else show(cur - 1); });
    $('.stories__tap--next', st).addEventListener('click', function () { if (!held) show(cur + 1); });
    prevPeek.addEventListener('click', function () { show(cur - 1); });
    nextPeek.addEventListener('click', function () { show(cur + 1); });
    $('.stories__mute', st).addEventListener('click', function () { video.muted = !video.muted; st.classList.toggle('is-muted', video.muted); });
    $$('[data-close]', st).forEach(function (el) { el.addEventListener('click', function (e) { if (e.target === el || el.classList.contains('stories__close')) close(); }); });
    // segurar o dedo (ou o clique) pausa, como nos stories
    $$('.stories__tap', st).forEach(function (t) {
      t.addEventListener('pointerdown', function () { held = false; holdT = setTimeout(function () { held = true; video.pause(); st.classList.add('is-paused'); }, 220); });
      ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (ev) {
        t.addEventListener(ev, function () { clearTimeout(holdT); if (held) { play(); setTimeout(function () { held = false; }, 0); } });
      });
    });
    // deslizar para os lados troca, para baixo fecha
    var sx = 0, sy = 0;
    card.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
    card.addEventListener('touchend', function (e) {
      var dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
      if (dy > 90 && Math.abs(dy) > Math.abs(dx)) close();
      else if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy)) show(cur + (dx < 0 ? 1 : -1));
    });
    document.addEventListener('keydown', function (e) {
      if (st.hidden) return;
      if (e.key === 'Escape') close();
      else if (e.key === 'ArrowRight') show(cur + 1);
      else if (e.key === 'ArrowLeft') show(cur - 1);
      else if (e.key === ' ') { e.preventDefault(); if (video.paused) play(); else { video.pause(); st.classList.add('is-paused'); } }
    });
  })();
  reels.forEach(function (r, i) {
    r.addEventListener('click', function () { openStory(i); });
    if (!finePointer) return;
    // prévia sem som ao passar o mouse
    var v = $('video', r);
    r.addEventListener('mouseenter', function () {
      if (!v.src) v.src = r.getAttribute('data-src');
      var pr = v.play(); if (pr && pr.catch) pr.catch(function () {});
      r.classList.add('is-preview');
    });
    r.addEventListener('mouseleave', function () { v.pause(); r.classList.remove('is-preview'); });
  });

  /* ---------- Carrossel de depoimentos ---------- */
  (function slider() {
    var root = $('#slider');
    if (!root) return;
    var slides = $$('.slide', root);
    var bar = $('.slider__bar span', root);
    var count = $('.slider__count b', root);
    var i = 0, timer = null, DUR = 7000;
    function pad(n) { return (n < 10 ? '0' : '') + n; }
    function go(n) {
      i = (n + slides.length) % slides.length;
      slides.forEach(function (s, k) { s.classList.toggle('is-active', k === i); });
      count.textContent = pad(i + 1);
      var words = $$('.sw', slides[i]);
      if (window.gsap && words.length) window.gsap.fromTo(words, { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.5, stagger: 0.025, ease: 'power2.out' });
      restart();
    }
    function restart() {
      clearTimeout(timer);
      bar.style.transition = 'none';
      bar.style.transform = 'scaleX(0)';
      void bar.offsetWidth;
      bar.style.transition = 'transform ' + DUR + 'ms linear';
      bar.style.transform = 'scaleX(1)';
      timer = setTimeout(function () { go(i + 1); }, DUR);
    }
    // Palavras para a animação de troca
    slides.forEach(function (s) {
      var bq = $('blockquote', s);
      bq.innerHTML = bq.textContent.trim().split(/\s+/).map(function (w) { return '<span class="sw">' + w + '</span>'; }).join(' ');
    });
    $$('.slider__btn', root).forEach(function (b) {
      b.addEventListener('click', function () { go(i + parseInt(b.getAttribute('data-dir'), 10)); });
    });
    // Arrastar no celular
    var sx = null;
    root.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; }, { passive: true });
    root.addEventListener('touchend', function (e) {
      if (sx === null) return;
      var dx = e.changedTouches[0].clientX - sx;
      if (Math.abs(dx) > 40) go(i + (dx < 0 ? 1 : -1));
      sx = null;
    });
    root.addEventListener('mouseenter', function () { clearTimeout(timer); bar.style.transition = 'none'; });
    root.addEventListener('mouseleave', restart);
    go(0);
  })();

  /* ---------- Depoimentos: carrossel que anda sozinho (8 s), setas e arrastar ---------- */
  (function ring() {
    var root = $('#ring'), gsap = window.gsap;
    if (!root) return;
    var stage = $('.ring__stage', root), track = $('.ring__spin', root), cards = $$('.vcard', root);
    var base = cards.length, cur = base, x = 0, timer = 0, tw = null, inView = false, DUR = 8000;
    // cópias antes e depois para o trilho dar a volta sem fim
    var pre = cards.map(function (c) { var k = c.cloneNode(true); k.setAttribute('aria-hidden', 'true'); return k; });
    pre.forEach(function (k) { track.insertBefore(k, cards[0]); });
    cards.forEach(function (c) { var k = c.cloneNode(true); k.setAttribute('aria-hidden', 'true'); track.appendChild(k); });
    cards = $$('.vcard', root);
    var n = cards.length;
    var dots = $('.ring__dots', root);
    dots.innerHTML = cards.slice(0, base).map(function () { return '<i></i>'; }).join('');
    var di = $$('i', dots);
    var bar = document.createElement('span'); bar.className = 'ring__bar'; bar.innerHTML = '<i></i>';
    root.appendChild(bar);
    var barI = bar.firstChild;
    function posFor(k) {
      var c = cards[k];
      return stage.clientWidth / 2 - (c.offsetLeft + c.offsetWidth / 2);
    }
    function setX(v) { x = v; track.style.transform = 'translate3d(' + v.toFixed(1) + 'px,0,0)'; }
    function mark() {
      cards.forEach(function (c, k) { c.classList.toggle('is-front', k === cur); });
      di.forEach(function (d, k) { d.classList.toggle('is-on', k === cur % base); });
    }
    function wrap() {
      if (cur >= base && cur < 2 * base) return;
      cur = base + ((cur % base) + base) % base;
      cards.forEach(function (c) { c.style.transition = 'none'; });
      mark(); setX(posFor(cur)); void track.offsetWidth;
      cards.forEach(function (c) { c.style.transition = ''; });
    }
    function go(k, instant) {
      cur = Math.max(0, Math.min(n - 1, k)); mark();
      var t = posFor(cur);
      if (tw) tw.kill();
      if (window.gsap && !reduced && !instant) tw = gsap.to({ v: x }, { v: t, duration: 1, ease: 'power3.inOut', onUpdate: function () { setX(this.targets()[0].v); }, onComplete: wrap });
      else { setX(t); wrap(); }
      auto();
    }
    function auto() {
      clearTimeout(timer);
      barI.style.transition = 'none'; barI.style.transform = 'scaleX(0)';
      if (reduced) return;
      void barI.offsetWidth;
      barI.style.transition = 'transform ' + DUR + 'ms linear'; barI.style.transform = 'scaleX(1)';
      timer = setTimeout(function () { if (inView && !drag) go(cur + 1); else auto(); }, DUR);
    }
    $$('.slider__btn', root).forEach(function (b) { b.addEventListener('click', function () { go(cur + parseInt(b.getAttribute('data-dir'), 10)); }); });
    di.forEach(function (d, k) { d.addEventListener('click', function () { go(base + k); }); });
    var drag = null;
    stage.addEventListener('pointerdown', function (e) { drag = { x0: e.clientX, y0: e.clientY, b: x, moved: false }; if (tw) tw.kill(); });
    window.addEventListener('pointermove', function (e) {
      if (!drag) return;
      var dx = e.clientX - drag.x0;
      if (!drag.moved && Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(e.clientY - drag.y0)) drag.moved = true;
      if (drag.moved) setX(drag.b + dx);
    });
    function up(e) {
      if (!drag) return;
      var d = drag; drag = null;
      var dx = (e.clientX || d.x0) - d.x0;
      if (d.moved && Math.abs(dx) > 50) go(cur + (dx < 0 ? 1 : -1));
      else if (!d.moved) { var c = e.target.closest && e.target.closest('.vcard'); go(c ? cards.indexOf(c) : cur); }
      else go(cur);
    }
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    root.addEventListener('keydown', function (e) { if (e.key === 'ArrowRight') go(cur + 1); if (e.key === 'ArrowLeft') go(cur - 1); });
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { inView = es[0].isIntersecting; }).observe(root);
    else inView = true;
    go(base, true);
    window.addEventListener('resize', function () { setX(posFor(cur)); });
    window.addEventListener('load', function () { setX(posFor(cur)); });
  })();

  /* ---------- Mito ou verdade: um card só; responde, vê a explicação e passa para a próxima ---------- */
  (function myths() {
    var sec = $('#mito-ou-verdade');
    if (!sec) return;
    var grid = $('.myths__grid', sec), cards = $$('.myth', sec), ok = 0, done = 0, at = 0;
    var txt = $('.myths__txt', sec), bar = $('.myths__bar i', sec);
    var end = $('.myths__end', sec), msg = $('.myths__msg', sec);
    var anim = window.gsap && !reduced;
    grid.classList.add('is-deck');
    function upd() {
      txt.innerHTML = done === cards.length ? '<b>' + ok + ' de ' + cards.length + '</b> acertos'
        : 'Pergunta <b>' + (at + 1) + ' de ' + cards.length + '</b>' + (done ? ' · ' + ok + (ok === 1 ? ' acerto' : ' acertos') : '');
      bar.style.transform = 'scaleX(' + (done / cards.length) + ')';
    }
    function show(i, dir) {
      cards.forEach(function (c, k) { c.classList.toggle('is-cur', k === i); });
      at = i; upd();
      if (anim) gsap.fromTo(cards[i], { x: (dir || 1) * 50, opacity: 0, rotate: (dir || 1) * 2 }, { x: 0, opacity: 1, rotate: 0, duration: .55, ease: 'power3.out', clearProps: 'transform,opacity' });
    }
    function finish() {
      msg.textContent = ok === cards.length ? 'Gabaritou! Você está craque. 🎉' : ok >= cards.length / 2 ? 'Mandou bem! ' + ok + ' de ' + cards.length + ' certas.' : 'Muita informação confunde, né? É para isso que eu estou aqui.';
      grid.hidden = true; end.hidden = false;
      if (anim) gsap.fromTo(end, { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: .7, ease: 'power3.out' });
    }
    cards.forEach(function (c, idx) {
      var back = $('.myth__back', c), fb = $('.myth__fb', c);
      var nx = document.createElement('button');
      nx.type = 'button'; nx.className = 'myth__next';
      nx.innerHTML = (idx === cards.length - 1 ? 'Ver meu resultado' : 'Próxima pergunta') + ' <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
      back.appendChild(nx);
      nx.addEventListener('click', function () {
        if (idx === cards.length - 1) { finish(); return; }
        if (anim) gsap.to(c, { x: -60, opacity: 0, rotate: -3, duration: .3, ease: 'power2.in', onComplete: function () { show(idx + 1, 1); } });
        else show(idx + 1, 1);
      });
      $$('.myth__btn', c).forEach(function (b) {
        b.addEventListener('click', function () {
          if (c.classList.contains('is-open')) return;
          var right = b.getAttribute('data-pick') === c.getAttribute('data-a');
          var r = c.getBoundingClientRect(), br = b.getBoundingClientRect();
          c.style.setProperty('--cx', (br.left + br.width / 2 - r.left) + 'px');
          c.style.setProperty('--cy', (br.top + br.height / 2 - r.top) + 'px');
          b.classList.add('is-picked');
          fb.textContent = right ? 'Você acertou!' : 'Quase! A resposta é:';
          c.classList.add('is-open', right ? 'is-right' : 'is-wrong', 'is-' + c.getAttribute('data-a'));
          done++; if (right) ok++; upd();
          if (anim) {
            gsap.fromTo($('.myth__stamp', c), { scale: 2.2, rotate: -18, opacity: 0 }, { scale: 1, rotate: -6, opacity: 1, duration: .6, delay: .35, ease: 'back.out(2.2)' });
            gsap.fromTo(nx, { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: .5, delay: .6, ease: 'power3.out' });
            if (!right) gsap.fromTo(c, { x: 0 }, { x: 8, duration: .07, repeat: 5, yoyo: true, ease: 'none', clearProps: 'x' });
          }
        });
      });
    });
    $('.myths__redo', sec).addEventListener('click', function () {
      ok = 0; done = 0; at = 0; end.hidden = true; grid.hidden = false;
      cards.forEach(function (c) { c.className = 'myth'; $$('.myth__btn', c).forEach(function (b) { b.classList.remove('is-picked'); }); });
      upd(); show(0, 1);
    });
    upd(); cards[0].classList.add('is-cur');
  })();

  /* ---------- Da preocupação ao resultado: um card só que vai passando ---------- */
  (function pains() {
    var list = $('.pains');
    if (!list) return;
    var items = $$('.pain', list), tabsBox = $('.pains__tabs'), cnt = $('.pains__count b');
    var anim = window.gsap && !reduced, cur = 0, timer = null, seen = false;
    list.classList.add('is-deck');
    var tabs = items.map(function (it, k) {
      var t = document.createElement('button');
      t.type = 'button'; t.className = 'pains__tab'; t.setAttribute('role', 'tab');
      t.innerHTML = '<i>' + (k + 1) + '</i>' + it.getAttribute('data-label');
      t.addEventListener('click', function () { go(k); });
      tabsBox.appendChild(t); return t;
    });
    function go(k) {
      k = (k + items.length) % items.length;
      var dir = k >= cur ? 1 : -1;
      items.forEach(function (it, i) { it.classList.toggle('is-cur', i === k); it.classList.remove('is-on'); });
      tabs.forEach(function (t, i) { t.classList.toggle('is-on', i === k); t.setAttribute('aria-selected', i === k); });
      var tb = tabs[k];
      if (tabsBox.scrollWidth > tabsBox.clientWidth) tabsBox.scrollTo({ left: tb.offsetLeft - (tabsBox.clientWidth - tb.offsetWidth) / 2, behavior: 'smooth' });
      cur = k; cnt.textContent = k + 1;
      var it = items[k];
      if (anim) gsap.fromTo(it, { x: dir * 40, opacity: 0 }, { x: 0, opacity: 1, duration: .45, ease: 'power3.out', clearProps: 'transform,opacity' });
      // primeiro a dor aparece; logo depois ela é riscada, a seta se desenha e o resultado sobe
      clearTimeout(timer);
      timer = setTimeout(function () { it.classList.add('is-on'); }, anim ? 650 : 0);
    }
    $('.pains__next').addEventListener('click', function () { go(cur + 1); });
    $('.pains__prev').addEventListener('click', function () { go(cur - 1); });
    // arrastar para o lado no celular
    var sx = null;
    list.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; }, { passive: true });
    list.addEventListener('touchend', function (e) { if (sx === null) return; var dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 50) go(cur + (dx < 0 ? 1 : -1)); sx = null; });
    items.forEach(function (it, i) { it.classList.toggle('is-cur', i === 0); });
    tabs[0].classList.add('is-on');
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (es) { if (es[0].isIntersecting && !seen) { seen = true; go(0); io.disconnect(); } }, { threshold: .5 });
      io.observe(list);
    } else go(0);
  })();

  /* ---------- Como funciona: a linha "carrega" etapa por etapa e termina numa comemoração ---------- */
  (function stepsFlow() {
    var wrap = $('#flowWrap');
    if (!wrap) return;
    var items = $$('.flow li', wrap), track = $('.flow__track', wrap), bar = $('.flow__bar', wrap), done = $('.flow__done', wrap);
    var vertical = false, started = false;
    function centers() {
      var w = wrap.getBoundingClientRect();
      return items.map(function (li) { var r = $('.flow__ic', li).getBoundingClientRect(); return { x: r.left + r.width / 2 - w.left, y: r.top + r.height / 2 - w.top }; });
    }
    function place() {
      var c = centers(); if (!c.length) return;
      var a = c[0], z = c[c.length - 1];
      vertical = Math.abs(z.y - a.y) > Math.abs(z.x - a.x);
      [track, bar].forEach(function (el) {
        if (vertical) { el.style.left = (a.x - 1.5) + 'px'; el.style.top = a.y + 'px'; el.style.width = '3px'; el.style.height = (z.y - a.y) + 'px'; }
        else { el.style.left = a.x + 'px'; el.style.top = (a.y - 1.5) + 'px'; el.style.height = '3px'; el.style.width = (z.x - a.x) + 'px'; }
      });
      wrap.classList.toggle('is-vertical', vertical);
    }
    function fill(f) { bar.style.transform = vertical ? 'scaleY(' + f + ')' : 'scaleX(' + f + ')'; }
    function confetti() {
      var host = $('.flow__ic', items[items.length - 1]), r0 = wrap.getBoundingClientRect(), r = host.getBoundingClientRect();
      var cx = r.left + r.width / 2 - r0.left, cy = r.top + r.height / 2 - r0.top;
      var colors = ['#D93E30', '#8A2D25', '#F2C47F', '#EBC6BE', '#E8505B'], kinds = ['heart', 'leaf', 'dot', 'dot'];
      for (var i = 0; i < 28; i++) {
        var s = document.createElement('i'), k = kinds[i % kinds.length];
        s.className = 'fx fx--' + k; s.style.left = cx + 'px'; s.style.top = cy + 'px'; s.style.color = colors[i % colors.length];
        if (k !== 'heart') s.style.background = colors[i % colors.length];
        wrap.appendChild(s);
        var ang = Math.random() * Math.PI * 2, dist = 70 + Math.random() * 120;
        var dx = Math.cos(ang) * dist, dy = Math.sin(ang) * dist * .7 - 40;
        if (window.gsap) {
          gsap.fromTo(s, { x: 0, y: 0, scale: 0, rotate: 0, opacity: 1 },
            { x: dx, y: dy, scale: .7 + Math.random() * .7, rotate: (Math.random() - .5) * 360, duration: .9 + Math.random() * .5, ease: 'power3.out' });
          gsap.to(s, { y: '+=' + (60 + Math.random() * 50), opacity: 0, duration: 1.1, delay: .8, ease: 'power1.in', onComplete: (function (el) { return function () { el.remove(); }; })(s) });
        } else setTimeout((function (el) { return function () { el.remove(); }; })(s), 50);
      }
    }
    function run() {
      if (started) return; started = true;
      place();
      if (reduced) { items.forEach(function (li) { li.classList.add('is-lit'); }); fill(1); done.classList.add('is-on'); return; }
      var STEP = 720;
      items.forEach(function (li, k) {
        var t = k * STEP;
        setTimeout(function () { fill(items.length > 1 ? k / (items.length - 1) : 1); }, Math.max(0, t - 380));
        setTimeout(function () { li.classList.add('is-load'); }, t);
        setTimeout(function () { li.classList.remove('is-load'); li.classList.add('is-lit'); }, t + 420);
      });
      setTimeout(function () { wrap.classList.add('is-done'); confetti(); done.classList.add('is-on'); }, (items.length - 1) * STEP + 520);
    }
    place(); fill(0);
    addEventListener('resize', function () { place(); if (started) fill(1); });
    addEventListener('load', place);
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { io.disconnect(); run(); } }, { threshold: .45 });
      io.observe(wrap);
    } else run();
  })();

  /* ---------- CTA: balão "digitando…" vira mensagem ao aparecer ---------- */
  (function () {
    var m = $('.cta__media');
    if (!m) return;
    if (!('IntersectionObserver' in window)) { m.classList.add('is-live'); return; }
    var io = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { m.classList.add('is-live'); io.disconnect(); } }, { threshold: .35 });
    io.observe(m);
  })();

  /* ---------- Diferenciais: luz que segue o cursor ---------- */
  $$('.diff').forEach(function (d) {
    d.addEventListener('pointermove', function (e) {
      var r = d.getBoundingClientRect();
      d.style.setProperty('--mx', (e.clientX - r.left) + 'px');
      d.style.setProperty('--my', (e.clientY - r.top) + 'px');
    });
  });

  /* ---------- Como funciona: processo em 3D (clique para ver) ---------- */
  (function proc() {
    var root = $('#proc'), gsap = window.gsap;
    if (!root) return;
    var board = $('.proc__board', root), svg = $('.proc__path', root);
    var ghost = $('.ghost', svg), line = $('.line', svg), dot = $('.proc__dot', root);
    var nodes = $$('.pnode', root), cards = $$('.pcard', root);
    var G = window.gsap && !reduced, stops = [], L = 0, done = false, tl = null;
    function tilt() { return innerWidth <= 920 ? 36 : 56; }
    function layout() {
      var w = board.offsetWidth, hh = board.offsetHeight;
      svg.setAttribute('viewBox', '0 0 ' + w + ' ' + hh);
      var pts = nodes.map(function (nd) { return [nd.offsetLeft, nd.offsetTop]; });
      var m = pts.length - 1;
      var all = [[pts[0][0] - (pts[1][0] - pts[0][0]) * 0.3, pts[0][1] - (pts[1][1] - pts[0][1]) * 0.3]].concat(pts,
        [[pts[m][0] + (pts[m][0] - pts[m - 1][0]) * 0.3, pts[m][1] + (pts[m][1] - pts[m - 1][1]) * 0.3]]);
      var d = 'M' + all[0][0].toFixed(1) + ' ' + all[0][1].toFixed(1);
      for (var i = 0; i < all.length - 1; i++) {
        var p0 = all[i - 1] || all[i], p1 = all[i], p2 = all[i + 1], p3 = all[i + 2] || p2;
        d += ' C' + [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6, p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6, p2[0], p2[1]].map(function (v) { return v.toFixed(1); }).join(' ');
      }
      ghost.setAttribute('d', d); line.setAttribute('d', d);
      L = line.getTotalLength();
      stops = pts.map(function (pt) {
        var best = 0, bd = 1e9;
        for (var s = 0; s <= L; s += L / 400) { var q = line.getPointAtLength(s), dd = (q.x - pt[0]) * (q.x - pt[0]) + (q.y - pt[1]) * (q.y - pt[1]); if (dd < bd) { bd = dd; best = s; } }
        return best;
      });
      line.style.strokeDasharray = L;
      if (!done) line.style.strokeDashoffset = L;
    }
    function standUp() {
      if (G) { gsap.set(board, { rotationX: tilt(), rotationZ: 0, scale: 1 }); gsap.set(cards, { rotationX: -tilt(), transformOrigin: '50% 100%' }); }
      else cards.forEach(function (c) { c.style.transform = 'rotateX(' + (-tilt()) + 'deg)'; });
      line.style.strokeDashoffset = 0;
      nodes.forEach(function (nd) { nd.classList.add('is-on'); });
    }
    function play() {
      if (tl) tl.kill();
      done = false;
      root.classList.add('is-playing'); root.classList.remove('is-done');
      cards.forEach(function (c) { c.classList.remove('is-flipped'); });
      nodes.forEach(function (nd) { nd.classList.remove('is-on'); });
      layout();
      var t = tilt(), dur = 4.4, travel = { s: 0 };
      tl = gsap.timeline({ onComplete: function () { done = true; root.classList.add('is-done'); } });
      tl.set(cards, { rotationX: 0, transformOrigin: '50% 100%' }, 0)
        .set(line, { strokeDashoffset: L }, 0)
        .fromTo(board, { rotationX: t - 26, rotationZ: -10, scale: 0.88 }, { rotationX: t, rotationZ: 0, scale: 1, duration: 1.5, ease: 'power3.inOut' }, 0)
        .set(dot, { opacity: 1 }, 1.1)
        .to(line, { strokeDashoffset: 0, duration: dur, ease: 'none' }, 1.1)
        .to(travel, { s: L, duration: dur, ease: 'none', onUpdate: function () { var q = line.getPointAtLength(travel.s); gsap.set(dot, { x: q.x, y: q.y }); } }, 1.1)
        .to(dot, { opacity: 0, scale: 2, duration: 0.5 }, 1.1 + dur)
        .set(dot, { scale: 1 });
      stops.forEach(function (s, k) {
        var at = 1.1 + dur * s / L - 0.1;
        tl.add(function () { nodes[k].classList.add('is-on'); }, at)
          .to(cards[k], { rotationX: -t, duration: 1, ease: 'back.out(1.7)' }, at);
      });
    }
    layout();
    if (G) { gsap.set(board, { rotationX: tilt() }); gsap.set(cards, { rotationX: 0, transformOrigin: '50% 100%' }); }
    else { root.classList.add('is-playing', 'is-done'); done = true; standUp(); }
    $('.proc__start', root).addEventListener('click', function () { if (G) play(); });
    $('.proc__again', root).addEventListener('click', function () { if (G) play(); });
    cards.forEach(function (c) {
      c.addEventListener('click', function () {
        if (!done) { if (!root.classList.contains('is-playing') && G) play(); return; }
        c.classList.toggle('is-flipped');
      });
    });
    // depois de pronto, o "chão" acompanha o mouse de leve
    if (finePointer && G) root.addEventListener('mousemove', function (e) {
      if (!done) return;
      var r = root.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5;
      gsap.to(board, { rotationZ: x * 6, duration: 1.2, ease: 'power3.out', overwrite: 'auto' });
    });
    window.addEventListener('resize', function () { layout(); if (done) standUp(); });
  })();

  /* ---------- Fertilidade | Gestantes: alternância ---------- */
  (function duo() {
    var sec = $('.duo'), gsap = window.gsap;
    if (!sec) return;
    var tabs = $$('.duo__tab', sec), panels = $$('.duo__panel', sec), pill = $('.duo__pill', sec);
    function placePill() {
      var on = $('.duo__tab.is-on', sec);
      pill.style.left = on.offsetLeft + 'px'; pill.style.width = on.offsetWidth + 'px';
    }
    function show(name, animate) {
      var cur = $('.duo__panel.is-on', sec);
      if (cur && cur.getAttribute('data-panel') === name) return;
      tabs.forEach(function (t) { var on = t.getAttribute('data-panel') === name; t.classList.toggle('is-on', on); t.setAttribute('aria-selected', on); });
      var next;
      panels.forEach(function (p) { var on = p.getAttribute('data-panel') === name; p.classList.toggle('is-on', on); p.setAttribute('aria-hidden', !on); if (on) next = p; });
      placePill();
      var bg = next.getAttribute('data-bg-c');
      sec.setAttribute('data-bg', bg);
      var r = sec.getBoundingClientRect();

      if (animate && gsap && !reduced) {
        var fig = $('.pframe', next), img = $('.pframe img', next);
        var bits = $$('.feature__copy > *, .feature__copy li, .trimesters li, .feature__note', next);
        gsap.killTweensOf([fig, img].concat(bits));
        gsap.fromTo(fig, { clipPath: 'inset(0% 0% 100% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.1, ease: 'expo.inOut' });
        gsap.fromTo(img, { scale: 1.18 }, { scale: 1, duration: 1.5, ease: 'expo.out' });
        gsap.fromTo(bits, { opacity: 0, y: 26 }, { opacity: 1, y: 0, x: 0, duration: .8, ease: 'power3.out', stagger: .045, delay: .15 });
      }
    }
    tabs.forEach(function (t) { t.addEventListener('click', function () { show(t.getAttribute('data-panel'), true); }); });
    // links do menu, dos cards e do rodapé já escolhem o lado certo
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href="#gestantes"], a[href="#fertilidade"]');
      if (a) show(a.getAttribute('href') === '#gestantes' ? 'gest' : 'fert', true);
    }, true);
    if (location.hash === '#gestantes') show('gest', false);
    placePill();
    addEventListener('resize', placePill);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(placePill);
  })();

  /* ---------- Como funciona: quiz rápido ---------- */
  (function quiz() {
    var root = $('#quiz'), gsap = window.gsap;
    if (!root) return;
    var body = $('.quiz__body', root), back = $('.quiz__back', root), count = $('.quiz__count', root), bars = $$('.quiz__bar i', root);
    var flow = $$('.flow li');
    var WA = 'https://api.whatsapp.com/send?phone=5531992721458&text=';
    var ICON = function (n) { return '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-' + n + '"/></svg>'; };
    var GO = '<span class="qopt__go"><svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg></span>';
    var Q1 = { q: 'Em que momento você está?', key: 'm', opts: [
      { v: 'fert', t: 'Estou tentando engravidar', i: 'ovule' },
      { v: 'gest', t: 'Já estou gestante', i: 'heart' },
      { v: 'casal', t: 'Somos um casal se preparando', i: 'couple' },
      { v: 'plan', t: 'Quero engravidar no futuro', i: 'calendar' }] };
    var Q2F = { q: 'Há quanto tempo vocês estão nessa busca?', key: 't', opts: [
      { v: 'ainda não começamos', t: 'Ainda vamos começar', i: 'target' },
      { v: 'menos de 6 meses', t: 'Menos de 6 meses', i: 'calendar' },
      { v: 'entre 6 meses e 1 ano', t: 'Entre 6 meses e 1 ano', i: 'growth' },
      { v: 'mais de 1 ano', t: 'Mais de 1 ano', i: 'hands' }] };
    var Q2G = { q: 'Em que fase da gestação você está?', key: 't', opts: [
      { v: '1º trimestre', t: '1º trimestre', s: '1º', sub: 'formação e adaptação' },
      { v: '2º trimestre', t: '2º trimestre', s: '2º', sub: 'crescimento do bebê' },
      { v: '3º trimestre', t: '3º trimestre', s: '3º', sub: 'reta final' }] };
    var Q3F = { q: 'O que você mais quer cuidar agora?', key: 'f', opts: [
      { v: 'alimentação', t: 'Minha alimentação', i: 'plate' },
      { v: 'suplementação', t: 'Suplementação', i: 'capsule' },
      { v: 'exames', t: 'Entender meus exames', i: 'clip' },
      { v: 'segurança', t: 'Me sentir mais segura', i: 'hands' }] };
    var Q3G = { q: 'O que você mais quer cuidar agora?', key: 'f', opts: [
      { v: 'alimentação', t: 'Alimentação para mim e o bebê', i: 'plate' },
      { v: 'suplementação', t: 'Suplementação', i: 'capsule' },
      { v: 'glicemia', t: 'Ganho de peso e glicemia', i: 'drop' },
      { v: 'segurança', t: 'Me sentir mais segura', i: 'hands' }] };
    var ans = {}, step = 0, busy = false;
    function qs() { var g = ans.m === 'gest'; return [Q1, g ? Q2G : Q2F, g ? Q3G : Q3F]; }

    function setTop() {
      bars.forEach(function (b, k) { b.classList.toggle('is-on', k < step || step === 3); b.classList.toggle('is-cur', k === step && step < 3); });
      count.textContent = step < 3 ? (step + 1) + ' de 3' : 'pronto';
      back.disabled = step === 0;
    }
    function optHTML(o) {
      var icn = o.s ? o.s : ICON(o.i);
      return '<button type="button" class="qopt" data-v="' + o.v + '"><span class="qopt__ic">' + icn + '</span><span>' + o.t +
        (o.sub ? '<small style="display:block;font-size:13px;opacity:.7;margin-top:2px">' + o.sub + '</small>' : '') + '</span>' + GO + '</button>';
    }
    var mark = $('.quiz__mark use', root);
    var MARKS = ['ovule', 'calendar', 'heart', 'hands'];
    function splitQ(scope) {
      var q = $('.quiz__q', scope); if (!q) return [];
      q.innerHTML = q.textContent.split(' ').map(function (w) { return '<span class="w"><span>' + w + '</span></span>'; }).join(' ');
      return $$('.w > span', q);
    }
    function swap(html, dir, after) {
      var h0 = body.offsetHeight;
      var go = function () {
        body.innerHTML = html; setTop(); if (after) after();
        if (mark) mark.setAttribute('href', '#i-' + MARKS[Math.min(step, 3)]);
        if (gsap && !reduced) {
          var words = splitQ(body);
          var h1 = body.offsetHeight;
          gsap.fromTo(body, { height: h0 }, { height: h1, duration: .55, ease: 'power3.inOut', clearProps: 'height' });
          gsap.fromTo(words, { yPercent: 110, rotate: 6, opacity: 0 }, { yPercent: 0, rotate: 0, opacity: 1, duration: .7, ease: 'expo.out', stagger: .045 });
          gsap.fromTo($$('.qopt', body), { opacity: 0, y: 34, rotationX: -55, scale: .94 }, { opacity: 1, y: 0, rotationX: 0, scale: 1, duration: .75, ease: 'back.out(1.5)', stagger: .07, delay: .12, clearProps: 'transform' });
          gsap.fromTo('.quiz__mark', { rotate: -40 * dir, scale: .7, opacity: 0 }, { rotate: 0, scale: 1, opacity: .06, duration: 1, ease: 'expo.out' });
        }
        busy = false;
      };
      var old = body.firstElementChild;
      if (gsap && !reduced && old) {
        var tl = gsap.timeline({ onComplete: go });
        tl.to($$('.quiz__q, .qopt:not(.is-picked)', old), { opacity: 0, y: -14, filter: 'blur(6px)', duration: .3, ease: 'power2.in', stagger: .035 }, 0)
          .to($$('.qopt.is-picked', old), { scale: 1.03, opacity: 0, y: -10, duration: .35, ease: 'power2.in' }, .12)
          .to($$('.quiz__res > *', old), { opacity: 0, y: -14, duration: .3, stagger: .03, ease: 'power2.in' }, 0)
          .to('.quiz__mark', { rotate: 30 * dir, opacity: 0, duration: .3 }, 0);
      } else go();
    }
    function render(dir) {
      if (step === 3) return result();
      var Q = qs()[step];
      swap('<div class="quiz__step"><h3 class="quiz__q">' + Q.q + '</h3><div class="quiz__opts">' + Q.opts.map(optHTML).join('') + '</div></div>', dir || 1);
    }
    body.addEventListener('click', function (e) {
      var b = e.target.closest('.qopt'); if (!b || busy) return;
      busy = true;
      var Q = qs()[step]; ans[Q.key] = b.getAttribute('data-v');
      var label = b.querySelector('span:nth-child(2)').firstChild.textContent;
      ans[Q.key + 'L'] = label;
      b.classList.add('is-picked');
      if (gsap && !reduced) {
        var rr = b.getBoundingClientRect(), rip = document.createElement('i'); rip.className = 'qopt__rip';
        rip.style.left = ((e.clientX || rr.left + rr.width / 2) - rr.left) + 'px'; rip.style.top = ((e.clientY || rr.top + rr.height / 2) - rr.top) + 'px';
        b.appendChild(rip);
        gsap.fromTo(rip, { scale: 0, opacity: 1 }, { scale: 40, opacity: 0, duration: .8, ease: 'power2.out', onComplete: function () { rip.remove(); } });
      }
      if (gsap && !reduced) gsap.fromTo(b, { scale: .97 }, { scale: 1, duration: .5, ease: 'back.out(3)' });
      setTimeout(function () { step++; render(1); }, 520);
    });
    back.addEventListener('click', function () { if (busy || step === 0) return; busy = true; step--; render(-1); });

    function result() {
      var g = ans.m === 'gest', casal = ans.m === 'casal';
      var name = g ? 'Acompanhamento Gestacional' : 'Caminho para Fertilidade';
      var foco = {
        'alimentação': g ? 'com uma alimentação que nutre você e o seu bebê' : 'com um olhar cuidadoso para a sua alimentação',
        'suplementação': g ? 'com a suplementação certa para cada fase' : 'com a suplementação certa para esta fase de preparação',
        'exames': 'olhando com atenção para os seus exames',
        'glicemia': 'com atenção ao ganho de peso e à glicemia',
        'segurança': 'com acolhimento e orientação em cada passo' }[ans.f];
      var txt = g
        ? 'Um cuidado contínuo no ' + ans.t + ', que acompanha as mudanças do seu corpo, ' + foco + '.'
        : 'Vamos preparar o seu corpo e a sua rotina para a gestação, ' + foco + '.';
      if (!g && ans.t === 'mais de 1 ano') txt += ' A nutrição pode ser uma grande aliada, junto com o seu acompanhamento médico.';
      if (casal) txt += ' E o seu parceiro pode participar, com um plano para cada um.';
      var momento = { fert: 'estou tentando engravidar', gest: 'estou gestante', casal: 'somos um casal se preparando para engravidar', plan: 'quero engravidar no futuro' }[ans.m];
      var msg = 'Olá Erika! Fiz o quiz no seu site: ' + momento + (g ? ' (' + ans.t + ')' : ' (' + ans.t + ')') + ' e quero cuidar principalmente de: ' + ans.f + '. Quero saber mais sobre o ' + name + '!';
      var tags = [ans.mL, ans.tL, ans.fL].map(function (t) { return '<li>' + t + '</li>'; }).join('');
      var html = '<div class="quiz__res"><span class="quiz__badge">' + ICON(g ? 'heart' : (casal ? 'couple' : 'ovule')) + '</span>' +
        '<p class="hand">o seu caminho é</p><h3>' + name + '</h3><p class="quiz__txt">' + txt + '</p><ul class="quiz__tags">' + tags + '</ul>' +
        '<div class="quiz__acts"><a class="btn btn--wine" target="_blank" rel="noopener" href="' + WA + encodeURIComponent(msg) + '">Falar com a Erika no WhatsApp <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></a>' +
        '<button type="button" class="quiz__redo"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.4-5.7M4 4v4h4"/></svg>Refazer</button></div>' +
        '<small class="quiz__note">A mensagem já vai escrita com as suas respostas.</small></div>';
      swap(html, 1, function () {
        $('.quiz__redo', body).addEventListener('click', function () { ans = {}; step = 0; flow.forEach(function (l) { l.classList.remove('is-lit'); }); render(-1); });
        if (!gsap || reduced) { flow.forEach(function (l) { l.classList.add('is-lit'); }); return; }
        var badge = $('.quiz__badge', body);
        gsap.fromTo(badge, { scale: 0, rotate: -40 }, { scale: 1, rotate: 0, duration: .9, ease: 'back.out(2.2)', delay: .15 });
        gsap.fromTo($$('.quiz__res > *:not(.quiz__badge)', body), { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: .6, ease: 'power3.out', stagger: .07, delay: .3 });
        var cols = ['#D93E30', '#FEE6B4', '#3A8A5C', '#8A2D25', '#8A4F2C'];
        var res = $('.quiz__res', body);
        for (var k = 0; k < 18; k++) {
          var s = document.createElement('i'); s.className = 'quiz__spark'; s.style.background = cols[k % cols.length];
          res.appendChild(s);
          var a = (k / 18) * Math.PI * 2 + Math.random() * .3, d = 70 + Math.random() * 90;
          gsap.fromTo(s, { x: 0, y: 0, scale: .4, opacity: 1 }, { x: Math.cos(a) * d * 1.6, y: Math.sin(a) * d, scale: 1, opacity: 0, duration: 1.3 + Math.random() * .5, ease: 'power3.out', delay: .3, onComplete: (function (el) { return function () { el.remove(); }; })(s) });
        }
        // as 4 etapas acendem em sequência: é assim que vai ser
        flow.forEach(function (l, k) { setTimeout(function () { l.classList.add('is-lit'); }, 700 + k * 260); });
      });
    }
    render(1);
  })();

  /* ---------- Como funciona: etapas acendem conforme a rolagem ---------- */
  (function steps() {
    var wrap = $('#steps');
    if (!wrap) return;
    var items = $$('.step', wrap);
    window.__setSteps = function (p) {
      wrap.style.setProperty('--p', p.toFixed(4));
      items.forEach(function (s, k) { s.classList.toggle('is-on', p >= k / (items.length - 1) - 0.02); });
    };
    window.__setSteps(1);
  })();

  /* ---------- Chuva de frutas no final e no rodapé ---------- */
  $$('.rain').forEach(function (box) {
    if (reduced) return;
    var fruits = ['morango', 'maca', 'laranja', 'amora', 'banana', 'melancia', 'tomate', 'brocolis'];
    var n = innerWidth < 600 ? 8 : 14;
    for (var i = 0; i < n; i++) {
      var img = document.createElement('img');
      img.src = 'assets/img/' + fruits[i % fruits.length] + '.webp';
      img.alt = ''; img.loading = 'lazy'; img.decoding = 'async';
      img.style.width = (34 + Math.random() * 44).toFixed(0) + 'px';
      img.style.left = (Math.random() * 96).toFixed(1) + '%';
      img.style.opacity = (0.4 + Math.random() * 0.45).toFixed(2);
      img.style.animationDuration = (10 + Math.random() * 9).toFixed(1) + 's';
      img.style.animationDelay = (-Math.random() * 19).toFixed(1) + 's';
      img.style.setProperty('--spin', (Math.random() > 0.5 ? '' : '-') + (180 + Math.random() * 220).toFixed(0) + 'deg');
      box.appendChild(img);
    }
  });

  /* ---------- Ícones de traço: comprimento normalizado para desenhar ---------- */
  $$('.diff__ico path:not(.ic-leaf), .diff__ico circle, .jcard__art .ln').forEach(function (el) { el.setAttribute('pathLength', '1'); });

  /* ---------- Sem GSAP ou com movimento reduzido ---------- */
  if (!hasGsap || reduced) {
    root.classList.remove('has-intro');
    root.classList.add('no-motion');
    $$('.mark').forEach(function (m) { m.classList.add('is-drawn'); });
    return;
  }

  var gsap = window.gsap;
  var ST = window.ScrollTrigger;
  gsap.registerPlugin(ST);
  root.classList.add('anim');

  // Rolagem suave
  // no celular/toque a rolagem é a nativa (mais fluida, sem travar)
  var touchDev = matchMedia('(hover: none), (pointer: coarse)').matches || innerWidth <= 920;
  if (typeof window.Lenis !== 'undefined' && !touchDev) {
    lenis = new window.Lenis({ duration: 1.15, easing: function (t) { return Math.min(1, 1.001 - Math.pow(2, -10 * t)); } });
    lenis.on('scroll', function (e) { ST.update(); onScroll(e.scroll); });
    gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
    gsap.ticker.lagSmoothing(0);
  }

  // Âncoras internas
  $$('a[href^="#"]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var id = a.getAttribute('href');
      var target = id === '#inicio' ? 0 : $(id);
      if (target === null) return;
      e.preventDefault();
      if (lenis) lenis.scrollTo(target, { offset: id === '#inicio' ? 0 : -70, duration: 1.4 });
      else window.scrollTo({ top: target === 0 ? 0 : target.getBoundingClientRect().top + scrollY - 70, behavior: 'smooth' });
    });
  });

  /* ---------- Frutas que caem e quicam ---------- */
  function dropIn(cluster, delay) {
    var frs = $$('.fr', cluster);
    gsap.fromTo(frs,
      { y: function () { return -(180 + Math.random() * 160); }, rotate: function () { return (Math.random() - 0.5) * 120; }, opacity: 0 },
      { y: 0, rotate: 0, opacity: 1, duration: 1.3, ease: 'bounce.out', stagger: 0.12, delay: delay || 0,
        onComplete: function () { cluster.dataset.landed = '1'; } });
  }

  /* ---------- Hero ---------- */
  var title = $('.hero__title');
  splitWords(title, 'w');
  var heroWords = $$('.hero__title .w > span');
  gsap.set(heroWords, { yPercent: 115 });
  gsap.set('.hero__in', { y: 30 });
  gsap.set('.hero__in2', { scale: 0.6 });
  gsap.set('.cluster--hero .fr', { opacity: 0 });

  function heroIn() {
    var tl = gsap.timeline();
    var hl = $('#heroLogo'); if (hl) hl.classList.add('is-on');
    tl.to(heroWords, { yPercent: 0, duration: 1.1, ease: 'expo.out', stagger: 0.035 })
      .add(function () { $$('.hero__title .mark').forEach(function (m) { m.classList.add('is-drawn'); }); }, 0.7)
      .to('.hero__in', { opacity: 1, y: 0, duration: 0.9, ease: 'power3.out', stagger: 0.1 }, 0.2)
      .to('.header', { opacity: 1, duration: 0.8, ease: 'power2.out' }, 0.2)
      .to('.hero__in2', { opacity: 1, scale: 1, duration: 0.6, ease: 'back.out(1.6)' }, 0)
      .set('.cluster--hero', { opacity: 1 }, 0.3)
      .add(function () { dropIn($('.cluster--hero'), 0); }, 0.35)
      .to('.wa-float', { opacity: 1, duration: 0.6 }, 0.9);
    return tl;
  }

  /* ---------- INTRO: selo, nome à esquerda, Erika à direita ---------- */
  var intro = $('#intro');
  var introDone = false;

  function finishIntro() {
    if (introDone) return;
    introDone = true;
    root.classList.remove('has-intro');
    if (intro) intro.remove();
    gsap.set('.hero__frame img', { visibility: 'visible' });
    if (lenis) lenis.start();
    ST.refresh();
  }

  function runIntro() {
    if (!root.classList.contains('has-intro') || !intro) { heroIn(); finishIntro(); return; }
    history.scrollRestoration = 'manual';
    window.scrollTo(0, 0);
    if (lenis) lenis.stop();

    var photo = $('.intro__photo', intro);
    var photoImg = $('img', photo);
    var frame = $('#heroFrame');
    var r = frame.getBoundingClientRect();
    gsap.set(photo, {
      top: r.top, left: r.left, width: r.width, height: r.height,
      borderTopLeftRadius: '50% 35.5%', borderTopRightRadius: '50% 35.5%',
      borderBottomLeftRadius: '32px', borderBottomRightRadius: '32px'
    });
    gsap.set(photoImg, { scale: 1.25 });

    var mobile = innerWidth <= 920;
    var c = $('.hero__copy').getBoundingClientRect();
    var brandEl = $('.intro__brand', intro);
    var tx = mobile ? 0 : (c.left + c.width / 2) - innerWidth / 2;
    var ty = mobile ? Math.min(r.bottom + 40 + 170, innerHeight - 190) - innerHeight / 2 : 0;
    var words = $$('.iw__item', intro), iwDots = $$('.iw__dots i', intro);

    var tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
    var bgT = $('.intro__bg--t', intro), iris = $('.intro__iris', intro), count = $('.intro__count span', intro);
    var orbit = $$('.intro__orbit i', intro);

    // foto: uma única imagem revelada por máscara (só transform/clip, sem desfoque = fluido)
    gsap.set(photo, { clipPath: 'inset(100% 0% 0% 0% round 0px)', willChange: 'clip-path' });
    // celular: em vez de clip-path (que redesenha a foto a cada quadro), a "janela" da foto sobe
    // enquanto a imagem fica parada: só transform, feito pela placa de vídeo = sem travar
    var pin = null;
    if (mobile) {
      pin = document.createElement('div');
      pin.style.cssText = 'position:absolute;inset:0;overflow:hidden';
      photo.insertBefore(pin, photoImg); pin.appendChild(photoImg);
      gsap.set(photo, { clipPath: 'none', backgroundColor: 'transparent', yPercent: 100, willChange: 'transform', force3D: true });
      gsap.set(pin, { yPercent: -100, willChange: 'transform', force3D: true });
    }
    gsap.set(photoImg, { opacity: 1, scale: 1.22, yPercent: 6, willChange: 'transform', force3D: true });
    if (photoImg.decode) photoImg.decode().catch(function () {});
    gsap.set('.intro__wm', { clipPath: 'inset(0% 100% 0% 0%)' });
    gsap.set('.intro__wm img', { yPercent: 0 });

    // 0) cena: grade de pontos, brilho girando, linha de luz varrendo, contador
    var cnt = { v: 0 };
    // abertura mais rápida: o selo aparece quase na hora e a foto em ~1 s
    tl.to('.intro__glow', { opacity: 1, duration: 1, ease: 'power2.out' }, 0)
      .to(cnt, { v: 100, duration: 1.3, ease: 'power1.inOut', onUpdate: function () { count.textContent = String(Math.round(cnt.v)).padStart(2, '0'); } }, 0)
      .fromTo(orbit, { opacity: 0, x: function (k) { return Math.cos(k / 12 * 6.283) * 170; }, y: function (k) { return Math.sin(k / 12 * 6.283) * 170; } },
        { opacity: 1, duration: .2, stagger: .01 }, 0)
      .to(orbit, { x: 0, y: 0, duration: .5, ease: 'expo.in', stagger: .008 }, 0.08)
      .to(orbit, { opacity: 0, duration: .12 }, 0.6)
      .fromTo('.intro__seal', { opacity: 0, scale: 0.4, rotate: -200 }, { opacity: 1, scale: 1, rotate: 0, duration: 1, ease: 'expo.out' }, 0.5)
      .to('.intro__seal img', { scale: 1.1, duration: .3, ease: 'power2.out', yoyo: true, repeat: 1 }, 1.25)
      .to('.intro__ring circle', { strokeDashoffset: 0, duration: .9, ease: 'power2.inOut' }, 0.55)
      .to('.intro__wm', { clipPath: 'inset(0% 0% 0% 0%)', duration: .7, ease: 'expo.inOut' }, 0.75)
      .fromTo('.intro__tag', { opacity: 0, letterSpacing: '.6em' }, { opacity: 1, letterSpacing: '.26em', duration: .9, ease: 'expo.out' }, 0.95)
      .to(brandEl, { x: tx, y: ty, scale: mobile ? 0.8 : 1, duration: 1, ease: 'expo.inOut' }, 1.35)
      .to(mobile ? [photo, pin] : photo, mobile ? { yPercent: 0, duration: 1.2, ease: 'power3.inOut' } : { clipPath: 'inset(0% 0% 0% 0% round 0px)', duration: 1.2, ease: 'power3.inOut' }, 1.4)
      .to(photoImg, { scale: 1, yPercent: 0, duration: 1.8, ease: 'power3.out' }, 1.4)
      .to('.hero__in2', { opacity: 1, scale: 1, duration: .6, ease: 'back.out(1.6)' }, 2.2)
      .set(photo, mobile ? { willChange: 'auto' } : { boxShadow: '0 40px 80px -30px rgba(0,0,0,.55)', willChange: 'auto' }, 2.7)
      .set(photoImg, { willChange: 'auto' }, 3.3);

    // 3) (sem palavras: a abertura vai direto para a saída)

    // 4) saída (como uma cortina que se dissolve): o fundo some devagar, o selo voa até o
    //    logo do topo e a foto, que já está no lugar, fica; o resto do hero entra junto
    var tEnd = 2.45;
    var seal = $('.intro__seal', intro), hdrSeal = $('.brand__seal');
    var EASE = 'power4.inOut';
    tl.to('.intro__iw, .intro__wm, .intro__tag', { opacity: 0, y: -12, duration: .5, ease: 'power2.in', stagger: .05 }, tEnd)
      .to('.intro__count, .intro__skip, .intro__orbit', { opacity: 0, duration: .4 }, tEnd)
      .add(function () { seal.classList.add('is-flying'); gsap.set(seal, { force3D: true }); }, tEnd - .15)
      .add(function () {
        // calcula o destino na hora (o cabeçalho já está no lugar)
        var a = seal.getBoundingClientRect(), d = hdrSeal.getBoundingClientRect();
        gsap.set(hdrSeal, { opacity: 0 }); gsap.to('.header', { opacity: 1, duration: .4 });
        // o selo sai da abertura e voa numa camada própria, acima de tudo (nunca passa por trás da foto
        // nem do selo "19 anos"); posição e tamanho iguais aos de agora, então não há salto
        // guarda o lugar do selo no grupo, para o nome não "subir" e ficar embaixo dele
        var ph = document.createElement('div');
        ph.style.cssText = 'flex:none;width:' + seal.offsetWidth + 'px;height:' + seal.offsetHeight + 'px';
        seal.parentNode.insertBefore(ph, seal);
        document.body.appendChild(seal);
        gsap.set(seal, { position: 'fixed', left: a.left, top: a.top, width: a.width, height: a.height, margin: 0, zIndex: 1003,
          x: 0, y: 0, scale: 1, rotate: 0, opacity: 1, pointerEvents: 'none' });
        gsap.to(seal, { x: (d.left + d.width / 2) - (a.left + a.width / 2), y: (d.top + d.height / 2) - (a.top + a.height / 2),
          scale: d.width / a.width, rotate: 360, duration: mobile ? .85 : 1.1, ease: mobile ? 'power2.inOut' : 'power3.inOut', force3D: true,
          onComplete: function () { gsap.set(hdrSeal, { opacity: 1 }); gsap.to(seal, { opacity: 0, duration: .2, onComplete: function () { seal.remove(); } }); } });
        gsap.to('.intro__ring', { opacity: 0, duration: .5 });
      }, tEnd + .1)
      .to('.intro__bg, .intro__fx', { opacity: 0, duration: 1.1, ease: 'power2.inOut' }, tEnd + .45)
      .to(photo, mobile ? { duration: 0 } : { boxShadow: '0 40px 80px -40px rgba(67,21,15,.55)', duration: 1.1 }, tEnd + .45)
      .add(heroIn, mobile ? tEnd + .9 : tEnd + .3)
      .add(finishIntro, mobile ? tEnd + 2.1 : tEnd + 1.8);

    var skipped = false;
    $('.intro__skip', intro).addEventListener('click', function () {
      if (skipped || introDone) return;
      skipped = true;
      tl.kill();
      gsap.to(intro, { opacity: 0, duration: 0.4, onComplete: finishIntro });
      heroIn();
    });
  }

  /* ---------- Revelações no scroll ---------- */
  function setupScroll() {
    $$('[data-reveal]').forEach(function (el) {
      gsap.fromTo(el, { opacity: 0, y: 46 }, {
        opacity: 1, y: 0, duration: 1.1, ease: 'power3.out',
        scrollTrigger: { trigger: el, start: 'top 88%', once: true }
      });
    });

    $$('[data-reveal-list]').forEach(function (list) {
      gsap.fromTo(list.children, { opacity: 0, x: -24 }, {
        opacity: 1, x: 0, duration: 0.8, ease: 'power3.out', stagger: 0.1,
        scrollTrigger: { trigger: list, start: 'top 88%', once: true }
      });
    });

    $$('[data-reveal-img]').forEach(function (el) {
      var img = $('img', el);
      var tl = gsap.timeline({ scrollTrigger: { trigger: el, start: 'top 82%', once: true } });
      tl.fromTo(el, { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.4, ease: 'expo.inOut' })
        .from(img, { scale: 1.2, yPercent: 8, duration: 1.8, ease: 'expo.out' }, 0.2);
    });

    // Grifos desenhados quando entram na tela
    $$('.mark').forEach(function (m) {
      if (m.closest('.hero')) return;
      ST.create({ trigger: m, start: 'top 85%', once: true, onEnter: function () { m.classList.add('is-drawn'); } });
    });

    // Frutas caem quando a seção aparece
    $$('[data-drop]').forEach(function (cl) {
      if (cl.classList.contains('cluster--hero')) return;
      gsap.set($$('.fr', cl), { opacity: 0 });
      ST.create({ trigger: cl.parentElement, start: 'top 75%', once: true, onEnter: function () { dropIn(cl, 0.1); } });
    });

    // Manifesto: palavras acendem conforme a leitura
    var mt = $('[data-words]');
    if (mt) {
      splitWords(mt, 'mw');
      gsap.to($$('.mw', mt), { opacity: 1, ease: 'none', stagger: 0.1, scrollTrigger: { trigger: mt, start: 'top 80%', end: 'bottom 45%', scrub: 0.6 } });
    }

    // Cards de jornada: a semente brota e a planta cresce
    $$('.jcard').forEach(function (card) {
      ST.create({ trigger: card, start: 'top 75%', once: true, onEnter: function () {
        card.classList.add('is-grown');
        setTimeout(function () { card.classList.add('is-ready'); }, 2600);
      } });
    });

    // Diferenciais: os ícones se desenham um depois do outro
    // (as dores agora são um card só, controlado em pains())

    // Final: letras e folhas da logo se movem devagar com a rolagem
    var cbScroll = { trigger: '.cta', start: 'top bottom', end: 'bottom top', scrub: 1 };
    gsap.to('.cb--e', { yPercent: -18, ease: 'none', scrollTrigger: cbScroll });
    gsap.to('.cb--a', { yPercent: 14, ease: 'none', scrollTrigger: cbScroll });
    gsap.to('.cb--ring', { rotate: 40, scale: 1.08, ease: 'none', scrollTrigger: cbScroll });

    // Etapas: a linha cresce com a rolagem e cada etapa brota quando é alcançada
    if ($('#steps') && window.__setSteps) {
      window.__setSteps(0);
      ST.create({
        trigger: '#steps', start: 'top 72%', end: 'bottom 62%', scrub: 0.8,
        onUpdate: function (self) { window.__setSteps(self.progress); }
      });
    }

    // Depoimentos em vídeo: os cards sobem em leque
    if (reels.length) gsap.from(reels, { y: 120, opacity: 0, duration: 1.2, ease: 'power3.out', stagger: 0.12, clearProps: 'opacity,transform', scrollTrigger: { trigger: '#reels', start: 'top 85%', once: true } });

    // Sombra das folhas desce devagar com a página
    gsap.to('.foliage--a', { yPercent: 18, ease: 'none', scrollTrigger: { trigger: 'main', start: 'top top', end: 'bottom bottom', scrub: 2 } });
    gsap.to('.foliage--b', { yPercent: -14, ease: 'none', scrollTrigger: { trigger: 'main', start: 'top top', end: 'bottom bottom', scrub: 2 } });

    // Hero: foto afasta levemente ao rolar
    gsap.to('.hero__frame img', { yPercent: 8, scale: 1.06, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });

    // Contadores
    $$('[data-count]').forEach(function (el) {
      var end = parseInt(el.getAttribute('data-count'), 10);
      var obj = { v: 0 };
      gsap.to(obj, { v: end, duration: 2, ease: 'power2.out', onUpdate: function () { el.textContent = Math.round(obj.v); }, scrollTrigger: { trigger: el, start: 'top 90%', once: true } });
    });

    /* ===== IMERSIVO ===== */
    // 1) Fundo único que muda de cor conforme a seção (sem faixas)
    var body = document.body;
    function setBg(sec) {
      gsap.to(body, { backgroundColor: sec.getAttribute('data-bg'), duration: 1, ease: 'power2.out', overwrite: 'auto' });
      root.classList.toggle('is-dark', sec.hasAttribute('data-dark'));
    }
    // (fundo fixo bege em todo o site: sem troca de cor ao rolar)

    // 2) Luzes ambiente que passeiam com a rolagem
    gsap.to('.amb--1', { xPercent: 90, yPercent: 50, ease: 'none', scrollTrigger: { trigger: 'main', start: 'top top', end: 'bottom bottom', scrub: 1.5 } });
    gsap.to('.amb--2', { xPercent: -110, yPercent: -40, ease: 'none', scrollTrigger: { trigger: 'main', start: 'top top', end: 'bottom bottom', scrub: 2 } });
    gsap.to('.amb--3', { xPercent: 60, yPercent: -120, scale: 1.4, ease: 'none', scrollTrigger: { trigger: 'main', start: 'top top', end: 'bottom bottom', scrub: 2.5 } });


    // Link ativo no menu
    $$('#nav a[href^="#"]').forEach(function (a) {
      var sec = $(a.getAttribute('href'));
      if (!sec) return;
      ST.create({ trigger: sec, start: 'top 50%', end: 'bottom 50%', toggleClass: { targets: a, className: 'is-active' } });
    });
  }

  /* ---------- Microinterações (desktop) ---------- */
  function setupPointer() {
    if (!finePointer) return;
    var hero = $('.hero');
    var heroCluster = $('.cluster--hero');
    var fruits = $$('[data-depth]', hero);
    hero.addEventListener('mousemove', function (e) {
      var x = e.clientX / innerWidth - 0.5, y = e.clientY / innerHeight - 0.5;
      if (heroCluster.dataset.landed) {
        fruits.forEach(function (f) {
          var d = parseFloat(f.getAttribute('data-depth'));
          gsap.to(f, { x: x * d, y: y * d, duration: 1.2, ease: 'power3.out', overwrite: 'auto' });
        });
      }
      gsap.to('.hero__frame', { rotateY: x * 5, rotateX: -y * 5, transformPerspective: 1000, duration: 1.2, ease: 'power3.out' });
    });

    // Luzes ambiente seguem o mouse de leve
    var amb = $('.ambient');
    window.addEventListener('mousemove', function (e) {
      gsap.to(amb, { x: (e.clientX / innerWidth - 0.5) * 60, y: (e.clientY / innerHeight - 0.5) * 60, duration: 2, ease: 'power3.out', overwrite: 'auto' });
    });

    $$('.magnetic').forEach(function (b) {
      b.addEventListener('mousemove', function (e) {
        var r = b.getBoundingClientRect();
        gsap.to(b, { x: (e.clientX - r.left - r.width / 2) * 0.2, y: (e.clientY - r.top - r.height / 2) * 0.3, duration: 0.5, ease: 'power3.out' });
      });
      b.addEventListener('mouseleave', function () { gsap.to(b, { x: 0, y: 0, duration: 0.8, ease: 'elastic.out(1, .4)' }); });
    });

    $$('[data-tilt]').forEach(function (c) {
      c.addEventListener('mousemove', function (e) {
        var r = c.getBoundingClientRect();
        var x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        gsap.to(c, { rotateY: x * 6, rotateX: -y * 6, transformPerspective: 900, duration: 0.6, ease: 'power3.out' });
      });
      c.addEventListener('mouseleave', function () { gsap.to(c, { rotateY: 0, rotateX: 0, duration: 1, ease: 'elastic.out(1, .5)' }); });
    });
  }

  /* ---------- FAQ: card vira vinho, resposta surge palavra por palavra e uma fruta pula ---------- */
  $$('.qa').forEach(function (d, idx) {
    var s = $('summary', d), a = $('.qa__a', d);
    // separa o texto da pergunta para o ícone ficar à direita
    var q = document.createElement('span');
    q.className = 'qa__q';
    while (s.firstChild && !(s.firstChild.classList && s.firstChild.classList.contains('qa__i'))) q.appendChild(s.firstChild);
    s.insertBefore(q, s.firstChild);
    // palavras da resposta
    $$('p', a).forEach(function (p) { splitWords(p, 'aw'); });

    var busy = false;
    s.addEventListener('click', function (e) {
      e.preventDefault();
      if (busy) return;
      busy = true;
      var words = $$('.aw', a);
      if (d.open) {
        gsap.timeline({ onComplete: function () { d.open = false; gsap.set(a, { clearProps: 'height' }); busy = false; ST.refresh(); } })
          .to(words, { opacity: 0, y: -8, duration: 0.25, stagger: 0.004 }, 0)
          .to(a, { height: 0, duration: 0.5, ease: 'power3.inOut' }, 0.15);
      } else {
        $$('.qa[open]').forEach(function (o) { if (o !== d) $('summary', o).click(); });
        d.open = true;
        gsap.timeline({ onComplete: function () { busy = false; ST.refresh(); } })
          .fromTo(a, { height: 0 }, { height: 'auto', duration: 0.65, ease: 'expo.out' }, 0)
          .fromTo(words, { opacity: 0, y: 16, filter: 'blur(4px)' }, { opacity: 1, y: 0, filter: 'blur(0px)', duration: 0.5, stagger: 0.018, ease: 'power3.out' }, 0.12)
      }
    });
  });

  /* ---------- Menu: pílula que desliza e texto que rola ---------- */
  (function navFx() {
    var nav = $('#nav');
    var links = $$('a', nav);
    links.forEach(function (a) {
      var t = a.textContent.trim();
      a.innerHTML = '<span class="roll"><span>' + t + '</span><span aria-hidden="true">' + t + '</span></span>';
    });
    $$('.flink').forEach(function (a) {
      var t = a.textContent.trim();
      a.innerHTML = '<span class="roll"><span>' + t + '</span><span aria-hidden="true" style="color:var(--cream)">' + t + '</span></span>';
    });
    if (!finePointer) return;
    var pill = document.createElement('span');
    pill.className = 'nav__pill';
    nav.insertBefore(pill, nav.firstChild);
    function moveTo(a) {
      if (!a) { pill.style.opacity = 0; return; }
      pill.style.left = (a.offsetLeft - 16) + 'px';
      pill.style.width = (a.offsetWidth + 32) + 'px';
      pill.style.opacity = 1;
    }
    links.filter(function (a) { return !a.classList.contains('btn'); }).forEach(function (a) {
      a.addEventListener('mouseenter', function () { moveTo(a); });
    });
    nav.addEventListener('mouseleave', function () { moveTo(null); });
  })();

  /* ---------- Início ---------- */
  setupScroll();
  setupPointer();
  var start = function () { runIntro(); };
  if (document.fonts && document.fonts.ready) {
    var heroImg = $('.intro__photo img');
    var ready = [document.fonts.ready];
    if (heroImg && heroImg.decode) ready.push(heroImg.decode().catch(function () {}));
    Promise.race([Promise.all(ready), new Promise(function (r) { setTimeout(r, 350); })]).then(start);
  } else start();
  window.addEventListener('load', function () { ST.refresh(); });
})();
