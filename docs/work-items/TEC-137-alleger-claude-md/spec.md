---
id: TEC-137
type: TEC
title: Alléger le CLAUDE.md du dépôt
status: done
branch: claude/relaxed-ride-wpmb7b
created_at: 2026-12-23
signed_by: Opack
signed_at: 2026-12-23
spec_reviewed_at: 2026-12-23
reviewed_commit: 9a84a04ff733c3b0db5152b7f48748c88a6170ec
slice: 1
done_at: 2026-12-23
---

# TEC-137 Alléger le CLAUDE.md du dépôt

<!-- Chantier technique sans impact utilisateur direct : CI, outillage, dépendances, configuration, sécurité, infra, migration.
Petite tâche (règle ESLint, montée de version) : seules les sections 1, 2 et 5 sont obligatoires. -->

## 1. Quoi
<!-- Le changement technique, en une ou deux phrases. -->
Le `CLAUDE.md` de ce dépôt ne garde que ce que l'agent doit savoir avant d'agir. Une information déjà écrite ailleurs dans le dépôt (ADR, workflow, script, en-tête de module) y est remplacée par un renvoi, ou retirée si l'agent la rencontre de toute façon au moment utile.

## 2. Pourquoi
<!-- Le déclencheur : risque, dépréciation, échéance, douleur récurrente, faille. Ce qui arrive si on ne fait rien. -->
Le fichier est chargé en entier à chaque session et redit des ADR, des workflows et des en-têtes de fichiers : chaque redite coûte du contexte et peut diverger de sa source. Le premier gain attendu est la fin des redites, la taille vient ensuite (décision de l'utilisateur, 2026-12-23).

Deux étapes sont déjà faites, à sa demande, avant l'ouverture du chantier :
- `21fcfd8` : les six conventions vérifiées par un test tiennent sur une ligne chacune (9 527 → 9 038 octets) ;
- `41c3ec3` : mise en listes à puces sans changer un mot, pour que chaque retrait se lise dans le diff (9 185 octets).

## 3. Périmètre
<!-- Fichiers, services, environnements concernés. Hors périmètre. Optionnel pour une petite tâche. -->
**Dans le périmètre** : `CLAUDE.md`, sections « Structure », « Commandes » et « Conventions ».

**Règles**
- *Déclencheur gardé* : une règle que l'agent doit connaître pour agir garde dans `CLAUDE.md` au moins son énoncé court ; seuls le détail, les exceptions et la justification partent vers la source. Un renvoi seul ne suffit pas, car rien ne garantit que l'agent l'ouvre.
- *Source vérifiée* : rien n'est retiré sans une source nommée, dans le dépôt, qui porte la même information. Sans source, la puce reste.
- Aucune règle n'est ajoutée ni modifiée sur le fond.

**Retraits**

Le tableau est la liste complète des retraits : tout autre retrait passe par un amendement (SD5). La colonne « Reste dans `CLAUDE.md` » donne la teneur à garder, renvois compris ; la mise en puces est libre.

| Élément | Reste dans `CLAUDE.md` | Retiré, et où l'information reste |
|---|---|---|
| Mod du bandeau (SB1, SD4) | « `hooks/hooks.json` (hooks, et sous `modules` le mod `hooks/band.mjs` du bandeau d'état) : ni import, ni logique d'état, ni texte affiché hors le séparateur des segments (ADR 0026) ; contrat d'état : `types/index.d.ts` » | JavaScript pur, affichage de `atelier status --band`, pied de l'option `status_footer` : ADR 0026 et en-tête de `hooks/band.mjs` |
| CI des tests (SD2) | « `npm test` sous Linux et Windows, à chaque PR vers `main` ou `epic/**` et à chaque push sur `main` ; le job `tests` est obligatoire pour fusionner sur `main` (pas sur `epic/**`) », avec le nom du workflow | versions de Node, répartition en quatre jobs par `--test-shard` et `NODE_OPTIONS` : `.github/workflows/tests.yml` et ses commentaires |
| CI du site | « `npm run build` dans `site/` contrôle le site construit » | script de contrôle, workflow « Site » à chaque PR, sans déploiement : `site/package.json` (`postbuild`), en-tête de `scripts/check-site.mjs`, `.github/workflows/site.yml` |
| Mesure (SD3) | « `npm run measure:tests` mesure la durée et les processus lancés par fichier de test ; `-- --suite`, la durée de la suite entière » | détail des sorties, médiane de 3, usage par EPIC-55 : en-tête et code de `scripts/measure-tests.mjs` |
| Ruptures de format (SB1, SD1) | « Ni repli pour une ancienne version d'un outil (documenter la version requise), ni compatibilité pour un usage sans cas réel, tant qu'atelier ne sert que son auteur. Un changement de format lu par atelier (nom et emplacement du fichier compris) est une rupture : ni migration ni double lecture, mais une lecture stricte qui signale l'ancien format, une annonce au bilan et sur le site, et une version mineure au moins. Un élément qui change de sens change aussi de forme (ADR 0037) » | ce que nomme le signalement (fichier, élément), exemples de formes : ADR 0037 |
| Appel de la CLI dans les tests (SD3) | « Les tests appellent la CLI dans leur propre processus, par `runCli` (`test/helpers.mjs`) ou les utilitaires bâtis dessus ; ils ne lancent `bin/atelier` que pour un test de bout en bout (cas : ADR 0033) » | cas de bout en bout : ADR 0033 ; commandes concernées : `refusedCommands` dans `test/helpers-cli.mjs` |

**Hors périmètre** : la section « Process (atelier) », issue du template et contrôlée par `atelier check-process` ; `README.md` ; les ADR ; les tests ; le code du plugin.

## 4. Impacts indirects
<!-- Comportement visible malgré tout ? Données, déploiement, coûts, autres développeurs. Optionnel pour une petite tâche.
Question si manquant : qu'est-ce qui pourrait changer pour l'utilisateur malgré tout ? -->
Aucun pour l'utilisateur du plugin : `CLAUDE.md` ne concerne que les sessions sur ce dépôt. Le risque est qu'un agent n'applique plus une règle devenue trop courte ; la règle « déclencheur gardé » et l'`AC-2` y répondent.

## 5. Vérification
<!-- Comment prouve-t-on que ça marche : CI verte, test de règles, déploiement sur un environnement, mesure avant / après.
Format : - AC-1 : Étant donné …, quand …, alors … -->
Vérification par relecture et par commande, hors test : la suite ne vérifie jamais la présence d'une formulation (ADR 0058).

- AC-1 : Étant donné le diff de `CLAUDE.md` depuis `41c3ec3`, quand on relève chaque information retirée ou raccourcie, alors chacune figure dans un tableau de `decisions.md` avec sa source, et la source porte bien cette information (revue).
- AC-2 : Étant donné chaque règle présente dans `CLAUDE.md` à `41c3ec3`, quand on lit la version finale, alors son énoncé court y figure encore (revue).
- AC-3 : Étant donné la version finale, quand on lance `atelier check-process`, alors la section « Process (atelier) » est dite à jour ; et `git diff 41c3ec3` ne montre aucun changement dans cette section.
- AC-4 : Étant donné la version finale, quand on lance `wc -c CLAUDE.md`, alors la taille est inférieure à 9 185 octets ; la valeur est notée au bilan, sans cible chiffrée.
- AC-5 : Étant donné la version finale, quand on lance `atelier checks`, alors les contrôles sont verts.

## 6. Retour arrière
<!-- Comment annuler si ça casse en production. Optionnel pour une petite tâche. -->
Annuler le commit d'allègement : aucun code n'en dépend.

## Amendements
<!-- Après signature : une entrée datée par modification de la spec. -->
- 2026-12-23 : ligne « Mesure » du tableau des retraits (§3) reformulée, parce que `--suite` ne mesure que des durées et pas les processus lancés (RD3)
- 2027-01-01 : `tdd: no` et `supervision: full` retirés de l’en-tête, qui ne porte plus la conduite du chantier (ADR 0071, FEAT-152)
