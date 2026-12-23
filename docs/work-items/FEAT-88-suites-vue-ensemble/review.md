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

## Revue 1 : tranche 3 : 2026-12-10
- Commit revu : 7e8e781
- Base : 4c335bb (slice_base)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Bilan de la revue : aucun point ; AC-5, AC-6, AC-8 conformes, tests figés intacts (aucun changement depuis 531c398), 86 tests ciblés verts, `atelier checks` vert (1441/1441). Échappement relu ligne à ligne : toute donnée des suites passe par `escapeHtml` (ligne, citeurs, titre, raison via `textOf` sur `Object.hasOwn`), aucune dans un attribut ; modèle embarqué par `embedJson`. Idée de la revue 1 de la tranche 1 réglée (`followUps` dans `SECTIONS`).

Idées (sans traitement exigé) : le test OD4 (tag `main` homonyme) est un test de garde, vert dès la tranche 2, malgré le sujet « add failing tests » de 531c398 ; une suite `in-progress` sans citeur s'afficherait sans sous-liste, cas que le contrat ne produit pas.

## Revue 1 : tranche 4 : 2026-12-10
- Commit revu : 27c3407
- Base : eff46f2 (slice_base)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD1. Prénom de l'utilisateur dans decisions.md | `docs/work-items/FEAT-88-suites-vue-ensemble/decisions.md:82` | écarté : une trace de qui a décidé est voulue dans les documents de chantier ; seuls le code et les tests ne doivent citer personne |
| RD2. Le démarrage rapide omet les suites ouvertes dans la description de la vue d'ensemble | `site/guide/demarrage-rapide.md:46` | corrigé (331a6ef) |

- Bilan de la revue : fusion de main 9153deb sans conflit (remerge-diff vide) ; skill et site exacts par rapport au code (`lib/overview.mjs`, `lib/cli/overview.mjs`, `lib/overview-page.mjs`), vouvoiement respecté, version 0.28.0 (FEAT-77 aussi en 0.28.0 : le second fusionné remonte en 0.29.0), mesure de durée consignée dans decisions.md pour le bilan (AC-10).

Idées (sans traitement exigé) : la ligne `atelier overview` de `commandes.md` pourrait nommer la section « Suites ouvertes » et la référence `<ID>/Fn`.

## Revue 2 : tranche 4 : 2026-12-10
- Commit revu : 31aa2c7
- Base : eff46f2 (slice_base)
- Corrections depuis la revue 1 : 331a6ef

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Bilan de la revue : correction de RD2 exacte (ordre des sections de la page, même formulation que `site/fondations/chantier.md`), sans effet de bord.

## Revue 1 : chantier : 2026-12-10
- Commit revu : 67c8e50
- Base : 8a037c5 (merge-base avec main)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD3. L'en-tête de lib/overview.mjs ne cite pas les suites parmi les sections du modèle | `plugins/atelier/lib/overview.mjs:1` | corrigé (b8be929) |

- Bilan de la revue : AC-1 à AC-8 et AC-10 couverts par des tests qui les citent, AC-9 et AC-11 vérifiés par revue ; aucun écart spec / plan / decisions / code ; ADR 0024, 0025, 0026, 0015, 0009 respectés ; `overview --json` et `follow-ups --json` rendent les mêmes 88 suites sur ce dépôt ; fusions 17b12aa et 9153deb au remerge-diff vide.

Idées (sans traitement exigé) : `followUpReports` et `followUpsOf` appliquent la même règle (origine `done` dans la ref), une source unique éviterait qu'elles divergent ; commentaires de `lib/relations.mjs:57` et `lib/cli/relations.mjs:64` à rejustifier (faits dans b8be929, accord de Didier).

## Revue 2 : chantier : 2026-12-10
- Commit revu : 16d95b9
- Base : 8a037c5 (merge-base avec main)
- Corrections depuis la revue 1 : b8be929

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD4. Rejustification incomplète du commentaire de buildWorkItemIndex (causée par b8be929) | `plugins/atelier/lib/relations.mjs:61` | corrigé (bf642e3) |

- Bilan de la revue : RD3 réglé (en-tête exact : suites jugées sur l'index projeté sur la branche de référence) ; rejustifications sans changement de mots ni d'ordre ; diff depuis 67c8e50 limité aux commentaires.

## Revue 3 : chantier : 2026-12-10
- Commit revu : 2d3eba9
- Base : 8a037c5 (merge-base avec main)
- Corrections depuis la revue 2 : bf642e3

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Bilan de la revue : RD4 réglé (mots et ordre inchangés, lignes de commentaire sous 100 colonnes), aucune régression.
