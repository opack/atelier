---
id: TEC-70
type: TEC
title: Documenter l'usage d'atelier avec Orca
status: draft
tdd:                 # yes | no : décision humaine, obligatoire avant signature
branch: tec/TEC-70-doc-orca
created_at: 2026-12-04
signed_by:
signed_at:
rel_depends_on: FEAT-69
---

# TEC-70 Documenter l'usage d'atelier avec Orca

<!-- Chantier technique sans impact utilisateur direct : CI, outillage, dépendances, configuration, sécurité, infra, migration.
Petite tâche (règle ESLint, montée de version) : seules les sections 1, 2 et 5 sont obligatoires. -->

## 1. Quoi
<!-- Le changement technique, en une ou deux phrases. -->

Une page courte « Avec Orca » sur le site, dans la section « Travailler avec l'agent », qui présente Orca et la façon de s'en servir pour appliquer atelier (un worktree par chantier, un agent par étape). La page « Sessions et worktrees » y renvoie, et sa règle « deux en parallèle au maximum » est remplacée par la capacité de relecture.

## 2. Pourquoi
<!-- Le déclencheur : risque, dépréciation, échéance, douleur récurrente, faille. Ce qui arrive si on ne fait rien. -->

Orca sert déjà à mener les chantiers de ce dépôt (un worktree par chantier), mais le site n'en dit rien. Sans page, chacun redécouvre les pièges : la branche ouverte dans deux worktrees, la branche de départ d'un worktree enfant d'EPIC, plusieurs agents en même temps dans un même worktree, la multiplication de chantiers en parallèle sans capacité de relecture.

## 3. Périmètre
<!-- Fichiers, services, environnements concernés. Hors périmètre. Optionnel pour une petite tâche. -->

- `site/agent/orca.md` (nouvelle page) : contenu ci-dessous.
- `site/.vitepress/config.mjs` : entrée « Avec Orca » dans la barre latérale, section « Travailler avec l'agent », après « Sessions et worktrees ».
- `site/agent/sessions.md` : lien vers la nouvelle page ; « deux en parallèle au maximum » remplacé par la règle de la capacité de relecture ; « une session par chantier, voire par tranche » complété par « voire par étape ».

Contenu de la page :
1. **Orca en deux lignes** : une application qui gère les worktrees d'un dépôt et les agents qui y travaillent.
2. **1 chantier = 1 worktree.**
3. **Ouvrir un chantier** : `/atelier:new` dans le worktree principal (sur la branche par défaut), puis un worktree Orca sur la branche du chantier. Git interdit d'ouvrir une même branche dans deux worktrees : avec l'option `switch_after_new` à `revenir` (ou `--no-switch`), `/atelier:new` ramène le worktree principal sur sa branche d'origine (FEAT-69). Dans le worktree du chantier, le chantier est trouvé par le champ `branch:` de la spec, sans `/atelier:use`.
4. **1 étape = 1 agent** : chaque étape (spec, plan, tests, build, revue, clôture) dans un agent neuf, qui repart des documents du chantier ; les agents d'un même worktree travaillent l'un après l'autre, jamais en même temps (même arbre de fichiers, tests figés).
5. **EPIC** : un worktree enfant (clic droit > Parents et enfants > Nouveau worktree enfant…) range le chantier sous son EPIC dans Orca. Ce lien n'est que visuel : le lien réel est `rel_parent`. Choisir la branche de départ : la branche par défaut pour l'enfant d'un EPIC classique, la branche d'intégration pour un EPIC à branche d'intégration (`atelier base --parent <ID>`).
6. **Combien en parallèle** : autant de chantiers que vous pouvez en relire vraiment (signature, tests, revue, bilan) ; Orca rend dix agents faciles, la relecture reste le goulot.
7. **Coût d'un worktree** : dépendances (pour un projet web, pnpm et son stockage partagé évitent un `node_modules` complet par worktree), ports qui se télescopent.
8. **Clôture** : supprimer le worktree une fois la PR fusionnée.

Hors périmètre : un guide d'Orca lui-même (installation, interface), toute intégration d'Orca dans le plugin, les pages de la méthode (cycle, fondations), qui restent indépendantes de l'outil.

## 4. Impacts indirects
<!-- Comportement visible malgré tout ? Données, déploiement, coûts, autres développeurs. Optionnel pour une petite tâche.
Question si manquant : qu'est-ce qui pourrait changer pour l'utilisateur malgré tout ? -->

La règle de parallélisme change pour tous les lecteurs du site, outil ou pas : d'un chiffre (deux) à un critère (la capacité de relecture). Aucun changement du plugin.

## 5. Vérification
<!-- Comment prouve-t-on que ça marche : CI verte, test de règles, déploiement sur un environnement, mesure avant / après.
Format : - AC-1 : Étant donné …, quand …, alors … -->

- AC-1 : Étant donné le site construit (`npm run build` dans `site/`), quand on ouvre la section « Travailler avec l'agent », alors la page « Avec Orca » y figure après « Sessions et worktrees », et le build passe sans lien mort. Vérifié par le build.
- AC-2 : Étant donné la page « Avec Orca », quand on la lit, alors elle couvre les huit points du §3, et ce qu'elle dit d'atelier (option `switch_after_new`, `--no-switch`, résolution par `branch:`, `atelier base --parent`, `rel_parent`) correspond au plugin livré par FEAT-69. Vérifié par revue.
- AC-3 : Étant donné `site/agent/sessions.md`, quand on la lit, alors elle renvoie à la page « Avec Orca », ne fixe plus de nombre maximal de chantiers en parallèle mais la capacité de relecture, et mentionne l'étape comme unité de session possible. Vérifié par revue.
- AC-4 : Étant donné les pages de la méthode (`site/fondations/`, `site/cycle/`), quand on cherche « Orca », alors elles ne le citent pas. Vérifié par recherche dans `site/`.

## 6. Retour arrière
<!-- Comment annuler si ça casse en production. Optionnel pour une petite tâche. -->

Revert du commit de documentation.

## Amendements
<!-- Après signature : une entrée datée par modification de la spec. -->
