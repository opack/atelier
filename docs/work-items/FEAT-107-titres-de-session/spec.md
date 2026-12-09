---
id: FEAT-107
type: FEAT
title: Titres de session configurables
status: draft
tdd:                 # yes | no : décision humaine, obligatoire avant signature
supervision: full
branch: feat/FEAT-107-titres-de-session
created_at: 2026-12-09
signed_by:
signed_at:
---

# FEAT-107 Titres de session configurables

## 1. Contexte
<!-- Pourquoi maintenant ? Qui est concerné ? Quel problème (pas la solution) ?
Questions si manquant : quel problème utilisateur, observé où ? Que se passe-t-il si on ne fait rien ? -->

Un développeur qui mène plusieurs chantiers en parallèle ouvre une conversation par tranche, par revue, parfois par étape. Les titres que Claude Code donne seul (« Fix tests », « Review slice ») ne disent ni le chantier, ni l'EPIC, ni où il en est : on ne s'y retrouve plus dans la liste des conversations.

Sur ce dépôt, Didier a imposé à la main une convention de titre (`[E55 L6] TEC-80 2/4 · Retirer les tests de chantier restants`), appliquée par l'agent sur consigne du projet. Le rendu est jugé très bon, mais il repose sur une consigne écrite, sur la discipline de l'agent, et sur un numéro de lot qu'aucun document ne porte : l'agent le retrouve en lisant le plan de l'EPIC à l'œil.

Chaque développeur peut vouloir sa propre convention : c'est un réglage de l'utilisateur, pas du projet. Cadrage validé par Didier le 2026-12-09 (sondes faites dans Claude Code Desktop et dans un fil de Projet).

## 2. Description
<!-- Comportement attendu, du point de vue de l'utilisateur. Hors périmètre explicite.
Questions si manquant : qu'est-ce qui est hors périmètre ? Quelle est la plus petite version utile ? -->

**Le titre se met à jour seul.** Avant chaque prompt, atelier calcule le titre de la conversation à partir de l'état du chantier actif et d'un format choisi par l'utilisateur, puis le fait appliquer. Sans chantier actif, le titre n'est pas touché.

**Le format.** Une option du plugin, `session_title_format` (réglage utilisateur, `/plugin configure atelier` ou `/config`), contient un modèle à placeholders. Valeur par défaut : le format de Didier, `{?[E{epic}{? L{lot}}] }{id} {progress} · {title}`. La valeur `off` désactive la fonction.

Placeholders (noms anglais, stables) :

| Placeholder | Valeur | Exemple |
|---|---|---|
| `{id}` | identifiant du chantier | `TEC-80` |
| `{title}` | `title` de la spec | `Retirer les tests de chantier restants` |
| `{type}` | type du chantier | `TEC` |
| `{epic}` | numéro de l'EPIC parent (`rel_parent`), vide sans parent EPIC | `55` |
| `{epic_id}` | identifiant de l'EPIC parent | `EPIC-55` |
| `{lot}` | ordre du lot du chantier dans le plan de l'EPIC parent (colonne « Chantier »), vide sinon | `6` |
| `{slice}` | numéro de la tranche en cours, vide hors tranche | `2` |
| `{slices}` | nombre de tranches du plan, vide sans plan | `4` |
| `{progress}` | `{slice}/{slices}` dès qu'une tranche est commencée, sinon `{step}` | `2/4` |
| `{step}` | étape courante, en mot court | `tests` |
| `{branch}` | branche courante | `tec/TEC-80-retirer-tests-chantier` |

Mots de `{step}` : `spec` (brouillon, signature), `plan`, `tests`, `build`, `review` (revue de tranche ou du chantier), `bilan` (clôture), `done`, `abandoned`, et `lots` pour un EPIC signé et planifié dont les enfants sont en cours. Ils sont écrits ici en une seule langue ; leur traduction relève de FEAT-63 (catalogue des messages).

**Groupes optionnels.** Un groupe `{?…}` disparaît entièrement si l'un des placeholders qu'il contient est vide ; les groupes s'imbriquent. Ainsi, avec le format par défaut : `[E55 L6] TEC-80 2/4 · …` pour un lot d'EPIC, `[E73] FEAT-100 spec · …` pour un enfant absent du plan de son EPIC, `FEAT-107 spec · …` sans EPIC. Les espaces en trop (début, fin, doubles) sont retirés du résultat.

**Le numéro de lot.** Le tableau des lots du plan d'EPIC gagne une colonne « Chantier ». `/atelier:new`, en ouvrant un enfant d'EPIC, propose les lots dont la colonne est vide ; le lot retenu reçoit l'identifiant du chantier, par une commande de la CLI, commité dans la branche (donc la PR) de l'enfant. C'est la seule colonne du plan d'EPIC remplie après coup : le plan reste « écrit une fois » pour tout le reste. Un enfant hors plan n'a pas de lot.

**La vérification croisée.** `atelier list` et la vue d'ensemble signalent, sans bloquer, l'écart entre la colonne « Chantier » d'un plan d'EPIC et les `rel_parent` des enfants : chantier cité par le plan sans déclarer l'EPIC pour parent, chantier cité par deux lots, enfant qui déclare l'EPIC sans figurer au plan.

**Application, un seul canal par session.**
- Hors session de Projet (CLI, Claude Code Desktop, IDE, cloud hors Projet) : un hook `UserPromptSubmit` rend `hookSpecificOutput.sessionTitle`. Il ne remplace pas un titre donné à la main (`/rename`) : il n'écrit que si le titre courant (`session_title` reçu par le hook) est vide ou est le dernier titre écrit par atelier dans cette session.
- En session de Projet (variable d'environnement `CLAUDE_CODE_ENTRYPOINT=remote_projects`) : le Projet ignore `sessionTitle`. Le hook injecte à la place une ligne de contexte (`additionalContext`) qui donne le titre attendu et demande à l'agent de l'appliquer s'il a un moyen de renommer la conversation, **seulement quand le titre attendu change** dans la session. Invisible pour l'utilisateur.
- La variable `CLAUDE_CODE_ENTRYPOINT` n'est pas documentée. Si elle disparaît, le hook retombe sur `sessionTitle` : les fils de Projet perdent le renommage automatique, rien ne casse.

**Commande.** `atelier title` affiche le titre calculé pour le chantier actif (format passé en argument ou celui de l'option), pour essayer un format et pour les skills.

**Site.** Une section de la page de configuration décrit l'option, les placeholders, les groupes, des exemples, et la colonne « Chantier » ; la page des limites décrit le comportement en session de Projet sans nommer la variable non documentée.

Hors périmètre :
- un titre par projet (`.claude/atelier.json`) : c'est un réglage de l'utilisateur ;
- la traduction des mots de `{step}` (FEAT-63) ;
- le titre du terminal (séquences OSC) ;
- tout renommage par un mod (aucune API de titre) ;
- la réécriture des consignes du projet atelier qui imposent aujourd'hui le format à la main (Didier les allège après la fusion).

## 3. Points techniques identifiés
<!-- Fichiers / couches concernés, contraintes, dépendances. Optionnel. -->

- `lib/title.mjs` (pur) : analyse du format, rendu à partir d'un résumé d'état, mot de `{step}`, décision du hook (écrire, injecter, ne rien faire). `lib/cli/title.mjs` : commande `atelier title`, entrée `atelier hook-title` (lecture de l'entrée du hook, de l'option `CLAUDE_PLUGIN_OPTION_SESSION_TITLE_FORMAT`, du dernier titre écrit). ADR 0026 : toute la règle est dans la CLI.
- `hooks/hooks.json` : entrée `UserPromptSubmit` ; `plugin.json` : option `session_title_format` (type `string`, sans `options`).
- Lecture du plan d'EPIC : tableau « Lots », colonnes « Ordre » et « Chantier », termes dans `VOCABULARY` (ADR 0009) ; noms de fichiers par `FIXED_NAMES` (ADR 0015). Le plan est lu dans l'arbre courant (ADR 0025). `templates/plan-epic.md` gagne la colonne ; `skills/new` et `skills/plan` (règle « écrit une fois ») changent.
- Commande qui écrit la cellule « Chantier » (ADR 0003 et 0026 : un document de chantier n'est écrit que par la CLI) ; commit par `atelier commit-docs` (le plan de l'EPIC parent, avec le sujet du chantier enfant).
- Vérification croisée : `lib/relations.mjs` (ou un sous-module) pour la règle, `atelier list` et le modèle de la vue d'ensemble (contrat versionné, ADR 0024 : `schemaVersion` incrémenté si la forme change de façon incompatible).
- Dernier titre écrit par session : petit état local dans `.atelier/` (déjà ignoré par git), borné en taille.
- Coût : le hook est synchrone avant chaque prompt. `atelier status` coûte environ 70 ms sans chantier actif ; à mesurer avec un chantier actif avant le plan.

## 4. Questions ouvertes
<!-- Questions à trancher avant ou pendant la conception. Les réponses vont dans decisions.md. Optionnel. -->

- Plans des EPIC ouverts (EPIC-14, 55, 61, 68, 73, 97…) : leur tableau n'a pas la colonne « Chantier ». Proposition : ce chantier l'ajoute et la remplit une fois pour les EPIC non clos (pas de lecture de l'ancien format, ADR 0011) ; les EPIC clos restent tels quels.
- Un placeholder inconnu ou un `{?` non refermé : proposition, `atelier title` sort en erreur en nommant le problème ; le hook laisse le titre inchangé et affiche une fois par session un message à l'utilisateur (`systemMessage`).

## 5. Critères d'acceptation
<!-- Format : - [ ] AC-1 : Étant donné …, quand …, alors …
Chacun vérifiable : par un test automatique, ou par le moyen observable que la spec nomme (revue, CI, déploiement, mesure). Penser aux cas limites : vide, doublon, hors-ligne, utilisateur non autorisé, grand volume.
Questions si manquant : chaque critère peut-il devenir un test, ou se vérifier par un moyen observable que la spec nomme ? Que se passe-t-il si la liste est vide, très grande, si l'utilisateur n'a pas le droit, si le réseau tombe ? -->

Format et rendu
- [ ] AC-1 : Étant donné un chantier actif TEC-80, enfant d'EPIC-55 cité au lot 6 de son plan, en tranche 2 sur 4, quand on rend le format par défaut, alors le titre est `[E55 L6] TEC-80 2/4 · <titre de la spec>`.
- [ ] AC-2 : Étant donné un chantier enfant d'un EPIC dont le plan ne le cite pas, quand on rend le format par défaut, alors le titre est `[E<n>] <ID> <progress> · <titre>` (groupe du lot supprimé) ; étant donné un chantier sans parent EPIC, alors il est `<ID> <progress> · <titre>`, sans crochets ni espace en tête.
- [ ] AC-3 : Étant donné chacun des placeholders du tableau de la §2, quand on rend un format qui le contient seul, alors il vaut la valeur décrite, et une chaîne vide quand la donnée manque.
- [ ] AC-4 : Étant donné un chantier hors tranche, quand on rend `{progress}`, alors il vaut `{step}` ; `{step}` vaut, selon l'état : `spec` (brouillon), `plan` (signé sans plan), `tests`, `build`, `review` (revue de tranche ou du chantier), `bilan` (clôture à faire), `done`, `abandoned`, `lots` (EPIC signé et planifié).
- [ ] AC-5 : Étant donné des groupes `{?…}` imbriqués, quand un placeholder d'un groupe intérieur est vide, alors seul ce groupe disparaît ; quand un placeholder du groupe extérieur (hors groupe intérieur) est vide, alors le groupe extérieur disparaît en entier. Les espaces de début, de fin et doublés sont retirés du résultat.
- [ ] AC-6 : Étant donné un format avec un placeholder inconnu ou un groupe non refermé, quand on lance `atelier title`, alors la commande sort en erreur (code non nul) avec un message qui nomme le placeholder ou la position fautive, et n'affiche aucun titre.
- [ ] AC-7 : Étant donné un chantier actif, quand on lance `atelier title` sans argument, alors elle affiche le titre rendu avec le format de l'option (le format par défaut si l'option est absente ou vide) ; avec un format en argument, elle rend ce format ; sans chantier actif, elle n'affiche rien et sort avec le code 0.

Lot et vérification croisée
- [ ] AC-8 : Étant donné le template `plan-epic`, alors son tableau des lots a une colonne « Chantier », et `atelier check-plan` accepte un plan d'EPIC dont cette colonne est vide.
- [ ] AC-9 : Étant donné un EPIC dont le plan a un lot sans chantier, quand la commande d'écriture de la cellule est lancée pour un enfant avec ce lot, alors la cellule « Chantier » de ce lot reçoit l'identifiant de l'enfant et aucun autre octet du plan ne change ; elle refuse (message, code non nul) un lot inexistant, un lot dont la cellule est déjà remplie par un autre chantier, ou un EPIC qui n'est pas le `rel_parent` de l'enfant.
- [ ] AC-10 : Étant donné l'ouverture d'un enfant d'EPIC par `/atelier:new`, alors la skill propose les lots sans chantier du plan, écrit le lot retenu par la commande de l'AC-9 et commite le plan de l'EPIC avec la spec de l'enfant (`atelier commit-docs`) ; sans lot retenu, rien n'est écrit au plan. Vérifié par relecture de `skills/new/SKILL.md` à la revue.
- [ ] AC-11 : Étant donné un plan d'EPIC qui cite un chantier dont le `rel_parent` n'est pas cet EPIC, ou un chantier cité par deux lots, ou un enfant qui déclare l'EPIC pour parent sans figurer au plan, quand on lance `atelier list` (texte et `--json`) et `atelier overview --json`, alors chaque écart est signalé avec l'EPIC et le chantier concernés, et le code de sortie ne change pas.

Hook
- [ ] AC-12 : Étant donné une session hors Projet, un chantier actif et une entrée de hook dont `session_title` est vide, quand le hook `UserPromptSubmit` s'exécute, alors il rend `hookSpecificOutput.sessionTitle` égal au titre de `atelier title`.
- [ ] AC-13 : Étant donné une session hors Projet dont `session_title` diffère du dernier titre écrit par atelier dans cette session (titre donné par `/rename`), quand le hook s'exécute, alors il ne rend aucun `sessionTitle`.
- [ ] AC-14 : Étant donné une session avec `CLAUDE_CODE_ENTRYPOINT=remote_projects`, quand le hook s'exécute deux fois de suite avec le même titre attendu, alors la première exécution rend un `additionalContext` qui contient le titre attendu et aucun `sessionTitle`, et la seconde ne rend rien ; quand le titre attendu change, alors il rend de nouveau un `additionalContext`.
- [ ] AC-15 : Étant donné une session sans `CLAUDE_CODE_ENTRYPOINT` ou avec une autre valeur, quand le hook s'exécute, alors il suit le comportement hors Projet (AC-12, AC-13) et ne rend jamais d'`additionalContext` de titre.
- [ ] AC-16 : Étant donné l'option à `off`, ou aucun chantier actif, ou un dépôt sans atelier, quand le hook s'exécute, alors il ne rend rien (sortie vide, code 0).
- [ ] AC-17 : Étant donné un format invalide, quand le hook s'exécute, alors il ne touche pas au titre et rend un `systemMessage` qui nomme le problème, une seule fois par session.
- [ ] AC-18 : Étant donné une erreur inattendue dans le calcul (état illisible, exception), quand le hook s'exécute, alors il sort avec le code 0 sans sortie : le prompt n'est jamais bloqué.
- [ ] AC-19 : Étant donné l'état local des derniers titres, quand plus de 50 sessions y sont enregistrées, alors seules les 50 plus récentes sont gardées.

Plugin et site
- [ ] AC-20 : Étant donné `plugin.json`, alors il déclare l'option `session_title_format` (type `string`, valeur par défaut le format de Didier) et `hooks.json` une entrée `UserPromptSubmit` vers la CLI ; `claude plugin validate ./plugins/atelier` passe. Vérifié par test et par la commande à la revue.
- [ ] AC-21 : Étant donné le site, alors la page de configuration décrit l'option, chaque placeholder, les groupes `{?…}`, `off`, trois exemples rendus et la colonne « Chantier » ; la page des limites décrit le cas des sessions de Projet (titre appliqué par l'agent, repli sans renommage automatique) sans nommer la variable non documentée ; en vouvoyant le lecteur. Vérifié par relecture à la revue et `npm run build` dans `site/`.
- [ ] AC-22 : Étant donné ce dépôt, un chantier actif en tranche, quand on mesure `atelier hook-title` (médiane de 10 exécutions, Linux, machine de la CI ou conteneur cloud), alors la durée est inférieure à 300 ms. Vérifié par mesure notée dans le bilan.

## 6. Non-fonctionnel
<!-- Une ligne chacun, ou « N/A » + raison.
Questions si manquant : qui peut lire / écrire quoi, et où l'autorisation est-elle vérifiée côté serveur ? Quel volume réaliste ? Comment l'utilise-t-on au clavier et au lecteur d'écran ? -->
- Sécurité / autorisation : le hook ne lit que l'état local du dépôt et l'option de l'utilisateur ; l'`additionalContext` ne contient que le titre et une phrase fixe, présentée comme un fait (pas comme un ordre système).
- Performance : hook synchrone avant chaque prompt, délai du hook 10 s, budget de 300 ms (AC-22) ; un échec laisse le titre inchangé (AC-18).
- Accessibilité : N/A, aucune interface ; le titre est du texte simple.
- Données personnelles : N/A, le titre ne porte que des données de chantier.
- Compatibilité : Windows, macOS, Linux (CI Node 22 et 24) ; version de Claude Code requise pour `sessionTitle` et `session_title` documentée sur le site (ADR 0011 : pas de repli pour une version antérieure).

## 7. Données de test
<!-- Jeux de données, comptes, cas à reproduire. Optionnel. -->

- Dépôts jetables des tests : un EPIC signé avec plan (lots avec et sans « Chantier »), un enfant en tranche, un enfant hors plan, un chantier sans parent.
- Entrées de hook : `session_title` vide, égal au dernier titre d'atelier, différent ; `CLAUDE_CODE_ENTRYPOINT` absent, `remote_projects`, autre.

## Amendements
<!-- Après signature : une entrée datée par modification de la spec (date, quoi, pourquoi). -->
