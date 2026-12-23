---
id: FEAT-133
type: FEAT
title: Code minimal et refactorisation dans le cycle TDD
status: draft
tdd: no
supervision: full         # full | light | minimal : vide = défaut du projet (full), fixé à la signature
branch: claude/wonderful-gates-i4ek8y
created_at: 2026-12-23
signed_by:
signed_at:
rel_parent: EPIC-131
spec_reviewed_at: 2026-12-23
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

**Principe.** C'est l'ajout de code qui se justifie, jamais l'intérêt d'une suppression. Un ajout se justifie par une exigence (spec, critère, sécurité, accessibilité, erreur à traiter) ; sans elle, il ne s'écrit pas. Une suppression prouve seulement qu'elle ne casse rien, par l'une de ces deux preuves, que l'agent nomme :

- le code est inatteignable (aucun appelant, usages dynamiques et externes compris) ;
- un test exerce le comportement que le code porte, et reste vert après la suppression.

Des contrôles verts ne suffisent pas. Sans preuve, le code reste et l'agent le signale. La règle vaut avec ou sans TDD, pour `implementer` comme pour les relecteurs.

L'ordre de préférence et la limite sont ceux du cadre d'EPIC-131 (§4) ; un ADR proposé par ce chantier les rend durables.

**Consigne dans les huit sous-agents**, en quelques lignes propres à chaque rôle, sans bloc recopié :

| Rôle | Sous-agents | Ce que la consigne demande |
|---|---|---|
| Écrire | `implementer`, `test-writer` | Suivre l'ordre de préférence avant d'écrire ; pour les tests, aucun test redondant, sans réduire la couverture des critères et de leurs cas limites |
| Concevoir | `planner` | Proposer l'approche qui ajoute le moins de code, dire ce qui peut être supprimé ou réutilisé, justifier chaque nouveau module, option ou dépendance |
| Relire | `spec-critic`, `test-reviewer`, `overfit-checker`, `reviewer` | Ne recommander un ajout qu'avec l'exigence qu'il sert ; signaler ce qui est superflu dans ce qui est relu |
| Mener une étape | `step-runner` | Ne rien ajouter à ce que la skill confiée demande (ni étape, ni fichier, ni consigne à un sous-agent) |

**Passe de refactorisation dans `/atelier:build`**, une par tranche, avec ou sans TDD :

- Elle a lieu au premier vert de la tranche, avant `overfit-checker` en TDD, avant le résumé et le commit sans TDD. `implementer` la mène.
- Elle porte sur le code de la tranche, y compris le code existant que la tranche rend inutile. Elle ne touche à aucun test figé ni à aucun test d'une tranche précédente.
- Les contrôles sont relancés après elle. Si l'un échoue, `implementer` rétablit la version verte et le dit ; la tranche continue avec cette version.
- Le compte rendu donne les lignes de code avant et après, hors tests, à titre indicatif : aucun seuil, aucun objectif. « Déjà minimal, rien à réduire » est un résultat valable. `/atelier:build` reprend ce résultat dans le résumé de la tranche.
- Le code superflu dont la suppression n'est pas prouvée (« Principe ») reste tel quel, et le compte rendu le signale.
- Pas de passe pour un `SPIKE`, une tranche « sans livrable de code », la correction d'un point de relecture, ni quand `implementer` n'a rien eu à écrire.

**Code supprimable signalé par `overfit-checker` et `reviewer`**, sur le code de la tranche ou du diff relu :

- suppression prouvée (« Principe ») : correction directe, avec sa preuve, verdict « corriger » sans qu'un scénario d'échec soit exigé ;
- toute autre remarque de minimalisme, suppression non prouvée comprise : information. Le travail hors périmètre et les interfaces publiques gardent leurs règles actuelles ;
- un test redondant n'est jamais une correction directe : information ou décision (`decisions.md` d'EPIC-131, ADR 0036).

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
- ADR 0036 : le classement des points et qui les tranche ne changent pas.
- Un test sur un texte ne vérifie qu'un contrat avec le code : pas de test qui cherche la consigne dans les agents.
- AC-6 de l'EPIC : noter au bilan les mots ajoutés aux skills et aux agents.
- Le plugin actif ici est celui de `main` (ADR 0008) : ce chantier ne profite pas de sa propre passe, d'où l'essai (AC-7).

## 4. Questions ouvertes
<!-- Questions à trancher avant ou pendant la conception. Les réponses vont dans decisions.md. Optionnel. -->

À trancher au plan :
- Passe menée dans le même lancement d'`implementer` ou dans un second lancement par `/atelier:build` ?
- Comment garder puis rétablir la version verte, alors que le code n'est pas commité ?
- Qui compte les lignes avant et après, et comment ?

## 5. Critères d'acceptation
<!-- Format : - [ ] AC-1 : Étant donné …, quand …, alors …
Chacun vérifiable : par un test automatique, ou par le moyen observable que la spec nomme (revue, CI, déploiement, mesure). Penser aux cas limites : vide, doublon, hors-ligne, utilisateur non autorisé, grand volume.
Questions si manquant : chaque critère peut-il devenir un test, ou se vérifier par un moyen observable que la spec nomme ? Que se passe-t-il si la liste est vide, très grande, si l'utilisateur n'a pas le droit, si le réseau tombe ? -->

- [ ] AC-1 : Étant donné les huit sous-agents, quand on lit leurs instructions, alors chacun porte la consigne de son rôle décrite au §2, et aucun bloc de consigne n'est recopié d'un agent à l'autre (vérifié par revue).
- [ ] AC-2 : Étant donné une tranche en TDD dont les contrôles passent pour la première fois, quand `/atelier:build` se poursuit, alors sa skill fait mener par `implementer` une seule passe de refactorisation, relance les contrôles, puis seulement lance `overfit-checker` ; le résumé donne les lignes avant et après, ou dit que le code était déjà minimal (vérifié par revue et par l'essai de l'AC-7).
- [ ] AC-3 : Étant donné une tranche sans TDD dont les contrôles passent, quand `/atelier:build` se poursuit, alors la même passe a lieu avant le résumé et le commit (vérifié par revue).
- [ ] AC-4 : Étant donné une passe après laquelle un contrôle échoue, quand `implementer` rend la main, alors la version verte d'avant la passe est rétablie, le compte rendu le dit, et la tranche continue sans nouvelle passe (vérifié par revue).
- [ ] AC-5 : Étant donné un `SPIKE`, une tranche « sans livrable de code », la correction d'un point de relecture, ou un lancement où `implementer` n'a rien eu à écrire, quand `/atelier:build` se poursuit, alors aucune passe n'a lieu (vérifié par revue).
- [ ] AC-6 : Étant donné du code supprimable dans ce qu'ils relisent, quand `overfit-checker` ou `reviewer` rend son rapport, alors une suppression prouvée est une correction directe qui donne sa preuve, toute autre remarque de minimalisme (suppression non prouvée comprise) une information, et un test redondant une information ou une décision (vérifié par revue).
- [ ] AC-7 : Étant donné un projet d'essai avec une tranche en TDD, quand `/atelier:build` y est mené avec `claude --plugin-dir ./plugins/atelier`, alors la passe a lieu entre le premier vert et `overfit-checker`, les tests figés sont inchangés et verts, et les lignes avant et après sont données (vérifié par cet essai, consigné au bilan).
- [ ] AC-8 : Étant donné l'ADR sur le minimalisme, quand on le lit, alors il pose que l'ajout de code se justifie et qu'une suppression prouve seulement qu'elle ne casse rien, donne l'ordre de préférence, la limite et les preuves admises, et il est accepté avant la clôture (vérifié par revue et par `atelier adr list`).
- [ ] AC-9 : Étant donné la page Principes du site, quand on la lit, alors elle annonce huit principes et le huitième s'intitule « Le bon code est celui qu'on n'écrit pas » ; les pages qui décrivent l'implémentation et la revue décrivent la passe et le code supprimable, et `npm run build` passe dans `site/` (vérifié par revue et par la CI du site).
- [ ] AC-10 : Étant donné du code superflu qu'aucun test n'exerce et qui n'est pas inatteignable, quand `implementer` mène la passe, avec ou sans TDD, alors il le laisse en place et le signale, même si tous les contrôles restent verts sans ce code (vérifié par revue).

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
