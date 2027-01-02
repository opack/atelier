---
id: FEAT-165
type: FEAT
title: Rechercher plusieurs termes dans la vue d'ensemble
status: draft
branch: feat/FEAT-165-recherche-plusieurs-termes
created_at: 2027-01-02
signed_by:
signed_at:
rel_parent: EPIC-73
---

# FEAT-165 Rechercher plusieurs termes dans la vue d'ensemble

## 1. Contexte
<!-- Pourquoi maintenant ? Qui est concerné ? Quel problème (pas la solution) ?
Questions si manquant : quel problème utilisateur, observé où ? Que se passe-t-il si on ne fait rien ? -->

Dans la vue d'ensemble, la recherche d'un tableau ne retient que les lignes qui contiennent tous les mots tapés (FEAT-143 AC-11). Chaque mot ajouté réduit donc le résultat : taper « FEAT-143 FEAT-151 » ne montre pas ces deux chantiers, mais seulement une ligne qui citerait les deux. Pour suivre côte à côte quelques chantiers choisis, il faut les chercher un par un ou les mettre en favoris.

## 2. Description
<!-- Comportement attendu, du point de vue de l'utilisateur. Hors périmètre explicite.
Questions si manquant : qu'est-ce qui est hors périmètre ? Quelle est la plus petite version utile ? -->

La virgule sépare plusieurs termes dans le champ « Recherche ». Une ligne est retenue quand elle répond à **au moins un** des termes : « FEAT-143, FEAT-151 » montre les lignes de l'un et de l'autre.

- **Dans un terme**, la règle de mots actuelle est inchangée : chaque mot du terme doit commencer un mot de la ligne, dans n'importe quel ordre, sans tenir compte de la casse ni des accents. « revue shell, companion » retient les lignes qui ont « revue » et « shell », et celles qui ont « companion ».
- **Terme en forme d'identifiant** (`FEAT-12`, seul entre deux virgules) : il ne retient que les lignes dont le texte cherché cite exactement cet identifiant, pas `FEAT-120`. Une ligne qui le cite dans une autre colonne cherchée (EPIC, Causes, Chantier lié) est donc retenue aussi. La règle vaut aussi pour une recherche à un seul terme.
- **Terme vide** (virgule en début ou en fin, virgules répétées, terme sans lettre ni chiffre) : ignoré. Une recherche sans aucun terme montre toutes les lignes.
- La règle vaut pour tous les tableaux qui ont une recherche : Chantiers, Suites ouvertes, Relations, Sans chantier.
- Le champ indique la syntaxe par un texte d'exemple.

La recherche continue de se croiser avec les pastilles et les champs des en-têtes : un chantier clos reste masqué tant que la pastille « Ouverts » est choisie.

**Hors périmètre** :
- plusieurs valeurs dans les champs des en-têtes (« Chantier », « EPIC »…), dont la liste de choix remplace toute la saisie ;
- la recherche de `atelier list` (suite FEAT-143/F2) ;
- opérateurs, guillemets, exclusion d'un terme ;
- mémorisation de la recherche ou passage par l'adresse de la page.

## 3. Points techniques identifiés
<!-- Contraintes, dépendances ; fichiers seulement s'ils bornent le périmètre, leur liste va dans plan.md. Optionnel. -->

- La règle vit dans `lib/overview-rows-script.mjs`, module sans import embarqué dans la page : chaque fonction exportée y tient seule (ADR 0034).
- `matchesWords` sert aussi aux listes de choix et aux champs des en-têtes (`matchesIdentifier`) : sa règle ne change pas, seule la recherche d'une ligne (`isRowShown`) change.
- Changement de comportement : la virgule séparait jusqu'ici deux mots à trouver ensemble (« revue, shell » valait « revue shell »). À annoncer au bilan et dans `site/reference/mises-a-jour.md`.
- Documentation : `site/reference/commandes.md` et la skill `overview`.
- Le modèle JSON (ADR 0024) ne change pas.

## 4. Questions ouvertes
<!-- Questions à trancher avant ou pendant la conception. Les réponses vont dans decisions.md. Optionnel. -->

Aucune.

## 5. Critères d'acceptation
<!-- Format : - [ ] AC-1 : Étant donné …, quand …, alors …
Chacun vérifiable : par un test automatique, ou par le moyen observable que la spec nomme (revue, CI, déploiement, mesure). Penser aux cas limites : vide, doublon, hors-ligne, utilisateur non autorisé, grand volume.
Questions si manquant : chaque critère peut-il devenir un test, ou se vérifier par un moyen observable que la spec nomme ? Que se passe-t-il si la liste est vide, très grande, si l'utilisateur n'a pas le droit, si le réseau tombe ? -->

- [ ] AC-1 : Étant donné des chantiers dont FEAT-143 et FEAT-151, quand la recherche est « FEAT-143, FEAT-151 », alors les lignes de ces deux chantiers sont montrées, et aucune ligne qui ne cite ni l'un ni l'autre.
- [ ] AC-2 : Étant donné la recherche « revue shell, companion », quand elle s'applique, alors est retenue une ligne qui contient « Shells » et « revues », ainsi qu'une ligne qui contient « companion », et pas une ligne qui ne contient que « revue ».
- [ ] AC-3 : Étant donné une recherche sans virgule et qui n'a pas la forme d'un identifiant, quand elle s'applique, alors elle retient les mêmes lignes qu'avant (FEAT-143 AC-11).
- [ ] AC-4 : Étant donné des lignes FEAT-12 et FEAT-120, et une ligne dont une autre colonne cherchée cite FEAT-12, quand la recherche est « FEAT-12 », « feat-12 » ou « FEAT-12, TEC-999 », alors la première et la troisième sont retenues, pas la ligne FEAT-120.
- [ ] AC-5 : Étant donné les recherches « FEAT-143, », « , FEAT-143 » et « FEAT-143,,FEAT-143 », quand elles s'appliquent, alors elles retiennent les mêmes lignes que « FEAT-143 » ; « , » et « - , » montrent toutes les lignes, comme un champ vide.
- [ ] AC-6 : Étant donné une recherche à plusieurs termes et une pastille d'état ou un champ d'en-tête rempli, quand ils sont actifs ensemble, alors seules les lignes qui répondent à un des termes et satisfont les autres filtres sont montrées, et les badges des pastilles comptent selon cette même règle.
- [ ] AC-7 : Étant donné la page générée, quand on lit les champs de recherche des tableaux Chantiers, Suites ouvertes, Relations et Sans chantier, alors chacun porte un texte d'exemple qui montre deux termes séparés par une virgule, et la recherche à plusieurs termes s'y applique.
- [ ] AC-8 : Étant donné `site/reference/commandes.md`, la skill `overview` et la section de mise à jour de la version livrée, quand on les lit, alors ils décrivent la virgule et l'identifiant exact, et la mise à jour annonce le changement de sens de la virgule. Vérifié hors test, à la revue.

## 6. Non-fonctionnel
<!-- Une ligne chacun, ou « N/A » + raison.
Questions si manquant : qui peut lire / écrire quoi, et où l'autorisation est-elle vérifiée côté serveur ? Quel volume réaliste ? Comment l'utilise-t-on au clavier et au lecteur d'écran ? -->
- Sécurité / autorisation : N/A, page locale en lecture seule ; la saisie n'est jamais insérée dans la page.
- Performance : filtrage à chaque frappe, comme aujourd'hui, sans ralentissement perceptible sur les quelques centaines de lignes d'un projet.
- Accessibilité : le champ garde son libellé « Recherche » ; le texte d'exemple le complète sans le remplacer.
- Données personnelles : N/A, aucune donnée nouvelle.
- Compatibilité : navigateurs à jour, comme le reste de la page (ADR 0034).

## 7. Données de test
<!-- Jeux de données, comptes, cas à reproduire. Optionnel. -->

## Amendements
<!-- Après signature : une entrée datée par modification de la spec (date, quoi, pourquoi). Un point de relecture s'y cite en une ligne qui se comprend seule : « SDn accepté : le seuil avertit sans bloquer ». -->
