# Bilan : FIX-129 Publication du site bloquée par le contrôle de version

## 1. Résumé
Le site ne se publiait plus depuis la fusion de TEC-71 : la CI cherchait le numéro de version en gras, et ce gras avait été retiré. Le contrôle porte désormais sur le texte affiché, et il tourne avec `npm run build`, en local comme sur les PR. La publication elle-même ne se constate qu'après la fusion sur `main`.

**Cause réelle** : celle de la spec, confirmée. Le contrôle dépendait du balisage et ne tournait que sur `main`, après la fusion : la régression ne pouvait se voir ni en local ni dans la PR.

**Même schéma ailleurs** : aucun. L'autre contrôle de `site.yml` (inclusions de templates), lui aussi réservé à `main`, a été déplacé en même temps ; `tests.yml` tourne déjà sur les PR.

## 2. Livré vs spécifié
| Critère | Statut | Test |
|---|---|---|
| AC-1 | tenu | `check-site.test.mjs`, test `[FIX-129 AC-1]` |
| AC-2 | tenu | `check-site.test.mjs`, tests `[FIX-129 AC-2]` |
| AC-3 | tenu | `check-site.test.mjs`, tests `[FIX-129 AC-3]` |
| AC-4 | tenu, vérifié à la revue | `npm run build` éprouvé avec une version absente, une page absente et une inclusion non résolue : code 1 |
| AC-5 | à constater sur la PR | workflow relu ; aucune exécution avant l'ouverture de la PR |

Aucun écart avec la spec.

## 3. Choix techniques
- Contrôle lancé par `postbuild` : une seule définition pour le local, les PR et `main`.
- `siteProblems(pages, version)` est une fonction pure sur le HTML des pages : ses tests ne construisent pas le site et n'écrivent aucun fichier.
- Concurrence du workflow par ref : une PR ne gêne pas une publication, et les publications de `main` gardent leur ordre.

## 4. Éléments de code principaux
- `scripts/check-site.mjs` : le contrôle du site construit.
- `.github/workflows/site.yml` : construction sur les PR et sur `main`, déploiement sur `main` seulement.
- `site/package.json` : `postbuild`.

## 5. Pistes écartées
- Remettre le gras autour de la version : contraire à l'ADR 0049, et le contrôle serait resté fragile.
- Limiter la concurrence au job de déploiement : deux fusions rapprochées auraient pu publier dans le désordre (SD1).

## 6. Dette assumée
- La construction du site n'est pas obligatoire pour fusionner : un échec se voit sur la PR, mais ne la bloque pas.
- `postbuild` est sauté si npm est réglé avec `ignore-scripts=true` ; ni le dépôt ni la CI ne le font.
- `isMain` est recopié de `scripts/affected-tests.mjs`.

## 7. Suites
- F1 : `atelier status` désigne `/atelier:review` avant tout code quand la branche porte la fermeture d'une suite d'un autre chantier (constaté ici avec FEAT-126/F1) : `deliveredFiles` (`lib/slices.mjs`) compte comme livré tout fichier hors du dossier du chantier, bilans des autres chantiers compris. L'autopilot lancerait alors la revue d'un chantier vide.

## 8. Verdict de revue
Une revue (chantier à tranche unique), au commit 9d5e8e7 : aucun point. Revue enregistrée au commit 8dfb4a3, validée par l'utilisateur.

| Point | Traitement |
|---|---|
| Aucun | |

- Verdict : accepté
- Validé par : Opack
- Date : 2026-12-22
