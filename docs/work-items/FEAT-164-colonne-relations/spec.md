---
id: FEAT-164
type: FEAT
title: Colonne Relations dans le tableau des chantiers
status: draft
branch: feat/FEAT-164-colonne-relations
created_at: 2027-01-01
signed_by:
signed_at:
rel_parent: EPIC-73
---

# FEAT-164 Colonne Relations dans le tableau des chantiers

## 1. Contexte
<!-- Pourquoi maintenant ? Qui est concerné ? Quel problème (pas la solution) ?
Questions si manquant : quel problème utilisateur, observé où ? Que se passe-t-il si on ne fait rien ? -->
Dans la page d'`atelier overview`, le tableau « Chantiers » ne dit pas à quels autres chantiers un chantier est lié, sauf son EPIC et les dépendances qui le bloquent. Pour le savoir, il faut survoler chaque identifiant, ou passer à l'onglet « Relations » et y chercher le chantier.

Cet onglet ne montre en outre que les relations dont un des deux chantiers au moins n'est pas clos : au 2027-01-01, 137 des 247 relations de ce dépôt n'y figurent pas.

## 2. Description
<!-- Comportement attendu, du point de vue de l'utilisateur. Hors périmètre explicite.
Questions si manquant : qu'est-ce qui est hors périmètre ? Quelle est la plus petite version utile ? -->
**Colonne « Relations ».** Le tableau « Chantiers » gagne une colonne « Relations », placée après « Causes ». Le chantier de la ligne est le point de départ : toutes ses relations y sont, celles qu'il déclare comme celles que d'autres déclarent vers lui, clos compris. Chacune est une pastille :
- sa couleur est celle de la relation dans l'onglet « Relations », la même dans les deux sens : le texte dit le sens ;
- son texte est l'abréviation de la relation, puis l'identifiant du chantier lié : « par. EPIC-73 » ;
- les pastilles suivent l'ordre du tableau ci-dessous, puis le numéro du chantier lié ; elles passent à la ligne entre elles, jamais au milieu d'une pastille ;
- plusieurs suites reprises d'un même chantier ne font qu'une pastille, des deux côtés ;
- au-delà de huit pastilles, les huit premières sont montrées et « +12 » déplie les autres sur place. Les enfants viennent en dernier : ce sont eux qu'un EPIC replie.

| Relation, vue du chantier de la ligne | Abréviation |
|---|---|
| a pour parent | par. |
| dépend de | dép. |
| est attendu par | att. |
| a pour origine | orig. |
| est à l'origine de | donne |
| remplace | rempl. |
| est remplacé par | rempl. par |
| a pour enfant | enf. |

Un chantier qui n'a de relation dans aucun sens a une cellule vide.

**Popup.** Au survol ou au focus d'une pastille, la popup de la page s'ouvre. Sa première ligne dit la relation en toutes lettres, vue du chantier de la ligne (« FEAT-143 a pour origine FEAT-89 (suite F2) », « FEAT-143 est à l'origine de FEAT-151 »), ou « (introuvable) » quand le chantier lié n'est pas connu. Le titre et l'état du chantier lié suivent, s'il est connu.

**Clic.** Un clic sur une pastille ouvre l'onglet « Relations » sur toutes les relations du chantier de la ligne, dans les deux sens et de toutes sortes, et pas seulement sur celle de la pastille :
- le champ « Chantier ou chantier lié » porte l'identifiant du chantier de la ligne ;
- les autres critères du tableau (pastilles, « Ouvertes » comprise, recherche, champs des en-têtes) sont effacés : aucune relation du chantier ne manque, même entre deux chantiers clos ; le tri est gardé ;
- le bouton « Précédent » du navigateur ramène à l'onglet « Chantiers », dont les filtres et le tri n'ont pas changé ;
- la pastille est un lien : elle s'ouvre aussi dans un nouvel onglet du navigateur, avec le même filtre.

**Filtre de la colonne.** L'en-tête porte le bouton de filtre des autres colonnes de chantiers : son champ propose les chantiers liés et ne garde que les lignes qui ont une relation avec celui choisi. La colonne ne se trie pas. La recherche lit ses pastilles.

**Onglet « Relations » complet.** Son tableau liste désormais toutes les relations, celles entre deux chantiers clos comprises. Une pastille « Ouvertes », choisie à l'ouverture, n'en montre que celles dont un chantier au moins n'est pas clos, soit la liste d'aujourd'hui. Elle se comporte comme « Ouverts » de l'onglet « Chantiers » : la libérer, ou « Effacer les filtres », montre tout.

Sans JavaScript, la colonne et les pastilles s'affichent, le lien mène au tableau des relations sans le filtrer, et ce tableau montre toutes les relations.

Hors périmètre :
- le graphe des relations, qui garde les relations dont un chantier au moins n'est pas clos (sa lisibilité est l'objet de FEAT-117) ; y mettre en avant, à l'arrivée par une pastille, le chantier et tous ceux qui lui sont liés viendra après : l'adresse de la pastille, qui nomme le chantier, le permet déjà ;
- un filtre par sorte de relation dans le tableau « Chantiers » : l'onglet « Relations » l'offre déjà ;
- la popup des identifiants et la colonne « EPIC », inchangées.

## 3. Points techniques identifiés
<!-- Contraintes, dépendances ; fichiers seulement s'ils bornent le périmètre, leur liste va dans plan.md. Optionnel. -->
- La page filtre le tableau des relations et dessine le graphe à partir d'une même liste (`graphLayout`) : les deux se séparent.
- La popup se remplit d'après le texte de l'élément survolé, qui doit être un identifiant : une pastille porte aussi une abréviation.
- ADR 0034 : le JavaScript va dans un module de `lib/` sans import. ADR 0024 : le modèle JSON porte déjà toutes les relations, il ne change pas.
- `popupRelations` (`lib/overview-page-texts.mjs`) porte déjà les libellés des deux sens, sauf « a pour enfant ».
- FEAT-162 (menu « Colonnes ») et FEAT-161 (colonne « Ordre ») touchent le même tableau : si FEAT-162 est fusionné avant, la colonne entre dans son menu.
- Documentation : skill `overview`, `site/reference/mises-a-jour.md`.

## 4. Questions ouvertes
<!-- Questions à trancher avant ou pendant la conception. Les réponses vont dans decisions.md. Optionnel. -->
Aucune.

## 5. Critères d'acceptation
<!-- Format : - [ ] AC-1 : Étant donné un chantier qui déclare un parent, une dépendance, une origine et un remplacement, et que quatre autres citent comme dépendance, origine, chantier remplacé et parent, quand la page est générée, alors sa cellule « Relations » porte huit pastilles, avec l'abréviation de chacune et l'identifiant lié, dans l'ordre du tableau du §2 ; les deux sens d'une relation ont la classe de couleur de cette relation dans l'onglet « Relations » ; deux dépendances se suivent par numéro.
- [ ] AC-2 : Étant donné un chantier qui ne déclare rien mais qu'un autre cite, quand la page est générée, alors sa cellule porte la pastille de cette relation ; un chantier sans relation dans aucun sens a une cellule vide.
- [ ] AC-3 : Étant donné un chantier né des suites F1 et F2 de TEC-1, quand la page est générée, alors il a une seule pastille « orig. TEC-1 », TEC-1 une seule pastille « donne » vers lui, et la popup de chacune nomme les deux suites.
- [ ] AC-4 : Étant donné une pastille, d'un sens ou de l'autre, quand elle est survolée ou reçoit le focus, alors la popup donne d'abord la relation en toutes lettres avec les deux identifiants, puis le titre et l'état du chantier lié ; pour un chantier lié introuvable, la relation et « (introuvable) » seulement. Échap la ferme. La popup d'un identifiant reste celle d'aujourd'hui.
- [ ] AC-5 : Étant donné FEAT-1, qui déclare une relation et que deux autres chantiers citent, quand une de ses pastilles est cliquée, alors l'onglet « Relations » s'ouvre, son champ « Chantier ou chantier lié » vaut « FEAT-1 » et les trois relations sont montrées, aucune autre, pas même celles de FEAT-10.
- [ ] AC-6 : Étant donné l'onglet « Relations » déjà filtré (pastille de relation, recherche, champ d'en-tête) et trié, quand une pastille de la colonne est cliquée, alors ces filtres sont effacés, « Ouvertes » est libérée, le tri est gardé et toutes les relations du chantier sont montrées, y compris entre deux chantiers clos. Cliquer de nouveau la même pastille après avoir changé les filtres donne le même résultat.
- [ ] AC-7 : Étant donné une pastille cliquée depuis un tableau « Chantiers » filtré et trié, quand le bouton « Précédent » du navigateur est activé, alors l'onglet « Chantiers » revient avec les mêmes filtres et le même tri. L'adresse de la pastille, ouverte dans un nouvel onglet, montre directement l'onglet « Relations » filtré sur le chantier.
- [ ] AC-8 : Étant donné le champ de l'en-tête « Relations », quand il est ouvert, alors il propose chaque chantier lié une fois, avec son titre ; y choisir « TEC-1 » ne garde que les lignes qui ont une pastille vers TEC-1, jamais vers TEC-101. « Effacer les tris » le vide, comme les autres champs d'en-tête.
- [ ] AC-9 : Étant donné le tableau « Chantiers », quand la page est ouverte, alors l'en-tête « Relations » n'a pas de bouton de tri, et la recherche d'un identifiant lié garde la ligne.
- [ ] AC-10 : Étant donné des relations entre chantiers ouverts et entre chantiers clos, quand l'onglet « Relations » est ouvert par son bandeau au chargement de la page, alors « Ouvertes » est choisie et seules les relations dont un chantier au moins n'est pas clos sont montrées (un chantier introuvable n'est pas clos) ; la libérer, ou « Effacer les filtres », montre toutes les relations, et son nombre est celui des relations ouvertes.
- [ ] AC-11 : Étant donné des relations qui lient toutes des chantiers clos, quand l'onglet « Relations » est ouvert, alors le tableau est présent, vide sous « Ouvertes » avec « Aucune relation ne correspond. », et sans graphe ; sans aucune relation, « Aucune relation à montrer » s'affiche, comme aujourd'hui.
- [ ] AC-12 : Étant donné des relations entre chantiers clos, quand la page est générée, alors le graphe ne les montre pas et reste identique à celui d'aujourd'hui.
- [ ] AC-13 : Étant donné le clavier seul, quand on parcourt la colonne, alors chaque pastille s'atteint, Entrée suit son lien, et son nom annoncé dit la relation en toutes lettres et l'identifiant lié, pas l'abréviation.
- [ ] AC-14 : Étant donné la page de ce dépôt ouverte dans un navigateur à 1280 px, quand le tableau « Chantiers » est affiché, alors les pastilles se lisent sur toutes les couleurs de ligne, aucune n'est coupée, et la colonne ne prend pas plus de largeur que deux pastilles côte à côte (vérifié dans un navigateur à la revue).
- [ ] AC-15 : Étant donné un EPIC qui dépend de deux chantiers et a 18 enfants, quand la page est générée, alors sa cellule montre ses deux dépendances, ses six premiers enfants et « +12 » ; activer « +12 », à la souris ou au clavier, même sans JavaScript, montre les autres sur place, et l'activer de nouveau les replie. La recherche et le champ de l'en-tête trouvent aussi une relation repliée. À huit pastilles, rien n'est replié.
- [ ] AC-16 : Étant donné le site et la skill `overview`, quand le chantier est clos, alors ils décrivent la colonne et la pastille « Ouvertes » (vérifié à la revue).

## 6. Non-fonctionnel
<!-- Une ligne chacun, ou « N/A » + raison.
Questions si manquant : qui peut lire / écrire quoi, et où l'autorisation est-elle vérifiée côté serveur ? Quel volume réaliste ? Comment l'utilise-t-on au clavier et au lecteur d'écran ? -->
- Sécurité / autorisation : page locale, sans serveur ; l'identifiant lu dans l'adresse est comparé aux chantiers des relations, jamais écrit tel quel dans la page ; tout texte du modèle passe par l'échappement existant.
- Performance : affichage et filtres immédiats sur ce dépôt (environ 160 chantiers et 250 relations).
- Accessibilité : la couleur ne porte jamais seule le sens ; pastilles utilisables au clavier et nommées en toutes lettres (AC-13) ; contraste du texte d'au moins 4,5:1.
- Données personnelles : aucune.
- Compatibilité : navigateurs déjà pris en charge par la page ; modèle JSON inchangé (`schemaVersion` aussi).

## 7. Données de test
<!-- Jeux de données, comptes, cas à reproduire. Optionnel. -->

## Amendements
<!-- Après signature : une entrée datée par modification de la spec (date, quoi, pourquoi). Un point de relecture s'y cite en une ligne qui se comprend seule : « SDn accepté : le seuil avertit sans bloquer ». -->
