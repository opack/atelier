# Revue : FEAT-133 Code minimal et refactorisation dans le cycle TDD

<!-- Écrit par /atelier:review : une section par revue (passage du reviewer), la plus récente en dernier.
Portée : « tranche N » (diff de la tranche), « chantier » (revue transversale après la dernière tranche, et revue d'un chantier à tranche unique : `## Revue 1 : chantier : …`) ou « ensemble » (revue d'ensemble d'un EPIC à branche d'intégration) ; `atelier set-reviewed` exige une section de la portée en cours et refuse un titre `## Revue …` sans portée lisible. Commit revu : le `head` d'`atelier status --json`. Les revues d'une même portée sont numérotées (`## Revue 1 : tranche 1 : …`, `## Revue 2 : tranche 1 : …`) ; une revue 2 ou suivante (relance) ajoute sous la base une ligne `- Corrections depuis la revue <n> : <commits>`.
Points : RB1, RB2… (bloquants) et RD1, RD2… (à discuter), numérotés en continu sur tout le chantier ; prochains numéros par `atelier review-ids`. Cellule « Point » : `RB2. Intitulé` ; un point encore ouvert repris dans une revue suivante : `RB2 (repris). Intitulé` ; un point qui change de gravité : `RB4 (ex-RD3). Intitulé`. Aucun point : `Aucun`.
Traitement d'un point, la cellule commence par l'un de ces mots-clés : corrigé (commit), test ajouté, spec amendée, exception acceptée (par qui, pourquoi), écarté (pourquoi), reporté (autre chantier, suite `Fn` de la section « Suites » du bilan, ou `reporté (tranche N)`), requalifié (`requalifié (RB4)`), sans objet. Une cellule vide ou sans mot-clé laisse le point ouvert : `atelier set-reviewed` et `atelier close-check` refusent alors.
Informations : remarques du relecteur sans rien à trancher, sans identifiant ; elles s'écrivent en texte libre sous les tableaux, jamais dans un tableau. -->

## Revue 1 : tranche 1 : 2026-12-23
- Commit revu : 017e6acd99db26a87c364bd982a7b9cf6de84dca
- Base : 0027f5a3173956687203877df95862ce42c24ca8 (base de fusion avec origin/main)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| RB1. Après une coupure, le premier commit passe pour un commit validé : points de surapprentissage et validation perdus | skills/build/SKILL.md:30, :67, :79 | corrigé (8db9dd5) : trace d'`overfit-checker` enregistrée après la validation, étape 3 toujours suivie, premier commit après les décisions de l'utilisateur |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD1. Une réécriture « pour clarifier » échappe à la preuve | agents/implementer.md:30, :34 | corrigé (8db9dd5) |
| RD2. Le rétablissement laisse les fichiers des chemins libres modifiés par la passe | skills/build/SKILL.md:68, :72 | corrigé (8db9dd5) : lecture de `project.uncommitted` |
| RD3. La passe peut recevoir une liste incomplète des fichiers de la tranche | skills/build/SKILL.md:69 | corrigé (8db9dd5) |

- Informations :
  - Le second commit s'intitule `refactor` même quand il corrige un comportement : choix du plan.
  - Rien ne dit quoi faire si les contrôles restent rouges après le rétablissement ; l'échec est bruyant.
  - `implementer`, lancé plus tard pour corriger un point, ne sait pas que la passe est finie : à garder en tête pour la tranche 2.
  - Sans TDD, seule la consigne garantit que la passe ne touche aucun test ; la revue du diff en répond.
- Bilan de la revue : un bloquant et trois corrections directes, tous corrigés avec l'accord de l'utilisateur. Limite acceptée : sans TDD, une coupure après le premier commit fait sauter la validation du commit.
