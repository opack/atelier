---
id: FEAT-86
type: FEAT
title: Chantiers prêts et bloqués dans atelier list
status: done
branch: feat/FEAT-86-chantiers-prets-bloques
created_at: 2026-12-07
signed_by: Opack
signed_at: 2026-12-07
rel_parent: EPIC-73
slice_tdd: 
tests_commit: ee86eab
slice: work-item
slice_base: 9498f359151e81aa628a7d6c475f317ac6b7cfcf
last_slice: 5
reviewed_commit: 998245a43cc2e8330765fbb0e2c12a948ffb8f65
done_at: 2026-12-08
---

# FEAT-86 Chantiers prêts et bloqués dans atelier list

## 1. Contexte
<!-- Pourquoi maintenant ? Qui est concerné ? Quel problème (pas la solution) ?
Questions si manquant : quel problème utilisateur, observé où ? Que se passe-t-il si on ne fait rien ? -->

Lot 1 de l'EPIC-73 (vue d'ensemble des chantiers), voir son `plan.md` et son `decisions.md`. AC de l'EPIC couverts : AC-7, AC-8, AC-9, AC-16 (prêts).

Mener plusieurs EPIC en parallèle demande de savoir quels chantiers sont prêts à démarrer. Les prérequis sont déclarés (`rel_depends_on`) et `close-check` refuse déjà de clore un chantier dont une dépendance n'est pas livrée, mais rien ne dit, avant de commencer, ce qui est prêt et ce qui est bloqué : la coordination tient aujourd'hui dans une file tenue à la main, recalculée à chaque fusion. Sans ce lot, la file continue de diverger des relations déclarées, et la page de l'EPIC-73 n'a pas de section « quoi prendre ensuite ».

Ce lot pose aussi ce dont les lots suivants dépendent : la projection de l'index des chantiers sur une ref, et l'ADR qui précise l'ADR 0001 pour la vue d'ensemble.

## 2. Description
<!-- Comportement attendu, du point de vue de l'utilisateur. Hors périmètre explicite.
Questions si manquant : qu'est-ce qui est hors périmètre ? Quelle est la plus petite version utile ? -->

`atelier list --ready` (et `/atelier:list` quand l'utilisateur demande ce qui est prêt, bloqué, ou quoi prendre ensuite) montre :

- **Prêts** : les chantiers non commencés dont chaque dépendance est livrée dans leur branche de base.
- **Bloqués** : les autres chantiers non commencés, avec, pour chaque dépendance non livrée, sa cause.
- **Travaux en cours** : le nombre de chantiers commencés et la limite du projet, seulement quand elle est déclarée ; « limite atteinte » quand le nombre l'atteint.

Les deux exemples ci-dessous décrivent le même état : `wipLimit: 3`, `epicPriority: ["EPIC-95", "EPIC-73", "EPIC-99"]` (EPIC-99 n'existe pas), FEAT-89 rattaché à un EPIC-98 introuvable, trois chantiers commencés.

Exemple de sortie texte (forme indicative ; chaque chantier a les colonnes de `atelier list` : identifiant, type, titre, statut, étape, emplacement, parent ; les avertissements vont sur la sortie d'erreur) :

```
Travaux en cours : 3 / 3 (limite atteinte)

Prêts
FEAT-89  FEAT  …                       draft  brouillon  ici                       parent EPIC-98
FIX-90   FIX   …                       draft  brouillon  ici

Bloqués
FEAT-88  FEAT  …                       draft  brouillon  ici                       parent EPIC-95
  base indisponible : la branche d'intégration epic/EPIC-95-x a divergé de sa branche distante ; synchronise-la par une fusion (git merge --no-edit origin/epic/EPIC-95-x, puis git push)
FEAT-87  FEAT  Contrat et page locale  draft  brouillon  origin/feat/FEAT-87-page  parent EPIC-73
  FEAT-86 : pas livrée (statut : draft)
TEC-91   TEC   …                       draft  brouillon  ici
  FEAT-80 : livrée mais pas dans la branche de base (done sur feat/FEAT-80-x, origin/feat/FEAT-80-x)
  FIX-12 : abandonnée
  TEC-99 : introuvable
```

Une section vide s'écrit en une ligne (« Prêts : aucun », « Bloqués : aucun ») ; sans aucun chantier non commencé, une seule ligne le dit.

Exemple de sortie JSON (`--ready --json`), forme exacte des clés :

```json
{
  "ready": [
    { "id": "FEAT-89", "type": "FEAT", "title": "…", "status": "draft", "step": "draft", "location": null, "parent": ["EPIC-98"] },
    { "id": "FIX-90", "type": "FIX", "title": "…", "status": "draft", "step": "draft", "location": null, "parent": [] }
  ],
  "blocked": [
    { "id": "FEAT-88", "type": "FEAT", "title": "…", "status": "draft", "step": "draft", "location": null, "parent": ["EPIC-95"],
      "causes": [ { "cause": "base-unavailable", "branch": "epic/EPIC-95-x", "reason": "diverged" } ] },
    { "id": "FEAT-87", "type": "FEAT", "title": "Contrat et page locale", "status": "draft", "step": "draft", "location": "origin/feat/FEAT-87-page", "parent": ["EPIC-73"],
      "causes": [ { "cause": "not-done", "dependency": "FEAT-86", "status": "draft" } ] },
    { "id": "TEC-91", "type": "TEC", "title": "…", "status": "draft", "step": "draft", "location": null, "parent": [],
      "causes": [
        { "cause": "not-in-base", "dependency": "FEAT-80", "status": "done", "branches": ["feat/FEAT-80-x", "origin/feat/FEAT-80-x"], "uncommitted": false },
        { "cause": "abandoned", "dependency": "FIX-12", "status": "abandoned" },
        { "cause": "not-found", "dependency": "TEC-99" }
      ] }
  ],
  "wip": { "limit": 3, "count": 3, "reached": true },
  "warnings": [
    { "code": "unknown-epic", "id": "EPIC-99" },
    { "code": "base-fallback", "id": "FEAT-89", "reason": "parent-not-found", "parent": "EPIC-98" }
  ]
}
```

Autres formes, qui ne peuvent pas toutes coexister avec l'état ci-dessus :

- Sans `wipLimit`, ou avec une valeur invalide : `"wip": { "limit": null, "count": <n>, "reached": false }` ; une valeur invalide ajoute `{ "code": "invalid-wip-limit", "value": <valeur> }`.
- `epicPriority` qui n'est pas une liste de chaînes : `{ "code": "invalid-epic-priority", "value": <valeur> }`, et aucun `unknown-epic` (la liste entière est ignorée).
- Branche de référence introuvable : `{ "code": "no-reference-branch" }` ; ni prêts ni bloqués jugés sur elle. C'est un avertissement, pas une clé à part : le lot 2 le reportera dans le `unavailable` du modèle.
- Dépendance `done` seulement sur le disque, pas commitée : `{ "cause": "not-in-base", "dependency": …, "status": "done", "branches": [ <autres branches où elle est done, s'il y en a> ], "uncommitted": true }` ; en texte « done sur le disque, pas commitée ».
- Branche d'intégration introuvable : `"reason": "missing"`, en texte l'action « récupère-la (git fetch) ou pousse-la ».

`step` est le code d'étape de `atelier list` (`draft` ou `plan`). `location` vaut `null` pour l'arbre courant. `parent` est une liste, alors que `atelier list --json` le donne en chaîne (voir `decisions.md`). `base-unavailable` n'a pas de `dependency` ; son `reason` vaut `diverged` ou `missing`. `base-fallback` a pour `reason` `parent-not-found`, `parent-cycle` ou `epic-directory-not-found`, et le parent en cause.

Définitions (cadre de l'EPIC-73) :

- **Non commencé** : étape « brouillon » ou « à planifier » de la version que montre `atelier list`, EPIC exclus. **Commencé** : signé et pas clos (`done` ou `abandoned`) dans cette même version, EPIC exclus. Un FEAT ou un REF signé « à planifier » est les deux : compté dans la limite et montré parmi les prêts ou les bloqués.
- **Relations d'un candidat** : ses `rel_depends_on` sont l'union de toutes ses versions connues, disque compris (ADR 0001). Son parent, qui fixe sa base et son rang, est le `rel_parent` de la version que montre `atelier list`, sinon le premier de l'union.
- **Branche de référence** : la branche par défaut telle que la résout `defaultBaseRef` dans le dépôt du projet ; `origin/HEAD` est résolu vers sa cible (par exemple `origin/main`). Quand une ref de suivi existe, c'est elle qui est lue, jamais la branche locale du même nom (un `main` local en avance non poussé n'est pas lu ; la skill fait un `fetch` avant) ; sans remote, c'est la branche locale (`main`, `master`). Dans un compagnon : la branche courante du compagnon, résolue dans le compagnon, jamais par `defaultBaseRef` du projet.
- **Branche de base d'un chantier** : la branche d'intégration de l'EPIC à branche d'intégration le plus proche en remontant ses parents (`workItemBase`), choisie entre sa ref locale et sa ref distante comme le fait `integrationRefChoice` (la branche courante compte toujours comme ref locale existante, même jamais poussée) ; sinon la branche de référence. Dans un compagnon, toujours la branche courante du compagnon. Quand `workItemBase` se replie sur la branche de référence (parent introuvable, cycle `rel_parent`, dossier d'EPIC introuvable), le repli est signalé (`base-fallback`).
- **Arbre lu** : celui de la ref de la branche de base ; quand cette branche est la branche courante (branche de référence, branche d'intégration ou branche du compagnon), l'arbre commité de `HEAD`, jamais le disque.
- **Projection de l'index sur une ref** : chaque chantier prend pour version « ici » (`statusHere`, `describeRelation`) sa version dans l'arbre de la ref, ou aucune s'il en est absent. Les autres versions restent connues : la version commitée de la branche courante compte, sous son nom, parmi les branches où vit le chantier ; la version du disque compte dans l'union des liens et rend le chantier connu (jamais « introuvable ») ; quand elle diffère de la version commitée, ou qu'il n'y a pas de version commitée, elle est rangée parmi les branches sous le nom de la branche courante avec le marqueur « non commitée ». Seule une cause de blocage l'écarte de ses `branches` et en tire `uncommitted: true`.
- **Livrée** : statut `done` dans l'arbre lu de la branche de base du chantier candidat (dans un compagnon, `done` veut dire clos par atelier, ADR 0017).
- **Causes de blocage**, par dépendance non livrée, dans cet ordre : `abandoned` (statut `abandoned` dans la version que montre `atelier list`) ; `not-in-base` (`done` dans au moins une version connue, avec les branches où elle l'est, et `uncommitted` vrai quand elle l'est sur le disque sans l'être dans un commit de la branche courante) ; `not-done` (avec le statut de la version que montre `atelier list`) ; `not-found` (inconnue de l'index). Pour un chantier dont la branche de base est une branche d'intégration divergée de son remote (`diverged`) ou introuvable (`missing`) : une seule cause, `base-unavailable`, avec la branche et cette raison, sans juger ses dépendances ; la sortie texte dit l'action attendue (synchroniser par une fusion, ou récupérer / pousser la branche).

Configuration, dans `.claude/atelier.json` (celui du compagnon dans un projet suivi par un compagnon), toutes deux facultatives :

- `wipLimit` : entier strictement positif.
- `epicPriority` : liste ordonnée d'identifiants d'EPIC, le plus prioritaire d'abord ; casse ignorée, premier rang retenu pour un identifiant en double, `[]` équivaut à l'absence de priorité.

Une valeur invalide est ignorée et signalée par un message clair sur la sortie d'erreur ; la commande sort quand même en code 0 (décision de l'EPIC-73 du 2026-12-07). Un EPIC inconnu de `epicPriority` est signalé et le reste de l'ordre s'applique.

Tri de chaque liste : rang, dans `epicPriority`, du premier EPIC ancêtre (en remontant `rel_parent`, arrêt sur un cycle) qui y figure ; puis numéro d'identifiant ; puis identifiant (ordre alphabétique) à numéro égal. Les chantiers sans EPIC listé viennent après, par numéro.

Branche de référence introuvable : message clair sur la sortie d'erreur, avertissement `no-reference-branch` ; seuls les chantiers dont la branche de base est une branche d'intégration sont jugés (liste partielle) ; code 0.

`--ready` ne se combine qu'avec `--json` : avec un mot de recherche, `--status`, `--type`, `--parent`, `--all` ou `--sort`, la commande refuse par un message clair et sort en code 1. Sans `--ready`, `atelier list` garde exactement sa sortie actuelle.

Le JSON de `--ready` a déjà la forme de la future section `ready` du modèle de `atelier overview --json` (EPIC-73, AC-17) : des données et des codes, aucun texte affiché.

Hors périmètre :

- La page HTML, `atelier overview` et le type TypeScript du modèle (lot 2 de l'EPIC-73).
- `atelier list --problems` et l'avertissement actuel de `list` sur les dossiers multiples (lot 4).
- Filtrer les prêts et les bloqués (par type, par EPIC, par mot).
- Choisir entre deux chantiers prêts : la commande trie, l'humain décide.
- Lire les dépendances dans le plan d'un EPIC : seules comptent celles de `rel_depends_on`.
- Une limite de travaux en cours par personne.

## 3. Points techniques identifiés
<!-- Fichiers / couches concernés, contraintes, dépendances. Optionnel. -->

- **Projection de l'index sur une ref** : `lib/relations.mjs` ; elle doit permettre que `statusHere`, `describeRelation`, `followUpCiters`, `relationCloseProblems`, `openFollowUps` s'appliquent sans nouvelle règle (lots 3 et 6). Aujourd'hui la version du disque vit dans `here` et la branche courante est exclue de `branches` (`workItemIndex`) : la projection doit la reverser dans `branches`. `relations.mjs` fait ~285 lignes : scinder (`relations-<sous-domaine>.mjs`) si l'ajout dépasse 400.
- L'index (`workItemIndex`, `lib/cli/relations.mjs`) lit déjà toutes les refs locales et distantes sauf la branche courante (lue sur le disque) et les symrefs (`origin/HEAD`) : la projection sur une ref déjà indexée ne coûte aucun appel git ; `origin/HEAD` se résout d'abord vers sa cible ; l'arbre commité de `HEAD`, quand la branche de base est la branche courante, demande une lecture de plus. L'existence des refs locale et distante d'une branche d'intégration se lit dans l'index, la branche courante (absente de l'index) étant tenue pour existante en local. Savoir si une version du disque est commitée demande l'arbre commité de `HEAD` : la même lecture unique.
- Calcul des prêts, bloqués, limite et tri : nouveau module pur (`lib/ready.mjs`), entrées / sorties dans `lib/cli/list.mjs` (ou `lib/cli/ready.mjs`) ; réutilise `shownVersions`, `workItemSteps`, `workItemBase`, `integrationRefChoice`, `defaultBaseRef`.
- Arguments : `parseListArguments` (`lib/list.mjs`) accepte `--ready` et refuse les combinaisons interdites.
- Configuration : `wipLimit` et `epicPriority` lues de la configuration chargée par `requireConfig` ; validation pure, sans valeur par défaut dans `DEFAULT_CONFIG`.
- Skill `plugins/atelier/skills/list/SKILL.md` (dont la ligne qui range « par dépendance » parmi les filtres impossibles) ; site : `site/reference/commandes.md`, `site/reference/configuration.md`.
- ADR qui précise l'ADR 0001 dans `docs/decisions/`.

## 4. Questions ouvertes
<!-- Questions à trancher avant ou pendant la conception. Les réponses vont dans decisions.md. Optionnel. -->

## 5. Critères d'acceptation
<!-- Format : - [ ] AC-1 : Étant donné …, quand …, alors …
Chacun vérifiable : par un test automatique, ou par le moyen observable que la spec nomme (revue, CI, déploiement, mesure). Penser aux cas limites : vide, doublon, hors-ligne, utilisateur non autorisé, grand volume.
Questions si manquant : chaque critère peut-il devenir un test, ou se vérifier par un moyen observable que la spec nomme ? Que se passe-t-il si la liste est vide, très grande, si l'utilisateur n'a pas le droit, si le réseau tombe ? -->

- [ ] AC-1 : Étant donné des chantiers à l'étape « brouillon » ou « à planifier » de `atelier list`, sans dépendance ou dont chaque dépendance de `rel_depends_on` (union de leurs versions) est `done` dans l'arbre lu de leur branche de base, et d'autres chantiers commencés, clos ou de type EPIC, quand l'utilisateur lance `atelier list --ready`, alors les premiers, et eux seuls, sont listés parmi les prêts. Un FEAT signé sans plan (« à planifier ») y figure. Une dépendance déclarée dans une seule version du candidat (une autre version l'a retirée) compte.
- [ ] AC-2 : Étant donné un chantier non commencé dont des dépendances ne sont pas livrées dans sa branche de base, quand l'utilisateur lance `atelier list --ready`, alors il est listé parmi les bloqués, avec, pour chaque dépendance non livrée et pour elle seule, sa cause : abandonnée (`abandoned` dans la version que montre `atelier list`) ; livrée mais pas dans la branche de base, avec les branches où elle est `done` (`done` dans une version connue, pas dans l'arbre lu) ; pas livrée, avec le statut de la version que montre `atelier list` ; introuvable (inconnue de l'index). Une dépendance qui relève de plusieurs causes prend la première dans cet ordre.
- [ ] AC-3 : Étant donné une dépendance qui ne vit que sur la branche courante et absente de la branche de base du candidat, quand l'utilisateur lance `atelier list --ready`, alors elle n'est jamais « introuvable » : `done` dans un commit de la branche courante, sa cause est « livrée mais pas dans la branche de base » avec la branche courante parmi ses branches ; `done` sur le disque seulement, même cause avec `uncommitted: true`, sans la branche courante dans ses branches, et en texte « done sur le disque, pas commitée » ; `draft`, sa cause est « pas livrée ».
- [ ] AC-4 : Étant donné un chantier dont un EPIC ancêtre a une branche d'intégration, et une dépendance `done` dans cette branche d'intégration mais pas dans la branche de référence (ou l'inverse), quand l'utilisateur lance `atelier list --ready`, alors la dépendance est jugée dans l'arbre de la branche d'intégration (la plus avancée entre ref locale et ref distante) : livrée dans le premier cas, « pas dans la branche de base » dans le second. Si cette branche d'intégration a divergé de son remote, ou n'existe ni en local ni en distant, le chantier est listé parmi les bloqués avec la seule cause « base indisponible », le nom de la branche et la raison (`diverged` ou `missing`), ses dépendances non jugées, et la sortie texte dit l'action attendue.
- [ ] AC-5 : Étant donné que la branche de base d'un candidat est la branche courante (branche de référence sans remote, ou branche d'intégration sur laquelle on travaille) et qu'une dépendance y est passée à `done` sur le disque sans être commitée, quand l'utilisateur lance `atelier list --ready`, alors la dépendance n'est pas livrée : la branche de base se lit dans l'arbre commité de `HEAD` ; sa cause est « livrée mais pas dans la branche de base » avec `uncommitted: true` et sans la branche de base parmi ses branches (en texte « done sur le disque, pas commitée »). Une branche d'intégration courante jamais poussée est une base existante, pas « base indisponible ».
- [ ] AC-6 : Étant donné un clone dont `origin/HEAD` pointe vers `origin/main`, une dépendance `done` dans `origin/main` et un `main` local en retard où elle ne l'est pas, quand l'utilisateur lance `atelier list --ready`, alors la dépendance est livrée : `origin/HEAD` est résolu vers sa cible et c'est elle qui est lue.
- [ ] AC-7 : Étant donné un dépôt dont la branche de référence est introuvable (ni `origin/HEAD`, ni `origin/main`, ni `origin/master`, ni `main`, ni `master`), quand l'utilisateur lance `atelier list --ready`, alors un message clair le dit sur la sortie d'erreur, aucun chantier jugé sur la branche de référence n'est listé ni prêt ni bloqué (ceux dont la base est une branche d'intégration le sont), la commande sort en code 0, et le JSON porte l'avertissement `no-reference-branch`.
- [ ] AC-8 : Étant donné un candidat dont `workItemBase` se replie sur la branche de référence (parent introuvable, cycle `rel_parent`, dossier d'EPIC introuvable), quand l'utilisateur lance `atelier list --ready`, alors il est jugé sur la branche de référence, et le repli est signalé sur la sortie d'erreur et dans le JSON par l'avertissement `base-fallback` (identifiant du candidat, raison `parent-not-found`, `parent-cycle` ou `epic-directory-not-found`, parent en cause).
- [ ] AC-9 : Étant donné `wipLimit` déclaré dans `.claude/atelier.json`, quand l'utilisateur lance `atelier list --ready`, alors la sortie donne le nombre de chantiers commencés (signés, pas clos, EPIC exclus, dans la version que montre `atelier list` ; un chantier `done` sur sa branche non fusionnée n'est plus compté) et la limite, et signale « limite atteinte » quand le nombre est supérieur ou égal à la limite. Sans `wipLimit`, la sortie texte ne dit rien des travaux en cours et le JSON a `limit: null`, `reached: false` et le nombre.
- [ ] AC-10 : Étant donné `wipLimit` qui n'est pas un entier strictement positif (`0`, `-1`, `2.5`, `"3"`, `true`, `null`), quand l'utilisateur lance `atelier list --ready`, alors un message clair nommant la clé et la valeur est écrit sur la sortie d'erreur, la limite est ignorée comme si elle n'était pas déclarée, la commande sort en code 0 et le JSON porte l'avertissement `invalid-wip-limit` avec la valeur.
- [ ] AC-11 : Étant donné `epicPriority` déclaré, quand l'utilisateur lance `atelier list --ready`, alors prêts et bloqués sont triés chacun par rang, dans `epicPriority`, du premier EPIC ancêtre (en remontant `rel_parent`) qui y figure, puis par numéro (FIX-8 avant FEAT-74), puis par identifiant à numéro égal ; les chantiers sans EPIC listé viennent après, par numéro. Sans `epicPriority` ou avec `[]`, tous sont triés par numéro. La casse est ignorée (`epic-73` vaut `EPIC-73`), un identifiant en double garde son premier rang, et un cycle `rel_parent` arrête la remontée sans bloquer la commande.
- [ ] AC-12 : Étant donné `epicPriority` qui nomme un identifiant inconnu de l'index ou qui n'est pas un EPIC, quand l'utilisateur lance `atelier list --ready`, alors un message clair le nomme sur la sortie d'erreur, le reste de l'ordre s'applique, la commande sort en code 0 et le JSON porte l'avertissement `unknown-epic` avec l'identifiant. Si `epicPriority` n'est pas une liste de chaînes, il est ignoré, signalé de même, avertissement `invalid-epic-priority` avec la valeur.
- [ ] AC-13 : Étant donné `atelier list --ready` accompagné d'un mot de recherche, de `--status`, `--type`, `--parent`, `--all` ou `--sort`, quand la commande est lancée, alors elle refuse par un message qui nomme l'option ou le mot en cause et sort en code 1 ; `--ready --json` est accepté. Sans `--ready`, la sortie texte et JSON de `atelier list` est inchangée (tests existants verts sans modification).
- [ ] AC-14 : Étant donné `atelier list --ready --json`, quand la commande est lancée, alors la sortie a exactement la forme de l'exemple JSON du §2 : `ready` et `blocked` (chantiers avec `id`, `type`, `title`, `status`, `step`, `location`, `parent` en liste ; un bloqué a ses `causes`, chacune avec `cause` et, selon le code, `dependency`, `status`, `branches`, `uncommitted`, `branch`, `reason`), `wip` (`limit`, `count`, `reached`) et `warnings` (`code` et ses champs, vide sans avertissement) ; aucune phrase affichée n'y figure (ni `stepLabel`, ni message), les titres des chantiers exceptés.
- [ ] AC-15 : Étant donné aucun chantier non commencé, quand l'utilisateur lance `atelier list --ready`, alors la sortie texte le dit en une ligne (précédée de la ligne des travaux en cours si `wipLimit` est déclaré), et le JSON a `ready` et `blocked` vides. Étant donné des bloqués mais aucun prêt (ou l'inverse), la section vide s'écrit « Prêts : aucun » (ou « Bloqués : aucun »).
- [ ] AC-16 : Étant donné un projet suivi par un dépôt compagnon, quand l'utilisateur lance `atelier list --ready`, alors les chantiers et la configuration (`wipLimit`, `epicPriority`) sont lus dans le compagnon, toutes les dépendances sont jugées dans l'arbre commité de `HEAD` de la branche courante du compagnon, sans branche d'intégration ni appel à la branche par défaut du projet, et rien n'est écrit dans le dépôt du projet ni dans le compagnon.
- [ ] AC-17 : Étant donné l'index des chantiers et une ref qu'il connaît, quand on le projette sur cette ref, alors chaque chantier présent dans l'arbre de la ref a pour statut « ici » (`statusHere`) son statut dans cette ref ; un chantier absent de la ref y est absent (statut `null`) avec les branches où il vit, la branche courante comprise quand il vit dans un commit de cette branche ou sur le disque (version du disque marquée « non commitée » quand elle diffère de la version commitée ou qu'il n'y en a pas) ; les liens restent l'union de toutes les versions, disque compris (ADR 0001) ; `describeRelation` et `relationCloseProblems` appliqués à l'index projeté jugent dans cette ref sans autre changement.
- [ ] AC-18 : Étant donné `/atelier:list` et une demande comme « quoi prendre ensuite », « les chantiers prêts » ou « ce qui est bloqué », quand la skill traduit la demande, alors elle lance `atelier list --ready` et relaie les avertissements de la sortie d'erreur ; pour une demande qui filtre les prêts ou les bloqués (« les FEAT prêts », « prêts dans EPIC-73 »), elle lance `--ready` sans filtre et dit que prêts et bloqués ne se filtrent pas. La page Référence > Commandes du site documente `--ready` et ses causes, la page Configuration `wipLimit` et `epicPriority`. Vérifié par revue.
- [ ] AC-19 : Étant donné l'ADR 0001 (statut jugé dans l'arbre courant), quand ce chantier est livré, alors un ADR accepté le précise pour la vue d'ensemble : statut jugé dans la branche de base ou de référence et non dans l'arbre courant, `origin/HEAD` résolu vers sa ref de suivi, arbre commité de `HEAD` quand c'est la branche courante, coût de l'AC-12 de l'EPIC-73 borné aux refs nommées par un chantier `done`. Vérifié par revue.

## 6. Non-fonctionnel
<!-- Une ligne chacun, ou « N/A » + raison.
Questions si manquant : qui peut lire / écrire quoi, et où l'autorisation est-elle vérifiée côté serveur ? Quel volume réaliste ? Comment l'utilise-t-on au clavier et au lecteur d'écran ? -->
- Sécurité / autorisation : N/A, commande locale en lecture seule sur un dépôt que l'utilisateur lit déjà ; elle n'écrit rien.
- Performance : nombre d'appels git indépendant du nombre de branches et de chantiers (ADR 0001), à 2 appels près par branche d'intégration utilisée : l'index existant, la résolution de la branche de référence (jusqu'à 5 `rev-parse` de `defaultBaseRef`, plus 1 pour la cible d'`origin/HEAD`), au plus une lecture de l'arbre commité de `HEAD`, et au plus 2 appels (`merge-base --is-ancestor`) par branche d'intégration utilisée, l'existence de ses refs étant lue dans l'index (la branche courante tenue pour existante en local) ; vérifié par revue du code.
- Accessibilité : sortie texte lisible sans couleur, causes en mots ; JSON pour les autres outils.
- Données personnelles : N/A, aucune donnée nouvelle : identifiants, titres, statuts et branches déjà lus par `atelier list`.
- Compatibilité : Node ≥ 22, Linux et Windows (CI), projet simple et compagnon ; sans `--ready`, `atelier list` inchangé.

## 7. Données de test
<!-- Jeux de données, comptes, cas à reproduire. Optionnel. -->

Dépôts de fixture avec : branche par défaut seule (sans remote, avec remote sans `origin/HEAD`, avec `origin/HEAD` et un `main` local en retard), branche d'intégration d'EPIC (locale en avance, distante en avance, divergée, absente, branche courante avec changement non commité, branche courante jamais poussée), dépendance qui ne vit que sur la branche courante (commitée `done`, `done` sur le disque seulement), dépendance `done` sur sa seule branche, dépendance abandonnée, dépendance inconnue, dépendance retirée dans une seule version du candidat, candidat dont deux versions déclarent des parents différents, FEAT signé sans plan, parent introuvable et cycle `rel_parent`, EPIC imbriqués pour le tri, configuration avec `wipLimit` et `epicPriority` valides et invalides (casse, doublon, liste vide), compagnon.

## Amendements
<!-- Après signature : une entrée datée par modification de la spec (date, quoi, pourquoi). -->
- 2026-12-07 : version du disque dans l'index projeté rangée parmi les branches, sous le nom de la branche courante, avec le marqueur « non commitée » ; seule une cause de blocage l'écarte de ses `branches` (définition « Projection de l'index sur une ref », AC-17). Pourquoi : la définition du §2 et l'AC-17 se contredisaient (relevé par le planner) ; ranger cette version parmi les branches garde `describeRelation` et `relationCloseProblems` inchangés pour les lots 3 et 6.
- 2026-12-07 : tests rouverts (gel quitté : d17d15f) : ordre attendu incompatible avec le tri de branchesOf (relations-projection.test.mjs l.43) ; setHeader commite, le done de FEAT-9 doit rester sur le disque sans commit (l.143)
- 2026-12-07 : tests regelés : e8540d1
- 2026-12-07 : tests rouverts (gel quitté : e8540d1) : OD1 et OD3 : disque identique au commit hors liste des fichiers ; OD2 et OD3 : index brut sans entrée pour un chantier seulement dans HEAD
- 2026-12-07 : tests regelés : 3f81c0a
- 2026-12-08 : tests rouverts (gel quitté : e867f0f) : RD10, RD11, RD13 (revue 1 tranche 4) et OD18 avancé de la tranche 5 : tests manquants
- 2026-12-08 : tests regelés : 34821e5
- 2027-01-01 : `tdd: yes` retiré de l’en-tête, qui ne porte plus la conduite du chantier (ADR 0071, FEAT-152)
