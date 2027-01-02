# Bilan : FEAT-133 Code minimal et refactorisation dans le cycle TDD

## 1. Résumé
Atelier demande désormais de justifier chaque ajout de code, et de prouver seulement qu'une suppression ne casse rien. Les huit sous-agents portent cette consigne selon leur rôle, et `/atelier:build` mène une passe de refactorisation après le premier vert, avec ou sans TDD.

Livré en trois tranches, toutes relues. La passe a été éprouvée par quatre essais dans un projet jetable, mais jamais jusqu'à un second commit ni un rouge.

## 2. Livré vs spécifié
Les critères portent sur des textes : ils se vérifient par revue et par essai, comme la spec le prévoit.

| Critère | Statut | Test |
|---|---|---|
| AC-1 : consigne propre à chacun des huit sous-agents | livré | revues des tranches 1 et 2 |
| AC-2 : en TDD, premier commit, passe, contrôles, puis `overfit-checker` ; résumé complet | livré | revue de la tranche 3 ; ordre constaté aux trois essais de `build` ; la ligne « Superflu laissé en place » n'est obligatoire que depuis RD13, essai rejoué |
| AC-3 : même passe sans TDD | livré | revue ; la passe n'a pas été menée par `build` sur une tranche sans TDD |
| AC-4 : passe rouge, version verte rétablie en entier | livré | revue ; séquence éprouvée à la main dans un clone, pas par `build` |
| AC-5 : cas sans passe | livré | revue |
| AC-6 : classement du code supprimable et des tests redondants | livré | revues des tranches 2 et 3 |
| AC-7 : essai en TDD | livré, avec une limite acceptée (RD15) | premier essai conforme en entier ; au dernier, mené sur les textes finaux, la branche superflue reste mais n'est plus signalée |
| AC-8 : deux ADR acceptés | livré | revue, `atelier adr list` (0061 et 0066) |
| AC-9 : huit principes, pages d'implémentation et de revue | livré | revue ; `npm run build` et contrôle du site verts en local à la clôture, CI à constater sur la PR |
| AC-10 : sans preuve, le code reste et se signale ; clarifications sans test citées | livré | revue ; essai de la passe seule sur du code volontairement confus |

Retouche de la CLI, hors des critères (RB2) : `next-step.test.mjs` › « TDD, tranche validée (trace de surapprentissage) : le code se compte depuis le début de la tranche, même avant un regel ».

La spec a été amendée trois fois, avec accord : premier commit avant la passe, deux ADR au lieu d'un, passe qui clarifie autant qu'elle réduit.

Écarts au plan : retouche de `codeCommitted` dans la CLI, `guide/demarrage-rapide.md` mis à jour, version montée à la clôture et non avant la revue du chantier (règle apportée par FEAT-114).

## 3. Choix techniques
- ADR 0061 : tout ajout de code sert une exigence nommable.
- ADR 0066 : une suppression de code prouve seulement qu'elle ne casse rien.
- La passe se place entre deux commits : `HEAD` est la version verte à rétablir, sans copie de fichiers ni commande CLI.
- Elle a son propre lancement d'`implementer`, après un vert constaté par `build` et non déclaré par l'agent.
- Le rétablissement épargne les fichiers déjà non commités avant la passe.
- En TDD, la trace d'`overfit-checker` s'enregistre après la validation : une session coupée avant revient à `build`. Le code commité se compte ensuite depuis le début de la tranche.
- La règle des preuves est redite dans `implementer`, `overfit-checker` et `reviewer`, parce qu'un sous-agent ne lit pas les autres : toute évolution se reporte dans les trois.

## 4. Éléments de code principaux
- `plugins/atelier/skills/build/SKILL.md` : la passe (fin du §1), le résumé et les deux commits (§3). À lire en premier.
- `plugins/atelier/agents/implementer.md` : ordre de préférence, preuves, mission « passe », compte rendu.
- `plugins/atelier/agents/reviewer.md` et `overfit-checker.md` : classement du code supprimable.
- `plugins/atelier/lib/cli/next-step.mjs` : `codeCommittedFact`.
- `site/cycle/implementation.md` (la passe) et `site/cycle/revue.md` (seule page qui explique les preuves).

## 5. Pistes écartées
- Exiger un test pour toute suppression : le code mort n'en a pas, et c'est le plus sûr à retirer.
- Se contenter de contrôles verts : du code non testé partirait sans que rien ne passe au rouge.
- Mener la passe dans le premier lancement d'`implementer` : moins cher, mais le premier vert ne serait que déclaré.
- Copier les fichiers dans `.atelier/`, ou reprendre le premier commit par `amend` : rétablissement partiel possible, ou trace de la refactorisation perdue.
- Un champ « tranche validée » écrit par la CLI : du code et des tests en plus, pour une coupure de session rare.

## 6. Dette assumée
- Repérer le superflu reste un jugement d'agent : la même branche a été signalée dans trois essais sur quatre (RD15).
- Clarifier sans test peut introduire une erreur que seule la revue du diff rattrape. À l'essai, la passe a remplacé `process.exitCode` par `process.exit()`, plus qu'une clarification.
- Sans TDD, une session coupée après le premier commit fait sauter la validation de la tranche ; la revue reste.
- Un fichier déjà non commité avant la passe, puis modifié par elle, n'est pas rétabli.
- Coût de la passe à l'essai : 9 s et environ 15 000 jetons pour `implementer`, une vingtaine de secondes avec le commit et les contrôles.
- Skills et agents : 53 492 mots contre 51 847 sur `main` à la dernière revue, soit 1 645 ajoutés, à décompter pour l'AC-6 d'EPIC-131.

## 7. Suites
- F1 : constater, sur un premier chantier réel, ce que les essais n'ont pas montré : une réduction suivie d'un second commit, une passe rouge puis rétablie, une passe sans TDD, une passe suivie du retrait d'une preuve ponctuelle.
- F2 : alléger le paragraphe des preuves d'`implementer.md` (244 mots d'un bloc), dans le lot 3 d'EPIC-131.
- F3 : aligner l'AC-2 d'EPIC-131, qui dit encore « pour le réduire », sur son §4 amendé (réduire et clarifier).

## 8. Verdict de revue
Neuf revues : trois pour la tranche 1, deux pour la tranche 2, deux pour la tranche 3, deux pour le chantier, sans aucun point (la dernière sur 34dc9d1, après la fusion de `main`).

| Point | Traitement |
|---|---|
| RB1. Une coupure après le premier commit fait perdre les points et la validation | corrigé (8db9dd5, b9638bf) |
| RB2. Après un test ajouté sans nouveau code, la revue n'est plus atteinte | corrigé (b9638bf), test ajouté |
| RD1. Une réécriture « pour clarifier » échappe à la preuve | corrigé (8db9dd5), puis assoupli par amendement pour le code de la tranche |
| RD2. Le rétablissement oublie la documentation | corrigé (8db9dd5) |
| RD3. Liste incomplète des fichiers donnée à la passe | corrigé (8db9dd5) |
| RD4. Le raccourci saute `implementer` après un amendement | corrigé (b9638bf) |
| RD5. Ancien calcul de `codeCommitted` sur le site | corrigé (4081269) |
| RD6. L'exception « non bloquante » s'étend à l'ADR 0037 | corrigé (a16d947) |
| RD7. La limite manque à ceux qui recommandent de réduire | corrigé (a16d947) |
| RD8. Un critère peut rester sans test qui le cite | corrigé (a16d947) |
| RD9. `implementer` en retard sur les deux ADR | corrigé (77c46e8) |
| RD10. `planner` propose des suppressions sans preuve | corrigé (77c46e8) |
| RD11. Lisibilité et minimalisme confondus par `reviewer` | corrigé (77c46e8) |
| RD12. Page Implémentation : exception trop large | corrigé (77c46e8) |
| RD13. Superflu laissé en place absent du résumé | corrigé (77c46e8) |
| RD14. Le sujet de ed0a4d4 porte l'identifiant de l'EPIC | exception acceptée par l'utilisateur : le sujet désigne bien le document amendé, le commit est poussé |
| RD15. Branche non testée non signalée au dernier essai (AC-7) | corrigé (9fc7ec1) : limite écrite, accord de l'utilisateur |

- Verdict : accepté
- Validé par : Opack
- Date : 2026-12-24
