# Revue : TEC-136 Moins de git dans les utilitaires de test

<!-- Écrit par /atelier:review : une section par revue (passage du reviewer), la plus récente en dernier.
Portée : « tranche N » (diff de la tranche), « chantier » (revue transversale après la dernière tranche, et revue d'un chantier à tranche unique : `## Revue 1 : chantier : …`) ou « ensemble » (revue d'ensemble d'un EPIC à branche d'intégration) ; `atelier set-reviewed` exige une section de la portée en cours et refuse un titre `## Revue …` sans portée lisible. Commit revu : le `head` d'`atelier status --json`. Les revues d'une même portée sont numérotées (`## Revue 1 : tranche 1 : …`, `## Revue 2 : tranche 1 : …`) ; une revue 2 ou suivante (relance) ajoute sous la base une ligne `- Corrections depuis la revue <n> : <commits>`.
Points : RB1, RB2… (bloquants) et RD1, RD2… (à discuter), numérotés en continu sur tout le chantier ; prochains numéros par `atelier review-ids`. Cellule « Point » : `RB2. Intitulé` ; un point encore ouvert repris dans une revue suivante : `RB2 (repris). Intitulé` ; un point qui change de gravité : `RB4 (ex-RD3). Intitulé`. Aucun point : `Aucun`.
Traitement d'un point, la cellule commence par l'un de ces mots-clés : corrigé (commit), test ajouté, spec amendée, exception acceptée (par qui, pourquoi), écarté (pourquoi), reporté (autre chantier, suite `Fn` de la section « Suites » du bilan, ou `reporté (tranche N)`), requalifié (`requalifié (RB4)`), sans objet. Une cellule vide ou sans mot-clé laisse le point ouvert : `atelier set-reviewed` et `atelier close-check` refusent alors.
Informations : remarques du relecteur sans rien à trancher, sans identifiant ; elles s'écrivent en texte libre sous les tableaux, jamais dans un tableau. -->

## Revue 1 : chantier : 2026-12-23
- Commit revu : edfd0ca7d14e030ffdbbb9bd26b67998aa7decb7
- Base : origin/main (8dbf716048554bf5103cfceca1ae5190724b74e4)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Informations :
  - `pointTo` appelle `looseBranchOf` deux fois : choix expliqué dans `decisions.md`, deux petites lectures de fichier.
  - Au bilan, ne comparer que le total des `git` à celui du journal d'EPIC-55, pas la répartition tests / CLI : `measure:tests` ne semble compter à part que les `git` lancés par le binaire `bin/atelier`.
- Bilan de la revue : conforme. AC-2 éprouvé par le reviewer dans des dépôts jetables, avant et après : même résultat ou même erreur, et mêmes appels à `git`, pour un worktree, une HEAD détachée, une branche sans commit, une référence compactée, un sous-dossier et un dossier hors dépôt ; aucun `git` dans le cas courant. AC-1 à confirmer par la CI (Linux et Windows) sur la PR. AC-3 : mesure consignée, non refaite.
