# Revue : FEAT-143 Tableaux exploitables dans la vue d'ensemble

<!-- Écrit par /atelier:review : une section par revue (passage du reviewer), la plus récente en dernier.
Portée : « tranche N » (diff de la tranche), « chantier » (revue transversale après la dernière tranche, et revue d'un chantier à tranche unique : `## Revue 1 : chantier : …`) ou « ensemble » (revue d'ensemble d'un EPIC à branche d'intégration) ; `atelier set-reviewed` exige une section de la portée en cours et refuse un titre `## Revue …` sans portée lisible. Commit revu : le `head` d'`atelier status --json`. Les revues d'une même portée sont numérotées (`## Revue 1 : tranche 1 : …`, `## Revue 2 : tranche 1 : …`) ; une revue 2 ou suivante (relance) ajoute sous la base une ligne `- Corrections depuis la revue <n> : <commits>`.
Points : RB1, RB2… (bloquants) et RD1, RD2… (à discuter), numérotés en continu sur tout le chantier ; prochains numéros par `atelier review-ids`. Cellule « Point » : `RB2. Intitulé` ; un point encore ouvert repris dans une revue suivante : `RB2 (repris). Intitulé` ; un point qui change de gravité : `RB4 (ex-RD3). Intitulé`. Aucun point : `Aucun`.
Traitement d'un point, la cellule commence par l'un de ces mots-clés : corrigé (commit), test ajouté, spec amendée, exception acceptée (par qui, pourquoi), écarté (pourquoi), reporté (autre chantier, suite `Fn` de la section « Suites » du bilan, ou `reporté (tranche N)`), requalifié (`requalifié (RB4)`), sans objet. Un traitement que l'IA décide en supervision minimal porte `Claude` en tête de parenthèse : `écarté (Claude, pourquoi)`, `exception acceptée (Claude, pourquoi)`, `reporté (Claude, tranche N, pourquoi)` (la tranche juste après `Claude` ; hors report à une tranche, aucune « tranche N » dans le motif). Une cellule vide ou sans mot-clé laisse le point ouvert : `atelier set-reviewed` et `atelier close-check` refusent alors.
Informations : remarques du relecteur sans rien à trancher, sans identifiant ; elles s'écrivent en texte libre sous les tableaux, jamais dans un tableau.
Validation : à la validation d'une portée, sa dernière revue reçoit `- Validée par : IA (<raison>)` ou `- Validée par : utilisateur (<raison>)`, la raison étant le `validationReason` d'`atelier review-ids --json`. -->

## Revue 1 : tranche 1 : 2026-12-27
- Commit revu : c8c3b9763508e1dcc575521bd7e2971fbe735ef8
- Base : fe03b95c491fc6da3814dee7c563a8bb59e754e4 (origin/main)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD1. Commentaires et variables gardant l'ancien sens de « started » | lib/problems.mjs:50, lib/overview-page-problems.mjs:57, lib/cli/ready.mjs:1, types/overview.d.ts:147 | corrigé (955ba70) |
| RD2. Deux textes du site inexacts sur les illisibles et sur `ready` / `blocked` | site/reference/configuration.md:238, site/reference/mises-a-jour.md:18 | corrigé (cdcaed8) |
| RD3. Cinq commits portent [EPIC-73] : 83cabda, cdd9d7c, 5d17848, 6a54e8a, f4ca0e0 | historique | exception acceptée (Claude, chacun ne modifie qu'un document d'EPIC-73, et les réécrire casserait le gel et un historique poussé) |

- Informations :
  - Lire « livré » dans la branche de référence ne contredit pas l'ADR 0041.
  - La branche de référence nulle en compagnon (lib/cli/ready.mjs:88) n'est exercée par aucun test ; AC-2 la couvrira en tranche 2.
  - Des assertions sur `result.blocked` ne vérifient presque plus rien ; celles sur `drafts` portent la vérification.
  - Le cas « brouillons seulement » est vérifié par deux tests de `ready.test.mjs`.
  - Avec des brouillons seuls, la page dit « Aucun chantier non commencé » jusqu'à la tranche 3 (decisions.md).
  - L'annonce « 0.51 » demande une clôture en `minor`.
- Bilan de la revue : AC-21 couvert pour la part de la tranche 1 ; deux corrections directes et une exception.

## Revue 2 : tranche 1 : 2026-12-27
- Commit revu : 0433348116b8a3ce7ccd7f439a1c8f1be3854839
- Base : fe03b95c491fc6da3814dee7c563a8bb59e754e4 (origin/main)
- Corrections depuis la revue 1 : 955ba70, cdcaed8

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Informations :
  - `lib/problems.mjs:70` : `signedById` n'est lu nulle part ; cette variable morte date de FEAT-89.
- Bilan de la revue : RD1 et RD2 réglés, RD3 au motif exact ; rien ne s'oppose à la validation.
- Validée par : IA (supervision minimal et aucun point n’attend l’utilisateur)

## Revue 1 : tranche 2 : 2026-12-27
- Commit revu : c4b79320ed4ab53ee69d12bc9ee381fe7c35f4d0
- Base : 0433348116b8a3ce7ccd7f439a1c8f1be3854839

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD4. L'état `signed` décrit sans le cas du chantier illisible | types/overview.d.ts:28, site/reference/commandes.md:44 | corrigé (4ee032b) |

- Informations :
  - `lib/ready.mjs` : le commentaire « EPIC excluded » ne valait plus pour les avertissements ; précisé avec RD4.
  - `test/overview-companion.test.mjs` importe deux fois `./helpers.mjs` ; à fusionner si une tranche rouvre ce fichier.
  - `states` est facultatif dans `overviewModel` : les tests de la page doivent le fournir (tranche 3).
  - Le lot d'un EPIC à branche d'intégration n'est exercé que par les tests : aucun EPIC de ce dépôt n'a cette option.
- Bilan de la revue : AC-1, AC-2, AC-3, AC-20 et AC-21 couverts ; états et lots vérifiés sur une copie de ce dépôt.
- Validée par : IA (supervision minimal et aucun point n’attend l’utilisateur)

## Revue 1 : tranche 3 : 2026-12-27
- Commit revu : 8685187f07daef2025772c7cf2aba7a3cabef511
- Base : 9521d582db0b025ac96eea0514eb46187dd4c659

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Informations :
  - « Calcul des prêts non disponible » n'est produit par aucun modèle aujourd'hui ; le contrat le permet et un test le couvre.
  - `TEXTS.steps` garde les libellés `draft`, `plan`, `done` et `abandoned`, que le tableau n'affiche plus ; un test en exige un par code d'étape.
  - L'échappement de la mention « illisible » n'est protégé que par `overview-language.test.mjs` ; à relire en tranche 7.
  - Contrastes calculés : 6,16 au plus bas.
- Bilan de la revue : AC-4, AC-5 et AC-6 couverts ; page vérifiée sur les 141 chantiers de ce dépôt.
- Validée par : IA (supervision minimal et aucun point n’attend l’utilisateur)

## Revue 1 : tranche 4 : 2026-12-27
- Commit revu : 78fcf844633f768a4301ee33b4928a14fd0b9d8e
- Base : 8685187f07daef2025772c7cf2aba7a3cabef511

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD5. Aucun test ne vérifie qu'un numéro cherché écarte les autres chantiers | test/overview-table-script.test.mjs:127 | test ajouté (bdc89e0), reporté de la tranche 4 |

- Informations :
  - En tranche 5 : une cellule vide doit donner `null`, pas 0 ; choisir le rang des colonnes Branche et Causes ; mettre à jour les commentaires d'`overview-page.mjs` qui ne citent qu'`overview-script.mjs`.
  - Le contrôle « s'exécute seule » ne voit que les branches parcourues par l'exemple de `EXAMPLES`.
  - `overview-script.test.mjs:49` est recouvert par le nouveau contrôle ; gardé.
- Bilan de la revue : AC-8 (tri), AC-11 et AC-18 couverts ; 11 mutations essayées, dont une seule révèle un manque (RD5).
- Validée par : IA (supervision minimal et aucun point n’attend l’utilisateur)

## Revue 1 : tranche 5 : 2026-12-27
- Commit revu : 4041ba632d5648d43408e8440f7402645e157d40
- Base : 2d93abb929022821a0efe15d8bc185d182f871eb

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD6. « Aucun chantier ne correspond » s'affiche alors que des clos masqués correspondent | lib/overview-page-texts.mjs:109 | corrigé (273e2cb) |

- Informations :
  - Retirer `numeric: true` du tri des textes ne fait échouer aucun test : à couvrir en tranche 6 (OD3).
  - `architecture-embedded-scripts.test.mjs` importe deux fois `./helpers-overview-page.mjs` ; à fusionner si une tranche rouvre ce fichier.
  - À 420 px de large, le tableau déborde et la page défile horizontalement. Firefox n'a pas été essayé.
- Bilan de la revue : AC-7, 8, 9, 10, 17 et 22 couverts pour leur part de la tranche ; page essayée dans Chromium, clavier compris ; contraste des compteurs 6,33 au plus bas ; 9 mutations essayées, 6 vues par les tests, 3 sans test et sans gravité.
- Validée par : IA (supervision minimal et aucun point n’attend l’utilisateur)

## Revue 1 : tranche 6 : 2026-12-27
- Commit revu : c50351d03bbc593f3391966a4529a648c94377aa
- Base : b8e514784e529ce9f3d52d9023dffe1bd06f44bf

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD7. La largeur de la colonne État des suites s'applique aussi au tableau des chantiers, 30 % plus haut | lib/overview-page-follow-ups.mjs:12 | corrigé (b1587fb) |

- Informations :
  - Le contenu du tableau des chantiers n'a pas changé, hors « Lignes affichées : ».
  - Les tests adaptés (U11) protègent toujours ce qu'ils protégeaient, plus strictement pour l'ordre et le nombre.
  - Une origine rattachée à plusieurs EPIC n'est couverte par aucun test (D1, choix consigné).
  - Le repli d'un état inconnu n'est pas testé ; il existait avant la tranche.
- Bilan de la revue : AC-12 et AC-19 couverts ; page essayée dans Chromium sur 161 suites, clavier et sans JavaScript compris ; la sélection du relecteur pour « lenteur des tests » donne les mêmes quatre suites que la skill ; 18 mutations essayées, 14 vues par les tests, 4 sans gravité.
- Validée par : IA (supervision minimal et aucun point n’attend l’utilisateur)

## Revue 1 : tranche 7 : 2026-12-27
- Commit revu : 198b1239b1edbe2f58f6e58504bbd0fe4007adce
- Base : b1587fb67e57d0f22004f7fdd58d7d17677d8de0

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD8. La référence du site annonce des liens partout, et ne dit rien des liens à la ligne de la commande | site/reference/commandes.md:27 | corrigé (da079a2) |
| RD9. Le document de test offre des API que ni le script de la page ni les tests n'utilisent | test/helpers-overview-window.mjs:5 | corrigé (b097edf), reporté de la tranche 7 |

- Informations :
  - Retirer la comparaison avec l'adresse courante dans `followLinkToSameAddress` ne fait échouer aucun test ; l'effet serait un double traitement, sans gravité.
  - La fin du surlignage n'est vue par aucun test ; vérifiée dans Chromium, y compris avec moins de mouvement.
  - Une branche nommée exactement comme un chantier deviendrait un lien dans un débrayage ou un doublon ; cas absent du dépôt.
  - `followUpOf` est écrit deux fois dans les nouveaux tests ; à partager si la tranche 8 en a besoin.
- Bilan de la revue : AC-13, 14, 16 (hors popup) et 17 couverts ; 1 360 textes piégés affichés tels quels dans Chromium ; aucun lien sans cible ; largeurs et hauteurs des deux tableaux inchangées ; contraste des liens d'au moins 6,65 ; 24 mutations essayées, 22 vues par les tests.
- Validée par : IA (supervision minimal et aucun point n’attend l’utilisateur)

## Revue 1 : tranche 8 : 2026-12-27
- Commit revu : e1137e39c190fcdb9ef54445ebfb8a0e8eb698e2
- Base : da079a2c1b9d8789a7e4e2774e0aa4d8386fe41a

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD10. Popup fermée, chaque identifiant reste décrit par treize libellés vides pour un lecteur d'écran | lib/overview-popup-script.mjs | corrigé (2201832) |
| RD11. La référence et la skill disent qu'une suite survolée donne son titre, au lieu de celui de son chantier d'origine | site/reference/commandes.md:27 | corrigé (f5a4d06) |

- Informations :
  - Lien coupé sur deux lignes : la popup peut se fermer quand le pointeur descend de la première ligne vers elle ; au plus 10 liens selon la largeur, aucun à 1 920 px.
  - Dans une fenêtre de 400 px de haut, la popup de 9 chantiers déborde et le clavier ne la fait pas défiler.
  - La popup cache le titre et l'EPIC de la ligne survolée : contrepartie du placement choisi.
  - Popup ouverte, les autres identifiants sont décrits par le chantier affiché : limite d'un élément unique relié à tous.
  - Sans test : placement, retour à la ligne entre deux causes, suite dont l'origine n'est pas dans le modèle.
  - Firefox et Safari n'ont pas été essayés, ni aucun lecteur d'écran réel.
- Bilan de la revue : RD9 réglé ; AC-15, 16 et 22 couverts ; popup conforme au modèle pour les 141 chantiers, jamais hors de la fenêtre ni sur son identifiant de 320 à 1 280 px ; dimensions des deux tableaux inchangées ; 0,3 ms par identifiant survolé ; page de 639 à 690 Ko.
- Validée par : IA (supervision minimal et aucun point n’attend l’utilisateur)

## Revue 1 : chantier : 2026-12-27
- Commit revu : 11f96899a26e80a359a0222db060cd574f011359
- Base : fe03b95c491fc6da3814dee7c563a8bb59e754e4

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD12. L'annonce de rupture vise la version 0.51, déjà dépassée par `main` (0.53) | site/reference/mises-a-jour.md:5 | corrigé (81f16ff), après fusion de `main` (808528c) |
| RD13. Le glossaire dit commencé un EPIC que la page montre « Prêt » | site/reference/glossaire.md:11 | corrigé (81f16ff) |
| RD14. Variable morte `signedById` | lib/problems.mjs:70 | corrigé (408d0b9) |
| RD15. Un seul chantier en attente de livraison élargit la colonne État de tout le tableau | lib/overview-page-work-items.mjs:26 | corrigé (443a71c) |

- Informations :
  - La page compte les EPIC dans « Prêt » et « En cours », `atelier list --ready` non : voulu par la spec.
  - `decisions.md` dépasse le seuil de mots annoncé par `atelier commit-docs` : à justifier au bilan.
  - `overview-page-work-items.test.mjs` (395 lignes) et `helpers-overview-dom.mjs` (391) sont à scinder par le prochain chantier qui les complète (FEAT-117, FEAT-92).
  - Firefox, Safari et un lecteur d'écran réel n'ont pas été essayés.
- Mesures pour le bilan :
  - Contraste (seuil AA : 4,5) : pastilles d'au moins 6,16, compteurs 6,33, texte des lignes 7,55, liens 7,83 ; sur le surlignage, 5,99 au plus bas.
  - `overview --html` : 897 ms avant, 911 ms après ; `list --ready` : 273 et 286 ms ; page de 466 à 691 Ko (82 à 99 Ko compressée).
  - Toutes lignes montrées : tri de 8 à 26 ms, recherche 5 ms.
- Bilan de la revue : AC-1 à AC-18 et AC-20 à AC-22 ont chacun un test ; AC-19 repose sur les essais de la tranche 6. Commande, modèle et page concordent sur les 141 chantiers ; gestes combinés vérifiés dans Chromium, clavier compris.
- Validée par : utilisateur (revue du chantier : validée par l’utilisateur)

## Revue 2 : chantier : 2026-12-28
- Commit revu : d084baef79dc40011cd340c659f00d50ca257425
- Base : 7a7ef38 (`origin/main`) ; relance sur le diff depuis 5d02bb3 (fusion de `main` en 0.54, annonce portée à 0.55), la revue enregistrée étant devenue obsolète
- Corrections depuis la revue 1 : 443a71c, 408d0b9, 81f16ff

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD16. La pastille « En cours » passe sur deux lignes depuis la correction de RD15 | lib/overview-page-work-items.mjs:26 | corrigé (cc8a102) |

- Informations : Aucune.
- Bilan de la revue : RD12 à RD14 réglés ; RD15 réglé, avec RD16 pour effet de bord ; la fusion de FEAT-140 ne contredit rien.
- Validée par : utilisateur (revue du chantier : validée par l’utilisateur)
