# Décisions : FEAT-140 Code lisible : fichiers de référence et relecture de la clarté

<!-- Une entrée par décision, au moment où elle est prise. Court et brut : c'est un journal.
Une décision qui s'impose aux chantiers suivants (portée projet) devient un ADR proposé, créé au moment de la décision (pas à la clôture) par la recette de `/atelier:plan` §5 étape 4 (`atelier adr new <slug> '<titre>'`, qui réserve le numéro) ; l'entrée porte la ligne `- Portée : projet, ADR NNNN`, et l'utilisateur l'accepte ou le rejette par `/atelier:adr NNNN` avant la clôture.
Une entrée écrite par l'IA sans accord de l'utilisateur, à tout niveau de supervision, porte `(Claude)` après la date : `## AAAA-MM-JJ (Claude) : …` ; une entrée sans ce marqueur porte un accord humain.

## AAAA-MM-JJ : décision en une phrase
- Contexte : ce qui a posé la question
- Écarté : option, parce que raison
- Conséquence : ce que ça implique pour la suite
- Portée : projet, ADR NNNN (seulement si la décision s'impose aux chantiers suivants)
-->

## 2026-12-24 : branche officielle de FEAT-140 : claude/elegant-johnson-tyfkq3 → feat/FEAT-140-code-lisible
- Raison : suivre la convention de nommage des branches plutôt que la branche imposée par la session
- Conséquence : claude/elegant-johnson-tyfkq3 existe encore avec son en-tête périmé ; feat/FEAT-140-code-lisible fait foi.

## 2026-12-24 : une référence est une copie figée, pas un fichier vivant
- Contexte : où les agents trouvent le style à imiter.
- Écarté : nommer dans `CLAUDE.md` des fichiers du code, parce qu'ils évoluent et donneraient leur propre dérive en exemple.
- Conséquence : des copies versionnées à part, que l'utilisateur fait évoluer quand il le décide.
- Portée : projet, ADR 0069

## 2026-12-24 : les agents lisent les références, l'utilisateur seul les écrit
- Contexte : un agent qui renomme une fonction partout modifierait les copies au passage.
- Écarté : laisser le dossier libre en s'en remettant à la consigne ; permettre la création seule, parce que l'utilisateur pose les copies lui-même.
- Conséquence : la garde refuse à un agent de créer ou modifier un fichier du dossier ; `reviewer` signale ce qui y a changé par le shell. Un signalement en fin de tour est écarté : plus de code, et il se déclencherait aussi quand l'utilisateur pose ses copies (SD14).

## 2026-12-24 : dossier fixe `docs/code-references/`, sans réglage (SD1)
- Contexte : l'utilisateur proposait un réglage, avec `.claude/references` par défaut, en vue d'autres agents que Claude Code (EPIC-135).
- Écarté : `.atelier/`, état local ignoré par git ; `.claude/`, lié à un agent et compté comme du code par la revue ; un réglage, parce qu'aucun projet n'a besoin d'un autre dossier et qu'EPIC-135 garde les emplacements actuels.
- Conséquence : une clé s'ajoutera sans rupture si un projet en a besoin.

## 2026-12-24 : un point de clarté n'est jamais bloquant
- Contexte : classement des remarques de `reviewer`.
- Écarté : un bloquant, parce qu'un code peu clair n'échoue pas ; une simple information, parce que rien ne serait corrigé.
- Conséquence : correction directe ou décision ; un retrait de code garde la preuve de l'ADR 0066 (SB1).

## 2026-12-26 : quatre tranches, la CLI d'abord et seule en TDD
- Contexte : l'en-tête dit `tdd: no`, mais la garde et `atelier status --json` sont de la logique vérifiable.
- Écarté : tout le chantier sans TDD, parce que l'AC-9 et l'AC-10 se vérifient par test ; l'essai dans sa propre tranche, parce que « sans livrable de code » interdirait les retouches qu'il révèle.
- Conséquence : `slice_tdd: yes` pour la tranche 1. En tranche 1, `docs/code-references` s'ajoute à `CLOSED_LIST` d'`architecture-names.test.mjs`, test antérieur (point `U1`).

## 2026-12-26 : les règles de lisibilité sont écrites dans chaque agent
- Écarté : un fichier commun aux quatre agents, parce que l'AC-3 les veut formulées pour chaque rôle et qu'il ajouterait une lecture par lancement.
- Conséquence : une évolution des règles se reporte dans quatre fichiers.

## 2026-12-26 : un seul ADR, la lecture seule n'en a pas un second (SD20)
- Écarté : un ADR sur la lecture seule, parce qu'elle découle du premier : une copie qu'un agent peut modifier n'est plus figée.
- Conséquence : l'ADR 0069 dit que la copie n'évolue que par l'utilisateur. À rouvrir si l'une devait être levée sans l'autre.

## 2026-12-26 : pas de signalement de fin de tour pour les références, sans contredire l'ADR 0004
- Contexte : l'ADR 0004 veut que ce qui passe par le shell soit détecté en fin de tour « quand c'est détectable (code modifié, tests figés touchés) » ; SD14 écarte ce signalement.
- Lecture retenue : la parenthèse vise le code et les tests figés ; `reference/limites.md` admet déjà des écritures par le shell non signalées (`.claude/atelier.json`, `bypass.json`).
- Écarté : ajouter le signalement, qui rouvre SD14 ; remplacer l'ADR 0004, disproportionné.

## 2026-12-26 : `reviewer` classe une modification des références en décision
- Contexte : la spec dit « signale, que l'utilisateur confirme », sans catégorie.
- Écarté : une information, parce qu'elle n'exige aucun traitement, donc aucune confirmation.
- Conséquence : les copies posées par l'utilisateur (commit `9d5f7a8`) donneront lieu à une confirmation.

## 2026-12-26 : précisions de la spec, sans amendement
- Compagnon : les références vivent dans l'autre dépôt, hors du diff que lit `reviewer`. Une écriture par le shell n'y est vue par personne : à écrire dans `reference/limites.md`.
- Essai de l'AC-7 : « aucune préférence » est une réponse admise. Le critère reste le même : au moins un choix pour la branche, aucun pour `main`.
- Page « configuration d'un projet » : `projet/pret-pour-ia.md` pour l'usage, `reference/configuration.md` pour la garde.
- `reviewer` ne juge ni la clarté des copies ni leur duplication avec le code dont elles sont tirées.

## 2026-12-26 : l'ADR 0069 est précisé avant son acceptation (AD1 à AD4)
- AD1 : une fonction ne fait que proposer des copies, l'utilisateur les pose lui-même. Écarté : « pose ou valide », qui laissait un agent écrire une copie après accord.
- AD2 : la règle vise les modèles désignés durablement, pas un fichier voisin cité pour une tâche.
- AD3 : le coût en compagnon est dit : la copie du code d'un client sort de son dépôt.
- AD4 : le fichier désigné à un commit donné rejoint les options écartées, parce que l'utilisateur ne pourrait pas le retoucher.

## 2026-12-26 : ADR 0069 acceptée par Opack

## 2026-12-26 : le test du refus exige « l'utilisateur seul » d'un seul tenant (D-1)
- Contexte : `test-reviewer` relève que « utilisateur » et « seul » cherchés séparément acceptent un message sans rapport, comme celui du refus « tests d'abord » (« seulement »).
- Écarté : laisser le test tel quel, parce que seule la revue verrait un message vague.
- Conséquence : le message de la garde dit « l'utilisateur seul » ou « seul l'utilisateur ».

## 2026-12-26 : un dossier de références est « vide » s'il n'a aucune entrée
- Contexte : `atelier status --json` rend `null` pour un dossier vide (AC-9), sans dire ce qu'il en est d'un dossier qui ne contient qu'un sous-dossier ou un fichier caché.
- Écarté : chercher un fichier dans les sous-dossiers, parce que c'est plus de code pour un cas improbable.
- Conséquence : un tel dossier rend son chemin ; l'agent n'y trouve rien à imiter et applique les règles seules.

## 2026-12-27 : `CLAUDE.md` cite `docs/code-references/` en tranche 4 (RD2)
- Contexte : la section « Structure » de `CLAUDE.md` ne nomme pas le dossier, et le plan ne le prévoyait pas.
- Écarté : ne pas l'ajouter, parce qu'une session ne saurait pas que ce dossier est réservé à l'utilisateur.
- Conséquence : `plan.md` complété, point reporté à la tranche 4.

## 2026-12-27 : l'absence du `README.md` des références est relayée à l'utilisateur (U2)
- Contexte : SD13 fait signaler cette absence par l'agent, mais ni `build` ni `write-tests` ne la transmettaient.
- Écarté : s'en tenir au compte rendu de l'agent, parce que l'utilisateur ne l'apprendrait pas.
- Conséquence : une phrase dans chacune des deux skills ; une information, donnée une seule fois, sans arrêt ni question.

## 2026-12-27 : aucun test pour les textes de la tranche 2
- Écarté : un test sur les textes des agents, parce qu'il chercherait une formulation (ADR 0058).
- Conséquence : AC-1, AC-2, AC-3, AC-5 et AC-11 se vérifient par la revue, comme le dit la spec.

## 2026-12-27 : les règles de lisibilité ont leur section dans chaque agent
- Écarté : les répéter dans l'écriture, la passe et la correction, parce que trois copies divergent.
- Conséquence : la passe et la correction renvoient à cette section.

## 2026-12-27 : la clarté se juge à la revue de chaque tranche
- Écarté : la juger aussi à la revue du chantier et de l'EPIC, parce que la spec vise le code de chaque tranche et que ces revues ne relisent pas ligne à ligne.
- Conséquence : une correction faite pendant la revue du chantier n'a pas de jugement de clarté ; un chantier à tranche unique en a un.

## 2026-12-27 : découper ou renommer n'est pas une remarque de minimalisme
- Contexte : dans `reviewer`, « Code supprimable » demande une preuve par un test pour toute réécriture.
- Écarté : ne rien préciser, parce qu'un point de clarté sans test serait déclassé en information.
- Conséquence : seul le retrait ou la fusion d'un cas, d'une protection, d'un paramètre ou d'une valeur rendue demande une preuve.

## 2026-12-27 : `test-reviewer` propose aussi la réécriture
- Contexte : la spec ne le demande qu'à `reviewer` (SD6).
- Écarté : signaler sans proposer, parce que `test-writer` ne saurait pas quoi corriger.

## 2026-12-27 : un test exerce `skipCheck` dans le code de l'essai (RD5)
- Contexte : sans preuve, `reviewer` rend en information le retrait d'un paramètre (SB1, ADR 0066) ; l'essai l'aurait compté comme un échec, ou aurait pris un point sur les noms pour une réussite.
- Écarté : autoriser ce retrait sans preuve dans `reviewer`, parce que la spec et l'ADR 0066 l'excluent.
- Conséquence : le `RD` attendu porte sur `skipCheck`. Dans du code sans test, un paramètre inutile reste une information.

## 2026-12-27 : hors du périmètre, la lisibilité d'un test figé est une information (RD6)
- Contexte : la spec dit « décision pour un test déjà figé » sans borne ; un ancien test du même fichier aurait sollicité l'utilisateur avant le gel.
- Écarté : ne rien préciser, parce que l'essai, sans TDD, ne montrerait pas ce bruit.
- Conséquence : la décision vaut pour un test figé des critères relus. Un utilitaire de test existant est aussi une information, `test-writer` ne devant pas le réécrire (RD4).

## 2026-12-27 : `main` est fusionnée avant l'essai, pas avant la revue du chantier
- Contexte : `main` a changé des textes de `build`, `review`, `implementer` et `reviewer` depuis le début de la branche (FEAT-62, FEAT-82).
- Écarté : mener l'essai d'abord, parce qu'une préférence aurait pu venir de ces changements.
- Conséquence : les deux plugins comparés ne diffèrent que par ce chantier. Quatre conflits résolus en gardant les deux apports.

## 2026-12-27 : en `minimal`, une modification des références suit la règle commune
- Contexte : `reviewer` en fait une décision, et l'IA tranche les décisions de revue en `minimal`.
- Écarté : une règle propre à ce cas, parce que l'ADR 0064 présente déjà ces décisions à l'utilisateur avant qu'il valide la revue du chantier.

## 2026-12-27 : résultat du premier essai de l'AC-7
- Tranche 1 : l'utilisateur préfère le code de la branche.
- Tranche 2 : pas de choix d'ensemble. Par fichier, il préfère `main` pour `lib/import.mjs` et `bin/carnet.mjs`, la branche pour `lib/entries.mjs`, `lib/report.mjs` et `test/import.test.mjs`.
- Ce qui manque aux deux versions, selon lui : des blocs pour `if` et `for` ; un nom pour une valeur intermédiaire qui le mérite (une chaîne `filter(...).map(...)` à manipuler, pas le littéral `4`) ; des paragraphes, chacun regroupant les lignes qui produisent un même résultat ; ni noms d'une lettre, ni noms trop longs.
- Coût, `build` et `review` des deux tranches : `main` 587 s, 74 289 jetons produits ; branche 552 s, 71 986 jetons produits.
- Revue sur défaut placé (211 s, 27 733 jetons produits) : `skipCheck` signalé en correction directe, règles et réécriture données ; `entries == null` en correction directe, preuve à l'appui (code inatteignable), là où le plan attendait une information ; style ancien d'`entries.mjs` non signalé, là où le plan attendait une information.
- Écart au déroulé : les deux revues de la tranche 2 recommandent de refuser un export qui n'est pas en UTF-8, ce qui demande d'amender la spec d'essai. Non fait, des deux côtés : amender revient à l'utilisateur. Ces deux revues ne sont donc pas closes.

## 2026-12-27 : les accolades relèvent du linter, pas des règles de lisibilité
- Contexte : l'utilisateur veut des blocs partout ; les fichiers de référence en mettent, et les deux versions de l'essai ne les ont pas imités.
- Écarté : une règle dans les agents, parce que le plugin sert à tous les langages ; une ligne dans le `README.md` des références, parce qu'un linter vérifie une règle mécanique à coup sûr.
- Conséquence : les règles gardent ce qui demande du jugement. Ce dépôt n'a pas de linter : en ajouter un est un autre sujet, à porter aux suites du bilan. Dans le nouvel essai, l'absence d'accolades ne départage pas les versions.

## 2026-12-27 : résultat du second essai de l'AC-7, critère atteint
- Tranche 2 refaite avec les règles complétées : l'utilisateur préfère globalement le code de la branche. Avec la tranche 1, la branche est préférée deux fois et `main` aucune.
- Départ : la fin de la tranche 1 de chaque version, dans des dépôts recréés sans l'ancienne tranche 2, pour que rien ne puisse en être recopié.
- Coût, `build` et `review` de la tranche 2 : `main` 326 s, 41 996 jetons produits ; branche 321 s, 42 268 jetons produits.
- Même écart au déroulé qu'au premier essai : les deux revues recommandent d'amender la spec d'essai, ce qui n'a été fait d'aucun côté. Elles ne sont donc pas closes.
- Limite : un seul essai par version et par tranche, jugé par une seule personne.
