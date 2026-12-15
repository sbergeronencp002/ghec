# Instructions projet — GHEC · CSSBF

## Origine

Ce dépôt est un fork structurel du dépôt `hqccssbf` (banque de questions Histoire du
Québec et du Canada) pour le programme **GHEC** (Géographie, histoire et éducation à
la citoyenneté). Toute l'architecture technique est identique et générique — filtres,
panier, DOCX, admin, révision, générateur d'examens — **rien n'est codé en dur pour un
programme précis** dans ces pages. Les trois fichiers réellement spécifiques au contenu
pédagogique (`oi-config.js`, `competences.js`, `contexte.js`) sont gérés via la section
« ⚙️ Configuration du programme » d'`admin.html`, sans toucher au code.

**Terminologie** : le champ que HQC appelait « période » s'appelle **« Société »** dans
toute la présentation GHEC (labels, filtres, messages). `PERIODES_PAR_NIVEAU`/
`ASPECTS_PAR_PERIODE` gardent leur nom de code (aucun renommage) — seule la présentation
change. Ne jamais réintroduire le mot « Période » dans un label utilisateur sans
consulter l'enseignant d'abord.

**Une question peut avoir 1 ou 2 sociétés** (`q.periodes`, **tableau**, jamais une
chaîne seule — contrairement à hqccssbf où `periode` était singulier). 1 société pour
une question « simple » (ex. compétence « Lire l'organisation du territoire ») ; 2 pour
une question de comparaison (ex. « Interpréter le changement » : même société à deux
époques ; « S'ouvrir à la diversité » : deux sociétés différentes à la même époque).
Le filtre Société d'index.html/revision.html reste un `<select>` à choix unique, mais
depuis le 2026-08-18 sa liste d'options combine deux catégories DISJOINTES (voir
`filters.js` — `computePeriodeCombos`/`comboLabel`/`fillPeriodeSelect`/`matchesPeriodeFilter`,
partagé par les deux pages) : les sociétés simples — sélectionner une société simple affiche
UNIQUEMENT les questions à une seule société, celle-ci (`q.periodes` égal exactement
`[société]`) — PLUS une option par paire de sociétés qui apparaît réellement ensemble dans
au moins une question (jamais une paire théorique sans question) — sélectionner une
combinaison affiche UNIQUEMENT les questions de comparaison entre CES deux sociétés
précises (`q.periodes` égal exactement à la paire). Depuis le 2026-08-19 ces combinaisons
sont des `<option>` à plat, au même niveau que les sociétés simples (pas d'`<optgroup>` —
voir Cache-bust actuel), avec un libellé fusionné généré par `comboLabel` : repère le motif
« <partie commune> vers <année> » (générique, aucun nom codé en dur) pour fusionner la
partie identique — même société à 2 époques → « Ethnonyme vers 1500 et 1745 », 2 sociétés à
la même époque → « Ethnonyme1 et Ethnonyme2 vers 1500 » — avec repli sur « A et B » si le nom
ne suit pas ce motif. Une question de comparaison n'apparaît donc plus sous ses sociétés
individuelles dans ce filtre (ancien comportement `.includes()`, corrigé le 2026-08-18 — une
société simple montrait aussi les comparaisons qui l'impliquaient, redondant avec la nouvelle
combinaison dédiée) : elle n'est accessible que via sa combinaison. Le filtre Aspect, lui,
continue d'utiliser `.includes()` sur `q.aspects` sans cette restriction — pas concerné par
ce changement.
`examen.html` n'a pas cette liste combinée : son sélecteur Société sert à choisir LA
société pour laquelle générer un examen, un usage différent d'un filtre de navigation —
resté un simple choix unique de société parmi `PERIODES_PAR_NIVEAU`. Ne jamais
réintroduire un champ `periode` singulier
— toute la chaîne (admin.html, app.js, revision.html, documents.html, examen.html/
examen-gen.js, worker/index.js, tools/apply-mutation.mjs, tools/validate-questions.mjs,
questions-io.js) a été adaptée pour lire/écrire `periodes` (tableau).

**Trois dimensions de classement indépendantes par question** : **OI** (opération
intellectuelle — 8 choix, détermine réglette/couleur/réponse par défaut, voir
`oi-config.js`), **Compétence** (3 choix, simple étiquette de filtrage sans réglette ni
couleur, voir `competences.js`), et **Société(s)** (1 ou 2, voir ci-dessus) — trois
champs séparés dans le formulaire (`q-oi`, `q-competence`, cases à cocher
`.q-periode-cb`), filtrés indépendamment sur le site public et dans revision.html, dans
l'ordre Niveau → Compétence → Société → Aspect → OI. Ne jamais fusionner ces dimensions
ni supposer qu'elles se correspondent un-à-un.

## Règles de workflow — autorisation permanente

- **Merger** vers `main` sans demander confirmation, dès que des changements sont prêts.
- **Réparer** tout problème fonctionnel sans attendre confirmation.

---

## Règle absolue — ne jamais toucher questions.js via git

`questions.js` (et `questions-index.js`) sont gérés **exclusivement** par `admin.html`
(et `documents.html`) qui publient directement sur `main` via l'API GitHub Contents. Ne
jamais modifier ces fichiers via un commit git — les publications admin lisent l'état
courant avant d'écrire ; un commit git parallèle contourne cette logique (pas de
sauvegarde automatique, pas de régénération de l'index, pas de détection de conflit) et
peut être silencieusement écrasé par la publication suivante, ou l'inverse.

Mes commits git ne doivent contenir que des fichiers de code : `app.js`, `style.css`,
`admin.html`, `index.html`, `documents.html`, `revision.html`, `examen.html`,
`examen-gen.js`, `docx-examen.js`, `oi-config.js`, `competences.js`, `reglettes.js`,
`contexte.js`, `GUIDE-TECHNIQUE.md`, etc. — jamais `questions.js` ni `questions-index.js`.

**Même règle pour `oi-config.js`, `competences.js` et `contexte.js`** une fois que la
section Configuration d'admin.html a commencé à les gérer (elle écrit directement sur
GitHub, comme pour les questions) : à partir de ce moment-là, les éditer à la main dans
un commit git risquerait le même genre d'écrasement silencieux.

---

## État actuel : GHEC 3 en saisie active

`oi-config.js` (8 OI), `competences.js` (3 compétences), `contexte.js` (niveau 3 : 4
sociétés — Iroquoiens vers 1500, Algonquiens vers 1500, Incas vers 1500, Iroquoiens vers
1745 — 10 aspects communs à toutes ; renommées le 2026-08-19 pour retirer le préfixe « Les »
redondant avec l'affichage, voir section Cache-bust actuel) sont configurés. `questions.js` est en
saisie active par l'enseignant depuis admin.html (plus de 100 questions au 2026-08-17,
en croissance continue) — vérifier `tools/validate-questions.mjs` pour le compte à jour
plutôt que de se fier à ce nombre. Les niveaux 4/5/6 restent à ajouter (mêmes
compétences/OI, nouvelles sociétés propres à chaque niveau) via la section Configuration.

⚠️ Le 17 août 2026, une remise à zéro complète a eu lieu (doublons + questions hors PDA) :
`questions.js`/`questions-index.js` vidés, toutes les images et tous les backups
supprimés — voir l'historique de conversation si le contexte de cet événement est utile.
La numérotation Q# n'a jamais été réutilisée depuis (voir section suivante).

### Numérotation des questions (Q#)

Les identifiants sont **permanents**, pas positionnels : supprimer Qn ne renumérote
jamais les autres questions, et le prochain id publié est toujours `max(ids existants) +
1` (jamais un id réutilisé, même après suppression — un trou dans la séquence est normal
et volontaire, ça évite qu'un id déjà cité ailleurs — réglette, examen généré, notes de
correction — se retrouve réattribué à une autre question).

---

## Architecture

Site statique GitHub Pages — aucun backend. Tout tourne dans le navigateur.

### Fichiers clés

| Fichier | Rôle |
|---------|------|
| `index.html` | Site public (cascade Niveau → Compétence → Société → Aspect → OI avec compteurs, fil d’Ariane du contexte, modal Continuum, cartes, panier, prévisualisation, génération DOCX) |
| `admin.html` | Interface de saisie/modification des questions **+ section Configuration** (OI, compétences, niveaux/sociétés/aspects) — pousse via GitHub Contents API |
| `documents.html` | Gestion Documents & Images — galerie de toutes les images, vue par question, images non utilisées. Renomme/remplace/supprime des images et édite les sous-titres directement via l'API GitHub (token partagé avec admin.html). Filtres Recherche / OI / **Niveau** (voir « Niveau des images » plus bas) |
| `revision.html` | Révision par cartes — parcourt les questions une à la fois, navigation clavier/tactile, tout affiché sur une carte (énoncé, documents, réglette, réponse, guide). Édition inline du guide/énoncé/documents texte via l'API GitHub |
| `examen.html` | Générateur d'examens — sélection automatique par aspect/OI/budget de points, remplacement manuel, génération de 3 DOCX (questionnaire, dossier documentaire, guide). Lecture seule sur `questions.js`. Les tables de réglages fines (cibles par OI, scénarios par période — voir `examen-gen.js`) sont **vides par défaut** : le générateur utilise l'algorithme générique (variété + budget) tant qu'aucun réglage n'est ajouté |
| `examen-gen.js` | Algorithme pur de sélection (exact-cover des aspects + budget de points + quota OI) et de renumérotation des documents. Aucune dépendance au DOM — testable via node |
| `docx-examen.js` | Génération des 3 DOCX d'examen.html |
| `app.js` | Toute la logique du site public (rendu, filtres, panier, DOCX) |
| `questions.js` | Données : `REGLETTES`, `IMAGE_DB`, `QUESTIONS` — généré et écrit par admin, **vide au départ** (aucune question saisie) |
| `reglettes.js` | Préréglages de réglettes par OI (`REGLETTES_PRESET`), **vide au départ** — gérable à la main dans admin.html en attendant une éventuelle UI dédiée |
| `contexte.js` | `PERIODES_PAR_NIVEAU` (niveau → sociétés), `ASPECTS_PAR_PERIODE` (société → aspects) — géré via la section Configuration d'admin.html. Niveau 3 configuré ; 4/5/6 à venir |
| `oi-config.js` | Source unique des OI : `OI_CONFIG` (couleur, sous-tags, auto-réponse) + `OI_LIST` (ordre du menu, 8 OI) — géré via la section Configuration d'admin.html |
| `competences.js` | `COMPETENCE_LIST` — dimension de classement **indépendante de l'OI** (3 compétences), simple liste sans couleur/réglette associée. Géré via la section Configuration d'admin.html |
| `questions-io.js` | Sérialiseur partagé : `serializeValue`, `ensureImageDbComplete`, `generateQuestionsJs`, `generateIndexJs`. Chargé par admin.html ET documents.html |
| `questions-index.js` | Index allégé (champs grille seulement) chargé par index.html au démarrage. Régénéré automatiquement par admin.html à chaque publication |
| `filters.js` | Cascade de filtres partagée niveau + compétence → société → aspect — générique pour les valeurs internes; les pages peuvent fournir un libellé d’affichage sans modifier les données |
| `tools/validate-questions.mjs` | Validateur de données : vérifie `questions.js` contre `oi-config.js`, `competences.js`, `contexte.js` et les fichiers `images/`. Lancé en hook SessionStart |
| `tools/smoke-test.mjs` | Tests de fumée (fonctions de rendu critiques d'app.js, entrées adverses) |
| `tools/check-escaping.mjs` | Scanner anti-XSS (concaténations HTML non échappées) |
| `tools/check-all.mjs` | Lance les 3 vérifications ci-dessus — c'est celle-ci qui tourne en hook SessionStart |
| `worker/index.js` | Worker Cloudflare (`/publish` questions, `/upload-image` images) — voie de publication rapide et de contournement réseau depuis admin.html, déployé et actif. Contient sa propre copie du sérialiseur (**doit rester identique** à `questions-io.js`) |
| `tools/apply-mutation.mjs` | Fallback GitHub Actions (`repository_dispatch`) quand le Worker est inaccessible — même sérialiseur, même protection `editingId !== question.id` |
| `sw.js` | Service worker : réseau-first pour les données/pages d'édition, stale-while-revalidate pour les images |
| `style.css` | Styles du site public. 8 couleurs prédéfinies `--c-slot1` à `--c-slot8` (+ `-bg`) — la section Configuration d'admin.html en assigne une par OI |
| `backups/` | Backups auto avant chaque publication (admin) |

---

### Cache-bust actuel

`main.html` charge `app.js?v=76`, `style.css?v=41`, `filters.js?v=7`, `oi-config.js?v=1`.
`examen.html` charge `examen-gen.js?v=3`.
`sw.js` : `CACHE = 'ghec-v38'` (bump 2026-08-12 : ajout de `competences.js` à
`NETWORK_FIRST_PRECACHE`, absent depuis la mise en place de la section Configuration —
il restait donc en cache-first indéfiniment après une publication Configuration ; puis
bump suivant pour la justification des énoncés dans le cahier DOCX, voir plus bas ; puis
bump 2026-08-14 pour le remplacement du brun (`--c-slot8`) par un prune/bourgogne dans
`style.css` ; puis bump 2026-08-18 (revue de code complète) : `oi-config.js` déplacé de
`PRECACHE` vers `NETWORK_FIRST_PRECACHE` (même trou de fraîcheur que `competences.js`
avait en 2026-08-12, jamais corrigé pour `oi-config.js`) ; `app.js` (échappements
manquants, `titreWeb` incohérent, tri numérique des niveaux, nettoyage de code mort) et
`style.css` (focus clavier visible sur les filtres, `prefers-reduced-motion`) modifiés ;
`examen-gen.js` bumpé séparément (`?v=3`, pas dans le service worker) pour le correctif
du piège `EX_OI_FIXED_TARGET`/`exFixedTargetLevels` et le message d'erreur d'aspect sans
candidat ; puis bump suivant (`app.js?v=57`, `filters.js?v=2`, `CACHE='ghec-v7'`) pour le
filtre Société à combinaisons de comparaison (voir section suivante) ; puis bump
2026-08-19 (`filters.js?v=3`→`4`, `CACHE='ghec-v8'`→`'ghec-v9'`) pour deux correctifs sur
ce même filtre : sélectionner une société simple exclut désormais strictement les
questions de comparaison (`matchesPeriodeFilter` exigeait auparavant seulement que la
société soit présente via `.includes()`, comme pour Aspect — corrigé en
`per.length === 1 && per[0] === periodeValue`), et les combinaisons de comparaison sont
maintenant des `<option>` à plat dans le `<select>` Société plutôt que regroupées dans un
`<optgroup label="Comparaisons">` (celui-ci indentait visuellement ces options) ; puis bump
suivant le même jour (`filters.js?v=4`→`5`, `CACHE='ghec-v9'`→`'ghec-v10'`) pour le libellé
fusionné des combinaisons (`comboLabel`, voir section précédente) suite au renommage des 4
sociétés du niveau 3 (retrait du préfixe « Les » redondant — « Les Iroquoiens vers 1500 »
→ « Iroquoiens vers 1500 », etc. — publié directement dans `contexte.js`/`questions.js`/
`questions-index.js` via l'API GitHub, comme pour toute donnée, jamais par git).
Puis bump 2026-10-02 (`style.css?v=33`→`34`, `CACHE='ghec-v10'`→`'ghec-v11'`) pour l’ajout des quatre liens PDA (3e à 6e) dans l’en-tête public.
Puis bump 2026-10-02 (`app.js?v=57`→`58`, `CACHE='ghec-v11'`→`'ghec-v12'`) pour afficher les compétences sous la forme C1/C2/C3 dans les interfaces, sans modifier les valeurs internes des questions.
Puis bump 2026-10-02 (`app.js?v=58`→`59`, `CACHE='ghec-v12'`→`'ghec-v13'`) pour conserver l’ordre hiérarchique des compétences C1 → C2 → C3 dans les filtres et tableaux.
Puis bump 2026-10-02 (`app.js?v=59`→`60`, `filters.js?v=5`→`6`, `CACHE='ghec-v13'`→`'ghec-v14'`) pour rendre le filtre Sociétés dépendant du niveau + de la compétence et afficher les libellés GHEC3 courts sans migrer les valeurs internes.
Pour GHEC3, `app.js` et `revision.html` calculent aussi une `competenceEffective(q)` à partir de `q.periodes` : sociétés simples vers 1500 → C1; Iroquoiens 1745 / paire 1500-1745 → C2; paires Iroquoiens-Algonquiens ou Iroquoiens-Incas → C3. Cela corrige l’affichage et le filtrage de questions historiques dont le champ `competence` stocké ne suivait pas encore ce découpage, sans réécrire `questions.js`.
Puis bump 2026-10-02 (`app.js?v=60`→`61`, `style.css?v=34`→`35`, `CACHE='ghec-v14'`→`'ghec-v15'`) pour les cinq améliorations de Main : cascade complète Niveau → Compétence → Société → Aspect → OI, compteurs dans les menus, fil d’Ariane du contexte, bouton « Voir toutes les questions de ce contexte » et modal Continuum GHEC3 à GHEC6.

⚠️ **Incrémenter le `?v=N` d'`app.js` à chaque modification de son contenu** — sinon un
visiteur dont le service worker (`sw.js`) a déjà précaché l'ancienne URL continue de
recevoir indéfiniment l'ancien code, même après une publication (le SW ne revérifie
jamais un asset précaché en cache-first tant que son URL ne change pas). Incident vécu
le 2026-07-28 : plusieurs modifications d'`app.js` en cours de session sans bump de
version — répercuter aussi le nouveau `?v=N` dans `sw.js` (`PRECACHE`) et incrémenter la
constante `CACHE` de `sw.js` (une liste `PRECACHE` changée sans bump de `CACHE` laisse les
navigateurs déjà visités sur l'ancienne liste indéfiniment). Cette table doit être tenue à
jour à chaque bump, sinon un futur agent repart d'un mauvais numéro de version.

---

## Niveau des images — déduit, jamais stocké

Le niveau (GHEC 3, 4, 5, 6…) d'une image n'est **pas** un champ d'`IMAGE_DB` : il est
**déduit à la volée des questions qui référencent l'image** (`documents[].ref`,
`documents[].cols[].ref`, `reponse.ref` → `q.niveau`). Vérifié le 2026-09-14 : aucune
image n'était alors employée à plus d'un niveau, mais le code gère le cas (une image
partagée apparaît sous chacun de ses niveaux).

Conséquence à préserver : **ne jamais ajouter de champ `niveau` à `IMAGE_DB`** pour
« étiqueter » les images. Ce serait une donnée à saisir pour chaque image et à ressaisir
à chaque nouveau niveau, qui divergerait de la réalité dès qu'une question change de
niveau — alors que la déduction est exacte par construction et s'étend toute seule.

- `documents.html` : filtre « Tous les niveaux / GHEC N » dans la barre d'outils, peuplé
  dynamiquement depuis les niveaux réellement présents (tri numérique). Chaque `.img-card`
  porte `data-niveaux` (tableau JSON) et chaque `.tile` de question `data-niveau`, filtrés
  dans `filterAll()` — même mécanique que le filtre OI existant (`data-ois`).
- `admin.html` : `buildImageOptions()` **regroupe** le menu d'images en `<optgroup>` —
  niveau de la question en cours d'abord, puis « Non utilisées » (téléversées mais pas
  encore rattachées), puis les autres niveaux. On regroupe plutôt qu'on ne filtre : aucune
  image n'est jamais masquée, seulement reléguée plus bas. `updatePeriodes()` rappelle
  `refreshImageSelects()` pour re-grouper quand le niveau de la question change.
  `imageNiveauxMap()` calcule la table depuis `currentQuestions`.

Les deux pages étant servies en réseau-first par `sw.js`, aucun cache-bust n'est requis
pour ces changements (contrairement à `app.js`).

---

## Section Configuration d'admin.html (nouveau — n'existe pas dans hqccssbf)

Accessible via le lien d'ancrage « Configuration » en haut d'admin.html. Trois
sous-sections, chacune avec son propre bouton « Enregistrer » qui publie directement
sur GitHub (comme pour une question) :

- **Opérations intellectuelles (OI)** : liste de lignes (nom, couleur parmi les 8
  préréglages de style.css, sous-tags optionnels séparés par virgules, réponse
  auto-sélectionnée optionnelle). Réordonnables (↑↓), publiées vers `oi-config.js`.
- **Compétences** : simple liste ordonnée de noms (pas de couleur ni de réglette —
  ces attributs restent portés par l'OI). Publiées vers `competences.js`.
- **Niveaux et sociétés** : liste de niveaux, chacun contenant une liste de sociétés,
  chacune avec un textarea d'aspects (un par ligne, optionnel). Réordonnables,
  publiées vers `contexte.js`.

Fonctions clés (toutes dans admin.html, préfixe `cfg`) :
`cfgAddOi`/`cfgCollectOi`/`cfgPublishOi`/`cfgRenderOiList` (OI) ;
`cfgAddCompetence`/`cfgCollectCompetences`/`cfgPublishCompetences`/`cfgRenderCompetenceList`
(compétences) ;
`cfgAddNiveau`/`cfgAddPeriode`/`cfgCollectContexte`/`cfgPublishContexte`/`cfgRenderNiveauxList`
(niveaux/sociétés — `cfgAddPeriode`/`cfgCollectContexte` gardent leur nom de fonction
historique bien que le vocabulaire affiché soit « société »). Toutes les fonctions
`cfgRender*` peuplent l'UI depuis l'état courant au chargement de la page (`init()`).
Après publication, `OI_CONFIG`/`OI_LIST`/`COMPETENCE_LIST`/`PERIODES_PAR_NIVEAU`/
`ASPECTS_PAR_PERIODE` sont mutés en place (ce sont des `const` — jamais réassignés) pour
que le reste de la page (selects, dashboard) reflète la nouvelle config sans recharger.

`loadConfigJs()` (`init()`, en parallèle de `loadQuestionsJs()`) : `oi-config.js`/`contexte.js`/
`competences.js` sont chargés en `<script src>` statique, donc soumis au même risque de cache
CDN GitHub Pages périmé que `questions.js` (voir section Latence plus bas) — après une
publication Configuration depuis cette page, le menu OI/les sociétés peuvent rester périmés
tant que la page n'est pas rechargée. `loadConfigJs()` relit les 3 fichiers via l'API GitHub
(anonyme, dépôt public) au chargement, mute les mêmes globals en place, puis rappelle
`populateOiSelect`/`populateNiveauSelects`/`populateCompetenceSelect`/`cfgRender*`/
`updatePeriodes`/`updatePresets` — silencieux en cas d'échec (page reste utilisable avec les
données du `<script src>` déjà peintes).

`_putFileWithRetry(path, message, build)` factorise la lecture SHA + PUT + un seul
retry sur conflit 409 — **pas** la choréographie de double-lecture stabilisée de
`fetchFreshStateStable` (utilisée pour `questions.js`) : ces fichiers de config changent
rarement et à la main, un simple retry suffit. Si un jour plusieurs personnes éditent la
config en parallèle, il faudrait durcir cette fonction sur le même modèle que
`fetchFreshStateStable`.

---

## Structure des données

### Question (`QUESTIONS[i]`)
```js
{
  id: 'Q1',
  niveau: 3,                           // clé de PERIODES_PAR_NIVEAU (nombre, ex. worker/index.js le valide comme entier)
  oi: 'Nom exact d'une clé de OI_CONFIG',            // 8 choix, voir oi-config.js
  competence: 'Nom exact d'une entrée de COMPETENCE_LIST',  // optionnel, 3 choix, voir competences.js
  periodes: ['Nom d'une société de PERIODES_PAR_NIVEAU[niveau]'],  // TABLEAU — 1 société, ou 2 pour une comparaison
  points: 2,
  soustag: '...',                      // optionnel, doit être dans OI_CONFIG[oi].soustags
  enonce: 'Texte avec **gras** et • puces',
  aspects: [{ aspect: 'Nom exact d'un aspect présent dans ASPECTS_PAR_PERIODE[une des periodes]' }],
  documents: [{
    type: 'textes',
    cols: [{ titre: '...', soustitre: '', texte: '...', /* ou ref: 'image.png' */ auteur: '', source: '' }]
  }],
  reponse: false | true | { type: '...' },
  guide: 'Texte' | { type: 'grille', entetes: [], rangees: [[]] } | false
}
```

### OI (`OI_CONFIG[nom]`, oi-config.js)
```js
{
  color: 'var(--c-slot3)', bg: 'var(--c-slot3-bg)',   // 1 des 8 préréglages de style.css
  soustags: ['Type A', 'Type B'],                       // optionnel
  autoReponse: { type: 'lignes', nombre: 2 }            // optionnel
}
```

### Compétence (`COMPETENCE_LIST`, competences.js)
Simple tableau de chaînes — pas d'objet, pas de couleur/réglette (celles-ci restent
portées par l'OI, dimension indépendante) :
```js
const COMPETENCE_LIST = ["Lire l'organisation du territoire", 'Interpréter le changement', "S'ouvrir à la diversité"]
```

### Contexte (contexte.js) — « société » à l'affichage, champ interne toujours `periode`
```js
PERIODES_PAR_NIVEAU = { '3': ['Iroquoiens vers 1500', 'Algonquiens vers 1500', ...] }
ASPECTS_PAR_PERIODE = { 'Iroquoiens vers 1500': ['Territoire', 'Personnages', ...], ... }
```
Niveau 3 : 4 sociétés, 10 aspects communs à toutes (Territoire, Personnages, Population,
Groupes sociaux, Vie quotidienne, Culture, Activités économiques, Communication,
Transport, Gouvernement).

### Réglette (`REGLETTES['Q1']`)
```js
{
  oi: 'Nom de l'OI',
  colonnes: ['Critères', 'Niv. 1', 'Niv. 2'],
  niveaux: [{ pts: 1, desc: '...' }, { pts: 2, desc: '...' }]
}
```

---

## Push Git

Essayer d'abord le push normal (`git push -u origin <branche>`). Sinon, demander le PAT
au prof dans le chat et pousser via HTTPS direct :
```bash
PAT=<TOKEN fourni dans le chat — JAMAIS écrit dans un fichier du dépôt>
BRANCH=<branche de travail de la session>

git fetch https://sbergeronencp002:${PAT}@github.com/sbergeronencp002/ghec.git +main:refs/remotes/origin/main_fresh
git checkout -B main refs/remotes/origin/main_fresh
git merge $BRANCH --no-edit

git push https://sbergeronencp002:${PAT}@github.com/sbergeronencp002/ghec.git HEAD:main
git push https://sbergeronencp002:${PAT}@github.com/sbergeronencp002/ghec.git HEAD:${BRANCH}

git fetch https://sbergeronencp002:${PAT}@github.com/sbergeronencp002/ghec.git +main:refs/remotes/origin/main
git fetch https://sbergeronencp002:${PAT}@github.com/sbergeronencp002/ghec.git +${BRANCH}:refs/remotes/origin/${BRANCH}
```

---

## Images

Toujours compresser les PNG avec `pngquant` avant de commiter les fichiers `images/*.png` :
```bash
pngquant --force --quality=65-85 --output <fichier>.png <fichier>.png
```

---

## ⚠️ Latence de propagation de l'API GitHub

L'API Contents de GitHub n'est **pas instantanément cohérente** entre ses réplicas de
lecture. Sous des écritures rapprochées sur le même fichier, une « lecture fraîche »
censée précéder une écriture peut renvoyer un état antérieur au commit précédent
(jusqu'à ~35-45 s de retard observé sur hqccssbf), et la 2ᵉ écriture peut alors écraser
silencieusement la 1ʳᵉ, même sans conflit 409 (les deux lectures/écritures ont
simplement touché des réplicas différents).

Parade actuelle sur `questions.js` : `fetchFreshStateStable` (admin.html) relit deux
fois de suite espacées de 3 s et n'accepte la lecture que si les deux SHA concordent ;
si l'état ainsi lu est quand même en retard par rapport à ce que la session sait déjà
avoir publié avec succès (`confirmedIds`), `_assignFreshState` réinjecte ces entrées
plutôt que de les perdre. Ce filet de sécurité **n'existe pas** pour `oi-config.js`/
`contexte.js` (`_putFileWithRetry`, un seul retry simple) — acceptable tant que ces
fichiers ne sont édités qu'à la main, rarement, une personne à la fois.

⚠️ **Ce n'est pas le même problème** que le cache CDN de GitHub Pages : celui-ci concerne
l'API elle-même (dépôt), l'autre concerne le site déployé. Symptôme observé (2026-07-23) :
le menu OI/les sociétés dans admin.html restaient parfois périmés après une publication
Configuration depuis la même page, jusqu'à un rechargement manuel — parce que
`oi-config.js`/`contexte.js`/`competences.js` sont chargés en `<script src>` statique,
sans cache-bust qui change à chaque publication (contrairement à `questions.js`, chargé en
lazy avec cache-bust par timestamp). Corrigé par `loadConfigJs()` (voir section
Configuration ci-dessus) : relecture via l'API GitHub au chargement d'admin.html, qui
reflète toujours l'état réel du dépôt contrairement au CDN Pages.

---

## Worker Cloudflare (voie de publication rapide) — déployé et actif depuis le 2026-08-17

`admin.html` publie via un Worker Cloudflare (`/publish` pour les questions, `/upload-image`
pour les images) au lieu du PUT GitHub direct — voie prioritaire quand configurée (champs
« URL Worker »/« Worker Secret » dans l'UI, déjà remplis chez l'enseignant), avec repli
sur PUT direct si le Worker est indisponible. `workerUrl`/`workerSecret` sont stockés en
clair dans `localStorage` du navigateur — jamais commités.

**Pourquoi ça existe** : le réseau de l'école de l'enseignant bloque les requêtes HTTP
d'écriture (PUT/POST authentifiées) faites en JavaScript vers `api.github.com` depuis le
navigateur — diagnostiqué le 2026-08-17 (signature : GET simple → OK, PUT → toujours
`net::ERR_FAILED 503` + erreur CORS incohérente, peu importe la taille du contenu ; la
navigation normale et le formulaire d'upload natif de github.com fonctionnent, eux). Le
Worker tourne sur l'infrastructure Cloudflare (le navigateur ne parle qu'à
`*.workers.dev`), donc contourne ce blocage à la racine plutôt que d'attendre qu'il se
débloque.

**Déploiement** : `.github/workflows/deploy-worker.yml`, déclenché automatiquement sur push
`worker/**`→`main`, ou manuellement (`workflow_dispatch`). Nécessite 3 secrets du dépôt
(Settings → Secrets and variables → Actions) : `CLOUDFLARE_API_TOKEN` (modèle **« Edit
Cloudflare Workers »** — un jeton avec des permissions personnalisées a échoué une première
fois, code d'erreur Cloudflare 10000/Authentication error), `GH_PAT_WORKER` (PAT GitHub
scope `repo`, distinct du token personnel utilisé pour la voie directe), `WORKER_SECRET`
(clé partagée arbitraire). Compte Cloudflare partagé avec HQC (même `accountId` dans les
deux dépôts). Nom du Worker : `ghec-admin` → URL `https://ghec-admin.sbergeron-ens.workers.dev`.

Je (l'agent) ne peux pas lire ni modifier les secrets du dépôt ni le token de
l'enseignant — cette action GitHub Actions/Secrets spécifique est bloquée pour mon accès
API, contrairement aux publications de fichiers. L'enseignant doit toujours les
créer/coller lui-même dans les paramètres du dépôt.

Palette harmonisée avec Robotique le 2026-10-26 : marine #1e3358, accent #2f6fb0, fonds #f5f7fa / #eaf1f8 / #d6e4f0. Styles v36 et cache ghec-v16. Couleurs des OI conservées.

Le 26 octobre 2026, ajout de l’option « Sources des images » au cahier : cochée par défaut, elle contrôle l’aperçu et le DOCX ; les sources des documents texte restent affichées. Cache app.js v62 et ghec-v17.

Le 29 octobre 2026, largeur par défaut des images des documents du cahier DOCX : 6 cm, hauteur proportionnelle (types tableau et textes). App v63, cache ghec-v18.

Le 29 octobre 2026, aperçu au survol et au focus clavier des tuiles : énoncé et documents complets après 350 ms, chargement partagé, fermeture Échap/défilement/clic. App v64, style v37, cache ghec-v19.

Le 29 octobre 2026, option « Titres des documents » du cahier, cochée par défaut, appliquée à l’aperçu et au DOCX. Elle masque les titres principaux sans supprimer les sous-titres ni les sources. App v65, cache ghec-v20.

Le 29 octobre 2026, marges DOCX de 1 cm sur les quatre côtés, pour cahier et guide; largeur utile des tableaux recalculée sur le format Lettre. App v66, cache ghec-v21.

Le 30 octobre 2026, correction du modal au premier clic : identifiant q-modal-overlay pour le chargement; fermer pendant le chargement invalide la requête de rendu et empêche une réouverture tardive. App v67, cache ghec-v22.

Le 30 octobre 2026, chargement Word protégé par le traitement d’erreur, requêtes de données bornées à 8 s par requête avec repli statique, préchargement à l’inactivité, titres du cahier et aperçu unifiés via cahierDocumentTitle, aperçu existant conservé pendant 650 ms au passage sur une autre tuile et changement annulé en rejoignant le panneau. App v68, cache ghec-v23.

Le 31 octobre 2026, Main et Révision incluent les aspects configurés même sans question, notamment Traces du passé. Main affiche leur compteur à zéro. App v69, cache ghec-v24.

Le 31 octobre 2026, synchronisation commune via sync-data.js v1 dans Main/Admin/Révision/Documents : lecture questions.js liée au commit de main, absence de réinjection des questions supprimées, fusion à trois versions des écritures directes et refus des conflits. Index régénéré depuis la version actuelle après les sauvegardes; avertissement persistant avec nouvelle tentative en cas d’échec partiel. Les pages d’édition partagent lecture, délai, sauvegarde et publication de l’index. Les routes Worker/Actions vérifient la question attendue avant de modifier ou supprimer. Configuration : conflit distant refusé plutôt que republier le formulaire périmé.
Main : réconciliation complète de la liste et de la recherche, images téléchargées à quatre simultanément avec délai, chargement de docx.js limité, choix Réessayer/Générer quand même/Annuler pour les images manquantes, main-ui.js v1 pour mémoriser les options et gérer le focus et Échap dans les fenêtres. App v70, style v38, cache ghec-v25. Aucun changement au stockage du jeton ou du secret Worker.

Le 31 octobre 2026, Admin : module admin-tools.js v1 pour les brouillons locaux par question (données structurées et champs bruts, jamais les accès), restauration explicite après rechargement, suppression du brouillon après publication réussie. Les manipulations structurelles et la fermeture de page déclenchent aussi la sauvegarde. Les conflits de configuration sont comparés à la version chargée dans le formulaire avant toute écriture. Vérifications préalables non bloquantes : guide vide, documents cités sans titre correspondant, documents vides, images absentes et énoncés en doublon. Statut de publication en étapes et erreurs persistantes; aucun compte à rebours ne prétend garantir la propagation Pages. Cache ghec-v26. Tests Admin ajoutés au lanceur (8 vérifications).

Le 31 octobre 2026, Révision : module revision-tools.js v1. Restauration complète des filtres et de leurs options après annulation d’un changement; protection avant fermeture/rechargement; brouillons locaux par question et champ, restaurables et retirés après enregistrement réussi. Les conflits utilisent la version du champ au début de l’édition, même si l’état confirmé a changé entre-temps. Pendant l’enregistrement, l’éditeur et la navigation sont protégés; les contrôles ne sont pas réactivés avant le rendu de confirmation en cas de succès. Chargement initial borné via sync-data.js, repli statique et bouton Réessayer. Édition des cellules et en-têtes des guides grille et des cellules des guides tableau, avec préservation du format et des métadonnées. Cache ghec-v27. Ne modifie ni les accès ni les données publiées lors du déploiement. Lanceur : 9 vérifications.

Le 31 octobre 2026, Documents : inventaire borné et explicitement partiel en cas d’échec, tailles depuis GitHub et repli à quatre requêtes simultanées. Renommage de toutes les références (y compris documents.ref), tuiles et état local synchronisés. Remplacement partagé : liste des Q concernés, confirmation et copie réservée à une question. Suppression des images liée à un commit avec refus de déplacement concurrent de main et contrôle des références du code; nettoyage du catalogue séparé et erreurs partielles explicites. Module documents-tools.js v1, cache ghec-v28. Les remplacements partagés refusent également toute publication concurrente et toute version d’image périmée. Lanceur : 10 vérifications. Accès et secrets inchangés.

Le 31 octobre 2026, correctif Documents : export de head dans sync-data.js v2 (utilisé par l’inventaire et les opérations images), références v2 dans les quatre pages et cache ghec-v29. Test du contrat réel des exports ajouté.

Le 1er novembre 2026, colonnes des grilles et tableaux horizontaux des espaces réponse de largeur égale : rendu fixe et largeur complète dans Main/aperçu/Révision; tableau Situer dans l’espace et grilles Word en disposition fixe avec largeurs de cellules explicites. App v71, cache ghec-v30.

Le 19 novembre 2026, pied de page discret dans les cahiers DOCX composés uniquement de questions GHEC3 (pas dans les guides ni les cahiers mixtes/autres niveaux) : mention « © GHEC · CSSBF — Sébastien Bergeron et Élodie Gervais (2026) », gris, 8 pt, filet supérieur gris clair. Footer de section Word répété sur toutes les pages, sans altérer les marges de texte de 1 cm. App v75, cache ghec-v38.


## Audit du 30 novembre 2026 — fiabilisation
- Worker : lecture des littéraux via `worker/parse-bank.mjs`, sans évaluation dynamique ; contrôles de taille, de structure et de format image.
- GitHub Actions : dépendances du fallback incluses, file d’attente étendue et workflow de vérification en lecture seule.
- Cache `ghec-v43` : suppression limitée aux anciens caches GHEC; sync-data.js revalidé réseau en premier.
- Examens : requêtes bornées et version `docx-examen.js?v=2` ; Admin : messages d’erreur textuels ; Documents : limite d’import et formats cibles contrôlés.
- Les secrets, la banque, les images et les interfaces restent inchangés. L’authentification institutionnelle nécessite un chantier distinct.

- Validation : 14 questions GHEC3 conservaient les anciennes paires de sociétés. Métadonnées `periodes` harmonisées avec les trois contextes canoniques, sans modifier les énoncés, réponses, guides, OI, points ou images. Les tests de Révision et d’aperçu simulent désormais les contrôles effectivement utilisés.


15 décembre 2026 — Publication atomique : la banque et l’index sont écrits ensemble dans un commit Git par le Worker et les pages d’édition. Le déplacement de main sans force refuse les conflits; la mutation est réappliquée sur la version récente. Le fallback Actions rejoue aussi la mutation en cas de push rejeté. Le contrôle de cohérence demeure strict.

15 décembre 2026 — Main : recherche globale par identifiant exact (Q190, q190, Q 190). Les filtres et l’historique restent sélectionnés mais sont temporairement ignorés pour un ID complet; la recherche textuelle garde son fonctionnement.
