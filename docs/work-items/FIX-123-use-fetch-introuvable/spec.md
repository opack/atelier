---
id: FIX-123
type: FIX
title: atelier use récupère le remote quand le chantier est introuvable
status: draft
tdd: yes
supervision: light   # full | light | minimal : vide = défaut du projet (full), fixé à la signature
branch: fix/FIX-123-use-fetch-introuvable
created_at: 2026-12-17
source: test de l'utilisateur après la fusion de FEAT-119 (opack/atelier#97), session cloud
rel_origin: FEAT-119
signed_by:
signed_at:
spec_reviewed_at: 2026-12-17
---

# FIX-123 atelier use récupère le remote quand le chantier est introuvable

## 1. Problème
<!-- Observé, attendu, impact (qui, combien, gravité), source (lien Sentry / issue, release, plateforme). -->
- Observé : dans une session cloud neuve, sur la branche imposée `claude/festive-bell-3pjhuh`, `/atelier:use TEC-71` refuse : « TEC-71 est introuvable dans l’arbre courant et dans les branches connues : vérifie l’identifiant, ou lance « git fetch » si le chantier vit sur un autre poste. » Après un `git fetch`, `origin/tec/TEC-71-ton-documentation-site` existe et porte TEC-71.
- Attendu : `atelier use TEC-71` trouve le chantier sans geste préalable et rend la bascule vers sa branche officielle (FEAT-119, AC-3).
- Impact : le cas d'usage visé par FEAT-119 (reprendre un chantier depuis une session cloud, dont la copie de travail vient d'être clonée) échoue à la première tentative, pour tout utilisateur en cloud ; contournable par un `git fetch` à la main, que la skill ne peut pas décider seule (ADR 0026).
- Source : essai de l'utilisateur sur la version 0.39.0, juste après la fusion de FEAT-119.

## 2. Reproduction
<!-- Étapes, environnement, données, compte. Reproduit en local : oui / non (si non : comment prouvera-t-on la correction ?).
Question si manquant : arrive-t-on à reproduire ? Sinon, quel signal prouvera que c'est corrigé ? -->
1. Un dépôt `origin` dont une branche `b` porte X (version qui se déclare : `branch: b`).
2. Un clone qui n'a pas encore récupéré `b` (pas de `origin/b`), sur une autre branche.
3. `atelier use X` : refus « introuvable » (AC-12 de FEAT-119), alors que `git fetch origin` ferait apparaître `origin/b`.

Reproduit en local : oui, avec deux dépôts jetables (helpers de `test/`).

## 3. Cause probable
<!-- Hypothèse AVEC sa preuve (ligne de code, trace, breadcrumb). Confiance : forte / moyenne / faible.
Question si manquant : qu'est-ce qui prouve la cause, au-delà de l'intuition ? -->
`atelier use` ne lit que les refs déjà connues (locales et distantes récupérées) ; quand X n'y est pas, il rend `unknownRefusal` (`plugins/atelier/lib/pointer.mjs`) qui conseille un `git fetch` au lieu de le faire. C'est le comportement spécifié par AC-12 de FEAT-119 : la cause est dans la spec, pas dans le code. Une session cloud démarre sur une copie de travail qui ne connaît pas les autres branches : le refus y est la règle. Confiance : forte (refus observé, branche trouvée après fetch).

## 4. Solution proposée
<!-- Correction de la cause, pas du symptôme (sinon le dire et pourquoi). Fichiers touchés.
Questions si manquant : corrige-t-on la cause ou le symptôme ? Des données déjà corrompues sont-elles à réparer ? -->
- Quand X est introuvable dans l'arbre courant et dans les branches connues, `atelier use X` (et `--here`) lance lui-même `git fetch <remote>`, le remote étant celui que désigne la règle du remote (le même que pour AC-3), puis cherche X une seconde fois, une seule. Trouvé : la commande continue comme si X avait été connu (bascule, refus, avertissements). Toujours introuvable : le refus actuel, sans conseil de `git fetch` (il vient d'être fait). Fetch en échec (réseau, droits) : le refus actuel, avec le message d'erreur de git.
- Sans remote désigné (aucun remote, ou plusieurs sans choix possible) : aucun fetch, refus actuel (le message de la règle du remote dit quoi régler quand il y a plusieurs remotes).
- Le fetch n'a lieu que sur ce chemin : un `use` qui trouve X ne touche pas au réseau.
- En compagnon : le fetch porte sur le dépôt où vivent les chantiers (le compagnon, son remote), puis sur le projet (branches de code) avant la seconde recherche.
- `atelier move X` sur le chemin introuvable (branche officielle introuvable, ou cible absente des branches connues) : même récupération, une fois, avant le refus (décision de l'utilisateur au cadrage).
- Clone superficiel (cas des sessions cloud) : après le fetch, si un test d'ancêtre de la règle de la branche officielle ne peut pas conclure faute d'historique, le refus le dit et donne le remède `git fetch --unshallow`, comme le fait déjà `mergeBaseMissingMessage` ; la CLI n'approfondit pas l'historique d'elle-même (décision de l'utilisateur au cadrage : un téléchargement lourd ne se lance pas d'office).
- Fichiers touchés : `lib/cli/pointer-use.mjs` (fetch et seconde lecture), `lib/cli/pointer-move.mjs` le cas échéant, `lib/pointer.mjs` (texte du refus), `lib/cli/remote.mjs` ou son équivalent pour le remote désigné, skill `use` (le conseil de fetch disparaît), site (`reference/commandes.md`, `reference/limites.md`). Décision de portée projet : un ADR qui complète l'ADR 0050 (`use` et `move` récupèrent le remote sur le chemin introuvable, une fois, jamais ailleurs ; pas d'approfondissement d'office d'un clone superficiel), proposé à la conception.
- Données à réparer : aucune.

## 5. Critère de non-régression
<!-- Format : - [ ] AC-1 : Étant donné …, quand …, alors … (le test échoue avant la correction). -->
- [ ] AC-1 : Étant donné X porté seulement par une branche `b` du remote désigné, pas encore récupérée dans le clone, quand on lance `atelier use X --json`, alors la commande récupère le remote et rend l'action `["switch", "-c", "b", "--track", "<remote>/b"]`, sans refus.
- [ ] AC-2 : Étant donné le même cas, quand on lance `atelier use X --here`, alors la commande récupère le remote et se conduit comme si `<remote>/b` avait été connu au départ (fast-forward ou refus selon AC-17 de FEAT-119).
- [ ] AC-3 : Étant donné un identifiant absent de l'arbre courant, des branches connues et du remote, quand on lance `atelier use X`, alors la commande récupère le remote une fois puis refuse, sans conseiller `git fetch`.
- [ ] AC-4 : Étant donné X introuvable et un fetch qui échoue (remote injoignable), quand on lance `atelier use X`, alors la commande refuse avec le refus « introuvable » et l'erreur de git, sans modifier le pointeur ni la spec.
- [ ] AC-5 : Étant donné X introuvable et aucun remote désigné (aucun remote, ou plusieurs sans choix), quand on lance `atelier use X`, alors aucun fetch n'est lancé et la commande refuse comme aujourd'hui.
- [ ] AC-6 : Étant donné X présent dans l'arbre courant ou dans les branches connues, quand on lance `atelier use X`, alors aucun fetch n'est lancé.
- [ ] AC-7 : Étant donné le mode compagnon et X porté seulement par une branche du remote du compagnon pas encore récupérée, quand on lance `atelier use X`, alors la commande récupère le compagnon (et le projet) puis rend la bascule.
- [ ] AC-8 : Étant donné un clone superficiel où, après le fetch, la règle de la branche officielle ne peut pas conclure faute d'historique, quand on lance `atelier use X`, alors la commande refuse en le disant et en donnant `git fetch --unshallow`.
- [ ] AC-9 : Étant donné X dont la branche officielle n'est connue qu'après récupération du remote désigné, quand on lance `atelier move X` (sans cible, ou avec une cible présente seulement sur le remote), alors la commande récupère le remote une fois puis se conduit comme si ses refs avaient été connues au départ ; sans remote désigné ou si le fetch échoue, elle refuse comme aujourd'hui (avec l'erreur de git en cas d'échec).
- [ ] AC-10 : Étant donné le site et les skills `use` et `move`, quand on les relit, alors ils décrivent la récupération du remote sur le chemin introuvable, ne demandent plus de `git fetch` préalable, et l'ADR 0050 complété ne dit plus que `move` ne récupère pas le remote. Vérifié à la revue.

## 6. Notes complémentaires
<!-- Hors périmètre, contournement temporaire, communication utilisateur, autres endroits où ce schéma existe. Optionnel. -->
- Contournement temporaire : `git fetch` à la main, puis `/atelier:use X`.
- Hors périmètre : approfondir l'historique d'un clone superficiel automatiquement ; un fetch systématique à chaque `use`.
- Autres endroits du même schéma : `atelier move` sur le chemin introuvable (ADR 0050 : « `move` ne récupère pas le remote ») ; `/atelier:new` fait déjà son `git fetch` avant `next-id`.

## Amendements
<!-- Après signature : une entrée datée par modification de la spec. -->
