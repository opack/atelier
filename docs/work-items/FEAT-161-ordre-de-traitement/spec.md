---
id: FEAT-161
type: FEAT
title: Ordre de traitement des chantiers dans la vue d'ensemble
status: draft
branch: feat/FEAT-161-ordre-de-traitement
created_at: 2027-01-01
signed_by:
signed_at:
rel_origin: FEAT-151
---

# FEAT-161 Ordre de traitement des chantiers dans la vue d'ensemble

## 1. Contexte
<!-- Pourquoi maintenant ? Qui est concerné ? Quel problème (pas la solution) ?
Questions si manquant : quel problème utilisateur, observé où ? Que se passe-t-il si on ne fait rien ? -->
Dans la vue d'ensemble, les favoris (FEAT-151) disent quels chantiers suivre, pas dans quel ordre les traiter. L'utilisateur, qui mène plusieurs chantiers de front, doit retenir ou noter ailleurs que tel chantier passe avant tel autre. Ni les relations (`rel_depends_on`, une contrainte), ni les lots d'un EPIC, ni la priorité des EPIC (réglée par projet) n'expriment ce choix personnel et changeant.

## 2. Description
<!-- Comportement attendu, du point de vue de l'utilisateur. Hors périmètre explicite.
Questions si manquant : qu'est-ce qui est hors périmètre ? Quelle est la plus petite version utile ? -->
Dans le tableau « Chantiers », une colonne « Ordre », juste après celle des favoris, porte un champ où saisir un nombre pour chaque chantier. Le plus petit se traite en premier.

- **Facultatif** : un champ vide est un chantier sans ordre. Vider le champ retire l'ordre.
- **Non unique** : plusieurs chantiers peuvent porter la même valeur ; ils se traitent après ceux d'une valeur plus petite, sans ordre entre eux. Aucune autre valeur n'est jamais renumérotée.
- **Décimales acceptées** : 1,5 insère un chantier entre 1 et 2 sans toucher aux autres. Zéro et les nombres négatifs sont acceptés aussi.
- **Tri** : la colonne se trie comme les autres (croissant, décroissant, ordre par défaut). Les chantiers sans ordre viennent en dernier dans les deux sens ; à valeur égale, l'ordre par défaut du tableau s'applique. Sous ce tri, une valeur validée (Entrée, sortie du champ, flèches) replace aussitôt la ligne, et le champ garde le focus s'il l'avait.
- **Conservation** : comme les favoris, dans le navigateur, sur ce poste, pour la page de ce projet. Rien n'est écrit dans le dépôt ni partagé.
- **Indépendant des favoris** : un chantier peut avoir l'un, l'autre, les deux ou aucun.

Hors périmètre : glisser-déposer, renumérotation automatique, pastille de filtre sur l'ordre, ordre dans les autres tableaux, et toute influence sur `atelier list --ready`, sur le modèle `--json` ou sur la priorité des EPIC.

## 3. Points techniques identifiés
<!-- Contraintes, dépendances ; fichiers seulement s'ils bornent le périmètre, leur liste va dans plan.md. Optionnel. -->
- JavaScript de la page : module de `lib/` sans import, embarqué (ADR 0034). Le modèle de la vue d'ensemble ne change pas (ADR 0024).
- Le tableau relit déjà une ligne et la replace sur un événement `change` venu d'elle (FEAT-151) ; `sortRows` met déjà les cellules vides en dernier dans les deux sens.
- Stockage : une clé propre à l'emplacement de la page, distincte de celle des favoris, dont le format ne change pas.
- Site à mettre à jour : `commandes.md`, `limites.md`, `mises-a-jour.md` ; et la skill `overview`.

## 4. Questions ouvertes
<!-- Questions à trancher avant ou pendant la conception. Les réponses vont dans decisions.md. Optionnel. -->
- Ordre du tableau à l'ouverture de la page : par défaut comme aujourd'hui, ou trié par « Ordre » dès qu'une valeur existe ? (Critères rédigés avec le tri manuel.)
- Rattachement à EPIC-73, dont tous les enfants sont clos ? (Brouillon sans parent.)

## 5. Critères d'acceptation
<!-- Format : - [ ] AC-1 : Étant donné …, quand …, alors …
Chacun vérifiable : par un test automatique, ou par le moyen observable que la spec nomme (revue, CI, déploiement, mesure). Penser aux cas limites : vide, doublon, hors-ligne, utilisateur non autorisé, grand volume.
Questions si manquant : chaque critère peut-il devenir un test, ou se vérifier par un moyen observable que la spec nomme ? Que se passe-t-il si la liste est vide, très grande, si l'utilisateur n'a pas le droit, si le réseau tombe ? -->
- [ ] AC-1 : Étant donné le tableau des chantiers, quand la page est ouverte, alors la deuxième colonne, « Ordre », porte pour chaque chantier un champ numérique vide, dont le nom accessible cite l'identifiant du chantier ; sans JavaScript, le champ est inactif.
- [ ] AC-2 : Étant donné des ordres saisis, quand l'utilisateur recharge la page ou en ouvre une nouvelle génération au même emplacement, alors chaque champ retrouve sa valeur ; la page d'un autre projet, ouverte dans le même navigateur, ne les a pas ; les favoris sont inchangés.
- [ ] AC-3 : Étant donné des chantiers d'ordre 10, 2, 2 et 1,5 et d'autres sans ordre, quand la colonne « Ordre » est triée, alors elle donne 1,5, 2, 2, 10 puis les chantiers sans ordre ; un deuxième clic donne 10, 2, 2, 1,5 puis les chantiers sans ordre ; un troisième rend l'ordre par défaut. Les deux chantiers d'ordre 2 gardent entre eux l'ordre par défaut dans les deux sens.
- [ ] AC-4 : Étant donné le tableau trié par « Ordre », quand une valeur est validée ou vidée, alors la ligne se replace aussitôt et le champ garde le focus s'il l'avait, sans le reprendre si l'utilisateur l'a quitté ; pendant la frappe, et sous un autre tri, aucune ligne ne bouge.
- [ ] AC-5 : Étant donné un chantier qui a un ordre, quand son champ est vidé, alors il n'a plus d'ordre, y compris après rechargement ; une saisie qui n'est pas un nombre vaut un champ vide ; 0 et les nombres négatifs sont des ordres.
- [ ] AC-6 : Étant donné un stockage refusé ou illisible, quand l'utilisateur saisit un ordre, alors la page et le tri marchent jusqu'à sa fermeture ; un chantier absent d'une génération de la page retrouve son ordre quand il y revient ; deux onglets de la même page qui ordonnent des chantiers différents ne s'effacent pas leurs valeurs.
- [ ] AC-7 : Étant donné la page ouverte dans un navigateur à 1280 px, quand des ordres d'un à trois chiffres sont saisis, alors la colonne reste étroite et les valeurs lisibles (vérifié dans un navigateur à la revue).
- [ ] AC-8 : Étant donné le site et la skill `overview`, quand le chantier est clos, alors ils décrivent la colonne « Ordre », son tri et la limite de conservation (vérifié à la revue).

## 6. Non-fonctionnel
<!-- Une ligne chacun, ou « N/A » + raison.
Questions si manquant : qui peut lire / écrire quoi, et où l'autorisation est-elle vérifiée côté serveur ? Quel volume réaliste ? Comment l'utilise-t-on au clavier et au lecteur d'écran ? -->
- Sécurité / autorisation : N/A, page locale ; une valeur relue du stockage n'est retenue que si c'est un nombre fini, et n'est jamais écrite comme du HTML.
- Performance : le stockage est lu une fois à l'ouverture et à chaque valeur validée, pas à la frappe ; quelques centaines de chantiers.
- Accessibilité : champ atteignable et modifiable au clavier, nommé par l'identifiant de son chantier ; le titre de la colonne est du texte.
- Données personnelles : N/A, des identifiants de chantiers et des nombres, gardés sur le poste.
- Compatibilité : navigateurs déjà pris en charge par la page ; favoris déjà enregistrés conservés ; aucun format lu par atelier ne change.

## 7. Données de test
<!-- Jeux de données, comptes, cas à reproduire. Optionnel. -->

## Amendements
<!-- Après signature : une entrée datée par modification de la spec (date, quoi, pourquoi). Un point de relecture s'y cite en une ligne qui se comprend seule : « SDn accepté : le seuil avertit sans bloquer ». -->
