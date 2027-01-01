---
id: FEAT-87
type: FEAT
title: Vue d'ensemble locale et son contrat JSON
status: done
branch: feat/FEAT-87-vue-ensemble-locale
created_at: 2026-12-07
signed_by: Opack
signed_at: 2026-12-08
rel_parent: EPIC-73
rel_depends_on: FEAT-86
slice_tdd: 
tests_commit: e9681d2
slice: work-item
slice_base: e444074efedaa60da2ebe9db051c8529171bd328
last_slice: 4
reviewed_commit: 23c8d099ac38cfd94a2ef74733786aed8c7ebe04
done_at: 2026-12-09
---

# FEAT-87 Vue d'ensemble locale et son contrat JSON

## 1. Contexte
<!-- Pourquoi maintenant ? Qui est concerné ? Quel problème (pas la solution) ?
Questions si manquant : quel problème utilisateur, observé où ? Que se passe-t-il si on ne fait rien ? -->

Lot 2 de l'EPIC-73 (vue d'ensemble des chantiers), voir son `plan.md` et son `decisions.md`. AC de l'EPIC couverts : AC-1, AC-2, AC-4 (local), AC-16 (page), AC-17 ; rendu de AC-7, AC-8, AC-9.

Aujourd'hui, voir tous les chantiers demande de lancer `/atelier:list` dans une session, et rien ne montre les relations entre chantiers autrement qu'une colonne « parent ». Le lot 1 (FEAT-86) dit ce qui est prêt et bloqué, mais seulement en texte, dans `atelier list --ready`. Sans ce lot, il n'existe ni page à ouvrir, ni modèle de données sur lequel les lots 3 à 8 de l'EPIC puissent ajouter leurs sections, ni contrat pour la future app de gestion.

Ce lot pose le contrat (`atelier overview --json`, `schemaVersion: 1`) et son premier consommateur, la page locale. Les lots suivants ajoutent chacun une section au modèle et à la page sans changer `schemaVersion`.

## 2. Description
<!-- Comportement attendu, du point de vue de l'utilisateur. Hors périmètre explicite.
Questions si manquant : qu'est-ce qui est hors périmètre ? Quelle est la plus petite version utile ? -->

`/atelier:overview` écrit la page de la vue d'ensemble dans `.atelier/overview.html` et l'ouvre dans le navigateur ; sans navigateur (session cloud), elle donne le chemin du fichier. La page montre :

- **Chantiers** : tous les chantiers connus de `atelier list`, chacun avec identifiant, type, titre, statut, étape, tranche (« 2/5 ») pour un chantier en tranches, branche (`branch:`) et emplacement de la version montrée (« ici » ou la ref), dans l'ordre de `atelier list`. Les chantiers pas clos d'abord, dans un tableau ouvert ; les clos ensuite, dans un bloc replié par défaut (`<details>`, sans JavaScript) dont le titre donne leur nombre. « Clos » veut dire que la version montrée par `atelier list` a le statut `done` ou `abandoned` (ADR 0025) : un chantier `done` sur sa seule branche non fusionnée est clos, avec sa ref (RB1). Un chantier clos en attente de livraison (`awaitingDelivery`) porte dans le bloc la mention « Clos (en attente de livraison) », et le titre du bloc en donne aussi le nombre (« Clos : 12, dont 2 en attente de livraison »). Le tableau s'intitule « Ouverts » et non « en cours », pour ne pas se confondre avec les travaux en cours de la section prêts et bloqués, qui ne comptent plus un chantier `done` sur sa branche (SD13). Sans chantier pas clos, une phrase (« Aucun chantier ouvert ») remplace le tableau ; sans chantier du tout, une phrase (« Aucun chantier ») remplace la section entière (SD11). L'étape d'un EPIC à enfants ouverts s'affiche par un libellé générique (« en attente de ses enfants »), sans leur nombre, que le modèle ne porte pas (SD4).
- **Prêts et bloqués** : le rendu de la section `ready` (lot 1) : prêts, bloqués avec la cause de chaque dépendance, travaux en cours et limite, avertissements de configuration, chacun en phrase.
- **Relations** : un graphe SVG des relations (`rel_parent`, `rel_depends_on`, `rel_origin`, `rel_replaces`) dont au moins un bout n'est pas clos, et la liste texte des mêmes relations (source, relation, cible), lisible au lecteur d'écran ; une relation entre deux chantiers clos n'est ni dessinée ni listée dans la page (elle reste dans le modèle).
- **En-tête** : date et heure de la génération, en UTC et dites UTC (« 2026-12-08 18:30 UTC », SD5), branche de référence (ou son absence), mode (projet ou compagnon).
- Une section qui ne peut pas être calculée est absente, remplacée par la mention « non disponible » et sa raison, jamais montrée vide.

La commande sous-jacente :

- `atelier overview --json` : écrit le modèle sur la sortie standard.
- `atelier overview --html [chemin]` : écrit la page dans `chemin` (relatif au dossier courant), sinon dans `.atelier/overview.html` à la racine de la copie de travail du projet (dans un worktree, sa propre racine) ; crée les dossiers manquants ; remplace une page existante ; affiche le chemin absolu du fichier écrit. Une valeur qui commence par `--` n'est jamais un chemin. Si l'écriture échoue (chemin qui est un dossier, droits insuffisants), un message le dit et la commande sort en code 1 (SD7).
- `atelier overview --open [chemin]` : comme `--html [chemin]`, puis ouvre la page avec l'application associée aux fichiers HTML, en général le navigateur par défaut, par la commande d'`atelier open` (macOS `open`, Windows `explorer`, Linux `xdg-open` quand un affichage existe ; SD6). Sans affichage ou en cas d'échec de l'ouverture, la commande dit pourquoi la page n'a pas été ouverte, affiche le chemin et sort en code 0.
- Sans option, avec deux de `--json`, `--html` et `--open` ensemble, avec une option répétée, une option inconnue ou un argument qui ne suit pas `--html` ou `--open` : message d'usage, code 1, rien n'est écrit (SD7).
- Les avertissements du calcul (configuration invalide, branche de référence introuvable, repli de base : ceux de `atelier list --ready`) vont sur la sortie d'erreur dans tous les modes ; ils sont aussi dans le modèle (`ready.warnings`) et dans la page.

Le modèle (forme exacte des clés ; les valeurs sont indicatives) :

```json
{
  "schemaVersion": 1,
  "generatedAt": "2026-12-08T18:30:00.000Z",
  "mode": "project",
  "referenceBranch": "origin/main",
  "workItems": [
    { "id": "FEAT-87", "type": "FEAT", "title": "Vue d'ensemble locale et son contrat JSON", "status": "signed",
      "step": "build", "slice": { "current": 2, "count": 4 }, "branch": "feat/FEAT-87-vue-ensemble-locale",
      "location": "origin/feat/FEAT-87-vue-ensemble-locale", "closed": false, "awaitingDelivery": false, "parent": ["EPIC-73"],
      "dependsOn": ["FEAT-86"], "origin": [], "replaces": [], "createdAt": "2026-12-07" }
  ],
  "relations": [
    { "source": "FEAT-87", "relation": "parent", "target": "EPIC-73", "targetKnown": true },
    { "source": "FEAT-87", "relation": "depends-on", "target": "FEAT-86", "targetKnown": true },
    { "source": "FIX-95", "relation": "origin", "target": "FEAT-45", "followUp": "F1", "targetKnown": true }
  ],
  "ready": { "ready": [], "blocked": [], "wip": { "limit": null, "count": 0, "reached": false }, "warnings": [] },
  "unavailable": []
}
```

Définitions :

- **Chantiers du modèle** : les versions montrées par `atelier list` (`shownVersions`), clos compris, dans son ordre par défaut. `step` est le code d'étape de `atelier list --json` (`draft`, `plan`, `tests`, `build`, `reviewed`, `chantier-review`, `done`, `abandoned`, `epic-children`, `epic-close`, `epic-abandon`), jamais son libellé. `slice` vaut `{ current, count }` quand la version montrée a le statut `signed` et que le chantier est en tranches et sur une tranche numérotée (`sliceState`), `null` sinon (un chantier clos dont l'en-tête garde `slice: N` a `null`) ; une tranche absente du plan (`current` supérieur à `count`) est transmise telle quelle et la page l'affiche « 5/4 (absente du plan) » (SD9). `branch` est le champ `branch:` de la version montrée (`null` s'il est vide). `location` vaut `null` pour l'arbre courant, sinon la ref de la version montrée. `closed` vaut `true` si la version montrée a le statut `done` ou `abandoned` (ADR 0025), `false` sinon ; un chantier `done` sur sa seule branche non fusionnée a `true` (RB1). `awaitingDelivery` vaut `true` pour un chantier dont la version montrée est `done` et qui n'est pas `done` dans la branche de référence (`referenceBranch`, projection de l'index par `projectIndex`, sans appel git de plus ; en compagnon, la branche du compagnon), `false` sinon, y compris pour un `abandoned` et sans branche de référence ; un enfant d'un EPIC à branche d'intégration, `done` sur cette branche, est en attente de livraison tant que l'EPIC n'est pas fusionné. `parent` suit la règle de FEAT-86 (version montrée, sinon premier de l'union) et est une liste. `dependsOn`, `origin` et `replaces` sont l'union des valeurs de toutes les versions connues, disque compris (ADR 0025), dans l'ordre d'apparition ; `origin` est normalisé en majuscules comme le fait `parseRelations` (`feat-45/f1` devient `FEAT-45/F1`) (SD8). `createdAt` est `created_at` tel qu'écrit, `null` s'il manque.
- **Relations** : déduites des seuls champs `parent`, `dependsOn`, `origin` et `replaces` des chantiers du modèle, pour que la colonne parent et le graphe ne divergent jamais (SD8) ; une entrée par lien distinct (source, relation, cible, suite citée), relations `parent`, `depends-on`, `origin`, `replaces`, triées par source dans l'ordre des chantiers, puis par relation dans cet ordre, puis par cible (par numéro d'identifiant comme le tri par défaut de `atelier list` : FEAT-9 avant FEAT-10), puis par suite citée. Pour un `rel_origin` qui cite une suite (`FEAT-45/F1`), `target` est le chantier et `followUp` la suite ; sans suite, pas de clé `followUp`. `targetKnown` dit si la cible est connue de l'index.
- **`ready`** : exactement le JSON de `atelier list --ready --json` (FEAT-86), calculé par les mêmes fonctions.
- **`mode`** : `project` ou `companion`. **`referenceBranch`** : la branche de référence résolue (FEAT-86 : ref de suivi, cible d'`origin/HEAD` résolue ; dans un compagnon, la branche courante du compagnon), `null` si elle est introuvable.
- **`unavailable`** : liste de `{ section, reason }`, en codes. Ce lot n'y met rien : la section `ready` reste calculée quand la branche de référence est introuvable (liste partielle de FEAT-86, avertissement `no-reference-branch`, que la page affiche en tête de la section). La clé existe pour les lots suivants (refs supprimables dans un compagnon, lot 6).
- **Aucun texte affiché dans le modèle** (ADR 0024 proposé) : ni libellé d'étape, ni phrase, ni adresse mail, ni chemin absolu de la machine ; seuls les titres des chantiers et les valeurs écrites dans les en-têtes y figurent tels quels.

La page :

- Un seul fichier HTML autonome : styles en ligne, aucune ressource externe, aucun réseau, aucun JavaScript dans ce lot.
- Une fonction pure du modèle : `renderOverviewPage(model)` rend la page sans lire ni git ni le disque ; tous les textes affichés viennent d'un seul objet `TEXTS`.
- Le modèle est embarqué tel quel dans la page (`<script type="application/json" id="atelier-overview">`), pour les lots suivants et tout autre lecteur.
- Toute donnée du modèle passe par un seul utilitaire d'échappement HTML (texte et attributs) ; le modèle embarqué passe par un seul utilitaire d'échappement du JSON (`<`, `>`, `&`, U+2028, U+2029 écrits en `\uXXXX`).
- Graphe : seulement les relations dont au moins un bout n'est pas clos (`closed` du modèle ; une cible inconnue compte comme pas close), et les chantiers qu'elles relient (cible inconnue dessinée « introuvable ») ; rangs calculés selon `rel_parent` et `rel_depends_on` (le parent au-dessus de l'enfant, la dépendance au-dessus de celui qui en dépend), un cycle arrêtant le calcul du rang sans erreur ; colonnes dans l'ordre des chantiers ; traits droits, un style de trait par relation, légende ; chaque nœud porte l'identifiant et le statut en texte, sa couleur suit le statut ; aucune réduction des croisements. Sans relation à montrer, la section dit qu'il n'y en a aucune, sans SVG.

Compagnon (AC-16 de l'EPIC) : chantiers et configuration lus dans le compagnon, branches et refs dans le dépôt du projet comme le fait FEAT-86 ; la page s'écrit dans le `.atelier/` du dépôt du projet, exclu par git (ADR 0016) ; rien n'est écrit dans le compagnon ni dans les fichiers suivis du dépôt du projet.

Hors périmètre :

- Les sections des lots suivants : suites (lot 3), incohérences et `atelier list --problems` (lot 4), historique (lot 5), refs supprimables (lot 6), recherche (lot 7), publication (lot 8).
- Tout JavaScript dans la page (lot 4), toute interaction, tout rafraîchissement.
- La traduction de la page (EPIC-14) : les textes sont seulement regroupés dans `TEXTS`.
- Le renommage des codes d'étape de `atelier list` (`chantier-review` : REF-41/F1, en cours dans FEAT-62) : le modèle reprend les codes de `list` tels qu'ils sont ; ce renommage est un changement incompatible, qui incrémente `schemaVersion` (cadre de l'EPIC-73, ADR 0024 proposé, SD1, SD12).
- La réduction des croisements du graphe et sa mise en page pour un grand nombre de chantiers.
- Filtrer les chantiers dans la page (par statut, type, EPIC, mot) : demande JavaScript, à reprendre au lot 4 (premier JavaScript de page) ou au lot 7 (recherche). Ce lot se limite à replier les clos.

## 3. Points techniques identifiés
<!-- Fichiers / couches concernés, contraintes, dépendances. Optionnel. -->

- Dépend du code de FEAT-86 (`lib/ready.mjs` ou équivalent, projection de l'index sur une ref, résolution de la branche de référence) : les tests et le code de ce lot s'écrivent après sa fusion et la montée de sa version (plan de l'EPIC-73, ADR 0008).
- Assemblage du modèle : module pur `lib/overview.mjs` (une ligne d'assemblage par section, pour que les lots suivants n'entrent pas en conflit) ; lectures dans `lib/cli/overview.mjs`, qui réutilise `workItemIndex` (une seule construction de l'index, partagée par `workItems`, `relations` et `ready`), `shownVersions`, `workItemSteps`, `sliceState`.
- Rendu : module pur `lib/overview-page.mjs` (une fonction de rendu par section, `TEXTS`, utilitaires d'échappement) ; graphe dans `lib/overview-graph.mjs` si le rendu dépasse 400 lignes.
- Type du modèle : `plugins/atelier/types/overview.d.ts`, un bloc par section.
- Ouverture de la page : réutiliser `explorerFor` (`lib/list-open.mjs`) et `launch` (`lib/cli/list-open.mjs`), qui ouvrent un fichier avec son application associée ; aucun test n'ouvre de navigateur.
- Table des commandes (`lib/cli.mjs`), skill `plugins/atelier/skills/overview/SKILL.md`, site : `site/reference/commandes.md` (commande, skill, options, contrat et `schemaVersion`), et la page du guide qui parle de suivre les chantiers si elle existe.
- Lot qui risque de dépasser 4 tranches : le plan de l'EPIC prévoit alors de sortir l'AC-6 (graphe et liste des relations) dans un lot à part, juste après.

## 4. Questions ouvertes
<!-- Questions à trancher avant ou pendant la conception. Les réponses vont dans decisions.md. Optionnel. -->

## 5. Critères d'acceptation
<!-- Format : - [ ] AC-1 : Étant donné …, quand …, alors …
Chacun vérifiable : par un test automatique, ou par le moyen observable que la spec nomme (revue, CI, déploiement, mesure). Penser aux cas limites : vide, doublon, hors-ligne, utilisateur non autorisé, grand volume.
Questions si manquant : chaque critère peut-il devenir un test, ou se vérifier par un moyen observable que la spec nomme ? Que se passe-t-il si la liste est vide, très grande, si l'utilisateur n'a pas le droit, si le réseau tombe ? -->

- [ ] AC-1 : Étant donné un dépôt avec des chantiers dans l'arbre courant et sur d'autres branches, locales et distantes, dont des clos, quand l'utilisateur lance `atelier overview --json`, alors la sortie est un JSON qui a exactement les clés de premier niveau du §2 (`schemaVersion` à 1, `generatedAt` en ISO 8601, `mode`, `referenceBranch`, `workItems`, `relations`, `ready`, `unavailable`) et sort en code 0 ; `workItems` contient un élément par chantier que montre `atelier list --all`, dans son ordre, chacun avec exactement les clés du §2.
- [ ] AC-2 : Étant donné un chantier en tranches sur sa tranche 2 d'un plan qui en compte 4, un chantier sans tranche, un chantier à la revue du chantier, un chantier `done` dont l'en-tête garde `slice: 3`, un chantier sur une tranche 5 absente d'un plan de 4, un chantier sans `branch:`, un chantier `done` dans l'arbre courant et un chantier `done` sur sa seule branche non fusionnée, quand le modèle est calculé, alors `step` est le code de `atelier list --json` (jamais son libellé), `slice` vaut `{ "current": 2, "count": 4 }` pour le premier, `{ "current": 5, "count": 4 }` pour la tranche absente et `null` pour les autres, `branch` vaut `null` pour le chantier sans `branch:`, `location` vaut `null` dans l'arbre courant et la ref ailleurs, et `closed` vaut `true` pour le chantier `done` dans l'arbre courant comme pour celui qui ne l'est que sur sa branche, `awaitingDelivery` valant `false` pour le premier (livré dans la branche de référence) et `true` pour le second.
- [ ] AC-3 : Étant donné un chantier dont deux versions déclarent des `rel_depends_on` différents, un `rel_origin: feat-45/f1, FEAT-45/F2` (la première écrite en minuscules), un `rel_replaces`, deux versions qui déclarent des `rel_parent` différents, et une cible inconnue de l'index, quand le modèle est calculé, alors `dependsOn`, `origin` et `replaces` du chantier sont l'union de ses versions, et `relations` contient une entrée par lien distinct, dans l'ordre du §2, avec deux entrées `origin` vers `FEAT-45`, `followUp: "F1"` puis `followUp: "F2"` (cible normalisée en majuscules) et `targetKnown: false` pour la cible inconnue ; la seule relation `parent` du chantier est celle de son champ `parent`.
- [ ] AC-4 : Étant donné un dépôt et sa configuration, quand le modèle est calculé, alors sa section `ready` est identique (comparaison profonde) à la sortie de `atelier list --ready --json` sur le même dépôt, branche de référence introuvable et configuration invalide comprises ; dans ces deux cas, `unavailable` reste vide, `referenceBranch` vaut `null` pour la première, et les avertissements sont aussi écrits sur la sortie d'erreur.
- [ ] AC-5 : Étant donné un modèle fourni, sans dépôt git, quand la page est générée par `renderOverviewPage`, alors elle montre chaque chantier avec son statut, l'étape (libellé de `TEXTS`), la tranche, la branche et l'emplacement, les chantiers pas clos (`closed: false`) dans un tableau visible et les clos (`closed: true`) dans un bloc `<details>` sans attribut `open` dont le titre donne leur nombre et celui des clos en attente de livraison (bloc absent sans chantier clos), avec la mention « Clos (en attente de livraison) » pour un chantier à `awaitingDelivery: true` ; le tableau intitulé « Ouverts », « Aucun chantier ouvert » à la place du tableau sans chantier pas clos, « Aucun chantier » à la place de la section sans aucun chantier ; le libellé générique pour un EPIC à l'étape `epic-children` ; « (absente du plan) » pour une tranche au-delà du plan ; les prêts, les bloqués avec chaque cause en phrase, les travaux en cours et la limite quand elle existe ; chaque avertissement en phrase ; la date de génération en UTC, dite UTC, quel que soit le fuseau de la machine, la branche de référence (ou son absence) et le mode ; chaque entrée de `unavailable` par la mention « non disponible » et sa raison, à la place de sa section. Elle ne contient ni `<script>` exécutable, ni ressource externe (`src` ou `href` vers une URL), et embarque le modèle dans `<script type="application/json" id="atelier-overview">`, qui se relit à l'identique par `JSON.parse`.
- [ ] AC-6 : Étant donné un modèle avec des relations des quatre natures, une cible inconnue, un cycle `rel_depends_on`, des chantiers sans relation et des relations entre deux chantiers clos, quand la page est générée, alors la liste texte des relations a une ligne par entrée de `relations` dont au moins un bout n'est pas clos (source, relation en mots, cible, suite citée s'il y en a) et aucune pour une relation entre deux clos, et le SVG a un nœud par chantier relié par une relation montrée (cible inconnue comprise, marquée introuvable) et aucun pour un autre chantier, un trait par relation montrée, l'identifiant et le statut en texte dans chaque nœud, un parent ou une dépendance sur un rang au-dessus de sa source hors cycle, et le cycle ne fait pas échouer la génération. Sans relation à montrer, la section le dit et ne contient pas de SVG.
- [ ] AC-7 : Étant donné un modèle dont un titre, une branche, une raison d'avertissement et une cible de relation contiennent `</script>`, `<img src=x onerror=alert(1)>`, `"`, `'`, `&` et U+2028, quand la page est générée, alors aucun de ces textes n'apparaît non échappé dans le HTML (texte, attributs, SVG), le modèle embarqué ne contient ni `<`, ni `>`, ni `&`, ni U+2028, ni U+2029 littéraux et se relit à l'identique, et la page affichée montre ces textes tels qu'écrits.
- [ ] AC-8 : Étant donné le modèle calculé sur un dépôt de fixture, quand on compare ses clés aux déclarations de `plugins/atelier/types/overview.d.ts`, alors chaque clé du modèle, à tous les niveaux (chantier, relation, section `ready`, cause, avertissement), est déclarée comme propriété dans le bloc de type de sa section (pas seulement présente ailleurs dans le fichier), sur le modèle du test de `types/index.d.ts`, et le type déclare `schemaVersion: 1` (SD10).
- [ ] AC-9 : Étant donné un projet atelier, quand l'utilisateur lance `atelier overview --html` sans chemin, alors la page est écrite dans `.atelier/overview.html` à la racine de la copie de travail du projet, celle du worktree dans un worktree (dossier créé s'il manque), le chemin absolu est affiché, la commande sort en code 0 et `git status --porcelain` du dépôt est inchangé ; avec un chemin, la page est écrite à ce chemin (relatif au dossier courant, dossiers créés) ; une page existante est remplacée.
- [ ] AC-10 : Étant donné `atelier overview --open` dans un environnement sans affichage graphique (Linux sans `DISPLAY` ni `WAYLAND_DISPLAY`), quand la commande est lancée, alors la page est écrite comme par `--html`, la sortie dit qu'elle n'a pas été ouverte et pourquoi, donne le chemin et la commande sort en code 0. Le choix de la commande d'ouverture par plateforme (macOS `open`, Windows `explorer`, Linux `xdg-open`) est une fonction pure testée sans lancer de navigateur.
- [ ] AC-11 : Étant donné `atelier overview` sans option, avec deux de `--json`, `--html` et `--open` ensemble, avec une option répétée, une option inconnue, ou un argument qui ne suit pas `--html` ou `--open`, quand la commande est lancée, alors elle refuse par un message d'usage qui nomme l'option ou l'argument en cause (ou l'absence d'option) et sort en code 1, sans rien écrire ; `--html --json` est refusé comme deux options, `--json` n'étant jamais pris pour un chemin. Étant donné `--html <chemin>` où `<chemin>` est un dossier existant, alors un message le dit et la commande sort en code 1.
- [ ] AC-12 : Étant donné un projet suivi par un dépôt compagnon, quand l'utilisateur lance `atelier overview --json` puis `--html`, alors les chantiers et la configuration sont lus dans le compagnon, `mode` vaut `companion` et `referenceBranch` est la branche courante du compagnon, la page est écrite dans le `.atelier/` du dépôt du projet, et ni les fichiers suivis du dépôt du projet ni le compagnon ne changent (`git status --porcelain` inchangé dans les deux).
- [ ] AC-13 : Étant donné le modèle calculé sur des dépôts de fixture qui ont un auteur git avec une adresse, des chantiers dans l'arbre courant et un compagnon, quand on le sérialise, alors il ne contient ni adresse mail, ni chemin absolu de la machine (racine du dépôt, du compagnon ou dossier d'un chantier), ni libellé d'étape (`stepLabel`).
- [ ] AC-14 : Étant donné `/atelier:overview`, quand l'utilisateur la lance, alors la skill lance `atelier overview --open`, rend le chemin de la page, relaie la raison quand la page n'a pas été ouverte et les avertissements de la sortie d'erreur, sans rien ajouter. La page Référence > Commandes du site documente `/atelier:overview`, `atelier overview` et ses options, le fichier écrit, le contrat (`types/overview.d.ts`, règle de `schemaVersion`). Vérifié par revue.

## 6. Non-fonctionnel
<!-- Une ligne chacun, ou « N/A » + raison.
Questions si manquant : qui peut lire / écrire quoi, et où l'autorisation est-elle vérifiée côté serveur ? Quel volume réaliste ? Comment l'utilise-t-on au clavier et au lecteur d'écran ? -->
- Sécurité / autorisation : commande locale qui ne lit que ce que `atelier list` lit déjà ; toute donnée injectée dans la page est échappée par un seul utilitaire HTML et un seul utilitaire JSON (AC-7), en prévision du mode injecté du lot 8 où la page partage l'origine du site ; aucun JavaScript exécutable dans ce lot. Relecture ligne à ligne des utilitaires d'échappement.
- Performance : nombre d'appels git indépendant du nombre de branches et de chantiers (ADR 0025) : une seule construction de l'index, partagée par toutes les sections, plus les appels de `atelier list --ready` ; les chantiers clos ne coûtent aucun appel de plus, l'index les lisant déjà pour `atelier list`. Vérifié par revue du code, et mesuré sur ce dépôt à la revue (durée de `atelier overview --json` comparée à celle de `atelier list --all --json`).
- Accessibilité : tableaux HTML avec en-têtes de colonnes ; le statut d'un nœud est écrit en texte, jamais porté par la seule couleur ; le SVG a un titre et renvoie à la liste texte des relations, qui en est l'équivalent pour le lecteur d'écran ; aucune interaction dans ce lot.
- Données personnelles : aucune adresse mail ni chemin absolu de la machine dans le modèle ni dans la page (AC-13) ; les titres et les valeurs des en-têtes figurent tels qu'écrits.
- Compatibilité : Node ≥ 22, Linux et Windows (CI), projet simple et compagnon ; page lisible dans un navigateur récent sans réseau ; `atelier list` inchangé.

## 7. Données de test
<!-- Jeux de données, comptes, cas à reproduire. Optionnel. -->

Dépôts de fixture : chantiers dans l'arbre courant, sur une branche locale et sur une branche distante, dont des `done` et `abandoned` ; un chantier en tranches (tranche 2 sur 4), un à la revue du chantier, un sans tranche, un sans `branch:` ; versions qui déclarent des `rel_depends_on` différents ; `rel_origin` vers une suite (`FEAT-45/F1`), `rel_replaces`, cible inconnue, cycle `rel_depends_on` ; configuration avec `wipLimit` et `epicPriority` valides et invalides ; dépôt sans branche de référence ; compagnon ; auteur git avec adresse. Modèles fournis sans dépôt pour le rendu : modèle vide (aucun chantier), modèle sans relation, modèle avec une entrée dans `unavailable`, modèle aux textes piégés (`</script>`, `<img src=x onerror=alert(1)>`, `"`, `'`, `&`, U+2028).

## Amendements
<!-- Après signature : une entrée datée par modification de la spec (date, quoi, pourquoi). -->
- 2026-12-08 : relations dédoublonnées par (source, relation, cible, suite citée), cibles triées par numéro, libellé neutre de l'étape `epic-children`. Pourquoi : relevés du planner ; deux suites citées du même chantier (`FEAT-45/F1`, `FEAT-45/F2`) auraient été fusionnées et l'une perdue ; « par cible » ne disait pas l'ordre ; « enfants en cours » est faux pour un EPIC signé sans aucun enfant.
  - §2, Relations : la clé de dédoublonnage inclut la suite citée ; cibles triées par numéro d'identifiant comme le tri par défaut de `atelier list` (FEAT-9 avant FEAT-10), puis par suite citée.
  - §2, Chantiers : libellé « en attente de ses enfants » au lieu de « enfants en cours ».
  - AC-3 : un chantier qui cite deux suites du même chantier donne deux entrées.
- 2026-12-09 : `closed` suit le statut de la version montrée par `atelier list` (`done` ou `abandoned`), et non plus l'arbre courant. Pourquoi : RB1 de la revue 1 de la tranche 1 ; l'ADR 0025, fusionné avec FEAT-86, remplace l'ADR 0001 et fait de la version montrée par `atelier list` l'avancement propre d'un chantier ; la règle de SB1 le contredisait. Choix de l'utilisateur.
  - §2, Chantiers et Chantiers du modèle : « clos » = statut clos de la version montrée (ADR 0025) ; un `done` sur sa seule branche est clos.
  - AC-2 : `closed: true` pour le chantier `done` sur sa seule branche.
  - AC-5, AC-6 : cas « `done` hors de l'arbre courant » retirés.
  - Performance : ADR 0025 au lieu de l'ADR 0001.
- 2026-12-09 : tests rouverts (gel quitté : fe45d65) : RB1 : closed suit la version montrée par atelier list (ADR 0025), spec amendée
- 2026-12-09 : clé `awaitingDelivery` : un chantier clos sur sa version montrée mais pas `done` dans la branche de référence est « Clos (en attente de livraison) ». Pourquoi : suite de RB1, demande de l'utilisateur ; chaque chantier passe par cet état entre sa clôture et la fusion de sa PR, et la vue doit dire à la fois qu'il ne faut pas le reprendre et qu'il n'est pas encore disponible pour tous.
  - §2, Chantiers et Chantiers du modèle, exemple du modèle : clé `awaitingDelivery`, mention et compte dans le bloc des clos.
  - AC-2 : `awaitingDelivery` pour le `done` de l'arbre courant (`false`) et celui de sa seule branche (`true`).
  - AC-5 : mention et compte dans le bloc des clos.
- 2026-12-09 : tests regelés : d609b17
- 2026-12-09 : tests rouverts (gel quitté : 46b352e) : embeddedModel rend le texte du JSON embarqué, pas l'objet : JSON.parse manquant dans overview-html et overview-companion
- 2026-12-09 : tests regelés : b9c960c
- 2026-12-09 : tests rouverts (gel quitté : b9c960c) : RD10 : en compagnon, la page par défaut doit poser l'exclusion git de .atelier/ (cas d'un compagnon sans exclusion préalable)
- 2026-12-09 : tests regelés : a4ed64b
- 2026-12-09 : tests rouverts (gel quitté : a4ed64b) : RD11 de la revue 1 du chantier : fixer l'ordre des sections de la page (chantiers, prêts et bloqués, relations)
- 2026-12-09 : tests regelés : e9681d2
- 2027-01-01 : `tdd: yes` et `supervision: full` retirés de l’en-tête, qui ne porte plus la conduite du chantier (ADR 0071, FEAT-152)
