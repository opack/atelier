---
id: FEAT-117
type: FEAT
title: Graphe des relations lisible
status: signed
branch: feat/FEAT-117-graphe-relations-lisible
created_at: 2026-12-11
signed_by: Opack
signed_at: 2026-12-11
rel_parent: EPIC-73
rel_origin: FEAT-87/F1
rel_depends_on: FEAT-151
---

# FEAT-117 Graphe des relations lisible

## 1. Contexte
<!-- Pourquoi maintenant ? Qui est concerné ? Quel problème (pas la solution) ?
Questions si manquant : quel problème utilisateur, observé où ? Que se passe-t-il si on ne fait rien ? -->
La page de `/atelier:overview` (FEAT-87) dessine un graphe SVG des relations entre chantiers, sous la liste texte. Sur ce dépôt, il est inutilisable (suite FEAT-87/F1, OD11) : il dépasse 1 500 px de large et la plupart des traits passent sous d'autres nœuds. L'utilisateur lit donc la vue d'ensemble comme des tableaux et du texte, alors que ce qu'il cherche d'un coup d'œil, c'est quels chantiers appartiennent à quel EPIC et lesquels en attendent d'autres.

Causes, lues dans `lib/overview-graph.mjs` et `lib/overview-page.mjs` :
- `rel_parent` est dessiné comme un trait, au même titre que `rel_depends_on` : un EPIC à huit enfants produit huit traits, qui forment l'essentiel du graphe.
- Les colonnes suivent l'ordre des chantiers dans le modèle, sans aucune réduction des croisements.
- Les traits sont droits d'un nœud à l'autre, même entre des rangs éloignés : ils traversent les nœuds des rangs intermédiaires.

Sans ce chantier, la page garde un graphe cassé jusqu'à l'app d'EPIC-85, et la liste texte reste la seule lecture possible des relations.

## 2. Description
<!-- Comportement attendu, du point de vue de l'utilisateur. Hors périmètre explicite.
Questions si manquant : qu'est-ce qui est hors périmètre ? Quelle est la plus petite version utile ? -->
Le graphe devient un diagramme de boîtes en couches, lu de gauche à droite.

**Chantiers dessinés** : est dessiné tout chantier extrémité d'une relation montrée (voir « Chantiers clos »), sauf un enfant clos dont le lien `parent` est la seule relation montrée. Sans aucun chantier dessiné, l'onglet « Relations » montre le tableau des relations seul, sans SVG.

**Cadres**
- Un **cadre** est dessiné pour tout chantier qui est le parent d'un chantier dessiné : il contient ses enfants, avec en tête son identifiant, son titre (tronqué, titre complet dans un `<title>` du cadre) et son statut. Un EPIC enfant d'un EPIC est un cadre dans le cadre. Le lien `parent` n'est plus dessiné comme un trait.
- Un chantier qui a plusieurs parents est placé dans le cadre du premier ; ses autres liens `parent` sont dessinés en trait. Un cycle de `parent` est rompu en ignorant, pour l'imbrication, le lien qui le ferme (le premier rencontré dans l'ordre du modèle) ; ce lien est dessiné en trait.
- Un parent absent des chantiers est un cadre en pointillé, avec son identifiant et « introuvable ».
- Un parent sans enfant dessiné est une boîte ordinaire ; s'il est ouvert et a des enfants clos non dessinés, sa boîte porte « + N clos ».
- L'**en-tête** d'un cadre est sa seule zone de texte (identifiant, titre tronqué, statut, « + N clos »), pas plus large qu'une colonne de rang ; le reste du bord supérieur n'en fait pas partie.
- Les chantiers sans parent dessiné sont dessinés hors de tout cadre, sous les cadres, dans les mêmes rangs.

**Rangs et ordre**
- Les rangs sont communs à tout le graphe et calculés par plus long chemin sur `depends-on` : le chantier attendu est dans un rang strictement à gauche de celui qui l'attend, y compris d'un cadre à l'autre.
- Un cadre occupe les rangs de ses descendants. Une dépendance dont une extrémité est un cadre contraint tous les descendants de ce cadre ; sa flèche s'attache à l'en-tête du cadre.
- Une dépendance entre un chantier et l'un de ses cadres ancêtres est dessinée mais ne contraint pas les rangs. Les cycles se cherchent sur les contraintes une fois étendues aux descendants des cadres ; un cycle est rompu en ignorant, pour les rangs, la dépendance entière qui le ferme (la première rencontrée dans l'ordre du modèle) ; elle est dessinée et routée comme les autres.
- Dans chaque rang, les membres d'un même cadre sont contigus, et deux cadres non imbriqués ne se chevauchent pas. L'ordre dans chaque rang est choisi pour réduire les croisements par un nombre fixé de balayages par barycentre (méthode classique en couches), en respectant la contiguïté des cadres.

**Traits**
- Toutes les relations dessinées (`depends-on`, `origin`, `replaces`, `parent` restant en trait) sont routées par un point de passage à chaque rang intermédiaire, y compris quand elles vont de droite à gauche ; un trait entre deux chantiers d'un même rang passe par le couloir voisin. Un trait entre dans un cadre et en sort par ses bords, dans les couloirs entre rangs : aucun trait ne traverse une boîte ni un en-tête de cadre. `origin` et `replaces` ne pèsent pas sur les rangs.
- La pointe d'une flèche est sur la cible de la relation, comme aujourd'hui : pour `depends-on`, sur le chantier attendu, en accord avec la légende « dépend de ». Une couleur et un style par relation, comme aujourd'hui.
- La légende montre un trait par relation dessinée en trait et un petit cadre pour « a pour parent », chacun de la couleur de sa relation.

**Chantiers clos**
- La règle actuelle des relations montrées reste (au moins une extrémité non close), avec une exception : le lien `parent` d'un enfant clos n'est pas dessiné. Un enfant clos d'un cadre n'est donc dessiné que s'il a une autre relation montrée ; l'en-tête du cadre indique « + N clos », N étant le nombre de ses enfants clos non dessinés.
- Un EPIC clos dont aucun descendant n'est ouvert n'a pas de cadre : il est dessiné en boîte s'il est l'extrémité d'une relation montrée, sinon il n'est pas dessiné. Ses enfants clos liés autrement sont dessinés hors cadre.
- Tout chantier clos dessiné l'est avec un remplissage gris unique (`CLOSED_FILL`), à la place de la couleur de son statut ; son statut reste écrit en texte.

**Tableau des relations** (FEAT-151) : il reste complet et inchangé, et reste la référence des tests et de l'accessibilité. Ses filtres n'agissent pas sur le graphe. La phrase « des traits peuvent passer sous un nœud » disparaît.

Hors périmètre :
- Toute interactivité (zoom, clic vers le détail, filtre, repli à la demande) : EPIC-85.
- Une disposition optimale : on réduit les croisements par une heuristique, sans garantie de minimum.
- Exposer la disposition dans le modèle JSON (decisions.md, 2026-12-11).
- Le reste de la page (tableaux, prêts et bloqués, suites).

## 3. Points techniques identifiés
<!-- Fichiers / couches concernés, contraintes, dépendances. Optionnel. -->
- `lib/overview-graph.mjs` (48 lignes) : `graphLayout(model)` reste pur et rend la disposition abstraite (cadres et leur imbrication, rangs, ordre dans chaque rang, points de passage des traits), sans coordonnées en pixels ; sa forme change (aujourd'hui `{ nodes: [{ id, rank, column, known }], edges }`). Les AC de disposition se testent sur elle ; ceux de géométrie (traversées, chevauchements) sur les rectangles et les tracés du SVG.
- `lib/overview-page.mjs` (356 lignes) : `graphSvg` passe aux cadres et aux traits brisés (`<polyline>` ou `<path>`). Le module approche les 400 lignes : sortir le rendu SVG dans `lib/overview-graph-svg.mjs` (convention de scission du dépôt).
- Aucun JavaScript pour le graphe : il est entièrement calculé à la génération.
- Aucune dépendance (ADR 0026) ; échappement par l'utilitaire unique de la page.
- Tests de FEAT-87 que la nouvelle disposition remplace, à l'étape tests : colonnes dans l'ordre des chantiers (remplacé par l'AC-4), rang 0 en haut et parent au-dessus de l'enfant (remplacés par les AC-1 à AC-3), décompte des `<line>` du SVG (remplacé par le décompte des tracés), forme de `graphLayout`, « un nœud par chantier relié » (remplacé par la règle des chantiers dessinés, AC-7 et AC-17) ; trait `parent` et phrase retirée. Les autres vérifications de ces tests (statut en texte, « introuvable », légende, `aria-describedby`, échappement) sont gardées.

## 4. Questions ouvertes
<!-- Questions à trancher avant ou pendant la conception. Les réponses vont dans decisions.md. Optionnel. -->
Aucune.

## 5. Critères d'acceptation
<!-- Format : - [ ] AC-1 : Étant donné …, quand …, alors …
Chacun vérifiable : par un test automatique, ou par le moyen observable que la spec nomme (revue, CI, déploiement, mesure). Penser aux cas limites : vide, doublon, hors-ligne, utilisateur non autorisé, grand volume.
Questions si manquant : chaque critère peut-il devenir un test, ou se vérifier par un moyen observable que la spec nomme ? Que se passe-t-il si la liste est vide, très grande, si l'utilisateur n'a pas le droit, si le réseau tombe ? -->
- [ ] AC-1 : Étant donné un EPIC ouvert et deux enfants ouverts rattachés par `rel_parent`, quand la page est générée, alors l'EPIC est un cadre dont l'en-tête porte son identifiant, son titre et son statut, qui contient les boîtes de ses deux enfants, et aucun trait `parent` n'est dessiné.
- [ ] AC-2 : Étant donné un EPIC enfant d'un EPIC, chacun avec un enfant ouvert, quand la disposition est calculée, alors le cadre de l'EPIC enfant est contenu dans celui de son parent, et chaque chantier est dans le cadre de son parent direct et dans aucun cadre qui n'est pas l'un de ses ancêtres.
- [ ] AC-3 : Étant donné un chantier A qui déclare `rel_depends_on: B`, quand la disposition est calculée, alors B est dans un rang strictement à gauche de A, y compris quand A et B sont dans des cadres différents ; sont exceptées la dépendance qui ferme un cycle (AC-8) et celle entre un chantier et l'un de ses cadres ancêtres (AC-12).
- [ ] AC-4 : Étant donné deux chaînes de dépendances A2 → A1 et B2 → B1 données dans l'ordre A1, B2, B1, A2 dans le modèle, sans cadre puis chacune dans son propre cadre, quand la disposition est calculée, alors aucune paire de traits entre deux rangs voisins n'est inversée (aucun croisement).
- [ ] AC-5 : Étant donné une relation dessinée qui franchit au moins un rang intermédiaire, quelle que soit sa nature et son sens, quand la disposition est calculée, alors son trait passe par un point de passage à chaque rang intermédiaire ; et étant donné toute relation dessinée, de sens et de rangs quelconques (dont un `origin` entre deux chantiers d'un même rang séparés par une autre boîte, et une dépendance d'un cadre vers un membre d'un cadre placé sous lui), quand la page est générée, alors aucun segment de son trait ne traverse la boîte d'un autre chantier ni l'en-tête d'un cadre.
- [ ] AC-6 : Étant donné un chantier clos lié par `depends-on` à un chantier ouvert, quand la page est générée, alors sa boîte a le remplissage `CLOSED_FILL` et son statut écrit en texte.
- [ ] AC-7 : Étant donné un EPIC ouvert avec un enfant ouvert et deux enfants clos sans autre relation, quand la page est générée, alors les deux enfants clos ne sont pas dessinés, l'en-tête du cadre indique « + 2 clos », et le tableau des relations cite toujours leurs deux relations `parent`.
- [ ] AC-8 : Étant donné un cycle de `depends-on`, puis un cycle de `parent`, puis deux EPIC dont chacun dépend d'un enfant de l'autre (cycle qui n'apparaît qu'une fois les contraintes étendues aux descendants), quand la disposition est calculée, alors elle se termine sans erreur, le lien qui ferme le cycle (le premier dans l'ordre du modèle) est ignoré en entier pour les rangs ou l'imbrication et reste dessiné, et le tableau des relations montre toutes les relations du cycle.
- [ ] AC-9 : Étant donné la page générée, quand on la lit, alors le tableau des relations est inchangé, le SVG reste relié à lui (`aria-describedby`), chaque trait et son entrée de légende ont la couleur de leur relation, la légende montre un cadre « a pour parent » de la sienne, et la phrase « des traits peuvent passer sous un nœud » n'y figure plus.
- [ ] AC-10 : Étant donné ce dépôt, quand on génère la page au moment de la revue du chantier, alors aucun trait ne traverse une boîte ni un en-tête de cadre, et le SVG fait au plus 1 200 px de large ; la largeur d'avant et d'après et la durée de génération sont relevées dans le bilan (vérifié par mesure, hors test).
- [ ] AC-11 : Étant donné un EPIC dépendant d'un enfant d'un autre EPIC (EPIC-73 dépend de FEAT-47, enfant d'EPIC-14), quand la disposition est calculée, alors tous les descendants montrés du premier sont dans des rangs strictement à droite de cet enfant, et la flèche part de l'en-tête du cadre.
- [ ] AC-12 : Étant donné un enfant qui déclare `rel_depends_on` sur son propre EPIC, quand la disposition est calculée, alors la dépendance est dessinée et ne change pas les rangs calculés sans elle.
- [ ] AC-13 : Étant donné deux EPIC ouverts non imbriqués dont les enfants occupent les mêmes rangs, quand la page est générée, alors leurs cadres ne se chevauchent pas, et aucune boîte n'est dans un cadre qui n'est pas l'un de ses ancêtres.
- [ ] AC-14 : Étant donné un EPIC clos sans descendant ouvert, dont dépend un chantier ouvert, et dont un enfant clos est lié par `origin` à un chantier ouvert, quand la page est générée, alors l'EPIC est une boîte grisée sans cadre, l'enfant est dessiné hors cadre, et les deux relations ont un trait avec leurs deux extrémités dessinées.
- [ ] AC-15 : Étant donné un enfant avec deux parents, et un enfant d'un parent absent des chantiers, quand la page est générée, alors le premier est dans le cadre de son premier parent avec un trait `parent` vers le second, et le second est dans un cadre en pointillé portant l'identifiant du parent et « introuvable » ; étant donné une cible de `depends-on` absente, elle est une boîte « introuvable », comme aujourd'hui.
- [ ] AC-16 : Étant donné un chantier sans parent lié à un autre, quand la disposition est calculée, alors il n'est dans aucun cadre.
- [ ] AC-17 : Étant donné un EPIC ouvert dont les trois enfants sont clos, sans autre relation, quand la page est générée, alors l'EPIC est une boîte sans cadre qui porte « + 3 clos », et le tableau cite les trois relations `parent` ; étant donné un modèle dont les seules relations montrées sont des liens `parent` d'enfants clos vers des parents clos ou absents, alors l'onglet montre le tableau sans SVG.

## 6. Non-fonctionnel
<!-- Une ligne chacun, ou « N/A » + raison.
Questions si manquant : qui peut lire / écrire quoi, et où l'autorisation est-elle vérifiée côté serveur ? Quel volume réaliste ? Comment l'utilise-t-on au clavier et au lecteur d'écran ? -->
- Sécurité / autorisation : identifiants et titres dans le SVG échappés par l'utilitaire unique de la page (titre de cadre, tronqué ou complet dans son `<title>` : à couvrir par le test d'échappement existant).
- Performance : nombre de balayages fixé ; aucune lecture git ajoutée (la disposition ne lit que le modèle) ; durée de génération de la page sur ce dépôt relevée au bilan (AC-10).
- Accessibilité : le tableau des relations fait foi ; statut écrit en texte dans chaque boîte, pas seulement par la couleur (grisé compris).
- Données personnelles : N/A, le graphe ne montre que des identifiants, titres et statuts.
- Compatibilité : SVG statique, sans script ; aucun identifiant d'élément nouveau hors du préfixe `atelier-`.

## 7. Données de test
<!-- Jeux de données, comptes, cas à reproduire. Optionnel. -->
Modèles fournis en mémoire (`helpers-overview-page.mjs`), sans dépôt git. Mesure de l'AC-10 sur ce dépôt.

## Amendements
<!-- Après signature : une entrée datée par modification de la spec (date, quoi, pourquoi). -->
- 2026-12-31 : le tableau des relations remplace la liste texte, et les traits gardent la couleur de leur relation (AC-7, AC-8, AC-9, AC-17) ; dépendance à FEAT-151. Pourquoi : FEAT-151 a mis les relations en tableau dans un onglet et coloré les traits.
- 2026-12-31 : clés `tdd` et `supervision` retirées de l'en-tête, parce que la conduite se déclare au plan, tranche par tranche (FEAT-147, ADR 0071). Choix de départ, à reprendre au plan : supervision `light`, TDD oui.
