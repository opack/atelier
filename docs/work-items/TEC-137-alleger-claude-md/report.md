# Bilan : TEC-137 Alléger le CLAUDE.md du dépôt

## 1. Résumé
Le `CLAUDE.md` de ce dépôt ne redit plus ce que portent déjà ses ADR, ses workflows et les en-têtes de ses scripts. Il est présenté en listes à puces, et chaque règle y garde son énoncé court. Il fait 8 725 octets, contre 9 971 pour celui de `main` à la clôture (13 % de moins).

## 2. Livré vs spécifié
| Critère | Statut | Test |
|---|---|---|
| AC-1 | atteint | en revue : tableau des sources de `decisions.md` |
| AC-2 | atteint | en revue (revues 1 à 3) |
| AC-3 | atteint | `atelier check-process` ; section « Process (atelier) » identique à `41c3ec3` |
| AC-4 | atteint | `wc -c CLAUDE.md` : 8 725 octets, sous 9 185 |
| AC-5 | atteint | `atelier checks` vert |

La taille était de 8 274 octets avant la fusion de `main`, qui a ajouté trois précisions (registre des numéros, exception du test des noms, page des mises à jour du site). Elles sont reprises sans rien en retirer.

Un amendement : la ligne « Mesure » du tableau des retraits, parce que `--suite` ne mesure que des durées (RD3).

## 3. Choix techniques
- Mise en puces sans changer un mot, dans un commit à part (`41c3ec3`), avant tout retrait : chaque retrait se lit ainsi dans le diff.
- Une règle garde son énoncé court ; un renvoi seul ne suffit pas, car rien ne garantit que l'agent l'ouvre.
- Aucun retrait sans une source nommée et relue.
- Aucun test ajouté : la suite ne vérifie pas la présence d'une formulation (ADR 0058).
- Version du plugin inchangée : aucun fichier du plugin n'est touché.

Aucune décision de portée projet.

## 4. Éléments de code principaux
- `CLAUDE.md` : sections « Structure », « Commandes » et « Conventions ».
- `decisions.md` : où retrouver chaque information retirée.

## 5. Pistes écartées
- Viser une taille : une bonne part du fichier est faite de vraies règles, et une cible aurait poussé à en couper.
- Remplacer les règles adossées à un ADR par un simple renvoi : une règle non lue n'est pas appliquée.

## 6. Dette assumée
- Aucun contrôle ne détecte une nouvelle redite : seule la relecture en répond.
- `21fcfd8` et `41c3ec3`, antérieurs au chantier, n'ont ni scope ni identifiant dans leur sujet.

## 7. Suites
- F1 : retirer du `CLAUDE.md` quatre redites internes, hors du tableau signé : `npm run build` dans `site/` (« Structure » et « CI »), `claude --plugin-dir ./plugins/atelier` (« Essai local » et « Sessions sur ce dépôt »), « aucune dépendance » (« Tests » et convention Node), et le rangement de la logique par domaine (« Structure » et « Conventions »).

## 8. Verdict de revue
Trois revues (tranche unique). La troisième ne relit que la fusion de `main` et la résolution du conflit sur `CLAUDE.md`.

| Point | Traitement |
|---|---|
| RD1 | corrigé (5a226c7) |
| RD2 | écarté : l'utilisateur avait validé l'entrée de `decisions.md` avec le commit |
| RD3 | spec amendée (96d8a94), puce corrigée (5a226c7) |

- Verdict : accepté
- Validé par : Opack
- Date : 2026-12-23
