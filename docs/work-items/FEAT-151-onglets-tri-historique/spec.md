---
id: FEAT-151
type: FEAT
title: Onglets, tri et historique par chantier dans la vue d'ensemble
status: done
branch: feat/FEAT-151-onglets-tri-historique
created_at: 2026-12-28
signed_by: Opack
signed_at: 2026-12-28
rel_parent: EPIC-73
rel_origin: FEAT-143
spec_reviewed_at: 2026-12-28
slice_tdd: 
adrs_reviewed: 0077
tests_reviewed_at: 2026-12-30
tests_commit: 9b4d3de
slice: work-item
overfit_checked_at: 
slice_base: 0d2bf84cfa52e3505f9e8ed4fb822bc5541027a0
last_slice: 3
reviewed_commit: 91a98d351462d630975822199467053650d6c205
done_at: 2026-12-31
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
**Onglets.** Un bandeau, qui reste visible en haut de la fenêtre pendant le défilement, porte cinq onglets : Chantiers, Suites ouvertes, Incohérences, Relations, À propos. Une seule section est montrée à la fois, Chantiers à l'ouverture.
- « À propos » porte ce que disait l'en-tête de la page : la date de génération, le mode et la branche de référence, dans un tableau dont la première colonne nomme chaque information. L'avertissement d'une page peut-être incomplète reste visible au-dessus de chaque section.
- Le titre d'une section ne s'affiche que sans JavaScript : l'onglet choisi le dit déjà.
- Suivre un lien vers une ligne ouvre l'onglet de cette ligne, puis l'amène à l'écran sous le bandeau.
- L'adresse de la page retient l'onglet ouvert : recharger la page le rouvre.
- Une section non disponible garde son onglet, avec sa raison.

**Historique dans le tableau des chantiers.** La section « Historique » disparaît de la page, avec ou sans JavaScript (SD2). Une colonne « Historique » porte, pour chaque chantier qui a au moins une action sur la période, un bouton daté du commit de sa dernière action (SD10) ; elle est vide sinon.
- Le bouton ouvre un panneau latéral avec le contenu actuel du bloc de ce chantier, dans son ordre actuel : décisions et débrayages, du plus récent au plus ancien, puis les autres commits, dépliés à l'ouverture, dans un tableau Date, Description, Auteur.
- Le panneau n'est pas modal. Il se ferme par son bouton, par Échap (qui ferme d'abord la popup d'un identifiant, si elle est ouverte), quand on clique en dehors, quand un lien est suivi ou quand on change d'onglet ; ouvrir celui d'un autre chantier remplace son contenu (SD5).
- La colonne se trie par la date de la dernière action.
- Ce qui n'est rattaché à aucun chantier (débrayages, commits) se lit dans le sous-onglet « Sans chantier » d'« Incohérences », sur la même période, sans compter comme une incohérence (SD4). C'est un tableau, du plus récent au plus ancien : Date, Type, Commit (identifiant court), Description, Auteur, avec tri par date, par type (dans l'ordre des pastilles) et par auteur, pastilles par type, recherche et champ de filtre dans l'en-tête d'« Auteur », qui propose les auteurs présents.
- Les types : « Réservation de chantier », « Réservation d'ADR », « Fusion » (commit de fusion), « Débrayage » et « Hors chantier » pour le reste. Chaque type a sa couleur ; « Hors chantier » et « Débrayage » ressortent.
- La réservation d'un chantier connu n'y figure pas : elle est dans l'historique de ce chantier.
- Un commit est rattaché à un chantier connu par `commitFormat`, sinon par `[<ID>]` en tête de son message ou juste après un préfixe `type(portée): ` (portée facultative). C'est la forme du titre d'une PR, que garde une fusion en un seul commit. `atelier check-commits` ne change pas : il juge toujours selon `commitFormat`.
- La période couvre les 90 derniers jours, réglables par projet (`historyDays` de `.claude/atelier.json`, un nombre entier de jours). Une valeur invalide est ignorée et signalée comme celle de `staleDays`.
- La période se lit en petit sous le titre de la colonne (« (90 derniers jours) »), ses dates exactes au survol, et plus en haut de la page. Seules les mentions « Historique incomplet » ou « Fusions non disponibles » s'y lisent encore, quand il y a lieu : une cellule vide ne doit pas passer pour une absence d'action (SB2).
- Les chantiers clos restent masqués à l'ouverture, leur historique aussi, par la pastille « Ouverts » : les pastilles « Clos », « Livré » et « Abandonné » les donnent (SD7).

**Incohérences.** L'onglet a deux sous-onglets, « Chantiers à l'arrêt » (à l'ouverture) et « Sans chantier », chacun avec, juste sous les sous-onglets et en italique, une phrase qui dit ce que montre son tableau :
- « Chantiers signés sans commit depuis plus de 14 jours. » (le seuil du projet, `staleDays`) : un tableau Chantier, Dernier commit, À l'arrêt, le plus ancien d'abord, avec les tris et le champ de filtre des autres colonnes d'identifiants. Un chantier signé qui avance n'y figure pas ; un chantier dont la branche est introuvable y est, avec cette raison. Sans aucun, « Aucun chantier à l'arrêt » s'affiche.
- « Commits des 90 derniers jours qui ne sont rattachés à aucun chantier. » (la période de l'historique) : le tableau « Sans chantier ». Sans aucun, une phrase le dit.
- Les autres incohérences (doublons, débrayages des worktrees, écarts de plan d'EPIC) et les avertissements, rares et sans forme commune, restent des phrases au-dessus des sous-onglets, seulement quand il y en a.
- L'adresse de la page retient le sous-onglet. Sans JavaScript, les deux se lisent à la suite ; tous les chantiers signés y sont, avec la date de leur dernier commit, l'âge se jugeant à l'affichage.

**Tri des tableaux.**

| Colonne | Tri |
|---|---|
| Identifiant, Suite, et les deux chantiers d'une relation | au choix, par numéro (FIX-8 avant FEAT-74) ou par ID (type par ordre alphabétique, puis numéro : FEAT-74 avant FIX-8) |
| Causes et Traitée par | par numéro ou par ID, comme ci-dessus, du premier chantier cité ; les lignes qui n'en citent aucun en dernier |
| EPIC | par numéro d'EPIC, puis par lot croissant dans chaque EPIC, quel que soit le sens du tri ; sans lot en dernier. Dans « Suites ouvertes », le lot est celui du chantier d'origine |
| État | inchangé : l'ordre du parcours, pas l'alphabet |

L'en-tête des colonnes d'identifiants porte deux boutons, « ID » puis « N° » (du plus large au plus précis, comme se lit un identifiant), chacun croissant, décroissant, puis ordre par défaut. Pour une suite, le numéro de la suite départage dans les deux cas (F2 avant F10). Seul le bouton de la clé active porte la flèche du tri (SD6). Les autres colonnes gardent leur tri.

**Pastilles de filtre.** Elles remplacent les listes déroulantes « État », « Type » et « Relation » : état et type dans « Chantiers », état dans « Suites ouvertes », type dans « Sans chantier », relation dans « Relations ».
- Un clic choisit une pastille, un second la libère. Plusieurs pastilles d'un groupe s'additionnent (Prêt et Bloqué : les deux) ; deux groupes se croisent (Prêt, et FEAT ou FIX). Sans pastille choisie, le groupe ne filtre rien : aucun filtre n'agit sans se voir.
- Le nombre est dans un badge à part, à droite du libellé, de la teinte de la pastille en plus foncé et plus vif, et non grisée ; sur une pastille déjà foncée (Bloqué, Prêt, Hors chantier), l'écart est assez grand pour que le badge s'en détache au premier regard. Le libellé commence par une majuscule (« Dépend de », puis 32) : les deux ne se lisent pas comme une seule phrase.
- Chacune porte le nombre de lignes qu'elle montrerait, compte tenu de tous les autres filtres mais pas des pastilles de son groupe : avec tous les types sauf EPIC, « En cours » compte les travaux en cours hors EPIC. À zéro, elle est inactive, sauf si elle est choisie.
- Dans « Chantiers », une pastille « Ouverts », avant les états, est choisie à l'ouverture : elle montre les chantiers ni clos, ni livrés, ni abandonnés, et ceux qui sont clos en attente de livraison. Un cadre entoure « Ouverts » et les états qu'elle réunit (Brouillon, Prêt, Bloqué, Signé, En cours) ; il est plus marqué, sur fond gris, quand elle est choisie.
- « Ouverts » et les états de ce cadre se remplacent : choisir « Prêt » la libère, la choisir les libère. Hors du cadre, « Clos », « Livré » et « Abandonné » s'additionnent avec elle comme avec les autres : « Ouverts » et « Livré » montrent les deux. Ne voir que les livrés demande donc aussi de libérer « Ouverts ».
- « Ouverts » libérée, sans état choisi, le tableau montre tous les chantiers, clos compris. Le bouton « Montrer les clos » disparaît.
- La recherche, les champs et « Favoris » se croisent avec ces pastilles comme avec les autres. Une recherche qui ne trouve qu'un chantier livré ne montre donc rien sous « Ouverts », mais la pastille « Livré » porte alors 1.
- Suivre un lien vers une ligne masquée choisit « Ouverts », ou la pastille de son état si le chantier est clos.
- La ligne « Travaux en cours (hors EPIC) » disparaît, sauf si le projet déclare une limite (`wipLimit`), qu'elle est seule à signaler.

**Champ « Chantier » du tableau des chantiers.** Même champ que « Chantier d'origine », sur l'identifiant et le titre de chaque ligne. Rempli, il se croise avec les pastilles, comme la recherche.

**Champ « EPIC ».** Dans « Chantiers » et « Suites ouvertes », il remplace la liste déroulante et marche comme un champ de chantier, sur l'identifiant et le titre des EPIC présents. Il se croise lui aussi avec les pastilles.

**Liste d'un champ.** Chaque choix s'y lit « FEAT-151 · Onglets, tri… », l'identifiant séparé du titre par un point médian.

**Croix d'un champ.** Dans tout champ de chantier ou d'EPIC, une croix, à côté de la flèche, le vide et y garde le focus. Elle ne se montre que s'il est rempli.

**Remise à zéro.** Deux liens courts, « Effacer les filtres » et « Effacer les tris », sur la ligne « Lignes affichées », chacun montré seulement s'il y a quelque chose à effacer, avec une icône marquée d'une petite croix.
- « Effacer les filtres » (entonnoir) libère les pastilles, « Ouverts » comprise, et vide la recherche et, dans « Relations », le champ au-dessus du tableau. Il ne touche ni aux champs ni aux tris posés dans les en-têtes.
- « Effacer les tris » (icône de tri) rend l'ordre par défaut et vide les champs des en-têtes. Il ne touche pas à ce qui est au-dessus du tableau. Son texte au survol dit qu'il vide aussi ces champs, quand le tableau en a.

**Filtre dans l'en-tête.** Les champs quittent la barre de filtres : l'en-tête d'Identifiant, d'EPIC et de Causes (« Chantiers »), de Suite, d'EPIC et de Traitée par (« Suites ouvertes »), de Chantier et de Chantier lié (« Relations »), d'Auteur (« Sans chantier ») porte un bouton à icône de filtre, de la taille des boutons « ID » et « N° » et toujours sous le titre de la colonne.
- Il ouvre sous l'en-tête un petit cadre avec le champ, prêt à la saisie. Un choix dans la liste, Échap ou un clic en dehors le ferme ; ce qui est écrit continue de filtrer.
- Tant que le champ est rempli, le bouton est marqué (entonnoir et bordure bleus, plus épaisse, sur fond clair) et son nom dit ce qui est demandé : un filtre fermé ne doit pas passer inaperçu.
- Sous « Causes », le champ retient les chantiers dont une cause cite le chantier demandé ; sous « Traitée par », les suites qu'il reprend. Chacun ne propose que les chantiers cités dans sa colonne, avec leur titre.
- L'en-tête reste accessible quand aucune ligne ne correspond.
- Dans « Relations », le champ au-dessus du tableau reste : il cherche dans les deux colonnes à la fois, ce que les champs des en-têtes, qui se croisent, ne font pas. Il s'appelle « Chantier ou chantier lié ».

**Favoris.** Dans « Chantiers », la première colonne porte une étoile qui met le chantier en favori ou l'en retire : dorée et cernée d'un trait plus sombre quand elle est choisie, vide sinon, plus grande que le texte.
- La colonne se trie : un premier clic met les favoris en tête, un deuxième en fin, un troisième rend l'ordre par défaut. Tant que ce tri est actif, une étoile cliquée déplace aussitôt sa ligne, et garde le focus.
- Une pastille « ★ Favoris », avec son nombre, ne montre que les favoris. Elle se croise avec les pastilles d'état et de type, les champs et la recherche (favoris en cours, favoris d'un EPIC…).
- Les favoris sont conservés par le navigateur, sur ce poste, pour la page de ce projet : ils survivent au rechargement et à une nouvelle génération de la page au même endroit. Ils ne sont ni partagés ni écrits dans le dépôt.
- Si le navigateur refuse de les conserver, l'étoile marche jusqu'à la fermeture de la page.
- Retirer l'étoile d'un chantier pendant que la pastille est choisie le retire aussitôt du tableau. « Effacer les filtres » libère la pastille, sans toucher aux étoiles.

**Documents d'un chantier.** Dans « Chantiers », une colonne « Documents » donne les liens « Revue » et « Bilan », chacun vers le fichier du chantier (`review.md`, `report.md`), ouvert dans un nouvel onglet du navigateur.
- Un lien n'existe que si le fichier existe dans l'arbre courant : un chantier qui ne vit que sur une autre branche n'en a pas.
- Le chemin est relatif à la page : les liens valent sur le poste qui l'a générée, pas dans une copie envoyée ailleurs. Le navigateur montre le texte du fichier, sans mise en forme.

**Branche.** La colonne ne montre que le nom de la branche ; la provenance (« lu dans origin/… ») se lit au survol.

**État d'une suite.** Il vient du chantier qui la reprend (`rel_origin: <ID>/Fn`), dans la page comme dans `atelier follow-ups`, par une seule règle :

| État de la suite | Condition |
|---|---|
| ouverte | aucun chantier ne la reprend, ou seulement des chantiers abandonnés dans leur version montrée (SB1) |
| celui du chantier : brouillon, prêt, bloqué, signé, en cours, clos, livré | un chantier la reprend ; à plusieurs, l'état le plus avancé |
| fermée (absente des listes) | inchangé : ligne de fermeture, ou chantier `done` dans l'arbre jugé |

- L'ordre d'avancement, du moins au plus avancé : brouillon, signé, bloqué, prêt, en cours, clos, livré. Le plus avancé l'emporte, comme un seul chantier `done` suffit déjà à fermer la suite.
- « Clos » ou « livré » se lit quand le chantier est terminé ailleurs que dans l'arbre jugé : la suite se fermera à la fusion ou à la mise à jour de cet arbre.
- Une suite reprise, même par un brouillon, ne peut toujours pas être fermée à la main. `atelier close-follow-up` suit la même règle : son refus donne l'état réel (« reprise par FEAT-9 (brouillon) »), et il accepte une suite que seuls des abandonnés reprenaient (SB1).
- Sans branche de référence connue, un chantier signé et pas commencé donne « signé », ni prêt ni bloqué ; la commande répond toujours et montre les avertissements du calcul des prêts (SD3).

**Tableau des suites.**
- L'état est une pastille, avec les libellés et les couleurs du tableau des chantiers, plus « Ouverte ». Le chantier qui reprend la suite est dans la colonne suivante, « Traitée par », sans sa branche, qui se lit dans sa ligne ; triable par numéro ou par ID. Une liste à puces ne sert que s'ils sont plusieurs ; l'état de chacun se lit dans sa popup.
- La ligne prend la couleur de son état, comme dans le tableau des chantiers ; une suite ouverte n'en a pas.
- Les colonnes « Chantier d'origine » et « Close le » disparaissent. Dans l'identifiant d'une suite (TEC-1/F2), la partie TEC-1 mène à la ligne de ce chantier et ouvre sa popup.
- Une colonne « Créée le », triable, donne la date de clôture du chantier d'origine : c'est son bilan qui crée la suite.
- Les pastilles d'état ne proposent que les états présents dans le tableau (SD9).
- Le filtre par chantier d'origine devient un champ de saisie qui ouvre une liste des identifiants présents avec leur titre, par la flèche placée dans le champ ou en écrivant ; la liste se réduit à ce qui est écrit (« feat-9 » : FEAT-91, FEAT-92…). Une saisie en forme d'identifiant ne montre dans le tableau que les suites de ce chantier (TEC-1, pas TEC-101), donc aucune s'il n'y en a pas ; toute autre saisie suit la règle de mots de la recherche, sur l'identifiant et le titre (SD1).

**Tableau des relations.** Il remplace la liste à puces, avec les mêmes relations (celles dont une extrémité au moins n'est pas close), et trois colonnes : Chantier, Relation, Chantier lié.
- Chaque identifiant mène à sa ligne et ouvre sa popup ; « introuvable » et la suite d'origine (« suite F1 ») restent dits à côté du chantier lié.
- Recherche, pastilles par relation, un champ de filtre dans l'en-tête de chaque colonne de chantiers, et un champ au-dessus du tableau, qui retient les relations où le chantier est d'un côté ou de l'autre, selon la règle du champ « Chantier d'origine ».
- Chaque relation a sa couleur : pastille de filtre, pastille dans la colonne « Relation », ligne du tableau, traits et légende du graphe. Le libellé et le style du trait restent : la couleur ne porte jamais seule le sens.
- Le graphe reste dessous, avec les mêmes nœuds et la même disposition.

**Popup.** Les libellés des relations commencent par une majuscule.

**Mise en forme.** Tous les en-têtes de colonne sont centrés, dans tous les tableaux ; ceux d'« À propos », en-têtes de ligne, restent à gauche. Colonnes au contenu centré :
- chantiers : Favoris, Identifiant, EPIC, Lot, État, Historique et Documents ;
- suites : Suite, EPIC, État, Traitée par et Créée le ;
- incohérences : toutes celles des chantiers à l'arrêt, et toutes celles de « Sans chantier » sauf Description ;
- relations : toutes.

Les cellules d'en-tête de tous les tableaux ont un fond discret, qui les distingue des lignes blanches. Le nombre dans son badge, le badge dans sa pastille et l'entonnoir dans son bouton sont centrés en hauteur. Les liens d'effacement sont sur la même ligne de base que « Lignes affichées ». Dans la colonne « Causes », chaque cause est à la ligne, sans puce.

Sans JavaScript, les cinq sections sont montrées à la suite et le bandeau porte des liens vers elles ; la colonne « Historique » est masquée, l'historique n'étant pas accessible, et les commandes de tri et de filtre restent inactives comme aujourd'hui.

Hors périmètre :
- le rafraîchissement de la page, automatique ou par bouton : exclu par EPIC-73 (§5), à traiter dans un chantier à part après amendement de l'EPIC ;
- le contenu des documents dans la page elle-même, mis en forme : à porter par un autre chantier ;
- le graphe des relations, sauf la couleur de ses traits (FEAT-117, dont la spec, qui dit la liste « inchangée », sera à amender : la référence devient le tableau) ;
- un titre court par suite : il change le format des bilans, dans un chantier à part, qui le montrera aussi dans cette page ;
- la règle de fermeture des suites (sauf le cas de l'abandon, ci-dessus), et l'arbre où chaque commande les juge (arbre courant pour `atelier follow-ups`, branche de référence pour la page).

## 3. Points techniques identifiés
<!-- Contraintes, dépendances ; fichiers seulement s'ils bornent le périmètre, leur liste va dans plan.md. Optionnel. -->
- État des suites : `followUpState` (`lib/follow-ups.mjs`) reçoit l'état des chantiers, que `readyOfIndex` calcule déjà pour la page ; `atelier follow-ups` l'appelle aussi. Chaque chantier de `by` porte son `state` ; ses `branches` restent dans le JSON et la sortie texte.
- Rupture : `in-progress` change de sens et `state` prend d'autres valeurs, dans les deux JSON. `schemaVersion` passe de 3 à 4 (ADR 0024) ; celui d'`atelier follow-ups`, sans version, est nommé dans l'annonce (SD11), dans `site/reference/mises-a-jour.md`, version mineure au moins (ADR 0037).
- L'AC-10 d'EPIC-73 est amendé en ce sens le 2026-12-28.
- `closeRefusal` (`atelier close-follow-up`) appelle aussi `followUpState`.
- Le contenu de chaque panneau est écrit dans la page à la génération, invisible.
- Dans le modèle, `history.unattachedCount` devient la liste des commits sans chantier (`HistoryCommit`) ; `schemaVersion` reste à 4, pas encore livrée, et l'annonce le dit.
- Le reste de la page vient de données déjà dans le modèle (lots, dates de l'historique).
- JavaScript de page dans des modules de `lib/` sans import, embarqués fonction par fonction (ADR 0034).
- Les rangs de tri restent calculés à la génération et posés en attributs `data-`.
- FEAT-117 (prêt) et FEAT-92 (brouillon) touchent aussi la page : conflits de fusion possibles, aucune dépendance.
- Documentation : `site/reference/commandes.md` (dont `close-follow-up`) et `limites.md` (section « Historique », chantiers clos masqués), `site/fondations/chantier.md`, `site/cycle/cloture.md`, skills `overview` et `follow-ups`.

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
- [ ] AC-6 : Étant donné un chantier qui a des actions sur la période et un autre qui n'en a aucune, quand la page est générée, alors la colonne « Historique » du premier porte un bouton daté de sa dernière action, celle du second est vide, et la page n'a plus ni section ni onglet « Historique ». La date est celle du commit.
- [ ] AC-7 : Étant donné ce bouton, quand il est activé, alors un panneau montre les décisions et débrayages du chantier, du plus récent au plus ancien, puis ses autres commits, visibles sans rien déplier, dans un tableau Date, Description, Auteur ; Échap ou son bouton le ferme et rend le focus au bouton d'origine ; suivre un lien, changer d'onglet ou cliquer hors du panneau le ferme, sans déplacer le focus vers le bouton d'origine ; popup ouverte, un premier Échap ne ferme qu'elle.
- [ ] AC-8 : Étant donné des débrayages et des commits sans chantier, quand la page est générée, alors ils se lisent dans le sous-onglet « Sans chantier » d'« Incohérences », sous une phrase qui dit leur période ; sans aucun, une phrase le dit. Chacun y est une ligne du tableau Date (UTC), Type, Commit, Description, Auteur, du plus récent au plus ancien.
- [ ] AC-9 : Étant donné un historique incomplet, ou dont les fusions ne sont pas disponibles, quand la page est générée, alors la mention correspondante se lit au-dessus du tableau des chantiers, sans rien ouvrir ; historique complet, rien ne s'y lit. Dans les deux cas, la période se lit dans l'en-tête de la colonne « Historique ».
- [ ] AC-10 : Étant donné FIX-8, FEAT-74 et FEAT-9, quand la colonne Identifiant est triée par numéro croissant, alors l'ordre est FIX-8, FEAT-9, FEAT-74 ; par ID croissant, FEAT-9, FEAT-74, FIX-8. Même règle pour Suite et pour les deux chantiers d'une relation, FEAT-9/F2 venant avant FEAT-9/F10. Le bouton de la clé active est le seul à porter la flèche et à être annoncé comme actif ; « ID » précède « N° ».
- [ ] AC-11 : Étant donné des chantiers de deux EPIC avec et sans lot, quand la colonne EPIC est triée dans un sens puis dans l'autre, alors les EPIC s'inversent, les lots restent croissants dans chaque EPIC, les chantiers sans lot les suivent, et les chantiers sans EPIC restent en dernier ; de même pour les suites, par le lot de leur chantier d'origine.
- [ ] AC-12 : Étant donné les deux tableaux, quand la colonne État est triée, alors l'ordre est celui de FEAT-143 pour les chantiers, et le même, précédé de « Ouverte », pour les suites.
- [ ] AC-13 : Étant donné des suites sans chantier qui les reprend, reprise par un abandonné, par un brouillon, par un prêt, par un en cours, et par un brouillon et un en cours, quand `atelier follow-ups --json` et `atelier overview --json` sont lancées sur la branche de référence, alors les deux donnent les mêmes états : `open`, `open`, `draft`, `ready`, `in-progress`, `in-progress`, et chaque chantier de `by` a son `state` ; la sortie texte les écrit en français.
- [ ] AC-14 : Étant donné une suite reprise par un chantier `done` sur sa seule branche, quand les deux commandes sont lancées depuis la branche de référence, alors son état est `done` ; une fois le chantier fusionné, elle n'est plus listée.
- [ ] AC-15 : Étant donné une suite reprise par un seul chantier, abandonné sur sa seule branche, quand les deux commandes sont lancées depuis la branche de référence, alors son état est `open` et `atelier close-follow-up` accepte de la fermer ; reprise par un brouillon, la fermeture est refusée avec un message qui donne l'état « brouillon ».
- [ ] AC-16 : Étant donné une branche en retard sur la branche de référence, où un chantier qui reprend une suite est livré, quand `atelier follow-ups --json` y est lancée, alors la suite est `delivered` ; sans branche de référence, la commande répond, et une suite reprise par un chantier signé et pas commencé est `signed`.
- [ ] AC-17 : Étant donné une suite ouverte, une reprise par un brouillon et une par deux chantiers, quand la page est générée, alors leurs états sont des pastilles aux libellés des chantiers, la colonne « État » ne contient que la pastille, le chantier est cité sans branche dans « Traitée par », vide pour la première, et seule la troisième a une liste à puces ; les pastilles d'état ne proposent que les états présents.
- [ ] AC-18 : Étant donné le tableau des suites, quand la page est générée, alors la date de clôture du chantier d'origine se lit dans la colonne « Créée le », qui se trie, les dates inconnues en dernier, et le tableau n'a plus de colonne « Chantier d'origine ».
- [ ] AC-19 : Étant donné la popup d'un chantier qui a des relations, quand elle s'ouvre, alors chacun de ses libellés commence par une majuscule.
- [ ] AC-20 : Étant donné le champ « Chantier d'origine », quand l'utilisateur saisit un identifiant, un numéro ou un mot du titre, alors seules les suites des chantiers d'origine correspondants sont montrées ; la saisie exacte « TEC-1 » ne montre pas les suites de TEC-101 ; « feat-9 », sans suite de FEAT-9, n'en montre aucune, et la liste du champ propose FEAT-91 et FEAT-92 ; vidé, il ne filtre plus ; ses suggestions donnent identifiant et titre.
- [ ] AC-21 : Étant donné les tableaux des onglets, quand la page est ouverte, alors tous leurs en-têtes de colonne sont centrés, et le contenu des seules colonnes que nomme « Mise en forme » (§2) l'est (vérifié dans un navigateur à la revue).
- [ ] AC-22 : Étant donné la page sans JavaScript, quand elle est ouverte, alors ses cinq sections sont lisibles à la suite, chacune sous son titre, le bandeau mène à chacune et la colonne « Historique » n'est pas montrée.
- [ ] AC-23 : Étant donné un titre, un sujet de commit ou un auteur qui contient du HTML, quand il est montré dans le panneau, la liste des commits sans chantier, une suggestion ou une pastille, alors il s'affiche comme du texte.
- [ ] AC-24 : Étant donné la page ouverte, quand l'onglet « À propos » est choisi, alors il montre, dans un tableau dont la première colonne est faite d'en-têtes de ligne, la date de génération, le mode et la branche de référence, et aucun autre onglet ne les montre ; aucun onglet ne montre de titre de section ; si le remote n'a pas été récupéré, l'avertissement se lit dans chaque onglet.
- [ ] AC-25 : Étant donné une suite ouverte et une reprise par un chantier en cours, quand la page est générée, alors la ligne de la seconde a la couleur des chantiers en cours et celle de la première n'en a pas (rendu vérifié dans un navigateur à la revue).
- [ ] AC-26 : Étant donné la suite TEC-1/F2, quand son identifiant est montré dans le tableau, alors seule la partie TEC-1 est un lien vers la ligne de TEC-1, et ouvre la popup de TEC-1 au survol et au focus.
- [ ] AC-27 : Étant donné des relations de plusieurs sortes, dont une vers un chantier introuvable et une vers une suite, quand l'onglet « Relations » est ouvert, alors chacune est une ligne Chantier, Relation, Chantier lié, avec ces mentions ; les trois colonnes se trient, les pastilles par relation, la recherche et les champs restreignent les lignes : « TEC-1 » donne, dans le champ « Chantier ou chantier lié », les relations où TEC-1 est d'un côté ou de l'autre, dans celui de « Chantier » ou de « Chantier lié », celles où il est de ce côté, jamais celles de TEC-101 ; chaque champ d'en-tête ne propose que les chantiers de sa colonne ; sans relation, « Aucune relation à montrer » s'affiche.
- [ ] AC-28 : Étant donné, sans chantier, une réservation d'ADR, une réservation d'un chantier inconnu, un commit de fusion, un débrayage et un commit ordinaire, quand la page est générée, alors chacun porte son type, d'une couleur propre à ce type (« Réservation d'ADR », « Réservation de chantier », « Fusion », « Débrayage », « Hors chantier »), les pastilles par type ne montrent que ceux des types choisis, et `atelier overview --json` donne le type de chaque commit .
- [ ] AC-29 : Étant donné la réservation du numéro d'un chantier connu, quand l'historique est calculé, alors elle est dans les commits de ce chantier et pas parmi les commits sans chantier.
- [ ] AC-30 : Étant donné un champ de chantier, quand l'utilisateur clique sur sa flèche, placée dans le champ (vérifié dans un navigateur à la revue), ou y écrit, alors une liste s'ouvre, réduite à ce qui est écrit ; un choix, au clic ou au clavier (flèches, Entrée), remplit le champ et filtre le tableau ; Échap ou un clic ailleurs la ferme.
- [ ] AC-31 : Étant donné des commits aux sujets « [FEAT-1] Titre (#12) » et « docs: [FEAT-1] titre », hors de `commitFormat`, quand l'historique est calculé, alors ils sont dans les commits de FEAT-1 s'il est connu, et sans chantier sinon ; « Suite de [FEAT-1] » reste sans chantier.
- [ ] AC-32 : Étant donné les pastilles de chacun des quatre tableaux, quand l'utilisateur en choisit deux du même groupe (hors « Ouverts » avec un état de son cadre, AC-36), alors les lignes de l'une et de l'autre sont montrées, et elles seules ; choisir aussi une pastille d'un autre groupe croise les deux ; en libérer une la retire ; aucune choisie, ou « Effacer les filtres », ne filtre plus, chantiers clos compris. Aucun de ces tableaux n'a plus de liste « État », « Type » ou « Relation », et chaque pastille est annoncée comme choisie ou non.
- [ ] AC-33 : Étant donné deux FEAT et un EPIC en cours et un FIX prêt, quand la page s'ouvre, alors « En cours » porte 3 et « Prêt » 1 ; quand FEAT et FIX sont choisis, « En cours » porte 2 ; quand « Prêt » est choisi ensuite, « En cours » porte toujours 2 et la pastille FEAT, à 0 mais choisie, peut encore être libérée ; une pastille à 0 non choisie est inactive.
- [ ] AC-34 : Étant donné le tableau des chantiers, quand l'utilisateur remplit son champ « Chantier », alors, parmi les lignes que montrent les pastilles, seules les correspondantes restent, selon les règles d'AC-20 et d'AC-30 ; celui d'un chantier livré, sous « Ouverts », n'en laisse aucune et la pastille « Livré » porte 1.
- [ ] AC-35 : Étant donné un projet sans `wipLimit`, quand la page est générée, alors « Travaux en cours (hors EPIC) » n'y est pas ; avec une limite, la ligne donne le compte, la limite et si elle est atteinte.
- [ ] AC-36 : Étant donné des chantiers ouverts, livrés et abandonnés, quand la page s'ouvre, alors la pastille « Ouverts » est choisie, porte leur nombre et seuls les ouverts sont montrés ; « Livré » choisi aussi, les ouverts et les livrés sont montrés, et « Ouverts » reste choisie ; « Ouverts » libérée, seuls les livrés le sont ; choisir « Prêt » libère « Ouverts » mais pas « Livré », et choisir « Ouverts » libère « Prêt » mais pas « Livré » ; de même pour « Clos » et « Abandonné » ; aucune choisie, tous sont montrés ; quand un lien vers un chantier livré masqué est suivi, alors sa ligne est montrée et la pastille « Livré » est choisie.
- [ ] AC-37 : Étant donné des suites reprises par FIX-8 et FEAT-74 et une suite ouverte, quand la colonne « Traitée par » est triée, alors FIX-8 vient avant FEAT-74 par numéro, après par ID, et la suite ouverte en dernier ; étant donné des chantiers bloqués par FIX-8 et par FEAT-74, un autre par une cause qui ne cite aucun chantier et un sans cause, quand la colonne « Causes » est triée, alors les deux premiers suivent la même règle et les deux autres viennent en dernier dans les deux sens.
- [ ] AC-38 : Étant donné des chantiers et des suites rattachés à EPIC-7 et EPIC-73, quand l'utilisateur écrit « EPIC-7 » dans un champ « EPIC », alors, parmi les lignes que montrent les pastilles, seules celles d'EPIC-7 restent ; un mot du titre d'un EPIC montre ses lignes ; il n'y a plus de liste déroulante « EPIC » ; dans la liste de tout champ, l'identifiant et le titre sont séparés par « · », et le choix n'écrit que l'identifiant.
- [ ] AC-39 : Étant donné les colonnes à filtre, quand l'utilisateur active le bouton de filtre de l'une, alors son champ s'ouvre et reçoit le focus ; Échap, un choix ou un clic en dehors le ferme sans retirer le filtre ; le bouton est marqué, et son nom donne la saisie, tant que le champ est rempli ; quand aucune ligne ne correspond, le champ reste accessible ; Échap ferme la liste d'abord, puis le cadre. Dans chaque en-tête, le bouton de filtre est sous le titre de la colonne (vérifié dans un navigateur à la revue).
- [ ] AC-40 : Étant donné un chantier avec revue et bilan dans l'arbre courant, un avec revue seule et un sur une autre branche, quand la page est écrite, à son emplacement par défaut ou ailleurs (`--html`), alors le premier a deux liens qui mènent à ses fichiers, le deuxième un et le dernier aucun ; dans un compagnon, ils mènent aux fichiers du compagnon ; `atelier overview --json` donne ces fichiers.
- [ ] AC-41 : Étant donné un chantier lu dans une autre branche, quand la page est générée, alors la colonne « Branche » ne montre que le nom de sa branche et la provenance est donnée au survol ; sans nom de branche, la provenance est montrée.
- [ ] AC-42 : Étant donné un chantier dont les actions ont 10, 60 et 120 jours, quand la page est générée sans réglage, alors son panneau donne les deux premières et l'en-tête dit « (90 derniers jours) » ; avec `historyDays: 180`, il donne les trois, et l'en-tête et la phrase de « Sans chantier » disent 180 ; avec une valeur qui n'est pas un entier strictement positif, la période reste de 90 jours et la valeur est signalée.
- [ ] AC-43 : Étant donné la page ouverte, quand l'utilisateur met en favori un chantier en cours et un chantier livré, puis la recharge ou ouvre une nouvelle génération au même emplacement, alors leurs étoiles sont toujours là, annoncées comme choisies ; la page d'un autre projet, ouverte dans le même navigateur, ne les a pas ; un stockage refusé ou illisible n'empêche ni la page ni l'étoile de marcher.
- [ ] AC-44 : Étant donné ces deux favoris, quand la pastille « Favoris » est choisie, alors, sous « Ouverts », seul le premier est montré ; « Ouverts » libérée, les deux le sont, et eux seuls ; avec « En cours », seul le premier l'est ; retirer son étoile l'ôte du tableau et le nombre baisse ; « Effacer les filtres » libère la pastille et garde les étoiles ; sans favori, la pastille est inactive.
- [ ] AC-45 : Étant donné des favoris parmi les chantiers montrés, quand la colonne « Favoris » est triée, alors les favoris viennent en tête, puis en fin, puis l'ordre par défaut revient ; le tri par favoris actif, mettre ou retirer une étoile replace aussitôt la ligne, et l'étoile garde le focus ; sous un autre tri, aucune ligne ne bouge ; l'étoile a sa propre colonne, la première (taille et couleur vérifiées dans un navigateur à la revue).
- [ ] AC-46 : Étant donné un champ de chantier ou d'EPIC, quand il est rempli, alors une croix s'y montre ; activée, elle vide le champ, le filtre est retiré et le focus reste dans le champ ; vide, le champ n'a pas de croix.
- [ ] AC-47 : Étant donné des pastilles choisies, une recherche, un champ rempli et un tri dans les en-têtes, quand « Effacer les filtres » est activé, alors les pastilles et la recherche sont effacées, le champ de l'en-tête et le tri sont gardés, et le lien disparaît ; dans « Relations », le champ au-dessus du tableau est vidé ; la pastille « Ouverts », choisie à l'ouverture, est un critère : le lien est montré et la libère ; sans critère, il ne l'est pas.
- [ ] AC-48 : Étant donné les pastilles des tableaux, quand la page est générée, alors chaque libellé commence par une majuscule et le nombre est un élément distinct du libellé, montré dans un badge de la teinte de la pastille, plus foncé, centré en hauteur, au contraste AA (rendu vérifié dans un navigateur à la revue).
- [ ] AC-49 : Étant donné l'onglet « Incohérences », quand il s'ouvre, alors le sous-onglet « Chantiers à l'arrêt » est choisi et son seul tableau montré ; choisir « Sans chantier », à la souris ou au clavier, montre l'autre ; la page rechargée rouvre le même ; doublons, débrayages des worktrees, écarts de plan et avertissements se lisent dans les deux, au-dessus, et rien n'y est montré sans eux. La phrase de chaque sous-onglet est en italique, juste dessous (vérifié dans un navigateur à la revue).
- [ ] AC-50 : Étant donné trois chantiers signés, sans commit depuis 26 jours, depuis 3 jours et de branche introuvable, quand la page est ouverte avec un seuil de 14 jours, alors le tableau montre le premier (« depuis 26 jours ») et le troisième (« branche introuvable »), pas le deuxième ; ses colonnes se trient, « Chantier » par numéro ou par ID, et son champ de filtre suit AC-39 ; sans aucun à montrer, « Aucun chantier à l'arrêt » s'affiche.
- [ ] AC-51 : Étant donné un tri et un champ d'en-tête remplis, des pastilles choisies et une recherche, quand « Effacer les tris » est activé, alors l'ordre par défaut revient, les champs des en-têtes sont vides, les pastilles et la recherche sont gardées, et le lien disparaît ; sans tri ni champ d'en-tête rempli, le lien n'est pas montré ; dans « Relations », il ne vide pas le champ au-dessus du tableau.
- [ ] AC-52 : Étant donné des relations de chaque sorte, quand l'onglet « Relations » est ouvert, alors la pastille de filtre, la pastille de la colonne « Relation », la ligne, le trait du graphe et sa légende portent la couleur de leur relation, différente pour chacune ; le libellé et le style du trait les distinguent aussi (rendu vérifié dans un navigateur à la revue).
- [ ] AC-53 : Étant donné les tableaux de la page, quand elle est ouverte, alors leurs cellules d'en-tête ont un fond différent de celui des lignes blanches, l'entonnoir est centré dans son bouton, et les liens d'effacement partagent la ligne de base de « Lignes affichées » (vérifié dans un navigateur à la revue).
- [ ] AC-54 : Étant donné un chantier bloqué par deux causes, quand la page est générée, alors chacune est sur sa propre ligne dans la colonne « Causes », sans liste à puces, et la recherche trouve les mots de l'une et de l'autre.
- [ ] AC-55 : Étant donné un chantier bloqué par FEAT-9 et un autre par FEAT-91, quand l'utilisateur écrit « FEAT-9 » dans le champ de « Causes », alors seul le premier est montré ; étant donné deux suites reprises, l'une par FEAT-9 et TEC-3, l'autre par FEAT-91, quand il écrit « TEC-3 » dans celui de « Traitée par », alors seule la première l'est ; chaque liste ne propose que les chantiers cités dans sa colonne, avec leur titre, et ces champs suivent les règles des autres champs d'en-tête (AC-39, AC-46, AC-51).
- [ ] AC-56 : Étant donné le tableau des chantiers, quand la page est ouverte, alors « Ouverts » et les pastilles Brouillon, Prêt, Bloqué, Signé et En cours sont dans un même groupe, nommé pour un lecteur d'écran, et ni « Favoris » ni « Clos », « Livré » ou « Abandonné » n'y sont ; son cadre, plus marqué quand « Ouverts » est choisie, laisse la rangée sur une ligne à 1280 px (rendu vérifié dans un navigateur à la revue).
- [ ] AC-57 : Étant donné des lignes sans chantier de plusieurs types et de plusieurs auteurs, quand la colonne « Type » est triée, alors l'ordre est celui des pastilles ; quand « Auteur » l'est, l'ordre est alphabétique, sans tenir compte des accents ni de la casse ; quand l'utilisateur écrit un mot d'un nom dans le champ d'« Auteur », alors seules les lignes des auteurs correspondants restent ; sa liste propose chaque auteur une fois, par ordre alphabétique, et il suit les règles des autres champs d'en-tête (AC-39, AC-46, AC-51).

## 6. Non-fonctionnel
<!-- Une ligne chacun, ou « N/A » + raison.
Questions si manquant : qui peut lire / écrire quoi, et où l'autorisation est-elle vérifiée côté serveur ? Quel volume réaliste ? Comment l'utilise-t-on au clavier et au lecteur d'écran ? -->
- Sécurité / autorisation : page locale en lecture seule ; toute donnée passe par l'échappement unique (AC-23)
- Performance : changement d'onglet, tri et filtre sans délai perceptible sur 150 chantiers et 170 suites, vérifié dans un navigateur à la revue
- Accessibilité : onglets au clavier selon le modèle ARIA `tablist`, champ de chantier selon le modèle `combobox`, sens du tri annoncé par `aria-sort` et clé active (N° ou ID) par `aria-pressed`, panneau qui prend puis rend le focus, état jamais porté par la seule couleur, contraste AA
- Données personnelles : N/A, aucune donnée de plus que la page actuelle
- Compatibilité : navigateurs à jour, sans dépendance ni réseau ; `schemaVersion` à 4

## 7. Données de test
<!-- Jeux de données, comptes, cas à reproduire. Optionnel. -->
Modèles fournis en mémoire (`helpers-overview-page.mjs`) ; dépôts git de test pour l'état des suites. Essai dans un navigateur sur ce dépôt.

## Amendements
<!-- Après signature : une entrée datée par modification de la spec (date, quoi, pourquoi). Un point de relecture s'y cite en une ligne qui se comprend seule : « SDn accepté : le seuil avertit sans bloquer ». -->
- 2026-12-28 : tests rouverts (gel quitté : 00dc50b4eaceb04bfb1ead4617dc0f6e03bf12b4) (Claude) : U3, AC-10 à AC-12 et AC-17 à AC-20 changent les en-têtes de tri, l'état des suites, la colonne « Close le », le filtre d'origine et les libellés de la popup, affirmés par des tests existants
- 2026-12-28 : tests regelés : 19ed8fb
- 2026-12-28 : tests rouverts (gel quitté : 7c49eefb4dc081f9bb7e34e3ad540ab81cc39028) (Claude) : U5, AC-1 à AC-9 et AC-22 remplacent la section « Historique » par une colonne et un panneau, et les sections à la suite par des onglets, affirmées par des tests existants
- 2026-12-28 : tests regelés : 8595afc
- 2026-12-28 : tests rouverts (gel quitté : 8595afc) (Claude) : U6, AC-6 : la colonne « Historique » se place après « État », pour rester visible à côté du panneau
- 2026-12-28 : tests regelés : 324a01e
- 2026-12-28 : tests rouverts (gel quitté : 324a01e) (Claude) : OD4, AC-1 : le focus rendu à l'onglet après un clic, un retour en arrière ou une flèche vers l'onglet déjà ouvert n'est vérifié par aucun test
- 2026-12-28 : tests regelés : 01ec68f
- 2026-12-28 : ajustements demandés par l'utilisateur à la revue du chantier, en essayant la page. Pourquoi : ce sont des retouches de ce que ce chantier livre, pas un autre sujet.
  - AC-1, AC-22, AC-24 : l'en-tête passe dans un cinquième onglet, « À propos », parce qu'il se répétait au-dessus de chaque section ; seul l'avertissement d'une page incomplète reste partout.
  - AC-25 : les lignes des suites prennent la couleur de leur état, comme celles des chantiers.
  - AC-10, AC-18, AC-26 : la colonne « Chantier d'origine » disparaît, son identifiant étant déjà dans celui de la suite, qui porte le lien et la popup ; la date devient la colonne « Créée le », une suite naissant dans le bilan de clôture.
  - AC-8 : les commits sans chantier sont listés, et non plus comptés.
  - AC-27 : les relations deviennent un tableau avec tri et filtres ; le graphe reste à FEAT-117.
  - Hors périmètre : le titre court des suites, qui change le format des bilans.
- 2026-12-29 : tests rouverts (gel quitté : 01ec68f) : RD9 à RD13, AC-1, AC-8, AC-10, AC-18, AC-22 à AC-27 : ajustements demandés par l’utilisateur à la revue du chantier, spec amendée
- 2026-12-29 : tests regelés : f10ca35
- 2026-12-29 : seconde série d'ajustements demandés par l'utilisateur à la revue du chantier. Pourquoi : même démo, mêmes parties de la page.
  - AC-1, AC-22, AC-24 : « Vue d'ensemble » disparaît d'« À propos », et le titre de chaque section ne se montre plus que sans JavaScript, l'onglet choisi le disant déjà.
  - AC-7 : cliquer hors du panneau « Historique » le ferme.
  - AC-8, AC-28 : ce qui est sans chantier et les chantiers signés se lisent dans des tableaux ; un type distingue les réservations et les fusions du travail fait hors chantier (RD15).
  - AC-29 : la réservation d'un chantier connu rejoint l'historique de ce chantier, au lieu de passer pour un commit sans chantier.
  - AC-20, AC-27, AC-30 : le champ de chantier ouvre sa propre liste, celle du navigateur ne s'ouvrant pas partout ; un identifiant incomplet (« feat-9 ») ne vide plus le tableau.
- 2026-12-29 : tests rouverts (gel quitté : f10ca35) : RD15 à RD19, AC-1, AC-7, AC-8, AC-20, AC-22, AC-24, AC-27 à AC-30 : seconde série d’ajustements demandés par l’utilisateur à la revue du chantier, spec amendée
- 2026-12-29 : tests regelés : 8e895f9
- 2026-12-30 : troisième série d'ajustements demandés par l'utilisateur à la revue du chantier. Pourquoi : la page corrigée classait à tort des commits et montrait trop de lignes.
  - AC-28 : chaque type de « Sans chantier » a sa propre couleur.
  - AC-20, AC-27 : une saisie en forme d'identifiant redevient exacte dans le tableau (« feat-11 » ne montre pas FEAT-111) ; la liste du champ, elle, propose toujours les identifiants qui commencent ainsi.
  - AC-31 : un commit dont le message commence par `[<ID>]` rejoint l'historique de ce chantier, même hors de `commitFormat` ; 7 des 9 lignes « Hors chantier » de ce dépôt étaient dans ce cas.
- 2026-12-30 : tests rouverts (gel quitté : 8e895f9) : RD23 à RD25, AC-20, AC-27, AC-28, AC-31 : troisième série d’ajustements demandés par l’utilisateur à la revue du chantier, spec amendée
- 2026-12-30 : tests regelés : 0263b46
- 2026-12-30 : quatrième série d'ajustements demandés par l'utilisateur à la revue du chantier. Pourquoi : les filtres en liste n'admettent qu'une valeur, et font doublon avec les pastilles d'état.
  - AC-17, AC-27, AC-28, AC-32, AC-33 : dans les quatre tableaux, des pastilles à choix multiple, avec leur nombre de lignes, remplacent les listes « État », « Type » et « Relation ».
  - AC-36 : le bouton « Montrer les clos » disparaît, les pastilles d'état donnant les chantiers clos.
  - AC-34 : le tableau des chantiers reçoit un champ « Chantier ».
  - AC-35 : la ligne « Travaux en cours (hors EPIC) », que les pastilles rendent superflue, ne reste que si le projet déclare une limite (AC-8 d'EPIC-73).
  - AC-7 : dans le panneau « Historique », les autres commits sont dépliés, dans un tableau.
  - AC-21 : les colonnes courtes des suites, des incohérences et des relations sont centrées.
  - AC-30 : la flèche d'un champ de chantier est dans le champ, et non à côté.
- 2026-12-30 : tests rouverts (gel quitté : 0263b46) : RD27 à RD32, AC-7, AC-17, AC-21, AC-27, AC-28, AC-30, AC-32 à AC-36 : quatrième série d’ajustements demandés par l’utilisateur à la revue du chantier, spec amendée
- 2026-12-30 : tests regelés : 1a96309
- 2026-12-30 : cinquième série d'ajustements demandés par l'utilisateur à la revue du chantier. Pourquoi : la liste « EPIC » ne tiendra pas quand les EPIC se multiplieront, l'état d'une suite mêle deux informations, et la page doit donner accès à la vie du projet.
  - AC-17, AC-37 : le chantier qui reprend une suite a sa colonne, « Traitée par ».
  - AC-38 : la liste « EPIC » devient un champ, comme celui des chantiers ; dans la liste d'un champ, un point médian sépare l'identifiant du titre.
  - AC-39 : les champs passent dans l'en-tête de leur colonne, sous un bouton de filtre.
  - AC-40 : une colonne « Documents » mène à la revue et au bilan de chaque chantier.
  - AC-41 : dans la colonne « Branche », la provenance se lit au survol.
  - AC-8, AC-9, AC-42 : la période de l'historique passe de 30 à 90 jours, réglable par `historyDays`, et se lit dans l'en-tête de la colonne. Pourquoi : la limite de 30 jours tenait à la longueur de l'ancienne section, pas au temps de calcul ; une limite reste utile à un projet ancien (EPIC-73, amendé le même jour).
- 2026-12-30 : tests rouverts (gel quitté : 1a96309) : RD35 à RD40, AC-8, AC-9, AC-17, AC-21, AC-37 à AC-42 : cinquième série d’ajustements demandés par l’utilisateur à la revue du chantier, spec amendée
- 2026-12-30 : favoris dans le tableau des chantiers, demandés par l'utilisateur pendant la cinquième série. Pourquoi : suivre quelques chantiers parmi tous demande de les rechercher un par un.
  - AC-43, AC-44 : une étoile par chantier, conservée par le navigateur, et une pastille « Favoris » qui filtre sur elle.
- 2026-12-30 : tests regelés : 579ded5
- 2026-12-30 : tests rouverts (gel quitté : 579ded5) (Claude) : cas « clic au-dessus du tableau » (AC-39) qui clique un titre masqué par la page ; ajout des favoris de deux onglets (AC-43)
- 2026-12-30 : tests regelés : 7a35aa6
- 2026-12-30 : sixième série d'ajustements demandés par l'utilisateur à la revue du chantier. Pourquoi : à l'usage, l'étoile et le nombre des pastilles se lisent mal, la remise à zéro semble ne valoir que pour la recherche, et « Incohérences » mêle les chantiers à l'arrêt à ceux qui avancent.
  - AC-43, AC-45 : les favoris ont leur colonne, triable, avec une étoile plus grande et dorée.
  - AC-46 : une croix vide un champ de chantier ou d'EPIC.
  - AC-20, AC-32, AC-39, AC-44, AC-47 : « Réinitialiser » devient un lien « Effacer les critères ci-dessus », qui ne touche ni aux champs ni aux tris des colonnes.
  - AC-39 : le bouton d'un filtre actif n'est plus rempli de noir.
  - AC-48 : dans une pastille, le nombre a son propre badge.
  - AC-8, AC-28, AC-42, AC-49, AC-50 : « Incohérences » a deux sous-onglets ; le tableau des chantiers signés ne montre plus que ceux à l'arrêt, et se trie et se filtre.
- 2026-12-30 : tests rouverts (gel quitté : 7a35aa6) : RD48 à RD53, AC-8, AC-20, AC-28, AC-32, AC-39, AC-42 à AC-50 : sixième série d’ajustements demandés par l’utilisateur à la revue du chantier, spec amendée
- 2026-12-30 : tests regelés : 82a7ad9
- 2026-12-30 : septième série d'ajustements demandés par l'utilisateur à la revue du chantier. Pourquoi : à l'essai, des éléments sont mal alignés ou se confondent, rien n'efface d'un coup les tris et filtres des colonnes, et les relations sont les seules pastilles sans couleur.
  - AC-45 : le tableau trié par favoris se réordonne dès qu'une étoile change.
  - AC-32, AC-44, AC-47, AC-51 : un second lien, « Effacer les tris », efface les tris et les filtres des colonnes ; « Effacer les critères ci-dessus » devient « Effacer les filtres » ; chacun des deux a son icône.
  - AC-52 : chaque relation a sa couleur, dans les pastilles, les lignes et les traits du graphe.
  - AC-24 : « À propos » devient un tableau.
  - AC-10, AC-39, AC-48, AC-53 : boutons « ID » puis « N° », bouton de filtre toujours sous le titre, badge d'une vraie teinte plus foncée, en-têtes sur fond coloré, centrages.
  - AC-21, AC-42 : la colonne « Historique » est centrée et sa période s'écrit « (90 derniers jours) ».
  - AC-54 : la colonne « Causes » n'a plus de puces.
  - AC-49 : la phrase d'un sous-onglet se lit comme un sous-titre.
- 2026-12-30 : tests rouverts (gel quitté : 82a7ad9) : RD56 à RD65, AC-10, AC-21, AC-24, AC-32, AC-39, AC-42, AC-44, AC-45, AC-47 à AC-49, AC-51 à AC-54 : septième série d’ajustements demandés par l’utilisateur à la revue du chantier, spec amendée
- 2026-12-30 : tests regelés : 692b070
- 2026-12-30 : huitième série d'ajustements demandés par l'utilisateur à la revue du chantier. Pourquoi : à l'ouverture, aucune pastille n'est choisie et pourtant les chantiers clos manquent : un filtre agit sans se montrer. Deux colonnes citent des chantiers sans pouvoir être filtrées, et les en-têtes ne sont pas tous centrés.
  - AC-32, AC-36, AC-47 : une pastille « Ouverts », choisie à l'ouverture, dit ce filtre et se libère ; aucune pastille choisie montre tout, clos compris, dans tous les tableaux.
  - AC-34, AC-38, AC-44 : la recherche, les champs et « Favoris » se croisent avec les pastilles d'état, sans plus montrer d'office les chantiers clos.
  - AC-39, AC-55 : les colonnes « Causes » et « Traitée par » ont un bouton de filtre par chantier cité.
  - AC-21 : la colonne « Documents » est centrée, ainsi que tous les en-têtes de colonne.
- 2026-12-30 : tests rouverts (gel quitté : 692b070) : RD67 à RD69, AC-21, AC-32, AC-34, AC-36, AC-38, AC-39, AC-44, AC-47, AC-55 : huitième série d’ajustements demandés par l’utilisateur à la revue du chantier, spec amendée
- 2026-12-30 : tests regelés : 6f188e3
- 2026-12-30 : tests rouverts (gel quitté : 6f188e3) (Claude) : AC-36, le test « un filtre d’état montre les clos » clique sur « Ouverts » inactive : vider la recherche avant
- 2026-12-30 : tests regelés : b5b0662
- 2026-12-30 : neuvième série d'ajustements demandés par l'utilisateur à la revue du chantier. Pourquoi : « Ouverts » et « Livré » ne peuvent pas se choisir ensemble, rien ne dit quels états « Ouverts » réunit, et des colonnes comparables n'ont ni les mêmes tris ni les mêmes filtres.
  - AC-32, AC-36 : « Ouverts » s'additionne avec « Clos », « Livré » et « Abandonné » ; elle et les états qu'elle réunit se remplacent toujours.
  - AC-56 : un cadre entoure « Ouverts » et les états qu'elle réunit.
  - AC-37 : la colonne « Causes » se trie par numéro ou par ID, comme « Traitée par ».
  - AC-27, AC-39 : les colonnes « Chantier » et « Chantier lié » des relations ont leur bouton de filtre ; le champ au-dessus du tableau, qui cherche dans les deux, s'appelle « Chantier ou chantier lié ».
  - AC-57 : dans « Sans chantier », « Type » et « Auteur » se trient, et « Auteur » se filtre.
- 2026-12-30 : tests rouverts (gel quitté : b5b0662) : RD70 à RD74, AC-27, AC-32, AC-36, AC-37, AC-39, AC-56, AC-57 : neuvième série d’ajustements demandés par l’utilisateur à la revue du chantier, spec amendée
- 2026-12-30 : tests regelés : 9b4d3de
- 2027-01-01 : `tdd: yes` et `supervision: minimal` retirés de l’en-tête, qui ne porte plus la conduite du chantier (ADR 0071, FEAT-152)
