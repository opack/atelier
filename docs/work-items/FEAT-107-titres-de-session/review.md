# Revue : FEAT-107 Titres de session configurables

<!-- Écrit par /atelier:review : une section par revue (passage du reviewer), la plus récente en dernier.
Portée : « tranche N » (diff de la tranche), « chantier » (revue transversale après la dernière tranche), ou rien pour un chantier à tranche unique. Les revues d'une même portée sont numérotées (`## Revue 1 : tranche 1 : …`, `## Revue 2 : tranche 1 : …`) ; une revue 2 ou suivante (relance) ajoute sous la base une ligne `- Corrections depuis la revue <n> : <commits>`.
Points : RB1, RB2… (bloquants) et RD1, RD2… (à discuter), numérotés en continu sur tout le chantier ; prochains numéros par `atelier review-ids`. Cellule « Point » : `RB2. Intitulé` ; un point encore ouvert repris dans une revue suivante : `RB2 (repris). Intitulé` ; un point qui change de gravité : `RB4 (ex-RD3). Intitulé`. Aucun point : `Aucun`.
Traitement d'un point, la cellule commence par l'un de ces mots-clés : corrigé (commit), test ajouté, spec amendée, exception acceptée (par qui, pourquoi), écarté (pourquoi), reporté (autre chantier, suite `Fn` de la section « Suites » du bilan, ou `reporté (tranche N)`), requalifié (`requalifié (RB4)`), sans objet. Une cellule vide ou sans mot-clé laisse le point ouvert : `atelier set-reviewed` et `atelier close-check` refusent alors. -->

## Revue 1 : tranche 1 : 2026-12-10
- Commit revu : 5c3982c
- Base : 802bfb0

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD1. `{slice}` et `{slices}` restent remplis pour un chantier clos, alors que la spec les veut vides à la clôture | `plugins/atelier/lib/title.mjs:42-61` | corrigé (6129a47 ; test ajouté 0f6cedb, commentaires 3422aae) : règle de clôture dans `sliceNumber`, choix de Didier |
| RD2. Cas « donnée absente » de l'AC-3 non testé pour `{id}` et `{progress}` | `plugins/atelier/test/title.test.mjs:48-62` | test ajouté (0f6cedb) : `{id}` et `{progress}` dans la table « donnée absente », choix de Didier |

- Bilan de la revue : aucun bloquant ; RD1 et RD2 à corriger (choix de Didier), par réouverture des tests puis correction du code.

## Revue 2 : tranche 1 : 2026-12-10
- Commit revu : dd93635
- Base : 802bfb0
- Corrections depuis la revue 1 : 0f6cedb, 6129a47, 3422aae

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Bilan de la revue : RD1 et RD2 réglés, gel respecté, aucun nouveau point.

## Revue 1 : tranche 2 : 2026-12-10
- Commit revu : c2daab1
- Base : 02de454

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD3. Statut par défaut recalculé (`data.status ?? 'draft'`) au lieu de `specStatus` | `plugins/atelier/lib/cli/title.mjs:41` | exception acceptée (Didier) : seul un `status:` vide diffère, la CLI n'en écrit jamais (ADR 0003), et `nextAction` écrit aussi `??` |
| RD4. Branche d'erreur de `renderTitle` morte dans `commandTitle` (format déjà validé par `formatError`) | `plugins/atelier/lib/cli/title.mjs:70-74` | corrigé (651a88f), reporté de la tranche 2 : la tranche 3 retouche ce fichier pour `hook-title` (choix de Didier) |

- Bilan de la revue : aucun bloquant ; contrat OD7 respecté (`step` vient de `stepWord`), aucun nom de personne dans le code, les tests ni le site ; OD8, OD12, OD13 restent reportés en tranche 3.
- Idée : la phrase provisoire du site (« La section complète… viendra ») est à remplacer en tranche 6, comme prévu.

## Revue 1 : tranche 3 : 2026-12-10
- Commit revu : 0cb6e1d
- Base : c2daab1

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD5. Décision du hook (canal de Projet, état illisible) codée dans `lib/cli/title-hook.mjs` et non dans une fonction pure de `lib/title.mjs` | `plugins/atelier/lib/cli/title-hook.mjs:50-68` | corrigé (5ee5405), reporté de la tranche 3 : fonction pure `titleHookAnswer` dans `lib/title.mjs`, avec ses tests purs (accord de Didier) |
| RD6. `OPTION_VARIABLE` exporté sans aucun import | `plugins/atelier/lib/cli/title.mjs:13` | corrigé (38318bb) |

- Bilan de la revue : aucun bloquant ; AC-8, 9, 10, 12, 13, 15, 16, 17 couverts par des tests verts, gel respecté (aucun test modifié depuis a1c47ab), RD4 de la tranche 2 réglé, hook essayé à la main (135 à 164 ms sur ce dépôt).
- Idée gardée pour la mesure de la tranche 6 : lire l'état avant le calcul git, pour sortir aussitôt d'une session renommée à la main.

## Revue 2 : tranche 3 : 2026-12-10
- Commit revu : 417bf7e
- Base : c2daab1
- Corrections depuis la revue 1 : 38318bb

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Bilan de la revue : RD6 réglé, tests title* verts, gel respecté ; RD5 reste reporté en tranche 4.

## Revue 1 : tranche 4 : 2026-12-10
- Commit revu : cb3080b
- Base : 4ae359b

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD7. Titre rendu vide testé en double dans la CLI, qui empêche d'effacer `warned` (OD21 non appliqué quand le format corrigé rend un titre vide) | `plugins/atelier/lib/cli/title-hook.mjs:60` | corrigé (c8f6e44) : ligne retirée, la décision revient à `titleHookAnswer` ; test ajouté (addc2a5) au niveau du hook (accord de Didier) |
| RD8. AC-14 et le §4 disent « une seule fois par session », le code prévient une fois par épisode d'erreur (OD21) | `docs/work-items/FEAT-107-titres-de-session/spec.md:131` | spec amendée (4070634) : « une seule fois par épisode d'erreur » (accord de Didier) |

- Informations :
  - RD5 réglé : la décision du hook vit dans `titleHookAnswer` (ADR 0026) ; seule la remise à zéro d'un état illisible reste dans la CLI (entrée / sortie).
  - Commentaire d'en-tête de `test/title-hook.test.mjs` (« outside a Project session ») périmé : à reprendre à une prochaine réouverture.
  - Double `import` du même module dans `test/title.test.mjs:3-4`, sans effet.
  - Le hook refait le calcul git à chaque prompt d'une session déjà avertie : rejoint l'idée gardée pour la mesure de la tranche 6.

## Revue 2 : tranche 4 : 2026-12-10
- Commit revu : c8f6e44
- Base : 4ae359b
- Corrections depuis la revue 1 : 4070634, addc2a5, c8f6e44

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD9. `plan.md` dit encore « `systemMessage` une fois par session » après l'amendement d'AC-14 | `docs/work-items/FEAT-107-titres-de-session/plan.md:17` | corrigé (4d4b644) : « une fois par épisode d'erreur » |

- Informations :
  - Retirer la ligne de RD7 a un seul effet de bord : format valide, titre vide et état illisible remettent l'état à `{}` (silence, code 0, AC-15), cohérent avec le cas d'un titre non vide.
  - Noms de tests gelés `title-hook.test.mjs:301` et `title.test.mjs:337` (« une seule fois par session ») et commentaire d'en-tête de `lib/cli/title-hook.mjs:2` à reprendre à une prochaine réouverture : vrais dans leur scénario.
  - `npm test` : 1 498 tests verts ; `check-commits` à 0.

## Revue 1 : tranche 5 : 2026-12-10
- Commit revu : eb5684f
- Base : 51fa408

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD10. Avertissement de format invalide décrit « une seule fois », alors qu'il revient à chaque conversation où un chantier est actif | `site/reference/configuration.md:309` | corrigé (f9635e6) (accord de Didier) |
| RD11. Perte de l'état local (suppression, sortie des 50 sessions) non documentée, « sans danger » inexact : un `/rename` est repris | `site/reference/configuration.md:331`, `site/reference/limites.md:62` | corrigé (f9635e6) (accord de Didier) |
| RD12. « Format vide » ambigu : seul un argument vide coupe le titre, une option vide vaut la valeur par défaut | `site/reference/commandes.md:73`, `site/reference/configuration.md:299` | corrigé (f9635e6) (accord de Didier) |
| RD13. Le plan garde des exemples `[E55 L6]` pour la tranche 6, contre la décision d'écarter les identifiants internes du site | `docs/work-items/FEAT-107-titres-de-session/plan.md:18` | corrigé (9eb82c8) : exemple avec lot sur un chantier fictif (accord de Didier) |
| RD14. Phrase de version de Claude Code mal construite | `site/reference/limites.md:66` | corrigé (f9635e6) (accord de Didier) |
| RD15. Aucun réglage décrit sans `/plugin` (Orca, sessions cloud) | `site/reference/configuration.md:234` | corrigé (f9635e6) : renvoi à l'extrait `pluginConfigs` de « Statut en fin de réponse » (accord de Didier) |
| RD16. Aucun essai réel dans Claude Code : la protection d'un `/rename` par `session_title` n'a jamais été observée, aucune version éprouvée sur le site | `site/reference/limites.md:66` | reporté (tranche 6) : essai réel sur le poste de l'utilisateur avec `{lot}`, version éprouvée écrite dans les limites (choix de Didier) |

- Informations :
  - `{lot}` est décrit sur le site sans être encore implémenté : cohérent, le site ne se publie que depuis `main`, après la tranche 6.
  - L'exemple `atelier title '{id} · {step}'` ne groupe pas les mots sous cmd (message d'erreur clair) ; des guillemets doubles marcheraient partout.
  - La `description` de `hooks/hooks.json` ne cite pas le titre de session (code de la tranche 3).
  - AC-19 : le reviewer mesure environ 140 ms pour `atelier title` seul, budget de 300 ms tenu ; mesure Windows à faire pour le bilan.
  - `{step}` vide n'a pas de ligne dans le tableau du site : sans cas réel (EPIC → `lots`, compagnon inutilisable → pas de titre).
  - Version 2.1.94 de `sessionTitle` non vérifiable par le reviewer (pas de CHANGELOG local).

## Revue 2 : tranche 5 : 2026-12-10
- Commit revu : e1bbf58
- Base : 51fa408
- Corrections depuis la revue 1 : f9635e6, 9eb82c8

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Informations :
  - RD10 à RD15 vérifiés contre le code (`titleHookAnswer`, `rememberTitle`, `shouldWriteTitle`, `resolveFormat`, `isOff`) ; RD16 reporté en tranche 6, à vérifier à sa revue.
  - « Après que 50 autres ont reçu un titre d'atelier » approxime l'éviction, qui suit l'ordre des dernières écritures de l'état (avertissements et contextes de Projet compris) : suffisant pour le lecteur.
  - Le message du hook sur un format invalide renvoie à `/plugin configure atelier`, absent d'Orca (code de la tranche 4, inchangé).

## Revue 1 : tranche 6 : 2026-12-14
- Commit revu : 674d3e8
- Base : c722dfb (fusion de main 7578e0a relue par sa résolution, `git show --remerge-diff`, pas par le contenu de main)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD16 (repris). Aucun essai réel dans Claude Code : la protection d'un `/rename` par `session_title` et `{lot}` n'ont jamais été observés, aucune version éprouvée sur le site | `site/reference/limites.md:118` | corrigé (052b56a) : essai de Didier avec Claude Code 2.1.347, titre posé au premier prompt et `/rename` gardé aux prompts suivants ; `{lot}` non observé en réel (aucun enfant d'EPIC sous la main), ce que dit la page des limites, couvert par les tests de la commande et du hook (accord de Didier) |
| RD17. Règle « quel parent est l'EPIC » écrite deux fois (`epicIdOf` du module pur, recodée dans `lotOf` de la CLI) | `plugins/atelier/lib/cli/title.mjs:37`, `plugins/atelier/lib/title.mjs:178` | corrigé (7b2b5ec) : `epicIdOf` exporté et appelé par `lotOf` (accord de Didier) |
| RD18. Aucune trace de l'overfit-checker dans l'en-tête : le plugin installé (0.32.1) précède FEAT-109, `set-reviewed` d'une CLI à jour refuserait | `docs/work-items/FEAT-107-titres-de-session/spec.md:1` | corrigé (023173f) : passage enregistré par `record-review overfit-checker` de la CLI de la branche (accord de Didier) |

- Informations :
  - Fusion 7578e0a : résolutions correctes ; `readStatus` (FEAT-79) passe par `activeState` avec `needsIndex`, équivalent au code de main ; `title` et `autopilot` gardés ; `hook-title` ajouté à `stdinCommands` et à `CLAUDE.md` (ADR 0033).
  - Intégration avec main : `hook-title`, `atelier title` et `readStatus` partagent `activeState` ; avec FEAT-109, une tranche implémentée sans trace donne `build`, d'où `tracedSlice` dans les deux tests rouverts (assertions inchangées).
  - AC-1, AC-2, AC-3 couverts (`title-command.test.mjs`, `title-hook.test.mjs`) ; pas de test pur de `lotOrderOf`, qui assemble `readLotsTable` et `lotCiting`, déjà testés.
  - Le test du hook recopie la construction du plan au lieu de la partager par `helpers.mjs` (tests figés).
  - Le site ne dit pas que le plan de l'EPIC se lit dans la branche courante : un lot inscrit sur une autre branche non fusionnée ne s'affiche pas (rare, FEAT-108 écrit dans l'arbre courant).
  - La spec et `decisions.md` citent l'ADR 0025, remplacé par l'ADR 0041 (même règle de l'arbre courant).
  - Restes des revues de la tranche 4 : en-tête de `title-hook.test.mjs` (« outside a Project session »), noms de tests « une seule fois par session » (`title-hook.test.mjs:301`, `title.test.mjs:337`), commentaire « warns once » de `lib/cli/title-hook.mjs:2`.
  - AC-19 : mesure de `hook-title` avec lot et mesure Windows à refaire pour le bilan.
  - `tests_reviewed_at` absent aussi (même cause que RD18) : sans effet sur `set-reviewed`, à régulariser avant la clôture.
  - Le plugin installé dans l'environnement cloud (0.32.1) est en retard sur main (0.35.0) : script d'installation à revoir hors de ce chantier.

## Revue 2 : tranche 6 : 2026-12-15
- Commit revu : f005329
- Base : c722dfb
- Corrections depuis la revue 1 : 023173f, 7b2b5ec, 052b56a

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Informations :
  - RD16, RD17 et RD18 vérifiés : `epicIdOf` seule règle du parent EPIC (frontières de l'ADR 0026 respectées), trace `overfit_checked_at` lue par la CLI de la branche, version éprouvée et `{lot}` non observé écrits dans les limites.
  - Le site dit le titre de `/rename` « gardé aux prompts suivants », l'essai l'a observé au prompt suivant : c'est le fonctionnement prévu (`session_title` relu à chaque prompt).
  - `tests_reviewed_at` et `spec_reviewed_at` toujours absents de l'en-tête : à régulariser avant la clôture.

## Revue 1 : chantier : 2026-12-15
- Commit revu : 1ddadac
- Base : ebdc3ce (origin/main)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| RB1. Le helper `commandTitle` lance le binaire pour `atelier title`, contre l'ADR 0033 | `plugins/atelier/test/title-hook.test.mjs:60` | test ajouté (470b0a9) : tests rouverts, helper passé à `atelierWithEnv`, assertions inchangées, relus par test-reviewer (accord de Didier) |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD19. La description de `hooks.json` ne cite pas le titre de session | `plugins/atelier/hooks/hooks.json:2` | corrigé (7494bbf) (accord de Didier) |
| RD20. Commentaire « warns once » faux : l'avertissement revient à chaque épisode d'erreur | `plugins/atelier/lib/cli/title-hook.mjs:2` | corrigé (7494bbf) (accord de Didier) |
| RD21. Normalisation des espaces écrite deux fois : un écart ferait prendre le titre d'atelier pour un `/rename` | `plugins/atelier/lib/title.mjs:504` | corrigé (7494bbf) : `renderTitle` rend `normalizeTitle(…)` (accord de Didier) |
| RD22. La règle pure `isOff` vit dans `lib/cli/` | `plugins/atelier/lib/cli/title.mjs:253` | corrigé (7494bbf) : déplacée dans `lib/title.mjs`, test pur ajouté (470b0a9) (accord de Didier) |
| RD23. En-tête et noms de tests périmés (« outside a Project session », « une seule fois par session ») | `plugins/atelier/test/title-hook.test.mjs:10`, `plugins/atelier/test/title.test.mjs:337` | test ajouté (470b0a9) : en-tête et noms alignés sur AC-14 amendé, assertions inchangées (accord de Didier) |
| RD24. L'ADR proposé 0031 tranche aussi la langue des valeurs, renvoyée à FEAT-63 par la spec | `docs/work-items/FEAT-107-titres-de-session/adr/0031-placeholders-du-titre-contrat-stable.md:16` | corrigé (e7ef215) : la langue des valeurs est laissée à FEAT-63 (accord de Didier) |
| RD25. AC-19 : la mesure indicative sous Windows n'est pas faite | `docs/work-items/FEAT-107-titres-de-session/spec.md` | corrigé (5edb8c8) : mesure de Didier sous Windows, Node 22.23.1, médiane de 10 : 219 ms (budget 300 ms), notée dans `decisions.md` pour le bilan (accord de Didier) |

- Informations :
  - Couverture : AC-1 à AC-17 par des tests cités et verts ; AC-18 relu, site construit ; AC-19 tenu sous Linux.
  - Mesure d'AC-19 par le reviewer (clone jetable, Linux 4 cœurs, Node 22.23.5, médiane de 10 après une chauffe) : 121 ms hors Projet, 145 ms en session de Projet, 141 ms avec un EPIC actif, 71 ms dans un dépôt sans atelier.
  - Traces de relecture : la CLI n'exige `spec_reviewed_at` que pour signer et `tests_reviewed_at` que pour figer ; ni l'une ni l'autre n'est rattrapable pour une étape passée, ni requise (ADR 0035). La réouverture de RB1 a posé `tests_reviewed_at`.
  - Clôture : ADR proposés 0031 et 0032 à accepter ou rejeter par `/atelier:adr` (spec-critic en mode ADR pose `adrs_reviewed`), bilan avec sa section « Suites ».
  - Le retour sur `feat/FEAT-107-titres-de-session` (1ddadac) n'est pas journalisé dans `decisions.md`.
  - Un pointeur avec avertissement rend le hook muet alors que `atelier title` affiche le titre (OD14, accepté).
  - Le message de format invalide renvoie à `/plugin configure atelier`, absent d'Orca ; l'exemple de `{lot}` du tableau du site est `6`, celui des rendus `L3`.
  - Redondances de tests sans action : double `import` de `title.test.mjs`, test « declaration » qui double FEAT-44 AC-8, `hookTitle` qui recopie `hookIn` ; `title.test.mjs` approche 400 lignes.

## Revue 2 : chantier : 2026-12-15
- Commit revu : ee3e070
- Base : ebdc3ce (origin/main)
- Corrections depuis la revue 1 : 470b0a9, 7494bbf, e7ef215

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Informations :
  - RB1, RD19 à RD24 vérifiés : `commandTitle` dans le processus (ADR 0033), réouverture, relecture par test-reviewer et regel tracés ; une seule règle des espaces ; `isOff` dans le module pur (ADR 0026) ; ADR 0031 resserré sur les noms. RD25 (mesure Windows) non jugé, en attente.
  - Faute d'accord dans le nom du test pur de `isOff` (« quelle que soit la casse et les espaces ») : à corriger à une prochaine réouverture.
  - `title.test.mjs` à 391 lignes : le prochain ajout le scindera.
