// ─────────────────────────────────────────────────────────────────────
// Cascade de filtres partagée : niveau + compétence → société → aspect.
//
// Chargée par index.html (app.js) ET revision.html : les deux pages ont la
// même logique réactive de filtres. Ce code vivait dupliqué dans chaque page ;
// il vit désormais ici uniquement (même principe que questions-io.js pour
// le sérialiseur). L'application des filtres et le rendu des résultats
// restent propres à chaque page (tri et affichage différents).
//
// Ne dépend que du DOM (ids de <select> passés en paramètre) et de
// PERIODES_PAR_NIVEAU (contexte.js), passé en paramètre lui aussi.
// ─────────────────────────────────────────────────────────────────────

function fillSelect(id, vals, placeholder) {
  const el = document.getElementById(id);
  el.innerHTML = `<option value="">${placeholder}</option>`;
  vals.forEach(v => { const o = document.createElement('option'); o.value = v; o.textContent = v; el.appendChild(o); });
}

// Construit le libellé d'une combinaison de 2 sociétés. Aucun nom de société n'est codé
// en dur (générique, comme tout le reste du fichier) : on tente juste de repérer un motif
// "<partie commune> vers <année>" partagé par convention dans ce programme, pour fusionner
// la partie identique plutôt que de la répéter deux fois. Même société à 2 époques (ex.
// « Interpréter le changement ») → "Ethnonyme vers 1500 et 1745". Deux sociétés à la même
// époque (ex. « S'ouvrir à la diversité ») → "Ethnonyme1 et Ethnonyme2 vers 1500". Si le nom
// ne suit pas ce motif (autre programme, autre convention), repli sur "A et B".
function comboLabel(a, b) {
  const m = /^(.+?)\s+vers\s+(.+)$/;
  const ma = a.match(m), mb = b.match(m);
  if (ma && mb) {
    if (ma[1] === mb[1]) return `${ma[1]} vers ${ma[2]} et ${mb[2]}`;
    if (ma[2] === mb[2]) return `${ma[1]} et ${mb[1]} vers ${ma[2]}`;
  }
  return `${a} et ${b}`;
}

// Calcule les combinaisons de 2 sociétés qui apparaissent ENSEMBLE dans au moins une
// question de comparaison (q.periodes de longueur 2) parmi `allowedPeriodes` (le niveau
// courant, ou periodeOrder si aucun niveau choisi) — jamais une combinaison sans question
// réelle. `allowedPeriodes` fixe aussi l'ordre canonique d'affichage de la paire (cohérent
// quel que soit l'ordre saisi dans le formulaire de la question).
function computePeriodeCombos(questions, allowedPeriodes, predicate) {
  const allowedSet = new Set(allowedPeriodes);
  const seen = new Map();
  questions.forEach(q => {
    if (predicate && !predicate(q)) return;
    const per = q.periodes || [];
    if (per.length !== 2 || !allowedSet.has(per[0]) || !allowedSet.has(per[1])) return;
    const ids = allowedPeriodes.filter(p => per.includes(p));
    if (ids.length !== 2) return;
    const key = ids.join('|||');
    if (!seen.has(key)) seen.set(key, { ids, label: comboLabel(ids[0], ids[1]) });
  });
  return [...seen.values()].sort((a, b) => a.label.localeCompare(b.label, 'fr'));
}

// Peuple le <select> Société : sociétés simples et combinaisons de comparaison (voir
// computePeriodeCombos) toutes en options directes à plat, sans regroupement visuel
// (pas d'<optgroup> — celui-ci indenterait les combinaisons et afficherait un label
// « Comparaisons » non désiré). Valeur d'une combinaison : "combo:" + JSON de la paire
// (voir matchesPeriodeFilter) — un préfixe explicite, jamais ambigu avec un nom de
// société réel.
// Retourne uniquement les sociétés qui existent comme objet autonome (q.periodes de
// longueur 1) dans les questions correspondant au contexte courant.
function computeSimplePeriodes(questions, allowedPeriodes, predicate) {
  const present = new Set();
  questions.forEach(q => {
    if (predicate && !predicate(q)) return;
    const per = q.periodes || [];
    if (per.length === 1) present.add(per[0]);
  });
  return allowedPeriodes.filter(p => present.has(p));
}

// labeler est optionnel et ne modifie jamais les valeurs internes : il ne sert qu'au
// libellé visible. Signature : ({ kind, ids, value, defaultLabel }) => string.
function fillPeriodeSelect(id, periodes, combos, placeholder, labeler) {
  const el = document.getElementById(id);
  el.innerHTML = `<option value="">${placeholder}</option>`;
  const visibleValues = [];
  periodes.forEach(p => {
    const o = document.createElement('option');
    o.value = p;
    const meta = { kind: 'single', ids: [p], value: p, defaultLabel: p };
    const label = labeler ? labeler(meta) : p;
    if(label == null || label === false) return;
    o.textContent = label;
    el.appendChild(o);
    visibleValues.push(o.value);
  });
  combos.forEach(c => {
    const o = document.createElement('option');
    o.value = 'combo:' + JSON.stringify(c.ids);
    const meta = { kind: 'combo', ids: c.ids, value: o.value, defaultLabel: c.label };
    const label = labeler ? labeler(meta) : c.label;
    if(label == null || label === false) return;
    o.textContent = label;
    el.appendChild(o);
    visibleValues.push(o.value);
  });
  return visibleValues;
}

// Teste si une question correspond à la valeur courante du <select> Société — soit une
// combinaison "combo:[...]" (voir fillPeriodeSelect) : q.periodes doit être EXACTEMENT
// cette paire — soit une société simple : q.periodes doit être EXACTEMENT cette société
// seule (une seule entrée, celle-ci). Une question de comparaison impliquant cette société
// n'apparaît donc plus ici : elle n'est accessible que via sa combinaison dédiée, pour que
// les deux catégories (société simple / comparaison) restent des vues disjointes plutôt
// que redondantes.
function matchesPeriodeFilter(q, periodeValue) {
  if (!periodeValue) return true;
  const per = q.periodes || [];
  if (periodeValue.startsWith('combo:')) {
    let pair;
    try { pair = JSON.parse(periodeValue.slice(6)); } catch (e) { return false; }
    return per.length === pair.length && pair.every(p => per.includes(p));
  }
  if (per.length === 1 && per[0] === periodeValue) return true;

  // Compatibilité avec les anciennes questions GHEC3 saisies sous deux périodes
  // plutôt que sous leur contexte pédagogique unique (C2 ou C3).
  // Ces paires doivent rester exclues des filtres de société simple.
  if (Number(q.niveau) === 3 && per.length === 2) {
    const matchesPair = (a, b) => per.includes(a) && per.includes(b);
    const competence = q.competence;
    if (competence === "S'ouvrir à la diversité") {
      if (periodeValue === 'Les sociétés iroquoienne et inca vers 1500')
        return matchesPair('La société iroquoienne vers 1500', 'Incas vers 1500');
      if (periodeValue === 'Les sociétés iroquoienne et algonquienne vers 1500')
        return matchesPair('La société iroquoienne vers 1500', 'Algonquiens vers 1500');
    }
    if (competence === 'Interpréter le changement'
      && periodeValue === 'La société iroquoienne entre 1500 et 1745')
      return matchesPair('La société iroquoienne vers 1500', 'Iroquoiens vers 1745');
  }
  return false;
}

function fillAspectSelect(id, aspects, periodeOrder) {
  const el = document.getElementById(id);
  el.innerHTML = '<option value="">Tous</option>';
  periodeOrder.forEach(p => {
    const group = aspects.filter(a => a.periode === p);
    if(!group.length) return;
    const og = document.createElement('optgroup');
    og.label = p;
    group.forEach(a => {
      const o = document.createElement('option');
      o.value = a.aspect; o.textContent = a.aspect;
      og.appendChild(o);
    });
    el.appendChild(og);
  });
}

// Reconstruit le <select> Période selon le niveau choisi (en conservant la
// période courante si elle reste valide), puis le <select> Aspect en cascade.
// ids = { niveau, periode, aspect } (ids des <select> correspondants).
// `questions` = QUESTIONS (ou équivalent) — sert à calculer les combinaisons de
// comparaison disponibles pour ce niveau (voir computePeriodeCombos).
function cascadeNiveauChange(ids, aspects, periodeOrder, PERIODES_PAR_NIVEAU, questions, labeler, competenceResolver) {
  const niveau = document.getElementById(ids.niveau).value;
  const allowedPeriodes = niveau ? PERIODES_PAR_NIVEAU[niveau] : periodeOrder;

  let competence = '';
  if(ids.competence) {
    const compEl = document.getElementById(ids.competence);
    const candidate = compEl ? compEl.value : '';
    if(candidate) {
      const exists = questions.some(q =>
        (!niveau || String(q.niveau) === String(niveau))
        && (competenceResolver ? competenceResolver(q) : q.competence) === candidate
      );
      if(exists) competence = candidate;
    }
  }

  const predicate = q =>
    (!niveau || String(q.niveau) === String(niveau))
    && (!competence || (competenceResolver ? competenceResolver(q) : q.competence) === competence);

  const simplePeriodes = computeSimplePeriodes(questions, allowedPeriodes, predicate);
  const combos = computePeriodeCombos(questions, allowedPeriodes, predicate);

  const periodeEl = document.getElementById(ids.periode);
  const currentPeriode = periodeEl.value;
  const visibleValues = fillPeriodeSelect(ids.periode, simplePeriodes, combos, 'Toutes', labeler);
  const validValues = new Set(visibleValues);
  periodeEl.value = validValues.has(currentPeriode) ? currentPeriode : '';

  cascadePeriodeChange(ids, aspects, periodeOrder, PERIODES_PAR_NIVEAU, questions);
}

function cascadeCompetenceChange(ids, aspects, periodeOrder, PERIODES_PAR_NIVEAU, questions, labeler, competenceResolver) {
  cascadeNiveauChange(ids, aspects, periodeOrder, PERIODES_PAR_NIVEAU, questions, labeler, competenceResolver);
}

// Reconstruit le <select> Aspect selon le niveau + la société (simple ou combinaison)
// choisie. Pour une combinaison, l'aspect peut appartenir à l'une ou l'autre des 2
// sociétés (une question de comparaison peut être classée sous l'aspect de n'importe
// laquelle des deux).
function cascadePeriodeChange(ids, aspects, periodeOrder, PERIODES_PAR_NIVEAU, questions) {
  const niveau  = document.getElementById(ids.niveau).value;
  const periode = document.getElementById(ids.periode).value;
  const allowedPeriodes = niveau ? PERIODES_PAR_NIVEAU[niveau] : periodeOrder;
  let filteredAspects;
  if (periode.startsWith('combo:')) {
    let pair = [];
    try { pair = JSON.parse(periode.slice(6)); } catch (e) {}
    filteredAspects = aspects.filter(a => pair.includes(a.periode));
  } else if (periode) {
    filteredAspects = aspects.filter(a => a.periode === periode);
  } else {
    filteredAspects = aspects.filter(a => allowedPeriodes.includes(a.periode));
  }
  fillAspectSelect(ids.aspect, filteredAspects, periodeOrder);
  document.getElementById(ids.aspect).value = '';
}
