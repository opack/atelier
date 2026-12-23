# Revue : FEAT-125 Réserver identifiants et numéros d'ADR par une branche registre

## Revue 1 : tranche 1 : 2026-12-22
- Commit revu : 020a63e7e86d34bf13f2dee57a8141b634cb88a9
- Base : origin/main (base de fusion 360617cefc5f0758ebbba693a00f4f8348051f13)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD1. `PUSH_LIMIT_MS` importé depuis `commit-docs` : cycle annoncé le jour où `commit-docs` déclenchera le rattrapage | `plugins/atelier/lib/cli/registry.mjs:14` | corrigé (2364df1) |
| RD2. `CLAUDE.md` ne cite pas les noms du registre dans `FIXED_NAMES`, ni que `atelier` et `reserve` échappent au balayage | `CLAUDE.md` | corrigé (2d84a8a), requalifié en décision (modification de `CLAUDE.md`), choix de l'utilisateur |
| RD3. Assertion `/titre/i` des tests de l'AC-16 satisfaite par la ligne d'usage | `plugins/atelier/test/registry-reserve.test.mjs` | exception acceptée (Opack : l'AC-16 ne porte pas sur le message ; code 1, aucun accès au remote, aucun commit ni écriture sont vérifiés ; voir `decisions.md`) |
| RD4. Titre avec tabulation accepté, alors que le fichier des numéros en attente est `<ID>\t<titre>` | `plugins/atelier/lib/registry.mjs:24` | corrigé (16640d4), reporté de la tranche 2 : ligne coupée à la première tabulation, test sur un titre tabulé (choix d'Opack, `plan.md`) |

- Informations :
  - `update-ref` de la ref de suivi après un push réussi n'est pas contrôlé (`lib/cli/registry.mjs:93`).
  - Le `try/catch` large de `reserveNumber` transforme une erreur de programmation en code 3, message affiché.
  - Le type `ADR` et la clé du compteur dérivent de `FIXED_NAMES.adr` (nom de dossier) : un commentaire l'éclairerait.
  - Apostrophes droites et typographiques mêlées dans les messages du module.
  - Un compteur au-delà de `Number.MAX_SAFE_INTEGER` reçoit le message de format, légèrement trompeur.
  - `numberRegistryCallLimit` sans test pur, couvert de bout en bout par l'AC-5 en tranche 2.
  - `lib/pointer.mjs` à 399 lignes.
  - `npm run measure:tests` non lancé avant la revue ; les tests du registre durent environ 2 s.
  - Écarts transitoires de la tranche 2 confirmés et consignés.
- Bilan de la revue : aucun bloquant ; deux corrections, une exception acceptée, un report à la tranche 2.

## Revue 2 : tranche 1 : 2026-12-22
- Commit revu : a7b6edf7799ffb7dff81f6d4822ff37798dc1959
- Base : origin/main (base de fusion 360617cefc5f0758ebbba693a00f4f8348051f13) ; diff relu : 020a63e..a7b6edf
- Corrections depuis la revue 1 : 2364df1 (RD1), 2d84a8a (RD2)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Informations :
  - RD1 et RD2 vérifiés : `PUSH_LIMIT_MS` défini une seule fois dans `lib/cli/common.mjs`, plus aucun import depuis `commit-docs` ; la phrase de `CLAUDE.md` correspond à `FIXED_NAMES`, `CLOSED_LIST` et `UNSCANNED_NAMES`.
  - `npm test` : 2712 réussis, 3 ignorés, 0 échec ; `check-commits` sans remarque ; aucune taille de fichier signalée.
- Bilan de la revue : corrections conformes, aucun point nouveau.

## Revue 1 : tranche 2 : 2026-12-22
- Commit revu : f2edf1cd3385a85e310d41c1b7fe1642f427ca06
- Base : 29df10d225fdb8c4c881b1f4500e414ba5ffef5d (slice_base)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| RB1. Sans aucun remote, `reserve` ignore les numéros en attente, contrairement à l'ADR 0055 | `plugins/atelier/lib/cli/registry.mjs:194` | spec amendée (AC-10 et § Hors ligne alignés sur l'ADR 0055, accord d'Opack), tests ajoutés (89e596a), corrigé (d700887) |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD5. Échec d'écriture du fichier des numéros en attente : le `rmSync` du `catch` peut faire planter la commande | `plugins/atelier/lib/cli/registry.mjs:152` | corrigé (d700887), test ajouté (89e596a) |

- Informations :
  - RD4 (reporté de la tranche 1) réglé : `PENDING_LINE` coupe à la première tabulation, tests pur et de bout en bout.
  - Budget de 30 s par défaut vérifié par la constante et le paramètre par défaut seulement.
  - `commandNextId` appelle `nextWorkItemId` pour son seul message de type inconnu : indirect.
  - `highestKnownNumber` fait un détour pour lire un compteur.
  - Si `fetchRegistry` lève après des refus, le plancher du dernier candidat refusé est perdu (très improbable).
  - `PENDING_LINE` accepte `ADR 0000`.
  - Apostrophes droites et typographiques mêlées dans un même message.
  - `reason` de `--json` encore textuel hors `no-remote` : codes stables en tranche 3 (OD4).
  - test-reviewer a relevé que la spec contredisait l'ADR 0055 sur le cas sans remote, d'où l'amendement de RB1.
- Bilan de la revue : un bloquant, traité par amendement de la spec et correction ; une correction directe.

## Revue 2 : tranche 2 : 2026-12-22
- Commit revu : 561d887a6d60a836c98a012baa60b0c144f114fe
- Base : 29df10d225fdb8c4c881b1f4500e414ba5ffef5d (slice_base) ; diff relu : f2edf1c..561d887
- Corrections depuis la revue 1 : 89e596a (tests RB1, RD5), d700887 (RB1, RD5)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Informations :
  - RB1 réglé : spec amendée selon l'ADR 0055, chemin sans remote par `nextUnreservedId`, quatre tests AC-10. RD5 réglé : nettoyage muet, test d'échec d'écriture.
  - Le test de RD5 porte l'étiquette AC-26, rattachement un peu large (échec d'écriture d'un fichier lisible).
  - `defaultBranchRemote` appelé deux fois sans remote : un `git` de plus.
  - `npm test` : 2734 réussis, 3 ignorés, 0 échec ; `check-commits` sans remarque ; aucune alerte de taille.
- Bilan de la revue : corrections conformes, aucun point nouveau.

## Revue 1 : tranche 3 : 2026-12-22
- Commit revu : f96c6c50781885a6d8b1f0ebc226477c4598aa6f
- Base : a8f1b739966b95873ea3bf6a963230343d6c548b (slice_base)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD6. Enchaînement du rattrapage tenu dans le module CLI au lieu du module pur | `plugins/atelier/lib/cli/registry.mjs:104` | test ajouté (1f2a79a, e20d422), corrigé (aab5a69) |
| RD7. `atelier reserve FEAT --sync` (ou `--drop`) réserve un numéro au titre « --sync » | `plugins/atelier/lib/cli/registry-command.mjs:27` | test ajouté (1f2a79a), corrigé (aab5a69) : option A, accord d'Opack |

- Informations :
  - `push-failed` habille aussi une erreur git locale de préparation (cohérent avec le §5 de la spec, consigné) ; une erreur de programmation dans `reachRegistry` aussi (hérité de la tranche 1).
  - `--drop` ignore `--json` : conforme à la spec, consigné.
  - Rattrapage dans l'ordre du fichier : un fichier non croissant dans un compteur (édition à la main, `--check` en tranche 4) peut classer « sous le compteur » un numéro libre ; traité pour le cas sans push par D1, à garder en tête pour `--check`.
  - Fichier des numéros en attente devenu illisible entre les deux lectures : les rattrapés y restent sans message (cas extrême).
  - `test/helpers-registry.mjs` : deux imports de `node:fs` (maintien du gel) ; `withRefusingRemote` importé sans usage dans `registry-catch-up.test.mjs` ; utilitaires copiés dans `registry-catch-up-push.test.mjs` : consigné, nettoyage à une réouverture motivée.
  - `registry-catch-up.test.mjs` à 392 lignes : les ajouts de la tranche 4 iront dans d'autres fichiers.
  - Messages de `--drop` : point final présent dans un cas, absent dans l'autre.
  - `npm run measure:tests` : registry-offline 5,4 s (le plus lent), registry-catch-up 2,3 s ; suite en série 254 s.
  - RD6 a fait relever D1 (sans push, faux « sous le compteur ») au rédacteur des tests, décidé par Opack (option A), et OD7 (collision avec une réservation du même passage) à l'overfit-checker, traité par un test.
- Bilan de la revue : deux points, une correction directe (RD6) et une décision (RD7), corrigés avec leurs tests.

## Revue 2 : tranche 3 : 2026-12-22
- Commit revu : 9621ddd2b149395bd7cb3e1dba70dfcb23c8d089
- Base : a8f1b739966b95873ea3bf6a963230343d6c548b (slice_base) ; diff relu : f96c6c5..9621ddd
- Corrections depuis la revue 1 : 1f2a79a, e20d422 (tests RD6, RD7, D1, OD7), aab5a69 (RD6, RD7)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD8. Plan non mis à jour pour les deux fichiers de tests nouveaux | `docs/work-items/FEAT-125-registre-identifiants/plan.md:17` | corrigé (bebd6f2) |
| RD9. `registry-usage.test.mjs` créé pour 36 lignes alors que les erreurs d'usage de `reserve` vivent dans `registry-reserve.test.mjs` | `plugins/atelier/test/registry-usage.test.mjs:1` | exception acceptée (Opack : rangement seul, regroupement à une réouverture motivée par autre chose ; consigné dans decisions.md) |

- Informations :
  - RD6, D1, OD7 et RD7 réglés : fonctions pures, filtre sans push sur les compteurs lus, auteur et date lus sur le commit construit, options après le type refusées en code 1.
  - Sur un push en échec, les collisions enrichies par `git show` sont calculées puis ignorées : un `git` de trop dans un cas rare.
  - Tests de RD7 étiquetés AC-26 : rattachement un peu large, consigné.
  - Gel respecté ; `review-measures` sans alerte ; `npm test` : 2778 réussis, 3 ignorés, 0 échec.
- Bilan de la revue : corrections conformes ; une correction de forme, une exception acceptée.

## Revue 1 : tranche 4 : 2026-12-23
- Commit revu : 1b4e427351cfe61835b75926ec6bf1752c01f8fd
- Base : abbf1c51593a2557502b1bd00dd8672653a5b86a (slice_base)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| RB2. `--check` refusé `beyond-next-id` lit en silence un fichier des numéros en attente illisible (ADR 0037) | `plugins/atelier/lib/cli/registry-check.mjs:47` | corrigé (cbb1bc1), test ajouté (6b2736a) |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD10. `reserve --check <ID> --sync` (ou `--drop`, `--check`) prend l'option pour le titre | `plugins/atelier/lib/cli/registry-command.mjs:72` | corrigé (cbb1bc1), test ajouté (6b2736a) |
| RD11. `workItemFolders` lit les dossiers de toutes les branches au lieu de l'index des chantiers que nomme la spec | `plugins/atelier/lib/cli/identifiers.mjs:151` | corrigé (a4c9f78) : écart consigné dans decisions.md (Opack) |
| RD12. Repli sans registre lisible : l'ADR 0055 demande-t-il les dossiers des branches connues ? | `plugins/atelier/lib/cli/registry.mjs:218` | corrigé (a4c9f78) : lecture de l'ADR consignée dans decisions.md (Opack) |

- Informations :
  - Trois copies de `setHistory` dans les tests (deux gelées) ; consigné.
  - Les nouvelles fonctions pures ne sont testées que de bout en bout.
  - `numberRegistryRootCounters` recopie l'expression des identifiants de `highestWorkItemNumber`.
  - Sujet du commit racine écrit en dur, en français : à suivre la langue du projet quand elle sera réglable (ADR 0009).
  - `readRegistry` refait le choix du remote de `reachRegistry`.
  - Limites consignées à effet faible : ref de suivi périmée lue hors ligne, 5000 sujets à l'amorçage, refs de suivi sans `--prune`.
  - `lib/registry.mjs` à 300 lignes : à surveiller en tranche 5.
  - Gel respecté, déplacement de `registry-pending.mjs` à l'identique ; `npm test` : 2821 réussis, 0 échec.
- Bilan de la revue : un bloquant et une correction directe corrigés avec leurs tests, deux décisions consignées.

## Revue 2 : tranche 4 : 2026-12-23
- Commit revu : bb36c2bf1fdf03ac0c0284c4f1482f05f40a3acd
- Base : abbf1c51593a2557502b1bd00dd8672653a5b86a (slice_base) ; diff relu : 1b4e427..bb36c2b
- Corrections depuis la revue 1 : a4c9f78 (journal : RB2, RD10, RD11, RD12), 6b2736a (tests RB2, RD10), cbb1bc1 (RB2, RD10)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD13. `decisions.md` garde comme limite non traitée le défaut corrigé par RD10 | `docs/work-items/FEAT-125-registre-identifiants/decisions.md:211` | corrigé (1edca5a) |

- Informations :
  - RB2 et RD10 corrigés sans régression ; RD11 et RD12 consignés conformément à `review.md`.
  - Gel respecté (`tests_commit` 6b2736a) ; `review-measures` sans alerte ; `check-commits` code 0 ; `npm test` : 2824 réussis, 3 ignorés, 0 échec.
  - Le test de RB2 accepte `garbage` ou `ligne 1` pour l'élément fautif : un peu lâche, suffisant.
- Bilan de la revue : corrections conformes, une correction de forme.

## Revue 1 : tranche 5 : 2026-12-23
- Commit revu : 38f8beec7cbb7bb405b25a1c216f740b18d4b246
- Base : 7e03235adb5639f876a8d3a0e8464942bdf5b6b0 (slice_base)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD14. `plan.md` ne liste pas `registry-catch-up-same-id` parmi les tests nouveaux, et compte à tort les tests d'`adr new` parmi les adaptés | `docs/work-items/FEAT-125-registre-identifiants/plan.md:17` | corrigé (722be9a) |
| RD15. Commentaire « Every refusal comes before the reservation » contredit par le refus « fichier déjà existant » | `plugins/atelier/lib/cli/adr.mjs:45` | corrigé (4f50d79) |

- Informations :
  - Tests d'autres chantiers retirés (FEAT-47 AC-17, FEAT-52 AC-13, moitié `reserves-id` de `companion-roots`) sur la réouverture U10 ; tests AC-20 « autre titre » changés en collisions AC-27 sur U13 ; test AC-20 « même titre » déplacé à l'identique (vérifié ligne à ligne).
  - `registry-adr.test.mjs` étiquette AC-16 des refus que l'AC-16 ne nomme pas (slug invalide, chantier clos) : consigné, protège l'ordre « valider puis réserver ».
  - `lib/cli/adr.mjs` importe `reportOnErrorOutput` d'un autre module de commande : sans cycle ; à déplacer dans `lib/cli/registry.mjs` si un troisième appelant apparaît.
  - `classifyPendingNumber` lèverait une `TypeError` sans titre sur un identifiant égal : le seul appelant le fournit.
  - Comparaison des titres juste de bout en bout (rognés à l'écriture, ` · ` gardé à la lecture, même titre noté au timeout).
  - Un clone resté sur une version antérieure du plugin numérote ses ADR d'après les sources : à dire dans l'annonce de rupture (tranche 6).
  - Prévu en tranche 6 : mentions de `reserves-id` (skills/new, site), codes 3 et 5 d'`adr new` dans la recette ADR.
  - `npm test` : 2838 réussis, 3 ignorés, 0 échec ; `check-commits` code 0 ; gel respecté.
- Bilan de la revue : aucun bloquant, deux corrections de forme.

## Revue 1 : tranche 6 : 2026-12-23
- Commit revu : 28bfe29c0a26826b65611d455afd138268bc81cf
- Base : 722907c08ea850140d2ecdea4a533868863f969d (slice_base)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD16. Renvois internes faux dans la skill `new` après la renumérotation des étapes (étape 7 au lieu de 8, « ci-dessous » au lieu de « ci-dessus ») | `plugins/atelier/skills/new/SKILL.md:44` | corrigé (f7e7175) |
| RD17. Cas « aucun remote » mal décrit : code 0 dit « réservé », code 3 de `--check` dit « noté » alors que rien ne l'est | `plugins/atelier/skills/new/SKILL.md:51` | corrigé (f7e7175) |

- Informations :
  - La skill `adr` ne dit rien sans aucun remote, alors que l'ADR 0055 demande de signaler l'absence ou l'échec de la récupération : lecture héritée de l'ADR 0047, pas une régression de la tranche.
  - `site/fondations/chantier.md`, § Travailler hors ligne : la liste des cas de réservation impossible omet « cinq refus » (cité plus haut sur la page).
  - Skill `new` l.150 : « numéro déjà réservé au registre par `atelier adr new` », inexact après un code 3, sans conséquence.
  - Skill `new` l.54 : le code 1 couvre aussi d'autres causes que l'usage (configuration absente).
  - Garde `adrRecipeProblems` textuelle ; `(?!-docs)` laisse passer un « commit-docs … seul » : limite consignée.
  - Tests de FIX-118 réécrits sur U15, étiquettes gardées, test `[FEAT-125 AC-13]` ajouté ; aucun test d'une tranche précédente de FEAT-125 touché.
  - Version 0.40.0 et rupture annoncée (« Mise à jour vers 0.40 », titre en dur).
  - Plus aucune mention de `reserves-id`, `propose ADR NNNN` ni de réservation par le push du brouillon, hors l'annonce de rupture.
  - `npm test` : 2839 réussis, 3 ignorés, 0 échec ; `check-commits` code 0.
- Bilan de la revue : aucun bloquant, deux corrections de texte.

## Revue 1 : chantier : 2026-12-23
- Commit revu : 888372399c6a7c9710a2178923ab4dff74b17b9d
- Base : origin/main (base de fusion 360617cefc5f0758ebbba693a00f4f8348051f13)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| RB3. Version 0.40.0 déjà prise par main (FEAT-126) : la livraison ne changerait pas de numéro, les clones en 0.40.0 ne recevraient jamais le registre | `plugins/atelier/.claude-plugin/plugin.json:3` | corrigé (0382f45) |
| RB4. Skill `adr` : « sans remote, ne dis rien » contredit l'ADR 0055 (absence de remote signalée à l'acceptation, sans bloquer) | `plugins/atelier/skills/adr/SKILL.md:38` | corrigé (0382f45) |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD18. La page Configuration ne cite que `next-id` parmi les commandes de numérotation qui refusent un `commitFormat` invalide | `site/reference/configuration.md:199` | corrigé (f682a7b) |

- Informations :
  - AC-1 à AC-27 tenus ensemble : chaque AC a un test étiqueté, sauf AC-12 et AC-14 (revue) ; AC-9 et AC-15 relus.
  - Cohérence entre tranches : un seul `reserveNumber`, un seul calcul du prochain numéro visible, codes de `reason` identiques entre code, journal et site ; `lib/registry-catch-up.mjs` prévu au-delà de 400 lignes sans objet (`lib/registry.mjs` à 301).
  - Après fusion de main, l'ADR 0052 (`--no-prune`) s'applique : `fetchBranches` élague les refs distantes avec `fetch.prune` ; sans danger, alignement en suite.
  - ADR 0047 dans `superseded/`, 0053 et 0054 (FEAT-124) dans `rejected/`.
  - En-tête du `decisions.md` du chantier recopié de l'ancien template : sans effet.
  - À dire au bilan : poser chez GitHub la protection de la branche `atelier` (force push et suppression), qu'atelier ne pose pas.
  - Suites proposées pour le bilan : REF des utilitaires de test du registre (`setHistory`, `OTHER`, `advanceRegistry` et autres en double, imports inutiles, `registry-usage` à regrouper) ; REF de la CLI du registre (`reportOnErrorOutput`, ponctuation des messages de `--drop`, garde sur `title`, choix du remote de `readRegistry`, expression des identifiants recopiée) ; REF de la lecture des branches (factoriser, `--no-prune`) ; sujet du commit racine à faire suivre la langue du projet (ADR 0009).
  - `npm test` : 2839 réussis, 0 échec ; `check-commits` code 0 ; `review-measures` sans alerte.
- Bilan de la revue : deux bloquants et une correction de texte, corrigés ; la correction de RB3 fusionne main (8 chantiers, conflits résolus) et passe en 0.41.0.

## Revue 2 : chantier : 2026-12-23
- Commit revu : 591b2130d108310b11185a3ebc816e0f74ed97e3
- Base : origin/main ; diff relu : 8883723..591b213
- Corrections depuis la revue 1 : f682a7b (RD18), 0382f45 (RB3 : fusion de origin/main, 0.41.0 ; RB4), 591b213 (journal)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| RB5. Gras hors des emplacements admis par l'ADR 0049 sur trois pages du site, dont un retrait de TEC-71 perdu à la fusion | `site/fondations/chantier.md:11` | corrigé (98e6358) |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Informations :
  - Résolution de la fusion 0382f45 relue conflit par conflit (`--remerge-diff`) : 0.41.0 ; `followUpClosingId` (FIX-130) gardé, `reservesIdentifier` retiré sans appelant ; pages du site dans la formulation de main là où FEAT-125 n'avait rien changé ; seule perte : RB5.
  - Fichiers modifiés des deux côtés et fusionnés sans conflit : apports de main et de FEAT-125 gardés.
  - EPIC-131 n'a réécrit ni `skills/new` ni `skills/plan` ; l'autopilot de FEAT-126 n'est pas touché par la nouvelle recette.
  - Plus aucune mention de `reserves-id`, `reservesIdentifier` ni de réservation par push, hors l'annonce de rupture et le test du retrait.
  - RB3, RB4 et RD18 réglés ; `npm test` : 2926 réussis, 3 ignorés, 0 échec ; `check-commits` code 0.
- Bilan de la revue : un bloquant de style, corrigé sans troisième revue (choix d'Opack).

## Revue 3 : chantier : 2026-12-23
- Commit revu : 5e5ef008e7c97f2b21f4d8ab820bb9e34af7f456
- Base : origin/main ; diff relu : b7497b0..5e5ef00 (revue enregistrée devenue obsolète)
- Changements relus : 7745827 (branche `atelier` dans « Initialiser un projet »), 8337d0a (page « Mises à jour »), 5e5ef00 (journal)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD19. La page « Mises à jour » s'insère dans le parcours d'installation : le « suivant » de l'installation y mène | `site/.vitepress/config.mjs:78` | corrigé (3f3105f) : page en fin de « Référence », en annexe (choix d'Opack) |
| RD20. Le lien de protection de « Initialiser un projet » vise la section parente | `site/projet/installation.md:60` | corrigé (3f3105f) |
| RD21. L'emplacement des notes de rupture n'est connu d'aucun chantier suivant | `CLAUDE.md` | corrigé (3f3105f) : règle des ruptures de `CLAUDE.md` précisée, ADR 0037 inchangé (choix d'Opack) |

- Informations :
  - Paragraphe d'installation conforme à la spec (AC-14) et à `fondations/chantier.md` ; note 0.41 déplacée mot pour mot ; ADR 0037 et 0049 respectés.
  - Ancres vérifiées dans le site construit ; plus aucune référence à l'ancienne ancre ; `check-commits` code 0 ; `review-measures` sans alerte.
- Relance sur 5e5ef00..ef1e0ca : corrections justes, aucun point ; liens, ancres et build vérifiés.
- Bilan de la revue : aucun bloquant, trois points corrigés selon les choix d'Opack.
