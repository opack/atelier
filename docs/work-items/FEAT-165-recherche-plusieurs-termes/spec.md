---
id: FEAT-165
type: FEAT
title: Rechercher plusieurs termes dans la vue d'ensemble
status: signed
branch: feat/FEAT-165-recherche-plusieurs-termes
created_at: 2027-01-02
signed_by: Opack
signed_at: 2027-01-02
rel_parent: EPIC-73
spec_reviewed_at: 2027-01-02
---

# FEAT-165 Rechercher plusieurs termes dans la vue d'ensemble

## 1. Contexte
<!-- Pourquoi maintenant ? Qui est concerné ? Quel problème (pas la solution) ?
Questions si manquant : quel problème utilisateur, observé où ? Que se passe-t-il si on ne fait rien ? -->

Dans la vue d'ensemble, la recherche d'un tableau ne retient que les lignes qui contiennent tous les mots tapés (FEAT-143 AC-11). Chaque mot ajouté réduit donc le résultat : taper « FEAT-143 FEAT-151 » ne montre pas ces deux chantiers, mais seulement une ligne qui citerait les deux. Pour suivre côte à côte quelques chantiers choisis, il faut les chercher un par un ou les mettre en favoris. Les favoris servent une sélection durable et n'existent que dans le tableau des chantiers ; plusieurs champs de recherche donnent une sélection ponctuelle, sans toucher aux étoiles, dans tous les tableaux qui ont une recherche (SD7).

## 2. Description
<!-- Comportement attendu, du point de vue de l'utilisateur. Hors périmètre explicite.
Questions si manquant : qu'est-ce qui est hors périmètre ? Quelle est la plus petite version utile ? -->

Un bouton « + », à côté du champ « Recherche », ajoute un champ de recherche. Une ligne est retenue quand elle répond à **au moins un** des champs remplis : « FEAT-143 » dans le premier et « FEAT-151 » dans le second montrent les lignes de l'un et de l'autre.

- **Lisible à l'écran** : le mot « ou » est écrit entre deux champs. Aucune syntaxe n'est à connaître.
- **Dans un champ**, la règle de mots actuelle est inchangée : chaque mot tapé doit commencer un mot de la ligne, dans n'importe quel ordre, sans tenir compte de la casse ni des accents. « FEAT-12 » retient donc aussi FEAT-120 ; le champ « Chantier » de l'en-tête sert au numéro exact.
- **Champ vide** (ou sans lettre ni chiffre) : ignoré. Quand tous le sont, la recherche ne masque rien.
- **Ajouter** : le champ ajouté vient après les autres, vide, et reçoit le focus. Le bouton « + » suit toujours le dernier champ (SD2). Le nombre de champs n'est pas limité ; ils passent à la ligne quand la place manque.
- **Retirer** : chaque champ ajouté a une croix qui le retire avec son texte ; le focus va au champ précédent. C'est la seule croix d'un champ ajouté : celle que le navigateur met d'office pour vider un champ de recherche y est masquée (SD3). Le premier champ reste toujours là et garde celle du navigateur.
- **Avec les autres filtres** : la recherche dans son ensemble se croise avec les pastilles et les champs des en-têtes, comme aujourd'hui. Un chantier clos reste masqué tant que la pastille « Ouverts » est choisie.
- **« Effacer les filtres »** vide le premier champ et retire les autres. Suivre un lien vers une ligne masquée fait de même quand il remet les filtres à zéro.
- La règle vaut pour tous les tableaux qui ont une recherche : Chantiers, Suites ouvertes, Relations, Sans chantier. Chaque tableau a ses propres champs.

**Hors périmètre** :
- dupliquer l'ensemble des critères (pastilles et champs des en-têtes) pour composer plusieurs filtres complets ;
- vues enregistrées, mémorisation de la recherche ou passage par l'adresse de la page ;
- plusieurs valeurs dans un champ d'en-tête ;
- syntaxe de recherche (virgule, opérateurs, guillemets, exclusion) ;
- la recherche de `atelier list` (suite FEAT-143/F2).

## 3. Points techniques identifiés
<!-- Contraintes, dépendances ; fichiers seulement s'ils bornent le périmètre, leur liste va dans plan.md. Optionnel. -->

- La règle « au moins un des champs » vit dans `lib/overview-rows-script.mjs` (`isRowShown`) et le comportement des champs dans `lib/overview-table-script.mjs`, modules sans import embarqués dans la page (ADR 0034). La règle de `matchesWords`, qui sert aussi aux listes de choix et aux champs des en-têtes, ne change pas.
- Les textes ajoutés vont dans `lib/overview-page-texts.mjs`.
- Documentation : `site/reference/commandes.md` et la skill `overview`.
- Le modèle JSON (ADR 0024) ne change pas.

## 4. Questions ouvertes
<!-- Questions à trancher avant ou pendant la conception. Les réponses vont dans decisions.md. Optionnel. -->

Aucune.

## 5. Critères d'acceptation
<!-- Format : - [ ] AC-1 : Étant donné …, quand …, alors …
Chacun vérifiable : par un test automatique, ou par le moyen observable que la spec nomme (revue, CI, déploiement, mesure). Penser aux cas limites : vide, doublon, hors-ligne, utilisateur non autorisé, grand volume.
Questions si manquant : chaque critère peut-il devenir un test, ou se vérifier par un moyen observable que la spec nomme ? Que se passe-t-il si la liste est vide, très grande, si l'utilisateur n'a pas le droit, si le réseau tombe ? -->

- [ ] AC-1 : Étant donné un tableau qui a une recherche, quand la page s'ouvre, alors il montre un seul champ « Recherche » et un bouton « + » à côté ; quand le bouton est activé, alors un champ vide s'ajoute après les autres, précédé du mot « ou », et reçoit le focus ; le bouton « + » est alors après lui.
- [ ] AC-2 : Étant donné des lignes FEAT-143, FEAT-151 et TEC-1, dont aucune ne cite les autres, quand le premier champ contient « FEAT-143 » et le second « FEAT-151 », alors les lignes FEAT-143 et FEAT-151 sont montrées, pas TEC-1, et le nombre de lignes affichées est 2.
- [ ] AC-3 : Étant donné « revue shell » dans un champ et « companion » dans un autre, quand la recherche s'applique, alors est retenue une ligne qui contient « Shells » et « revues », ainsi qu'une ligne qui contient « companion », et pas une ligne qui ne contient que « revue ».
- [ ] AC-4 : Étant donné un seul champ rempli, quand la recherche s'applique, alors elle retient les mêmes lignes qu'avant ce chantier (FEAT-143 AC-11), que d'autres champs vides, ou sans lettre ni chiffre, soient présents ou non ; quand aucun champ n'a de lettre ni de chiffre, alors la recherche ne masque aucune ligne.
- [ ] AC-5 : Étant donné trois champs remplis, quand la croix du deuxième est activée, alors il disparaît avec son « ou », les lignes qu'il était seul à retenir sont masquées, les deux autres champs gardent leur texte et le focus va au premier ; le premier champ n'a pas de croix qui le retire.
- [ ] AC-6 : Étant donné deux champs remplis, une pastille choisie et un champ d'en-tête rempli, quand ils sont actifs ensemble, alors seules les lignes qui répondent à un des deux champs et satisfont les autres filtres sont montrées, et le badge de chaque pastille compte selon cette même règle.
- [ ] AC-7 : Étant donné plusieurs champs, quand « Effacer les filtres » est activé, ou qu'un lien suivi vers une ligne masquée remet les filtres à zéro, alors il ne reste qu'un champ, vide ; un champ ajouté vide ne suffit pas à montrer « Effacer les filtres » (SD5).
- [ ] AC-8 : Étant donné les tableaux Chantiers, Suites ouvertes, Relations et Sans chantier, quand un champ est ajouté dans l'un, alors la recherche à plusieurs champs s'y applique et les trois autres tableaux ne changent pas.
- [ ] AC-9 : Étant donné la barre de recherche, quand on la parcourt au clavier, alors le bouton « + » et les croix s'atteignent et s'activent ; le bouton, chaque champ ajouté et chaque croix ont un nom accessible, qui distingue les champs par leur rang ; le premier garde « Recherche », et le rang est la position courante : après le retrait du deuxième de trois champs, le troisième devient le deuxième (SD4).
- [ ] AC-10 : Étant donné `site/reference/commandes.md` et la skill `overview`, quand on les lit, alors ils décrivent le bouton « + », la règle « au moins un des champs » et l'effet d'« Effacer les filtres ». Vérifié hors test, à la revue.
- [ ] AC-11 : Étant donné cinq champs remplis et une fenêtre étroite, quand la page est ouverte dans un navigateur, alors les champs passent à la ligne sans déborder, chaque champ ajouté ne montre qu'une croix, et la frappe ne ralentit pas de façon perceptible. Vérifié hors test, dans un navigateur, à la revue (SD3, SD6).

## 6. Non-fonctionnel
<!-- Une ligne chacun, ou « N/A » + raison.
Questions si manquant : qui peut lire / écrire quoi, et où l'autorisation est-elle vérifiée côté serveur ? Quel volume réaliste ? Comment l'utilise-t-on au clavier et au lecteur d'écran ? -->
- Sécurité / autorisation : N/A, page locale en lecture seule ; la saisie n'est jamais insérée dans la page comme du HTML.
- Performance : filtrage à chaque frappe, comme aujourd'hui, sans ralentissement perceptible sur les quelques centaines de lignes d'un projet (AC-11).
- Accessibilité : tout se fait au clavier, ajouter ou retirer un champ ne perd pas le focus (SD1 : la perte du focus après « Effacer les filtres » existe déjà et n'est pas traitée ici), les noms accessibles sont ceux d'AC-9.
- Données personnelles : N/A, aucune donnée nouvelle.
- Compatibilité : navigateurs à jour, comme le reste de la page (ADR 0034).

## 7. Données de test
<!-- Jeux de données, comptes, cas à reproduire. Optionnel. -->

## Amendements
<!-- Après signature : une entrée datée par modification de la spec (date, quoi, pourquoi). Un point de relecture s'y cite en une ligne qui se comprend seule : « SDn accepté : le seuil avertit sans bloquer ». -->
