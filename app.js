/* La Grande Bibliothèque de Château-Suif : étagères, fiches, recherche, et un peu de magie. */
(function () {
  'use strict';

  var LIVRES = window.LIVRES || [];
  var CLE = 'grande-bibliotheque-chateau-suif:lus';
  var CALME = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Cuirs et toiles : [fond, dorure, dos clair ?]
  var TEINTES = [
    ['#6d1f1a', '#e2c27a'], ['#22402e', '#e2c27a'], ['#1f2b45', '#d9bf86'],
    ['#8a5a32', '#f3dfaa'], ['#9a6e22', '#2a1f16', true], ['#4a2639', '#e2c27a'],
    ['#1f1915', '#d2b06a'], ['#2e4a4a', '#e8d29c'], ['#c9b48a', '#2a1f16', true],
    ['#5b5550', '#efe3c6'], ['#3b2a1c', '#d9b46e'], ['#7a3b1e', '#f0d79c']
  ];
  var LARGEURS = { courte: [22, 30], moyenne: [31, 41], longue: [42, 54] };
  var DUREES = {
    courte: 'Lecture courte : d’une soirée à trois jours.',
    moyenne: 'Lecture moyenne : une dizaine de jours.',
    longue: 'Lecture longue : un mois, entre deux scénarios.'
  };
  var MENTIONS = {
    catalogage: 'Cet ouvrage est en cours de catalogage. Il n’est pas encore consultable.',
    suspendu: 'La consultation de cet ouvrage est suspendue par décision du Conseil des Grands Lecteurs.'
  };
  var MOTS_VIDES = ('les des une aux par pour sur dans avec sans qui que quoi dont est sont son ses leur leurs ' +
    'cette ces mais plus tout tous toute toutes elle ils elles nous vous comme entre chez vers fois peut ' +
    'avant apres ont pas lui eux deja ainsi aussi tres bien fait faire etre avoir').split(' ');
  // Sceaux dorés tracés sur certains dos (dessins inventés, sans écriture réelle)
  var SCEAUX = [
    'M7 1 L13 7 L7 13 L1 7 Z M7 5.2 a1.8 1.8 0 1 0 0.01 0',
    'M10 2.2 A5.6 5.6 0 1 0 10 11.8 A4.4 4.4 0 1 1 10 2.2 Z',
    'M1 7 Q7 1 13 7 Q7 13 1 7 Z M7 5 a2 2 0 1 0 0.01 0',
    'M7 1 V13 M1 7 H13 M2.8 2.8 L11.2 11.2 M11.2 2.8 L2.8 11.2 M7 4.5 a2.5 2.5 0 1 0 0.01 0'
  ];

  // ---------- outils ----------
  function hacher(s) {
    var h = 2166136261;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function aleatoire(graine) {
    var a = graine;
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      var t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function normaliser(s) {
    return (s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  }
  function mots(s) {
    return normaliser(s).replace(/\*/g, ' ').split(/[^a-z0-9]+/).filter(function (m) {
      return m.length >= 3 && MOTS_VIDES.indexOf(m) === -1;
    });
  }
  // Texte avec *italique* -> nœuds DOM, sans HTML injecté
  function remplir(el, texte) {
    el.textContent = '';
    (texte || '').split(/(\*[^*]+\*)/).forEach(function (bout) {
      if (/^\*[^*]+\*$/.test(bout)) {
        var em = document.createElement('em');
        em.textContent = bout.slice(1, -1);
        el.appendChild(em);
      } else if (bout) {
        el.appendChild(document.createTextNode(bout));
      }
    });
  }
  function span(classe, parent) {
    var s = document.createElement('span');
    s.className = classe;
    parent.appendChild(s);
    return s;
  }

  // ---------- lectures (navigateur) ----------
  var lus = {};
  try {
    (JSON.parse(localStorage.getItem(CLE)) || []).forEach(function (id) { lus[id] = true; });
  } catch (e) { lus = {}; }
  function enregistrer() {
    try { localStorage.setItem(CLE, JSON.stringify(Object.keys(lus))); } catch (e) { /* stockage indisponible */ }
  }

  // ---------- dos des livres ----------
  var rayons = document.getElementById('rayons');
  var dosParId = {};
  var index = {};
  var consultables = [];

  var elements = LIVRES.map(function (livre) {
    var r = aleatoire(hacher(livre.id));
    var bornes = LARGEURS[livre.duree] || [22, 50];
    var largeur = Math.round(bornes[0] + r() * (bornes[1] - bornes[0]));
    var hauteur = Math.round(68 + r() * 29);
    var teinte = TEINTES[Math.floor(r() * TEINTES.length)];
    var reliure = ['a', 'b', 'c'][Math.floor(r() * 3)];
    var aRune = r() < 0.14 && livre.etat === 'consultable';
    var sceau = SCEAUX[Math.floor(r() * SCEAUX.length)];
    var periode = (4.5 + r() * 4).toFixed(2);
    var phase = (-r() * 8).toFixed(2);

    var vierge = livre.etat === 'vierge';
    var el = document.createElement(vierge ? 'span' : 'button');
    el.className = 'dos reliure-' + reliure + ' ' + livre.etat + (teinte[2] ? ' clair' : '') + (aRune ? ' a-rune' : '');
    el.style.setProperty('--l', largeur + 'px');
    el.style.setProperty('--haut', hauteur + '%');
    el.style.setProperty('--couleur', teinte[0]);
    el.style.setProperty('--dorure', teinte[1]);

    if (vierge) {
      el.setAttribute('aria-hidden', 'true');
    } else {
      el.type = 'button';
      el.setAttribute('aria-label', livre.titre);
      el.title = livre.titre;
      if (livre.etat === 'catalogage') span('emballage', el);
      span('dos-titre', el).textContent = livre.titre;
      if (livre.etat === 'catalogage') { span('ficelle', el); span('ficelle basse', el); }
      if (livre.etat === 'suspendu') { span('cordon', el); span('cachet', el); }
      if (aRune) {
        var rune = span('rune', el);
        rune.style.setProperty('--p', periode + 's');
        rune.style.animationDelay = phase + 's';
        var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        svg.setAttribute('viewBox', '0 0 14 14');
        var trace = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        trace.setAttribute('d', sceau);
        trace.setAttribute('fill', 'none');
        trace.setAttribute('stroke', 'currentColor');
        trace.setAttribute('stroke-width', '1.1');
        trace.setAttribute('stroke-linecap', 'round');
        svg.appendChild(trace);
        rune.appendChild(svg);
      }
      el.addEventListener('click', function () { choisir(livre, el); });
      dosParId[livre.id] = el;
      index[livre.id] = mots(livre.titre + ' ' + (livre.contenu || '') + ' ' + (livre.bonus || ''));
      if (livre.etat === 'consultable') consultables.push(el);
    }
    el._largeur = largeur;
    return el;
  });

  function marquer(id) {
    var el = dosParId[id];
    if (!el) return;
    var s = el.querySelector('.signet');
    if (lus[id] && !s) span('signet', el);
    else if (!lus[id] && s) s.remove();
  }
  Object.keys(dosParId).forEach(marquer);

  // ---------- répartition sur les étagères ----------
  function echelle() {
    return parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--s')) || 1;
  }
  var derniereLargeur = 0;
  function ranger() {
    var s = echelle();
    var largeurUtile = rayons.clientWidth - 16 * s;
    if (Math.abs(largeurUtile - derniereLargeur) < 2) return;
    derniereLargeur = largeurUtile;
    rayons.textContent = '';
    var rangee = null, occupe = Infinity;
    elements.forEach(function (el) {
      var w = (el._largeur + 2) * s;
      if (occupe + w > largeurUtile) {
        var etagere = document.createElement('div');
        etagere.className = 'etagere';
        rangee = document.createElement('div');
        rangee.className = 'rangee';
        var planche = document.createElement('div');
        planche.className = 'planche';
        etagere.appendChild(rangee);
        etagere.appendChild(planche);
        rayons.appendChild(etagere);
        occupe = 0;
      }
      rangee.appendChild(el);
      occupe += w;
    });
  }
  ranger();

  var minuterie;
  window.addEventListener('resize', function () {
    clearTimeout(minuterie);
    minuterie = setTimeout(function () { ranger(); dimensionner(); }, 150);
  });

  // ---------- la lanterne ----------
  var lumiere = document.getElementById('lumiere');
  var lx = -9999, ly = -9999, aPlacer = false, extinction;
  function placerLumiere() {
    aPlacer = false;
    lumiere.style.transform = 'translate(' + lx + 'px,' + ly + 'px)';
  }
  function deplacer(x, y) {
    lx = x; ly = y;
    if (!aPlacer) { aPlacer = true; requestAnimationFrame(placerLumiere); }
  }
  document.addEventListener('pointermove', function (e) {
    if (e.pointerType !== 'mouse') return;
    deplacer(e.clientX, e.clientY);
    lumiere.classList.add('allumee');
  });
  document.documentElement.addEventListener('mouseleave', function () {
    lumiere.classList.remove('allumee');
    lx = ly = -9999;
  });
  // sur écran tactile, la lumière apparaît un instant là où l'on touche
  document.addEventListener('pointerdown', function (e) {
    if (e.pointerType === 'mouse') return;
    deplacer(e.clientX, e.clientY);
    lumiere.classList.add('allumee');
    clearTimeout(extinction);
    extinction = setTimeout(function () { lumiere.classList.remove('allumee'); lx = ly = -9999; }, 1400);
  });

  // ---------- poussière dorée ----------
  var toile = document.getElementById('poussiere');
  var ctx = toile.getContext && toile.getContext('2d');
  var grains = [];
  var ratio = Math.min(window.devicePixelRatio || 1, 2);
  var PORTEE = 230; // rayon où la lanterne fait briller la poussière
  function dimensionner() {
    if (!ctx) return;
    toile.width = Math.round(window.innerWidth * ratio);
    toile.height = Math.round(window.innerHeight * ratio);
    var voulu = Math.max(60, Math.min(190, Math.round(window.innerWidth * window.innerHeight / 7000)));
    while (grains.length < voulu) grains.push(nouveauGrain(true));
    grains.length = voulu;
  }
  function nouveauGrain(partout) {
    var tirage = Math.random();
    var paillette = tirage > 0.88;
    return {
      x: Math.random() * window.innerWidth,
      y: partout ? Math.random() * window.innerHeight : window.innerHeight + 10,
      r: paillette ? 1.6 + Math.random() * 1.2 : tirage > 0.7 ? 1 + Math.random() * 0.8 : 0.4 + Math.random() * 0.7,
      v: 2 + Math.random() * 10,
      derive: (Math.random() - 0.5) * 6,
      a: Math.random() * Math.PI * 2,
      oscille: 5 + Math.random() * 18,
      eclat: paillette ? 0.6 + Math.random() * 0.4 : 0.22 + Math.random() * 0.45,
      vitesseEclat: 500 + Math.random() * 1400,
      phase: Math.random() * Math.PI * 2,
      paillette: paillette
    };
  }
  var avant = 0;
  function poussiere(t) {
    var dt = avant ? Math.min((t - avant) / 1000, 0.05) : 0;
    avant = t;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    for (var i = 0; i < grains.length; i++) {
      var g = grains[i];
      g.y -= g.v * dt;
      g.x += g.derive * dt;
      g.a += dt * 0.45;
      if (g.y < -10 || g.x < -30 || g.x > window.innerWidth + 30) g = grains[i] = nouveauGrain(false);
      var x = g.x + Math.sin(g.a) * g.oscille;
      var alpha = g.eclat * (0.5 + 0.5 * Math.sin(t / g.vitesseEclat + g.phase));
      var dx = x - lx, dy = g.y - ly;
      var d = Math.sqrt(dx * dx + dy * dy);
      var eclaire = d < PORTEE ? 1 - d / PORTEE : 0;
      alpha = Math.min(1, alpha * (1 + eclaire * 2.4));
      var rayon = g.r * (1 + eclaire * 0.5);
      if (g.paillette || eclaire > 0.35) {
        var halo = ctx.createRadialGradient(x, g.y, 0, x, g.y, rayon * 4);
        halo.addColorStop(0, 'rgba(255, 214, 130,' + (alpha * 0.45).toFixed(3) + ')');
        halo.addColorStop(1, 'rgba(255, 214, 130, 0)');
        ctx.fillStyle = halo;
        ctx.fillRect(x - rayon * 4, g.y - rayon * 4, rayon * 8, rayon * 8);
      }
      ctx.beginPath();
      ctx.fillStyle = 'rgba(250, 220, 145,' + alpha.toFixed(3) + ')';
      ctx.arc(x, g.y, rayon, 0, Math.PI * 2);
      ctx.fill();
    }
    if (!document.hidden) requestAnimationFrame(poussiere);
  }
  if (ctx && !CALME) {
    dimensionner();
    requestAnimationFrame(poussiere);
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden) { avant = 0; requestAnimationFrame(poussiere); }
    });
  }

  // ---------- des livres qui remuent ----------
  function visible(el) {
    var b = el.getBoundingClientRect();
    return b.bottom > 0 && b.top < window.innerHeight && b.width > 0;
  }
  function remuer() {
    setTimeout(remuer, 2600 + Math.random() * 3200);
    if (document.hidden || fiche.open || rayons.classList.contains('en-recherche')) return;
    var candidats = consultables.filter(visible);
    if (!candidats.length) return;
    var el = candidats[Math.floor(Math.random() * candidats.length)];
    if (el.matches(':hover') || el.classList.contains('sort')) return;
    el.classList.add('remue');
    setTimeout(function () { el.classList.remove('remue'); }, 2000);
  }
  if (!CALME) setTimeout(remuer, 1800);

  // ---------- fiche ----------
  var fiche = document.getElementById('fiche');
  var ficheTitre = document.getElementById('fiche-titre');
  var ficheContenu = document.getElementById('fiche-contenu');
  var ficheDuree = document.getElementById('fiche-duree');
  var ficheBonus = document.getElementById('fiche-bonus');
  var ficheBonusTexte = document.getElementById('fiche-bonus-texte');
  var boutonLu = document.getElementById('bouton-lu');
  var boutonAnnuler = document.getElementById('bouton-annuler');
  var boutonFermer = document.getElementById('bouton-fermer');
  var livreOuvert = null;

  function afficherEtat() {
    var livre = livreOuvert;
    var consultable = livre.etat === 'consultable';
    var lu = consultable && !!lus[livre.id];
    boutonLu.hidden = !consultable || lu;
    boutonAnnuler.hidden = !lu;
    ficheBonus.hidden = !lu;
    if (lu) remplir(ficheBonusTexte, livre.bonus);
  }

  function choisir(livre, el) {
    el.classList.remove('remue');
    el.classList.add('sort');
    setTimeout(function () { ouvrir(livre); }, CALME ? 0 : 230);
  }

  function ouvrir(livre) {
    livreOuvert = livre;
    ficheBonus.classList.remove('revele');
    remplir(ficheTitre, livre.titre);
    if (livre.etat === 'consultable') {
      remplir(ficheContenu, livre.contenu);
      ficheDuree.textContent = DUREES[livre.duree] || '';
      ficheDuree.hidden = false;
    } else {
      ficheContenu.textContent = MENTIONS[livre.etat] || '';
      ficheDuree.hidden = true;
    }
    afficherEtat();
    if (typeof fiche.showModal === 'function') fiche.showModal(); else fiche.setAttribute('open', '');
    boutonFermer.focus();
  }

  function fermer() {
    if (typeof fiche.close === 'function') fiche.close(); else fiche.removeAttribute('open');
  }

  function etinceler(depuis) {
    if (CALME) return;
    var boite = depuis.getBoundingClientRect();
    var cadre = depuis.parentNode.getBoundingClientRect();
    var cx = boite.left - cadre.left + boite.width / 2;
    var cy = boite.top - cadre.top + boite.height / 2;
    for (var i = 0; i < 16; i++) {
      var e = span('etincelle', depuis.parentNode);
      var angle = Math.random() * Math.PI * 2;
      var dist = 24 + Math.random() * 46;
      e.style.left = (cx - 3.5) + 'px';
      e.style.top = (cy - 3.5) + 'px';
      e.style.setProperty('--dx', (Math.cos(angle) * dist).toFixed(1) + 'px');
      e.style.setProperty('--dy', (Math.sin(angle) * dist - 12).toFixed(1) + 'px');
      e.style.animationDelay = (Math.random() * 120).toFixed(0) + 'ms';
      setTimeout(function (n) { return function () { n.remove(); }; }(e), 1200);
    }
  }

  boutonLu.addEventListener('click', function () {
    etinceler(boutonLu);
    lus[livreOuvert.id] = true; enregistrer(); marquer(livreOuvert.id);
    afficherEtat();
    ficheBonus.classList.add('revele');
    boutonAnnuler.focus();
  });
  boutonAnnuler.addEventListener('click', function () {
    delete lus[livreOuvert.id]; enregistrer(); marquer(livreOuvert.id);
    ficheBonus.classList.remove('revele');
    afficherEtat(); boutonLu.focus();
  });
  boutonFermer.addEventListener('click', fermer);
  fiche.addEventListener('click', function (e) { if (e.target === fiche) fermer(); });
  fiche.addEventListener('close', function () {
    var el = livreOuvert && dosParId[livreOuvert.id];
    if (el) { el.classList.remove('sort'); el.focus(); }
  });

  // ---------- recherche ----------
  var champ = document.getElementById('champ');
  var effacer = document.getElementById('effacer');
  var compteur = document.getElementById('compteur');

  function chercher() {
    var demande = mots(champ.value);
    effacer.hidden = champ.value === '';
    if (!demande.length) {
      rayons.classList.remove('en-recherche');
      Object.keys(dosParId).forEach(function (id) { dosParId[id].classList.remove('trouve'); });
      compteur.textContent = champ.value.trim() ? 'Ce mot est trop court ou trop courant pour la recherche.' : '';
      return [];
    }
    var trouves = [];
    Object.keys(dosParId).forEach(function (id) {
      var el = dosParId[id];
      var ok = demande.some(function (q) {
        return index[id].some(function (m) { return m.indexOf(q) === 0; });
      });
      el.classList.toggle('trouve', ok);
      if (ok) {
        el.classList.remove('remue');
        el.style.setProperty('--retard', (-(trouves.length * 0.53) % 3.4).toFixed(2) + 's');
        trouves.push(el);
      }
    });
    rayons.classList.add('en-recherche');
    compteur.textContent = trouves.length === 0
      ? 'Aucun livre ne contient ce mot. Essayez un autre mot, ou son début.'
      : trouves.length === 1 ? '1 livre trouvé.' : trouves.length + ' livres trouvés.';
    return trouves;
  }

  champ.addEventListener('input', chercher);
  champ.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') {
      var t = chercher();
      if (t.length) t[0].scrollIntoView({ behavior: CALME ? 'auto' : 'smooth', block: 'center' });
    }
    if (e.key === 'Escape') { champ.value = ''; chercher(); }
  });
  effacer.addEventListener('click', function () { champ.value = ''; chercher(); champ.focus(); });
})();
