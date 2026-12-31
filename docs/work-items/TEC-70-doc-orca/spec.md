---
id: TEC-70
type: TEC
title: Documenter l'usage d'atelier avec un ADE
status: signed
branch: tec/TEC-70-doc-orca
created_at: 2026-12-04
signed_by: Opack
signed_at: 2026-12-04
rel_depends_on: FEAT-69
---

# TEC-70 Documenter l'usage d'atelier avec un ADE

<!-- Chantier technique sans impact utilisateur direct : CI, outillage, dépendances, configuration, sécurité, infra, migration.
Petite tâche (règle ESLint, montée de version) : seules les sections 1, 2 et 5 sont obligatoires. -->

## 1. Quoi
<!-- Le changement technique, en une ou deux phrases. -->

Une page courte « Avec un ADE » sur le site, dans la section « Travailler avec l'agent » : comment appliquer atelier avec un ADE (Agentic Development Environment, environnement qui gère des worktrees et les agents qui y travaillent), avec Orca comme exemple. La page « Sessions et worktrees » y renvoie, et sa règle « deux en parallèle au maximum » est remplacée par la capacité de relecture.

## 2. Pourquoi
<!-- Le déclencheur : risque, dépréciation, échéance, douleur récurrente, faille. Ce qui arrive si on ne fait rien. -->

Un ADE (Orca dans ce dépôt) sert déjà à mener les chantiers, un worktree par chantier, mais le site n'en dit rien. Sans page, chacun redécouvre les pièges : la branche ouverte dans deux worktrees, la branche d'un worktree enfant d'EPIC, plusieurs agents en même temps dans un même worktree, la multiplication de chantiers en parallèle sans capacité de relecture.

Les règles ne dépendent pas de l'outil : les écrire pour un ADE en général, avec Orca comme exemple isolé, garde la page juste si Orca change ou si on en change.

## 3. Périmètre
<!-- Fichiers, services, environnements concernés. Hors périmètre. Optionnel pour une petite tâche. -->

- `site/agent/ade.md` (nouvelle page) : contenu ci-dessous.
- `site/.vitepress/config.mjs` : entrée « Avec un ADE » dans la barre latérale, section « Travailler avec l'agent », après « Sessions et worktrees ».
- `site/agent/sessions.md` : lien vers la nouvelle page ; « deux en parallèle au maximum » remplacé par la règle de la capacité de relecture, sans chiffre (SD4 : limite arbitraire, démentie par l'usage, 6 à 7 chantiers en parallèle sans difficulté) ; « une session par chantier, voire par tranche » complété par « voire par étape » ; « 1 worktree = 1 branche = 1 chantier = 1 session » ramené à « 1 worktree = 1 branche = 1 chantier » (SD3).

Contenu de la page :

**A. Qu'est-ce qu'un ADE** : un environnement qui gère les worktrees d'un dépôt et les agents qui y travaillent ; Orca en est un exemple.

**B. Les règles, quel que soit l'ADE** (aucun nom d'outil dans cette partie) :
1. **1 chantier = 1 worktree.**
2. **Ouvrir un chantier** : `/atelier:new` dans le worktree principal (sur la branche par défaut), puis un worktree sur la branche du chantier, qui existe déjà. Git interdit d'ouvrir une même branche dans deux worktrees : avec l'option `switch_after_new` à `revenir` (ou `--no-switch`), `/atelier:new` ramène le worktree principal sur sa branche d'origine (FEAT-69). La spec s'écrit dans le worktree principal : un seul `/atelier:new` à la fois dans ce worktree ; retouches de la spec et `/atelier:sign` se font ensuite dans le worktree du chantier (SD2). Dans le worktree du chantier, le chantier est trouvé par le champ `branch:` de la spec, sans `/atelier:use`, sauf un EPIC sans branche d'intégration : `/atelier:use <ID>` dans son worktree (SB1).
3. **1 commande du cycle = 1 agent** : chaque commande du cycle (`/atelier:*`) dans un agent neuf, qui repart des documents du chantier ; les agents d'un même worktree travaillent l'un après l'autre, jamais en même temps (même arbre de fichiers, tests figés) (SD5).
4. **EPIC** : `/atelier:new` crée la branche de l'enfant sur la bonne base (la branche par défaut pour l'enfant d'un EPIC classique, la branche d'intégration pour un EPIC à branche d'intégration). Le worktree de l'enfant s'ouvre sur cette branche existante. Un rangement parent / enfant proposé par l'ADE n'est que visuel : le lien réel est `rel_parent` (SB2).
5. **Combien en parallèle** : autant de chantiers que vous pouvez en relire vraiment (signature, tests, revue, bilan), sur des sujets qui ne touchent pas les mêmes fichiers ; aucun chiffre (SD4). La phrase ne contredit pas `site/guide/pourquoi.md` (atelier n'est pas fait pour des dizaines d'agents en parallèle).
6. **Coût d'un worktree** : dépendances (pour un projet web, pnpm et son stockage partagé évitent un `node_modules` complet par worktree), ports qui se télescopent.
7. **Clôture** : supprimer le worktree une fois la PR fusionnée.

**C. Exemple : Orca** : la version d'Orca essayée (SD1) et les gestes qui appliquent la partie B : créer un worktree sur la branche existante du chantier ; pour l'enfant d'un EPIC, un worktree enfant (clic droit > Parents et enfants > Nouveau worktree enfant…) sur la branche existante, qui range le chantier sous son EPIC. La création d'une nouvelle branche depuis Orca n'est pas décrite : ce parcours n'en a pas besoin (SB2).

Hors périmètre : un guide d'Orca lui-même (installation, interface), d'autres ADE que celui essayé (pas de liste d'outils non vérifiés), toute intégration d'un ADE dans le plugin, les pages de la méthode (cycle, fondations), qui restent indépendantes de l'outil.

## 4. Impacts indirects
<!-- Comportement visible malgré tout ? Données, déploiement, coûts, autres développeurs. Optionnel pour une petite tâche.
Question si manquant : qu'est-ce qui pourrait changer pour l'utilisateur malgré tout ? -->

La règle de parallélisme change pour tous les lecteurs du site, outil ou pas : d'un chiffre (deux) à un critère (la capacité de relecture). Aucun changement du plugin.

## 5. Vérification
<!-- Comment prouve-t-on que ça marche : CI verte, test de règles, déploiement sur un environnement, mesure avant / après.
Format : - AC-1 : Étant donné …, quand …, alors … -->

- AC-1 : Étant donné le site construit (`npm run build` dans `site/`), quand on ouvre la section « Travailler avec l'agent », alors la page « Avec un ADE » y figure après « Sessions et worktrees », et le build passe sans lien mort. Vérifié par le build.
- AC-2 : Étant donné la page « Avec un ADE », quand on la lit, alors elle couvre les parties A, B (sept règles) et C du §3 ; la partie B ne nomme aucun outil, seule la partie C parle d'Orca ; et ce qu'elle dit d'atelier (option `switch_after_new`, `--no-switch`, résolution par `branch:`, exception de l'EPIC classique, base choisie par `/atelier:new`, `rel_parent`) correspond au plugin livré par FEAT-69. Vérifié par revue.
- AC-3 : Étant donné `site/agent/sessions.md`, quand on la lit, alors elle renvoie à la page « Avec un ADE », ne fixe plus de nombre maximal de chantiers en parallèle mais la capacité de relecture, mentionne l'étape comme unité de session possible et ne lie plus le worktree à une session unique. Vérifié par revue.
- AC-4 : Étant donné les pages de la méthode (`site/fondations/`, `site/cycle/`), quand on y cherche « Orca » et « ADE », alors elles ne citent ni l'un ni l'autre. Vérifié par recherche dans `site/`.
- AC-5 : Étant donné le plugin livré par FEAT-69 et la version d'Orca nommée dans la page, quand on suit le parcours de la page (`/atelier:new --no-switch` dans le worktree principal, worktree Orca sur la branche existante, `atelier status` dans ce worktree ; puis un enfant d'EPIC en worktree enfant), alors chaque étape se passe comme la page le dit. Essai manuel consigné dans la revue (SD1).

## 6. Retour arrière
<!-- Comment annuler si ça casse en production. Optionnel pour une petite tâche. -->

Revert du commit de documentation.

## Amendements
<!-- Après signature : une entrée datée par modification de la spec. -->
- 2026-12-31 : clé `tdd` retirée de l'en-tête, parce que la conduite se déclare au plan, tranche par tranche (FEAT-147, ADR 0071). Choix de départ, à reprendre au plan : TDD non.
