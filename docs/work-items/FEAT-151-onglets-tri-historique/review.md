# Revue : FEAT-151 Onglets, tri et historique par chantier dans la vue d'ensemble

<!-- Écrit par /atelier:review : une section par revue (passage du reviewer), la plus récente en dernier.
Portée : « tranche N » (diff de la tranche), « chantier » (revue transversale après la dernière tranche, et revue d'un chantier à tranche unique : `## Revue 1 : chantier : …`) ou « ensemble » (revue d'ensemble d'un EPIC à branche d'intégration) ; `atelier set-reviewed` exige une section de la portée en cours et refuse un titre `## Revue …` sans portée lisible. Commit revu : le `head` d'`atelier status --json`. Les revues d'une même portée sont numérotées (`## Revue 1 : tranche 1 : …`, `## Revue 2 : tranche 1 : …`) ; une revue 2 ou suivante (relance) ajoute sous la base une ligne `- Corrections depuis la revue <n> : <commits>`.
Points : RB1, RB2… (bloquants) et RD1, RD2… (à discuter), numérotés en continu sur tout le chantier ; prochains numéros par `atelier review-ids`. Cellule « Point » : `RB2. Intitulé` ; un point encore ouvert repris dans une revue suivante : `RB2 (repris). Intitulé` ; un point qui change de gravité : `RB4 (ex-RD3). Intitulé`. Aucun point : `Aucun`.
Traitement d'un point, la cellule commence par l'un de ces mots-clés : corrigé (commit), test ajouté, spec amendée, exception acceptée (par qui, pourquoi), écarté (pourquoi), reporté (autre chantier, suite `Fn` de la section « Suites » du bilan, ou `reporté (tranche N)`), requalifié (`requalifié (RB4)`), sans objet. Un traitement que l'IA décide en supervision minimal porte `Claude` en tête de parenthèse : `écarté (Claude, pourquoi)`, `exception acceptée (Claude, pourquoi)`, `reporté (Claude, tranche N, pourquoi)` (la tranche juste après `Claude` ; hors report à une tranche, aucune « tranche N » dans le motif). Le motif est court : quand le choix a son entrée dans `decisions.md`, le raisonnement y reste et la cellule y renvoie en une ligne. Une cellule vide ou sans mot-clé laisse le point ouvert : `atelier set-reviewed` et `atelier close-check` refusent alors.
Informations : remarques du relecteur sans rien à trancher, sans identifiant ; elles s'écrivent en texte libre sous les tableaux, jamais dans un tableau.
Validation : à la validation d'une portée, sa dernière revue reçoit `- Validée par : IA (<raison>)` ou `- Validée par : utilisateur (<raison>)`, la raison étant le `validationReason` d'`atelier review-ids --json`. -->

## Revue 1 : tranche 1 : 2026-12-28
- Commit revu : ef3be35bce6fccdf08e097df23996233f17b6f83
- Base : origin/main (37509c7c149510b184000312ed86308377c6f92b)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD1. L'annonce de la rupture vise la version 0.56, déjà publiée par FEAT-150 | `site/reference/mises-a-jour.md:5` | corrigé (ddd12b7) |
| RD2. La référence d'`atelier overview` décrit l'ancienne règle d'état des suites (et `schemaVersion` 3) | `site/reference/commandes.md:44` | corrigé (ddd12b7) |
| RD3. Commit f894812 au nom d'EPIC-73 et non de FEAT-151 | commit f894812 | exception acceptée (Claude, il nomme le document amendé, et le réécrire demanderait un push forcé) |

- Informations :
  - `citerText` : la variable `here` vaut « , ici » ou une chaîne vide ; le commentaire suffit.
  - Renommer un libellé d'état de la page change aussi la CLI (choix du journal).
  - Commentaires de tests figés dépassés : « open and in-progress » (`follow-ups-command`), ADR 0041 (`next-step-fork`, `problems-epic-plans-base`).
  - `overview-page-follow-ups-table.test.mjs` compte 396 lignes : à scinder en tranche 2.
- Bilan de la revue : aucun bloquant, code et tests sans correction ; deux phrases de documentation corrigées dans les termes du relecteur, donc sans relance.
- Validée par : IA (supervision minimal et aucun point n’attend l’utilisateur)

## Revue 1 : tranche 2 : 2026-12-28
- Commit revu : ce1769961a4e5db4dbdcc692cb943b6fc6861ecb
- Base : 00dc50b4eaceb04bfb1ead4617dc0f6e03bf12b4

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD4. `headerHtml` retarde un calcul par une fonction appelée une seule fois | `plugins/atelier/lib/overview-page-table.mjs` | corrigé (33c6150) |
| RD5. Un commentaire oublie le champ « Chantier d'origine » | `plugins/atelier/lib/overview-table-script.mjs` | corrigé (33c6150) |

- Informations :
  - Titres centrés « EPIC », « Lot » et « État » décalés de quelques pixels par la place réservée à la flèche.
  - Deux boutons « N° » et deux « ID » dans le tableau des suites : seul l'en-tête les distingue au lecteur d'écran.
  - À plusieurs chantiers, la pastille de chacun passe à la ligne, colonne étroite.
  - Vérifiés dans Chromium : AC-21, la flèche (AC-10), la date à la ligne (AC-18), la couleur d'« Ouverte » (AC-17).
- Bilan de la revue : aucun bloquant ; deux retouches de lisibilité faites dans les termes du relecteur, sans effet sur la page, donc sans relance.
- Validée par : IA (supervision minimal et aucun point n’attend l’utilisateur)

## Revue 1 : tranche 3 : 2026-12-28
- Commit revu : b553eb435cb1835b860db9304d407ec1f54c80bb
- Base : 7c49eefb4dc081f9bb7e34e3ad540ab81cc39028

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD6. Deux protections contre un bandeau ou un panneau absent, jugées sans cas réel | `plugins/atelier/lib/overview-tabs-script.mjs`, `overview-history-script.mjs` | écarté (Claude, deux tests lancent le script sans ces éléments, voir decisions.md) |
| RD7. La référence place « Historique » en dernière colonne | `site/reference/commandes.md` | corrigé (0d2bf84) |
| RD8. Deux commentaires mal coupés | `plugins/atelier/lib/overview-page.mjs`, `overview-page-table.mjs` | corrigé (0d2bf84) |

- Informations :
  - AC-2 vérifié dans Chromium, de 360 à 1920 px ; Firefox et Safari non vérifiés.
  - Si un filtre masque la ligne du bouton pendant que le panneau est ouvert, « Fermer » laisse le focus sur la page.
  - À 1280 px, le panneau couvre aussi « Montrer les clos » et la fin des compteurs ; le fermer les rend.
  - Sans JavaScript, la période citée est celle d'une colonne masquée (`limites.md` le dit).
- Bilan de la revue : aucun bloquant ; une phrase de documentation et deux commentaires repris dans les termes du relecteur, donc sans relance.
- Validée par : IA (supervision minimal et aucun point n’attend l’utilisateur)

## Revue 1 : chantier : 2026-12-28
- Commit revu : cfd595386007ca2fcbdcee51ac6b1dccf8e59116
- Base : 43cfdd2dad49a93765f2000263c5e56ef2749f62

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD9. L'en-tête de la page se répète au-dessus de chaque section (demande de l'utilisateur) | `plugins/atelier/lib/overview-page.mjs` | spec amendée (AC-1, AC-22, AC-24) |
| RD10. Les lignes des suites n'ont pas la couleur de leur état (demande de l'utilisateur) | `plugins/atelier/lib/overview-page-follow-ups.mjs` | spec amendée (AC-25) |
| RD11. « Chantier d'origine » répète l'identifiant de la suite (demande de l'utilisateur) | `plugins/atelier/lib/overview-page-follow-ups.mjs` | spec amendée (AC-10, AC-18, AC-26) |
| RD12. Les commits sans chantier sont comptés, pas montrés (demande de l'utilisateur) | `plugins/atelier/lib/history.mjs`, `overview-page-history.mjs` | spec amendée (AC-8, AC-23) |
| RD13. La liste à puces des relations est trop longue (demande de l'utilisateur) | `plugins/atelier/lib/overview-page.mjs` | spec amendée (AC-10, AC-27) |

- Informations :
  - Un chantier connu mais absent du tableau aurait un bloc dans le panneau sans bouton pour l'ouvrir (lu dans le code, aucun cas sur ce dépôt).
  - `overview-page-work-items.test.mjs` compte 396 lignes : à scinder au prochain ajout.
  - AC-2 et AC-21 vérifiés dans Chromium ; Firefox et Safari non vérifiés.
- Bilan de la revue : aucun point du relecteur ; cinq ajustements demandés par l'utilisateur en essayant la page (RD9 à RD13) ; les 23 critères sont couverts, `atelier follow-ups` et la page donnent les mêmes 169 suites, la fusion de `main` n'a rien à relire.

## Revue 2 : chantier : 2026-12-29
- Commit revu : 01a1448cde543b8ba4551c28c21d229238c5a66b
- Base : 43cfdd2dad49a93765f2000263c5e56ef2749f62
- Corrections depuis la revue 1 : f10ca35 (tests), d741d49 (RD9 à RD13)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD14. Deux commentaires mal coupés | `plugins/atelier/lib/overview-table-script.mjs`, `plugins/atelier/types/overview.d.ts` | corrigé (d2e0cfd) |
| RD15. Les réservations de numéros d'atelier noient les commits sans chantier (37 sur 54) | `plugins/atelier/lib/history.mjs` | spec amendée (AC-8, AC-28, AC-29) |
| RD16. Titres en double : « Vue d'ensemble » dans « À propos », et celui de chaque onglet (demande de l'utilisateur) | `plugins/atelier/lib/overview-page.mjs` | spec amendée (AC-1, AC-22, AC-24) |
| RD17. Le panneau « Historique » ne se ferme pas au clic en dehors (demande de l'utilisateur) | `plugins/atelier/lib/overview-history-script.mjs` | spec amendée (AC-7) |
| RD18. « Incohérences » en puces plutôt qu'en tableaux (demande de l'utilisateur) | `plugins/atelier/lib/overview-page-history.mjs`, `overview-page-problems.mjs` | spec amendée (AC-8, AC-28) |
| RD19. Le champ de chantier n'ouvre pas sa liste dans tous les navigateurs, et un identifiant incomplet vide le tableau (demande de l'utilisateur) | `plugins/atelier/lib/overview-table-script.mjs` | spec amendée (AC-20, AC-27, AC-30) |

- Informations :
  - « À propos » (`<h2>`) précède « Vue d'ensemble » (`<h1>`), plus gros que lui : choix consigné.
  - La liste « Relation » commence par « Tous », libellé commun aux listes.
  - L'AC-2 d'EPIC-73 parle d'une « liste texte » des relations, dont le tableau tient lieu : à dire à la clôture de l'EPIC.
  - L'onglet « Relations » défile toujours de côté à cause du graphe (FEAT-117).
  - AC-2, AC-4, AC-22 et AC-24 à AC-27 vérifiés dans Chromium ; Firefox et Safari non vérifiés.
- Bilan de la revue : aucun bloquant ; RD9 à RD13 réalisés, sans régression ; RD14 est de pure forme, donc sans relance. RD16 à RD19 viennent de l'utilisateur, en essayant la page corrigée.

## Revue 3 : chantier : 2026-12-29
- Commit revu : ee93b8f969c67418472e12d5a2daa20f96e98ee3
- Base : 43cfdd2dad49a93765f2000263c5e56ef2749f62
- Corrections depuis la revue 2 : 8e895f9 (tests), 40c30c1 (RD15 à RD19)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD20. Un commentaire mal coupé | `plugins/atelier/lib/overview-page.mjs` | corrigé (052c1f7) |
| RD21. Le contenu d'un onglet se colle sous le bandeau après un clic sur l'onglet | `plugins/atelier/lib/overview-page.mjs` | corrigé (052c1f7) |
| RD22. Sélectionner du texte du panneau et relâcher la souris dehors le ferme | `plugins/atelier/lib/overview-history-script.mjs` | corrigé (052c1f7) |
| RD23. Commits qui nomment leur chantier hors de `commitFormat` montrés « Hors chantier » (7 sur 9 ; demande de l'utilisateur) | `plugins/atelier/lib/history.mjs` | spec amendée (AC-31) |
| RD24. Même couleur pour plusieurs types de « Sans chantier » (demande de l'utilisateur) | `plugins/atelier/lib/overview-page-history.mjs` | spec amendée (AC-28) |
| RD25. « feat-11 » montre aussi FEAT-111 dans le tableau (demande de l'utilisateur) | `plugins/atelier/lib/overview-table-script.mjs` | spec amendée (AC-20, AC-27) |

- Informations :
  - Sans JavaScript, la colonne « À l'arrêt » reste vide ; la date du dernier commit et le seuil restent lisibles.
  - Les colonnes sans tri du tableau « Sans chantier » portent `aria-sort="none"`, sans effet pratique.
  - AC-1, AC-7, AC-20, AC-22, AC-24, AC-27, AC-28 et AC-30 vérifiés dans Chromium ; Firefox et Safari non vérifiés.
- Bilan de la revue : revue demandée par la seconde série d'ajustements de l'utilisateur, sur son seul diff ; aucun bloquant ; RD15 à RD19 réalisés, sans régression. RD23 à RD25 viennent de l'utilisateur, en essayant la page corrigée.

## Revue 4 : chantier : 2026-12-30
- Commit revu : 64b6971a56e4f95e2e9a045f44b8101a48489c6e
- Base : 43cfdd2dad49a93765f2000263c5e56ef2749f62
- Corrections depuis la revue 3 : 052c1f7 (RD20 à RD22), 0263b46 (tests), 92de401 (RD23 à RD25)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD26. Saisir la barre de défilement de la page ferme le panneau « Historique » (effet de RD22) | `plugins/atelier/lib/overview-history-script.mjs` | corrigé (2485cc8) |
| RD27. Filtres « État », « Type » et « Relation » en listes à une seule valeur (demande de l'utilisateur) | `plugins/atelier/lib/overview-page-table.mjs`, `overview-table-script.mjs` | spec amendée (AC-17, AC-27, AC-28, AC-32, AC-33) |
| RD28. Pas de champ « Chantier » dans le tableau des chantiers (demande de l'utilisateur) | `plugins/atelier/lib/overview-page-work-items-filters.mjs` | spec amendée (AC-34) |
| RD29. « Travaux en cours » et « Montrer les clos » font doublon avec les pastilles (demande de l'utilisateur) | `plugins/atelier/lib/overview-page-work-items.mjs` | spec amendée (AC-35, AC-36) |
| RD30. Panneau « Historique » : autres commits repliés, en puces (demande de l'utilisateur) | `plugins/atelier/lib/overview-page-history.mjs` | spec amendée (AC-7) |
| RD31. Flèche du champ de chantier à côté du champ (demande de l'utilisateur) | `plugins/atelier/lib/overview-page-table.mjs` | spec amendée (AC-30) |
| RD32. Colonnes courtes à centrer dans les suites, les incohérences et les relations (demande de l'utilisateur) | `plugins/atelier/lib/overview-page-follow-ups.mjs`, `overview-page-unattached.mjs`, `overview-page-problems.mjs`, `overview-page-relations.mjs` | spec amendée (AC-21) |

- Informations :
  - `Revert "[FEAT-1] …"` et `feat!: [FEAT-1] …`, hors de `commitFormat`, restent « Hors chantier » : conforme à AC-31, aucun cas sur ce dépôt.
  - Le bleu et le jaune des réservations sont aussi ceux d'états de chantier, dans d'autres onglets ; le libellé est toujours écrit.
  - Contraste des cinq types mesuré : 6,54 au moins (AA demande 4,5).
  - AC-7, AC-20, AC-27, AC-28 et AC-31 vérifiés dans Chromium ; Firefox et Safari non vérifiés.
- Bilan de la revue : revue demandée par la troisième série d'ajustements de l'utilisateur, sur son seul diff ; aucun bloquant ; RD20, RD21 et RD23 à RD25 réalisés, sans régression. RD27 à RD32 viennent de l'utilisateur, en essayant la page corrigée.

## Revue 5 : chantier : 2026-12-30
- Commit revu : dd4a554ea36d5a0056acd01cd8629fa1d8ddb808
- Base : 43cfdd2dad49a93765f2000263c5e56ef2749f62
- Corrections depuis la revue 4 : 2485cc8 (RD26), 1a96309 (tests), 8077866 (RD27 à RD32)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD33. Commentaire de `startTable` mal coupé | `plugins/atelier/lib/overview-table-script.mjs` | corrigé (b5546ba) |
| RD34. Le clic en dehors, qui ferme le panneau, manque à la ligne d'`atelier overview` | `site/reference/commandes.md` | corrigé (b5546ba) |
| RD35. L'état d'une suite et le chantier qui la reprend partagent une colonne (demande de l'utilisateur) | `plugins/atelier/lib/overview-page-follow-ups.mjs` | spec amendée (AC-17, AC-21, AC-37) |
| RD36. Liste « EPIC » ingérable à terme ; identifiant et titre mal séparés dans la liste d'un champ (demande de l'utilisateur) | `plugins/atelier/lib/overview-page-table.mjs` | spec amendée (AC-38) |
| RD37. Champs « Chantier » et « EPIC » à placer dans l'en-tête de leur colonne (demande de l'utilisateur) | `plugins/atelier/lib/overview-page-table.mjs` | spec amendée (AC-39) |
| RD38. Revue et bilan d'un chantier inaccessibles depuis la page (demande de l'utilisateur) | `plugins/atelier/lib/overview-page-work-items.mjs` | spec amendée (AC-40) |
| RD39. La provenance d'une branche encombre sa colonne (demande de l'utilisateur) | `plugins/atelier/lib/overview-page-work-items.mjs` | spec amendée (AC-41) |
| RD40. Période de 30 jours trop courte, non réglable, dite en haut de la page (demande de l'utilisateur) | `plugins/atelier/lib/history.mjs` | spec amendée (AC-8, AC-9, AC-42 ; EPIC-73 amendé) |
| RD41. Suivre quelques chantiers demande de les rechercher un par un : favoris (demande de l'utilisateur) | `plugins/atelier/lib/overview-page-work-items.mjs` | spec amendée (AC-43, AC-44) |

- Informations :
  - Le texte sans résultat de « Chantiers » conseille les pastilles closes même quand elles sont à 0.
  - À 360 px de large, la colonne Description du panneau est étroite et coupe des mots.
  - `overview-page-work-items.test.mjs` compte 395 lignes : à scinder au prochain ajout.
  - Contraste des pastilles mesuré : 6,16 au moins (AA demande 4,5). RD26 vérifié avec une vraie barre de défilement.
  - Vérifié dans Chromium ; Firefox et Safari non vérifiés.
- Bilan de la revue : revue demandée par la quatrième série d'ajustements de l'utilisateur, sur son seul diff ; aucun bloquant ni décision ; RD26 à RD32 réalisés, sans régression. RD35 à RD41 viennent de l'utilisateur, en essayant la page corrigée.

## Revue 6 : chantier : 2026-12-30
- Commit revu : 5b792e0bd16c6370cef3dc8722680dee29b360e5
- Base : 43cfdd2dad49a93765f2000263c5e56ef2749f62
- Corrections depuis la revue 5 : b5546ba (RD33, RD34), 579ded5 et 7a35aa6 (tests), de1b34d (RD35 à RD41)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD42. Le site dit encore `problems` identique à la sortie de `list --problems` | `site/reference/commandes.md` | corrigé (76e2594) |
| RD43. Cinq commentaires mal recoupés | `plugins/atelier/lib/`, `plugins/atelier/types/overview.d.ts` | corrigé (76e2594) |
| RD44. « Sans chantier (1 derniers jours) » quand `historyDays` vaut 1 | `plugins/atelier/lib/overview-page-history.mjs` | corrigé (76e2594) |
| RD45. Commit 2b3ffb4 au nom d'EPIC-73 et non de FEAT-151 | commit 2b3ffb4 | exception acceptée (Claude, même cas que RD3) |
| RD46. En contraste élevé, le bouton de filtre est vide et sa marque disparaît | `plugins/atelier/lib/overview-page-table.mjs` | corrigé (76e2594) |
| RD47. Support de `<select>` resté dans le document de test, sans usage | `plugins/atelier/test/helpers-overview-nodes.mjs` | corrigé (82a7ad9, à la réouverture de la sixième série) |
| RD48. Favoris : pas de tri, étoile trop petite et de couleur terne (demande de l'utilisateur) | `plugins/atelier/lib/overview-page-work-items.mjs` | spec amendée (AC-43, AC-45) |
| RD49. Aucun moyen de vider un champ de chantier ou d'EPIC d'un clic (demande de l'utilisateur) | `plugins/atelier/lib/overview-page-table.mjs` | spec amendée (AC-46) |
| RD50. « Réinitialiser » semble ne valoir que pour la recherche, et efface aussi les filtres des colonnes (demande de l'utilisateur) | `plugins/atelier/lib/overview-page-table.mjs` | spec amendée (AC-20, AC-32, AC-39, AC-44, AC-47) |
| RD51. Bouton d'un filtre actif rempli de noir (demande de l'utilisateur) | `plugins/atelier/lib/overview-page-table.mjs` | spec amendée (AC-39) |
| RD52. Dans une pastille, le nombre se lit comme la suite du libellé (demande de l'utilisateur) | `plugins/atelier/lib/overview-page-table.mjs` | spec amendée (AC-48) |
| RD53. « Incohérences » mêle chantiers à l'arrêt, chantiers qui avancent et commits sans chantier (demande de l'utilisateur) | `plugins/atelier/lib/overview-page-problems.mjs` | spec amendée (AC-8, AC-28, AC-42, AC-49, AC-50) |

- Informations :
  - Un EPIC saisi qui ne correspond à rien rétrécit le tableau, et le cadre se déplace sous la saisie.
  - À 360 px de large, la liste d'un champ dépasse à droite.
  - Avec `--html` hors du dépôt, les liens relatifs contiennent le chemin du dossier personnel : à savoir avant d'envoyer la page.
  - Le lot 8 (page publiée) devra choisir sa propre base pour les liens « Revue » et « Bilan ».
  - Vérifié dans Chromium ; Firefox et Safari non vérifiés, stockage local des pages `file://` compris.
- Bilan de la revue : revue demandée par la cinquième série d'ajustements de l'utilisateur, sur son seul diff ; aucun bloquant ; RD33 à RD41 réalisés, sans régression. Les corrections de RD42 à RD46 n'ont pas été relues. RD48 à RD53 viennent de l'utilisateur, en essayant la page corrigée.

## Revue 7 : chantier : 2026-12-30
- Commit revu : 5dfe6ff915a378a315c1832d1fd46d75fe6bc705
- Base : 43cfdd2dad49a93765f2000263c5e56ef2749f62
- Corrections depuis la revue 6 : 76e2594 (RD42, RD43, RD44, RD46), 82a7ad9 (tests, RD47), e532cd2 (RD48 à RD53)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD54. Deux phrases de la documentation ne suivent pas les sous-onglets d'« Incohérences » | `plugins/atelier/skills/overview/SKILL.md`, `site/reference/commandes.md` | corrigé (c399e78) |
| RD55. RD47 dit reporté dans la revue 6, alors qu'il est traité | `review.md` | corrigé (ligne de RD47 de la revue 6) |
| RD56. Un badge grisé, décentré, et des entonnoirs décentrés (demande de l'utilisateur) | `plugins/atelier/lib/overview-page-table.mjs` | corrigé (237b42a), spec amendée (AC-48, AC-53) |
| RD57. « N° » précède « ID », et le bouton de filtre d'EPIC est à côté du titre (demande de l'utilisateur) | `plugins/atelier/lib/overview-page-table.mjs` | corrigé (237b42a), spec amendée (AC-10, AC-39) |
| RD58. La phrase d'un sous-onglet ne se lit pas comme son sous-titre (demande de l'utilisateur) | `plugins/atelier/lib/overview-page.mjs` | corrigé (237b42a), spec amendée (AC-49) |
| RD59. Sous le tri par favoris, une étoile cliquée ne déplace pas sa ligne (demande de l'utilisateur) | `plugins/atelier/lib/overview-table-script.mjs` | corrigé (237b42a), spec amendée (AC-45) |
| RD60. « À propos » aligne des phrases au lieu d'un tableau (demande de l'utilisateur) | `plugins/atelier/lib/overview-page.mjs` | corrigé (237b42a), spec amendée (AC-24) |
| RD61. Les en-têtes se confondent avec les lignes blanches (demande de l'utilisateur) | `plugins/atelier/lib/overview-page.mjs` | corrigé (237b42a), spec amendée (AC-53) |
| RD62. Les relations n'ont pas de couleur (demande de l'utilisateur) | `plugins/atelier/lib/overview-page-relations.mjs` | corrigé (237b42a), spec amendée (AC-52) |
| RD63. Rien n'efface d'un coup les tris et filtres des colonnes (demande de l'utilisateur) | `plugins/atelier/lib/overview-table-script.mjs` | corrigé (237b42a), spec amendée (AC-32, AC-44, AC-47, AC-51) |
| RD64. Colonne « Historique » : période peu claire, contenu non centré (demande de l'utilisateur) | `plugins/atelier/lib/overview-page-work-items.mjs` | corrigé (237b42a), spec amendée (AC-21, AC-42) |
| RD65. Les puces alourdissent la colonne « Causes » (demande de l'utilisateur) | `plugins/atelier/lib/overview-page-work-items.mjs` | corrigé (237b42a), spec amendée (AC-54) |

- Informations :
  - Sans JavaScript, la phrase des chantiers à l'arrêt précède tous les chantiers signés : prévu par la spec et dit sur le site.
  - Les formes au singulier (1 jour) n'ont pas de test.
  - La clé `lastCommit` de `PROBLEMS_PAGE_TEXTS` n'a plus d'appelant, dès avant cette série.
  - Après « Effacer les critères ci-dessus » au clavier, le focus revient au corps de la page (`decisions.md`).
  - Contraste du nombre dans son badge : 4,75 au moins (AA demande 4,5).
  - Vérifié dans Chromium ; Firefox et Safari non vérifiés.
- Bilan de la revue : revue demandée par la sixième série d'ajustements de l'utilisateur, sur son seul diff ; aucun bloquant ni décision ; RD42 à RD53 réalisés, sans régression. RD56 à RD65 viennent de l'utilisateur, en essayant la page corrigée.

## Revue 8 : chantier : 2026-12-30
- Commit revu : a16f0feb6bcc8738db98e63931e53cef88845467
- Base : 43cfdd2dad49a93765f2000263c5e56ef2749f62
- Corrections depuis la revue 7 : c399e78 (RD54), f3c1f6d (RD55), 692b070 (tests), 237b42a (RD56 à RD65)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD66. Un commentaire dit facultatif le bouton « Effacer les tris », que le script exige | `plugins/atelier/lib/overview-table-script.mjs` | corrigé (6df0b14) |
| RD67. À l'ouverture, les chantiers clos sont masqués sans qu'aucune pastille ne le montre (demande de l'utilisateur) | `plugins/atelier/lib/overview-table-script.mjs` | corrigé (a896a04), spec amendée (AC-32, AC-34, AC-36, AC-38, AC-44, AC-47) |
| RD68. « Causes » et « Traitée par » citent des chantiers sans pouvoir être filtrées (demande de l'utilisateur) | `plugins/atelier/lib/overview-page-table.mjs` | corrigé (a896a04), spec amendée (AC-55) |
| RD69. En-têtes de colonne et liens de « Documents » non centrés (demande de l'utilisateur) | `plugins/atelier/lib/overview-page-table.mjs` | corrigé (a896a04), spec amendée (AC-21) |

- Informations :
  - Sous le tri par favoris, la ligne d'une étoile cliquée peut partir hors de l'écran ; au clavier, la tabulation repart de sa nouvelle place (conforme à l'AC-45).
  - En couleurs forcées, la flèche de tri est un carré plein, comme avant cette série ; `aria-sort` donne le sens.
  - `overview-table-script.mjs` est à 400 lignes juste (`decisions.md`).
  - Ligne de base des liens d'effacement identique à celle de « Lignes affichées » (mesurée) ; contraste du nombre dans son badge : 5,72 au moins.
  - Vérifié dans Chromium ; Firefox et Safari non vérifiés.
- Bilan de la revue : revue demandée par la septième série d'ajustements de l'utilisateur, sur son seul diff ; aucun bloquant ni décision ; RD54 à RD65 réalisés, sans régression. RD67 à RD69 viennent de l'utilisateur, après sa validation, que l'amendement rend obsolète.
- Validée par : utilisateur (revue du chantier : validée par l’utilisateur)

## Revue 9 : chantier : 2026-12-30
- Commit revu : 9656d61cf418ee73f2564fba277b788de740809d
- Base : 43cfdd2dad49a93765f2000263c5e56ef2749f62
- Corrections depuis la revue 8 : 6df0b14 (RD66), 6f188e3 et b5b0662 (tests), a896a04 (RD67 à RD69)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD70. « Ouverts » et « Livré » ne peuvent pas se choisir ensemble (demande de l'utilisateur) | `plugins/atelier/lib/overview-table-script.mjs` | corrigé (84f7ff6), spec amendée (AC-32, AC-36) |
| RD71. Rien ne montre quels états « Ouverts » réunit (demande de l'utilisateur) | `plugins/atelier/lib/overview-page-work-items-filters.mjs` | corrigé (84f7ff6), spec amendée (AC-56) |
| RD72. « Causes » ne se trie ni par ID ni par numéro (demande de l'utilisateur) | `plugins/atelier/lib/overview-page-work-items.mjs` | corrigé (84f7ff6), spec amendée (AC-37) |
| RD73. « Chantier » et « Chantier lié » des relations sans filtre d'en-tête (demande de l'utilisateur) | `plugins/atelier/lib/overview-page-relations.mjs` | corrigé (84f7ff6), spec amendée (AC-27, AC-39) |
| RD74. « Type » et « Auteur » de « Sans chantier » sans tri, « Auteur » sans filtre (demande de l'utilisateur) | `plugins/atelier/lib/overview-page-unattached.mjs` | corrigé (84f7ff6), spec amendée (AC-57) |

- Informations :
  - Libérer le dernier état choisi montre tous les chantiers, sans revenir à « Ouverts » : prévu par la spec.
  - Le tableau des chantiers demande 1213 px de large quand les clos sont montrés ; en dessous, la page défile. L'onglet « Relations » défile à cause du graphe, comme avant cette série.
  - Une ligne de commentaire de `overview-table-script.mjs` dépasse la largeur de ses voisines ; dans la skill, « champ « Causes » de même » est loin de ce qu'il rappelle.
  - `overview-page-table.test.mjs` est à 400 lignes juste.
  - Vérifié dans Chromium ; Firefox et Safari non vérifiés.
- Bilan de la revue : revue demandée par la huitième série d'ajustements de l'utilisateur, sur son seul diff ; aucun point du relecteur ; RD66 à RD69 réalisés, sans régression. RD70 à RD74 viennent de l'utilisateur, à la demande de validation.

## Revue 10 : chantier : 2026-12-30
- Commit revu : b2979cfed1d293630f8b1e02546e39d7960dda01
- Base : 43cfdd2dad49a93765f2000263c5e56ef2749f62
- Corrections depuis la revue 9 : 9b4d3de (tests), 84f7ff6 (RD70 à RD74)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD75. L'en-tête du script des listes de choix ignore le champ « Auteur » | `plugins/atelier/lib/overview-choices-script.mjs` | corrigé (f2a43de) |

- Informations :
  - À 1280 px, le haut du cadre d'« Ouverts » est à 2 ou 3 px du trait du bandeau ; plus étroit, la rangée se replie et reste utilisable.
  - En couleurs forcées, le cadre reste visible mais n'est pas plus marqué quand « Ouverts » est choisie ; son libellé en gras le dit.
  - L'onglet « Relations » défile en largeur à cause du graphe, comme avant cette série.
  - Un nom d'auteur en forme d'identifiant (« claude-2 ») se cherche par égalité exacte, comme dans les autres champs.
  - `overview-page-table.test.mjs` est à 400 lignes juste.
  - Vérifié dans Chromium ; Firefox et Safari non vérifiés.
- Bilan de la revue : revue demandée par la neuvième série d'ajustements de l'utilisateur, sur son seul diff ; aucun bloquant ni décision, une correction de forme sur des commentaires ; RD70 à RD74 réalisés, sans régression.
- Validée par : utilisateur (revue du chantier : validée par l’utilisateur)

## Revue 11 : chantier : 2026-12-31
- Commit revu : 708f2036c07574d3bc98fb5a063c90b5f63d4f98
- Base : 43cfdd2dad49a93765f2000263c5e56ef2749f62
- Corrections depuis la revue 10 : f2a43de (RD75), 7d7c7e8 (passe de simplification)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD76. Un commentaire orphelin et un périmé après la passe | `plugins/atelier/lib/overview-page-popup.mjs`, `overview-page-texts.mjs` | corrigé (a1d0b58) |
| RD77. Deux champs de chantier gardent l'ancienne construction | `plugins/atelier/lib/overview-page-table.mjs`, `overview-page-follow-ups.mjs`, `overview-page-work-items-filters.mjs` | corrigé (a1d0b58) |

- Informations :
  - HTML identique à l'octet près avant et après la passe, sur cinq modèles, puis de nouveau après RD77, sur deux.
  - `startTable` reste entière : elle se lit par petites fonctions nommées. Si son fichier approche encore 400 lignes, la lecture des lignes en sort la première.
  - `overview-page-history.mjs` garde sa propre `Map` de titres : partager celle des tableaux créerait un cycle d'imports.
- Bilan de la revue : revue demandée par la passe de simplification que l'utilisateur a voulue avant la livraison ; aucun bloquant, aucun comportement changé. La correction de RD77 a été essayée par le relecteur, puis non relue après son écriture.
- Validée par : utilisateur (revue du chantier : validée par l’utilisateur)
