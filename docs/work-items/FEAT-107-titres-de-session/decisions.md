# Décisions : FEAT-107 Titres de session configurables

<!-- Une entrée par décision, au moment où elle est prise. Court et brut : c'est un journal.
Une décision qui s'impose aux chantiers suivants (portée projet) devient un ADR proposé, créé au moment de la décision (pas à la clôture) par `atelier adr new <slug> '<titre>'` ; l'entrée porte la ligne `- Portée : projet, ADR NNNN`, et l'utilisateur l'accepte ou le rejette par `/atelier:adr NNNN` avant la clôture.

## AAAA-MM-JJ : décision en une phrase
- Contexte : ce qui a posé la question
- Écarté : option, parce que raison
- Conséquence : ce que ça implique pour la suite
- Portée : projet, ADR NNNN (seulement si la décision s'impose aux chantiers suivants)
-->

## 2026-12-09 : la colonne « Chantier » du plan d'EPIC sort de FEAT-107
- Contexte : la spec prévoyait d'ajouter, remplir et contrôler la colonne. Didier : FEAT-107 gère les titres, il ne fait que lire la colonne.
- Écarté : tout mettre dans FEAT-107 (périmètre mêlé), ou dans FEAT-89 (FEAT-107 dépendrait d'un chantier d'incohérences).
- Conséquence : FEAT-108 livre la colonne, FEAT-89 la vérification croisée ; `rel_depends_on: FEAT-108`.

## 2026-12-09 : session de Projet détectée par `CLAUDE_CODE_ENTRYPOINT=remote_projects`
- Contexte : un fil de Projet ignore `sessionTitle` (sonde du 2026-12-09) ; un seul canal par session, sans doublon (Didier).
- Écarté : rendre toujours `sessionTitle` et `additionalContext` (doublon) ; demander un réglage à l'utilisateur (bruit).
- Conséquence : variable non documentée ; si elle disparaît, repli sur `sessionTitle` et plus de renommage automatique des fils de Projet. Pas d'ADR : règle locale à ce chantier.

## 2026-12-09 : découpage en 6 tranches, `{lot}` en tranche 5
- Contexte : conception (planner). Les tranches 1 à 4 n'ont pas besoin de FEAT-108 ; la 5 attend sa fusion ; la 6 (site, mesure, version) est sans TDD.
- Écarté : attendre FEAT-108 pour commencer ; mettre `{lot}` en tranche 1 avec un lecteur provisoire (double lecture du tableau).
- Conséquence : si FEAT-108 tarde, la tranche 6 peut précéder la 5, sauf la version et les exemples `[E55 L6]`.

## 2026-12-09 : calcul d'état allégé pour le titre
- Contexte : `atelier status --json` mesure 170 à 210 ms avec FEAT-107 actif, à cause de l'index de toutes les branches ; budget de l'AC-19 : 300 ms.
- Écarté : réutiliser `commandStatus` tel quel (budget non tenu sous Windows).
- Conséquence : extraction dans `lib/cli/next-step.mjs` d'un calcul qui ne construit l'index que pour un EPIC actif ; `{epic}` se lit dans `rel_parent`.

## 2026-12-09 : noms des placeholders figés
- Contexte : les formats vivent chez l'utilisateur, hors dépôt, et FEAT-63 rendra la langue réglable.
- Écarté : traduire les noms ; permettre un renommage avec alias.
- Portée : projet, ADR 0031

## 2026-12-09 : réglage utilisateur dans les options du plugin, réglage projet dans `.claude/atelier.json`
- Contexte : le format du titre est une préférence de l'utilisateur ; aucune règle n'écrivait la pratique déjà suivie pour les modèles des sous-agents et `status_footer`.
- Écarté : tout dans `.claude/atelier.json` ; les deux lieux avec priorité à l'utilisateur.
- Portée : projet, ADR 0032

## 2026-12-09 : choix du moteur de titre (tranche 1)
- Contexte : build de la tranche 1, choix rendus par l'implementer et relus par l'overfit-checker.
- `{slice}` et `{slices}` ne sont remplis que pour une tranche numérotée (entier) : la revue du chantier (`chantier`) et la tranche unique (`null`) donnent vide, sans écrire le mot `chantier` dans le module.
- `{progress}` d'un chantier clos (`done`, `abandoned`) vaut l'étape, quelle que soit la tranche où il s'est arrêté (cohérent avec AC-4).
- `{epic}` est le nombre final de l'identifiant de l'EPIC parent.
- Les mots de `{step}` (dont `bilan`) restent en dur dans `lib/title.mjs` ; leur traduction relève de FEAT-63.
- Écarté : une constante de vocabulaire pour `chantier` (aucune n'existe, les autres modules comparent ce mot en dur).
- Surapprentissage (Didier, 2026-12-10) : OD1 corrigé (mots d'un chantier clos dans une constante partagée par `stepWord` et `{progress}`), OD2 corrigé (tranche numérotée seulement avec un nombre de tranches positif), OD3 corrigé (positions d'erreur comptées en caractères) ; OD4 écarté (tous les blancs réduits à une espace : souhaitable pour un titre) ; OD5 : cette entrée.

## 2026-12-10 : revue 1 de la tranche 1
- RD1 (Didier) : `{slice}` et `{slices}` vides pour un chantier clos, comme `{progress}` ; la règle de clôture vit dans `sliceNumber` (`6129a47`). Le champ `status` dans le résumé est écarté pour l'instant : le résumé se construit en tranche 2.
- Surapprentissage de la correction (Didier, 2026-12-10) : OD6 corrigé (commentaires décalés) ; OD7 traité par un commentaire de contrat : un chantier clos se reconnaît à son mot d'étape, donc `step` du résumé doit venir de `stepWord`. À vérifier à la revue de la tranche 2, qui construit le résumé ; option écartée : `status` dans le résumé (réouverture des tests pour un appelant qui n'existe pas encore).

## 2026-12-10 : aucun nom de personne réelle dans le code, les tests ni la spec
- Contexte : les tests des tranches 1 et 2 nommaient le format par défaut d'après Didier ; deux occurrences existaient déjà sur `main` (`test/adr-companion.test.mjs`, `skills/list/SKILL.md`).
- Écarté : un chantier à part pour les deux occurrences de `main` (trop petit, choix de Didier).
- Conséquence : tests corrigés après réouverture (84ee7bd, regel fa8710e), spec amendée ; l'exemple de `skills/list/SKILL.md` se corrige au build de la tranche 2 (code, interdit en phase de tests). Les traces de qui a décidé (« décision de Didier », « validé par Didier ») restent dans les documents de chantier : ce sont des signatures (Didier) ; l'amendement qui les avait retirées de la spec est corrigé.

## 2026-12-10 : choix du build de la tranche 2 (`atelier title`)
- Calcul allégé : `activeState(projectRoot, config, indexNeeded)` extrait de `commandStatus` ; `status` passe `needsIndex`, `title` passe `isEpic`. Écarté : réutiliser `commandStatus` (170 à 210 ms).
- Format par défaut : `plugin.json` (`userConfig.session_title_format.default`) en est la seule source dans la CLI. Écarté : une constante dans `lib/` (deux endroits à tenir alignés).
- Résolution du format : l'argument s'il est donné (même vide), sinon l'option, sinon le format par défaut ; une option absente, vide ou faite d'espaces vaut absente (OD10) ; `off` (casse et blancs ignorés) ou un argument vide : rien affiché, code 0.
- Un format invalide est signalé avant la recherche du chantier actif, donc aussi sans chantier (OD9) : le cas d'usage est d'essayer un format. Plus d'un argument : erreur qui demande des guillemets (OD11). Écarté : joindre les arguments (devine l'intention, change les espaces).
- `{epic_id}` : le premier `rel_parent` qui commence par `EPIC-` ; `{branch}` vide hors branche (`isOnBranch`).
- Surapprentissage (Didier, 2026-12-10) : OD8 l'index de toutes les branches est encore construit pour un enfant d'EPIC implémenté ou revu (base du parent, `baseOfParent`) : commentaire d'`activeState` corrigé, lecture allégée à trancher avec la mesure d'AC-19 en tranche 3. OD12 l'option n'est peut-être pas visible hors d'un hook : à sonder en tranche 3, puis à documenter. OD13 deux cas de test manquent (enfant d'EPIC implémenté, format invalide sans chantier) : à ajouter à la réouverture des tests de la tranche 3.

## 2026-12-10 : sondes de la tranche 3, d'après la documentation de Claude Code
- SB1 : un titre généré par Claude Code n'est pas un titre personnalisé et n'arrive pas dans `session_title` ; un `sessionTitle` de hook vaut `/rename` (titre personnalisé), et Claude Code ne génère plus de titre pour une session nommée (doc hooks, « SessionStart input » et « UserPromptSubmit input » ; doc sessions, « Name your sessions »). `session_title` est absent, et non vide, sans titre personnalisé : les tests couvrent les deux formes.
- OD12 : `CLAUDE_PLUGIN_OPTION_<KEY>` n'est exporté qu'aux processus des hooks, jamais aux commandes que Claude lance par l'outil Bash (doc plugins-reference, « Reference a saved value », « Where each variable resolves »). Une skill qui appelle `atelier title` doit passer le format en argument (`'${user_config.session_title_format}'`, substitué dans le contenu de la skill). À écrire sur le site en tranche 6.
- `CLAUDE_CODE_ENTRYPOINT=remote_projects` constaté dans le conteneur de ce fil de Projet.
- Troncature d'un `sessionTitle` : ignorée (Didier, 2026-12-10). Un titre de plus de 200 caractères avec `·` s'applique en entier à un fil, et les titres d'atelier en font moins de 100 : aucune sonde ni tolérance de préfixe. Écarté : tolérer un préfixe (règle pour un cas non observé), sonder (coût sans enjeu).

## 2026-12-10 : choix du build de la tranche 3 (`atelier hook-title`)
- Règles pures dans `lib/title.mjs` (`shouldWriteTitle`, `rememberTitle`, 50 sessions) ; lectures et écritures dans `lib/cli/title-hook.mjs`. Écarté : un module pur à part (même domaine, sous 400 lignes).
- État : objet `{ sessionId: dernier titre écrit }` dans `.atelier/session-titles.json` de la racine du code, ordonné par écriture (une session réécrite repasse en dernier), écrit de façon atomique et relu juste avant l'écriture. Écarté : un tableau horodaté (plus lourd sans bénéfice).
- Session de Projet (`remote_projects`) : rien pour l'instant, la tranche 4 y met l'`additionalContext` ; format invalide : silence, la tranche 4 ajoute le `systemMessage`.
- RD4 : branche d'erreur morte de `commandTitle` retirée (format déjà validé par `formatError`).
- OD8 (Didier, 2026-12-10) : non appliqué. Mesure (médiane de 10) : 147 ms pour un enfant d'EPIC, 129 ms sans parent, 104 ms sur ce dépôt ; la base du parent (`baseOfParent`) change `next.command`, donc `{step}` : l'éviter changerait le titre. La mesure d'AC-19 en tranche 6 (avec Windows) tranchera.
- Surapprentissage (Didier, 2026-12-10) : OD14 écarté (un pointeur avec avertissement, même des entrées invalides à côté d'une entrée valide, rend le hook muet : cas rare, déjà signalé par `status` et SessionStart) ; OD15 corrigé (état illisible remis à `{}`, silence pour ce prompt) ; OD16 reporté aux tests de la tranche 4 (tests purs de `shouldWriteTitle` et `rememberTitle`, ordre des plus récentes, test du prompt qui suit un état illisible) ; OD17 corrigé pour la double résolution de la configuration, l'index d'un enfant d'EPIC suit OD8 ; OD18 corrigé (`Object.hasOwn`) ; OD19 corrigé (fichier temporaire supprimé si le renommage échoue).

## 2026-12-10 : choix des tests de la tranche 4 (validés par Didier)
- RD5 : décision du hook dans une fonction pure `titleHookAnswer({ entrypoint, current, entry, expected, problem })` de `lib/title.mjs`, qui rend `{ output, entry }` (`output` : JSON du hook ou null ; `entry` : ce que la session retient, ou null si rien à écrire). L'entrée de session est opaque pour les tests : l'état pourra passer d'un titre à un objet (titre, avertissement donné) sans rouvrir les tests.
- AC-14 : le `systemMessage` contient le message de `formatError` tel quel, l'habillage est libre ; un format devenu invalide garde le titre écrit retenu (un `/rename` reste protégé). Format invalide sans chantier actif : non testé, implémentation libre.
- OD16 : tests purs de `shouldWriteTitle` et `rememberTitle` (ordre, 50 plus récentes, état reçu inchangé) ; le test du prompt qui suit un état illisible passe déjà (OD15 corrigé en tranche 3).

## 2026-12-10 : choix du build de la tranche 4 (validés par Didier)
- RD5 : décision du hook dans `titleHookAnswer` (`lib/title.mjs`) ; `lib/cli/title-hook.mjs` ne garde que lectures, écritures et affichage (5ee5405).
- État de session : une entrée `{ title, warned }` par session. Écarté : garder la chaîne seule avec un second état (l'avertissement est propre à la session, `rememberTitle` borne déjà les 50 sessions). Aucune lecture de l'ancien format (ADR 0011).
- Session de Projet : `additionalContext` (phrase fixe de la spec) seulement si le titre retenu, normalisé, diffère du titre attendu ; le titre courant de la session est ignoré ; jamais de `sessionTitle`.
- Format invalide : `systemMessage` qui contient le message de `formatError` tel quel et nomme l'option `session_title_format` et `/plugin configure atelier` (OD22) ; le titre écrit reste retenu (un `/rename` reste protégé). `off` est testé avant la validité du format. Sans chantier actif (ou sans session, configuration, pointeur sain), aucun avertissement, comme les autres cas silencieux d'AC-13.
- Surapprentissage (Didier, 2026-12-10) : OD20 corrigé (export mort de `PROJECT_ENTRYPOINT`, commentaires de l'état, paramètre `entry` de `rememberTitle`). OD21 : un avertissement par épisode d'erreur ; un format redevenu valide efface `warned` et écrit l'état sans rien afficher ; tests rouverts, deux assertions figées assouplies (`output` seul à null) et un test ajouté (regel e658cc4). Écarté : laisser l'effacement au seul titre réécrit (un ou deux avertissements selon l'étape, ou un titre figé sans message), une fois par session au sens strict. OD22 corrigé. Une session avertie jamais titrée retient `{}` une fois le format corrigé.

## 2026-12-10 : tranches 5 et 6 inversées (Didier)
- FEAT-108 n'est pas fusionné (revue de sa tranche 4 sur 7) : la tranche 5 devient le site, le build, la validation et la mesure (TDD non) ; la tranche 6 prend `{lot}`, les exemples `[E55 L6]` du site et `npm run version:minor` (TDD oui). `slice_tdd` de la tranche 5 passé à `no` (`atelier set-tdd`) ; la revue de la tranche 5 ouvrira la 6 avec le TDD du plan.
- Écarté : faire le site sous l'étiquette « tranche 5 » sans toucher au plan. Aucun document ne retient les tranches faites : `set-reviewed` avance d'une tranche et recopie le TDD du plan, si bien que `{lot}` serait passé en tranche 6 « TDD : non », sans tests figés, et le plan ne refléterait plus l'ordre réel.

## 2026-12-10 : build de la tranche 5 (site, mesure), validé par Didier
- Exemples du site sur un chantier fictif (`FEAT-12`), la règle du site écartant les identifiants internes : format par défaut sans EPIC, enfant d'EPIC sans lot (`[E7] FEAT-12 2/4 · …`, le groupe `{? L{lot}}` disparaît : vrai aujourd'hui et après la tranche 6 pour un enfant que le plan ne cite pas), et `{id} {step} ({branch})`. Rendus vérifiés par `renderTitle`. L'exemple avec un lot (`[E55 L6]`) vient en tranche 6. Écarté : une phrase « `{lot}` est vide dans cette version » (fausse après la tranche 6).
- La variable d'environnement non documentée est décrite comme « un signal que Claude Code ne documente pas », sans la nommer (AC-18).
- Version de Claude Code : `hookSpecificOutput.sessionTitle` pour `UserPromptSubmit` date de la 2.1.94 (CHANGELOG de Claude Code) ; le champ d'entrée `session_title` n'est daté nulle part : le site le dit, sans inventer de version minimale.
- La limite « option invisible des commandes lancées par l'agent » (OD12) figure aussi dans la page des limites ; `session-titles.json` ajouté au tableau du dossier `.atelier/`.
- AC-19, mesure de `atelier hook-title` sur ce dépôt, FEAT-107 en tranche 5/6, conteneur cloud Linux (4 cœurs, Node 22.23.5), 10 exécutions après une de chauffe : médiane 107 ms hors Projet (97-158 ms selon le passage), 131 ms en session de Projet (`additionalContext`). Budget de 300 ms tenu. Mesure indicative sous Windows : à faire sur le poste de l'utilisateur.

## 2026-12-10 : revue 1 de la tranche 5 (Didier)
- RD10, RD11, RD12, RD14, RD15 : site corrigé (avertissement une fois par conversation où un chantier est actif ; perte de l'état local, suppression ou sortie des 50 sessions, qui fait reprendre un titre donné par `/rename` ; argument vide distingué de l'option vide ; phrase de version ; réglage sans `/plugin` par l'extrait `pluginConfigs`).
- RD13 : l'exemple avec lot de la tranche 6 porte sur un chantier fictif (par exemple `[E7 L3]`), jamais `[E55 L6]` : les mentions `[E55 L6]` des entrées précédentes sont remplacées par celle-ci ; plan aligné.
- RD16 : essai réel dans Claude Code (`claude --plugin-dir ./plugins/atelier` : premier prompt, `/rename`, prompt suivant, `{lot}`) reporté en tranche 6, avec la version éprouvée écrite dans les limites ; il se fait sur le poste de l'utilisateur. Écarté : l'essai maintenant (un second serait nécessaire après `{lot}`) ou aucun essai (le respect d'un `/rename` n'aurait jamais été observé).

## 2026-12-14 : reprise de la tranche 6 après la fusion de main (Didier)
- `main` fusionné dans la branche (FEAT-108, FEAT-109, FEAT-89, FEAT-79). Conflit de fond : `readStatus` (autopilot, FEAT-79) lit maintenant l'état par `activeState` (FEAT-107). `hook-title` lit l'entrée standard : ajouté aux commandes que le harnais de tests refuse dans le processus (TEC-83) et à `CLAUDE.md`.
- FEAT-109 exige la trace `overfit_checked_at` avant la revue d'une tranche TDD : les deux tests de `{step}` sur une tranche implémentée passent de `implementedSlice` à `tracedSlice`, assertions inchangées (tests rouverts, décision de Didier). Écarté : changer l'assertion en `build` (le mot `review` d'une tranche n'aurait plus été couvert).
- Travail sur la branche `claude/busy-maxwell-yloqep` (session cloud, seule branche où pousser), rattachée par `/atelier:use` ; `feat/FEAT-107-titres-de-session` reste à son état du 2026-12-10.

## 2026-12-14 : build de la tranche 6 (`{lot}`), validé par Didier
- `{lot}` : `lotOrderOf` (`lib/epic-lots.mjs`, pur) réutilise `readLotsTable` et `lotCiting` de FEAT-108 ; `lotOf` (`lib/cli/title.mjs`) trouve le dossier de l'EPIC parent par `findWorkItemDirectory` dans l'arbre courant et lit son `plan.md`, modifications non commitées comprises (ADR 0025), sans index des branches. Écarté : lire le plan dans git (contraire à l'ADR 0025, plus coûteux). Vide sans EPIC parent, sans dossier ou plan, tableau illisible ou chantier non cité.
- Coût indicatif : médiane d'environ 160 ms pour `atelier title` sur un enfant d'EPIC (démarrage de Node compris), sous le budget de 300 ms d'AC-19.
- Site : exemple `[E7 L3] FEAT-12 2/4 · Export CSV des factures` (RD13).
- Surapprentissage : aucun bloquant. OD23 corrigé (contrat de `titleSummary` en commentaire). OD24 : test ajouté du lot dans le titre posé par le hook (tests rouverts, regel c903cc9).
- RD16 (essai réel dans Claude Code, version éprouvée dans les limites) : non fait, la session est dans le cloud ; reste à faire sur le poste de l'utilisateur avant la clôture.

## 2026-12-15 : essai réel (RD16, Didier)
- Essai de Didier sur son poste, Claude Code 2.1.347, plugin de la branche (`claude --plugin-dir ./plugins/atelier`), titre lu par `/resume` : titre posé au premier prompt, titre donné par `/rename` gardé au prompt suivant. `{lot}` non observé en réel, faute d'enfant d'EPIC actif sous la main : la page des limites le dit, au lieu de le donner pour éprouvé.

## 2026-12-15 : retour sur la branche du chantier (Didier)
- Le travail fait sur `claude/busy-maxwell-yloqep` est ramené sur `feat/FEAT-107-titres-de-session` (avance rapide, sans réécriture), FEAT-107 y est rattaché par `/atelier:use` et la branche est poussée (1ddadac). À partir de là, les commandes d'atelier passent par la CLI de la branche (`node plugins/atelier/bin/atelier`), qui applique FEAT-109, le plugin installé dans le conteneur cloud étant plus ancien.

## 2026-12-15 : mesure d'AC-19 sous Windows (RD25, Didier)
- Mesure indicative de `atelier hook-title` sous Windows, poste de Didier, Node 22.23.1, FEAT-107 actif (revue du chantier) sur `feat/FEAT-107-titres-de-session`, 10 exécutions après une de chauffe, une session différente à chaque fois (PowerShell, `Measure-Command`) : médiane 219 ms, sous le budget de 300 ms. Linux (reviewer, revue 1 du chantier) : 121 ms hors Projet, 145 ms en session de Projet. Les deux mesures vont au bilan.

## 2026-12-15 : relecture de l'ADR 0031 avant acceptation (Didier)
- AD1 : le motif du rejet du statu quo est corrigé (un renommage est bruyant, une erreur de format ; seul un changement de sens est silencieux).
- AD2 : la décision couvre tout le langage du format (noms et sens des placeholders, groupes `{?…}` et leur règle de disparition, `off`), qui ne peut que s'étendre ; sens de référence : la page de configuration du site. Écarté : les noms seuls, plus « ni retiré » (un changement de la règle des groupes passerait sans rien signaler).
- AD3 : le Contexte dit pourquoi la règle tient au-delà de l'ADR 0011. AD4 : la Décision ne nomme plus FEAT-63, cité dans le Contexte.

## 2026-12-15 : ADR 0031 acceptée par Didier

## 2026-12-15 : relecture de l'ADR 0032 avant acceptation (Didier)
- AD5 : exception pour un réglage de l'utilisateur que la CLI lit à chaque appel (variable d'environnement de ses réglages ; la langue de l'utilisateur, `ATELIER_LANG`, cadre d'EPIC-14) ; un réglage de l'utilisateur peut avoir pour défaut un réglage distinct du projet (ADR 0009) ; alternative « tout en variable d'environnement » écartée. Écarté : la langue en option du plugin (à passer en argument à chaque appel, contraire au cadre signé d'EPIC-14).
- AD6 : décision et conséquence reformulées sur ce qu'atelier contrôle (jamais lu dans `.claude/atelier.json`), sans affirmer ce que Claude Code permet au niveau d'un projet.
- AD7 : test de classement (ce que le dépôt reçoit ou ce qu'un contrôle accepte : projet ; le reste : utilisateur).
- AD8 : `.claude/atelier.json` de la racine d'atelier (ADR 0016) ; l'état d'atelier (ADR 0020, `.atelier/`) n'est pas un réglage.

## 2026-12-15 : ADR 0032 acceptée par Didier
