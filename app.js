(() => {
  'use strict';
  const $ = (selector, root = document) => root.querySelector(selector);
  const all = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const html = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const theme = $('.theme');
  const menu = $('.menu');
  const bar = $('.bar');
  const clamp = x => Math.min(1, Math.max(0, x));
  const smooth = x => { x = clamp(x); return x * x * (3 - 2 * x); };
  let themeTimer;
  function setTheme(name) {
    html.dataset.theme = name;
    const dark = name === 'medianoche';
    $('meta[name=theme-color]').content = dark ? '#05070c' : '#f5f5f7';
    theme.title = dark ? 'Cambiar a Titanio' : 'Cambiar a Medianoche';
    theme.setAttribute('aria-label', dark ? 'Activar modo claro, Titanio' : 'Activar modo oscuro, Medianoche');
  }
  setTheme(html.dataset.theme);
  theme.addEventListener('click', () => {
    html.classList.add('recolor');
    setTheme(html.dataset.theme === 'medianoche' ? 'titanio' : 'medianoche');
    try { localStorage.setItem('jcm-theme', html.dataset.theme); } catch {}
    clearTimeout(themeTimer);
    themeTimer = setTimeout(() => html.classList.remove('recolor'), 500);
  });
  window.addEventListener('storage', e => {
    if (e.key === 'jcm-theme') setTheme(e.newValue === 'titanio' ? 'titanio' : 'medianoche');
  });
  function toggleMenu(open) {
    bar.classList.toggle('expanded', open);
    menu.setAttribute('aria-expanded', String(open));
    menu.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
  }
  menu.addEventListener('click', () => toggleMenu(!bar.classList.contains('expanded')));
  document.addEventListener('click', e => {
    if (!bar.contains(e.target) || e.target.closest('a')) toggleMenu(false);
  });
  bar.addEventListener('focusout', e => { if (!bar.contains(e.relatedTarget)) toggleMenu(false); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && bar.classList.contains('expanded')) { toggleMenu(false); menu.focus(); }
  });

  const hero = $('.hero');
  if (!hero) return;
  const reader = $('#reader');
  const panel = $('.sheet-content');
  const video = $('.film video');
  const film = $('.film');
  const statement = $('.statement p');
  const study = $('.study');
  const chapters = all('.chapter');
  const markers = all('.steps button');
  const images = all('.montage,.award-image');
  const nav = all('#nav a');
  const sections = nav.map(a => $(a.hash));
  const words = statement.textContent.trim().split(/\s+/).map(text => {
    const span = document.createElement('span');
    span.textContent = text;
    return span;
  });
  statement.replaceChildren(...words.flatMap(word => [word, ' ']));
  const style = (el, k, v) => el.style.setProperty('--' + k, v);
  const wide = matchMedia('(min-width: 961px) and (min-height: 690px)');
  let pinned = false, travel = 0, barHeight, vh, vw, frame, selected = -1;
  function layout() {
    vh = innerHeight;
    vw = innerWidth;
    barHeight = bar.offsetHeight;
    pinned = !reduced.matches && wide.matches;
    travel = Math.round(vh * 2.85);
    style(study, 'travel', travel + 'px');
    study.classList.toggle('pinned', pinned);
    // Keep the story readable when the user has enlarged text or a short viewport.
    if (pinned && (chapters.some(c => c.scrollHeight > c.clientHeight + 4)
      || $('.study-stage').scrollHeight > $('.study-stage').clientHeight + 4)) {
      pinned = false;
      study.classList.remove('pinned');
    }
    selected = -1;
    if (!pinned) {
      chapters.forEach(c => { c.inert = false; c.removeAttribute('aria-hidden'); });
    }
    paint();
  }
  function drawChapter(pos) {
    const current = Math.round(pos);
    if (selected !== current) {
      chapters.forEach((c, i) => {
        c.inert = current !== i;
        c.setAttribute('aria-hidden', String(current !== i));
        if (current === i) markers[i].setAttribute('aria-current', 'step');
        else markers[i].removeAttribute('aria-current');
      });
      selected = current;
    }
    chapters.forEach((c, i) => {
      const offset = i - pos;
      const weight = smooth((Math.abs(offset) - .21) / .56);
      style(c, 'opacity', 1 - weight);
      style(c, 'factor', 1 - weight * .045);
      style(c, 'dy', (Math.sign(offset) * weight * 31).toFixed(2) + 'px');
      style(markers[i], 'fill', clamp((pos - i) + .92));
    });
    style(chapters[0], 'zoom', 1 + .26 * smooth((pos + .08) * 1.9));
  }
  markers.forEach((button, i) => button.addEventListener('click', () => {
    const start = scrollY + study.getBoundingClientRect().top - barHeight;
    const y = start + travel * (i + .16) / 3.32;
    scrollTo({top:y, behavior:reduced.matches ? 'instant' : 'smooth'});
  }));
  function paint() {
    frame = null;
    const h = hero.getBoundingClientRect();
    const s = statement.getBoundingClientRect();
    const t = study.getBoundingClientRect();
    const v = film.getBoundingClientRect();
    const tops = images.map(a => a.getBoundingClientRect());
    let active = -1;
    sections.forEach((section, i) => {
      const r = section.getBoundingClientRect();
      if (r.top < vh * .34 && r.bottom > barHeight) active = i;
    });
    if ($('#contacto').getBoundingClientRect().top < vh * .54) active = -1;
    nav.forEach((a,i) => {
      if (i === active) a.setAttribute('aria-current','location');
      else a.removeAttribute('aria-current');
    });
    if (reduced.matches) return;
    if (h.bottom > -100) {
      const progress = smooth((barHeight - h.top) / (h.height * .83));
      style(hero, 'cut', (progress * Math.min(vw * .054, 95)).toFixed(2) + 'px');
      style(hero, 'round', (progress * 52).toFixed(2) + 'px');
      style(hero, 'raise', (progress * 26).toFixed(2) + 'px');
      style(hero, 'fade', 1 - progress * .66);
    }
    if (s.top < vh + 80 && s.bottom > -80) {
      const amount = clamp((vh * .91 - s.top) / (vh * .53)) * (words.length + 1);
      words.forEach((word, i) => style(word,'light', .14 + .86 * smooth((amount - i) * .87)));
    }
    if (pinned) {
      const progress = (barHeight - t.top) / travel;
      drawChapter(Math.max(0, Math.min(3, progress * 3.32 - .16)));
    }
    else if (t.top < vh && t.bottom > 0) {
      const rect = $('.study-media').getBoundingClientRect();
      style(chapters[0], 'zoom', 1 + .12 * smooth((vh * .82 - rect.top) / (vh * .75)));
    }
    if (v.top < vh + 80 && v.bottom > -90) {
      const relative = smooth((vh - v.top) / (vh - barHeight));
      style(film, 'scale', .78 + relative * .22);
    }
    images.forEach((a,i) => {
      const r = tops[i];
      if (r.top < vh + 90 && r.bottom > -90) {
        const q = smooth((vh * .94 - r.top) / (vh * .79));
        style(a, 'inset', ((1 - q) * 5).toFixed(2) + '%');
      }
    });
  }
  function queue() { if (frame == null) frame = requestAnimationFrame(paint); }
  window.addEventListener('scroll', queue, {passive:true});
  window.addEventListener('resize', layout);
  if (document.fonts) document.fonts.ready.then(layout);
  window.addEventListener('pageshow', layout);
  layout();

  if ('IntersectionObserver' in window && !reduced.matches) {
    const fade = new IntersectionObserver(entries => {
      entries.forEach(({target, isIntersecting}) => {
        if (!isIntersecting) return;
        target.classList.remove('pending');
        target.classList.add('revealing');
        fade.unobserve(target);
      });
    }, {rootMargin:'0px 0px -3% 0px'});
    all('[data-reveal]').forEach(el => {
      if (el.getBoundingClientRect().top > vh) { el.classList.add('pending'); fade.observe(el); }
    });
  }

  // Carrusel con pausa explícita, navegación táctil y por teclado.
  const rail = $('.rail'), slides = all('.slide'), dots = all('.dots button'), play = $('.play');
  let index = 0, paused = reduced.matches, inside = false, focus = false, hover = false;
  let previous = 0, elapsed = 0, timer = null, settle;
  const duration = 7200;
  function showCurrent(next) {
    index = next;
    elapsed = 0;
    dots.forEach((b,i) => {
      if (index === i) b.setAttribute('aria-current','true');
      else b.removeAttribute('aria-current');
    });
    resetPlay();
  }
  function move(next) {
    const chosen = (next + slides.length) % slides.length;
    const x = slides[chosen].getBoundingClientRect().left - slides[0].getBoundingClientRect().left;
    rail.scrollTo({left:x,behavior:reduced.matches ? 'instant' : 'smooth'});
    showCurrent(chosen);
  }
  function tick(now) {
    timer = null;
    elapsed += Math.max(0, now - previous);
    previous = now;
    if (elapsed >= duration) { move(index + 1); return; }
    style(rail.parentNode,'fill', elapsed / duration);
    timer = requestAnimationFrame(tick);
  }
  function resetPlay() {
    cancelAnimationFrame(timer);
    timer = null;
    play.classList.toggle('paused',paused);
    play.setAttribute('aria-label', paused ? 'Reproducir carrusel' : 'Pausar carrusel');
    style(rail.parentNode,'fill', paused ? 1 : Math.max(.05, elapsed / duration));
    if (paused || !inside || reader.open || document.hidden || focus || hover) return;
    previous = performance.now();
    timer = requestAnimationFrame(tick);
  }
  play.addEventListener('click', () => { paused = !paused; resetPlay(); });
  dots.forEach((b,i) => b.addEventListener('click', () => move(i)));
  rail.addEventListener('mouseenter', () => { hover = true; resetPlay(); });
  rail.addEventListener('mouseleave', () => { hover = false; resetPlay(); });
  rail.addEventListener('focusin', e => {
    focus = true;
    const i = slides.indexOf(e.target.closest('.slide'));
    if (i !== -1 && i !== index) move(i);
    resetPlay();
  });
  rail.addEventListener('focusout', () => { focus = false; resetPlay(); });
  rail.addEventListener('scroll', () => {
    clearTimeout(settle);
    settle = setTimeout(() => {
      const w = slides[1].offsetLeft - slides[0].offsetLeft;
      const i = Math.max(0, Math.min(slides.length-1, Math.round(rail.scrollLeft / w)));
      if (i !== index) showCurrent(i);
    }, 140);
  }, {passive:true});
  $('.featured').addEventListener('keydown', e => {
    if (!['ArrowLeft','ArrowRight'].includes(e.key)) return;
    e.preventDefault();
    move(index + (e.key === 'ArrowRight' ? 1 : -1));
    (e.target.closest('.slide') ? $('a',slides[index]) : dots[index]).focus({preventScroll:true});
  });

  // Preserve a manual pause even after the video has left the viewport.
  let onScreen = false, manualPause = false, automaticPause = false;
  function syncVideo() {
    if (!onScreen || reader.open || document.hidden) {
      if (!video.paused) { automaticPause = true; video.pause(); }
    } else if (!reduced.matches && !manualPause && video.paused && video.muted) {
      video.play().catch(() => {});
    }
  }
  video.addEventListener('play', () => { manualPause = false; });
  video.addEventListener('pause', () => {
    if (!automaticPause) manualPause = true;
    automaticPause = false;
  });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      inside = entry.isIntersecting; resetPlay();
    },{threshold:.1}).observe(rail);
    new IntersectionObserver(([entry]) => {
      onScreen = entry.intersectionRatio >= .4; syncVideo();
    },{threshold:[0,.4]}).observe(video);
  } else { paused = true; }
  document.addEventListener('visibilitychange', () => { syncVideo(); resetPlay(); });
  reduced.addEventListener('change', () => {
    if (reduced.matches) {
      paused = true;
      video.pause();
      all('.pending').forEach(el => el.classList.remove('pending'));
      [hero,film,...images,chapters[0]].forEach(el => el.removeAttribute('style'));
    }
    resetPlay(); layout();
  });
  resetPlay();

  const copy = $('.email button'), email = $('.email a');
  let copyTimer;
  copy.addEventListener('click',async () => {
    try {
      await navigator.clipboard.writeText(email.textContent);
      copy.textContent='Correo copiado';
    } catch {
      const range = document.createRange();
      range.selectNodeContents(email);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      copy.textContent = document.execCommand('copy') ? 'Correo copiado' : 'Correo seleccionado';
    }
    clearTimeout(copyTimer);
    copyTimer = setTimeout(() => {copy.textContent='Copiar correo';},2300);
  });

  // Retain genuine URLs for direct links and for use without JS or HTTP.
  const close = $('.close');
  let lastLink, pending, closing = false;
  function closeReader() {
    pending?.abort();
    if (!reader.open || closing) return;
    closing = true;
    reader.classList.add('leaving');
    const end = () => {
      reader.close();
      reader.classList.remove('leaving');
      closing = false;
    };
    reduced.matches ? end() : setTimeout(end,210);
  }
  reader.addEventListener('cancel', e => { e.preventDefault(); closeReader(); });
  reader.addEventListener('click', e => { if (e.target === reader) closeReader(); });
  close.addEventListener('click',closeReader);
  reader.addEventListener('close', () => {
    panel.replaceChildren();
    lastLink?.focus({preventScroll:true});
    resetPlay(); syncVideo();
  });
  document.addEventListener('keydown', e => { if (e.key==='Escape' && !reader.open) pending?.abort(); });
  if (reader.showModal && location.protocol !== 'file:') {
    all('[data-case]').forEach(link => {
      link.setAttribute('aria-haspopup','dialog');
      link.addEventListener('click',async e => {
        if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey || e.button !== 0) return;
        e.preventDefault();
        pending?.abort();
        const request = new AbortController();
        pending = request;
        link.setAttribute('aria-busy','true');
        try {
          const response = await fetch(link.href, {signal:request.signal});
          if (!response.ok) throw Error('Ficha no disponible');
          const html = await response.text();
          if (request.signal.aborted) return;
          const doc = new DOMParser().parseFromString(html, 'text/html');
          const content = $('.case-document', doc);
          if (!content) throw Error('Ficha no disponible');
          all('[src],[href],[poster]',content).forEach(n => {
            for (const attr of ['src','href','poster']) {
              if (n.hasAttribute(attr)) n.setAttribute(attr,new URL(n.getAttribute(attr),response.url).href);
            }
          });
          $('h1',content).id='reader-title';
          lastLink=link;
          panel.replaceChildren(document.importNode(content,true));
          reader.showModal();
          reader.scrollTop=0;
          close.focus({preventScroll:true});
          resetPlay(); syncVideo();
        } catch (error) {
          if (!request.signal.aborted) location.assign(link.href);
        } finally {
          link.removeAttribute('aria-busy');
          if (pending === request) pending=null;
        }
      });
    });
  }
})();
