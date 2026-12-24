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

## Revue 1 : tranche 2 : 2026-12-23
- Commit revu : b73d3668891362695e9967bf6df32305b199e902
- Base : 86b7bb8ca92e00d5509852c274a1c7d006ce81ed (`slice_base`)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD1. `requireUserName` répète le corps de `refuse` | `lib/cli/user.mjs:28-33` et `:39-42` | corrigé (d176239) |

- Informations :
  - Réglages au JSON valide mais de forme inattendue (`null`, tableau, `env` en texte) : cas écarté dans `plan.md` ; `null` échoue avec un message brut, les autres sont réécrits en objet.
  - Un fichier de réglages avec marque BOM est refusé comme JSON invalide, sans être modifié.
  - Sans test, vérifiés par un essai : création du dossier Claude absent, retrait des espaces à l'écriture.
  - ADR 0065 : ses conséquences disent qu'atelier lit les réglages de Claude Code ; il les écrit aussi depuis cette tranche. À relire au moment de l'accepter.
  - Les trois entrées de `decisions.md` ajoutées dans cette tranche ont été validées par l'utilisateur avec le commit.
  - Ne pas fusionner avant les tranches 3 et 4 (skill `/atelier:set-user`, site).
- Bilan de la revue : aucun bloquant ; AC-5 à AC-7 couverts et vérifiés ; un point de forme (RD1).

## Revue 2 : tranche 2 : 2026-12-23
- Commit revu : bc2e8f6e07f36c9dbf83df66bdb0e7b2a86d03b1
- Base : 86b7bb8ca92e00d5509852c274a1c7d006ce81ed (`slice_base`)
- Corrections depuis la revue 1 : d176239 (RD1)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Informations : Aucune
- Bilan de la revue : RD1 réglé, sans régression ; message et code de sortie inchangés.

## Revue 1 : tranche 3 : 2026-12-23
- Commit revu : 2c9cde3829df627e2366104cb80eb1b0b3d3b9a7
- Base : 8793e96120583330a9b3ecf86ba350c717e3f0bb (`slice_base`)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Informations :
  - Tranche 4 : `main` est en 0.43.0, la version visée devient 0.44 ; l'annonce de rupture va dans `site/reference/mises-a-jour.md`, absente du plan et de la spec §4.
  - Tranche 4 : `git config user.name` reste cité dans `site/cycle/signature.md:31`, `site/reference/limites.md:42` et `:145`, `site/reference/commandes.md:81` (prévu par AC-10).
  - `lib/cli/registry.mjs` lit l'auteur git d'une réservation pour l'afficher en cas de collision : ce n'est pas la trace d'une décision humaine, donc pas contraire à l'ADR 0065.
  - Rejet d'un ADR sans nom réglé : le refus arrive après l'accord de l'utilisateur, qui le redonne (SD6) ; rien n'est écrit.
  - « exception acceptée (par qui, pourquoi) » dans `review.md` : ce nom reste rempli par l'agent, hors périmètre (§6 de la spec).
  - AC-8 : « Validé par » ne sera prouvé qu'à la clôture de FIX-104, avec le plugin de la branche.
- Bilan de la revue : aucun point ; AC-8 et AC-9 conformes, essai en cloud consigné, fusion de `main` correcte.

## Revue 1 : tranche 4 : 2026-12-23
- Commit revu : dd4f9ab34a66fd80b23fb9e5a657cb3f17f17470
- Base : 083577f8706ea5455d1cc24789157df838cb3266 (`slice_base`)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| RB1. Le site dit « la personne qui décide » là où l'ADR 0049 impose « l'utilisateur » | 7 pages de `site/`, dont `reference/configuration.md:139` (titre et ancre) | corrigé (f82d2e4) |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Informations :
  - `reference/commandes.md` (ligne `init`) et `projet/installation.md` ne disent pas qu'`/atelier:init` signale `/atelier:set-user` ; le démarrage rapide place l'étape juste après `init`.
  - `reference/commandes.md` : les lignes `/atelier:sign` et `/atelier:close` ne parlent pas de l'arrêt faute de nom, décrit dans `cycle/signature.md` et `cycle/cloture.md`.
  - `cycle/cloture.md` : l'arrêt « avant de rien faire » précède « commence par `atelier use` » ; l'ordre est exact, seule la juxtaposition peut surprendre.
  - Les deux entrées de `decisions.md` ajoutées dans cette tranche ont été validées par l'utilisateur avec le commit.
- Bilan de la revue : AC-10 conforme sur le fond, chaque affirmation vérifiée contre le code ; un écart de vocabulaire (RB1).

## Revue 2 : tranche 4 : 2026-12-23
- Commit revu : df75b83222e446444f0a961746ed0d77091b3e61
- Base : 083577f8706ea5455d1cc24789157df838cb3266 (`slice_base`)
- Corrections depuis la revue 1 : f82d2e4 (RB1)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD2. « ce qu'il signe » peut désigner atelier | `site/projet/installation.md:44` | corrigé (27cf686) |

- Informations :
  - La CLI et les skills disent encore « la personne qui décide » : l'ADR 0049 ne porte que sur le site, ce n'est pas un écart.
- Bilan de la revue : RB1 réglé, titre, ancre et liens cohérents ; un point de forme né de cette correction (RD2).

## Revue 1 : chantier : 2026-12-23
- Commit revu : d5fd17801708915e14d513c9a88278df91fd83c9
- Base : 47458eab145c27e6fa17a375bccb0c06dc299a34 (merge-base avec `origin/main`)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Informations :
  - Suite à inscrire au bilan : la FEAT annoncée (§6 de la spec) pour nommer les autres décideurs (amendements, validations de revue, « exception acceptée (par qui) ») n'est portée par aucun chantier.
  - `README.md` ne cite pas `/atelier:set-user` ; `/atelier:init` et le démarrage rapide le font.
  - `site/agent/collaborer.md` ne dit pas à un coéquipier de régler son nom ; il le découvre par le refus (choix consigné).
  - AC-8 : « Validé par » se constate à la clôture, avec le plugin de la branche.
  - Après la fusion : remettre le script d'installation cloud sur `main`, régler le nom sur chaque poste et dans l'environnement cloud.
- Bilan de la revue : aucun point ; AC-1 à AC-10 couverts, parcours complet essayé en projet et en compagnon, aucune contradiction avec un ADR.
