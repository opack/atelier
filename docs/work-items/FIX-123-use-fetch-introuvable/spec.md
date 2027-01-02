---
id: FIX-123
type: FIX
title: atelier use récupère le remote quand le chantier est introuvable
status: done
branch: fix/FIX-123-use-fetch-introuvable
created_at: 2026-12-17
source: test de l'utilisateur après la fusion de FEAT-119 (opack/atelier#97), session cloud
rel_origin: FEAT-119
signed_by: Opack
signed_at: 2026-12-17
spec_reviewed_at: 2026-12-17
slice_tdd: 
adrs_reviewed: 0052
tests_reviewed_at: 
tests_commit: 9e63521
slice: work-item
overfit_checked_at: 
slice_base: 38bd86a530cb110bdf9beeff60044f4825741f9e
last_slice: 2
reviewed_commit: 07c59bd7eb0fbf399d8268f818237e704523bef2
done_at: 2026-12-17
---


# FIX-123 atelier use récupère le remote quand le chantier est introuvable

## 1. Problème
<!-- Observé, attendu, impact (qui, combien, gravité), source (lien Sentry / issue, release, plateforme). -->
- Observé : dans une session cloud neuve, sur la branche imposée `claude/festive-bell-3pjhuh`, `/atelier:use TEC-71` refuse : « TEC-71 est introuvable dans l’arbre courant et dans les branches connues : vérifie l’identifiant, ou lance « git fetch » si le chantier vit sur un autre poste. » Après un `git fetch`, `origin/tec/TEC-71-ton-documentation-site` existe et porte TEC-71.
- Attendu : `atelier use TEC-71` trouve le chantier sans geste préalable et rend la bascule vers sa branche officielle (FEAT-119, AC-3).
- Impact : le cas d'usage visé par FEAT-119 (reprendre un chantier depuis une session cloud, dont la copie de travail vient d'être clonée) échoue à la première tentative, pour tout utilisateur en cloud ; contournable par un `git fetch` à la main avant `/atelier:use`.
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
`atelier use` ne lit que les refs déjà connues (locales et distantes récupérées) ; quand X n'y est pas, il rend `unknownRefusal` (`plugins/atelier/lib/pointer.mjs`), qui conseille un `git fetch` au lieu de le faire. C'est le comportement spécifié par AC-12 de FEAT-119 : la cause est dans la spec, pas dans le code. Une session cloud démarre sur une copie de travail qui ne connaît pas les autres branches : le refus y est la règle. Confiance : forte (refus observé, branche trouvée après fetch).

## 4. Solution proposée
<!-- Correction de la cause, pas du symptôme (sinon le dire et pourquoi). Fichiers touchés.
Questions si manquant : corrige-t-on la cause ou le symptôme ? Des données déjà corrompues sont-elles à réparer ? -->
**Quand récupérer.** Seulement sur un chemin « introuvable », une seule fois par commande, puis une seconde lecture des refs ; jamais quand le chantier et sa branche sont trouvés du premier coup (aucun accès réseau sur le chemin courant) :
- `atelier use X` et `use X --here`, hors compagnon : avant tout refus « introuvable », qu'il s'agisse d'un X absent de l'arbre courant et des branches connues (`unknownRefusal`) ou d'une branche officielle introuvable (aucune version connue qui se déclare, ou X seulement sur des refs écartées) (SD2).
- `atelier move X` : dès que la règle rend « branche officielle introuvable », avant tout refus et avant tout déplacement « remède » de l'ADR 0050 (depuis une branche qui porte X) (SD8) ; et, avec une cible, quand la cible est absente des refs connues ou présente seulement sur des refs écartées (comme X pour `use`, SD2), avant de la créer (SD3). En compagnon, `move` suit la même puce que `use` ci-dessous. `use` ne récupère pas quand `branch:` est vide : c'est le premier rattachement, qui suit `/atelier:new`, lequel a déjà fait son fetch.
- En compagnon : jamais de fetch du compagnon, dont la CLI ne lit que l'arbre de travail (ADR 0018, 0050). Si X est absent du compagnon, le refus actuel reste. Si X est dans le compagnon et que sa branche déclarée `b` manque dans le projet, la CLI récupère le remote du projet que la règle du remote donne pour `b`, puis relit (SB1).

**Quel remote** (SD5). Pour un X inconnu ou une branche officielle introuvable : le remote de la branche par défaut, celui que la règle du remote donne à une branche sans suivi (`remoteOfBranchFunction`, `lib/cli/remote.mjs`), le seul sur lequel la seconde lecture retient `<remote>/b`. Pour la branche déclarée en compagnon : le remote que la règle donne pour `b`. Pour une cible de `move` : le remote que la règle donne pour la cible.

**Comment récupérer** (SD1). La CLI lance elle-même `git fetch --quiet --no-prune <remote>`, sans invite (`GIT_TERMINAL_PROMPT=0`), dans un délai propre au fetch, une constante nommée de 60 secondes (plus long que les 8 secondes du push de `commit-docs` : un premier fetch d'un clone cloud ramène toutes les branches) (SD9), sans rien écrire sur la sortie standard (la sortie `--json` reste intacte). `--no-prune` : un réglage `fetch.prune` effacerait sinon des refs distantes qui servent de preuve à `/atelier:branches`. C'est un écart à l'alternative rejetée de l'ADR 0026 (« confier à la CLI les commandes git qui agissent ») : un fetch ne touche ni l'arbre, ni les branches locales, ni le remote, ne demande aucun accord, et rendu en action à la skill il obligerait à une seconde passe que la règle des skills traite comme une erreur ; l'ADR proposé le justifie.

**Après la récupération.**
- Trouvé : la commande continue comme si les refs avaient été connues au départ (bascule, refus, avertissements).
- Toujours introuvable : le refus actuel, sans conseil de `git fetch` (il vient d'être fait).
- Fetch en échec (réseau, droits) : le refus actuel, avec le message d'erreur de git ; délai dépassé (git arrêté, sans message à citer) : le refus le dit et garde le remède d'un `git fetch` à la main (SD9) ; pour une cible de `move`, refus aussi (la cible existe peut-être sur le remote : la créer en local la ferait diverger).
- `move` sur le chemin introuvable : le déplacement « remède » n'est pas un refus. Si la récupération n'aboutit pas (toujours introuvable, fetch en échec, délai dépassé, aucun remote, plusieurs remotes sans choix), il a lieu comme aujourd'hui ; l'erreur de git, le délai dépassé ou le message de la règle du remote sort en avertissement `atelier : …` (aucun avertissement quand le dépôt n'a pas de remote, ni quand la seconde lecture est faite sans rien trouver).
- Aucun remote : aucun fetch ; refus sans conseil de `git fetch` ; une cible de `move` est créée comme aujourd'hui. Plusieurs remotes sans choix possible : aucun fetch ; refus avec le message de la règle du remote (`remote-unchosen`) (SD6), y compris pour une cible de `move` absente des refs connues, qu'il ne crée plus en local dans ces dépôts (SD10).

**Clone superficiel** (SD4). Si le dépôt est superficiel (`git rev-parse --is-shallow-repository`, comme `lib/cli/integration.mjs`) et qu'un refus repose sur un test d'ancêtre (branche officielle ambiguë, divergée de son remote, `HEAD` qui ne contient pas la version officielle pour `--here` et `move`), le refus ajoute le conseil `git fetch --unshallow`, qu'il y ait eu un fetch ou non. La CLI n'approfondit pas l'historique d'elle-même (décision de l'utilisateur au cadrage).

**ADR** (SB2). L'ADR 0050 n'est pas modifié : sa conséquence « `move` ne récupère pas le remote » reste vraie hors du chemin introuvable. Un ADR proposé à la conception le complète, sans le remplacer : `use` et `move` récupèrent le remote une fois sur le chemin introuvable, jamais ailleurs ; pas d'approfondissement d'office d'un clone superficiel ; pourquoi ce fetch se fait dans la CLI malgré l'ADR 0026.

**Fichiers touchés** : `lib/cli/pointer-use.mjs`, `lib/cli/pointer-move.mjs`, `lib/cli/pointer-official.mjs` (fetch et seconde lecture, compagnon compris), `lib/pointer.mjs` et `lib/pointer-move.mjs` (textes des refus, conseil `--unshallow`), `lib/cli/remote.mjs` (remote à récupérer), skills `use` et `move` (plus de `git fetch` préalable conseillé), site (`reference/commandes.md`, `reference/limites.md`, `projet/compagnon.md`). Le test `[FEAT-119 AC-12]` de `test/pointer-use-guards.test.mjs` (dépôt sans remote, qui attend le conseil de `git fetch`) change avec AC-5, par réouverture des tests.

**Données à réparer** : aucune.

## 5. Critère de non-régression
<!-- Format : - [ ] AC-1 : Étant donné …, quand …, alors … (le test échoue avant la correction). -->
- [ ] AC-1 : Étant donné X porté seulement par une branche `b` du remote de la branche par défaut, pas encore récupérée dans le clone, quand on lance `atelier use X --json`, alors la commande récupère ce remote et rend l'action `["switch", "-c", "b", "--track", "<remote>/b"]`, sans refus.
- [ ] AC-2 : Étant donné le même cas, quand on lance `atelier use X --here`, alors la commande récupère le remote et se conduit comme si `<remote>/b` avait été connu au départ (fast-forward ou refus selon AC-17 de FEAT-119).
- [ ] AC-3 : Étant donné X connu seulement par une version qui ne se déclare pas (branche officielle introuvable), et sa vraie branche `b` sur le remote pas encore récupérée, quand on lance `atelier use X --json`, alors la commande récupère le remote et rend la bascule vers `b` au lieu de conseiller `/atelier:move`.
- [ ] AC-4 : Étant donné un identifiant absent de l'arbre courant, des branches connues et du remote, quand on lance `atelier use X`, alors la commande récupère le remote une fois puis refuse, sans conseiller `git fetch`.
- [ ] AC-5 : Étant donné X introuvable et aucun remote, quand on lance `atelier use X`, alors aucun fetch n'est lancé et la commande refuse sans conseiller `git fetch` ; avec plusieurs remotes sans choix possible, aucun fetch et le refus porte le message de la règle du remote.
- [ ] AC-6 : Étant donné X introuvable et un fetch qui échoue (remote injoignable), quand on lance `atelier use X`, alors la commande refuse avec le refus « introuvable » et l'erreur de git, sans modifier le pointeur ni la spec ; le fetch est lancé avec `GIT_TERMINAL_PROMPT=0`, `--no-prune` et le délai de 60 secondes (vérifié par un test des options passées à git), et un délai dépassé donne un refus qui le dit.
- [ ] AC-7 : Étant donné X présent dans l'arbre courant ou dans les branches connues, avec sa branche officielle connue, quand on lance `atelier use X`, alors aucun fetch n'est lancé.
- [ ] AC-8 : Étant donné une ref distante connue `r/z` absente du remote et un réglage `fetch.prune=true`, quand `atelier use X` récupère le remote, alors `r/z` existe toujours après la commande.
- [ ] AC-9 : Étant donné le mode compagnon, X présent dans le compagnon avec `branch: b`, et `b` présente seulement sur le remote du projet, pas encore récupérée, quand on lance `atelier use X --json`, alors la commande récupère le remote du projet et rend la bascule vers `b`.
- [ ] AC-10 : Étant donné le mode compagnon et X absent du compagnon, quand on lance `atelier use X`, alors aucun fetch n'est lancé (ni du compagnon ni du projet) et le refus est celui d'aujourd'hui.
- [ ] AC-11 : Étant donné X dont la branche officielle n'est connue qu'après récupération du remote (par exemple X sur `old` avec `branch: b`, et `b` seulement sur le remote), quand on lance `atelier move X` depuis `old`, alors la commande récupère le remote avant tout déplacement, puis se conduit comme si ses refs avaient été connues au départ (ici : `b` est trouvée, aucun déplacement « remède » sur `old`) ; sans remote, avec plusieurs remotes sans choix possible, si le fetch échoue ou dépasse son délai, le déplacement « remède » a lieu comme aujourd'hui, et l'erreur de git, le délai dépassé ou le message de la règle du remote sort en avertissement `atelier : …` ; en compagnon, X dans le compagnon avec `branch: b` et `b` seulement sur le remote du projet : récupération du projet, même conduite.
- [ ] AC-12 : Étant donné une cible `t` absente des refs connues, ou présente seulement sur des refs écartées, et présente sur son remote, quand on lance `atelier move X t --json`, alors la commande récupère le remote puis se conduit comme si `t` avait été connue au départ (bascule `["switch", "-c", "t", "--track", "<remote>/t"]` quand `t` contient la version officielle, avance rapide ou refus selon AC-22 de FEAT-119 sinon), au lieu de créer `t` depuis la branche officielle ; sans remote, `t` est créée comme aujourd'hui ; avec plusieurs remotes sans choix possible, refus avec le message de la règle du remote ; si le fetch échoue, la commande refuse avec l'erreur de git.
- [ ] AC-13 : Étant donné un clone superficiel et un refus de `use`, `use --here` ou `move` qui repose sur un test d'ancêtre (branche ambiguë, divergée, `HEAD` qui ne contient pas la version officielle), quand on lance la commande, alors le refus ajoute le conseil `git fetch --unshallow` ; dans un clone complet, il ne l'ajoute pas.
- [ ] AC-14 : Étant donné le site et les skills `use` et `move`, quand on les relit, alors ils décrivent la récupération du remote sur le chemin introuvable et ne demandent plus de `git fetch` préalable, `site/reference/limites.md` restreint la limite « `move` ne récupère pas le remote » au chemin où la branche est trouvée, et l'ADR 0050 n'est pas modifié. Vérifié à la revue.

## 6. Notes complémentaires
<!-- Hors périmètre, contournement temporaire, communication utilisateur, autres endroits où ce schéma existe. Optionnel. -->
- Contournement temporaire : `git fetch` à la main, puis `/atelier:use X`.
- Hors périmètre : approfondir l'historique d'un clone superficiel d'office ; un fetch systématique à chaque `use` ; récupérer ou tirer le compagnon (ADR 0018).
- Limite à documenter : un clone `--single-branch`, dont le refspec ne ramène que sa branche, ne trouve pas `b` par un simple `git fetch <remote>` ; le refus reste alors « introuvable ».
- Autres endroits du même schéma : `/atelier:new`, `list` et `follow-ups` font déjà leur `git fetch` par la skill, avec le remote d'`atelier remote --json`.

## Amendements
<!-- Après signature : une entrée datée par modification de la spec. -->
- 2026-12-17 : `move` « remède » quand la récupération n'aboutit pas (échec, délai, aucun remote, plusieurs remotes sans choix) : le déplacement a lieu comme aujourd'hui, la cause en avertissement (§4, AC-11) ; une cible de `move` présente seulement sur des refs écartées est récupérée comme une cible absente (§4, AC-12), pourquoi : le §4 disait « refus » là où AC-11 disait « comme aujourd'hui », et la cible n'avait pas la règle que SD2 donne à `use` (manques relevés à la conception).
- 2026-12-17 : tests rouverts (gel quitté : a5956be) : OD2 : refus après un fetch raté, point final et erreur de git sur une ligne (option a, décision de l'utilisateur)
- 2026-12-17 : tests regelés : e31395e
- 2026-12-17 : tests rouverts (gel quitté : 44025096e626c0e4d83acfc743784fe66dc01079) : D1 à D3 (décision de l'utilisateur) : tests figés de FEAT-119 touchés par la récupération de move ; D1 retire le bloc « création avec plusieurs remotes sans choix » de [FEAT-119 AC-22] (contredit AC-12, SD10) ; D2 et D3 montent un origin nu distinct dans [FEAT-119 AC-21] et [FEAT-119 AC-25], assertions inchangées
- 2026-12-17 : tests regelés : ebeef2b
- 2026-12-17 : tests rouverts (gel quitté : ebeef2b) (Claude) : OD3 (overfit-checker, correction directe) : test du conseil git fetch --unshallow sur le refus « divergé » en compagnon (AC-13)
- 2026-12-17 : tests regelés : 9e63521
- 2027-01-01 : `tdd: yes` et `supervision: light` retirés de l’en-tête, qui ne porte plus la conduite du chantier (ADR 0071, FEAT-152)
