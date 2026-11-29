---
id: FEAT-44
type: FEAT
title: Bandeau d'état du chantier
status: draft
tdd:                 # yes | no : décision humaine, obligatoire avant signature
created_at: 2026-11-29
signed_by:
signed_at:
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
| Fils de Projet (claude.ai, app) | non, ni dans un fil neuf : hors de portée d'un plugin |

Sans ce chantier, l'état reste invisible tant qu'on ne le demande pas.

## 2. Description
<!-- Comportement attendu, du point de vue de l'utilisateur. Hors périmètre explicite.
Questions si manquant : qu'est-ce qui est hors périmètre ? Quelle est la plus petite version utile ? -->

Dans une session Claude Code locale (terminal, onglet Code de l'app desktop, VS Code) ouverte sur un dépôt équipé d'atelier, un bandeau au-dessus du prompt affiche en permanence :

- ligne 1 : `atelier`, l'identifiant et le titre du chantier, sa tranche (`tranche 2/5`, ou la revue du chantier ; rien pour un chantier à tranche unique), sa phase (tests d'abord, implémentation, revue…), puis la branche ;
- ligne 2, en grisé : la prochaine étape, telle que la donne `atelier status`.

Cas particuliers :
- aucun chantier actif : `atelier · aucun chantier actif · <branche>` ;
- chantier déduit des commits (branche sans identifiant) : l'identifiant porte la mention « (déduit) » ;
- chantier clos : son statut (`done`, `abandoned`) apparaît à la place de la phase ;
- débrayage actif ou revue obsolète : un segment d'avertissement ;
- dépôt sans atelier, ou échec de la lecture de l'état : pas de bandeau, aucune erreur affichée.

Le bandeau se remplit dès l'ouverture de la session, puis se rafraîchit après chaque tour et après chaque appel d'outil susceptible de changer l'état. `/atelier:status` le rafraîchit toujours : ce que la commande affiche et ce que montre le bandeau viennent de la même lecture.

Le bandeau fait partie du plugin atelier : pas de plugin séparé à installer.

Hors périmètre :
- les fils de Projet de claude.ai, qui ne dessinent pas les mods (parade hors code : titre du fil et en-tête de checklist, règle du projet) ;
- une entrée dans la ligne d'état de Claude Code (doublon du bandeau, concurrence une ligne d'état personnelle) ;
- un rafraîchissement périodique (minuterie) : un changement de branche fait hors de Claude n'apparaît qu'au tour suivant ou sur `/atelier:status` ;
- un bandeau réglable (champs à afficher, couleurs) ;
- tout repli pour une version de Claude Code sans mods : la version minimale est documentée, sans plus.

## 3. Points techniques identifiés
<!-- Fichiers / couches concernés, contraintes, dépendances. Optionnel. -->

- `atelier status --json` (`lib/cli/next-step.mjs`) calcule déjà tout l'état. À ajouter : une fonction pure qui transforme ce résumé en lignes de segments `{ text, tone }` (tone : `strong`, `normal`, `dim`, `warning`), dans le module de son domaine (`lib/next-step.mjs`, ou `lib/band.mjs` s'il le faut), et une option `atelier status --band` qui l'imprime en JSON. Les termes des documents de chantier passent par `VOCABULARY`.
- Le mod : `plugins/atelier/hooks/band.mjs`, JavaScript pur (pas de TypeScript ni de compilation), déclaré sous `modules` dans `hooks/hooks.json` à côté des hooks actuels, plus un contrat de types `plugins/atelier/types/index.d.ts` (déclaration seule, exigée par Claude Code pour l'état d'un mod) nommé dans `plugin.json` (`types`). Il lance `node ${$.plugin.root}/bin/atelier status --band` dans le dossier de la session, garde le résultat dans `$.state`, et dessine les segments. Aucune logique d'état dans le mod.
- Vérifié sur la sonde : `claude plugin validate` accepte le plugin atelier avec ses hooks actuels plus un tel module ; `npm test` reste vert.
- Pour que le mod soit testable par `npm test` sans dépendance, il n'importe rien (`$.state.get` / `$.state.set` au lieu des aides `atom` / `read` / `update` de `claude-code`, `h` global) : un test peut l'importer avec un faux moteur.
- Délai au démarrage observé avec la sonde dans le terminal : à reproduire et corriger (rafraîchissement à `session.start`, premier dessin).
- `CLAUDE.md` (Structure) et la page Référence > Hooks et configuration du site décrivent le mod ; la version minimale de Claude Code va dans `site/reference/limites.md`.

## 4. Questions ouvertes
<!-- Questions à trancher avant ou pendant la conception. Les réponses vont dans decisions.md. Optionnel. -->

- Libellés exacts des phases dans le bandeau (réutiliser ceux de `atelier status` ou une forme courte) : à trancher au plan.
- Version minimale de Claude Code à documenter : la première qui accepte `modules` dans `hooks.json` (2.1.332 éprouvée ; à confirmer au plan).

## 5. Critères d'acceptation
<!-- Format : - [ ] AC-1 : Étant donné …, quand …, alors …
Chacun testable automatiquement. Penser aux cas limites : vide, doublon, hors-ligne, utilisateur non autorisé, grand volume.
Questions si manquant : chaque critère peut-il devenir un test ? Que se passe-t-il si la liste est vide, très grande, si l'utilisateur n'a pas le droit, si le réseau tombe ? -->

- [ ] AC-1 : Étant donné un chantier actif à plusieurs tranches, signé, en tranche 2 sur 5 en phase tests d'abord, sur sa branche, quand on lance `atelier status --band`, alors la sortie JSON donne deux lignes : la première avec `atelier`, l'identifiant et le titre (ton `strong`), `tranche 2/5`, la phase et la branche ; la seconde, en ton `dim`, avec la prochaine étape identique à celle de `atelier status`.
- [ ] AC-2 : Étant donné un chantier à tranche unique, quand on lance `atelier status --band`, alors aucun segment de tranche n'apparaît ; en revue du chantier, le segment de tranche dit la revue du chantier.
- [ ] AC-3 : Étant donné une branche sans chantier actif, quand on lance `atelier status --band`, alors la première ligne est `atelier · aucun chantier actif · <branche>` et la seconde donne la prochaine étape.
- [ ] AC-4 : Étant donné un chantier déduit des commits de la branche, quand on lance `atelier status --band`, alors l'identifiant porte la mention « (déduit) ».
- [ ] AC-5 : Étant donné un chantier clos (`done` ou `abandoned`), quand on lance `atelier status --band`, alors son statut apparaît à la place de la phase.
- [ ] AC-6 : Étant donné un débrayage actif, ou une revue obsolète, quand on lance `atelier status --band`, alors un segment de ton `warning` le signale.
- [ ] AC-7 : Étant donné un dépôt sans atelier, quand on lance `atelier status --band`, alors la sortie est une liste vide, sans erreur.
- [ ] AC-8 : Étant donné le plugin, quand on lit `hooks/hooks.json`, alors il déclare le module du bandeau sous `modules` et garde à l'identique les hooks `PreToolUse`, `Stop` et `SessionStart` ; `plugin.json` nomme le contrat de types.
- [ ] AC-9 : Étant donné le module du bandeau chargé avec un faux moteur, quand surviennent `session.start`, `turn.complete`, ou un appel d'outil Bash, Edit ou Write (dont celui de `/atelier:status`), alors il relance `atelier status --band` depuis le dossier de la session et enregistre le résultat ; pour un autre outil, il ne relance rien.
- [ ] AC-10 : Étant donné un état enregistré, quand le moteur demande le dessin du bandeau, alors le module rend les lignes et segments tels quels, chaque ton traduit en style (gras, normal, grisé, avertissement) ; étant donné un état vide, un échec de la commande ou une enquête en cours, il ne dessine rien et laisse la main au moteur.
- [ ] AC-11 : Étant donné le site, quand on lit la page Référence > Hooks et configuration, alors elle décrit le bandeau, où il s'affiche (pas dans les fils de Projet) et renvoie à la version minimale de Claude Code donnée dans `limites.md`.

## 6. Non-fonctionnel
<!-- Une ligne chacun, ou « N/A » + raison.
Questions si manquant : qui peut lire / écrire quoi, et où l'autorisation est-elle vérifiée côté serveur ? Quel volume réaliste ? Comment l'utilise-t-on au clavier et au lecteur d'écran ? -->
- Sécurité / autorisation : le mod ne lance que la CLI atelier du plugin, avec un argv fixe (pas de shell) ; il n'écrit rien sur le disque.
- Performance : `atelier status` prend environ 50 ms sur ce dépôt ; le rafraîchissement n'a lieu qu'aux événements listés, jamais en boucle.
- Accessibilité : le bandeau est du texte ; les avertissements portent un mot (« débrayage », « revue obsolète »), pas seulement une couleur.
- Données personnelles : N/A, le bandeau n'affiche que des données du dépôt.
- Compatibilité : Node ≥ 20, aucune dépendance ; Claude Code avec mods (version minimale documentée, sans repli). Surfaces : terminal, desktop, VS Code ; pas les fils de Projet.

## 7. Données de test
<!-- Jeux de données, comptes, cas à reproduire. Optionnel. -->

Dépôts jetables des tests existants (`test/helpers.mjs`) : chantier à plusieurs tranches, à tranche unique, déduit des commits, clos, débrayé, revue obsolète ; dépôt sans configuration atelier.

## Amendements
<!-- Après signature : une entrée datée par modification de la spec (date, quoi, pourquoi). -->
