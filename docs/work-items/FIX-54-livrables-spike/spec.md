---
id: FIX-54
type: FIX
title: Livrables d'un SPIKE perdus faute de fusion
status: draft
tdd:                 # yes | no : décision humaine, obligatoire avant signature
branch: fix/FIX-54-livrables-spike
created_at: 2026-12-02
source: discussion avec Didier, 2026-12-02 (site, page Fondations > Types, section SPIKE)
signed_by:
signed_at:
---

# FIX-54 Livrables d'un SPIKE perdus faute de fusion

## 1. Problème
<!-- Observé, attendu, impact (qui, combien, gravité), source (lien Sentry / issue, release, plateforme). -->
- Observé : le site (`site/fondations/types.md`, `site/guide/vue-ensemble.md`, `site/cycle/revue.md`) et le template `spec-spike.md` disent qu'un SPIKE n'est « jamais fusionné », tout en faisant de sa réponse (bilan), de ses décisions (ADR) et de ses suites (`Fn`) le livrable. Si l'on suit le site, ces documents restent sur une branche jamais fusionnée, puis disparaissent avec elle. À l'inverse, `/atelier:close` propose la PR d'un SPIKE comme celle de tout chantier, sans rien retirer : si l'on suit l'outil, le code jetable est fusionné.
- Attendu : un SPIKE modifie temporairement du code pour arriver à des conclusions. On conserve le contexte (la spec) et les conclusions (bilan, `decisions.md`, ADR), et on jette le code. La PR du SPIKE est fusionnée et n'apporte que ces documents.
- Impact : tout projet qui mène un SPIKE. Sans fusion : `atelier follow-ups` ne voit pas ses suites sur la branche par défaut, un chantier qui en découle avec `rel_origin: <SPIKE>/Fn` est refusé à la signature (suite introuvable dans l'arbre courant), l'ADR proposé n'arrive jamais, et l'identifiant du SPIKE redevient libre une fois sa branche supprimée. Avec fusion telle quelle : du code d'exploration non revu atteint la branche par défaut.
- Source : discussion avec Didier le 2026-12-02.

## 2. Reproduction
<!-- Étapes, environnement, données, compte. Reproduit en local : oui / non (si non : comment prouvera-t-on la correction ?).
Question si manquant : arrive-t-on à reproduire ? Sinon, quel signal prouvera que c'est corrigé ? -->
Reproduit en lecture du code et de la documentation :
1. Ouvrir un SPIKE, modifier du code, écrire le bilan avec une suite `F1`, `atelier close-check` : accepté, alors que le diff de la branche contient du code.
2. Ne pas fusionner (consigne du site), revenir sur la branche par défaut, ouvrir un chantier avec `rel_origin: <SPIKE>/F1` : `atelier check-spec` le refuse (`relationProblems`, `lib/relations.mjs` : la suite doit exister dans le bilan de l'arbre courant).

## 3. Cause probable
<!-- Hypothèse AVEC sa preuve (ligne de code, trace, breadcrumb). Confiance : forte / moyenne / faible.
Question si manquant : qu'est-ce qui prouve la cause, au-delà de l'intuition ? -->
La règle « jamais fusionné » confond le code et le chantier. Rien dans l'outil ne la porte : `closeProblems` (`lib/close.mjs`) ne regarde pas le contenu du diff d'un SPIKE, et `/atelier:close` §3.4 propose la PR sans exception. Confiance : forte.

## 4. Solution proposée
<!-- Correction de la cause, pas du symptôme (sinon le dire et pourquoi). Fichiers touchés.
Questions si manquant : corrige-t-on la cause ou le symptôme ? Des données déjà corrompues sont-elles à réparer ? -->
Règle : **un SPIKE se fusionne toujours, et ne fusionne que ses documents.**
- `atelier close-check` (et donc `atelier set-status done`) refuse un SPIKE dont le diff entre sa base et `HEAD` touche un fichier hors du dossier du chantier et du dossier des ADR de la configuration (`decisionsDir` aujourd'hui ; `adrDir` si FEAT-53 est fusionné avant). Le message nomme les fichiers en trop et dit de retirer le code par un commit avant la clôture.
- Le code et les tests d'un SPIKE sont retirés par un commit avant le bilan. Pour un SPIKE en TDD, ce retrait ne périme ni la revue ni le gel des tests : un commit qui ne fait que ramener des fichiers à leur état de la base est admis après la revue.
- Le template `spec-spike.md` porte `tdd: no` par défaut ; `/atelier:new` ne pose pas la question TDD pour un SPIKE, mais dit que `tdd: yes` reste possible (process complet : tranches, gel, revues).
- `/atelier:close` : pour un SPIKE, retrait du code avant le bilan, et la PR est fusionnée comme les autres.
- Site (vouvoiement du lecteur) : `fondations/types.md`, `guide/vue-ensemble.md`, `cycle/revue.md`, `cycle/cloture.md`, `reference/commandes.md`, `reference/glossaire.md` ; template `spec-spike.md`. « Jamais fusionné » devient « le code n'est jamais fusionné, le chantier l'est ».
- Pas d'étiquette git pour garder le code : le bilan se suffit à lui-même ; un extrait de code utile à la conclusion y est recopié.
- Fichiers touchés : `lib/close.mjs`, `lib/cli/close.mjs`, la règle de fraîcheur de la revue et du gel (`lib/review.mjs`, `lib/tdd*.mjs` selon le plan), `templates/spec-spike.md`, `skills/new/SKILL.md`, `skills/close/SKILL.md`, `skills/review/SKILL.md`, les pages du site ci-dessus, tests dans `plugins/atelier/test/`.
- Données à réparer : aucune ; aucun SPIKE n'a été mené dans ce dépôt.

## 5. Critère de non-régression
<!-- Format : - [ ] AC-1 : Étant donné …, quand …, alors … (le test échoue avant la correction). -->
- [ ] AC-1 : Étant donné un SPIKE signé, bilan conforme, dont le diff depuis la base modifie un fichier hors du dossier du chantier et du dossier des ADR, quand on lance `atelier close-check`, alors la clôture est refusée et le message nomme ce fichier.
- [ ] AC-2 : Étant donné un SPIKE signé, bilan conforme, dont le diff depuis la base ne touche que le dossier du chantier et le dossier des ADR (le code ajouté pendant l'exploration ayant été retiré par un commit), quand on lance `atelier close-check`, alors la clôture est acceptée.
- [ ] AC-3 : Étant donné un SPIKE en TDD, revu, dont un commit postérieur à la revue ne fait que ramener du code et des tests figés à leur état de la base, quand on lance `atelier close-check`, alors ni la revue ni le gel des tests ne sont jugés périmés.
- [ ] AC-4 : Étant donné un SPIKE en TDD, revu, dont un commit postérieur à la revue modifie du code autrement qu'en le ramenant à la base, quand on lance `atelier close-check`, alors la revue est jugée périmée comme aujourd'hui.
- [ ] AC-5 : Étant donné un chantier d'un autre type dont le diff touche du code, quand on lance `atelier close-check`, alors la nouvelle garde ne s'applique pas.
- [ ] AC-6 : Étant donné `atelier template spec-spike`, quand on lit son en-tête, alors `tdd` vaut `no`.
- [ ] AC-7 : Étant donné le site et les skills `new`, `close` et `review`, quand on les relit, alors aucun ne dit plus qu'un SPIKE n'est « jamais fusionné » sans préciser que seul le code ne l'est pas, `/atelier:close` décrit le retrait du code avant le bilan et la fusion de la PR, et `/atelier:new` ne pose pas la question TDD pour un SPIKE. Vérifié en revue.

## 6. Notes complémentaires
<!-- Hors périmètre, contournement temporaire, communication utilisateur, autres endroits où ce schéma existe. Optionnel. -->
- Ordre avec FEAT-53 (dossier des ADR renommé `docs/adr/`, clé `adrDir`) : pas de dépendance déclarée. La garde lit le dossier des ADR dans la configuration, jamais en dur ; le chantier fusionné en second reprend le nom de la clé.
- Hors périmètre : conserver le code d'un SPIKE (étiquette, branche d'archive) : écarté avec Didier le 2026-12-02.

## Amendements
<!-- Après signature : une entrée datée par modification de la spec. -->
