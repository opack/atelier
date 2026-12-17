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
| RD4. Le champ `local` mélange deux notions ; `localBehind` sur les versions, pas les pointes | plugins/atelier/lib/pointer-official.mjs:77 | corrigé (7237b44), reporté de la tranche 2 |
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

## Revue 1 : tranche 2 : 2026-12-14
- Commit revu : fea623d
- Base : 60fb8db (slice_base)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD7. Refus « fusionne r/b dans b » à tort quand le dossier de X est supprimé sur le disque sans commit ; commentaire d'OD5 faux | plugins/atelier/lib/pointer.mjs:209 | corrigé (bf526ab), test ajouté (4495078) : option A, décision de l'utilisateur |
| RD8. Refus des refs écartées : règle du remote en prose, `origin` en dur, aucune commande concrète | plugins/atelier/lib/pointer.mjs:202 | corrigé (bf526ab), test ajouté (4495078, 864c35e) : option A, plus `--set-upstream-to` si la branche existe (OD6), décision de l'utilisateur |
| RD9. Entrées de la tranche 2 dans decisions.md sans marqueur `(Claude)` | docs/work-items/FEAT-119-use-bascule-fork-move/decisions.md:100 | corrigé (8553cc6) : `(Claude)` sauf OD4 ; décision de l'utilisateur |

- Informations :
  - RD4 (repris de la tranche 1) réglé : `local` et `localBehind` calculés par `branchFacts` sur les pointes.
  - RD5 (reporté en tranche 3) : les utilitaires de test sont maintenant recopiés dans `pointer-use-guards`, `pointer-use-behind` et `pointer-use-remote` ; à inclure dans le déplacement vers `helpers.mjs`.
  - Appels git inutiles au rattachement sur la branche courante (`branchFacts`, `git worktree list`), à revoir après les tranches 3 et 5.
  - Le refus d'AC-10 peut citer la branche par défaut parmi les branches où X existe, d'où `move` sera refusé (AC-23).
  - Dossier de X supprimé sans remote : refus « introuvable … git fetch » trompeur (tranche 1).
  - Une divergence `a` / `r/a` sur une ancienne branche auto-déclarée bloque `use X` même si la branche officielle est ailleurs (règle de la tranche 1).
  - `discardedRefs`, `holders` et `branchFacts` sans test unitaire direct.
  - `trackAction` exporté mais utilisé seulement dans `pointer.mjs`.
  - Contrôle de surapprentissage des corrections : OD6 (décision de l'utilisateur, option a), OD7 et OD8 (corrections directes) traités dans bf526ab.
- Bilan de la revue : trois décisions, toutes corrigées ; RD4 réglé.

## Revue 2 : tranche 2 : 2026-12-14
- Commit revu : 6f0c970
- Base : 60fb8db (slice_base), diff des corrections fea623d..6f0c970
- Corrections depuis la revue 1 : 8553cc6 (decisions.md), 4495078 et 864c35e (tests), bf526ab (code), d1a7e46 (decisions.md)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Informations :
  - Déplacements de tests vérifiés à l'identique (pointer-use-remote, pointer-use-behind).
  - Utilitaires de test recopiés dans pointer-use-behind et pointer-use-remote : couvert par RD5 (tranche 3).
  - `splitRemoteRef` (plus long remote) et `groupVersions` (remote de la branche) découpent une ref distante selon deux règles, qui ne divergent que pour des remotes imbriqués.
  - Ref d'un remote supprimé : `git branch --track b gone/b` échoue chez git avec une erreur claire (cas marginal).
  - Le refus « absent » atteint par un dossier supprimé sans commit ne cite pas `git restore`.
- Bilan de la revue : les trois corrections de la revue 1 sont faites, sans régression.

## Revue 1 : tranche 3 : 2026-12-15
- Commit revu : 43bc5c4
- Base : 544ed05 (slice_base)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD5 (repris). Utilitaires de test dupliqués entre `pointer-use` et `pointer-use-switch` | plugins/atelier/test/pointer-use-switch.test.mjs:13 | corrigé (d646c5c), reporté de la tranche 1 : copies des tranches 1 et 2 retirées au profit de test/helpers.mjs par une réouverture des tests (option A), décision de l'utilisateur |
| RD10. AC-16 et AC-18 se contredisent quand la branche officielle est la branche par défaut ; le code refuse avec un conseil trompeur | plugins/atelier/lib/pointer.mjs:204 | spec amendée (74f2c32), test ajouté (d646c5c, 77970d5), corrigé (cf28970) : option A, AC-16 l'emporte ; étendu à la branche officielle divergée (OD12), décision de l'utilisateur |
| RD11. Commentaires de `commandUse` muets sur `--here` | plugins/atelier/lib/cli/pointer-use.mjs:1 | corrigé (e9c5dc6) |
| RD12. Mise en forme des fichiers et avertissement « clos » écrits en plusieurs exemplaires dans `decideUse` | plugins/atelier/lib/pointer.mjs:173 | corrigé (e9c5dc6) : `filesShown` et `closedThereWarning` |

- Informations :
  - Branche par défaut indéterminable : le refus d'AC-18 est sauté (déjà noté dans decisions.md).
  - X présent ouvert mais clos dans sa version officielle : avance rapide rendue sans avertissement (même lacune dans le chemin bascule de la tranche 2).
  - En compagnon, `use X --here` écrit un `branch:` vide, et refuse sur la branche par défaut égale à `branch:` : à régler avec AC-27 (tranche 7).
  - `forkFacts ?? { holds: false, behind: false }` masquerait une erreur de contrat de la CLI (impossible aujourd'hui).
  - Quelques appels git évitables (`forkFactsOf` avant un refus, `worktree list` pour un fork).
  - `decideUse` sans test unitaire (antérieur à la tranche).
  - `test/helpers.mjs` approche 400 lignes ; son titre de section cite le chantier au lieu du domaine.
  - Contrôle de surapprentissage de RD10 : OD12 (décision de l'utilisateur), corrigé dans cf28970.
- Bilan de la revue : deux corrections directes faites ; deux décisions corrigées, dont un amendement d'AC-18 ; RD5 réglé.

## Revue 2 : tranche 3 : 2026-12-15
- Commit revu : 495e7be
- Base : 544ed05 (slice_base), diff des corrections 43bc5c4..495e7be
- Corrections depuis la revue 1 : e9c5dc6 (code), 74f2c32 (spec), d646c5c et 77970d5 (tests), cf28970 (code), a16f0d8 (decisions.md)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Informations :
  - `actionsOf` reste recopié dans pointer-use-guards et pointer-use-remote (tranche 2), reste de la duplication de RD5.
  - Tranche 7 : en compagnon, `official` vaut null, donc `--here` refuse sur la branche par défaut même quand `branch:` la nomme ; AC-18 amendé demande l'équivalence avec `use X` : la tranche 7 devra fournir la branche officielle à `decideUse`.
  - Le commentaire de `pointer.mjs:214` ne cite pas le cas sans règle (`official` null) où le refus tient aussi.
  - Variante sans remote du premier test de RD10 : `defaultBranchOf` y vaut null, la variante avec origin couvre la condition.
- Bilan de la revue : les corrections de la revue 1 sont faites, sans régression ; aucun point ouvert.

## Revue 1 : tranche 4 : 2026-12-15
- Commit revu : c25a236
- Base : d590a0b (slice_base)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD13. La trace d'acceptation de l'ADR 0050 dit « acceptée par Claude » (ADR 0013) | docs/work-items/FEAT-119-use-bascule-fork-move/decisions.md | corrigé (fe1bdf6) : précision de l'accord explicite de l'utilisateur ; défaut de la CLI (nom git de la session pris pour l'utilisateur) suivi par FIX-104 ; décision de l'utilisateur |

- Informations :
  - Le commentaire du test figé `pointer-official.test.mjs:8` cite encore « ADR 0048 » : à corriger à la prochaine réouverture.
  - `forkOf` sans test unitaire direct, couvert de bout en bout.
  - `pointer.mjs:73` : ligne de commentaire d'environ 170 caractères.
  - `typeof declared !== 'string'` dans `forkOf` paraît superflu (sans danger).
  - `next-step-fork.test.mjs` : sous-domaine justifié par la limite de 400 lignes de `next-step.test.mjs`.
  - Fork absent du résumé du début de session, choix consigné dans `decisions.md`.
- Bilan de la revue : aucun bloquant ; une décision, corrigée sur décision de l'utilisateur.

## Revue 1 : tranche 5 : 2026-12-15
- Commit revu : cc800a0
- Base : fe1bdf6 (slice_base)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| RB2. `move` change la branche officielle d'un EPIC sans branche d'intégration, contre l'ADR 0050 | plugins/atelier/lib/pointer-move.mjs | spec amendée (9f9421e) : AC-23 ; test ajouté (221d395, fa3034f) ; corrigé (06f2455) ; décision de l'utilisateur |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD14. Logique et messages de `use` recopiés dans `move` | plugins/atelier/lib/cli/pointer-move.mjs | corrigé (209cecc) |
| RD15. Le refus d'un `move` relancé avant son commit n'invite pas à commiter, contre le plan | plugins/atelier/lib/pointer-move.mjs | test ajouté (221d395) ; corrigé (06f2455) : invitation toujours présente (option B) ; décision de l'utilisateur |

- Informations :
  - `move` sans `--json` n'est testé ni pour l'affichage des actions ni pour le message de succès.
  - La cible n'est pas validée par la CLI : un nom invalide ou une option inconnue est rendu dans une action que git refuse ensuite.
  - La phrase « Conséquence : … » de l'entrée de `decisions.md` est écrite en dur en français.
  - Avance rapide : `use --here` vise `official.ref`, `move` vise `officialSource` (écart seulement si `b` et `r/b` portent la même version et `b` est en retard).
  - Une cible locale en retard sur sa distante est basculée sans avertissement ; le push échoue ensuite.
  - Appels git évitables avant certains refus ; `behind` calculé même quand `holds` est vrai.
  - `test/helpers.mjs` : la nouvelle section cite le chantier au lieu du domaine.
- Bilan de la revue : un bloquant (RB2) corrigé après amendement d'AC-23 et tests ajoutés ; une correction directe (RD14) ; une décision (RD15) corrigée sur décision de l'utilisateur. Tests ajoutés en route : TR4 à TR9, OD21.

## Revue 2 : tranche 5 : 2026-12-15
- Commit revu : 43b056f
- Base : fe1bdf6 (slice_base)
- Corrections depuis la revue 1 : 209cecc, 9f9421e, 221d395, fa3034f, 06f2455

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD16. Imports morts et commentaire d'en-tête périmé après le partage RD14 (forme) | plugins/atelier/lib/cli/pointer-move.mjs | corrigé (d8d7f4c) |

- Informations :
  - `move` lit `decisions.md` après l'écriture de la spec depuis 209cecc (choix consigné) ; un échec de lecture du modèle reste bruyant.
  - `move` dépend du domaine `adr` pour le journal de décisions (`appendEntry`, `decisionsLogText`), cohérent avec `renderDecisionsLog`.
  - `lib/pointer.mjs` fait 395 lignes : le prochain ajout devra le scinder.
  - Un EPIC sans branche d'intégration absent de l'arbre déclenche encore des appels git avant son refus.
  - Commentaire d'`ancestryFacts` (« null when there is none ») un peu ambigu.
- Bilan de la revue : RB2, RD14, RD15 confirmés réglés ; une correction de forme (RD16).

## Revue 1 : tranche 6 : 2026-12-16
- Commit revu : a3d03a9
- Base : 1773db8 (slice_base)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD17. Règle d'OD22 (`declaredExists`) calculée côté CLI, commentaires « existe encore » périmés | plugins/atelier/lib/cli/pointer-move.mjs | corrigé (b2b3254) |
| RD18. Refus « n'existe que sur des refs distantes écartées » recopié dans `use` et `move` | plugins/atelier/lib/pointer-move.mjs | corrigé (b2b3254) |
| RD19. `move` réactive sans le dire un chantier clos sur une autre branche (chemin introuvable) | plugins/atelier/lib/pointer-move.mjs | test ajouté (16357b6, 26cbfc7) ; corrigé (8e30090) : avertissement, OD27 compris ; spec amendée (04b1d6f) : AC-25 ; décision de l'utilisateur |

- Informations :
  - Copies de `entriesOfToday`, `refusedMove`, `currentOf` dans les tests figés de la tranche 5 (alignement à leur réouverture).
  - `pointer-move.mjs` : condition `!destination.local && !destination.remoteRef` redondante, inoffensive.
  - `branch:` vide : « aucune branche déclarée » tient lieu de nom de branche dans le titre de l'entrée et la sortie texte.
  - Cible `t` qui porte X clos : bascule rendue puis refus « clos » à la relance (bruyant, sans dégât).
  - `lib/pointer.mjs` fait 393 lignes.
- Bilan de la revue : aucun bloquant ; deux corrections directes (RD17, RD18) ; une décision (RD19) corrigée sur décision de l'utilisateur, avec amendement d'AC-25. Tests ajoutés en route : TR16 à TR18, OD27.

## Revue 2 : tranche 6 : 2026-12-16
- Commit revu : 860935b
- Base : 1773db8 (slice_base)
- Corrections depuis la revue 1 : b2b3254, 16357b6, 26cbfc7, 8e30090, 04b1d6f

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Informations :
  - `isClosedVersion` est assemblé dans la CLI et recopié dans `test/pointer-official.test.mjs` : un changement du prédicat n'est vu que par les tests de bout en bout.
  - Une version close portée par la seule ref distante de la branche courante ne donne pas d'avertissement (AC-25 : « autre branche ») ; l'écart apparaît au push.
  - Le commentaire de retour d'`officialBranch` ne liste pas `closedHolders` (décrit juste en dessous).
- Bilan de la revue : RD17, RD18, RD19 confirmés réglés ; aucun point nouveau.

## Revue 1 : tranche 7 : 2026-12-16
- Commit revu : e2a8a19
- Base : 1a05aa7 (slice_base)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| RB3. En compagnon, `use` et `use --here` agissent alors que `b` et `r/b` ont divergé, contre l'ADR 0050 | plugins/atelier/lib/cli/pointer-use.mjs | test ajouté (58dd917) ; corrigé (7f17474) ; spec amendée (48264e8) : AC-26, §2 ; décision de l'utilisateur |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD20. En compagnon, un identifiant inconnu est refusé avec le conseil « git fetch… dans les branches connues » | plugins/atelier/lib/pointer.mjs | test ajouté (58dd917) ; corrigé (7f17474) |
| RD21. En compagnon, `move` parle d'« en-tête périmé » et oriente vers `/atelier:branches`, indisponible en compagnon | plugins/atelier/lib/pointer-move.mjs | test ajouté (58dd917) ; corrigé (7f17474) ; spec amendée (48264e8) : AC-28, §2 ; décision de l'utilisateur |

- Informations :
  - `lib/pointer.mjs` fait 398 lignes : le prochain ajout devra le scinder (par exemple `pointer-use.mjs` pour `decideUse`).
  - Commentaires de `decideUse` et `companionOfficialBranch` incomplets sur la forme du compagnon (`companion`, `declared`, `localBehind`).
  - En compagnon, `move` relance 2 à 3 appels git en double (`remoteOfBranchFunction`, `remotesOf`), coût négligeable.
  - Imports inutiles de `test/pointer-companion.test.mjs` : retirés à la réouverture (D1).
- Bilan de la revue : un bloquant (RB3) corrigé sur décision de l'utilisateur, avec amendement ; une correction directe (RD20) ; une décision (RD21) corrigée sur décision de l'utilisateur. Tests ajoutés en route : TR29 à TR33.

## Revue 2 : tranche 7 : 2026-12-16
- Commit revu : eb260f6
- Base : 1a05aa7 (slice_base)
- Corrections depuis la revue 1 : 58dd917, 7f17474, 48264e8

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Informations :
  - Commentaire de `readCompanionOfficial` coupé au milieu d'une phrase (forme).
  - Changement voulu : `use X` sur `b` elle-même refuse désormais quand `b` et `r/b` ont divergé (AC-7, OD12 hors compagnon).
- Bilan de la revue : RB3, RD20, RD21 confirmés réglés ; aucun point nouveau.

## Revue 1 : tranche 8 : 2026-12-17
- Commit revu : fe8bf1d
- Base : 2940a03 (slice_base)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| RB4. `/atelier:plan` compte encore sur `atelier use` pour réécrire `branch:` vers la branche d'intégration d'un EPIC | plugins/atelier/skills/plan/SKILL.md | corrigé (5947cca) ; spec amendée (dbf230e) : AC-29, §3 ; décision de l'utilisateur |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD22. `/atelier:close` ne traite pas la sortie `{ id, actions }` de `atelier use --json` | plugins/atelier/skills/close/SKILL.md | corrigé (5947cca) ; spec amendée (dbf230e) : AC-29, §3 ; décision de l'utilisateur |
| RD23. `/atelier:move` peut être lancé par le modèle, alors que son entrée de `decisions.md` ne porte pas `(Claude)` | plugins/atelier/skills/move/SKILL.md | corrigé (5947cca) ; décision de l'utilisateur |
| RD24. `move` commite la spec sans tenir compte de `spec.commit` | plugins/atelier/skills/move/SKILL.md | corrigé (5947cca) |
| RD25. Après le refus « déjà la branche officielle », le §3 de `move` n'a pas de chemins à commiter | plugins/atelier/skills/move/SKILL.md | corrigé (5947cca) |
| RD26. « Avec `--here`, `spec.commit` vaut `no` » est faux dans certains cas | plugins/atelier/skills/use/SKILL.md | corrigé (5947cca) |
| RD27. Les actions git sont lancées « telles quelles », sans échappement shell | plugins/atelier/skills/use/SKILL.md, plugins/atelier/skills/move/SKILL.md | corrigé (5947cca) |
| RD28. `move` §4, cas `default-branch` : la phrase décrit un cas que la CLI interdit | plugins/atelier/skills/move/SKILL.md | corrigé (5947cca) |
| RD29. En compagnon, `move` pousse le compagnon (`branch: t`) avant la branche `t` du projet | plugins/atelier/skills/move/SKILL.md | corrigé (5947cca) ; décision de l'utilisateur |

- Informations :
  - La session cloud est reconnue au nom de branche `claude/...` (`use`) : heuristique de prose qui ne conditionne qu'un message, cohérente avec `new` §3.
  - `move` §1 dit « lance sans `--reason` » alors que la commande porte toujours `--reason '<raison>'` : sans effet, la CLI accepte la valeur vide.
  - `move` ne dit pas comment séparer une raison donnée dans l'argument de la branche cible.
  - `new` §6 mentionne `{ id, actions }` « avec `--json` » alors que `new` lance `atelier use <ID>` sans `--json`.
  - Les templates de spec taisent `move` (« `branch:` rempli par `atelier use` ») : à voir avec le site (tranche 9) ou le bilan.
- Bilan de la revue : un bloquant (RB4) et trois décisions (RD22, RD23, RD29) corrigés sur décision de l'utilisateur, avec amendement d'AC-29 et du §3 ; cinq corrections directes (RD24 à RD28).

## Revue 2 : tranche 8 : 2026-12-17
- Commit revu : 5947cca
- Base : 2940a03 (slice_base)
- Corrections depuis la revue 1 : 5947cca, dbf230e

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD30. `plan` délègue à des sections de `/atelier:move`, que l'agent ne peut plus charger (RB4 et RD23 combinés) | plugins/atelier/skills/plan/SKILL.md | corrigé (cc2a353) ; décision de l'utilisateur |
| RD31. `move` §3 dit que le compagnon « ne doit jamais » nommer une branche non publiée, puis le commite quand même | plugins/atelier/skills/move/SKILL.md | corrigé (cc2a353) |

- Informations :
  - `plan` lance `move` à l'initiative de l'agent, sans marqueur `(Claude)` sur l'entrée de `decisions.md` : justifié par `integration_branch: yes`, choix signé ; ajouté à l'entrée RD23.
  - Sur le refus « déjà la branche officielle » de `move`, aucune sortie `--json` : le contrôle `ask` de `spec.commit` (RD24) n'y joue pas. Suite au bilan.
  - Les arguments de `project.push.args` restent lancés « tels quels », sans consigne de citation (antérieur à la tranche).
  - Le retrait du marqueur `(Claude)` de l'entrée de la tranche 8 suit la validation du commit par l'utilisateur.
- Bilan de la revue : RB4 et RD22 à RD29 confirmés réglés ; deux points nouveaux nés des corrections : RD30 corrigé sur décision de l'utilisateur, RD31 en correction directe.

## Revue 1 : tranche 9 : 2026-12-17
- Commit revu : 085bbde
- Base : c03ef7c (slice_base)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD32. Le site prête à `use` un fast-forward qu'il ne fait jamais | site/fondations/chantier.md, site/reference/commandes.md | corrigé (a30dc31) |
| RD33. Ligne `atelier use` : un avertissement qui n'existe plus, des refus et le fast-forward de `--here` absents | site/reference/commandes.md | corrigé (a30dc31) |
| RD34. Ligne `atelier move` : refus, fast-forward et avertissements incomplets | site/reference/commandes.md | corrigé (a30dc31) |
| RD35. Le fork n'est documenté ni dans le bandeau, ni dans `status --json`, et son texte est mal cité | site/reference/configuration.md, site/reference/commandes.md, site/fondations/chantier.md | corrigé (a30dc31) |
| RD36. « `/atelier:plan` l'utilise » (ligne `/atelier:move`) est inexact | site/reference/commandes.md | corrigé (a30dc31) |
| RD37. Compagnon : l'ordre des pushes et le fast-forward de `move` manquent | site/projet/compagnon.md | corrigé (a30dc31) |
| RD38. Des coûts acceptés par l'ADR 0050 manquent dans les limites | site/reference/limites.md | corrigé (a30dc31) |
| RD39. « la jugera « gardée » : à supprimer à la main » est ambigu | site/reference/limites.md | corrigé (a30dc31) |

- Informations :
  - La skill `use` citait encore l'avertissement « ancienne branche qui existe encore » : retiré (a30dc31).
  - Les templates de spec taisent `move` : reporté au bilan.
  - `site/cycle/conception.md`, la ligne `atelier remote` et `site/cycle/intention.md` : corrigés (a30dc31).
  - La skill `use` n'annonce pas sur le site qu'elle quitte la branche imposée en session cloud, ni que des actions rendues à la relance sont une erreur.
- Bilan de la revue : huit corrections directes (RD32 à RD39), sans bloquant ni décision.

## Revue 2 : tranche 9 : 2026-12-17
- Commit revu : a30dc31
- Base : c03ef7c (slice_base)
- Corrections depuis la revue 1 : a30dc31

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD40. `move` ne refuse pas un `--reason` vide, contrairement à ce que dit la correction de RD34 | site/reference/commandes.md | corrigé (e7e63be) |
| RD41. `chantier.md` : phrase sur `--here` mal placée et fautive (correction de RD32) | site/fondations/chantier.md | corrigé (e7e63be) |

- Informations :
  - `site/cycle/intention.md` disait la spec toujours poussée, y compris sur la branche par défaut : corrigé (e7e63be).
  - `configuration.md` : le fork a sa propre puce, la ligne « Première ligne » ne le cite pas.
  - La ligne `atelier move` ne cite pas le refus « la cible ne porte pas le chantier » (AC-25) ni ceux du compagnon (AC-28), couverts par `limites.md` et `compagnon.md`.
  - Les lecteurs d'`atelier remote` ne citent pas `/atelier:close`.
- Bilan de la revue : RD32 à RD39 confirmés réglés ; deux corrections directes nées des corrections (RD40, RD41).

## Revue 1 : chantier : 2026-12-17
- Commit revu : 114e0e8
- Base : a5896de (merge-base avec origin/main)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD42. À la fusion de `main`, l'import de `parseWorktrees` casse toute la CLI | plugins/atelier/lib/cli/pointer-use.mjs, plugins/atelier/lib/cli/pointer-move.mjs | corrigé (5ec312e) |
| RD43. Le texte de `list --problems` venu de `main` dit « re-rattaché par `/atelier:use` » | plugins/atelier/skills/list/SKILL.md, site/reference/commandes.md | corrigé (5ec312e) |
| RD44. Commentaire de `withoutRemote` devenu faux | plugins/atelier/lib/common.mjs | corrigé (2dfa730) |
| RD45. Deux façons de détecter le mode compagnon | plugins/atelier/lib/cli/pointer-use.mjs, plugins/atelier/lib/cli/pointer-move.mjs | corrigé (2dfa730) |
| RD46. `move` recopie le remède des refs écartées et n'en propose qu'une | plugins/atelier/lib/pointer-move.mjs | corrigé (2dfa730) |
| RD47. La version du plugin n'est pas montée | plugins/atelier/.claude-plugin/plugin.json | corrigé (0af8df0) |
| RD48. Fusionner `origin/main` avant de finaliser la revue du chantier | (branche) | corrigé (5ec312e) ; décision de l'utilisateur |
| RD49. `test/helpers.mjs` passe à 401 lignes à la fusion de `main` | plugins/atelier/test/helpers.mjs | corrigé (1a53316) ; décision de l'utilisateur |

- Informations :
  - Couverture : AC-1 à AC-28, AC-31 et AC-32 par des tests étiquetés ; AC-29 et AC-30 vérifiés à la revue (build du site vert).
  - Aucune régression sur `status`, le bandeau, les hooks, `check-commits`, `branches`, `list`, `overview` ; `list --problems` (venu de `main`) garde sa propre règle d'auto-déclaration, à joindre à la suite « `branches`, `list`, `overview` conscients de `move` ».
  - ADR 0026, 0050, 0009 et 0033 respectés.
  - `mergeRefusal` et `filesShown` exportés sans usage hors de `lib/pointer.mjs` ; `test/helpers-move.mjs` s'appellerait `helpers-pointer-move.mjs` ; `lib/pointer.mjs` à 398 lignes.
  - Écarts mineurs entre la liste de fichiers de `plan.md` et le code (pointer-companion.mjs, cli/remote.mjs, adr.mjs, skills/plan ; next-step-fork.test.mjs).
- Bilan de la revue : aucun bloquant ; fusion de `main` (RD48) et déplacement des helpers (RD49) sur décision de l'utilisateur ; six corrections directes (RD42 à RD47).

## Revue 2 : chantier : 2026-12-17
- Commit revu : 1a53316
- Base : a5896de (merge-base avec origin/main)
- Corrections depuis la revue 1 : 5ec312e, 2dfa730, 0af8df0, 1a53316

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Informations :
  - Les 5 conflits de la fusion sont résolus sans perte de `main` ; le §7 de `skills/plan/SKILL.md` garde la recette `move` (RB4 non réintroduit).
  - RD49 : corps déplacés à l'identique, seules des lignes `import` changent dans les tests.
  - `review-measures` prend pour base le `main` local, en retard sur `origin/main`.
  - `list --problems` (FEAT-89) signalera en « doublon de branche » un chantier déplacé dont l'ancienne branche existe encore : suite au bilan.
- Bilan de la revue : RD42 à RD49 confirmés réglés ; aucun point nouveau.
