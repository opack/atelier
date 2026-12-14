# Revue : FEAT-119 /atelier:use bascule sur la branche du chantier, use --here pour un fork, /atelier:move pour changer sa branche officielle

<!-- Écrit par /atelier:review : une section par revue (passage du reviewer), la plus récente en dernier.
Portée : « tranche N » (diff de la tranche), « chantier » (revue transversale après la dernière tranche), ou rien pour un chantier à tranche unique ou une revue d'ensemble d'EPIC (`## Revue 1 : …`). Les revues d'une même portée sont numérotées (`## Revue 1 : tranche 1 : …`, `## Revue 2 : tranche 1 : …`) ; une revue 2 ou suivante (relance) ajoute sous la base une ligne `- Corrections depuis la revue <n> : <commits>`.
Points : RB1, RB2… (bloquants) et RD1, RD2… (à discuter), numérotés en continu sur tout le chantier ; prochains numéros par `atelier review-ids`. Cellule « Point » : `RB2. Intitulé` ; un point encore ouvert repris dans une revue suivante : `RB2 (repris). Intitulé` ; un point qui change de gravité : `RB4 (ex-RD3). Intitulé`. Aucun point : `Aucun`.
Traitement d'un point, la cellule commence par l'un de ces mots-clés : corrigé (commit), test ajouté, spec amendée, exception acceptée (par qui, pourquoi), écarté (pourquoi), reporté (autre chantier, suite `Fn` de la section « Suites » du bilan, ou `reporté (tranche N)`), requalifié (`requalifié (RB4)`), sans objet. Une cellule vide ou sans mot-clé laisse le point ouvert : `atelier set-reviewed` et `atelier close-check` refusent alors.
Informations : remarques du relecteur sans rien à trancher, sans identifiant ; elles s'écrivent en texte libre sous les tableaux, jamais dans un tableau. -->

## Revue 1 : tranche 1 : 2026-12-14
- Commit revu : 89da7c4
- Base : a5896de (merge-base avec origin/main ; le main local était en retard)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| RB1. Le remote d'une branche ignore son suivi (ADR 0028) | plugins/atelier/lib/cli/pointer-official.mjs:29 | corrigé (27d891e), tests ajoutés (5d1821b, 8b95826) ; décision de l'utilisateur |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD1. Plantage `TypeError` quand X n'est que sur `r/<branche courante>` | plugins/atelier/lib/pointer.mjs:170 | corrigé (27d891e), test ajouté (5d1821b) |
| RD2. Commentaires de `commandUse` devenus faux | plugins/atelier/lib/cli/pointer-use.mjs:1 | corrigé (27d891e) |
| RD3. Règle « EPIC sans branche d'intégration » codée deux fois | plugins/atelier/lib/cli/pointer-use.mjs:64 | corrigé (27d891e), test ajouté (8b95826) |
| RD4. Le champ `local` mélange deux notions ; `localBehind` sur les versions, pas les pointes | plugins/atelier/lib/pointer-official.mjs:77 | reporté (tranche 2) : contrat consigné dans decisions.md ; décision de l'utilisateur |
| RD5. Utilitaires de test dupliqués entre `pointer-use` et `pointer-use-switch` | plugins/atelier/test/pointer-use-switch.test.mjs:13 | reporté (tranche 3) : déplacés dans test/helpers.mjs au commit des tests de la tranche 3 ; décision de l'utilisateur |

- Informations :
  - Le commit des tests f018f64 modifie aussi des tests FEAT-46, TEC-83 et TEC-96 (plus que les « FEAT-46 réécrits » du plan), tous justifiés par le retrait de la réécriture de `branch:` ; aucune assertion affaiblie.
  - `pointer-use.test.mjs:48` : la donnée `FEAT-2 { branch: 'disparue' }` n'est plus utilisée.
  - `lib/cli/pointer-official.mjs:40` : un échec de `merge-base --independent` retombe sur « ambiguë » au lieu d'une erreur.
  - `switchAction` est exporté mais seulement utilisé dans `pointer.mjs`.
  - `officialBranch` n'a pas de test unitaire direct (cas ambigu, divergé, retard) avant la tranche 2.
  - Pour un EPIC absent de l'arbre, `official.header` vient de la première branche dans l'ordre des refs.
  - `actionsText` n'échappe pas les arguments pour le shell : la skill (tranche 8) doit lancer les actions sans interprétation par le shell.
  - `use` lit les chantiers du disque deux fois (coût négligeable).
- Bilan de la revue : 1 bloquant et 3 corrections directes corrigés ; 2 décisions reportées (tranches 2 et 3).

## Revue 2 : tranche 1 : 2026-12-14
- Commit revu : 5654eab
- Base : a5896de (merge-base avec origin/main), diff des corrections 89da7c4..5654eab
- Corrections depuis la revue 1 : 5d1821b, 8b95826 (tests), 27d891e (code), 8c2d2fa (decisions.md)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD6. Test étiqueté AC-32 (tranche 2) gelé en tranche 1 : couverture d'AC-32 en apparence acquise | plugins/atelier/test/pointer-use-switch.test.mjs:234 | corrigé (60fb8db) : limite consignée dans decisions.md, test complet d'AC-32 en tranche 2 ; décision de l'utilisateur |

- Informations :
  - Les tests du remote suivi (bout en bout et `groupVersions`) portent l'étiquette AC-24 mais vérifient l'ADR 0028 ; AC-24 a son vrai test.
  - Dépôt à plusieurs remotes sans `origin` : une branche sans suivi a un remote nul, ses refs distantes sont ignorées et `use` dit « introuvable » sans dire quoi régler (préexistant, AC-3 en tranche 2).
  - Le regroupement associe `r/b` à `b` par le nom ; `branch.<b>.merge` n'est pas lu (aucun cas réel).
  - Commentaires incomplets : `groupVersions` (remote d'une branche sans suivi) et `decideUse` (`official` nul aussi pour HEAD détachée et compagnon).
  - `remoteOfBranchFunction` n'a pas de test unitaire dans le domaine `remote`.
  - Le refus de RD1 dit « change de branche », trompeur pour AC-32 : attendu jusqu'à la tranche 2.
- Bilan de la revue : les quatre corrections de la revue 1 sont faites, sans régression ; une décision (RD6), limite documentée.
