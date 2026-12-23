# Décisions : TEC-71 Ton de documentation pour le site

<!-- Une entrée par décision, au moment où elle est prise. Court et brut : c'est un journal.
Une décision qui dépasse le chantier (choix de lib, convention, architecture) remonte en ADR.

## AAAA-MM-JJ : décision en une phrase
- Contexte : ce qui a posé la question
- Écarté : option, parce que raison
- Conséquence : ce que ça implique pour la suite
-->

## 2026-12-05 : garde-fou en tranche 2, avec une liste temporaire de pages exemptées
- Contexte : le test d'AC-4 échoue tant que toutes les pages ne sont pas réécrites, et le hook de fin de tour lance les tests.
- Écarté : garde-fou en dernier, parce qu'aucune vérification automatique pendant les tranches de réécriture et ancres cassées vues à la fin seulement ; garde-fou en premier sans liste, parce que `npm test` resterait rouge pendant six tranches.
- Conséquence : `PAGES_NOT_YET_REWRITTEN` se vide tranche par tranche et disparaît en tranche 9.

## 2026-12-05 : ADR écrit en tranche 1, accepté en tranche 9
- Contexte : les réécritures doivent suivre une règle écrite, mais le style doit pouvoir s'ajuster sur les premières pages.
- Écarté : ADR en fin de chantier, parce que les tranches de réécriture n'auraient pas de règle écrite à suivre.
- Conséquence : l'ADR reste « proposée » et ajustable jusqu'à la tranche 9.

## 2026-12-05 : une tranche par groupe de la barre latérale, Cycle et Référence coupés en deux
- Contexte : AC-2 (aucune règle perdue) n'est vérifiable qu'en relisant chaque page avant / après ; 31 pages en une revue seraient survolées.
- Écarté : une seule tranche de réécriture, parce que la revue d'AC-2 serait survolée ; fusionner les tranches 1-2 et 8-9, proposé et non retenu.
- Conséquence : neuf tranches, neuf revues.

## 2026-12-05 : détecteurs du garde-fou dans le fichier de test, tranche sans TDD
- Contexte : `plugins/atelier/test/**` est dans `testPaths` ; en TDD, la phase d'implémentation ne pourrait pas écrire les détecteurs.
- Écarté : détecteurs dans `scripts/` avec TDD, parce que du code qui ne sert qu'au test n'a pas à sortir du test.
- Conséquence : les détecteurs sont testés sur des textes d'exemple dans le même fichier.

## 2026-12-06 : recoupement avec EPIC-55 (tests du plugin)
- Contexte : EPIC-55 (signé, non planifié) retire les tests de formulation (catégorie C, dont ceux de `docs*.test.mjs` qui citent des phrases du site) et prévoit dans son AC-3 le contrôle des ancres du site selon la règle de VitePress, que la tranche 2 écrit aussi.
- Décision :
  - aucun test existant n'est modifié par TEC-71 : les phrases citées par les tests restent mot pour mot, sinon un enfant d'EPIC-55 serait bloqué par sa règle « aucune branche ouverte ne touche le fichier » ;
  - l'ADR du style (tranche 1) dit que le garde-fou vérifie des formes interdites par une règle durable, au sens du cadre d'EPIC-55, et non une formulation : il n'entre pas dans la catégorie C ;
  - le contrôle d'ancres de `docs-style.test.mjs` (dont `slugify`) est celui que l'enfant d'EPIC-55 chargé de l'AC-3 reprend, sans en écrire un second.
- Écarté : adapter les tests de formulation au fil de la réécriture (AC-6 le permet), parce que ces tests sont voués au retrait par EPIC-55 et que leur modification bloquerait ses enfants.
- Conséquence : à signaler au planner d'EPIC-55 ; si une phrase citée ne peut pas rester mot pour mot, la question revient à l'utilisateur avant toute modification de test.

## 2026-12-10 : le contrôle des ancres est celui de TEC-76, pas un second dans le garde-fou
- Contexte : la décision du 2026-12-06 prévoyait que l'enfant d'EPIC-55 chargé de son AC-3 reprendrait le contrôle d'ancres de TEC-71 ; TEC-76 l'a livré le premier (`[TEC-76 AC-2]`, `docs-contracts.test.mjs`, avec le `slugify` de VitePress).
- Écarté : garder un contrôle d'ancres dans `docs-style.test.mjs`, parce qu'il doublerait celui de TEC-76.
- Conséquence : spec amendée (AC-3 s'appuie sur ce test, AC-4 ne détecte plus que les marqueurs de ton) ; la tranche 2 s'allège ; le reste de la décision du 2026-12-06 tient (aucun test existant modifié).

## 2026-12-14 : ADR 0049, garde-fou décrit dans la Décision
- Contexte : tranche 1, rédaction de l'ADR du style ; le numéro 0040 prévu au plan était pris entre-temps, `atelier adr new` a réservé 0049.
- Décision : le garde-fou et ses limites forment une sous-section « Garde-fou » de la Décision, comme moyen de faire respecter la règle, et non une seconde décision.
- Écarté : un ADR séparé pour le garde-fou, parce qu'il ne se déferait pas indépendamment du style.
- Écarté : rejeter le vouvoiement sobre parce que « vous » serait indétectable, parce que l'argument vaut aussi contre le style retenu (citations en code en ligne).
- Conséquence : le style du site devient une règle de portée projet ; l'ADR reste proposé et ajustable jusqu'à son acceptation en tranche 9.
- Portée : projet, ADR 0049

## 2026-12-14 : garde-fou `docs-style.test.mjs` (tranche 2)
- Contexte : écriture du garde-fou d'AC-4 et reprise de RD5 (limites du garde-fou dans l'ADR 0049).
- Décision :
  - le HTML brut n'est pas masqué : le texte visible d'un SVG (`<title>`, `<desc>`, `<text>`) reste contrôlé ; le SVG et le `<style>` de `guide/vue-ensemble.md` ne déclenchent rien ;
  - le test lit chaque fichier entier, front matter et lignes `:::` compris : seul `site/.vitepress/config.mjs` échappe à tout contrôle, et le contrôle des titres ne porte que sur les titres en `#` (limites de l'ADR 0049 réécrites en conséquence, RD5) ;
  - le masquage des blocs de code (3 backticks ou plus, tildes) est celui de `visibleLines` (`lib/common.mjs`, comme `docs-contracts.test.mjs`) : une seule règle de clôture, normalisation NFC, seul un commentaire HTML qui commence en début de ligne est ignoré, jusqu'à la ligne de `-->` comprise ; le test ne garde que le masquage du code en ligne, et refuse une page dont un bloc de code ou un commentaire n'est pas refermé (il masquerait la fin de la page) ;
  - le titre est jugé sur son texte affiché : `{#ancre}`, `#` de clôture, lien, gras et italique de fin retirés avant de chercher le `?` (RD8) ;
  - un titre peut finir par `{#ancre}` ou un `#` de clôture ; `#hashtag ?` sans espace ou une ligne indentée de 4 espaces n'est pas un titre ;
  - les dossiers `node_modules`, `dist` et `cache` sont sautés par leur nom ;
  - aucun contrôle d'ancres (celui de TEC-76, décision du 2026-12-10).
- Écarté : masquer les balises HTML, parce qu'un `vous` dans un `<text>` ou un `<desc>` passerait.
- Écarté : un test qui exige qu'une page sans marqueur sorte de `PAGES_NOT_YET_REWRITTEN`, parce que la liste disparaît en tranche 9 et que chaque tranche de réécriture la vide de toute façon.
- Conséquence : une page ajoutée au site par un autre chantier est hors de la liste et fait échouer le garde-fou à la fusion de `main` ; elle est alors réécrite dans une tranche de TEC-71 (plan amendé).

## 2026-12-14 (Claude) : le garde-fou refuse aussi un commentaire HTML non refermé
- Contexte : RD7, assertion « aucun bloc non refermé » ajoutée au garde-fou.
- Décision : l'assertion passe par `unclosedBlockProblems` (`lib/common.mjs`), qui couvre les blocs de code et les commentaires HTML ; un commentaire ouvert masque lui aussi la fin de la page.
- Écarté : `hasUnclosedCodeBlock` seul, parce qu'il laisserait passer ce cas sans raison.

## 2026-12-21 : plan remis à jour après la fusion de `main` (FEAT-79, FEAT-89, FEAT-111, FEAT-119 livrés)
- Contexte : la fusion de `main` apporte `agent/autopilot.md` (FEAT-79, 35 pages) et `docs-slices-no-code.test.mjs` (TEC-64 AC-11), qui cite « sans livrable de code » dans `conception.md`, `revue.md`, `compagnon.md` ou `limites.md`, et `commandes.md` ; spec amendée le même jour (35 pages, ADR 0049).
- Décision : `autopilot.md` rejoint la tranche 7 (groupe « Travailler avec l'agent ») ; la tranche 3 l'ajoute à `PAGES_NOT_YET_REWRITTEN` et porte le seuil du garde-fou à 35 pages ; les phrases citées par TEC-64 AC-11 sont notées dans les tranches 5 à 9 ; le plan cite l'ADR 0049 et ne présente plus le lien de nav `#mettre-a-jour` comme non contrôlé (TEC-76).
- Écarté : une tranche à part pour `autopilot.md`, parce qu'elle appartient au groupe de la barre latérale déjà prévu en tranche 7.
- Conséquence : le garde-fou échoue entre la fusion et la tranche 3, qui le remet au vert.

## 2026-12-21 : étalonnage du style sur le guide (tranche 3)
- Contexte : première réécriture (`index.md`, `guide/*`, `config.mjs`) ; les choix non réglés par l'ADR 0049 fixent les tranches suivantes.
- Décision (arbitrages de l'utilisateur, reportés dans l'ADR 0049) :
  - « Pourquoi atelier ? » devient « Raison d’être » (H1, barre latérale, bouton d'accueil) ;
  - la première apparition d'un terme clé de la méthode dans une page compte comme l'endroit où il est défini : gras rendu à « chantier » et « spec » dans `pourquoi.md` ;
  - une mise en garde est un avertissement présenté comme tel ; une insistance dans le corps d'une phrase n'en est pas une (gras retiré) ;
  - la règle des titres vaut pour le libellé en tête d'un élément de liste ou de ligne de tableau : jamais interrogatif (« Quels fichiers » devient « Fichiers listés ») ;
  - le « on » impersonnel reste : ce n'est pas une adresse au lecteur (non écrit dans l'ADR).
- Décision (choix d'implémentation validés avec le commit) : colonne « Vous » de `vue-ensemble.md` devenue « L'utilisateur », cellules au présent (« Décide », « Signe »), comme la colonne « L'agent » ; titres adverbiaux et titres en « Ce que… » devenus des groupes nominaux ; gras de liste placé en tête de l'élément (« **Développeur seul** qui… ») ; étapes numérotées de `pourquoi.md` sans libellé créé ; « l'humain » seulement par opposition à l'agent ; un « vous » qui désigne le projet ou un outil remplacé par la chose elle-même ; puces conditionnelles au lieu de questions (« Si la spec signée s'avère… ») ; registre oral reformulé (« Quand c'est oui » devient « En TDD ») ; commentaires dans les blocs de code non touchés.
- Écarté : « Raisons d’être d’atelier » (lourd) et « Ce qu'apporte atelier » (proche d'une question indirecte) ; garder le gras d'insistance comme mise en garde, parce qu'il redeviendrait du gras dans les phrases ; retirer le gras de première apparition, parce que le premier contact avec le vocabulaire se ferait sans repère.
- Conséquence : les tranches 4 à 9 appliquent ces règles ; les libellés interrogatifs restants se traitent page par page.
- Portée : projet, ADR 0049

## 2026-12-22 : gras de première apparition admis, jamais exigé (tranche 3)
- Contexte : RD12, l'ADR 0049 laissait ouverte la liste des termes clés et ne disait pas si ce gras est obligatoire.
- Décision : ce gras est admis, jamais exigé, et les termes clés sont ceux du glossaire du site ; option (a) choisie par l'utilisateur.
- Écarté : gras obligatoire pour chaque terme du glossaire sur chaque page, parce qu'il ramènerait du gras dans les phrases et ferait reprendre les pages déjà réécrites ; ne rien préciser, parce que chaque tranche interpréterait à sa façon.
- Conséquence : les pages de la tranche 3 restent conformes telles quelles ; les tranches 4 à 9 ne sont pas tenues de mettre ce gras.
- Portée : projet, ADR 0049

## 2026-12-22 : choix de style des pages Fondations (tranche 4)
- Contexte : réécriture de `fondations/*` ; choix que l'ADR 0049 ne règle pas mot à mot.
- Décision :
  - les titres de `principes.md` écrits en phrases affirmatives deviennent des groupes nominaux (« Chaque transition a une porte » devient « Une porte à chaque transition »), selon la règle des titres ;
  - « **Migration.** » en tête de paragraphe (`chantier.md`) perd son gras : ce n'est aucun des quatre emplacements admis ;
  - une insistance qui ressemble à un avertissement (« jamais de rebase », « jamais versionné ») perd son gras ;
  - « l'humain dans la boucle » (`supervision.md`) devient « l'utilisateur dans la boucle » : la phrase ne l'oppose pas à l'agent.
- Écarté : garder les principes en phrases affirmatives, parce que la règle des titres (spec §1, ADR 0049) n'admet que l'infinitif et le groupe nominal.
- Conséquence : ancres changées dans `supervision.md`, liens corrigés dans `cycle/revue.md`, `cycle/tests.md`, `projet/installation.md` et `reference/commandes.md`.

## 2026-12-22 : choix de style des pages Cycle 1 à 5 (tranche 5)
- Contexte : réécriture de `intention`, `signature`, `conception`, `tests` et `implementation` ; choix que l'ADR 0049 ne règle pas mot à mot.
- Décision :
  - « **Objectif** : » en tête de page perd son gras : ce n'est aucun des quatre emplacements admis, comme « Migration » en tranche 4 ;
  - « Avec atelier » et « Sans le plugin » restent : ce sont des repères répétés d'une page à l'autre ;
  - les titres adverbiaux ou en question deviennent nominaux ou à l'infinitif (« Pourquoi signer ? » devient « Intérêt de la signature », « Et si un test manque ou s'avère faux ? » devient « Rouvrir les tests ») ;
  - « Votre rôle : challenger » devient « Mettre la proposition à l'épreuve », et le texte dit que cela revient à l'utilisateur ;
  - les questions utiles de `conception.md` sont citées entre guillemets, comme questions de l'utilisateur ; celles du non-fonctionnel (`intention.md`) deviennent des groupes nominaux ;
  - le prompt donné en exemple à la fin d'`intention.md` garde son impératif : c'est un texte à envoyer à Claude, pas une adresse au lecteur.
- Écarté : garder « Objectif » en gras comme libellé, parce qu'il introduit un paragraphe et non un élément de liste, une étape ou une ligne de tableau.
- Conséquence : `revue`, `cloture` et `amendement` suivent la même règle pour « Objectif » en tranche 6 ; ancres `ranger-les-tests` et `ranger-le-code`, liens corrigés dans `cycle/revue.md`.

## 2026-12-22 : titres repères admis comme compléments (tranche 5)
- Contexte : RD22, « Avec atelier » et « Sans le plugin » ne sont ni à l'infinitif ni des groupes nominaux, seules formes admises par l'ADR 0049.
- Décision : ces titres restent, et l'ADR 0049 admet un complément pour un titre repère, répété à l'identique d'une page à l'autre ; option (a) choisie par l'utilisateur.
- Écarté : les renommer (« Commande atelier », « Équivalent sans le plugin »), parce qu'une dizaine de titres et leurs ancres changeraient pour des repères courts et stables ; ne rien écrire, parce que l'ADR accepté contredirait le site.
- Conséquence : la tranche 6 garde ces titres (« Avec atelier aujourd'hui » de `correction.md` n'est pas répété à l'identique : à reprendre) ; la spec §1 suit en tranche 9, avec l'amendement de RD13.
- Portée : projet, ADR 0049

## 2026-12-22 : « Sans le plugin » sort de l'exception des titres repères (tranche 5)
- Contexte : RD23, la décision précédente citait « Sans le plugin » comme titre répété, alors qu'il n'existe que dans `intention.md` ; l'exemple contredisait la condition de l'ADR 0049.
- Décision : l'exception ne cite plus qu'« Avec atelier » et « Sans le plugin » devient « Équivalent sans le plugin » ; option (a) choisie par l'utilisateur, sans troisième revue.
- Écarté : nommer « Sans le plugin » dans l'ADR comme pendant d'« Avec atelier », parce que l'exception viserait un seul titre ; ne rien faire, parce que chaque tranche lirait la règle à sa façon.
- Conséquence : un complément isolé en titre n'est pas admis (« En équipe », « Dans un projet », « En pratique », « Dans une session cloud » : tranches 7 et 8).
- Portée : projet, ADR 0049

## 2026-12-22 : choix de style des pages Cycle 6, 7 et annexes (tranche 6)
- Contexte : réécriture de `revue`, `cloture`, `amendement`, `correction` et `debrayage` ; choix que l'ADR 0049 ne règle pas mot à mot.
- Décision :
  - « Avec atelier aujourd'hui » (`correction.md`) devient « Avec atelier », et « aujourd'hui » est retiré (RD24 : l'autopilot enchaîne déjà une partie des étapes) ; l'encadré « Bientôt » devient « Évolution prévue » ;
  - les questions de `correction.md` deviennent des groupes nominaux, sous le titre « Points à établir » ;
  - les étiquettes en tête de paragraphe (« Proportion », « Écart au plan », « Deux revues au plus ») sont retirées : la phrase qui suit dit la règle ;
  - un mot-clé de traitement cité dans une phrase s'écrit en code en ligne (`corrigé`, `écarté`), et reste en gras dans le tableau qui le définit ;
  - le gras reste là où un terme est défini : « base », « revue d'ensemble », « enfant correctif », « silencieux » et « bruyant », « option la moins chère ».
- Écarté : citer les questions de `correction.md` entre guillemets, parce que ni l'outil ni l'utilisateur ne les posent ; garder les étiquettes de paragraphe sans gras, parce qu'elles donneraient des phrases à deux deux-points.
- Conséquence : aucune ancre visée ailleurs ne change.

## 2026-12-22 : choix de style des pages Projet et Agent (tranche 7)
- Décision :
  - H1 « Ce qui reste humain » devient « La part de l'humain » (page et barre latérale), comme les autres titres en « Ce que… » depuis la tranche 3 ;
  - les compléments isolés deviennent nominaux ou infinitifs : « Sur votre machine » devient « Installation sur la machine », « Dans un projet » devient « Initialiser un projet », « En équipe » devient « Travailler en équipe », « Au quotidien » (`compagnon.md`) devient « Cycle d'un chantier en compagnon », « Indépendant de la supervision » devient « Un axe indépendant de la supervision » ; les liens vers ces titres suivent ;
  - les questions à poser au client (`collaborer.md`) et le test de suppression du `CLAUDE.md` (`pret-pour-ia.md`) sont cités entre guillemets : l'utilisateur les pose réellement ;
  - le gras reste sur les termes définis et les libellés de tête, et disparaît des phrases.
- Options écartées : garder « Ce qui reste humain », correct en soi mais seul de sa forme sur le site ; rendre les questions au client par des groupes nominaux, qui perdaient les alternatives.
- Raison : l'ADR 0049 ne règle pas ces cas ; les sections « Mise à jour vers 0.xx » sont retirées selon l'amendement du 2026-12-22, pas par choix de style.
- Règle déplacée : « Dans un bilan clos, ce sous-élément est le seul changement prévu à la section « Suites » » est ajouté à `cycle/cloture.md` (portée limitée par RD28 : en compagnon, `/atelier:close` peut ajouter le lien de la PR au bilan), seule règle encore actuelle des sections retirées d'`installation.md` qui ne se lisait pas ailleurs (convention de FEAT-45, sans contrôle).

## 2026-12-22 : choix de style des pages Configuration et Limites (tranche 8)
- Décision :
  - « Ce qu'atelier garantit » et « Ce qu'atelier ne garantit pas » deviennent « Garanties d'atelier » et « Limites d'atelier », « En pratique » devient « Précautions », « Au démarrage d'une session » devient « Démarrage d'une session », « Comment le titre est appliqué » devient « Application du titre » ;
  - l'encadré « Un garde-fou, pas une barrière » reste : c'est un groupe nominal ;
  - l'en-tête de colonne « Qui le modifie » devient « Modifié par » et le libellé « Où elle sert » devient « Usage » ;
  - le gras en tête d'un élément de liste reste quand c'est une phrase entière (« La commande réduite » de `limites.md`), et disparaît des mises en garde placées dans un paragraphe.
- Écarté : retirer le gras de ces phrases de tête, au motif qu'elles ne sont pas des libellés : elles nomment le risque que l'élément décrit.
- Sections « Mise à jour vers 0.11 », « 0.16 » et « 0.18 » de `configuration.md` retirées (amendement du 2026-12-22) : chaque règle encore actuelle se lit ailleurs (`reference/configuration.md`, « Conventions de branche et de commit » ; `reference/commandes.md`, `atelier check-commits` ; `reference/limites.md`, « La vérification des commits » ; `cycle/cloture.md`), sauf une, déplacée dans « Conventions de branche et de commit » (RD35) : `/atelier:init` ajoute les lignes absentes de la section « Process » sans retirer les anciennes, hors lignes de branche et de commits, qu'elle remplace (RD38 : le dossier des chantiers est sur la ligne de branche ; correction choisie par l'utilisateur, sans troisième revue).

## 2026-12-22 : choix de style des quatre dernières pages (tranche 9)
- Décision :
  - en-têtes de la nomenclature : « Ce qu'il désigne », « Où il vit » et « Comment le citer ailleurs » deviennent « Désignation », « Emplacement » et « Citation ailleurs » ; l'en-tête « Quand » des sous-agents (`commandes.md`) devient « Moment » ;
  - le gras reste, dans une cellule de tableau, sur le libellé qui ouvre un groupe (« Doublons », « Contrat », « Erreur ») ;
  - dans le glossaire, « humaine » reste dans « Porte », opposé à « automatique », et devient « de l'utilisateur » pour la signature, l'amendement et le verdict ;
  - les phrases en équation (« Un chantier = un dossier, une branche, une PR ») deviennent des phrases.
- Écarté : « Forme de citation » pour la dernière colonne de la nomenclature, parce que le titre perdait « ailleurs » (depuis un autre chantier).
- Conséquence : `PAGES_NOT_YET_REWRITTEN` et le test qui en contrôlait les entrées disparaissent ; le garde-fou couvre les 35 pages sans exemption.

## 2026-12-22 : phrase entière admise comme libellé en gras (tranche 9)
- Contexte : des listes déjà validées (les trois risques de la commande réduite, dans `limites.md`) ont pour libellé en gras une phrase entière ; l'ADR 0049 ne disait pas si elle compte comme libellé.
- Décision : l'ADR 0049 l'admet quand la phrase nomme la règle ou le risque que l'élément développe ; validé par l'utilisateur avec le commit de la tranche.
- Écarté : ne rien préciser, parce que chaque revue lirait la règle à sa façon.
- Portée : projet, ADR 0049

## 2026-12-22 : ADR 0049 précisé après sa relecture (AD1 à AD7)
- Contexte : relecture de l'ADR par `spec-critic` avant son acceptation ; aucun bloquant, sept points, tous corrigés sur décision de l'utilisateur.
- Décision : renvoi à l'ADR 0011, remplacé, repris vers l'ADR 0037 (AD1) ; gras admis sur le libellé d'un groupe dans une cellule (AD2) ; messages de l'outil et consignes à l'agent admis comme citations (AD3) ; tutoiement interdit et signalé comme non détecté par le test (AD4) ; exceptions et limites du test modifiables sans remplacer l'ADR (AD5) ; limites sur les titres complétées (AD6) ; « mot des ADR » retiré (AD7).
- Écarté : faire détecter le tutoiement par le test, parce que cela élargit AC-4 en fin de chantier ; une suite possible.
- Conséquence : le §1 de la spec, plus étroit, renvoie à l'ADR 0049 par amendement.
- Portée : projet, ADR 0049

## 2026-12-22 : ADR 0049 acceptée par Claude
- Accord donné par l'utilisateur dans la conversation ; « Claude » est le nom git de la session cloud, que la CLI recopie.
