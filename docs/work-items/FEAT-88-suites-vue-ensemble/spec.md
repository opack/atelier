---
id: FEAT-88
type: FEAT
title: Suites des bilans dans la vue d'ensemble
status: done
branch: feat/FEAT-88-suites-vue-ensemble
created_at: 2026-12-07
signed_by: Opack
signed_at: 2026-12-09
rel_parent: EPIC-73
rel_depends_on: FEAT-87
slice_tdd: 
tests_commit: 
slice: work-item
slice_base: f130c06dde16c3fdbaa95d2e6653d24edd90a3e8
last_slice: 4
reviewed_commit: df9cfe190e1602d8e42ca65e8283a0a56b0a5594
done_at: 2026-12-10
---

# FEAT-88 Suites des bilans dans la vue d'ensemble

## 1. Contexte
<!-- Pourquoi maintenant ? Qui est concerné ? Quel problème (pas la solution) ?
Questions si manquant : quel problème utilisateur, observé où ? Que se passe-t-il si on ne fait rien ? -->

Lot 3 de l'EPIC-73 (vue d'ensemble des chantiers), voir son `plan.md` et son `decisions.md`. AC de l'EPIC couverts : AC-10.

Objectif : La vue d'ensemble montre les suites ouvertes ou en cours des bilans, jugées par les fonctions de `atelier follow-ups` appliquées à l'arbre de la branche de référence ; `atelier follow-ups` ne change pas.

Aujourd'hui, les suites des bilans ne se voient que par `atelier follow-ups` (ou `/atelier:follow-ups`), qui les juge dans l'arbre courant : sur une branche de chantier, une suite fermée sur cette branche paraît fermée alors qu'elle ne l'est pas encore dans la branche de référence, et une suite ouverte par un bilan pas encore fusionné apparaît déjà. La vue d'ensemble (FEAT-87) montre l'état du projet tel qu'il est livré : elle doit donc juger les suites dans la branche de référence, comme elle juge déjà les statuts (ADR 0025). Sans cette section, l'utilisateur garde deux outils pour une même question, et rien dans la page ne dit quoi reprendre des bilans passés.

## 2. Description
<!-- Comportement attendu, du point de vue de l'utilisateur. Hors périmètre explicite.
Questions si manquant : qu'est-ce qui est hors périmètre ? Quelle est la plus petite version utile ? -->

Le modèle de `atelier overview --json` gagne une section `followUps` : les suites ouvertes ou en cours des bilans des chantiers `done`, jugées dans l'arbre de la branche de référence. Chaque entrée est exactement ce que rend `atelier follow-ups --json` (`id`, `origin`, `text`, `state`, `closedAt`, `by`), calculée par les mêmes fonctions (`openFollowUps`, `followUpCiters`) appliquées à :

- l'index projeté sur la branche de référence (`projectIndex`, déjà calculé par le modèle pour `awaitingDelivery`) : les chantiers d'origine sont ceux qui sont `done` dans cette branche, et les chantiers qui citent une suite par `rel_origin` sont jugés par leur statut dans cette branche, leurs `branches` étant celles où on les trouve hors d'elle ;
- les `report.md` lus dans l'arbre de la branche de référence (jamais sur le disque).

La page affiche une section « Suites ouvertes », après « Prêts et bloqués » et avant « Relations ».

Hors périmètre :
- Tout changement de `atelier follow-ups`, de `/atelier:follow-ups` et de `atelier close-follow-up` : ils jugent toujours dans l'arbre courant.
- Les fermetures mal formées (`malformed`) : `atelier follow-ups --json` ne les rend pas, le modèle non plus. Hors périmètre de l'EPIC aussi : `atelier follow-ups` les signale et `close-check` refuse un bilan qui en contient ; une suite à la fermeture mal formée paraît donc ouverte dans la page.
- Toute mise en forme du texte d'une suite (Markdown non interprété), tout filtre ou tri dans la page (JavaScript de page à partir du lot 4).
- La factorisation des lecteurs de `report.md` de l'arbre courant (FEAT-45/F1, en cours dans TEC-60) : ce chantier lit dans un arbre git, pas sur le disque.

## 3. Points techniques identifiés
<!-- Fichiers / couches concernés, contraintes, dépendances. Optionnel. -->

- `lib/overview.mjs` : une ligne d'assemblage `followUps`, à partir de l'index projeté et des textes des bilans fournis par l'appelant (fonction pure). `types/overview.d.ts` : type `FollowUp` et clé `followUps` ; `schemaVersion` reste 1 (section ajoutée, ADR 0024).
- `lib/cli/overview.mjs` (ou un module `lib/cli/` voisin) : lecture des `report.md` des chantiers `done` dans la branche de référence, par **un seul** `git cat-file --batch` en plus, quel que soit le nombre de bilans (`<ref>:<dossier des chantiers>/<dossier>/report.md`, `HEAD` quand la branche de référence est la branche courante, comme `projectIndex` prend sa version commitée). Le dossier d'un chantier est celui de sa version dans la branche de référence, qui peut différer de celui de l'arbre courant (dossier renommé d'une branche à l'autre).
- `lib/relations.mjs` : l'index ne garde aujourd'hui pas le dossier des versions de branche (`buildWorkItemIndex` ne retient qu'un dossier par chantier) ; chaque version de branche garde son `directory`, et l'index projeté prend celui de la version de la ref projetée (celui de `heads` pour la branche courante).
- `lib/overview-page.mjs` : fonction de rendu de la section, textes dans `TEXTS`, section ajoutée à `SECTIONS` ; le mécanisme `unavailable` existant affiche « non disponible » et gagne une table de phrases par raison (`TEXTS.unavailableReasons`, le code tel quel pour une raison inconnue), qui resservira aux lots suivants.
- Tests de FEAT-87 à adapter à l'étape des tests de ce chantier (`test/overview-command.test.mjs`) : `followUps` ajouté à la liste des clés de premier niveau, et `unavailable` attendu à `[{ section: 'followUps', reason: 'no-reference-branch' }]` sans branche de référence ; ce qu'ils vérifient d'autre ne change pas.
- Compagnon : la branche de référence est la branche du compagnon (comme pour `ready`) ; les bilans sont lus dans son arbre commité.
- Taille : `relations.mjs` (365 lignes) et `overview-page.mjs` (322 lignes) restent sous 400.
- ADR à respecter : 0024 (contrat en codes), 0025 (jugement dans la branche de référence), 0026 (git lu par la CLI), 0015 (`FIXED_NAMES.report`), 0009 (titre « Suites » par `VOCABULARY`, déjà dans `parseFollowUps`).

## 4. Questions ouvertes
<!-- Questions à trancher avant ou pendant la conception. Les réponses vont dans decisions.md. Optionnel. -->

Aucune.

## 5. Critères d'acceptation
<!-- Format : - [ ] AC-1 : Étant donné …, quand …, alors …
Chacun vérifiable : par un test automatique, ou par le moyen observable que la spec nomme (revue, CI, déploiement, mesure). Penser aux cas limites : vide, doublon, hors-ligne, utilisateur non autorisé, grand volume.
Questions si manquant : chaque critère peut-il devenir un test, ou se vérifier par un moyen observable que la spec nomme ? Que se passe-t-il si la liste est vide, très grande, si l'utilisateur n'a pas le droit, si le réseau tombe ? -->

- [ ] AC-1 : Étant donné un dépôt dont la branche de référence contient des chantiers `done` avec un bilan qui liste des suites, quand `atelier overview --json` est lancé, alors le modèle a une clé `followUps`, déclarée dans `types/overview.d.ts`, dont chaque entrée a exactement les clés `id`, `origin`, `text`, `state` (`open` ou `in-progress`), `closedAt` et `by` (`[{ id, branches }]`), dans l'ordre de `atelier follow-ups`, et `schemaVersion` vaut toujours 1.
- [ ] AC-2 : Étant donné une suite ouverte dans la branche de référence et fermée seulement sur la branche courante (ligne de fermeture commitée ou non, ou chantier qui la cite, absent de la branche de référence, passé `done` sur cette branche sans être fusionné), quand le modèle est calculé, alors la suite y figure ; dans le second cas, `state` vaut `in-progress` et `by` nomme ce chantier avec la branche courante dans `branches`.
- [ ] AC-3 : Étant donné un chantier `done` sur la branche courante mais pas dans la branche de référence, dont le bilan liste des suites, quand le modèle est calculé, alors aucune de ses suites n'y figure ; et étant donné un `report.md` modifié sur le disque sans être commité, alors le modèle reste celui de la version de la branche de référence ; et étant donné un chantier `done` dans la branche de référence dont le dossier porte un autre nom sur la branche courante, alors ses suites sont lues dans le bilan de son dossier de la branche de référence.
- [ ] AC-4 : Étant donné une suite citée par `rel_origin` par des chantiers dans la branche de référence, quand le modèle est calculé, alors : un chantier qui la cite `done` la ferme (elle ne figure pas) ; un chantier qui la cite ni `done` ni `abandoned` la met `in-progress`, avec `branches` vide, même s'il est `done` sur une autre branche ; un chantier qui la cite `abandoned` est ignoré ; une ligne de fermeture (faite ou écartée, datée) la ferme.
- [ ] AC-5 : Étant donné aucun chantier `done` avec des suites ouvertes ou en cours dans la branche de référence (aucun bilan, bilan « Aucune », toutes fermées), quand le modèle est calculé, alors `followUps` vaut `[]` et la page affiche « Aucune suite ouverte. ».
- [ ] AC-6 : Étant donné un dépôt sans branche de référence, quand le modèle est calculé, alors `followUps` vaut `[]` et `unavailable` contient `{ section: 'followUps', reason: 'no-reference-branch' }` ; la page affiche la section « Suites ouvertes » comme non disponible, avec la raison « branche de référence introuvable ».
- [ ] AC-7 : Étant donné un projet en mode compagnon, quand le modèle est calculé, alors les suites sont jugées dans l'arbre commité de la branche du compagnon, avec les mêmes règles.
- [ ] AC-8 : Étant donné un modèle fourni (sans dépôt git), quand la page est générée, alors la section « Suites ouvertes » vient après « Prêts et bloqués » et avant « Relations », son titre porte le nombre de suites, et chaque suite montre sa référence (`<ID>/Fn`), son texte, son état (« ouverte » ou « en cours »), la date de clôture du chantier d'origine (`closedAt`, « date inconnue » quand elle est vide), et pour une suite en cours chaque chantier qui la cite avec ses branches (ou « branche de référence » quand elles sont vides) ; un texte qui contient `</script>`, `"`, `&` ou U+2028 est échappé, dans la section comme dans le modèle embarqué.
- [ ] AC-9 : Étant donné `atelier follow-ups` et `atelier close-follow-up`, quand ce chantier est livré, alors leurs tests existants passent sans modification (vérifié par la revue du diff des tests et la CI).
- [ ] AC-10 : Étant donné un dépôt avec N bilans à lire dans la branche de référence, quand `atelier overview --json` est lancé, alors le nombre d'appels à git ne dépend pas de N : au plus un appel de plus qu'avant ce chantier, aucun quand il n'y a aucun bilan à lire (vérifié par un test qui compte les appels à git pour N = 1 et N = 3). La durée de `atelier overview --json` sur ce dépôt, avant et après, est mesurée et consignée dans le bilan à titre d'information, sans seuil.
- [ ] AC-11 : Étant donné la page Référence > Commandes du site et la skill `/atelier:overview`, quand ce chantier est livré, alors elles décrivent la section `followUps` du modèle et la section « Suites ouvertes » de la page (vérifié par revue).

## 6. Non-fonctionnel
<!-- Une ligne chacun, ou « N/A » + raison.
Questions si manquant : qui peut lire / écrire quoi, et où l'autorisation est-elle vérifiée côté serveur ? Quel volume réaliste ? Comment l'utilise-t-on au clavier et au lecteur d'écran ? -->
- Sécurité / autorisation : le texte des suites vient de branches que n'importe qui peut pousser : échappé par l'utilitaire unique de la page (AC-8).
- Performance : au plus un `git cat-file --batch` de plus, quel que soit le nombre de bilans (AC-10).
- Accessibilité : liste HTML sémantique (`<ul>`/`<li>`), état écrit en toutes lettres, jamais porté par la seule couleur.
- Données personnelles : aucune adresse mail ; les textes des bilans sont publiés tels qu'écrits (EPIC-73, AC-6).
- Compatibilité : section ajoutée au contrat, `schemaVersion` inchangé (ADR 0024) ; Linux et Windows, Node 22 et 24 (CI).

## 7. Données de test
<!-- Jeux de données, comptes, cas à reproduire. Optionnel. -->

Dépôts jetables des tests existants de la vue d'ensemble (branche de référence `main`, branche de chantier) : un chantier `done` dans `main` avec un bilan à trois suites (une ouverte, une citée par un chantier en cours sur une autre branche, une fermée par une ligne), un chantier `done` seulement sur la branche courante, un citeur `abandoned`. Sur ce dépôt, avec `main` égal à `origin/main`, `atelier follow-ups` lancé sur `main` doit donner les mêmes suites que la section du modèle pour `id`, `origin`, `text`, `state`, `closedAt` et les `by[].id` (les `by[].branches` diffèrent : le modèle compte la branche courante parmi les autres branches).

## Amendements
<!-- Après signature : une entrée datée par modification de la spec (date, quoi, pourquoi). -->
- 2027-01-01 : `tdd: yes` et `supervision: full` retirés de l’en-tête, qui ne porte plus la conduite du chantier (ADR 0071, FEAT-152)
