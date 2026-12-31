# Revue : FEAT-146 État « Livré » d'un chantier en mode compagnon

<!-- Écrit par /atelier:review : une section par revue (passage du reviewer), la plus récente en dernier.
Portée : « tranche N » (diff de la tranche), « chantier » (revue transversale après la dernière tranche, et revue d'un chantier à tranche unique : `## Revue 1 : chantier : …`) ou « ensemble » (revue d'ensemble d'un EPIC à branche d'intégration) ; `atelier set-reviewed` exige une section de la portée en cours et refuse un titre `## Revue …` sans portée lisible. Commit revu : le `head` d'`atelier status --json`. Les revues d'une même portée sont numérotées (`## Revue 1 : tranche 1 : …`, `## Revue 2 : tranche 1 : …`) ; une revue 2 ou suivante (relance) ajoute sous la base une ligne `- Corrections depuis la revue <n> : <commits>`.
Points : RB1, RB2… (bloquants) et RD1, RD2… (à discuter), numérotés en continu sur tout le chantier ; prochains numéros par `atelier review-ids`. Cellule « Point » : `RB2. Intitulé` ; un point encore ouvert repris dans une revue suivante : `RB2 (repris). Intitulé` ; un point qui change de gravité : `RB4 (ex-RD3). Intitulé`. Aucun point : `Aucun`.
Traitement d'un point, la cellule commence par l'un de ces mots-clés : corrigé (commit), test ajouté, spec amendée, exception acceptée (par qui, pourquoi), écarté (pourquoi), reporté (autre chantier, suite `Fn` de la section « Suites » du bilan, ou `reporté (tranche N)`), requalifié (`requalifié (RB4)`), sans objet. Un traitement que l'IA décide en supervision minimal porte `Claude` en tête de parenthèse : `écarté (Claude, pourquoi)`, `exception acceptée (Claude, pourquoi)`, `reporté (Claude, tranche N, pourquoi)` (la tranche juste après `Claude` ; hors report à une tranche, aucune « tranche N » dans le motif). Une cellule vide ou sans mot-clé laisse le point ouvert : `atelier set-reviewed` et `atelier close-check` refusent alors.
Informations : remarques du relecteur sans rien à trancher, sans identifiant ; elles s'écrivent en texte libre sous les tableaux, jamais dans un tableau.
Validation : à la validation d'une portée, sa dernière revue reçoit `- Validée par : IA (<raison>)` ou `- Validée par : utilisateur (<raison>)`, la raison étant le `validationReason` d'`atelier review-ids --json`. -->

## Revue 1 : tranche 1 : 2026-12-28
- Commit revu : 1c454a98bafde6c58b48251dc179e420db17b86a
- Base : 43cfdd2dad49a93765f2000263c5e56ef2749f62 (origin/main)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Informations :
  - `record-delivery` avec un identifiant répété écrit la même date et affiche deux fois le chemin : un second `commit-docs` dirait « Rien à commiter ». À prévoir dans la skill (tranche 5).
  - Les refus d'usage (sans argument, identifiant mal formé) n'ont pas de test ; essayés à la main par le relecteur.
  - `site/reference/configuration.md` n'a pas encore les deux champs : prévu en tranche 5.
- Bilan de la revue : AC-5 à AC-8 couverts, aucun point.
- Validée par : IA (supervision light et aucun point n’attend l’utilisateur)

## Revue 1 : tranche 2 : 2026-12-29
- Commit revu : 99aa683d6c2743d83f6be7369f34743abb52719a
- Base : 1c454a98bafde6c58b48251dc179e420db17b86a

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Informations :
  - `site/reference/commandes.md` dit encore `schemaVersion` 3, `delivered` « jamais en compagnon », et ne cite pas la clé `delivery` : à reprendre en tranche 6, avec la ligne 3 vers 4 de `mises-a-jour.md`.
  - `TEXTS.causes` réunit les causes de blocage et celles d'une livraison non vérifiable : un code commun aux deux s'y écraserait sans signal (tranche 5).
  - La boucle de `write-guard-delivery.test.mjs` ne porte plus qu'un champ : sans effet.
  - D'ici la tranche 3, tout chantier clos à livrer d'un compagnon s'affiche « Clos », avec `delivery: null` : voulu.
- Bilan de la revue : AC-1, AC-5, AC-8 et AC-10 couverts, aucun point.
- Validée par : IA (supervision light et aucun point n’attend l’utilisateur)

## Revue 1 : tranche 3 : 2026-12-30
- Commit revu : db999eeaeb622200d4065d9c656feba308b52f1d
- Base : 99aa683d6c2743d83f6be7369f34743abb52719a

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD1. L'échéance de 10 s ne borne pas le calcul en mémoire : 11 à 25 s à partir de 100 000 commits et 150 chantiers pas enregistrés | `lib/delivery.mjs:102`, `lib/cli/delivery.mjs:162` | exception acceptée (par Opack : volume loin de l'usage connu, aucun résultat faux ; limite à écrire sur le site en tranche 6) |

- Informations :
  - Clone partiel (`--filter=blob:none`) : git y récupère seul un commit absent dès `cat-file`, hors de `remoteEnv` ; à garder en tête en tranche 4.
  - `delivery-proof.test.mjs` fait 400 lignes : les tests de la tranche 4 iront dans un fichier de sous-domaine.
  - `fullRefOf` (`cli/overview.mjs`) répète une expression de `referenceFromRefs` (`cli/problems.mjs`) : sans effet.
  - Un commit revu qui ne change aucun fichier du client est « prouvé » : conforme à la règle.
  - Ni Windows ni git 2.39 n'ont été essayés.
- Bilan de la revue : AC-2, AC-4, AC-13 et AC-15 couverts ; AC-3 pour les commits présents, le reste en tranche 4.
- Validée par : utilisateur (supervision light, mais 1 point(s) attendent l’utilisateur)

## Revue 1 : tranche 4 : 2026-12-30
- Commit revu : ad352ba3b225ef9eb8a4a4ad3003cc070ace962f
- Base : db999eeaeb622200d4065d9c656feba308b52f1d

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD2. Une récupération coupée laisse un commit incomplet, et toutes les preuves restent en « échec de git » | `lib/remote.mjs:107` | corrigé (dde9db4), test ajouté (d66fce6) |
| RD3. Cinq imports devenus inutiles | `test/delivery-proof.test.mjs:8` | corrigé (d66fce6) |
| RD4. Chaque ouverture coupée laisse un paquet partiel dans le dépôt du client | `lib/cli/delivery.mjs:123` | exception acceptée (par Opack : aucun résultat faux ; limite à écrire sur le site en tranche 6) |
| RD5. Dans un clone partiel, git demande les commits absents un par un, hors du plafond de huit | `lib/cli/delivery.mjs:145` | exception acceptée (par Opack : aucun usage connu de clone partiel ; limite à écrire sur le site en tranche 6) |

- Informations :
  - Sous Windows, près de 800 commits absents feraient dépasser la longueur de la ligne de commande : loin de l'usage connu.
  - Points à contrôler vérifiés : échéance commune, coupure rendue `timeout`, tri des hash sans tenir compte de la casse, contrôle du hash avant git, aucune référence créée, clone superficiel intact.
  - Ni Windows, ni git 2.39, ni un vrai hébergeur (ssh, https) n'ont été essayés.
- Bilan de la revue : AC-17 couvert ; AC-3 couvert avec la tranche 3.

## Revue 2 : tranche 4 : 2026-12-30
- Commit revu : 135959c4b27e2962a49cc723c609df50024d9f50
- Base : db999eeaeb622200d4065d9c656feba308b52f1d
- Corrections depuis la revue 1 : d66fce6, dde9db4

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Informations :
  - Une coupure juste à la fin d'une récupération peut laisser un fichier `.keep` à côté d'un paquet complet, que `git gc --prune=now` ne retire pas : sans effet sur les résultats.
  - De mémoire, avant git 2.43, un `transfer.unpackLimit` réglé par l'utilisateur l'emporterait sur l'option de RD2 : pas essayé, aucun usage connu.
  - Ni Windows, ni git 2.39, ni un vrai hébergeur n'ont été essayés.
- Bilan de la revue : RD2 et RD3 réglés ; sur 89 récupérations coupées, aucun commit incomplet.
- Validée par : utilisateur (supervision light, mais 2 point(s) attendent l’utilisateur)

## Revue 1 : tranche 5 : 2026-12-30
- Commit revu : c71dc552067a865db8b8b642d5b1c590599f1210
- Base : 135959c4b27e2962a49cc723c609df50024d9f50

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Informations :
  - Les issues « commande d'ouverture absente » et « commande en échec » de `--open`, sans test propre, ont été provoquées : le chemin, la raison, puis les livraisons s'affichent.
  - La popup d'un identifiant reprend le texte de la cellule sans séparateur : « Clos livraison non prouvée ».
  - Un chantier non vérifiable est nommé sur la sortie standard, sans la cause, et sur la sortie d'erreur, avec la cause : en tranche 6, la skill `overview` ne doit le dire qu'une fois.
  - Tranche 6 : la skill `overview` finit encore par « N'ajoute rien d'autre », et `site/reference/commandes.md` ne décrit pas les lignes après le chemin.
  - Fusion simulée avec FEAT-151 : les conflits sont ceux de `decisions.md`.
  - Windows n'a pas été essayé.
- Bilan de la revue : AC-9 et AC-14 couverts.
- Validée par : IA (supervision light et aucun point n’attend l’utilisateur)

## Revue 1 : tranche 6 : 2026-12-30
- Commit revu : e3f67b22ae2e91350a816d08a6e113d7a54a099e
- Base : c71dc552067a865db8b8b642d5b1c590599f1210

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD6. La skill `delivered` propose une livraison que la CLI refusera | `plugins/atelier/skills/delivered/SKILL.md` | corrigé (ca833ba) |
| RD7. « Le calcul précédent » ne désigne plus le bon calcul | `site/reference/limites.md` | corrigé (ca833ba) |
| RD8. Consigne mal construite pour annuler une déclaration | `site/reference/limites.md` | corrigé (ca833ba) |
| RD9. Essai d'AC-11 et AC-18 pas fait sous Windows | `spec.md` §7 | sans objet (reporté avant la clôture, puis essai sous Windows réussi par Opack le 2026-12-31) |

- Informations :
  - Fusion avec FEAT-151 : les deux branches portent `SCHEMA_VERSION = 4` avec des contenus différents, sans conflit git ; le second fusionné doit passer à 5 (noté dans `decisions.md`).
  - Les deux branches ouvrent une section « Mise à jour vers 0.57 » : le numéro du second est à revoir, comme `schemaVersion` dans `commandes.md` et `mises-a-jour.md`.
  - Le site dit qu'un commit revu absent est demandé au remote ; le code ne le fait que si la récupération du remote a abouti.
  - La spec ne dit pas que Claude peut invoquer `/atelier:delivered` d'après une phrase : accord de l'utilisateur dans `decisions.md`.
- Bilan de la revue : AC-11 et AC-18 vérifiés sous Linux.

## Revue 2 : tranche 6 : 2026-12-30
- Commit revu : b37203ce115514bc7d5bbf4e756795e8531eea6d
- Base : c71dc552067a865db8b8b642d5b1c590599f1210
- Corrections depuis la revue 1 : ca833ba

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD10. Le site décrit l'ancienne condition de proposition de `/atelier:delivered` | `site/reference/commandes.md`, `site/projet/compagnon.md` | corrigé (c88eb8e) |

- Informations :
  - Un chantier clos sans rien à livrer (SPIKE, EPIC sans branche d'intégration), cité dans une phrase, est proposé puis refusé par la CLI avec un message clair, sans rien écrire.
  - Hors compagnon, une phrase sans identifiant peut amener une question inutile avant l'explication.
- Bilan de la revue : RD6, RD7 et RD8 réglés ; RD10 corrigé pour la forme, sans nouvelle relance.
- Validée par : utilisateur (supervision light, mais 1 point(s) attendent l’utilisateur)

## Revue 1 : chantier : 2026-12-30
- Commit revu : 7029fbbb6141f45f406a26a4f25f647ca2c419a2
- Base : 43cfdd2dad49a93765f2000263c5e56ef2749f62

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Informations :
  - Enregistrement en bloc : une spec illisible, ou un chantier présent sur une autre branche du compagnon, fait refuser tout le lot proposé par `/atelier:overview`. Le message nomme le chantier et rien n'est écrit ; relancer sans lui.
  - Le lot 9 d'EPIC-14 parle encore du lien de la PR, retiré du chantier : à dire au bilan, l'ADR 0030 interdisant de réécrire la ligne.
  - Les causes de blocage disent « pas livrée » pour « pas `done` », texte antérieur au chantier, alors que « Livré » a maintenant un autre sens en compagnon.
  - Le site dit qu'un commit revu absent est demandé au remote ; le code ne le fait que si la récupération du remote a abouti.
- Bilan de la revue : critères couverts, six tranches cohérentes entre elles. Reste l'essai d'AC-11 et AC-18 sous Windows (RD9), avant la clôture.
- Validée par : utilisateur (revue du chantier : validée par l’utilisateur)

## Revue 2 : chantier : 2026-12-31

- Commit revu : bf4ee657da31d235284cc51528048cf58f1fc2f4
- Base : 9bd82da9aee43e0993f977ff4e108f4fe01465ca (`origin/main`) ; relu : 842a777..bf4ee65, hors ce qui vient de `main`
- Corrections depuis la revue 1 : ed24291 (fusion de FEAT-151), c6fd6de (tests adaptés), bf4ee65 (`schemaVersion` 5)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Informations :
  - La fusion ne perd rien d'aucun côté ; filtres, compteurs et livraison concordent sur une page générée en compagnon.
  - Bilan à reprendre : F3 est faite, l'écart sur l'état d'une suite reprise est à noter, le compte des revues à jour.
  - L'ADR 0078 renvoie à l'ADR 0041, remplacé par le 0077 : les règles citées y sont reprises.
- Validée par : utilisateur (revue du chantier : validée par l’utilisateur)

## Revue 3 : chantier : 2026-12-31
- Commit revu : 5efe41efd9ecb548257e53639e2fb43a875f8265
- Base : 9bd82da9aee43e0993f977ff4e108f4fe01465ca (`origin/main`) ; relu : 0cb2e3c..5efe41e
- Corrections depuis la revue 2 : 88f5f85 (version), 095002f (tests), 486253d (F1 et F2)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD11. « enfants clos, aucun livré : à abandonner » dit encore « livré » pour « clos » | `lib/list.mjs`, `lib/overview-page-texts.mjs` | corrigé (0bb9560) |
| RD12. « une fois X clos » inexact quand X est clos mais pas fusionné | `lib/relations.mjs` | corrigé (0bb9560) |
| RD13. Le site dit encore « dès qu'il est livré » pour un enfant clos | `site/fondations/types.md` | corrigé (0bb9560) |

- Informations :
  - Bilan à reprendre : F1 et F2 faites, compte des revues.
  - `site/reference/mises-a-jour.md` n'annonce pas les messages d'`atelier close-check`, eux aussi changés ; sans effet sur un script.

## Revue 4 : chantier : 2026-12-31
- Commit revu : 3d4b2d8d87cf49fd50bf7c4edd6c44f0ead242cf
- Base : 9bd82da9aee43e0993f977ff4e108f4fe01465ca (`origin/main`) ; relu : 5efe41e..3d4b2d8
- Corrections depuis la revue 3 : 9861631 (test RD11), 0bb9560 (RD11, RD12, RD13)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Informations :
  - RD11, RD12 et RD13 confirmés ; chaque consigne du contrôle de clôture est exacte dans les sept cas affichés.
  - Le libellé de RD11 change aussi dans `stepLabel` d'`atelier list --json` ; le code `epic-abandon`, fait pour les scripts, ne change pas.
- Validée par : utilisateur (revue du chantier : validée par l’utilisateur)
