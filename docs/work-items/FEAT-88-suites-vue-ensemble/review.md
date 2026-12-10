# Revue : FEAT-88 Suites des bilans dans la vue d'ensemble

<!-- Écrit par /atelier:review : une section par revue (passage du reviewer), la plus récente en dernier.
Portée : « tranche N » (diff de la tranche), « chantier » (revue transversale après la dernière tranche), ou rien pour un chantier à tranche unique. Les revues d'une même portée sont numérotées (`## Revue 1 : tranche 1 : …`, `## Revue 2 : tranche 1 : …`) ; une revue 2 ou suivante (relance) ajoute sous la base une ligne `- Corrections depuis la revue <n> : <commits>`.
Points : RB1, RB2… (bloquants) et RD1, RD2… (à discuter), numérotés en continu sur tout le chantier ; prochains numéros par `atelier review-ids`. Cellule « Point » : `RB2. Intitulé` ; un point encore ouvert repris dans une revue suivante : `RB2 (repris). Intitulé` ; un point qui change de gravité : `RB4 (ex-RD3). Intitulé`. Aucun point : `Aucun`.
Traitement d'un point, la cellule commence par l'un de ces mots-clés : corrigé (commit), test ajouté, spec amendée, exception acceptée (par qui, pourquoi), écarté (pourquoi), reporté (autre chantier, suite `Fn` de la section « Suites » du bilan, ou `reporté (tranche N)`), requalifié (`requalifié (RB4)`), sans objet. Une cellule vide ou sans mot-clé laisse le point ouvert : `atelier set-reviewed` et `atelier close-check` refusent alors. -->

## Revue 1 : tranche 1 : 2026-12-09
- Commit revu : 6a7398d
- Base : 802bfb0 (merge-base avec origin/main)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Bilan de la revue : aucun point ; AC-1 à AC-6 (partie modèle) conformes, tests figés intacts, 104 tests ciblés verts.

Idées (sans traitement exigé) : en tranche 3, la page cessera d'afficher « Section non disponible : followUps » sans branche de référence (followUps absent de SECTIONS en attendant) ; commentaires de relations.mjs (l. 57 et 102) à rejustifier, et celui de projectIndex à compléter (directory sur la version commitée) ; en tranche 2, vérifier que la CLI passe `reports` à overviewModel (OD2).

## Revue 1 : tranche 2 : 2026-12-10
- Commit revu : 7934fd3
- Base : 6a7398d (slice_base)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Bilan de la revue : aucun point ; AC-1, 2, 3, 4, 6, 7, 9, 10 conformes, tests figés intacts (aucun changement depuis 938877e), `npm test` 1431/1431 verts. OD2 vérifié : un seul appel à `overviewModel` (`lib/cli/overview.mjs`), qui passe toujours `reports` (référence = branche courante par `HEAD`, branche distante par `refs/remotes/…`, sans référence sans lecture, compagnon dans le dépôt des documents). `refs` dédoublonné sans effet sur ses appelants (`readyOfIndex` en fait un `Set`).

Idées (sans traitement exigé) : le chemin « autre branche locale » (`refs/heads/…`) n'est pas encore testé : c'est OD4, déjà prévu aux tests de la tranche 3.
