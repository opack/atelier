# Revue : FIX-104 Signataire juste en session cloud

<!-- Écrit par /atelier:review : une section par revue (passage du reviewer), la plus récente en dernier.
Portée : « tranche N » (diff de la tranche), « chantier » (revue transversale après la dernière tranche, et revue d'un chantier à tranche unique : `## Revue 1 : chantier : …`) ou « ensemble » (revue d'ensemble d'un EPIC à branche d'intégration) ; `atelier set-reviewed` exige une section de la portée en cours et refuse un titre `## Revue …` sans portée lisible. Commit revu : le `head` d'`atelier status --json`. Les revues d'une même portée sont numérotées (`## Revue 1 : tranche 1 : …`, `## Revue 2 : tranche 1 : …`) ; une revue 2 ou suivante (relance) ajoute sous la base une ligne `- Corrections depuis la revue <n> : <commits>`.
Points : RB1, RB2… (bloquants) et RD1, RD2… (à discuter), numérotés en continu sur tout le chantier ; prochains numéros par `atelier review-ids`. Cellule « Point » : `RB2. Intitulé` ; un point encore ouvert repris dans une revue suivante : `RB2 (repris). Intitulé` ; un point qui change de gravité : `RB4 (ex-RD3). Intitulé`. Aucun point : `Aucun`.
Traitement d'un point, la cellule commence par l'un de ces mots-clés : corrigé (commit), test ajouté, spec amendée, exception acceptée (par qui, pourquoi), écarté (pourquoi), reporté (autre chantier, suite `Fn` de la section « Suites » du bilan, ou `reporté (tranche N)`), requalifié (`requalifié (RB4)`), sans objet. Une cellule vide ou sans mot-clé laisse le point ouvert : `atelier set-reviewed` et `atelier close-check` refusent alors.
Informations : remarques du relecteur sans rien à trancher, sans identifiant ; elles s'écrivent en texte libre sous les tableaux, jamais dans un tableau. -->

## Revue 1 : tranche 1 : 2026-12-23
- Commit revu : d3bd7d748c9de19f3484f77f01f748e9f143b6ba
- Base : 4d396450a1b23e6207874f4a2e077700c3039652 (base de fusion avec `origin/main`)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Informations :
  - ADR 0065 : le code l'applique alors qu'il est encore proposé, au choix de l'utilisateur ; à accepter avant la clôture.
  - Valeur non textuelle d'`ATELIER_USER` : sans test, comportement vérifié par un essai ; cas improbable.
  - Les trois entrées de `decisions.md` sur le code de sortie, la valeur non textuelle et le compagnon inutilisable ont été validées par l'utilisateur avec le commit de la tranche.
  - Le site dit encore que le nom vient de `git config user.name` (`cycle/signature.md:31`, `reference/limites.md:42` et `:145`, `reference/commandes.md:78`) : prévu en tranche 4 (AC-10).
  - Le message de refus cite `/atelier:set-user`, qui arrive aux tranches 2 et 3 : ne pas fusionner la branche avant.
- Bilan de la revue : aucun point ; AC-1 à AC-4 couverts et vérifiés, refus placés avant toute écriture, tests figés inchangés.
