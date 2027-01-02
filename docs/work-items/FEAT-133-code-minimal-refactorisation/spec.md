---
id: FEAT-133
type: FEAT
title: Code minimal et refactorisation dans le cycle TDD
status: done
branch: claude/wonderful-gates-i4ek8y
created_at: 2026-12-23
signed_by: Opack
signed_at: 2026-12-23
rel_parent: EPIC-131
spec_reviewed_at: 2026-12-23
slice_tdd: 
adrs_reviewed: 0061, 0066
slice: work-item
slice_base: 207182807d842b0cc05caaf2e0bacd7167d04206
tests_commit: 
tests_reviewed_at: 
overfit_checked_at: 
last_slice: 3
reviewed_commit: 7a0fc6d1a7739b0d9fa0a0462339759a8ddafe6e
done_at: 2026-12-24
---

# FEAT-133 Code minimal et refactorisation dans le cycle TDD

## 1. Contexte
<!-- Pourquoi maintenant ? Qui est concerné ? Quel problème (pas la solution) ?
Questions si manquant : quel problème utilisateur, observé où ? Que se passe-t-il si on ne fait rien ? -->

Lot 1 d'EPIC-131. Deux manques dans ce qu'atelier fait écrire :

- **Pas de refactorisation.** `/atelier:build` passe du premier vert au contrôle de surapprentissage : la troisième étape du cycle TDD n'existe pas. Le premier code qui passe est celui qui part en revue.
- **Presque aucune consigne de minimalisme.** `implementer` doit écrire « le code le plus simple », `reviewer` cherche la sur-ingénierie ; les six autres sous-agents n'en disent rien. Un relecteur peut donc recommander d'ajouter du code sans se demander s'il est utile, et aucun ne signale celui qui pourrait partir.

Sans ce lot, chaque chantier continue d'ajouter du code que l'utilisateur doit relire et maintenir.

## 2. Description
<!-- Comportement attendu, du point de vue de l'utilisateur. Hors périmètre explicite.
Questions si manquant : qu'est-ce qui est hors périmètre ? Quelle est la plus petite version utile ? -->

**Principe.** C'est l'ajout de code qui se justifie, jamais l'intérêt d'une suppression.

- **Ajout** : il sert une exigence nommable (spec, critère, sécurité, performance, accessibilité, erreur à traiter, convention du projet, ADR en vigueur) ; sans elle, il ne s'écrit pas (SB2).
- **Suppression de code existant** : elle prouve seulement qu'elle ne casse rien. L'agent nomme sa preuve : le code est inatteignable (aucun appelant, usages dynamiques et externes compris), ou un test exerce le comportement qu'il porte et reste vert après la suppression.
- **Réécriture plus courte** (condenser, fusionner, remplacer par un utilitaire) : un test exerce le comportement conservé et reste vert, y compris pour le code que la tranche vient d'écrire (SB1).
- **Clarification du code écrit par la tranche**, jusqu'à la fin de la passe : renommer un élément interne, extraire une fonction, aplatir une imbrication, déplacer une fonction, retirer un commentaire devenu inutile. Aucun test n'est exigé, à condition de ne retirer, fusionner ni modifier aucun cas, effet ou interface publique. Au moindre doute, la règle de la réécriture s'applique. Clarifier du code existant demande toujours un test qui l'exerce et reste vert.
- **Ajout superflu de la tranche en cours**, jusqu'à la fin de la passe de refactorisation : l'absence d'exigence suffit pour le retirer, sans preuve ; `implementer` le cite dans son compte rendu (SD1).

Ces preuves valent pour ce que l'agent décide de lui-même : un retrait demandé par la spec, un ADR en vigueur ou l'utilisateur s'appuie sur cette demande (AB1).

Des contrôles verts ne suffisent pas. Sans preuve, le code reste et l'agent le signale. La règle vaut avec ou sans TDD, pour `implementer` comme pour les relecteurs. L'ordre de préférence et la limite sont ceux du cadre d'EPIC-131 (§4), performance ajoutée à la limite ; deux ADR proposés par ce chantier rendent ces règles durables, l'un pour les ajouts, l'autre pour les suppressions.

**Consigne dans les huit sous-agents**, en quelques lignes propres à chaque rôle, sans bloc recopié :

| Rôle | Sous-agents | Ce que la consigne demande |
|---|---|---|
| Écrire | `implementer`, `test-writer` | Suivre l'ordre de préférence avant d'écrire ; pour les tests, aucun test redondant, sans réduire la couverture des critères et de leurs cas limites |
| Concevoir | `planner` | Proposer l'approche qui ajoute le moins de code, dire ce qui peut être supprimé ou réutilisé, justifier chaque nouveau module, option ou dépendance |
| Relire | `spec-critic`, `test-reviewer`, `overfit-checker`, `reviewer` | Ne recommander un ajout qu'avec l'exigence qu'il sert ; signaler ce qui est superflu dans ce qui est relu |
| Mener une étape | `step-runner` | Ne rien ajouter à ce que la skill confiée demande (ni étape, ni fichier, ni consigne à un sous-agent) |

**Passe de refactorisation dans `/atelier:build`**, avec ou sans TDD :

- Elle suit tout lancement où `implementer` a écrit du code de la tranche, au premier vert de ce lancement : avant `overfit-checker` en TDD, avant le résumé sans TDD. `implementer` la mène. Des tests rouverts puis du nouveau code donnent donc une nouvelle passe (SD6).
- Avant la passe, `/atelier:build` commite ce code vert, sans le pousser et sans question. Ce que changent la passe et les corrections de surapprentissage va dans un second commit, après la validation habituelle, qui porte sur la tranche entière ; si rien n'a changé, il n'y a pas de second commit.
- Elle porte sur le code de la tranche, y compris le code existant que la tranche rend inutile (SD10). Elle ne modifie, ne retire et n'ajoute aucun test (SD7).
- Elle a deux buts : réduire et clarifier. En cas de conflit, la clarté l'emporte, même si le code s'allonge. Extraire ou renommer du code déjà justifié n'est pas un ajout à justifier ; une abstraction, une option ou un cas nouveau le reste.
- `implementer` peut corriger ou annuler une réduction fautive pendant la passe. S'il ne rend pas un état vert, ou si `/atelier:build` constate un rouge après elle, la version verte d'avant la passe est rétablie en entier, les contrôles sont relancés et le compte rendu le dit (SD5).
- Le compte rendu donne les lignes avant (premier vert) et après (fin de passe) des fichiers de code touchés, hors tests, à titre indicatif : aucun seuil, aucun objectif. « Déjà minimal et clair, rien à reprendre » est un résultat valable. Il cite aussi, en une ligne, les clarifications faites sans test. `/atelier:build` reprend dans le résumé de la tranche ce résultat, ces clarifications et le superflu laissé en place faute de preuve, sans que cela arrête un commit en `light` (SD2, SD8).
- Pas de passe pour un `SPIKE`, une tranche qui ne touche aucun fichier de code (« sans livrable de code » comprise), la correction d'un point de relecture, ni quand `implementer` n'a rien eu à écrire.
- Limite acceptée : si la session est coupée entre le premier vert et la passe, celle-ci est perdue ; la revue relit de toute façon le code (SD6).

**Code supprimable signalé par `overfit-checker` et `reviewer`**, sur le code de la tranche ou du diff relu :

- suppression ou réécriture prouvée (« Principe ») : correction directe, verdict « corriger » sans qu'un scénario d'échec soit exigé. Le relecteur, en lecture seule, nomme la preuve ; `implementer` constate le vert à la correction. Si un test passe au rouge, il rétablit le code et le point devient une décision (SD3) ;
- toute autre remarque de minimalisme, sans preuve : information. Les règles actuelles sur le hors périmètre, les interfaces publiques et la relance priment (SD2, SD4) ;
- un test redondant n'est jamais une correction directe : information, ou décision si le relecteur recommande de le retirer ; la règle vaut aussi pour `test-reviewer` (SD10 ; `decisions.md` d'EPIC-131, ADR 0036).

**Site.** « Le bon code est celui qu'on n'écrit pas » devient le huitième principe de la page Principes. Les pages que ce lot rend fausses ou incomplètes sont mises à jour.

**Hors périmètre** :
- réduire le code existant d'atelier, ou les skills et agents au-delà des lignes touchées (lot 3) ;
- la longueur des documents de chantier (lot 2) ;
- un seuil de lignes, un blocage ou une trace exigée par la CLI pour la passe ;
- un nouveau sous-agent ou une nouvelle option.

## 3. Points techniques identifiés
<!-- Fichiers / couches concernés, contraintes, dépendances. Optionnel. -->

- Textes : les huit fichiers de `plugins/atelier/agents/` et `skills/build/SKILL.md` (§1, §3, « Sans TDD »).
- Site : `fondations/principes.md` (« Sept principes » devient « Huit principes »), `cycle/implementation.md`, `cycle/revue.md`, `agent/revue.md`, `reference/commandes.md` ; autres pages à vérifier au plan. Style : ADR 0049.
- ADR 0026 : `implementer` ne déduit pas de git la version verte à rétablir.
- ADR 0036 : les catégories de points et qui les tranche ne changent pas ; seules les remarques de minimalisme reçoivent une règle de classement.
- Un test sur un texte ne vérifie qu'un contrat avec le code : pas de test qui cherche la consigne dans les agents.
- AC-6 de l'EPIC : noter au bilan les mots ajoutés aux skills et aux agents.
- Le plugin actif ici est celui de `main` (ADR 0008) : ce chantier ne profite pas de sa propre passe, d'où l'essai (AC-7).

## 4. Questions ouvertes
<!-- Questions à trancher avant ou pendant la conception. Les réponses vont dans decisions.md. Optionnel. -->

À trancher au plan :
- Passe menée dans le même lancement d'`implementer` ou dans un second lancement par `/atelier:build` ?
- Comment rétablir la version verte depuis le commit d'avant la passe ?
- Qui compte les lignes avant et après, et comment ?

## 5. Critères d'acceptation
<!-- Format : - [ ] AC-1 : Étant donné …, quand …, alors …
Chacun vérifiable : par un test automatique, ou par le moyen observable que la spec nomme (revue, CI, déploiement, mesure). Penser aux cas limites : vide, doublon, hors-ligne, utilisateur non autorisé, grand volume.
Questions si manquant : chaque critère peut-il devenir un test, ou se vérifier par un moyen observable que la spec nomme ? Que se passe-t-il si la liste est vide, très grande, si l'utilisateur n'a pas le droit, si le réseau tombe ? -->

- [ ] AC-1 : Étant donné les huit sous-agents, quand on lit leurs instructions, alors chacun porte la consigne de son rôle décrite au §2, et aucun bloc de consigne n'est recopié d'un agent à l'autre (vérifié par revue).
- [ ] AC-2 : Étant donné une tranche en TDD où `implementer` vient d'écrire du code et dont les contrôles passent, quand `/atelier:build` se poursuit, alors sa skill commite ce code, lui fait mener une passe de refactorisation, relance les contrôles, puis seulement lance `overfit-checker` ; le résumé donne les lignes avant et après, ou dit que le code était déjà minimal et clair, et cite le superflu laissé en place et les clarifications faites sans test (vérifié par revue et par l'essai de l'AC-7).
- [ ] AC-3 : Étant donné une tranche sans TDD dont les contrôles passent, quand `/atelier:build` se poursuit, alors le code est commité, puis la même passe a lieu avant le résumé et le second commit, sans modifier, retirer ni ajouter de test ; la passe clarifie aussi le code de la tranche qu'aucun test n'exerce, dans les limites du §2 (vérifié par revue).
- [ ] AC-4 : Étant donné une passe qui ne rend pas un état vert, que le rouge soit constaté par `implementer` ou par `/atelier:build`, quand la tranche se poursuit, alors la version verte d'avant la passe est rétablie en entier, les contrôles sont relancés, le compte rendu le dit, et aucune nouvelle passe n'a lieu (vérifié par revue).
- [ ] AC-5 : Étant donné un `SPIKE`, une tranche qui ne touche aucun fichier de code, la correction d'un point de relecture, ou un lancement où `implementer` n'a rien eu à écrire, quand `/atelier:build` se poursuit, alors aucune passe n'a lieu (vérifié par revue).
- [ ] AC-6 : Étant donné du code supprimable dans ce qu'ils relisent, quand `overfit-checker` ou `reviewer` rend son rapport au premier passage, alors une suppression ou une réécriture prouvée est une correction directe qui nomme sa preuve, et toute autre remarque de minimalisme une information, sauf règle actuelle qui prime (hors périmètre, interface publique) ; un test redondant est, pour eux comme pour `test-reviewer`, une information, ou une décision si son retrait est recommandé (vérifié par revue).
- [ ] AC-7 : Étant donné un projet d'essai avec une tranche en TDD qui rend inutile du code existant, et une branche existante superflue, atteignable et non testée dans ce que la tranche touche, quand `/atelier:build` y est mené avec `claude --plugin-dir ./plugins/atelier`, alors la passe a lieu entre le premier vert et `overfit-checker`, le code devenu inutile est retiré avec sa preuve, la branche non testée reste et est signalée, les tests figés sont inchangés et verts, et les lignes avant et après sont données (vérifié par cet essai, consigné au bilan avec le coût de la passe en temps et en jetons) (SD9).
- [ ] AC-8 : Étant donné les deux ADR sur le minimalisme, quand on les lit, alors l'un pose que l'ajout de code se justifie et donne l'ordre de préférence et la limite, l'autre pose qu'une suppression prouve seulement qu'elle ne casse rien et donne les preuves admises, et tous deux sont acceptés avant la clôture (vérifié par revue et par `atelier adr list`).
- [ ] AC-9 : Étant donné la page Principes du site, quand on la lit, alors elle annonce huit principes et le huitième s'intitule « Le bon code est celui qu'on n'écrit pas » ; les pages qui décrivent l'implémentation et la revue décrivent la passe et le code supprimable, et `npm run build` passe dans `site/` (vérifié par revue et par la CI du site).
- [ ] AC-10 : Étant donné du code existant superflu, ou du code de la tranche à condenser ou à fusionner, qu'aucun test n'exerce et qui est atteignable, quand `implementer` mène la passe, avec ou sans TDD, alors il le laisse en place et le signale, même si tous les contrôles restent verts ; un ajout superflu de la tranche en cours est retiré et cité ; une clarification du code de la tranche, au sens du §2, se fait sans test et est citée (vérifié par revue).

## 6. Non-fonctionnel
<!-- Une ligne chacun, ou « N/A » + raison.
Questions si manquant : qui peut lire / écrire quoi, et où l'autorisation est-elle vérifiée côté serveur ? Quel volume réaliste ? Comment l'utilise-t-on au clavier et au lecteur d'écran ? -->
- Sécurité / autorisation : aucun droit nouveau ; la sécurité et le traitement des erreurs font partie de la limite, jamais du code à réduire.
- Performance : une passe de plus par tranche, sans relance en boucle ; coût en temps et en jetons constaté à l'essai.
- Accessibilité : N/A pour atelier (textes d'agents et pages du site au format existant) ; dans les projets, elle fait partie de la limite.
- Données personnelles : N/A, aucune donnée lue ou écrite.
- Compatibilité : aucun format lu par la CLI ne change (ADR 0037) ; un chantier en cours reçoit la passe à sa prochaine tranche.

## 7. Données de test
<!-- Jeux de données, comptes, cas à reproduire. Optionnel. -->

## Amendements
<!-- Après signature : une entrée datée par modification de la spec (date, quoi, pourquoi). -->
- 2026-12-23 : `/atelier:build` commite le code de la tranche au premier vert, avant la passe, et ce que la passe et les corrections changent dans un second commit (§2, §4, AC-2, AC-3) ; l'exception à la preuve vise l'ajout superflu de la tranche en cours, et non plus « pas encore commité » (§2, AC-10). Pourquoi : `HEAD` devient la version verte à rétablir, sans copie de fichiers, et l'historique garde la trace de la refactorisation ; avec ce commit, l'ancienne formule n'aurait plus jamais rien couvert.
- 2026-12-23 : deux ADR au lieu d'un, l'un sur la justification des ajouts, l'autre sur la preuve des suppressions (§2, AC-8) ; un retrait demandé par la spec, un ADR en vigueur ou l'utilisateur s'appuie sur cette demande, sans autre preuve (§2). Pourquoi : ce sont deux décisions qu'on peut défaire séparément (AD5) ; à la lettre, la règle interdisait de retirer du code atteignable même sur demande, contre l'ADR 0037 (AB1).
- 2026-12-23 : la passe a deux buts, réduire et clarifier, et la clarté l'emporte sur le nombre de lignes ; clarifier le code de la tranche, sans changer son comportement, ne demande pas de test (§2, AC-2, AC-3, AC-10). Pourquoi : la passe laissait un code court mais peu lisible, et la preuve exigée l'empêchait de clarifier presque tout code écrit sans TDD.
- 2027-01-01 : `tdd: no` et `supervision: full` retirés de l’en-tête, qui ne porte plus la conduite du chantier (ADR 0071, FEAT-152)
