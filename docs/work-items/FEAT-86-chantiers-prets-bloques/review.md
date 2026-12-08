# Revue : FEAT-86 Chantiers prêts et bloqués dans atelier list

<!-- Écrit par /atelier:review : une section par revue (passage du reviewer), la plus récente en dernier.
Portée : « tranche N » (diff de la tranche), « chantier » (revue transversale après la dernière tranche), ou rien pour un chantier à tranche unique. Les revues d'une même portée sont numérotées (`## Revue 1 : tranche 1 : …`, `## Revue 2 : tranche 1 : …`) ; une revue 2 ou suivante (relance) ajoute sous la base une ligne `- Corrections depuis la revue <n> : <commits>`.
Points : RB1, RB2… (bloquants) et RD1, RD2… (à discuter), numérotés en continu sur tout le chantier ; prochains numéros par `atelier review-ids`. Cellule « Point » : `RB2. Intitulé` ; un point encore ouvert repris dans une revue suivante : `RB2 (repris). Intitulé` ; un point qui change de gravité : `RB4 (ex-RD3). Intitulé`. Aucun point : `Aucun`.
Traitement d'un point, la cellule commence par l'un de ces mots-clés : corrigé (commit), test ajouté, spec amendée, exception acceptée (par qui, pourquoi), écarté (pourquoi), reporté (autre chantier, suite `Fn` de la section « Suites » du bilan, ou `reporté (tranche N)`), requalifié (`requalifié (RB4)`), sans objet. Une cellule vide ou sans mot-clé laisse le point ouvert : `atelier set-reviewed` et `atelier close-check` refusent alors. -->

## Revue 1 : tranche 1 : 2026-12-07
- Commit revu : 6dd295b
- Base : 58daacc

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD1. `projectIndex` retombe sans bruit sur un HEAD vide quand l'index a perdu sa propriété cachée `heads` (copie, filtre) | `plugins/atelier/lib/relations.mjs:100` | corrigé (d8b394a) : erreur claire au lieu du repli ; test reporté à la tranche 3 (OD7, `decisions.md`) |
| RD2. `currentBranch` null (branche orpheline sans commit) : versions rangées sous une branche `null`, message de clôture à nom vide | `plugins/atelier/lib/relations.mjs:114` | corrigé (c5af51b), reporté de la tranche 3 : `projectIndex` lève une erreur claire sans branche courante ; `list --ready` refuse en code 1 |
| RD3. Lisibilité : `onCurrent` invariant recalculé dans la boucle, commentaire de 130 caractères, `hereDirectories` vidé non dit | `plugins/atelier/lib/relations.mjs:108`, `plugins/atelier/lib/cli/relations.mjs:65` | corrigé (d8b394a) |

- Bilan de la revue : aucun bloquant ; RD1 (erreur claire au lieu du repli) et RD3 corrigés ensemble, RD2 reporté à la tranche 3.

## Revue 2 : tranche 1 : 2026-12-07
- Commit revu : d8b394a
- Base : 58daacc
- Corrections depuis la revue 1 : d8b394a

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Bilan de la revue : RD1 et RD3 corrigés sans effet de bord ; RD2 et OD7 (test de l'erreur) attendus en tranche 3.

## Revue 1 : tranche 2 : 2026-12-07
- Commit revu : 9e14bfc
- Base : d8b394a

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD4. Texte de `base-unavailable` écrit avant son test (AC-4) et en double des messages d'`integrationRefChoice` | `plugins/atelier/lib/ready.mjs:114-121`, `plugins/atelier/lib/integration.mjs:78,86` | reporté (tranche 4) : la tranche 4 teste les textes `diverged` et `missing` et fait d'`integrationRefChoice` et de `causeLine` une seule source pour l'action à faire |
| RD5. `base.unavailable` étalé tel quel dans le JSON : un champ `error` de l'appelant y mettrait une phrase (AC-14) | `plugins/atelier/lib/ready.mjs:81` | corrigé (2d0be64) |
| RD6. Champs du chantier et tri par numéro recopiés de `list.mjs` | `plugins/atelier/lib/ready.mjs:12,70-78,89` | corrigé (2d0be64) : `listEntry` et `byNumber` partagés |
| RD7. `ready.mjs` lit la propriété cachée `index.heads` et refait l'union des liens de toutes les versions | `plugins/atelier/lib/ready.mjs:16-22` | corrigé (2d0be64) : `knownLinks` dans `relations.mjs` ; test reporté à la tranche 3 (OD11, `decisions.md`) |
| RD8. Lignes de 158 à 204 caractères, dont la règle de `uncommitted` | `plugins/atelier/lib/ready.mjs:42,111` | corrigé (2d0be64) |

- Bilan de la revue : aucun bloquant ; RD5 à RD8 corrigés ensemble, avec OD12 (commentaire de `linksOf`) ; RD4 reporté à la tranche 4.

## Revue 2 : tranche 2 : 2026-12-08
- Commit revu : bb58dd3
- Base : d8b394a
- Corrections depuis la revue 1 : 2d0be64, bb58dd3

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Bilan de la revue : RD5 à RD8 et OD12 corrigés sans régression ; RD4 attendu en tranche 4, OD11 (test de `knownLinks`) en tranche 3.

## Revue 1 : tranche 3 : 2026-12-08
- Commit revu : a483fb5
- Base : bb58dd3

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD9. Avertissement des dossiers multiples perdu sous `--ready`, contre `decisions.md` (entrée du 2026-12-07) | `plugins/atelier/lib/cli/list.mjs:28-31` | corrigé (6c2d0a2) : branche et index lus une fois dans `commandList`, `warnDuplicates` avant l'aiguillage ; test de bout en bout en tranche 4 |
| RD10. Message « Aucun chantier jugé : branche de référence introuvable. » écrit sans test | `plugins/atelier/lib/ready.mjs:136-138` | reporté (tranche 4) : la tranche 4 teste les textes de la liste partielle ; assertion de bout en bout et test pur de `formatReady`, par ajout |
| RD11. Variante « sans origin/HEAD » de l'AC-6 : `git fetch` crée `origin/HEAD` depuis git 2.48 (`followRemoteHEAD`), le repli `origin/main` n'est plus couvert | `plugins/atelier/test/ready-git.test.mjs:54,151-165` | reporté (tranche 4) : avec OD13, qui retouche ce test ; `git remote set-head origin -d` et absence d'`origin/HEAD` vérifiée |
| RD12. Finitions : import en double de `relations.mjs`, message d'erreur qui recopie `BASE_REF_CANDIDATES` | `plugins/atelier/test/relations-projection.test.mjs:8`, `plugins/atelier/lib/cli/ready.mjs:26` | exception acceptée (utilisateur, 2026-12-08) : cosmétique, sans échec réel ; à reprendre si ces lignes sont touchées |

- Bilan de la revue : aucun bloquant ; RD2 réglé par c5af51b (repris de la tranche 1), OD7 et OD11 faits ; RD9 corrigé, RD10 et RD11 reportés à la tranche 4, RD12 accepté.

## Revue 2 : tranche 3 : 2026-12-08
- Commit revu : 6c2d0a2
- Base : bb58dd3
- Corrections depuis la revue 1 : 6c2d0a2

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Bilan de la revue : RD9 corrigé sans régression (sur une branche sans commit, l'index est lu avant le refus, comme pour la liste ordinaire) ; RD10 et RD11 attendus en tranche 4.
