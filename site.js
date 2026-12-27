{
  const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const lire = c => { try { return localStorage.getItem(c); } catch { return null; } };
  const noter = (c, v) => { try { localStorage.setItem(c, v); } catch {} };

  // musique de l'ancien site : même bouton, même fondu, commune à toutes les pages
  const audio = new Audio('audio/ambiance.mp3'), btn = document.createElement('button');
  audio.loop = true; audio.preload = 'none'; audio.volume = 0;
  btn.id = 'bgm-toggle'; btn.className = 'bgm-toggle'; btn.type = 'button';
  btn.innerHTML = '<span class="bgm-bars" aria-hidden="true"><i></i><i></i><i></i><i></i></span><span class="bgm-label">Musique</span>';
  document.body.append(btn);
  const STORE = 'bgm-82-on', target = 0.2;
  let fadeTimer = null, arret = null;
  const fadeTo = vol => {
    clearInterval(fadeTimer);
    fadeTimer = setInterval(() => {
      const d = vol - audio.volume;
      if (Math.abs(d) < 0.02) { audio.volume = vol; clearInterval(fadeTimer); }
      else audio.volume = Math.max(0, Math.min(1, audio.volume + d * 0.08));
    }, 40);
  };
  const setUI = on => {
    btn.classList.toggle('playing', on);
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    btn.setAttribute('aria-label', on ? 'Couper la musique' : 'Activer la musique');
  };
  const play = () => { clearTimeout(arret); return audio.play().then(() => { fadeTo(target); setUI(true); noter(STORE, '1'); }).catch(() => {}); };
  const couper = () => { fadeTo(0); setUI(false); clearTimeout(arret); arret = setTimeout(() => audio.pause(), 450); };
  setUI(false);
  btn.addEventListener('click', () => { if (audio.paused || !btn.classList.contains('playing')) play(); else { couper(); noter(STORE, '0'); } });
  setTimeout(() => btn.classList.add('ready'), 600);
  if (lire(STORE) !== '0') {
    setTimeout(play, 600);
    // si le navigateur bloque le son, démarrer au premier geste
    const onFirst = e => {
      removeEventListener('pointerdown', onFirst); removeEventListener('keydown', onFirst);
      if (audio.paused && !btn.contains(e.target) && !e.target.closest?.('[data-video]')) play();
    };
    addEventListener('pointerdown', onFirst); addEventListener('keydown', onFirst);
  }

  // galerie en grand
  const vue = document.createElement('div');
  vue.className = 'lightbox';
  vue.innerHTML = '<button class="lb-close" aria-label="Fermer">&times;</button><button class="lb-nav lb-prev" aria-label="Précédente">&#8249;</button><img alt=""><button class="lb-nav lb-next" aria-label="Suivante">&#8250;</button>';
  document.body.append(vue);
  let photos = [], n = 0;
  const montrer = i => { n = (i + photos.length) % photos.length; vue.querySelector('img').src = photos[n].src; vue.querySelector('img').alt = photos[n].alt; };
  vue.addEventListener('click', e => {
    if (e.target.closest('.lb-prev')) montrer(n - 1);
    else if (e.target.closest('.lb-next')) montrer(n + 1);
    else if (e.target.tagName !== 'IMG') vue.classList.remove('open');
  });
  addEventListener('keydown', e => {
    if (!vue.classList.contains('open')) return;
    if (e.key === 'Escape') vue.classList.remove('open');
    if (e.key === 'ArrowLeft') montrer(n - 1);
    if (e.key === 'ArrowRight') montrer(n + 1);
  });

  // à refaire à chaque page affichée
  const arrivee = new IntersectionObserver(l => l.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); arrivee.unobserve(e.target); } }), { threshold: 0.12 });
  const defile = () => {
    document.getElementById('nav').classList.toggle('scrolled', scrollY > 40);
    const fond = document.querySelector('.hero-bg-img');
    if (fond && !calme && scrollY < 1100) fond.style.transform = `scale(1.14) translate3d(0,${scrollY * 0.3}px,0)`;
  };
  const preparer = () => {
    document.querySelectorAll('.reveal').forEach(x => arrivee.observe(x));
    photos = [...document.querySelectorAll('.gal-grid img, .agrandir')];
    photos.forEach((img, i) => (img.closest('.cell') || img).addEventListener('click', () => { montrer(i); vue.classList.add('open'); }));
    document.querySelectorAll('[data-video]').forEach(b => b.addEventListener('click', () => {
      couper();
      const f = document.createElement('iframe');
      f.src = `https://www.youtube.com/embed/${b.dataset.video}?rel=0&autoplay=1`; f.title = 'Trailer du 82GRP'; f.allow = 'autoplay; encrypted-media; picture-in-picture'; f.allowFullscreen = true;
      b.replaceWith(f);
    }));
    document.querySelectorAll('[data-code]').forEach(b => fetch(`https://discord.com/api/v10/invites/${b.dataset.code}?with_counts=true`)
      .then(r => r.ok ? r.json() : Promise.reject()).then(d => {
        b.querySelector('[data-live=online]').textContent = d.approximate_presence_count.toLocaleString('fr-FR');
        b.querySelector('[data-live=total]').textContent = d.approximate_member_count.toLocaleString('fr-FR');
        b.hidden = false; requestAnimationFrame(() => b.classList.add('show'));
      }).catch(() => {}));
    // sur téléphone, les longues listes de décorations sont repliées
    if (matchMedia('(max-width: 760px)').matches) document.querySelectorAll('.familles details').forEach(d => { d.open = false; });
    defile();
    window.poserPiece?.();
  };
  addEventListener('scroll', defile, { passive: true });
  preparer();

  // changement de page sans rechargement, pour ne pas couper la musique
  const nom = u => new URL(u, document.baseURI).pathname.split('/').pop() || 'index.html';
  const PAGES = ['index.html', 'holdfast.html', 'project-1815.html', 'foxhole.html'], gardees = {};
  let ici = nom(location.href);
  const ouvrir = async (page, ajouter) => {
    const texte = gardees[page] ??= await fetch(page).then(r => r.ok ? r.text() : Promise.reject());
    const doc = new DOMParser().parseFromString(texte, 'text/html'), neuf = doc.getElementById('page');
    if (!neuf) throw 0;
    document.getElementById('page').replaceWith(neuf);
    document.title = doc.title; ici = page;
    if (ajouter) { try { history.pushState({ page }, '', page); } catch {} }
    scrollTo(0, 0); preparer();
  };
  addEventListener('click', e => {
    const lien = e.target.closest?.('a[href]');
    if (!lien || e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.shiftKey || lien.target) return;
    const brut = lien.getAttribute('href');
    if (!PAGES.includes(brut)) return;
    e.preventDefault();
    if (brut === ici) return scrollTo(0, 0);
    ouvrir(brut, true).catch(() => { location.href = brut; });
  });
  addEventListener('popstate', e => { const p = e.state?.page || nom(location.href); if (PAGES.includes(p) && p !== ici) ouvrir(p, false).catch(() => location.reload()); });
  try { history.replaceState({ page: ici }, ''); } catch {}
}
