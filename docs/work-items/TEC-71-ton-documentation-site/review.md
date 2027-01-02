# Revue : TEC-71 Ton de documentation pour le site

<!-- Écrit par /atelier:review : une section par revue (passage du reviewer), la plus récente en dernier.
Portée : « tranche N » (diff de la tranche), « chantier » (revue transversale après la dernière tranche), ou rien pour un chantier à tranche unique ou une revue d'ensemble d'EPIC (`## Revue 1 : …`). Les revues d'une même portée sont numérotées (`## Revue 1 : tranche 1 : …`, `## Revue 2 : tranche 1 : …`) ; une revue 2 ou suivante (relance) ajoute sous la base une ligne `- Corrections depuis la revue <n> : <commits>`.
Points : RB1, RB2… (bloquants) et RD1, RD2… (à discuter), numérotés en continu sur tout le chantier ; prochains numéros par `atelier review-ids`. Cellule « Point » : `RB2. Intitulé` ; un point encore ouvert repris dans une revue suivante : `RB2 (repris). Intitulé` ; un point qui change de gravité : `RB4 (ex-RD3). Intitulé`. Aucun point : `Aucun`.
Traitement d'un point, la cellule commence par l'un de ces mots-clés : corrigé (commit), test ajouté, spec amendée, exception acceptée (par qui, pourquoi), écarté (pourquoi), reporté (autre chantier, suite `Fn` de la section « Suites » du bilan, ou `reporté (tranche N)`), requalifié (`requalifié (RB4)`), sans objet. Une cellule vide ou sans mot-clé laisse le point ouvert : `atelier set-reviewed` et `atelier close-check` refusent alors.
Informations : remarques du relecteur sans rien à trancher, sans identifiant ; elles s'écrivent en texte libre sous les tableaux, jamais dans un tableau. -->

## Revue 1 : tranche 1 : 2026-12-14
- Commit revu : a804ca5
- Base : fc204ac (merge-base avec origin/main)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD1. Ligne de portée projet absente de l'entrée de l'ADR 0049 | `decisions.md:46` | corrigé (9a5b841) |
| RD2. Le statu quo prête au site un tutoiement qu'il n'a pas | `adr/0049-style-d-ecriture-du-site.md:58` | corrigé (9a5b841) |
| RD3. Chiffre du Contexte périmé (125 « vous », plus de 300 au 2026-12-14) | `adr/0049-style-d-ecriture-du-site.md:15` | corrigé (9a5b841) |
| RD4. Conséquence négative qui relève du chantier (conflits de fusion) | `adr/0049-style-d-ecriture-du-site.md:71` | corrigé (9a5b841) |
| RD5. Limites du garde-fou peut-être fausses pour le front matter et les encadrés `:::` | `adr/0049-style-d-ecriture-du-site.md:50` | reporté (tranche 2) : aligner l'ADR sur ce que lit réellement `docs-style.test.mjs`, décidé par Didier |
| RD6. Garde-fou justifié par la « catégorie C » d'EPIC-55, repère éphémère | `adr/0049-style-d-ecriture-du-site.md:46` | corrigé (9a5b841) : règle durable, le garde-fou reste tant que l'ADR est en vigueur ; option (a) choisie par Didier |

- Informations :
  - `plan.md` cite encore `docs/adr/0040-<slug>.md` ; le passage à 0049 est tracé dans `decisions.md` du 2026-12-14.
  - `plan.md` présente le lien de nav `/projet/installation#mettre-a-jour` comme non contrôlé, alors que `docs-contracts.test.mjs` (TEC-76) lit les liens de `config.mjs`.
  - La ligne de `CLAUDE.md` cite `test/docs-style.test.mjs`, écrit en tranche 2 : attendu.
  - La spec et `decisions.md` (2026-12-05) parlent d'un statut « proposée » ; le modèle d'ADR n'écrit plus de statut, l'emplacement le donne.
  - Les exceptions en « ez » sont figées à quatre mots dans l'ADR : à ajuster si la tranche 2 en trouve d'autres.
- Bilan de la revue : aucun bloquant ; quatre corrections directes et RD6 corrigés en un commit, RD5 reporté à la tranche 2.

## Revue 1 : tranche 2 : 2026-12-14
- Commit revu : a8ec4ff
- Base : 1fb2b92 (slice_base)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD5 (repris). Limites du garde-fou encore inexactes pour `config.mjs` et les titres hors `#` | `adr/0049-style-d-ecriture-du-site.md:50` | corrigé (a5d6817), reporté de la tranche 1 |
| RD7. Masquage des blocs de code recopié alors que `visibleLines` existe dans `lib/common.mjs` | `plugins/atelier/test/docs-style.test.mjs:56` | corrigé (c95e2ee) : import de `visibleLines`, bloc ou commentaire non refermé refusé ; option (a) choisie par Didier |
| RD8. Titre dont le « ? » est suivi de balisage non détecté | `plugins/atelier/test/docs-style.test.mjs:83` | corrigé (c95e2ee) : titre jugé sur son texte affiché ; option (a) choisie par Didier |

- Informations :
  - Code en ligne mal masqué dans trois cas exotiques (backticks non refermés, échappés, backtick dans l'info d'un bloc) ; aucun sur le site.
  - Un BOM en tête de fichier empêcherait de détecter un titre en « ? » en première ligne ; aucun fichier du site n'en a.
  - Faux positifs possibles, tous bruyants : code en ligne sur deux lignes, commentaire YAML `# … ?` dans le front matter, nom propre en « ez », « rendez-vous ».
  - `dist` et `cache` sont sautés où qu'ils soient ; le seuil de 34 pages rend toute perte bruyante.
  - Tant que `PAGES_NOT_YET_REWRITTEN` liste les 34 pages, le test ne contrôle aucune page réelle : voulu jusqu'à la tranche 9.
  - Le test de liste périmée est juste ; doublon ou page propre restée dans la liste non signalés (écarté par `decisions.md`).
  - La spec §3 décrit les limites plus largement que la réalité ; l'ADR fait foi.
  - Le commit 4aacdc1 ne touche que l'en-tête de la spec.
- Bilan de la revue : aucun bloquant ; RD5 repris et RD7, RD8 corrigés, relance sur les corrections.

## Revue 2 : tranche 2 : 2026-12-14
- Commit revu : 704741e
- Base : 1fb2b92 (slice_base)
- Corrections depuis la revue 1 : c95e2ee, a5d6817

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD9. Limites de l'ADR 0049 inexactes sur les commentaires HTML ; refus d'un bloc non refermé non documenté | `adr/0049-style-d-ecriture-du-site.md:52` | corrigé (a3ab1c5) : correction de forme, sans nouvelle relance |

- Informations :
  - RD5, RD7 et RD8 jugés réglés ; marqueurs identiques avant et après la correction sur les 34 pages (mêmes lignes, mêmes 13 titres).
  - La spec dit « hors blocs de code et code en ligne » alors que les commentaires HTML en début de ligne sont aussi ignorés : écart consigné dans `decisions.md`, amendement d'une ligne possible à la clôture.
  - Les directives `<!--@include: …-->` sont lues comme des commentaires ; sur le site, elles sont dans des blocs à 4 backticks.
  - Un titre dont le « ? » est dans du HTML en ligne n'est pas détecté ; couvert par la revue page par page.
  - Les tests modifiés par c95e2ee appartiennent à cette tranche (aucun gel).
- Bilan de la revue : aucun bloquant ni décision ; RD9 corrigé.

## Revue 1 : tranche 3 : 2026-12-22
- Commit revu : 033c26e
- Base : a3ab1c5 (slice_base)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD10. Libellé « Destinataires » suivi d'une phrase qui ne s'accorde plus | `site/guide/commande-reduite.md:36` | corrigé (c7e3f10) |
| RD11. Ligne de portée projet absente de l'entrée d'étalonnage | `decisions.md:79` | corrigé (43432ea) |
| RD12. Gras de première apparition : termes clés et caractère obligatoire non fixés | `adr/0049-style-d-ecriture-du-site.md:34` | corrigé (43432ea) : admis, jamais exigé, termes du glossaire ; option (a) choisie par l'utilisateur |
| RD13. Règles de l'ADR 0049 plus larges que le §1 de la spec (première apparition, libellés) | `spec.md` §1, AC-1 | spec amendée (7323749), reporté de la tranche 3 à la tranche 9 : un seul amendement, avec l'écart sur les commentaires HTML (revue 2 de la tranche 2) ; option (b) choisie par l'utilisateur |
| RD14. « Challenge, valide » ambigu à la troisième personne | `site/guide/vue-ensemble.md:76` | corrigé (c7e3f10) : information du reviewer, traitée avec l'accord de l'utilisateur |

- Informations :
  - « Méthode d'abord, outil ensuite » (`pourquoi.md`) garde une tournure de slogan ; conforme.
  - « Public visé » (`pourquoi.md`) : deux puces sur trois ont un libellé en gras ; conforme.
  - Si le H1 « Ce qui reste humain » (`agent/responsabilites.md`) change en tranche 7, son entrée dans `config.mjs` doit suivre : non noté au plan, non contrôlé par un test.
  - Le lien de `reference/limites.md:66` vers « Le risque d'une commande trop étroite » reste valide.
- Bilan de la revue : aucun bloquant ; RD10, RD11, RD12 et RD14 corrigés, RD13 reporté à la tranche 9, relance sur les corrections.

## Revue 2 : tranche 3 : 2026-12-22
- Commit revu : 262d9a1
- Base : a3ab1c5 (slice_base)
- Corrections depuis la revue 1 : c7e3f10, 43432ea

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Informations :
  - RD10, RD11, RD12 et RD14 jugés réglés, sans régression.
  - `cycle/conception.md:22` porte encore le titre « Votre rôle : challenger » : à accorder avec « Met à l'épreuve » en tranche 5, qui réécrit cette page.
  - `npm run build` non relancé sur les corrections (ni lien, ni titre, ni ancre touchés) ; il passait sur 033c26e.
- Bilan de la revue : aucun point.

## Revue 1 : tranche 4 : 2026-12-22
- Commit revu : cc7b0df
- Base : 3fd8b9b (slice_base)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD15. Tournure orale « quand c'est oui » laissée | `site/fondations/types.md:27` | corrigé (9d9eae2) |
| RD16. Double deux-points après le retrait du gras de « Migration » | `site/fondations/chantier.md:53` | corrigé (9d9eae2) : étiquette retirée |
| RD17. Possessifs ambigus après le passage de « vous » à « l'utilisateur » | `site/fondations/supervision.md:26`, `:66` | corrigé (9d9eae2) |

- Informations :
  - `chantier.md:59` et `types.md:41` gardent un léger ton oral ; conformes (« on » impersonnel admis).
  - `principes.md:15` garde « une validation humaine », opposée à « contrôle automatique » ; conforme.
  - `chantier.md:71` garde « décision humaine » dans un bloc de code, non touché (décision de la tranche 3).
  - Les pages hors Fondations ne changent que par leurs liens ; leur ton relève des tranches 5, 6, 7 et 9.
  - L'en-tête de la spec gagne deux champs vides écrits par la CLI, sans lien avec la réécriture.
- Bilan de la revue : aucun bloquant ni décision ; RD15, RD16 et RD17 corrigés, relance sur les corrections.

## Revue 2 : tranche 4 : 2026-12-22
- Commit revu : 8ebfe02
- Base : 3fd8b9b (slice_base)
- Corrections depuis la revue 1 : 9d9eae2

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Informations :
  - RD15, RD16 et RD17 jugés réglés, sans régression.
  - `npm run build` non relancé sur les corrections (ni lien, ni titre, ni ancre touchés) ; il passait sur cc7b0df.
- Bilan de la revue : aucun point.

## Revue 1 : tranche 5 : 2026-12-22
- Commit revu : 445f36d
- Base : fcfcc56 (slice_base)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD18. Possessif ambigu : « porte son accord » | `site/cycle/implementation.md:71` | corrigé (94f07fd) |
| RD19. Puces « Ce n'est pas… » sans sujet sous « Portée de la signature » | `site/cycle/signature.md:38` | corrigé (94f07fd) |
| RD20. Gras laissé hors de la tête d'un élément de liste | `site/cycle/intention.md:33` | corrigé (94f07fd) |
| RD21. Quatre tournures orales laissées | `site/cycle/implementation.md:38`, `:58`, `conception.md:41`, `tests.md:136` | corrigé (94f07fd) |
| RD22. « Avec atelier » et « Sans le plugin » hors de la règle des titres | `adr/0049-style-d-ecriture-du-site.md`, `site/cycle/*.md` | corrigé (92d84c7) : titres gardés, exception écrite dans l'ADR ; option (a) choisie par l'utilisateur |

- Informations :
  - `intention.md:59` : « qui peut lire ou écrire quoi » devenu « droits de lecture et d'écriture », un peu moins explicite ; l'idée reste.
  - `signature.md:3` : slogan « Rien de plus, mais rien de moins » supprimé, conforme à AC-2.
  - `implementation.md:71` : « citées dans le résumé » est fidèle à la skill `build`.
  - `plan.md` cite encore les anciennes ancres `ou-ranger-les-tests` et `ou-ranger-le-code` ; aucun lien restant hors de `docs/work-items/`.
  - Les autres titres hors règle repérés sont sur des pages des tranches 6 à 8.
  - La résolution du conflit de `supervision.md` (fusion de FEAT-126) est jugée juste.
- Bilan de la revue : aucun bloquant ; cinq points corrigés, relance sur les corrections.

## Revue 2 : tranche 5 : 2026-12-22
- Commit revu : dff81d3
- Base : fcfcc56 (slice_base)
- Corrections depuis la revue 1 : 94f07fd, 92d84c7

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD23. L'exception des titres repères cite « Sans le plugin », présent sur une seule page | `adr/0049-style-d-ecriture-du-site.md:33`, `site/cycle/intention.md:75` | corrigé (0779909, 1a83ebb) : exemple retiré, titre renommé ; option (a) choisie par l'utilisateur, sans troisième revue |

- Informations :
  - RD18, RD19, RD20 et RD21 jugés réglés, sans régression ; RD22 réglé pour « Avec atelier », le reste repris par RD23.
  - `tests.md:136` : le « elle » qui suit « la spec est commitée aussitôt » désigne la commande mais peut se lire « la spec » ; ambiguïté antérieure au chantier.
  - `installation.md:29` « Dans une session cloud » (tranche 7) est un complément non répété ; le renommer obligera à corriger les liens qui visent son ancre.
  - L'entrée de la tranche 9 dans `plan.md` ne cite ni l'amendement de RD13 ni celui des titres repères ; ils ne sont notés que dans `review.md` et `decisions.md`.
- Bilan de la revue : aucun bloquant ; RD23 corrigé, sans nouvelle relance.

## Revue 1 : tranche 6 : 2026-12-22
- Commit revu : 3263544
- Base : b7e3d4e (slice_base)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD24. « Aujourd'hui lancées une à une », ajout inexact qui contredit l'autopilot | `site/cycle/correction.md:29`, `decisions.md` | corrigé (f7a653a, c4f407b) : ajout retiré |
| RD25. « Correction de la cause ou du symptôme » ne pose plus l'alternative | `site/cycle/correction.md:36` | corrigé (f7a653a) |
| RD26. Possessif et pronom ambigus après le passage de « vous » à « l'utilisateur » | `site/cycle/revue.md:144`, `site/cycle/cloture.md:48` | corrigé (f7a653a) |
| RD27. « Sinon, il faut revenir à la revue » renvoie à la mauvaise condition | `site/cycle/cloture.md:17` | corrigé (f7a653a) |

- Informations :
  - `correction.md:8-9` : deux étapes entièrement en gras, libellés d'étape sans texte ; conforme.
  - `cloture.md:56-57` : deux puces sur onze commencent par du gras ; conforme, comme « Public visé » en tranche 3.
  - Léger ton oral antérieur au chantier (« grossit vraiment », « se relit vraiment », « une base qui bougeait ») ; aucune règle de l'ADR 0049 enfreinte.
  - `revue.md:122` et `:135` : sans leurs étiquettes, ces règles se repèrent un peu moins vite ; choix consigné.
- Bilan de la revue : aucun bloquant ni décision ; quatre points corrigés, relance sur les corrections.

## Revue 2 : tranche 6 : 2026-12-22
- Commit revu : 06f94b5
- Base : b7e3d4e (slice_base)
- Corrections depuis la revue 1 : f7a653a, c4f407b

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Informations :
  - RD24, RD25, RD26 et RD27 jugés réglés, sans régression.
- Bilan de la revue : aucun point.

## Revue 1 : tranche 7 : 2026-12-22
- Commit revu : b58edbd
- Base : 734f778 (slice_base)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD28. « Le seul ajout prévu à un bilan clos » est inexact en compagnon | `site/cycle/cloture.md:41`, `decisions.md` | corrigé (be668b0, e89a1a2) : portée limitée à la section « Suites » |
| RD29. Le plan décrit encore les sections retirées | `plan.md`, tranches 7 et 8 | corrigé (e89a1a2) |
| RD30. Pronom ambigu, « Si la réponse est non, la supprimer » | `site/projet/pret-pour-ia.md:11` | corrigé (be668b0) |
| RD31. Les deux questions du critère d'ADR ne sont pas citées | `site/projet/pret-pour-ia.md:102` | corrigé (be668b0) |
| RD32. « Une seule ligne » perdu avec le gras | `site/projet/pret-pour-ia.md:51` | corrigé (be668b0) |
| RD33. « Interdiction de l'IA », la condition a disparu | `site/agent/collaborer.md:27` | corrigé (be668b0) |
| RD34. Titre « Une session = un chantier », ni infinitif ni groupe nominal | `site/agent/sessions.md:3` | corrigé (be668b0) |

- Informations :
  - `compagnon.md:8` : « dès que c'est possible » remplace « toujours […] quand c'est possible » ; sens conservé.
  - `modes.md:3` : « le modèle de sa session » peut désigner l'utilisateur ou l'agent ; c'est la même session.
  - `collaborer.md:19` : « Les questions à poser avant » couvre aussi trois consignes ; antérieur au chantier.
  - `compagnon.md:70` : participe mal rattaché (« Lancé dans un dossier enregistré…, le démarrage de session dit… ») ; antérieur au chantier.
  - L'ADR 0037 ne dit pas combien de temps une section « Mise à jour vers X.Y » reste ; le retrait ne le contredit pas.
- Bilan de la revue : aucun bloquant ni décision ; sept points corrigés, relance sur les corrections.

## Revue 2 : tranche 7 : 2026-12-22
- Commit revu : aecb5ab
- Base : 734f778 (slice_base)
- Corrections depuis la revue 1 : be668b0, e89a1a2

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Informations :
  - RD28 à RD34 jugés réglés, sans régression.
  - `decisions.md` ne cite pas les deux questions du critère d'ADR parmi celles mises entre guillemets ; l'ADR 0049 règle déjà ce cas.
  - `sessions.md` : le titre « Une session par chantier » est repris par sa première puce ; redite sans perte de sens.
- Bilan de la revue : aucun point.

## Revue 1 : tranche 8 : 2026-12-22
- Commit revu : ebc6e90
- Base : 259f7d5 (slice_base)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD35. Règle perdue avec la section 0.11, `/atelier:init` ajoute sans retirer | `site/reference/configuration.md:201`, `decisions.md` | corrigé (db8a8da, f3d407b) : phrase ajoutée |
| RD36. Quatre pronoms ou possessifs ambigus après le passage de « vous » à « l'utilisateur » | `site/reference/configuration.md:44`, `site/reference/limites.md:41`, `:54`, `:114` | corrigé (db8a8da) |
| RD37. Double deux-points, « atelier ne fusionne rien : la fusion se fait avec git » | `site/reference/limites.md:169` | corrigé (db8a8da) |

- Informations :
  - `configuration.md:170` : « Ce qu'elle reçoit » reste à côté d'« Usage » ; conforme.
  - `limites.md:62-64` : phrases entières en gras en tête de puce, choix consigné ; à préciser peut-être dans l'ADR 0049 en tranche 9.
  - `configuration.md:100` : « tous les clients de l'utilisateur » (applications) peut se lire comme ses clients au sens de `compagnon.md` ; antérieur au chantier.
  - `limites.md:46` et `:156` : phrases à deux deux-points, antérieures au chantier.
  - `commandes.md` et `nomenclature.md` gardent des « vous » et des en-têtes en question : tranche 9.
- Bilan de la revue : aucun bloquant ni décision ; trois points corrigés, relance sur les corrections.

## Revue 2 : tranche 8 : 2026-12-22
- Commit revu : 2d5c648
- Base : 259f7d5 (slice_base)
- Corrections depuis la revue 1 : db8a8da, f3d407b

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD38. L'exemple `workItemsDir` est faux, `/atelier:init` remplace cette ligne | `site/reference/configuration.md:201`, `decisions.md` | corrigé (357fbf4, d0d0807) : exemple retiré, option (a) choisie par l'utilisateur, sans troisième revue |

- Informations :
  - RD35 réglé sur le fond, RD36 et RD37 réglés, sans régression.
  - La phrase ajoutée ne vaut que pour la section du `CLAUDE.md`, donc hors compagnon, comme la phrase voisine ; `compagnon.md` décrit son cas.
  - `/atelier:init` n'écrit dans le `CLAUDE.md` qu'après accord, ce que la phrase ne précise pas, comme la phrase voisine.
- Bilan de la revue : une décision, corrigée ; correction non relue par un indépendant, sur choix de l'utilisateur.

## Revue 1 : tranche 9 : 2026-12-22
- Commit revu : 6252173
- Base : 6c4c1fa (slice_base)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD39. « Fusionner le remote dans la branche », l'infinitif nomme le mauvais objet | `site/reference/commandes.md:45` | corrigé (d505f34) |
| RD40. « Un chantier = un identifiant… », dernière phrase en équation du site | `site/fondations/chantier.md:5` | corrigé (d505f34) : information du reviewer, traitée avec l'accord de l'utilisateur |

- Informations :
  - RD13 jugé réglé : spec, ADR 0049 et test sont cohérents.
  - `templates.md:3` : « `/atelier:new` les remplit » vaut pour la spec, pas pour les autres templates ; inexactitude antérieure au chantier.
  - Le §1 de la spec garde « (mot des ADR) », retiré de l'ADR (AD7) ; sans effet, l'ADR fait foi.
  - « ADR 0049 acceptée par Claude » est le nom git de la session cloud ; l'entrée précise que l'accord vient de l'utilisateur.
  - Numéro 0049 absent d'`origin/main` et des autres branches connues ; à revérifier avant la fusion.
- Bilan de la revue : aucun bloquant ni décision ; deux points corrigés, sans seconde revue sur choix de l'utilisateur (la revue du chantier relit ces lignes).

## Revue 1 : chantier : 2026-12-22
- Commit revu : 36c2716
- Base : de4706f (base de fusion avec `origin/main`)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD41. Une phrase en équation reste sur le site (« 1 worktree = 1 branche… ») | `site/agent/sessions.md:29` | corrigé (ddf58b0) |
| RD42. Propriété `path` inutilisée dans le garde-fou | `plugins/atelier/test/docs-style.test.mjs:53` | corrigé (ddf58b0) : aucune assertion modifiée |

- Informations :
  - RD40 disait à tort « dernière phrase en équation du site » : il restait celle de RD41.
  - `commandes.md:63` (`atelier epic-lot --add`) garde « « Chantier » = l'enfant… » : correspondance entre colonnes et valeurs, pas une phrase ; laissée.
  - `limites.md:145` garde « (branche courante = branche par défaut, …) » : condition entre parenthèses, conforme.
  - « L'humain » (`commande-reduite.md:26`) et « l'utilisateur » (`configuration.md:18`) pour la même règle : admis par l'ADR 0049, la phrase oppose la personne à l'agent.
  - RD38, RD39 et RD40, non relus jusque-là, jugés justes.
  - Le site n'a plus de section « Mise à jour vers X.Y » en exemple ; la prochaine rupture recrée la sienne (ADR 0037).
  - Avant la fusion : `npm run version:patch`, et numéro 0049 à revérifier sur `origin/main`.
- Bilan de la revue : aucun bloquant ni décision ; deux points corrigés, non relus par un indépendant.
