---
id: FEAT-117
type: FEAT
title: Graphe des relations lisible
status: draft
tdd:                 # yes | no : décision humaine, obligatoire avant signature
supervision: full    # full | light | minimal : vide = défaut du projet (full), fixé à la signature
branch: feat/FEAT-117-graphe-relations-lisible
created_at: 2026-12-11
signed_by:
signed_at:
rel_parent: EPIC-73
rel_origin: FEAT-87/F1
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
Le graphe devient un diagramme de boîtes en couches, lu de gauche à droite :

- **Un cadre par EPIC** : un EPIC est dessiné comme un cadre qui contient ses enfants (`rel_parent`), avec son identifiant, son titre et son statut en tête. Un EPIC enfant d'un EPIC est un cadre dans le cadre. Les chantiers sans parent sont dans une zone à part, sans cadre. Le lien `parent` n'est plus dessiné comme un trait.
- **Flèches pour les autres relations** : `depends-on` va de gauche à droite (ce qui est attendu à gauche de ce qui attend) ; `origin` et `replaces` restent des traits, dans leur style actuel, sans peser sur la disposition (comme aujourd'hui).
- **Chantiers clos** : la règle actuelle reste (une relation n'est montrée que si au moins une de ses deux extrémités n'est pas close) ; un chantier clos dessiné l'est en grisé. Un EPIC clos sans enfant ouvert n'est pas dessiné.
- **Disposition en couches** : rangs par plus long chemin sur `depends-on` à l'intérieur de la disposition, ordre dans chaque rang choisi pour réduire les croisements (méthode classique en couches : balayages par barycentre), traits longs routés par des points intermédiaires entre les rangs pour ne jamais traverser une boîte.
- La liste texte des relations reste, et reste la référence des tests et de l'accessibilité. La phrase « des traits peuvent passer sous un nœud » disparaît.

Hors périmètre :
- Toute interactivité (zoom, clic vers le détail, filtre, repli à la demande) : EPIC-85.
- Une disposition optimale : on réduit les croisements par une heuristique, sans garantie de minimum.
- Le reste de la page (tableaux, prêts et bloqués, suites).

## 3. Points techniques identifiés
<!-- Fichiers / couches concernés, contraintes, dépendances. Optionnel. -->
- `lib/overview-graph.mjs` (48 lignes) : `graphLayout(model)` reste pur et rend la disposition abstraite (cadres, rangs, ordre, points de passage des traits), sans coordonnées en pixels ; les tests portent sur elle, comme aujourd'hui.
- `lib/overview-page.mjs` (356 lignes) : `graphSvg` passe aux cadres et aux traits brisés. Le module approche les 400 lignes : sortir le rendu SVG dans `lib/overview-graph-svg.mjs` (convention de scission du dépôt).
- Aucun JavaScript dans la page : le graphe est entièrement calculé à la génération (plan d'EPIC-73 : JavaScript de page à partir du lot 4 seulement, et ce chantier n'en a pas besoin).
- Aucune dépendance (ADR 0026) ; échappement par l'utilitaire unique de la page (risque d'échappement du plan d'EPIC-73).
- Tests existants de `overview-graph.test.mjs` et `overview-page.test.mjs` qui supposent un trait `parent` ou la phrase retirée : à adapter à l'étape tests, sans changer ce qu'ils vérifient d'autre.

## 4. Questions ouvertes
<!-- Questions à trancher avant ou pendant la conception. Les réponses vont dans decisions.md. Optionnel. -->
- Exposer la disposition dans le modèle JSON (section `graph` de `atelier overview --json`) pour que l'app d'EPIC-85, qui n'importe pas `lib/`, la reprenne au lieu de la recalculer ? Recommandation : non dans ce chantier. Ajouter une section ne rompt pas le contrat (ADR 0024 : `schemaVersion` inchangé), donc l'enfant d'EPIC-85 qui en aura besoin l'ajoutera sans coût de migration ; l'exposer maintenant figerait un contrat sans lecteur.

## 5. Critères d'acceptation
<!-- Format : - [ ] AC-1 : Étant donné …, quand …, alors …
Chacun vérifiable : par un test automatique, ou par le moyen observable que la spec nomme (revue, CI, déploiement, mesure). Penser aux cas limites : vide, doublon, hors-ligne, utilisateur non autorisé, grand volume.
Questions si manquant : chaque critère peut-il devenir un test, ou se vérifier par un moyen observable que la spec nomme ? Que se passe-t-il si la liste est vide, très grande, si l'utilisateur n'a pas le droit, si le réseau tombe ? -->
- [ ] AC-1 : Étant donné un EPIC ouvert et deux enfants ouverts rattachés par `rel_parent`, quand la page est générée, alors l'EPIC est un cadre qui contient les boîtes de ses deux enfants, et aucun trait `parent` n'est dessiné.
- [ ] AC-2 : Étant donné un EPIC enfant d'un EPIC, chacun avec un enfant ouvert, quand la disposition est calculée, alors le cadre de l'EPIC enfant est contenu dans celui de son parent, et chaque chantier est dans le cadre le plus intérieur qui le contient.
- [ ] AC-3 : Étant donné un chantier A qui déclare `rel_depends_on: B`, quand la disposition est calculée, alors B est dans un rang strictement à gauche de A, y compris quand A et B sont dans des cadres différents.
- [ ] AC-4 : Étant donné un graphe dont un ordre sans croisement existe (fixture : deux chaînes de dépendances données dans un ordre croisé dans le modèle), quand la disposition est calculée, alors elle ne compte aucun croisement de traits.
- [ ] AC-5 : Étant donné une dépendance qui franchit au moins un rang, quand la disposition est calculée, alors son trait passe par un point intermédiaire à chaque rang franchi, et aucun segment de trait ne traverse la boîte d'un autre chantier dans le SVG.
- [ ] AC-6 : Étant donné un chantier clos lié à un chantier ouvert, quand la page est générée, alors sa boîte est dessinée en grisé ; étant donné un EPIC clos dont tous les enfants sont clos, alors ni son cadre ni ses enfants ne sont dessinés.
- [ ] AC-7 : Étant donné un chantier sans parent lié à un autre, quand la page est générée, alors il est dessiné hors de tout cadre ; étant donné une cible de relation absente des chantiers, alors elle reste dessinée « introuvable », comme aujourd'hui.
- [ ] AC-8 : Étant donné une relation `depends-on` qui forme un cycle, quand la disposition est calculée, alors elle se termine sans erreur et la liste texte montre toutes les relations, cycle compris.
- [ ] AC-9 : Étant donné la page générée, quand on la lit, alors la liste texte des relations est inchangée, le SVG reste relié à elle (`aria-describedby`), et la phrase « des traits peuvent passer sous un nœud » n'y figure plus.
- [ ] AC-10 : Étant donné ce dépôt, quand on génère la page au moment de la revue du chantier, alors aucun trait ne traverse une boîte et la largeur du SVG est relevée dans le bilan, avec celle d'avant (vérifié par mesure, hors test).

## 6. Non-fonctionnel
<!-- Une ligne chacun, ou « N/A » + raison.
Questions si manquant : qui peut lire / écrire quoi, et où l'autorisation est-elle vérifiée côté serveur ? Quel volume réaliste ? Comment l'utilise-t-on au clavier et au lecteur d'écran ? -->
- Sécurité / autorisation : identifiants et titres dans le SVG échappés par l'utilitaire unique de la page (titre d'EPIC ajouté en tête de cadre : à couvrir par le test d'échappement existant).
- Performance : disposition en temps quasi linéaire dans le nombre de relations montrées, nombre de balayages borné ; aucune lecture git ajoutée (la disposition ne lit que le modèle).
- Accessibilité : la liste texte fait foi ; statut écrit en texte dans chaque boîte, pas seulement par la couleur (grisé compris).
- Données personnelles : N/A, le graphe ne montre que des identifiants, titres et statuts.
- Compatibilité : SVG statique, sans script ; lisible dans les navigateurs courants et dans le mode injecté du lot 8.

## 7. Données de test
<!-- Jeux de données, comptes, cas à reproduire. Optionnel. -->
Modèles fournis en mémoire (`helpers-overview-page.mjs`), sans dépôt git. Mesure de l'AC-10 sur ce dépôt.

## Amendements
<!-- Après signature : une entrée datée par modification de la spec (date, quoi, pourquoi). -->
