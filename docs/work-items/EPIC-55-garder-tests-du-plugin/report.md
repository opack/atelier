# Bilan : EPIC-55 Refondre la suite de tests du plugin

## 1. Résumé
La suite de tests du plugin ne garde que des tests qui protègent un comportement durable, et une règle (ADR 0058) empêche les tests de chantier d'y revenir. Elle passe à l'identique sous Linux et Windows, en CI, à chaque PR vers `main`.
Neuf enfants livrés, un abandonné (REF-120, remplacé par TEC-136).
Un objectif est manqué : sous Windows, la durée par test a baissé de 9 % au lieu des 20 % visés (AC-9). C'est l'exception de cette clôture.

## 2. Livré vs spécifié
Prévu (`plan.md`) confronté au réalisé :

| Lot prévu | Réalisé | Statut |
|---|---|---|
| 1. Suite portable, CI | TEC-72 | done |
| 2. Mesurer puis accélérer | TEC-75 | done |
| 3. Retirer l'ancien modèle | TEC-78 | done |
| 4. Contrats entre textes et CLI | TEC-76 | done |
| 5. La règle | FEAT-81 | done |
| 6. Retirer les tests A et D restants | TEC-80, puis TEC-139 | done |
| 7. CLI dans le processus | TEC-83 | done |
| 8. Moins de `git` par commande | REF-120, remplacé par TEC-136 | abandoned, done |

| Critère | Statut | Vérification |
|---|---|---|
| AC-1 : ni test de chantier, ni nom tiré de l'histoire | atteint | bilans de TEC-76, TEC-78, TEC-80 et TEC-139 ; à la clôture, relecture des noms des tests arrivés ensuite sur `main` (FEAT-114, FIX-104) : aucun test de chantier |
| AC-2 : `lib/` ne connaît plus l'ancien modèle | atteint | TEC-78 ; à la clôture, ni `legacyRound`, ni `## Tour`, ni modèle `legacy` dans `lib/` |
| AC-3 : un test sur un texte ne vérifie qu'un contrat | atteint | TEC-76, puis TEC-139 pour les tests de formulation ajoutés depuis |
| AC-4 : invariant durable ou preuve ponctuelle nommée | atteint | revue de FEAT-81 |
| AC-5 : preuves citées au bilan, absentes de la suite | règle en place, jamais éprouvée | revue de FEAT-81 ; aucun chantier n'a encore eu de preuve ponctuelle (suite `FEAT-81/F4`) |
| AC-6 : skills, agents et site énoncent la règle | atteint | revue de FEAT-81 |
| AC-7 : ADR accepté et cité dans `CLAUDE.md` | atteint | ADR 0058 |
| AC-8 : CI Node 22 et 24, Linux et Windows, obligatoire | atteint | TEC-72 ; à la clôture, `tests` est le contrôle obligatoire de `main` |
| AC-9 : `node`, durée, `git`, taille des fichiers | **atteint sauf la durée** | mesures ci-dessous |
| AC-10 : Node 22 minimum déclaré et testé | atteint | `engines` des deux `package.json`, `CLAUDE.md`, page d'installation, CI |

Mesures de l'AC-9, le 2026-12-24, sur le code de `8e330a3` :

| | Référence (`802bfb0`) | Clôture | Plafond | |
|---|---|---|---|---|
| `node` par test | 1,08 | 0,32 (989 pour 3 107 tests) | 0,36 | tenu |
| Durée par test, sous Windows | 0,168 s (236 s, 1 403 tests) | **0,153 s** (475 s, 3 099 tests) | 0,135 s | **manqué** |
| `git` par test | 16,0 | 18,5 (57 563) | aucun | mesuré |
| Plus long fichier de test | | 397 lignes | 400 | tenu |

- Durée : 3 `npm test` de 484, 475 et 450 s, tous verts, sur la machine de la référence (Windows_NT 10.0.26300, 12 cœurs, Node 22.23.1, git 2.45.1.windows.1). L'arbre était signalé modifié ; la charge de la machine n'est pas consignée. Même le passage le plus court (0,145 s par test) dépasse le plafond.
- Processus et lignes : `npm run measure:tests` sous Linux, 4 cœurs, Node 22.24.0, git 2.43.0, arbre propre. 3 107 tests sous Linux, 3 099 sous Windows.
- Évolution : TEC-83 avait ramené la durée à 0,115 s par test (182 s, 1 582 tests, le 2026-12-10). Le gain s'est perdu ensuite. Cause probable, non démontrée : chaque test lance plus de `git` (15,2 après TEC-83, 18,5 ici), et la durée suit à peu près leur nombre total.

Écarts au plan :
- La suite est passée de 1 403 à 3 107 tests pendant l'EPIC : l'AC-9 a été amendé deux fois, pour finir rapporté au nombre de tests.
- Lot 8 : le cache des lectures git a été abandonné avec REF-120 (5,5 % des `git` évités) ; TEC-136 réduit à la place les `git` des utilitaires de test.
- Lot 6 : TEC-139 ajouté à la clôture, l'AC-1 et l'AC-3 ne tenant plus à cause de tests ajoutés après TEC-80.
- Lot 2 : `helpers.mjs` n'a pas été scindé, il tenait sous 400 lignes.

## 3. Choix techniques
- ADR 0058 : un test qui ne valide que son chantier devient un invariant positif durable, ou une preuve ponctuelle nommée d'avance puis retirée.
- ADR 0033 : les tests appellent la CLI dans leur processus ; le binaire est réservé aux tests de bout en bout.
- La règle repose sur les skills, les agents et la revue : aucun mécanisme nouveau dans la CLI.

## 4. Éléments de code principaux
- `plugins/atelier/test/helpers.mjs` et `helpers-cli.mjs` : `runCli`, le passage de tous les appels de la CLI par les tests. À lire en premier.
- `scripts/git-test-env.mjs` : isolation de la configuration git de la machine.
- `scripts/measure-tests.mjs` : `npm run measure:tests`.
- `.github/workflows/tests.yml` : la CI.
- `plugins/atelier/skills/build/SKILL.md`, « Retirer une preuve ponctuelle » : le parcours complet d'une preuve.

## 5. Pistes écartées
- Un dossier de tests propre au chantier, avec sa commande et son archivage : trop lourd pour quelques preuves.
- Un cache des lectures git limité à une commande (REF-120) : trop de règles de vidage pour 5,5 % des `git`.
- Relever le plafond de durée de l'AC-9 à la clôture : ce serait ajuster l'objectif au résultat.
- Un enfant de plus pour gagner les 12 % manquants : résultat incertain, TEC-136 ayant retiré 9 % des `git` sans gain de durée visible sous Linux.

## 6. Dette assumée
- L'AC-9 n'est pas tenu sur la durée : 0,153 s par test sous Windows, pour 0,135 s au plus.
- Rien n'empêche automatiquement un test de chantier d'entrer dans la suite : seule la revue le voit (ADR 0058).
- Les autres suites ouvertes des enfants restent dans leurs bilans.

## 7. Suites
- F1 : réduire la durée de la suite sous Windows avant qu'elle n'atteigne `checkTimeoutSeconds` (600 s) : 475 s de médiane à la clôture, soit 125 s de marge. Mesurer d'abord le coût réel d'un `git` sur ce poste (antivirus compris), puis viser les `git` des tests, dont 14 387 `rev-parse` sur 55 263. La marge machine chargée n'a pas été mesurée (`TEC-75/F3`).

## 8. Verdict de revue
EPIC sans branche d'intégration : pas de revue propre, chaque enfant a eu la sienne.

- Verdict : accepté avec exception : la durée par test de l'AC-9 (0,153 s sous Windows, pour 0,135 s au plus)
- Validé par : Opack
- Date : 2026-12-24
