/* ═══════════════════════════════════════════════════════
   Moteur de compétences
   Le recruteur choisit un besoin ou des compétences : la page
   affiche les tâches réellement réalisées qui les mobilisent.
═══════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var data = window.PORTFOLIO;
  var root = document.getElementById('moteur');
  if (!data || !root) return;

  var COMP = {};
  data.competences.forEach(function (c) { COMP[c.id] = c; });
  var MOIS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
  var ANNEES = [
    { id: 'BUT1', nom: 'BUT 1' }, { id: 'BUT2', nom: 'BUT 2' },
    { id: 'BUT3', nom: 'BUT 3' }, { id: 'Pro', nom: 'Entreprise' }
  ];
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var state = { sel: [], mode: 'any', q: '', besoin: null };

  var $ = function (s) { return root.querySelector(s); };
  var el = {
    besoins: $('.m-besoins'),
    fibres: $('.m-fibres'),
    mode: $('.m-mode'),
    search: $('.m-search'),
    reset: $('.m-reset'),
    share: $('.m-share'),
    nb: $('.m-nb'),
    nbCtx: $('.m-nb-ctx'),
    nbEnt: $('.m-nb-ent'),
    titre: $('.m-titre'),
    bars: $('.m-bars'),
    annees: $('.m-annees'),
    liste: $('.m-liste'),
    vide: $('.m-vide'),
    live: $('.m-live'),
    theorie: $('.m-theorie'),
    theorieListe: $('.m-theorie-liste'),
    theorieNb: $('.m-theorie-nb')
  };
  var THEORIE = data.theorie || [];
  THEORIE.forEach(function (c) {
    c._txt = norm([c.t, c.ctx, c.notions.join(' '), c.pratique || ''].join(' '));
  });

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }
  function norm(s) {
    return String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  }
  function fmtDate(t) {
    if (t.periode) return t.periode;
    var p = t.date.split('-');
    return MOIS[parseInt(p[1], 10) - 1] + ' ' + p[0];
  }

  /* ─── Préparation : texte indexé pour la recherche ─── */
  data.taches.forEach(function (t, i) {
    t._i = i;
    t._txt = norm([t.t, t.d, t.res || '', t.ctx, t.outils.join(' '),
      t.sk.map(function (s) { return COMP[s].nom; }).join(' ')].join(' '));
  });

  function countFor(id) {
    return data.taches.filter(function (t) { return t.sk.indexOf(id) !== -1; }).length;
  }

  /* ─── Rendu des commandes ─── */
  el.besoins.innerHTML = data.besoins.map(function (b) {
    var sw = b.sk.map(function (s) {
      return '<i style="--c:' + COMP[s].couleur + '"></i>';
    }).join('');
    return '<button type="button" class="m-besoin" data-besoin="' + b.id + '" aria-pressed="false">' +
      '<span class="m-besoin-nom">' + esc(b.nom) + '</span>' +
      '<span class="m-besoin-sw" aria-hidden="true">' + sw + '</span></button>';
  }).join('');

  el.fibres.innerHTML = data.competences.map(function (c, i) {
    return '<button type="button" class="m-fibre' + (c.id === 'supervision' ? ' is-light' : '') + '" data-sk="' + c.id +
      '" aria-pressed="false" style="--c:' + c.couleur + '">' +
      '<span class="m-fibre-gaine" aria-hidden="true"></span>' +
      '<span class="m-fibre-num" aria-hidden="true">' + (i + 1 < 10 ? '0' : '') + (i + 1) + '</span>' +
      '<span class="m-fibre-nom">' + esc(c.nom) + '</span>' +
      '<span class="m-fibre-desc">' + esc(c.desc) + '</span>' +
      '<span class="m-fibre-nb">' + countFor(c.id) + ' tâches</span></button>';
  }).join('');

  /* ─── Filtrage ─── */
  function resultats() {
    var q = norm(state.q.trim());
    var mots = q ? q.split(/\s+/) : [];
    return data.taches.map(function (t) {
      var score = state.sel.filter(function (s) { return t.sk.indexOf(s) !== -1; }).length;
      return { t: t, score: score };
    }).filter(function (r) {
      if (state.sel.length) {
        if (state.mode === 'all' && r.score < state.sel.length) return false;
        if (state.mode === 'any' && r.score === 0) return false;
      }
      return mots.every(function (m) { return r.t._txt.indexOf(m) !== -1; });
    }).sort(function (a, b) {
      return (b.score - a.score) || (b.t.date < a.t.date ? -1 : b.t.date > a.t.date ? 1 : 0) || (a.t._i - b.t._i);
    });
  }

  /* ─── Compteurs animés ─── */
  function countTo(node, n) {
    var from = parseInt(node.textContent, 10) || 0;
    if (reduceMotion || from === n) { node.textContent = n; return; }
    var start = null, dur = 450;
    function step(ts) {
      if (!start) start = ts;
      var k = Math.min(1, (ts - start) / dur);
      k = 1 - Math.pow(1 - k, 3);
      node.textContent = Math.round(from + (n - from) * k);
      if (k < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  /* ─── Synthèse ─── */
  function renderSynthese(res) {
    var taches = res.map(function (r) { return r.t; });
    var ctx = {};
    taches.forEach(function (t) { ctx[t.ctx.split(' · ')[0]] = 1; });
    countTo(el.nb, taches.length);
    countTo(el.nbCtx, Object.keys(ctx).length);
    countTo(el.nbEnt, taches.filter(function (t) { return t.an === 'Pro'; }).length);

    if (!state.sel.length && !state.q) {
      el.titre.textContent = 'Toutes les tâches, de la plus récente à la plus ancienne';
    } else if (state.besoin) {
      var b = data.besoins.filter(function (x) { return x.id === state.besoin; })[0];
      el.titre.textContent = 'Pour « ' + b.nom + ' »';
    } else if (state.sel.length) {
      el.titre.textContent = state.sel.map(function (s) { return COMP[s].nom; }).join(state.mode === 'all' ? ' + ' : ' · ');
    } else {
      el.titre.textContent = 'Recherche : « ' + state.q.trim() + ' »';
    }

    /* Barres par compétence : celles choisies, sinon toutes */
    var ids = state.sel.length ? state.sel.slice() : data.competences.map(function (c) { return c.id; });
    var counts = ids.map(function (id) {
      return { id: id, n: taches.filter(function (t) { return t.sk.indexOf(id) !== -1; }).length };
    });
    if (!state.sel.length) counts.sort(function (a, b) { return b.n - a.n; });
    var max = Math.max.apply(null, counts.map(function (c) { return c.n; }).concat([1]));
    el.bars.classList.remove('is-on');
    el.annees.classList.remove('is-on');
    el.bars.innerHTML = counts.map(function (c) {
      var comp = COMP[c.id];
      return '<li class="' + (c.id === 'supervision' ? 'is-light' : '') + '" style="--c:' + comp.couleur + ';--w:' + (c.n / max * 100).toFixed(1) + '%">' +
        '<span class="m-bar-nom">' + esc(comp.court) + '</span>' +
        '<span class="m-bar-piste"><span class="m-bar"></span></span>' +
        '<span class="m-bar-n">' + c.n + '</span></li>';
    }).join('');

    /* Répartition dans le temps */
    var maxA = 1;
    var parAn = ANNEES.map(function (a) {
      var n = taches.filter(function (t) { return t.an === a.id; }).length;
      if (n > maxA) maxA = n;
      return { a: a, n: n };
    });
    el.annees.innerHTML = parAn.map(function (x) {
      return '<li style="--h:' + (x.n / maxA * 100).toFixed(1) + '%"><span class="m-an-col"><span class="m-an-bar"></span></span>' +
        '<span class="m-an-n">' + x.n + '</span><span class="m-an-nom">' + x.a.nom + '</span></li>';
    }).join('');
    void el.bars.offsetWidth;
    el.bars.classList.add('is-on');
    el.annees.classList.add('is-on');
  }

  /* ─── Liste des tâches ─── */
  function renderListe(res) {
    el.vide.hidden = res.length > 0;
    el.liste.innerHTML = res.map(function (r, i) {
      var t = r.t;
      var fibres = t.sk.map(function (s) {
        var c = COMP[s];
        var on = state.sel.indexOf(s) !== -1;
        return '<li class="' + (on ? 'is-on' : '') + (s === 'supervision' ? ' is-light' : '') + '" style="--c:' + c.couleur + '">' + esc(c.court) + '</li>';
      }).join('');
      var match = state.sel.length > 1
        ? '<span class="tache-match">' + r.score + ' / ' + state.sel.length + ' compétences</span>' : '';
      return '<article class="tache" style="--i:' + Math.min(i, 14) + '">' +
        '<div class="tache-meta">' +
          '<span class="tache-date">' + esc(fmtDate(t)) + '</span>' +
          '<span class="tache-ctx">' + esc(t.ctx) + '</span>' +
          '<span class="tache-type">' + esc(t.type) + ' · ' + esc(t.equipe) + '</span>' +
          match +
        '</div>' +
        '<div class="tache-corps">' +
          '<h3>' + esc(t.t) + '</h3>' +
          '<p>' + esc(t.d) + '</p>' +
          (t.res ? '<p class="tache-res"><span>Résultat</span>' + esc(t.res) + '</p>' : '') +
          '<p class="tache-outils">' + t.outils.map(esc).join('<span aria-hidden="true"> / </span>') + '</p>' +
        '</div>' +
        '<div class="tache-cote">' +
          '<ul class="tache-fibres" aria-label="Compétences mobilisées">' + fibres + '</ul>' +
          (t.lien ? '<a class="tache-lien" href="' + esc(t.lien) + '">' + (t.type === 'Entreprise' ? 'Voir l\'expérience' : 'Voir le projet') + ' <span aria-hidden="true">→</span></a>' : '') +
        '</div>' +
      '</article>';
    }).join('');
    if (!reduceMotion) {
      el.liste.classList.remove('is-anim');
      void el.liste.offsetWidth;
      el.liste.classList.add('is-anim');
    }
  }

  /* ─── Socle théorique (cours) ─── */
  function renderTheorie() {
    if (!el.theorie) return;
    var q = norm(state.q.trim());
    var mots = q ? q.split(/\s+/) : [];
    var liste = THEORIE.filter(function (c) {
      if (state.sel.length && !c.sk.some(function (s) { return state.sel.indexOf(s) !== -1; })) return false;
      return mots.every(function (m) { return c._txt.indexOf(m) !== -1; });
    });
    el.theorie.hidden = liste.length === 0;
    if (el.theorieNb) el.theorieNb.textContent = liste.length + (liste.length > 1 ? ' notions de cours' : ' notion de cours');
    el.theorieListe.innerHTML = liste.map(function (c) {
      var fibres = c.sk.map(function (s) {
        return '<i style="--c:' + COMP[s].couleur + '" title="' + esc(COMP[s].nom) + '"></i>';
      }).join('');
      return '<article class="cours">' +
        '<div class="cours-tete"><span class="cours-ctx">' + esc(c.ctx) + '</span><span class="cours-sw" aria-hidden="true">' + fibres + '</span></div>' +
        '<h4>' + esc(c.t) + '</h4>' +
        '<ul>' + c.notions.map(function (n) { return '<li>' + esc(n) + '</li>'; }).join('') + '</ul>' +
        (c.pratique ? '<p class="cours-pratique"><span>Mis en pratique</span>' + esc(c.pratique) + '</p>' : '') +
      '</article>';
    }).join('');
  }

  /* ─── Mise à jour générale ─── */
  function syncBoutons() {
    root.querySelectorAll('.m-fibre').forEach(function (b) {
      var on = state.sel.indexOf(b.dataset.sk) !== -1;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    root.querySelectorAll('.m-besoin').forEach(function (b) {
      var on = b.dataset.besoin === state.besoin;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    root.querySelectorAll('.m-mode button').forEach(function (b) {
      var on = b.dataset.mode === state.mode;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    el.mode.classList.toggle('is-off', state.sel.length < 2);
    el.reset.hidden = !state.sel.length && !state.q;
    if (el.search.value !== state.q) el.search.value = state.q;
  }

  function hash() {
    var parts = [];
    if (state.besoin) parts.push('besoin=' + state.besoin);
    else if (state.sel.length) parts.push('c=' + state.sel.join(','));
    if (state.mode === 'all' && state.sel.length > 1) parts.push('m=toutes');
    if (state.q.trim()) parts.push('q=' + encodeURIComponent(state.q.trim()));
    return parts.length ? '#' + parts.join('&') : '';
  }

  function update(opts) {
    syncBoutons();
    var res = resultats();
    renderSynthese(res);
    renderTheorie();
    renderListe(res);
    el.live.textContent = res.length + (res.length > 1 ? ' tâches affichées' : ' tâche affichée');
    if (!(opts && opts.noHash) && history.replaceState) {
      history.replaceState(null, '', location.pathname + location.search + hash());
    }
  }

  function lireHash() {
    var h = location.hash.replace(/^#/, '');
    state.sel = []; state.besoin = null; state.mode = 'any'; state.q = '';
    h.split('&').forEach(function (p) {
      var kv = p.split('=');
      var v = decodeURIComponent(kv[1] || '');
      if (kv[0] === 'c') state.sel = v.split(',').filter(function (s) { return COMP[s]; });
      if (kv[0] === 'besoin') {
        var b = data.besoins.filter(function (x) { return x.id === v; })[0];
        if (b) { state.besoin = b.id; state.sel = b.sk.slice(); }
      }
      if (kv[0] === 'm' && v === 'toutes') state.mode = 'all';
      if (kv[0] === 'q') state.q = v;
    });
  }

  /* ─── Événements ─── */
  el.fibres.addEventListener('click', function (e) {
    var b = e.target.closest('.m-fibre');
    if (!b) return;
    var id = b.dataset.sk, i = state.sel.indexOf(id);
    if (i === -1) state.sel.push(id); else state.sel.splice(i, 1);
    state.besoin = null;
    update();
  });
  el.besoins.addEventListener('click', function (e) {
    var b = e.target.closest('.m-besoin');
    if (!b) return;
    var besoin = data.besoins.filter(function (x) { return x.id === b.dataset.besoin; })[0];
    if (state.besoin === besoin.id) { state.besoin = null; state.sel = []; }
    else { state.besoin = besoin.id; state.sel = besoin.sk.slice(); state.mode = 'any'; }
    update();
  });
  el.mode.addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b) return;
    state.mode = b.dataset.mode;
    update();
  });
  var tSearch;
  el.search.addEventListener('input', function () {
    clearTimeout(tSearch);
    tSearch = setTimeout(function () { state.q = el.search.value; update(); }, 160);
  });
  el.reset.addEventListener('click', function () {
    state.sel = []; state.besoin = null; state.q = ''; state.mode = 'any';
    update();
  });
  el.share.addEventListener('click', function () {
    var url = location.href.split('#')[0] + hash();
    var done = function () {
      el.share.classList.add('is-ok');
      el.share.querySelector('span').textContent = 'Lien copié';
      setTimeout(function () {
        el.share.classList.remove('is-ok');
        el.share.querySelector('span').textContent = 'Copier le lien de cette sélection';
      }, 1800);
    };
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(url).then(done, function () { window.prompt('Lien à copier :', url); });
    else window.prompt('Lien à copier :', url);
  });
  window.addEventListener('hashchange', function () { lireHash(); update({ noHash: true }); });

  lireHash();
  update({ noHash: true });
})();
