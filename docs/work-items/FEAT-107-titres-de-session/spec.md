---
id: FEAT-107
type: FEAT
title: Titres de session configurables
status: done
branch: feat/FEAT-107-titres-de-session
rel_depends_on: FEAT-108
created_at: 2026-12-09
signed_by: Opack
signed_at: 2026-12-09
slice_tdd: 
tests_commit: 470b0a9
slice: work-item
slice_base: 1ddadacefad0eb2ac33df2b2041b54acc847b6bb
overfit_checked_at: 
last_slice: 6
tests_reviewed_at: 2026-12-15
reviewed_commit: 03005eee7da88b8479ff06edaec4f1914a1f770f
adrs_reviewed: 0031, 0032
done_at: 2026-12-15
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

**Le format.** Une option du plugin, `session_title_format` (réglage utilisateur, `/plugin configure atelier` ou `/config`), contient un modèle à placeholders. Valeur par défaut : `{?[E{epic}{? L{lot}}] }{id} {progress} · {title}`. La valeur `off` désactive la fonction.

Placeholders (noms anglais, stables) :

| Placeholder | Valeur | Exemple |
|---|---|---|
| `{id}` | identifiant du chantier | `TEC-80` |
| `{title}` | `title` de la spec | `Retirer les tests de chantier restants` |
| `{type}` | type du chantier | `TEC` |
| `{epic}` | numéro de l'EPIC parent (`rel_parent`), vide sans parent EPIC | `55` |
| `{epic_id}` | identifiant de l'EPIC parent | `EPIC-55` |
| `{lot}` | ordre du lot du chantier dans le plan de l'EPIC parent (colonne « Chantier »), vide sinon | `6` |
| `{slice}` | numéro de la tranche en cours d'un chantier à plusieurs tranches, vide sinon (tranche unique, revue du chantier, clôture, sans plan) | `2` |
| `{slices}` | nombre de tranches d'un chantier à plusieurs tranches, vide sinon | `4` |
| `{progress}` | `{slice}/{slices}` quand les deux sont présents, sinon `{step}` (SD1) | `2/4` |
| `{step}` | étape courante, en mot court | `tests` |
| `{branch}` | branche courante, vide en HEAD détaché | `tec/TEC-80-retirer-tests-chantier` |

Mots de `{step}` (SD2) : ils se dérivent de la prochaine commande d'étape que calcule déjà la CLI (`nextCommand` de `atelier status --json`), sans nouveau classement des phases :

| État | `{step}` |
|---|---|
| statut `done` ou `abandoned` | `done`, `abandoned` |
| prochaine commande `/atelier:new` ou `/atelier:sign` (pas de spec, brouillon), hors EPIC signé et planifié | `spec` |
| `/atelier:plan` | `plan` |
| `/atelier:write-tests` | `tests` |
| `/atelier:build` | `build` |
| `/atelier:review` (revue de tranche, du chantier, d'ensemble d'un EPIC) | `review` |
| `/atelier:close` | `bilan` |
| EPIC signé et planifié, quelle que soit la prochaine commande sauf `/atelier:review` et `/atelier:close` (enfants à ouvrir ou en cours) | `lots` |
| aucun des cas précédents | `spec` si la spec est en brouillon, sinon vide |

Ils sont écrits ici en une seule langue, et `bilan` détonne parmi des mots anglais : leur langue et leur traduction relèvent de FEAT-63 (catalogue des messages), à qui ce point est signalé.

**Groupes optionnels.** Un groupe `{?…}` disparaît entièrement si l'un de ses propres placeholders, hors ceux de ses groupes imbriqués, est vide ; les groupes s'imbriquent, et un groupe sans placeholder propre reste toujours (SD3). Grammaire (SD3) : `{nom}` pour un placeholder du tableau, `{?…}` pour un groupe ; tout autre usage d'accolade est invalide (`}` isolé, `{}`, `{?}` vide compris, `{inconnu}`, groupe non refermé). Pas d'accolade littérale. Une valeur faite seulement d'espaces compte comme vide. Ainsi, avec le format par défaut : `[E55 L6] TEC-80 2/4 · …` pour un lot d'EPIC, `[E73] FEAT-100 spec · …` pour un enfant absent du plan de son EPIC, `FEAT-107 spec · …` sans EPIC. Les espaces en trop (début, fin, doubles) sont retirés du résultat.

**Le numéro de lot.** `{lot}` est l'« Ordre » de la ligne du tableau des lots du plan de l'EPIC parent dont la colonne « Chantier » cite le chantier, l'identifiant étant comparé à l'identique à chacun des identifiants de la cellule (`FEAT-10` ne trouve pas `FEAT-107`) ; si plusieurs lignes le citaient (plan incohérent), la première l'emporte (SD4). Cette colonne, son remplissage et sa mise à jour viennent d'un chantier préalable (voir §4) ; FEAT-107 ne fait que la lire. Un enfant absent de la colonne n'a pas de lot. Les incohérences entre le plan et les `rel_parent` relèvent de FEAT-89.

**Application, un seul canal par session.**
- Hors session de Projet (CLI, Claude Code Desktop, IDE, cloud hors Projet) : un hook `UserPromptSubmit` rend `hookSpecificOutput.sessionTitle`. Il écrit quand atelier n'a encore rien écrit dans la session (première prise en main, même si Claude Code a déjà nommé la conversation tout seul : SB1), puis seulement si le titre courant (`session_title` reçu par le hook) est vide ou est le dernier titre écrit par atelier. Ainsi un titre donné à la main (`/rename`) après la première prise en main n'est plus remplacé ; un `/rename` fait avant qu'un chantier soit actif l'est, et la page des limites le dit. Les deux titres se comparent après normalisation des espaces (SD5).
- En session de Projet (variable d'environnement `CLAUDE_CODE_ENTRYPOINT=remote_projects`) : le Projet ignore `sessionTitle`. Le hook injecte à la place une ligne de contexte (`additionalContext`), **seulement quand le titre attendu change** dans la session, invisible pour l'utilisateur. La phrase est fixe et présente le titre comme une donnée (SD6) : « Titre attendu de cette conversation selon atelier : <titre>. À appliquer si un outil permet de renommer la conversation et que l'utilisateur ne l'a pas nommée lui-même. » Un fil renommé à la main n'est donc protégé que par le jugement de l'agent, et un titre que l'agent n'applique pas n'est pas redemandé avant le prochain changement : la page des limites le dit.
- La variable `CLAUDE_CODE_ENTRYPOINT` n'est pas documentée. Si elle disparaît, le hook retombe sur `sessionTitle` : les fils de Projet perdent le renommage automatique, rien ne casse.

**Commande.** `atelier title` affiche le titre calculé pour le chantier actif (format passé en argument ou celui de l'option), pour essayer un format et pour les skills.

**Site.** Une section de la page de configuration décrit l'option, les placeholders, les groupes et des exemples ; la page des limites décrit le comportement en session de Projet sans nommer la variable non documentée.

Hors périmètre :
- un titre par projet (`.claude/atelier.json`) : c'est un réglage de l'utilisateur ;
- la colonne « Chantier » du plan d'EPIC, son remplissage et sa mise à jour (chantier préalable) ;
- la vérification croisée plan d'EPIC ↔ `rel_parent` (FEAT-89) ;
- la traduction des mots de `{step}` (FEAT-63) ;
- le titre du terminal (séquences OSC) ;
- tout renommage par un mod (aucune API de titre) ;
- la réécriture des consignes du projet atelier qui imposent aujourd'hui le format à la main (Didier les allège après la fusion).

## 3. Points techniques identifiés
<!-- Fichiers / couches concernés, contraintes, dépendances. Optionnel. -->

- `lib/title.mjs` (pur) : analyse du format, rendu à partir d'un résumé d'état, mot de `{step}`, décision du hook (écrire, injecter, ne rien faire). `lib/cli/title.mjs` : commande `atelier title`, entrée `atelier hook-title` (lecture de l'entrée du hook, de l'option `CLAUDE_PLUGIN_OPTION_SESSION_TITLE_FORMAT`, du dernier titre écrit). ADR 0026 : toute la règle est dans la CLI.
- `hooks/hooks.json` : entrée `UserPromptSubmit` ; `plugin.json` : option `session_title_format` (type `string`, sans `options`).
- Lecture du lot : par la fonction de lecture de la colonne « Chantier » que livre le chantier préalable (plan lu dans l'arbre courant, ADR 0025) ; pas de seconde lecture du tableau dans FEAT-107.
- Dernier titre écrit par session : petit état local dans `.atelier/` de la racine du code, compagnon compris (déjà ignoré par git), écrit de façon atomique (fichier temporaire puis renommage), borné en taille (SD5).
- Sondes à faire au début de la construction et à noter dans `decisions.md` (SB1, SD5) : Claude Code renomme-t-il encore la conversation après un `sessionTitle` rendu au premier prompt ? Tronque-t-il ou normalise-t-il un `sessionTitle` (longueur maximale, caractères comme `·`) ? Une troncature se traite en comparant sur la longueur conservée.
- Détection d'une session de Projet par une variable non documentée, avec repli : une entrée dans `decisions.md`, sans ADR.
- Coût : le hook est synchrone avant chaque prompt. `atelier status` coûte environ 70 ms sans chantier actif ; à mesurer avec un chantier actif avant le plan.

## 4. Questions ouvertes
<!-- Questions à trancher avant ou pendant la conception. Les réponses vont dans decisions.md. Optionnel. -->

- Dépendance : la colonne « Chantier » (ajout, remplissage par `/atelier:new`, mise à jour, EPIC ouverts) est l'objet d'un chantier préalable, décision de Didier du 2026-12-09 ; FEAT-108 « Lier les lots d'un EPIC à leurs chantiers », déclaré en `rel_depends_on`. FEAT-89 en dépend aussi pour la vérification croisée.
- Format invalide (placeholder inconnu, `{?` non refermé) : tranché par Didier le 2026-12-09, `atelier title` sort en erreur en nommant le problème ; le hook laisse le titre inchangé et prévient une fois par épisode d'erreur, jusqu'à ce que le format redevienne valide (`systemMessage`) : AC-6 et AC-14.

## 5. Critères d'acceptation
<!-- Format : - [ ] AC-1 : Étant donné …, quand …, alors …
Chacun vérifiable : par un test automatique, ou par le moyen observable que la spec nomme (revue, CI, déploiement, mesure). Penser aux cas limites : vide, doublon, hors-ligne, utilisateur non autorisé, grand volume.
Questions si manquant : chaque critère peut-il devenir un test, ou se vérifier par un moyen observable que la spec nomme ? Que se passe-t-il si la liste est vide, très grande, si l'utilisateur n'a pas le droit, si le réseau tombe ? -->

Format et rendu
- [ ] AC-1 : Étant donné un chantier actif TEC-80, enfant d'EPIC-55 cité au lot 6 de son plan (dans une cellule qui porte aussi d'autres identifiants, dont un qui commence par `TEC-80`, comme `TEC-800`), en tranche 2 sur 4, quand on rend le format par défaut, alors le titre est `[E55 L6] TEC-80 2/4 · <titre de la spec>`.
- [ ] AC-2 : Étant donné un chantier enfant d'un EPIC dont le plan ne le cite pas, quand on rend le format par défaut, alors le titre est `[E<n>] <ID> <progress> · <titre>` (groupe du lot supprimé) ; étant donné un chantier sans parent EPIC, alors il est `<ID> <progress> · <titre>`, sans crochets ni espace en tête.
- [ ] AC-3 : Étant donné chacun des placeholders du tableau de la §2, quand on rend un format qui le contient seul, alors il vaut la valeur décrite, et une chaîne vide quand la donnée manque.
- [ ] AC-4 : Étant donné chacune des lignes du tableau des mots de `{step}` (§2), quand on rend `{step}`, alors il vaut le mot de la ligne ; étant donné un chantier à tranche unique, en revue du chantier, à clôturer ou clos, quand on rend `{progress}`, alors il vaut `{step}` (`build`, `review`, `bilan`, `done`…) et jamais un texte en `n/` ou `chantier/N` ; étant donné une tranche dont le numéro dépasse le nombre du plan, alors `{progress}` vaut `5/4`.
- [ ] AC-5 : Étant donné des groupes `{?…}` imbriqués, quand un placeholder d'un groupe intérieur est vide, alors seul ce groupe disparaît ; quand un placeholder propre au groupe extérieur est vide, alors le groupe extérieur disparaît en entier ; un groupe sans placeholder propre reste ; une valeur faite d'espaces compte comme vide. Les espaces de début, de fin et doublés sont retirés du résultat.
- [ ] AC-6 : Étant donné un format avec un placeholder inconnu, un groupe non refermé, un `}` isolé, `{}` ou `{?}`, quand on lance `atelier title`, alors la commande sort en erreur (code non nul) avec un message qui nomme le placeholder ou la position fautive, et n'affiche aucun titre.
- [ ] AC-7 : Étant donné un chantier actif, quand on lance `atelier title` sans argument, alors elle affiche le titre rendu avec le format de l'option (le format par défaut si l'option est absente ou vide) ; avec un format en argument, elle rend ce format, et n'affiche rien avec le code 0 si ce format est `off` ou vide ; sans chantier actif, avec plusieurs chantiers candidats, un pointeur vers un chantier sans spec, un compagnon inutilisable, ou le format `off`, elle n'affiche rien et sort avec le code 0 (SD7).

Hook
- [ ] AC-8 : Étant donné une session hors Projet, un chantier actif et une entrée de hook dont `session_title` est vide, quand le hook `UserPromptSubmit` s'exécute, alors il rend `hookSpecificOutput.sessionTitle` égal au titre de `atelier title`.
- [ ] AC-9 : Étant donné une session hors Projet où atelier a déjà écrit un titre et dont `session_title` diffère de ce dernier titre après normalisation des espaces (titre donné par `/rename`), quand le hook s'exécute, alors il ne rend aucun `sessionTitle` ; s'il n'en diffère que par les espaces, il rend le titre attendu quand celui-ci a changé, et rien quand il est inchangé.
- [ ] AC-10 : Étant donné une session hors Projet où atelier n'a encore rien écrit et dont `session_title` est un titre non vide (donné par Claude Code ou à la main), quand le hook s'exécute avec un chantier actif, alors il rend `sessionTitle` (SB1).
- [ ] AC-11 : Étant donné une session avec `CLAUDE_CODE_ENTRYPOINT=remote_projects`, quand le hook s'exécute deux fois de suite avec le même titre attendu, alors la première exécution rend un `additionalContext` égal à la phrase fixe du §2 avec le titre attendu, et aucun `sessionTitle`, et la seconde ne rend rien ; quand le titre attendu change, alors il rend de nouveau un `additionalContext`.
- [ ] AC-12 : Étant donné une session sans `CLAUDE_CODE_ENTRYPOINT` ou avec une autre valeur, quand le hook s'exécute, alors il suit le comportement hors Projet (AC-8, AC-9, AC-10) et ne rend jamais d'`additionalContext` de titre.
- [ ] AC-13 : Étant donné l'option à `off`, aucun chantier actif, plusieurs chantiers candidats, un pointeur vers un chantier sans spec, un compagnon inutilisable, un dépôt sans atelier ou une entrée de hook sans `session_id`, quand le hook s'exécute, alors il ne rend rien (sortie vide, code 0).
- [ ] AC-14 : Étant donné un format invalide, quand le hook s'exécute, alors il ne touche pas au titre et rend un `systemMessage` qui nomme le problème, une seule fois par épisode d'erreur : l'avertissement revient dans la même session si le format, redevenu valide, est de nouveau invalide.
- [ ] AC-15 : Étant donné une erreur inattendue dans le calcul (état illisible, exception), quand le hook s'exécute, alors il sort avec le code 0 sans sortie : le prompt n'est jamais bloqué.
- [ ] AC-16 : Étant donné l'état local des derniers titres, quand plus de 50 sessions y sont enregistrées, alors seules les 50 plus récentes sont gardées ; l'état est rangé dans `.atelier/` de la racine du code, en compagnon aussi.

Plugin et site
- [ ] AC-17 : Étant donné `plugin.json`, alors il déclare l'option `session_title_format` (type `string`, valeur par défaut `{?[E{epic}{? L{lot}}] }{id} {progress} · {title}`) et `hooks.json` une entrée `UserPromptSubmit` vers la CLI ; `claude plugin validate ./plugins/atelier` passe. Vérifié par test et par la commande à la revue.
- [ ] AC-18 : Étant donné le site, alors la page de configuration décrit l'option, chaque placeholder, les groupes `{?…}`, `off` et trois exemples rendus ; la page des limites décrit le `/rename` fait avant la première prise en main (remplacé) et le cas des sessions de Projet (titre appliqué par l'agent, renommage manuel non protégé, pas de nouvelle demande avant le prochain changement, repli sans renommage automatique) sans nommer la variable non documentée ; elle dit aussi qu'aucune accolade littérale n'est possible ; en vouvoyant le lecteur. Vérifié par relecture à la revue et `npm run build` dans `site/`.
- [ ] AC-19 : Étant donné ce dépôt, un chantier actif en tranche, quand on mesure `atelier hook-title` (médiane de 10 exécutions, Linux, machine de la CI ou conteneur cloud), alors la durée est inférieure à 300 ms. Vérifié par mesure notée dans le bilan, avec une mesure indicative sous Windows.

## 6. Non-fonctionnel
<!-- Une ligne chacun, ou « N/A » + raison.
Questions si manquant : qui peut lire / écrire quoi, et où l'autorisation est-elle vérifiée côté serveur ? Quel volume réaliste ? Comment l'utilise-t-on au clavier et au lecteur d'écran ? -->
- Sécurité / autorisation : le hook ne lit que l'état local du dépôt et l'option de l'utilisateur ; l'`additionalContext` ne contient que le titre et une phrase fixe, présentée comme un fait (pas comme un ordre système).
- Performance : hook synchrone avant chaque prompt, délai du hook 10 s, budget de 300 ms (AC-19) ; un échec laisse le titre inchangé (AC-15).
- Accessibilité : N/A, aucune interface ; le titre est du texte simple.
- Données personnelles : N/A, le titre ne porte que des données de chantier.
- Compatibilité : Windows, macOS, Linux (CI Node 22 et 24) ; version de Claude Code requise pour `sessionTitle` et `session_title` documentée sur le site (ADR 0011 : pas de repli pour une version antérieure).

## 7. Données de test
<!-- Jeux de données, comptes, cas à reproduire. Optionnel. -->

- Dépôts jetables des tests : un EPIC signé avec plan dont la colonne « Chantier » cite un enfant, un enfant en tranche, un enfant absent de la colonne, un chantier sans parent.
- Entrées de hook : `session_title` vide, égal au dernier titre d'atelier, différent ; `CLAUDE_CODE_ENTRYPOINT` absent, `remote_projects`, autre.

## Amendements
<!-- Après signature : une entrée datée par modification de la spec (date, quoi, pourquoi). -->
- 2026-12-09 : précisions issues de la conception (manques relevés par le planner, réponses validées par Didier) : un EPIC planifié donne toujours `lots` sauf en revue et en clôture ; `{branch}` vide en HEAD détaché ; `atelier title` avec un format `off` ou vide en argument n'affiche rien ; entrée de hook sans `session_id` : rien ; seuls les espaces diffèrent et titre attendu inchangé : rien. AC-3, AC-4, AC-7, AC-9 et AC-13 précisés.
- 2026-12-10 : tests rouverts (gel quitté : 086292e) : revue 1 de la tranche 1 : RD1 ({slice} et {slices} vides pour un chantier clos) et RD2 (AC-3 pour {id} et {progress})
- 2026-12-10 : tests regelés : 0f6cedb
- 2026-12-10 : tests rouverts (gel quitté : 493aa41) : nom d'une personne dans les tests (DIDIER_FORMAT, commentaires, noms de tests) : remplacé par le format par défaut
- 2026-12-10 : tests regelés : 84ee7bd
- 2026-12-10 : le nom d'une personne réelle retiré du contexte, de la description, des questions ouvertes et d'AC-17, qui nomme désormais le format par défaut en clair ; demande du mainteneur, aucune donnée personnelle dans le dépôt. Critères inchangés sur le fond.
- 2026-12-10 : traces des décisions de Didier rétablies (contexte, hors périmètre, questions ouvertes), retirées à tort par l'amendement précédent : ce sont des signatures, à conserver ; seul le format par défaut (§2, AC-17) reste décrit sans nom. Demande de Didier.
- 2026-12-10 : tests rouverts (gel quitté : c2daab1dc9a9a6d94a057605950a254c7bd2e61d) : FEAT-44 AC-8 fige le contenu de hooks.json : la tranche 3 y ajoute l'entrée UserPromptSubmit du titre
- 2026-12-10 : tests regelés : a1c47ab
- 2026-12-10 : tests rouverts (gel quitté : fd44c09) : OD21 : un avertissement par épisode d'erreur (warned effacé dès que le format redevient valide), choix de Didier
- 2026-12-10 : tests regelés : e658cc4
- 2026-12-10 : AC-14 et la question ouverte du format invalide disent « une seule fois par épisode d'erreur » au lieu d'« une seule fois par session », pour suivre le choix OD21 de Didier déjà appliqué par le code et les tests ; RD8 de la revue 1 de la tranche 4 (accord de Didier).
- 2026-12-10 : tests rouverts (gel quitté : e658cc4) : RD7 de la revue 1 de la tranche 4 : session avertie dont le format redevient valide mais rend un titre vide : warned effacé (choix de Didier)
- 2026-12-10 : tests regelés : addc2a5
- 2026-12-10 : TDD de la tranche 5 : désactivé : tranches 5 et 6 inversées (FEAT-108 pas fusionné), la tranche 5 est le site, choix de Didier
- 2026-12-14 : tests rouverts (gel quitté : c722dfb1854df5e915dc6836cca5bc902d6ce6ca) : FEAT-109 (fusion de main) exige la trace overfit-checker avant la revue d'une tranche TDD : les deux tests de {step} sur une tranche implémentée passent de implementedSlice à tracedSlice, assertions inchangées
- 2026-12-14 : tests regelés : 7e4eeb0
- 2026-12-14 : tests rouverts (gel quitté : 7e4eeb0) : OD24 (overfit-checker, tranche 6) : ajouter un test de {lot} dans le titre posé par le hook hook-title
- 2026-12-14 : tests regelés : c903cc9
- 2026-12-15 : tests rouverts (gel quitté : c903cc9) : Revue du chantier : RB1 (le helper commandTitle de title-hook.test.mjs lance le binaire, contre l'ADR 0033), RD23 (en-tête et noms de tests périmés, assertions inchangées), RD22 (test pur de isOff déplacé dans lib/title.mjs)
- 2026-12-15 : tests regelés : 470b0a9
- 2027-01-01 : `tdd: yes` et `supervision: full` retirés de l’en-tête, qui ne porte plus la conduite du chantier (ADR 0071, FEAT-152)
