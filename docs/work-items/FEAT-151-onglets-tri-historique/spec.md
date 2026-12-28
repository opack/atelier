---
id: FEAT-151
type: FEAT
title: Onglets, tri et historique par chantier dans la vue d'ensemble
status: draft
tdd: yes
supervision: minimal  # full | light | minimal : vide = défaut du projet (full), fixé à la signature
branch: feat/FEAT-151-onglets-tri-historique
created_at: 2026-12-28
signed_by:
signed_at:
rel_parent: EPIC-73
rel_origin: FEAT-143
---

# FEAT-151 Onglets, tri et historique par chantier dans la vue d'ensemble

## 1. Contexte
<!-- Pourquoi maintenant ? Qui est concerné ? Quel problème (pas la solution) ?
Questions si manquant : quel problème utilisateur, observé où ? Que se passe-t-il si on ne fait rien ? -->
FEAT-143 a rendu les tableaux de la page exploitables. À l'usage, le 2026-12-28, l'utilisateur relève ce qui gêne encore :
- la page est très longue (environ 37 000 px sur ce dépôt, dont 17 000 d'historique) : passer d'une section à l'autre demande de défiler ;
- l'historique d'un chantier se lit loin de sa ligne ;
- dans « Suites ouvertes », une suite « en cours » porte une date « Close le » : c'est celle de la clôture de son chantier d'origine, mais elle se lit comme celle de la suite ;
- une suite est « en cours » dès qu'un chantier la cite, même en brouillon : c'est le cas de 23 des 27 suites « en cours » de ce dépôt, le 2026-12-28 ;
- le filtre par chantier d'origine existe, mais sa liste de 67 identifiants sans titre passe inaperçue ;
- les tableaux ne se trient que par numéro, et le tri par EPIC ne suit pas les lots ;
- dans la popup d'un identifiant, les libellés des relations (« dépend de », « attendu par »…) n'ont pas de majuscule, contrairement aux autres.

## 2. Description
<!-- Comportement attendu, du point de vue de l'utilisateur. Hors périmètre explicite.
Questions si manquant : qu'est-ce qui est hors périmètre ? Quelle est la plus petite version utile ? -->
**Onglets.** Un bandeau, qui reste visible en haut de la fenêtre pendant le défilement, porte quatre onglets : Chantiers, Suites ouvertes, Incohérences, Relations. Une seule section est montrée à la fois, Chantiers à l'ouverture.
- Suivre un lien vers une ligne ouvre l'onglet de cette ligne, puis l'amène à l'écran sous le bandeau.
- L'adresse de la page retient l'onglet ouvert : recharger la page le rouvre.
- Une section non disponible garde son onglet, avec sa raison.

**Historique dans le tableau des chantiers.** La section « Historique » disparaît. Une colonne « Historique » porte, pour chaque chantier qui a au moins une action sur la période, un bouton daté de sa dernière action ; elle est vide sinon.
- Le bouton ouvre un panneau latéral avec le contenu actuel du bloc de ce chantier (décisions, débrayages, autres commits), la période couverte et les mentions « incomplet » ou « non disponible » de l'historique.
- Le panneau se ferme par son bouton ou par Échap ; ouvrir celui d'un autre chantier remplace son contenu.
- La colonne se trie par la date de la dernière action.
- Ce qui n'est rattaché à aucun chantier (débrayages, nombre de commits) va dans « Incohérences ».
- Quand l'historique entier n'est pas disponible, la colonne est absente et la raison se lit au-dessus du tableau.

**Tri des deux tableaux.**

| Colonne | Tri |
|---|---|
| Identifiant, Suite, Chantier d'origine | au choix, par numéro (FIX-8 avant FEAT-74) ou par ID (type par ordre alphabétique, puis numéro : FEAT-74 avant FIX-8) |
| EPIC | par numéro d'EPIC, puis par lot croissant dans chaque EPIC, quel que soit le sens du tri ; sans lot en dernier. Dans « Suites ouvertes », le lot est celui du chantier d'origine |
| État | inchangé : l'ordre du parcours, pas l'alphabet |

L'en-tête des colonnes d'identifiants porte deux boutons, « N° » et « ID », chacun croissant, décroissant, puis ordre par défaut ; celui de Chantier d'origine en a un troisième, « Clos le ». Pour une suite, le numéro de la suite départage dans les deux cas (F2 avant F10). Les autres colonnes gardent leur tri.

**État d'une suite.** Il vient du chantier qui la reprend (`rel_origin: <ID>/Fn`), dans la page comme dans `atelier follow-ups`, par une seule règle :

| État de la suite | Condition |
|---|---|
| ouverte | aucun chantier ne la reprend, ou seulement des abandonnés |
| celui du chantier : brouillon, prêt, bloqué, signé, en cours, clos, livré | un chantier la reprend ; à plusieurs, l'état le plus avancé |
| fermée (absente des listes) | inchangé : ligne de fermeture, ou chantier `done` dans l'arbre jugé |

- L'ordre d'avancement, du moins au plus avancé : brouillon, signé, bloqué, prêt, en cours, clos, livré. Le plus avancé l'emporte, comme un seul chantier `done` suffit déjà à fermer la suite.
- « Clos » ou « livré » se lit quand le chantier est terminé ailleurs que dans l'arbre jugé : la suite se fermera à la fusion ou à la mise à jour de cet arbre.
- Une suite reprise, même par un brouillon, ne peut toujours pas être fermée à la main.

**Tableau des suites.**
- L'état est une pastille, avec les libellés et les couleurs du tableau des chantiers, plus « Ouverte ». Le chantier qui reprend la suite est cité à côté, sans sa branche, qui se lit dans sa ligne. Une liste à puces, chaque chantier avec sa pastille, ne sert que s'ils sont plusieurs.
- La colonne « Close le » disparaît : la date se lit sous l'identifiant, dans Chantier d'origine (« clos le 2026-11-23 »), et reste triable.
- Le filtre par état propose « Ouverte » et les états des chantiers.
- Le filtre par chantier d'origine devient un champ de saisie qui propose les identifiants présents avec leur titre. Il suit la règle de mots de la recherche, sur l'identifiant et le titre du chantier d'origine.

**Popup.** Les libellés des relations commencent par une majuscule.

**Mise en forme.** Le contenu des colonnes Identifiant, EPIC, Lot et État du tableau des chantiers est centré, en-têtes compris.

Sans JavaScript, toutes les sections sont montrées à la suite, « Historique » comprise ; le bandeau porte des liens vers elles, la colonne « Historique » est masquée, et les commandes de tri et de filtre restent inactives comme aujourd'hui.

Hors périmètre :
- le rafraîchissement de la page, automatique ou par bouton : exclu par EPIC-73 (§5), à traiter dans un chantier à part après amendement de l'EPIC ;
- le graphe des relations (FEAT-117) ;
- la règle de fermeture des suites, et l'arbre où chaque commande les juge (arbre courant pour `atelier follow-ups`, branche de référence pour la page).

## 3. Points techniques identifiés
<!-- Contraintes, dépendances ; fichiers seulement s'ils bornent le périmètre, leur liste va dans plan.md. Optionnel. -->
- État des suites : `followUpState` (`lib/follow-ups.mjs`) reçoit l'état des chantiers, que `readyOfIndex` calcule déjà pour la page ; `atelier follow-ups` l'appelle aussi. Chaque chantier de `by` porte son `state` ; ses `branches` restent dans le JSON et la sortie texte.
- Rupture : `in-progress` change de sens et `state` prend d'autres valeurs. `schemaVersion` passe de 3 à 4 (ADR 0024), annonce dans `site/reference/mises-a-jour.md`, version mineure au moins (ADR 0037).
- EPIC-73 à amender : son AC-10 décrit l'état « ouverte, ou en cours » et la branche de chaque chantier citeur.
- Le reste de la page vient de données déjà dans le modèle (lots, dates de l'historique).
- JavaScript de page dans des modules de `lib/` sans import, embarqués fonction par fonction (ADR 0034).
- Les rangs de tri restent calculés à la génération et posés en attributs `data-`.
- FEAT-117 (prêt) et FEAT-92 (brouillon) touchent aussi la page : conflits de fusion possibles, aucune dépendance.
- Documentation : `site/reference/commandes.md` et `limites.md` (section « Historique »), skills `overview` et `follow-ups`.

## 4. Questions ouvertes
<!-- Questions à trancher avant ou pendant la conception. Les réponses vont dans decisions.md. Optionnel. -->
Aucune.

## 5. Critères d'acceptation
<!-- Format : - [ ] AC-1 : Étant donné …, quand …, alors …
Chacun vérifiable : par un test automatique, ou par le moyen observable que la spec nomme (revue, CI, déploiement, mesure). Penser aux cas limites : vide, doublon, hors-ligne, utilisateur non autorisé, grand volume.
Questions si manquant : chaque critère peut-il devenir un test, ou se vérifier par un moyen observable que la spec nomme ? Que se passe-t-il si la liste est vide, très grande, si l'utilisateur n'a pas le droit, si le réseau tombe ? -->
- [ ] AC-1 : Étant donné la page ouverte, quand l'utilisateur choisit un onglet à la souris ou au clavier, alors seule la section de cet onglet est montrée et l'onglet est annoncé comme sélectionné ; à l'ouverture sans adresse particulière, c'est « Chantiers ».
- [ ] AC-2 : Étant donné la page défilée, quand on regarde le haut de la fenêtre, alors le bandeau est toujours visible, et une ligne atteinte par un lien n'est pas cachée dessous (vérifié dans un navigateur à la revue).
- [ ] AC-3 : Étant donné un lien vers une ligne d'un autre onglet, quand il est suivi, ou que la page est ouverte avec cette adresse, alors l'onglet de la ligne s'ouvre et la ligne est montrée et surlignée, même si un filtre la masquait.
- [ ] AC-4 : Étant donné un onglet choisi, quand la page est rechargée, alors le même onglet est ouvert.
- [ ] AC-5 : Étant donné une section non disponible, quand son onglet est ouvert, alors il montre la raison.
- [ ] AC-6 : Étant donné un chantier qui a des actions sur la période et un autre qui n'en a aucune, quand la page est générée, alors la colonne « Historique » du premier porte un bouton daté de sa dernière action, celle du second est vide, et la page n'a plus d'onglet « Historique ».
- [ ] AC-7 : Étant donné ce bouton, quand il est activé, alors un panneau montre les décisions, débrayages et autres commits du chantier, du plus récent au plus ancien, avec la période et les mentions « incomplet » ou « non disponible » ; Échap ou son bouton le ferme et rend le focus au bouton d'origine.
- [ ] AC-8 : Étant donné des débrayages et des commits sans chantier, quand la page est générée, alors ils se lisent dans « Incohérences » ; sans aucun, rien n'y est ajouté.
- [ ] AC-9 : Étant donné un historique non disponible, quand la page est générée, alors le tableau des chantiers n'a pas de colonne « Historique » et la raison se lit au-dessus.
- [ ] AC-10 : Étant donné FIX-8, FEAT-74 et FEAT-9, quand la colonne Identifiant est triée par numéro croissant, alors l'ordre est FIX-8, FEAT-9, FEAT-74 ; par ID croissant, FEAT-9, FEAT-74, FIX-8. Même règle pour Suite et Chantier d'origine, FEAT-9/F2 venant avant FEAT-9/F10.
- [ ] AC-11 : Étant donné des chantiers de deux EPIC avec et sans lot, quand la colonne EPIC est triée dans un sens puis dans l'autre, alors les EPIC s'inversent, les lots restent croissants dans chaque EPIC, les chantiers sans lot les suivent, et les chantiers sans EPIC restent en dernier ; de même pour les suites, par le lot de leur chantier d'origine.
- [ ] AC-12 : Étant donné les deux tableaux, quand la colonne État est triée, alors l'ordre est celui de FEAT-143 pour les chantiers, et le même, précédé de « Ouverte », pour les suites.
- [ ] AC-13 : Étant donné des suites sans chantier qui les reprend, reprise par un abandonné, par un brouillon, par un prêt, par un en cours, et par un brouillon et un en cours, quand `atelier follow-ups --json` et `atelier overview --json` sont lancées sur la branche de référence, alors les deux donnent les mêmes états : `open`, `open`, `draft`, `ready`, `in-progress`, `in-progress`, et chaque chantier de `by` a son `state` ; la sortie texte les écrit en français.
- [ ] AC-18 : Étant donné une suite reprise par un chantier `done` sur sa seule branche, quand les deux commandes sont lancées depuis la branche de référence, alors son état est `done` ; une fois le chantier fusionné, elle n'est plus listée.
- [ ] AC-19 : Étant donné une suite ouverte, une reprise par un brouillon et une par deux chantiers, quand la page est générée, alors leurs états sont des pastilles aux libellés des chantiers, le chantier est cité sans branche, et seule la troisième a une liste à puces.
- [ ] AC-20 : Étant donné le tableau des suites, quand la page est générée, alors la date de clôture se lit sous l'identifiant du chantier d'origine, sans colonne à part, et le bouton « Clos le » trie par cette date, les dates inconnues en dernier.
- [ ] AC-21 : Étant donné la popup d'un chantier qui a des relations, quand elle s'ouvre, alors chacun de ses libellés commence par une majuscule.
- [ ] AC-14 : Étant donné le champ « Chantier d'origine », quand l'utilisateur saisit un identifiant, un numéro ou un mot du titre, alors seules les suites des chantiers d'origine correspondants sont montrées ; vidé ou réinitialisé, il ne filtre plus ; ses suggestions donnent identifiant et titre.
- [ ] AC-15 : Étant donné le tableau des chantiers, quand la page est ouverte, alors les colonnes Identifiant, EPIC, Lot et État sont centrées (vérifié dans un navigateur à la revue).
- [ ] AC-16 : Étant donné la page sans JavaScript, quand elle est ouverte, alors toutes les sections, « Historique » comprise, sont lisibles à la suite, le bandeau mène à chacune et aucun bouton inactif de la colonne « Historique » n'est montré.
- [ ] AC-17 : Étant donné un titre, un sujet de commit ou un auteur qui contient du HTML, quand il est montré dans le panneau, une suggestion ou une pastille, alors il s'affiche comme du texte.

## 6. Non-fonctionnel
<!-- Une ligne chacun, ou « N/A » + raison.
Questions si manquant : qui peut lire / écrire quoi, et où l'autorisation est-elle vérifiée côté serveur ? Quel volume réaliste ? Comment l'utilise-t-on au clavier et au lecteur d'écran ? -->
- Sécurité / autorisation : page locale en lecture seule ; toute donnée passe par l'échappement unique (AC-17)
- Performance : changement d'onglet, tri et filtre sans délai perceptible sur 150 chantiers et 170 suites, vérifié dans un navigateur à la revue
- Accessibilité : onglets au clavier selon le modèle ARIA `tablist`, tri annoncé par `aria-sort` avec la clé choisie (N°, ID ou Clos le), panneau qui prend puis rend le focus, état jamais porté par la seule couleur, contraste AA
- Données personnelles : N/A, aucune donnée de plus que la page actuelle
- Compatibilité : navigateurs à jour, sans dépendance ni réseau ; `schemaVersion` à 4

## 7. Données de test
<!-- Jeux de données, comptes, cas à reproduire. Optionnel. -->
Modèles fournis en mémoire (`helpers-overview-page.mjs`) ; dépôts git de test pour l'état des suites. Essai dans un navigateur sur ce dépôt.

## Amendements
<!-- Après signature : une entrée datée par modification de la spec (date, quoi, pourquoi). Un point de relecture s'y cite en une ligne qui se comprend seule : « SDn accepté : le seuil avertit sans bloquer ». -->
