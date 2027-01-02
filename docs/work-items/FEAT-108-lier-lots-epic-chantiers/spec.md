---
id: FEAT-108
type: FEAT
title: Lier les lots d'un EPIC à leurs chantiers
status: done
branch: feat/FEAT-108-lier-lots-epic-chantiers
created_at: 2026-12-09
signed_by: Opack
signed_at: 2026-12-09
slice_tdd: 
tests_commit: 
slice: work-item
slice_base: 8246556018cf298b9f339345323caef8fbb9f285
last_slice: 7
reviewed_commit: c1f9f60e3fcb4fdad988e669ed82925f5589af3c
done_at: 2026-12-10
---

# FEAT-108 Lier les lots d'un EPIC à leurs chantiers

## 1. Contexte
<!-- Pourquoi maintenant ? Qui est concerné ? Quel problème (pas la solution) ?
Questions si manquant : quel problème utilisateur, observé où ? Que se passe-t-il si on ne fait rien ? -->

Un EPIC découpe sa vision en lots, dans le tableau « Lots » de son plan. Chaque lot devient un chantier enfant, qui déclare son parent (`rel_parent`). Mais rien ne dit quel enfant réalise quel lot : le plan ne cite aucun identifiant, et l'enfant ne cite pas son numéro de lot. On le retrouve à l'œil, en comparant les titres. Deux EPIC (61 et 97) ont contourné le manque en préfixant le texte du lot par l'identifiant, à la main.

Deux chantiers en ont besoin :
- FEAT-89 (incohérences des chantiers) doit vérifier qu'un EPIC est relié aux bons enfants : il lui faut le lien lot ↔ chantier écrit quelque part ;
- FEAT-107 (titres de session) affiche le numéro de lot d'un enfant (`[E55 L6] TEC-80 …`).

Ce chantier écrit ce lien et le tient à jour. FEAT-89 et FEAT-107 en dépendent (décision de Didier, 2026-12-09). Base de départ : les AC-8 à AC-10 du brouillon de FEAT-107, qui les lui retire.

## 2. Description
<!-- Comportement attendu, du point de vue de l'utilisateur. Hors périmètre explicite.
Questions si manquant : qu'est-ce qui est hors périmètre ? Quelle est la plus petite version utile ? -->

**La colonne.** Le tableau « Lots » du plan d'EPIC gagne une colonne « Chantier », juste après « Ordre ». Elle porte les identifiants des chantiers qui réalisent le lot, séparés par une virgule et une espace dans l'ordre d'inscription (`FEAT-88, FEAT-100`), ou rien. Tout enfant d'un EPIC planifié doit y figurer, dans un seul lot : un enfant absent de la colonne est une incohérence, que FEAT-89 signale (Didier, 2026-12-09). Après le premier commit du plan, seule la CLI y écrit, et seulement deux choses : la colonne « Chantier », et une ligne de lot ajoutée en fin de tableau pour un enfant qu'aucun lot ne décrit. Les lignes existantes ne sont jamais réécrites hors colonne : le reste du plan reste « écrit une fois ». Le rattachement, lui, reste déclaré chez l'enfant (`rel_parent`) : la colonne ne fait que le situer dans un lot.

**La commande.** `atelier epic-lot` travaille sur un chantier enfant (le chantier actif, ou celui passé en argument) et sur le plan de son EPIC parent, lu et écrit dans l'arbre courant :
- `atelier epic-lot` (avec `--json` pour les skills) liste les lots du plan : ordre, début du texte du lot, chantiers déjà inscrits ; il liste à part les enfants de l'EPIC connus sur d'autres branches et absents du plan courant (« absent du plan, connu sur : <branches> »), qui ont peut-être déjà pris un lot sur leur branche (SD1) ;
- `atelier epic-lot --add '<objectif du lot>' [<ID>]` ajoute en fin de tableau une ligne de lot : ordre suivant le plus grand, « Chantier » = l'enfant, « Lot » = l'objectif donné, « Type envisagé » = le type de l'enfant, les autres colonnes à « — ». Elle refuse un objectif vide ou qui contient `|` ou un saut de ligne, et un enfant déjà inscrit (sauf relance à l'identique, sans effet).
- `atelier epic-lot <ordre> [<ID>]` ajoute l'identifiant à la cellule « Chantier » du lot (à la suite des chantiers déjà inscrits), sans toucher à aucun autre octet du plan. Un lot déjà occupé reste donc choisissable : plusieurs chantiers peuvent réaliser un même lot.

**Choisir le lot : concordance d'objectif.** Un enfant ne s'inscrit dans un lot que si l'objectif du lot et celui du chantier concordent (même intention, même si la formulation diffère) ; jamais « le moins mauvais ». Ce jugement appartient à la skill qui propose et à l'utilisateur qui décide, pas à la CLI : la skill présente les lots dont l'objectif concorde, en disant en une phrase pourquoi, et, si aucun ne concorde, propose d'ajouter un lot (`--add`) dont l'objectif est celui du chantier, en quelques mots. Un enfant ne reste jamais hors du plan (Didier, 2026-12-09).

Elle refuse, avec un message et un code non nul : un chantier sans `rel_parent`, un parent qui n'est pas un EPIC, un EPIC clos, un plan d'EPIC absent de l'arbre courant ou dont le tableau a des problèmes pour `check-plan` (SD4), un lot inexistant, un chantier déjà cité par un autre lot.

Le parent de l'enfant se lit comme ailleurs dans la CLI (`parentsOf`) : dans la version que montre `atelier list`, sinon dans l'union de ses versions ; son `rel_replaces` dans l'union de ses versions. Un lien compte ainsi dès qu'une version le déclare (ADR 0025, SB1). Relancée à l'identique, elle ne change rien et réussit.

**Mise à jour.**
- *Reprise* : un chantier qui déclare `rel_replaces: X` prend la place de X dans sa cellule. C'est le seul cas où un identifiant inscrit disparaît.
- *Enfant ouvert avant le plan* : `/atelier:plan` d'un EPIC liste les chantiers qui le déclarent déjà pour parent et propose, pour chacun, le lot qu'il réalise ; les réponses de l'utilisateur sont écrites dans la colonne du plan avant son commit.
- *Enfant qui se rattache de lui-même* (`rel_parent` ajouté à une spec existante, à la main ou par amendement) : `atelier check-spec` avertit, sans bloquer, qu'un chantier déclare pour parent un EPIC planifié dont la colonne ne le cite pas ; `/atelier:new`, `/atelier:sign` et `/atelier:amend` proposent alors les lots, écrivent le lot retenu par `atelier epic-lot` et commitent le plan de l'EPIC avec la spec. La commande peut aussi être lancée à tout moment.

**`/atelier:new`.** En ouvrant un enfant d'EPIC dont le plan existe, la skill propose les lots (en signalant les chantiers déjà inscrits et le lot d'un chantier qu'il remplace) ; le lot retenu est écrit par la commande, et le plan de l'EPIC est commité avec la spec de l'enfant, dans le commit `spec draft` de l'enfant (donc dans sa PR). Sans lot retenu (enfant hors plan), rien n'est écrit. `atelier commit-docs` accepte donc, en plus des documents du chantier et des ADR, le `plan.md` de son EPIC parent.

**`check-plan` d'un EPIC.** Il ne contrôle aujourd'hui rien. Il vérifie désormais le tableau « Lots » : section « Lots » présente avec un seul tableau d'au moins une ligne, colonne « Chantier » présente, ordre entier positif et unique, cellule « Chantier » vide ou liste d'identifiants bien formés, aucun identifiant cité deux fois dans le plan. Bien formé : un type de chantier connu en majuscules, un tiret et un nombre (`TEC-80`, `EPIC-14`), les identifiants d'une cellule séparés par « , » (virgule, espace) ; « — », un autre séparateur ou un texte ajouté est refusé (SD3). Une colonne vide est valide. Un tableau placé dans un commentaire HTML (`<!-- … -->`), comme l'exemple du template, est ignoré à la lecture comme à l'écriture (SD2). `/atelier:plan` lance `check-plan` aussi pour un EPIC, avant le commit du plan (SD4).

**Les plans d'EPIC existants.** Tous les plans d'EPIC du dépôt, clos compris (SD5), reçoivent la colonne, remplie d'après les enfants existants (voir §7) ; les préfixes d'identifiant ajoutés à la main dans le texte des lots d'EPIC-61, d'EPIC-97 et d'EPIC-17 sont retirés, ainsi que le tableau d'exemple commenté resté dans le plan d'EPIC-61. Pas de lecture de l'ancien format (ADR 0011) : un plan d'EPIC sans la colonne est un plan à corriger. Cette correction se fait une fois, à la main, dans ce chantier (`epic-lot` refuse un plan sans colonne et un EPIC clos), et se borne à : ajouter la colonne, la remplir et ajouter les lots selon le §7, retirer les préfixes et le tableau commenté cités (SD7).

**Site.** La colonne, la commande, la mise à jour et la limite des enfants ouverts en parallèle (deux branches peuvent prendre le même lot ; le conflit apparaît à la fusion) sont décrites (pages de la méthode sur les EPIC, référence de la CLI, `/atelier:new`, `/atelier:plan`) ; le template se met à jour seul dans Référence > Templates.

Hors périmètre :
- la vérification croisée plan ↔ `rel_parent` des enfants (chantier cité sans déclarer l'EPIC, enfant qui déclare l'EPIC sans figurer au plan) : FEAT-89 ;
- le numéro de lot dans les titres de session : FEAT-107 ;
- libérer un lot ou changer un enfant de lot hors reprise : on corrige le plan à la main, cas rare ;

## 3. Points techniques identifiés
<!-- Fichiers / couches concernés, contraintes, dépendances. Optionnel. -->

- Logique pure dans un module du domaine des plans (lecture du tableau « Lots » par le nom des colonnes, écriture d'une cellule, contrôle d'un plan d'EPIC) ; entrées / sorties dans `lib/cli/` (ADR 0026). Termes (« Lots », « Ordre », « Chantier ») dans `VOCABULARY` (ADR 0009), `plan.md` par `FIXED_NAMES` (ADR 0015).
- Le parent de l'enfant se lit par `parentsOf` et son `rel_replaces` par `knownLinks` (`lib/relations.mjs`, ADR 0025), pour que la commande serve aussi aux enfants dont la spec vit sur une autre branche (remplissage des EPIC ouverts) ; les enfants absents du plan et connus sur d'autres branches par `childrenOf` ; le plan de l'EPIC, lui, dans l'arbre courant. `commit-docs` détermine l'EPIC parent de la même façon.
- `templates/plan-epic.md`, `skills/new/SKILL.md`, `skills/plan/SKILL.md` (règle « écrit une fois » nuancée, enfants déjà ouverts), `agents/planner.md` si le planner écrit le tableau.
- `atelier commit-docs` : élargir les fichiers acceptés au `plan.md` de l'EPIC parent, et à lui seul.
- `lib/cli/slices.mjs` : `check-plan` d'un EPIC ne sort plus « le plan n'est pas contrôlé ».

## 4. Questions ouvertes
<!-- Questions à trancher avant ou pendant la conception. Les réponses vont dans decisions.md. Optionnel. -->

- Aucune : TDD, ADR 0030 (proposé), préfixes des lots et lecture des liens de l'enfant tranchés le 2026-12-09 (`decisions.md`).

## 5. Critères d'acceptation
<!-- Format : - [ ] AC-1 : Étant donné …, quand …, alors …
Chacun vérifiable : par un test automatique, ou par le moyen observable que la spec nomme (revue, CI, déploiement, mesure). Penser aux cas limites : vide, doublon, hors-ligne, utilisateur non autorisé, grand volume.
Questions si manquant : chaque critère peut-il devenir un test, ou se vérifier par un moyen observable que la spec nomme ? Que se passe-t-il si la liste est vide, très grande, si l'utilisateur n'a pas le droit, si le réseau tombe ? -->

Colonne et contrôle
- [ ] AC-1 : Étant donné le template `plan-epic`, alors son tableau des lots a une colonne « Chantier » juste après « Ordre », vide dans les lignes d'exemple.
- [ ] AC-2 : Étant donné un plan d'EPIC dont la colonne « Chantier » est vide ou ne porte que des identifiants bien formés (un ou plusieurs par cellule, séparés par « , »), chacun une fois dans le plan, quand on lance `atelier check-plan` sur l'EPIC actif, alors il sort avec le code 0 ; étant donné un plan sans section « Lots », avec un tableau vide, deux tableaux dans la section, sans colonne « Chantier », un ordre non entier ou en double, une cellule « Chantier » qui n'est pas une liste d'identifiants bien formés (« — », minuscules, autre séparateur, texte ajouté) ou un identifiant cité par deux lots, alors il sort avec le code 2 et nomme chaque problème avec son lot ; un tableau dans un commentaire HTML est ignoré.

Commande
- [ ] AC-3 : Étant donné un enfant dont le `rel_parent` est un EPIC planifié, quand on lance `atelier epic-lot --json`, alors il rend chaque lot du plan avec son ordre, le début de son texte et ses chantiers (liste, vide sans chantier), le lot où l'enfant est déjà inscrit s'il l'est, le lot d'un chantier qu'il remplace par `rel_replaces`, ainsi que les enfants de l'EPIC connus sur d'autres branches et absents du plan courant ; sans `--json`, la même liste en texte. Les noms des champs JSON et la longueur du début de texte sont fixés par les tests.
- [ ] AC-4 : Étant donné un lot sans chantier, ou un lot qui porte déjà un ou plusieurs chantiers, quand on lance `atelier epic-lot <ordre>` pour un enfant de cet EPIC, alors l'identifiant de l'enfant est ajouté à la cellule « Chantier » du lot (seul, ou à la suite après « , ») et aucun autre octet du plan ne change (fins de ligne comprises), le tableau commenté d'un template resté dans le plan compris ; relancée à l'identique, la commande ne change rien et sort avec le code 0.
- [ ] AC-15 : Étant donné un plan d'EPIC à N lots et un enfant qui n'y figure pas, quand on lance `atelier epic-lot --add '<objectif>'`, alors une ligne est ajoutée à la fin du tableau (avant toute ligne vide ou section suivante) avec l'ordre N+1, l'enfant en « Chantier », l'objectif en « Lot », le type de l'enfant en « Type envisagé » et « — » dans les autres colonnes ; aucune autre ligne ne change, et `atelier check-plan` passe sur le plan obtenu ; le type se lit dans la version de l'enfant que montre `atelier list`. Relancée avec le même objectif pour un enfant déjà inscrit dans une ligne dont le texte du lot est exactement cet objectif, elle ne change rien et sort avec le code 0.
- [ ] AC-5 : Étant donné un lot dont la cellule porte X et un enfant qui déclare `rel_replaces: X`, quand on lance `atelier epic-lot <ordre>` pour cet enfant, alors l'enfant prend la place de X dans la cellule, les autres chantiers du lot restant en place.
- [ ] AC-6 : Étant donné chacun des cas suivants, quand on lance `atelier epic-lot <ordre>`, alors la commande refuse (message qui nomme la cause, code non nul) sans écrire : chantier sans `rel_parent` dans aucune de ses versions ; parent qui n'est pas un EPIC ; EPIC clos ; plan dont le tableau a des problèmes pour `check-plan` ; plan de l'EPIC absent de l'arbre courant ; lot inexistant ; enfant déjà cité par un autre lot ; `--add` avec un objectif vide ou qui contient `|` ou un saut de ligne ; `--add` pour un enfant déjà inscrit, sauf relance à l'identique (AC-15) ; identifiant d'enfant inconnu.
- [ ] AC-7 : Étant donné un enfant dont la spec n'existe que sur une autre branche et y déclare l'EPIC pour parent, ou dont la version montrée par `atelier list` ne déclare pas de parent mais une autre version déclare l'EPIC, quand on lance `atelier epic-lot <ordre> <ID>` depuis une branche qui porte le plan de l'EPIC, alors la cellule est écrite ; de même, un `rel_replaces: X` déclaré dans une seule version permet la reprise du lot de X.

Commit et skills
- [ ] AC-8 : Étant donné un enfant d'EPIC, quand on lance `atelier commit-docs <ID de l'enfant> '…' <spec de l'enfant> <plan de son EPIC parent>`, alors les deux fichiers sont commités dans un seul commit au sujet de l'enfant ; le plan d'un autre EPIC, ou tout autre fichier du dossier de l'EPIC, est refusé comme aujourd'hui.
- [ ] AC-9 : Étant donné l'ouverture d'un enfant d'EPIC par `/atelier:new`, alors la skill propose, parmi les lots que rend `atelier epic-lot --json`, ceux dont l'objectif concorde avec celui de l'enfant (avec la raison en une phrase), ou, si aucun ne concorde, l'ajout d'un lot par `atelier epic-lot --add` ; elle écrit le choix de l'utilisateur et commite le plan de l'EPIC avec la spec de l'enfant ; sans lot retenu ou sans plan d'EPIC, rien n'est écrit au plan. Vérifié par relecture de `skills/new/SKILL.md` à la revue.
- [ ] AC-10 : Étant donné `/atelier:plan` sur un EPIC dont des chantiers déclarent déjà l'EPIC pour parent, alors la skill propose pour chacun le lot dont l'objectif concorde, ou un lot à ajouter au plan en cours d'écriture, et écrit les réponses de l'utilisateur dans la colonne « Chantier » et lance `atelier check-plan` avant le commit du plan ; la règle « écrit une fois » y exclut la colonne. Vérifié par relecture de `skills/plan/SKILL.md` (et de `agents/planner.md` s'il écrit le tableau) à la revue.

Rattachement après coup
- [ ] AC-13 : Étant donné une spec qui déclare pour parent un EPIC dont le plan existe dans l'arbre courant et dont la colonne « Chantier » ne cite pas le chantier, quand on lance `atelier check-spec`, alors il affiche un avertissement qui nomme l'EPIC et propose `atelier epic-lot`, et son code de sortie ne change pas ; sur un plan d'EPIC qui a des problèmes pour `check-plan`, l'avertissement dit seulement que le plan est à corriger ; sans plan d'EPIC dans l'arbre courant, ou chantier déjà cité, aucun avertissement.
- [ ] AC-14 : Étant donné cet avertissement dans `/atelier:sign` ou `/atelier:amend`, alors la skill propose les lots dont l'objectif concorde, ou l'ajout d'un lot, comme `/atelier:new` (AC-9), écrit le choix de l'utilisateur et commite le plan de l'EPIC avec la spec. Vérifié par relecture de `skills/sign/SKILL.md` et `skills/amend/SKILL.md` à la revue.

Données et site
- [ ] AC-11 : Étant donné les plans d'EPIC du dépôt à la fusion (14, 17, 40, 50, 55, 61, 68, 73, 97 au 2026-12-09), alors chacun a la colonne « Chantier » remplie et les lots ajoutés selon le §7 (validé avec Didier), complété des enfants ouverts d'ici là (`atelier list --all` relancé à la revue), les préfixes d'identifiant du texte des lots d'EPIC-17, d'EPIC-61 et d'EPIC-97 et le tableau commenté d'EPIC-61 sont retirés, et `atelier check-plan` passe sur chacun. Vérifié à la revue.
- [ ] AC-12 : Étant donné le site, alors il décrit la colonne « Chantier », `atelier epic-lot` (liste, écriture, refus, reprise par `rel_replaces`, enfants absents du plan et connus sur d'autres branches, limite des branches parallèles) et le choix du lot dans `/atelier:new` et `/atelier:plan`, en vouvoyant le lecteur. Vérifié par relecture à la revue et `npm run build` dans `site/`.

## 6. Non-fonctionnel
<!-- Une ligne chacun, ou « N/A » + raison.
Questions si manquant : qui peut lire / écrire quoi, et où l'autorisation est-elle vérifiée côté serveur ? Quel volume réaliste ? Comment l'utilise-t-on au clavier et au lecteur d'écran ? -->
- Sécurité / autorisation : N/A, la commande n'écrit que le plan d'EPIC du dépôt local, dans l'arbre courant.
- Performance : lecture d'un seul plan ; la lecture des versions de l'enfant suit le coût de `atelier list` (ADR 0025, indépendant du nombre de branches).
- Accessibilité : N/A, aucune interface graphique.
- Données personnelles : N/A, identifiants de chantiers seulement.
- Compatibilité : Windows, macOS, Linux (CI Node 22 et 24) ; fins de ligne CRLF du plan préservées (AC-4) ; en compagnon, le plan vit dans le compagnon et `commit-docs` le pousse comme les autres documents.

## 7. Données de test
<!-- Jeux de données, comptes, cas à reproduire. Optionnel. -->

Remplissage des plans d'EPIC (relevé du 2026-12-09, `atelier list --all`). Proposition à valider avec Didier dans la tranche de migration, selon la concordance d'objectif ; « + lot n » = lot ajouté :

| EPIC | Lots existants → chantiers | Lots ajoutés |
|---|---|---|
| EPIC-14 | 1 FEAT-46, 2 FEAT-47, 3 FEAT-52, 4 FEAT-62, 5 FEAT-63, 6 (vide) | + lot 7 TEC-64 (essai sur un dépôt client) |
| EPIC-17 (clos) | 1 REF-16, 2 REF-29, REF-34 et REF-36, 3 FIX-42, 4 FEAT-43 | + lot 5 REF-41 (identifiants du code en anglais) |
| EPIC-50 (clos) | 1 TEC-51, 2 FEAT-53 | — |
| EPIC-40 | aucun enfant | — |
| EPIC-55 | 1 TEC-72, 2 TEC-75, 3 TEC-78, 4 TEC-76, 5 FEAT-81, 6 TEC-80, 7 TEC-83 | — |
| EPIC-61 | 1 TEC-95, 2 TEC-96, 3 TEC-101, 4 TEC-102, 5 FEAT-103, 6 FIX-104, 7 TEC-105 | — |
| EPIC-68 | 1 FEAT-74, 2 FEAT-77, 3 FEAT-79, 4 FEAT-82 | — |
| EPIC-73 | 1 FEAT-86, 2 FEAT-87, 3 FEAT-88, 4 FEAT-89, 5 FEAT-90, 6 FEAT-91 et FEAT-100, 7 FEAT-92, 8 FEAT-93 | — |
| EPIC-97 | 1 FEAT-98, 2 FEAT-99 | — |

Tests : dépôts jetables avec un EPIC planifié (lots vides, à un et à plusieurs chantiers, fins de ligne CRLF), un enfant sur la branche courante, un enfant sur une autre branche, un enfant qui remplace un chantier abandonné, un chantier sans parent, un parent qui n'est pas un EPIC.

## Amendements
<!-- Après signature : une entrée datée par modification de la spec (date, quoi, pourquoi). -->
- 2026-12-09 : `--add` relancé ou pour un enfant déjà inscrit (sans effet si une ligne porte déjà l'enfant avec exactement cet objectif, refus sinon), objectif avec `|` ou saut de ligne refusé, avertissement de `check-spec` seulement sur un plan d'EPIC valide (sinon plan à corriger signalé), type de l'enfant lu dans la version montrée par `atelier list` ; trous relevés par le planner, validés par Didier.
- 2026-12-10 : « en cours ailleurs » remplacé par « absent du plan, connu sur : <branches> » (§2, §3, AC-12), terme faux pour un enfant done ou abandonné non fusionné ; aligne la spec sur le libellé de la CLI choisi par Didier en tranche 5 (RD20 de la revue 1 de la tranche 5).
- 2027-01-01 : `tdd: yes` et `supervision: full` retirés de l’en-tête, qui ne porte plus la conduite du chantier (ADR 0071, FEAT-152)
