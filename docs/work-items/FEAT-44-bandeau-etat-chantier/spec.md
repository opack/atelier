---
id: FEAT-44
type: FEAT
title: Bandeau d'état du chantier
status: done
created_at: 2026-11-29
signed_by: Opack
signed_at: 2026-11-29
slice_tdd: 
tests_commit: 18d7d1a
slice: work-item
slice_base: 2db2259457b599064053a0441072c028babc1536
last_slice: 3
reviewed_commit: d6985f95c5dac4f02fa33fed41aaa287de429d3b
done_at: 2026-11-30
---

# FEAT-44 Bandeau d'état du chantier

## 1. Contexte
<!-- Pourquoi maintenant ? Qui est concerné ? Quel problème (pas la solution) ?
Questions si manquant : quel problème utilisateur, observé où ? Que se passe-t-il si on ne fait rien ? -->

Pour savoir où en est le chantier courant (identifiant, tranche, phase, branche, prochaine étape), il faut aujourd'hui lancer `/atelier:status` et lire sa réponse. Entre deux commandes, rien ne rappelle à l'utilisateur sur quel chantier et quelle branche il travaille, ni ce qui vient ensuite. Le besoin a été exprimé par Didier le 2026-11-27.

Claude Code permet désormais aux plugins d'ajouter des « mods » : un module de hooks qui peut dessiner une ligne permanente au-dessus du prompt (le bandeau). Une sonde a été éprouvée le 2026-11-27 (cadrage : `/mnt/project-files/cadrage/bandeau-etat.md` du projet) :

| Surface | Bandeau affiché |
|---|---|
| Terminal (`claude` 2.1.332) | oui, après un délai au démarrage |
| App desktop, onglet Code, session locale | oui |
| VS Code | non éprouvé |
| Fils de Projet (claude.ai, app) | non, ni dans un fil neuf : hors de portée d'un plugin |

Sans ce chantier, l'état reste invisible tant qu'on ne le demande pas.

## 2. Description
<!-- Comportement attendu, du point de vue de l'utilisateur. Hors périmètre explicite.
Questions si manquant : qu'est-ce qui est hors périmètre ? Quelle est la plus petite version utile ? -->

Dans une session Claude Code locale (terminal, onglet Code de l'app desktop) ouverte sur un dépôt équipé d'atelier, un bandeau au-dessus du prompt affiche en permanence deux lignes :

- ligne 1 : `atelier`, l'identifiant et le titre du chantier, sa tranche, sa phase, d'éventuels avertissements, puis la branche, séparés par « · » ;
- ligne 2, en grisé : la prochaine étape donnée par `atelier status`, sans son préfixe de tranche (« Tranche 2/5 : »), déjà dit en ligne 1 (SD3).

Rien n'est tronqué : une ligne trop longue est coupée par Claude Code (SD3).

**Tranche** :

| Situation | Segment de tranche |
|---|---|
| chantier à tranche unique, ou sans modèle de tranches (SPIKE, ancien modèle) | aucun |
| chantier clos (`done`) ou abandonné (`abandoned`) | aucun |
| tranche N d'un plan à M tranches | `tranche N/M` |
| tranche N absente du plan | `tranche N (absente du plan)` |
| revue du chantier | `revue du chantier` |

**Phase** (SB1) :

| Situation | Segment de phase |
|---|---|
| chantier sans spec | `pas de spec` (et pas de titre) |
| spec en brouillon (`draft`) | `brouillon` |
| chantier clos (`done`) ou abandonné (`abandoned`) | `clos` ou `abandonné` |
| signé, plan attendu (FEAT, REF ou EPIC sans `plan.md`) | `à planifier` |
| EPIC signé | `signé` |
| signé, phase tests d’abord (`writing-tests`) | `tests d’abord` |
| signé, phase implémentation (`implementing`) | `implémentation` |
| signé, sans TDD pour la tranche ou le chantier, hors revue du chantier | `implémentation sans TDD` |
| signé, revue du chantier | aucun (le segment de tranche le dit) |

**Avertissements** (SD4), chacun un segment au ton d'avertissement portant son mot, dans cet ordre : `débrayage` si un débrayage est actif (avec ou sans chantier), `revue obsolète` si la revue enregistrée est obsolète.

**Cas particuliers** :
- aucun chantier actif : ligne 1 `atelier · aucun chantier actif · <branche>` (plus un éventuel `débrayage`) ;
- chantier déduit des commits (branche sans identifiant) : l'identifiant porte la mention « (déduit) » ;
- HEAD détaché ou dépôt sans commit : la branche s'affiche `aucune branche` (SD4) ;
- dépôt sans atelier : pas de bandeau, aucune erreur.

**Rafraîchissement** (SB2, SD5, SD6) :
- le bandeau se remplit dès l'ouverture de la session, et de nouveau après `/clear` : le premier dessin suit le résultat lancé à `session.start` ou à `classic.SessionStart` (qui part aussi après `/clear`, contrairement à `session.start`), sans attendre la fin du premier tour ;
- il se rafraîchit à la fin de chaque tour (`turn.complete`) et après chaque appel des outils Bash, PowerShell, Edit, Write, MultiEdit et NotebookEdit, une fois l'outil terminé, qu'il ait réussi (`classic.PostToolUse`) ou échoué (`classic.PostToolUseFailure`), sans tenir l'appel : le mod n'enveloppe aucun appel d'outil, pour ne jamais empêcher son passage en arrière-plan ni sa sortie en direct ;
- `/atelier:status` le rafraîchit toujours (son appel Bash) : la commande et le bandeau affichent le résultat du même calcul (SD1) ;
- seul le dernier lancement compte : un résultat plus ancien qui arrive après n'écrase rien ;
- une lecture qui échoue ou dépasse 5 secondes laisse le dernier état valide affiché ; sans état valide, pas de bandeau.

Le bandeau fait partie du plugin atelier : pas de plugin séparé à installer.

**Langue.** Les mots du bandeau (phase, tranche, avertissements, « aucun chantier actif », prochaine étape) sont des messages destinés à l'utilisateur : en français aujourd'hui, comme tous les messages d'atelier, ils suivront la langue de l'utilisateur quand EPIC-14 livrera le catalogue des messages. Le titre du chantier, lui, est un contenu du projet et s'affiche tel qu'il est écrit. Tout texte du bandeau est produit par la CLI, aucun par le mod (SD7) : le catalogue n'aura que la CLI à couvrir.

Hors périmètre :
- les fils de Projet de claude.ai, qui ne dessinent pas les mods (parade hors code : titre du fil et en-tête de checklist, règle du projet) ;
- VS Code comme surface garantie : non éprouvé (SD9) ;
- une cause du délai au démarrage qui viendrait de Claude Code lui-même (SD6) ;
- une entrée dans la ligne d'état de Claude Code (doublon du bandeau, concurrence une ligne d'état personnelle) ;
- un rafraîchissement périodique (minuterie) : un changement de branche fait hors de Claude n'apparaît qu'au tour suivant ou sur `/atelier:status` ;
- un bandeau réglable (champs à afficher, couleurs) ;
- la traduction des mots du bandeau (EPIC-14) ;
- tout repli pour une version de Claude Code sans mods : la version minimale est documentée, sans plus.

## 3. Points techniques identifiés
<!-- Fichiers / couches concernés, contraintes, dépendances. Optionnel. -->

- `atelier status --json` (`lib/cli/next-step.mjs`) calcule déjà tout l'état. À ajouter : une fonction pure dans `lib/band.mjs` (tests dans `test/band.test.mjs`) qui transforme ce résumé en lignes de segments, et une option `atelier status --band` qui imprime ce résultat en JSON.
- Format de `--band` (SD2) : une liste de lignes, chaque ligne une liste de segments `{ "text": …, "tone": … }`, sans séparateur ; c'est le mod qui joint les segments d'une ligne par « · ». Tons : `atelier`, identifiant et titre en `strong` ; tranche, phase et branche en `normal` ; avertissements en `warning` ; ligne 2 en `dim`. Dépôt sans atelier : `[]`.
- Les termes des documents de chantier éventuellement lus passent par `VOCABULARY` ; les statuts et phases viennent des valeurs déjà calculées par `status`.
- Le mod : `plugins/atelier/hooks/band.mjs`, JavaScript pur (pas de TypeScript ni de compilation), déclaré sous `modules` dans `hooks/hooks.json` à côté des hooks actuels, plus un contrat de types `plugins/atelier/types/index.d.ts` (déclaration seule, exigée par Claude Code pour l'état d'un mod) nommé dans `plugin.json` (`types`). Il lance `node <racine du plugin>/bin/atelier status --band` (argv fixe, `$.process.run`, pas de shell) depuis la racine du projet de la session, garde le résultat dans `$.state`, et dessine les segments. Il ne contient ni logique d'état ni texte destiné à l'utilisateur (SD7).
- Projet lu (SD8) : le même que celui des hooks atelier, c'est-à-dire `CLAUDE_PROJECT_DIR` s'il est défini, sinon le dossier de lancement (`findProjectRoot`) ; le mod lance la commande depuis la racine du projet de la session (`$.session.root()`), pas depuis le dossier d'un sous-agent, et lui passe `CLAUDE_PROJECT_DIR` valant cette racine, parce que Claude Code ne transmet pas aux commandes d'un mod les variables qu'il donne aux hooks.
- État (SD8) : `$.state` est propre à la session selon la documentation des mods : deux sessions sur deux worktrees ont chacune leur bandeau. À vérifier par le test au faux moteur (une clé par session ne fuit pas).
- Testabilité : le mod n'importe rien (`$.state.get` / `$.state.set` au lieu des aides `atom` / `read` / `update` de `claude-code`, `h` global) ; un test (`test/band-mod.test.mjs`) l'importe avec un faux moteur et pilote ses événements et ses lancements.
- Vérifié sur la sonde : `claude plugin validate` accepte le plugin atelier avec ses hooks actuels plus un tel module ; `npm test` reste vert.
- Les tests d'architecture (`architecture*.test.mjs`) ne parcourent que `lib/` : le mod n'ayant aucun texte ni terme de document, il n'y a rien à étendre (SD7).
- `hooks/hooks.json` : mettre à jour sa `description` pour citer le bandeau, sans toucher aux hooks.
- `CLAUDE.md` (Structure) et la page Référence > Hooks et configuration du site décrivent le mod ; la version minimale de Claude Code va dans `site/reference/limites.md`.
- Le cadrage et l'essai de la sonde sont résumés dans `decisions.md` du chantier.

## 4. Questions ouvertes
<!-- Questions à trancher avant ou pendant la conception. Les réponses vont dans decisions.md. Optionnel. -->

- Version minimale de Claude Code à documenter : la première qui accepte `modules` dans `hooks.json` (2.1.332 éprouvée ; à confirmer au plan).

## 5. Critères d'acceptation
<!-- Format : - [ ] AC-1 : Étant donné …, quand …, alors …
Chacun testable automatiquement. Penser aux cas limites : vide, doublon, hors-ligne, utilisateur non autorisé, grand volume.
Questions si manquant : chaque critère peut-il devenir un test ? Que se passe-t-il si la liste est vide, très grande, si l'utilisateur n'a pas le droit, si le réseau tombe ? -->

- [ ] AC-1 : Étant donné un chantier signé à plusieurs tranches, en tranche 2 sur 5 en phase tests d’abord, sur sa branche, quand on lance `atelier status --band`, alors la sortie JSON est une liste de deux lignes de segments : la première `atelier`, l'identifiant et le titre (ton `strong`), puis `tranche 2/5`, `tests d’abord` et la branche (ton `normal`) ; la seconde, un seul segment de ton `dim` égal à la prochaine étape de `atelier status` privée de son préfixe « Tranche 2/5 : ».
- [ ] AC-2 : Étant donné un chantier à tranche unique, quand on lance `atelier status --band`, alors aucun segment de tranche n'apparaît ; étant donné la revue du chantier, le segment de tranche est `revue du chantier` et aucun segment de phase n'apparaît ; étant donné une tranche absente du plan, le segment est `tranche N (absente du plan)`.
- [ ] AC-3 : Étant donné chaque situation du tableau des phases (§2), quand on lance `atelier status --band`, alors le segment de phase est celui du tableau, ou absent quand le tableau le dit ; un chantier sans spec n'a pas de segment de titre.
- [ ] AC-4 : Étant donné une branche sans chantier actif, quand on lance `atelier status --band`, alors la première ligne est faite des segments `atelier`, `aucun chantier actif` et la branche, et la seconde donne la prochaine étape.
- [ ] AC-5 : Étant donné un chantier déduit des commits de la branche, quand on lance `atelier status --band`, alors le segment d'identifiant porte la mention « (déduit) ».
- [ ] AC-6 : Étant donné un débrayage actif (avec ou sans chantier), une revue obsolète, ou les deux, quand on lance `atelier status --band`, alors chacun ajoute un segment de ton `warning` dont le texte est `débrayage` ou `revue obsolète`, dans cet ordre.
- [ ] AC-7 : Étant donné un HEAD détaché, quand on lance `atelier status --band`, alors le segment de branche est `aucune branche` ; étant donné un dépôt sans atelier, la sortie est `[]`, sans erreur.
- [ ] AC-8 : Étant donné le plugin, quand on lit `hooks/hooks.json`, alors il déclare le module du bandeau sous `modules` et garde à l'identique les hooks `PreToolUse`, `Stop` et `SessionStart` ; `plugin.json` nomme le contrat de types, qui déclare l'état du mod.
- [ ] AC-9 : Étant donné le module du bandeau chargé avec un faux moteur, quand surviennent `session.start`, `classic.SessionStart`, `turn.complete`, ou la fin d'un appel des outils Bash, PowerShell, Edit, Write, MultiEdit ou NotebookEdit, alors il lance `atelier status --band` (argv fixe, depuis la racine du projet de la session, avec `CLAUDE_PROJECT_DIR` valant cette racine) après que l'événement a suivi son cours, sans retarder le résultat de l'outil, et enregistre le résultat ; pour un autre outil, il ne lance rien.
- [ ] AC-10 : Étant donné deux lancements dont le premier répond après le second, quand les deux résultats arrivent, alors seul celui du second est enregistré ; étant donné un lancement qui échoue, rend une sortie illisible ou dépasse 5 secondes, alors le dernier état valide reste enregistré.
- [ ] AC-11 : Étant donné un état enregistré, quand le moteur demande le dessin du bandeau, alors le module rend chaque ligne avec ses segments joints par « · », chaque ton traduit en style (gras, normal, grisé, avertissement) ; étant donné aucun état valide, une sortie `[]` ou une enquête en cours, il ne dessine rien et laisse la main au moteur.
- [ ] AC-12 : Étant donné le résultat de `session.start` ou de `classic.SessionStart` (après `/clear`) enregistré avant tout tour, quand le moteur demande le premier dessin, alors le bandeau s'affiche sans attendre `turn.complete`.
- [ ] AC-13 : Étant donné le source du module du bandeau, quand on le lit, alors il ne contient aucun texte destiné à l'utilisateur ni terme de document de chantier : seuls des identifiants, le nom de la commande et le séparateur « · ».
- [ ] AC-14 : Étant donné le site, quand on lit la page Référence > Hooks et configuration, alors elle décrit le bandeau, où il s'affiche (terminal et app desktop en session locale, pas les fils de Projet) et renvoie à la version minimale de Claude Code donnée dans `limites.md`.

## 6. Non-fonctionnel
<!-- Une ligne chacun, ou « N/A » + raison.
Questions si manquant : qui peut lire / écrire quoi, et où l'autorisation est-elle vérifiée côté serveur ? Quel volume réaliste ? Comment l'utilise-t-on au clavier et au lecteur d'écran ? -->
- Sécurité / autorisation : le mod ne lance que la CLI atelier du plugin, avec un argv fixe (pas de shell) ; il n'écrit rien sur le disque.
- Performance : `atelier status` prend environ 50 ms sur ce dépôt, davantage sur un gros dépôt (index des chantiers, git) ; il tourne sans jamais retarder un outil ni un tour, avec un délai maximal de 5 s, et seulement aux événements listés.
- Accessibilité : le bandeau est du texte ; les avertissements portent un mot (« débrayage », « revue obsolète »), pas seulement une couleur.
- Données personnelles : N/A, le bandeau n'affiche que des données du dépôt. Titre et branche restent visibles en permanence à l'écran (à savoir lors d'un partage d'écran).
- Compatibilité : Node ≥ 20, aucune dépendance ; Claude Code avec mods (version minimale documentée, sans repli). Surfaces garanties : terminal et app desktop en session locale.

## 7. Données de test
<!-- Jeux de données, comptes, cas à reproduire. Optionnel. -->

Dépôts jetables des tests existants (`test/helpers.mjs`) : chantier à plusieurs tranches, à tranche unique, en revue du chantier, déduit des commits, sans spec, en brouillon, clos, abandonné, EPIC, débrayé, revue obsolète ; HEAD détaché ; dépôt sans configuration atelier. Faux moteur pour le mod : événements, lancements contrôlés (ordre, échec, délai), état par session.

## Amendements
<!-- Après signature : une entrée datée par modification de la spec (date, quoi, pourquoi). -->
- 2026-11-30 : tests rouverts (gel quitté : 127c171) : OD1 et OD2 du contrôle de surapprentissage : couvrir la phase sans TDD au niveau du chantier et retirer la tranche d'un chantier clos
- 2026-11-30 : tableau des tranches : aucun segment de tranche pour un chantier clos ou abandonné, parce que « revue du chantier · clos » est trompeur (OD2 du contrôle de surapprentissage de la tranche 1).
- 2026-11-30 : tests regelés : 5b96999
- 2026-11-30 : tableau des phases : ligne « signé, plan attendu → `à planifier` », parce que le bandeau annonçait « tests d’abord » avant le plan, contre la prochaine étape et `atelier list` (RD1 de la revue 1 de la tranche 1) ; apostrophe typographique dans « tests d’abord » (tableau et AC-1), comme tous les messages d'atelier (RD2).
- 2026-11-30 : tests rouverts (gel quitté : 5b96999) : RD1 et RD2 de la revue 1 de la tranche 1 : phase « à planifier » et apostrophe typographique (spec amendée be76a34)
- 2026-11-30 : tests regelés : f306aae
- 2026-11-30 : rafraîchissement après un outil par `classic.PostToolUse`, sans envelopper l'appel (OB2 et OD4 du contrôle de surapprentissage de la tranche 2 : un hook `tool.call` empêche le passage en arrière-plan et la sortie en direct des outils qu'il peut concerner) ; rafraîchissement aussi sur `classic.SessionStart`, qui part après `/clear` (OD8) ; commande lancée depuis la racine du projet de la session (OD6) : §2 Rafraîchissement, §3 Projet lu, AC-9, AC-12.
- 2026-11-30 : tests rouverts (gel quitté : 341d3e8) : OB2, OD4 à OD8 du contrôle de surapprentissage de la tranche 2 : faux moteur fidèle (filtres en liste, classic.PostToolUse, classic.SessionStart, racine du projet, deux sessions)
- 2026-11-30 : tests regelés : 0cfc471
- 2026-11-30 : tests rouverts (gel quitté : 0cfc471) : RD3 (revue 1 de la tranche 2) : un appel d'outil en échec (classic.PostToolUseFailure) doit aussi rafraîchir le bandeau
- 2026-11-30 : tests regelés : 5aa478c
- 2026-11-30 : rafraîchissement aussi après un outil qui a échoué (`classic.PostToolUseFailure`), parce qu'un Bash en échec (merge en conflit, tests rouges) peut changer l'état (RD3 de la revue 1 de la tranche 2) ; §3 : commande lancée depuis la racine du projet de la session, et plus d'horloge dans le faux moteur, restes de l'amendement précédent (RD4) : §2 Rafraîchissement, §3 Projet lu, Testabilité.
- 2026-12-01 : rafraîchissement aussi après l'outil PowerShell (Windows), second outil shell de Claude Code (RD13 de la revue 1 du chantier) ; `CLAUDE_PROJECT_DIR` passé à la commande, que Claude Code ne transmet pas aux commandes d'un mod, pour lire le même projet que les hooks (RD12) : §2 Rafraîchissement, §3 Projet lu, AC-9.
- 2026-11-30 : tests rouverts (gel quitté : 2db2259457b599064053a0441072c028babc1536) : RD12 et RD13 (revue 1 du chantier) : CLAUDE_PROJECT_DIR passé à la commande, outil PowerShell
- 2026-11-30 : tests regelés : 18d7d1a
- 2027-01-01 : `tdd: yes` retiré de l’en-tête, qui ne porte plus la conduite du chantier (ADR 0071, FEAT-152)
