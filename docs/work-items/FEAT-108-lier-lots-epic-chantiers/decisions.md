# Décisions : FEAT-108 Lier les lots d'un EPIC à leurs chantiers

<!-- Une entrée par décision, au moment où elle est prise. Court et brut : c'est un journal.
Une décision qui s'impose aux chantiers suivants (portée projet) devient un ADR proposé, créé au moment de la décision (pas à la clôture) par `atelier adr new <slug> '<titre>'` ; l'entrée porte la ligne `- Portée : projet, ADR NNNN`, et l'utilisateur l'accepte ou le rejette par `/atelier:adr NNNN` avant la clôture. -->

## 2026-12-09 : chantier autonome dont dépendent FEAT-89 et FEAT-107
- Contexte : la colonne « Chantier » était prévue dans FEAT-107 (AC-8 à AC-10 de son brouillon), mais FEAT-89 en a davantage besoin pour signaler les incohérences entre un EPIC et ses enfants.
- Écarté : la colonne dans FEAT-89 (FEAT-107 dépendrait d'un chantier sans rapport avec les titres) ; la colonne dans FEAT-107 (FEAT-89 dépendrait des titres de session).
- Conséquence : FEAT-89 et FEAT-107 déclarent `rel_depends_on: FEAT-108` ; la vérification croisée plan ↔ `rel_parent` reste à FEAT-89.

## 2026-12-09 : TDD oui
- Contexte : la commande, `check-plan` d'un EPIC et `commit-docs` se décrivent en paires entrée / sortie (choix de Didier, sur recommandation).
- Conséquence : le remplissage des EPIC ouverts et le site iront dans une tranche « TDD : non ».

## 2026-12-09 : le plan d'un EPIC est écrit une fois, sauf sa colonne « Chantier », que seule la CLI écrit
- Contexte : la règle s'impose à FEAT-89, FEAT-107 et aux skills `new` et `plan` (choix de Didier, sur recommandation).
- Conséquence : ADR proposé créé dès le cadrage (SD6), à accepter par `/atelier:adr 0030` avant la clôture.
- Portée : projet, ADR 0030

## 2026-12-09 : préfixes d'identifiant retirés du texte des lots d'EPIC-61 et d'EPIC-97
- Contexte : ces deux plans portaient l'identifiant de l'enfant au début du texte du lot, faute de colonne (choix de Didier, sur recommandation).
- Écarté : les garder, parce que l'identifiant serait écrit deux fois et pourrait diverger de la colonne.

## 2026-12-09 : les liens de l'enfant se lisent dans toutes ses versions, le plan de l'EPIC dans l'arbre courant
- Contexte : les enfants des EPIC ouverts vivent souvent sur d'autres branches ; la commande doit pouvoir les placer (choix de Didier, sur recommandation). Relecture SB1 : « la version montrée par `atelier list` » seule contredisait l'ADR 0025 ; le parent se lit par `parentsOf` (version montrée, sinon union) et `rel_replaces` dans l'union des versions.

## 2026-12-09 : la mise à la colonne des plans d'EPIC existants se fait une fois, à la main
- Contexte : relecture SD7 ; `epic-lot` refuse un plan sans colonne et un EPIC clos, et l'ADR 0030 interdit de réécrire un plan après son premier commit, hors colonne.
- Conséquence : correction unique dans ce chantier, bornée à l'ajout et au remplissage de la colonne (§7) et au retrait des préfixes et du tableau commenté ; l'ADR 0030 le dit dans ses conséquences.

## 2026-12-09 : tout enfant d'un EPIC planifié figure dans la colonne ; plusieurs chantiers par cellule
- Contexte : Didier (fil de FEAT-89) : un enfant rattaché à un EPIC doit être inscrit en face du bon lot, un enfant absent étant une incohérence ; risque d'un lot déjà occupé. Enfants hors plan existants : TEC-64, FEAT-100, REF-34, REF-36, REF-41.
- Écarté : ranger un enfant dans « le lot le plus proche » quand aucun objectif ne concorde (Didier, 22:03 : le plan doit dire vrai).
- Conséquence : cellule = identifiants séparés par « , » ; `epic-lot` ajoute au lieu de refuser un lot occupé ; `check-spec` avertit d'un enfant absent du plan, `/atelier:sign` et `/atelier:amend` proposent le lot.

## 2026-12-09 : un enfant s'inscrit dans un lot dont l'objectif concorde, sinon un lot est ajouté
- Contexte : Didier (22:03) : pas de « moins pire », les objectifs doivent concorder ; sinon une nouvelle ligne de lot.
- Conséquence : `atelier epic-lot --add '<objectif>'` ajoute une ligne en fin de tableau ; le jugement de concordance est fait par la skill et décidé par l'utilisateur, pas par la CLI ; ADR 0030 : deux écritures permises après le premier commit (colonne, ligne ajoutée). Migration : TEC-64 (EPIC-14) et REF-41 (EPIC-17) en lots ajoutés, à valider avec Didier dans la tranche de migration.
- Portée : projet, ADR 0030

## 2026-12-09 : plan en 7 tranches, module `lib/epic-lots.mjs` à part
- Contexte : proposition du planner validée par Didier.
- Écarté : étendre `lib/slices.mjs`, parce que le tableau des lots d'un EPIC est un autre domaine que les tranches.
- Conséquence : tranches 5 (skills), 6 (site) et 7 (migration et version) en « TDD : non » ; tests FIX-20 AC-12 révisés en tranche 1.

## 2026-12-09 : amendement de la spec et ADR 0030 complété
- Contexte : trous relevés par le planner (`--add` relancé ou pour un enfant inscrit, `|` et saut de ligne, avertissement sur un plan invalide, type de l'enfant), validés par Didier.
- Conséquence : l'ADR 0030 dit que la concordance d'objectif est proposée par l'agent et décidée par l'utilisateur, jamais calculée par la CLI (pour que FEAT-89 ne la juge pas).
- Portée : projet, ADR 0030

## 2026-12-09 : tranche 1, « — » pas encore au vocabulaire
- Contexte : ajouter `VOCABULARY.epicPlan.none` fait signaler par le test d'architecture du vocabulaire la regex `/\s+[—–]\s+/` de `lib/slices.mjs`, qui sépare les segments d'une tranche et n'est pas la cellule vide d'un lot.
- Écarté : l'ajouter dès la tranche 1, comme le plan le prévoit.
- Conséquence : rien ne lit ce terme avant `epic-lot --add` (tranche 2), qui l'ajoutera et lèvera ce conflit.

## 2026-12-09 : tranche 1, libellé « Chantier » de `set-tdd` (OD5)
- Contexte : « Chantier » devient un terme du vocabulaire (colonne du plan d'EPIC) ; le libellé de `set-tdd` (`lib/cli/tdd.mjs`), chaîne entière « Chantier », est alors refusé par le test d'architecture du vocabulaire.
- Écarté : ajouter « Chantier » aux mots communs du test, ce qui rouvre un test figé ; lire le libellé dans `VOCABULARY.epicPlan`, ce qui confondrait un mot d'interface et une colonne de document.
- Conséquence : quatre messages complets au lieu d'un préfixe, texte affiché inchangé ; modification hors plan acceptée par Didier.

## 2026-12-09 : tranche 1, points de surapprentissage
- OD1 (message de colonne absente), OD2 (seule la ligne sous l'en-tête est un séparateur), OD3 (ligne au nombre de cellules différent de l'en-tête signalée), OD4 (pas de zéro en tête dans un identifiant), OD6 (clé `coveredCriteria`, `criteria` étant sautée par le contrôle de vocabulaire) : corrigés, choix de Didier.
- Ces cas ne sont couverts par aucun test (tests figés) : Didier n'a pas rouvert les tests pour cette tranche.

## 2026-12-10 : revue de la tranche 1, lecture du tableau par `visibleLines` (RD1, RD4)
- Contexte : la tranche 1 masquait les commentaires HTML par sa propre regex, alors que `visibleLines` (`lib/common.mjs`) fixe déjà ce qui est visible dans un document de chantier (blocs de code, commentaire non refermé, `<!--` seulement en début de ligne).
- Écarté : garder la regex, qui masque aussi un commentaire à l'intérieur d'une ligne, au prix de deux règles différentes du « visible ».
- Conséquence : blocs de commentaire et blocs de code ignorés ; un commentaire dans une cellule est lu comme du texte (une cellule « Chantier » `<!-- à remplir -->` est refusée par `check-plan`) ; la tranche 2 écrit aux positions du texte d'origine.

## 2026-12-10 : tranche 2, lecture des liens et règles d'écriture de `epic-lot`
- Contexte : choix de l'implémentation de `atelier epic-lot <ordre>` et `--add`.
- Conséquence : l'enfant et son parent sont lus dans la version que montre `atelier list` (`shownVersions` sur l'index de `readWorkItemIndex`, type en majuscules) ; parent par `parentsOf`, remplacés par `knownLinks(…, 'replaces')`, réutilisables par la tranche 3 (AC-3, AC-7). EPIC clos jugé par `isClosedHere` (arbre courant) ; plan lu dans `herePath` (compagnon compris). L'enfant qui déclare `rel_replaces` prend la place du premier remplacé présent dans la cellule visée, sinon s'ajoute à la suite. L'ordre désigne le lot tel qu'il est écrit dans le plan (`02` n'est pas le lot 2). Objectif contrôlé avant toute lecture du dépôt ; relance de `--add` sans effet seulement si le texte du lot est exactement l'objectif. Ligne ajoutée construite d'après les noms des colonnes de l'en-tête, « — » (`VOCABULARY.epicPlan.none`) ailleurs.

## 2026-12-10 : tranche 2, « — » au vocabulaire et séparateur des segments d'une tranche
- Contexte : `VOCABULARY.epicPlan.none` faisait signaler par le test d'architecture du vocabulaire la regex `/\s+[—–]\s+/` de `lib/slices.mjs`.
- Écarté : laisser la regex en dur ou toucher le test d'architecture (test figé).
- Conséquence : le séparateur des segments d'une ligne de tranche est un terme du plan, `VOCABULARY.plan.segmentSeparators` (« — », « – ») ; la regex se construit depuis lui, comportement inchangé.

## 2026-12-10 : tranche 2, points de surapprentissage
- OD7 (`--add` sans colonne « Lot » ou « Type envisagé » perdait l'objectif), OD9 (EPIC hors de l'arbre courant refusé explicitement, seule l'absence du fichier lue comme « plan absent »), OD10 (commentaire remis devant les regex qu'il décrit) : corrigés, choix de Didier, sans test (tests figés).
- OD8 (la reprise par `rel_replaces` n'agit que dans le lot de X ; l'enfant lancé sur un autre lot y est ajouté et X reste en place) : écarté, le remplaçant peut réaliser un autre lot ; à dire dans les skills (tranche 5) et sur le site (tranche 6).
- OD11 (tests faibles : motifs larges des refus « identifiant inconnu » et « parent non EPIC », pas de test de `--add` en CRLF en fin de fichier, ni d'OD7 ou d'OD8) : Didier ne rouvre pas les tests pour cette tranche.

## 2026-12-10 : tranche 3, liste de `epic-lot`
- Contexte : choix de l'implémentation de `atelier epic-lot [--json] [<ID>]` (AC-3, AC-7).
- Conséquence : liste et écriture partagent la résolution enfant → EPIC parent → plan et ses refus (`resolveEpicPlan`), EPIC clos compris (OD12, spec §2). Mode liste : aucun argument, `--json`, ou un seul identifiant de chantier ; `--json` avec un ordre ou `--add` sort l'usage. « … » et la limite de 60 caractères sont de l'affichage : constantes de `lib/epic-lots.mjs`, pas de `VOCABULARY`. `elsewhere` = enfants de l'EPIC (`childrenOf`) absents de l'arbre courant et du plan, l'enfant listé exclu, branches sans doublon.

## 2026-12-10 : tranche 3, points de surapprentissage
- OD12 (liste d'un EPIC clos refusée), OD13 puis OD16 (seul un enfant abandonné dans toutes ses versions sort d'`elsewhere` ; un enfant `done` sur une branche non fusionnée y reste, car il a pu prendre un lot) (OD16 revu en revue 1 de la tranche 3, RB1 : contraire à l'ADR 0025, le filtre des abandonnés est retiré ; tout enfant absent de l'arbre courant et du plan est listé, quel que soit son statut sur ses branches), OD14 (garde morte retirée ; en écriture, un premier argument en forme d'identifiant ou d'option sort l'usage), OD17 (message du refus « EPIC clos » adapté au mode) : corrigés, choix de Didier, sans test (tests figés).
- Écarté pour OD14 : refuser par l'usage tout ordre non entier ; le test figé d'AC-6 exige que `epic-lot x <ID>` nomme le lot `x` introuvable.
- OD15 (tests faibles : EPIC clos en liste, branche en double, enfant abandonné ailleurs, borne exacte des 60 caractères, absence des lignes « remplace » et « inscrit » en texte) : Didier ne rouvre pas les tests pour cette tranche.

## 2026-12-10 : tranche 4, plan de l'EPIC parent dans `commit-docs` et avertissement de `check-spec`
- Contexte : choix de l'implémentation d'AC-8 et AC-13.
- Conséquence : `commit-docs` trouve le parent par `parentsOf` (spec de l'arbre courant, sinon autres versions) et le dossier de l'EPIC par `findWorkItemDirectory` (compagnon compris) ; il n'accepte que ce `plan.md`, et ne lit l'index que si un fichier sort des dossiers déjà permis. `check-spec` contrôle la spec dont on lui passe le chemin (son champ `id`, pas le chantier actif) et écrit « Avertissement : … » sur la sortie standard, avant le verdict ; texte construit par la fonction pure `missingLotWarning` (`lib/epic-lots.mjs`), lecture par `lotWarningFor` (`lib/cli/epic-lots.mjs`).
- Écarté : `resolveEpicPlan` pour `commit-docs`, qui refuse un EPIC clos ou un plan invalide alors qu'il ne s'agit que de valider un chemin.

## 2026-12-10 : tranche 4, points de surapprentissage
- OD18 (index des chantiers lu deux fois par `check-spec`) : corrigé, choix de Didier, sans test ; branche et index lus une fois (`readTree`) et passés à `specProblems` et à `lotWarningFor`.
- OD19 (le parent d'une autre version faisait avertir une spec qui a retiré `rel_parent`) : option (b) retenue en revue 1 de la tranche 4 (RB2, choix de Didier), sans test (tests figés, non rouverts) : `check-spec` prend le parent par `parentsOf`, comme `commit-docs` et `epic-lot`, et lit l'index dès que la spec a un `id`, avec ou sans `rel_*` ; une spec qui retire `rel_parent` reste avertie tant qu'une autre version garde le lien. Écartés : (a) ne lire que le `rel_parent` de la spec lue, choisi d'abord au build puis retiré car contraire à l'ADR 0025 ; (c) ne rien faire.
- Informations notées : tests faibles (parent non EPIC, EPIC clos, chemin relatif pour `commit-docs`) ; `commit-docs` ne vérifie pas que le parent est un EPIC (`check-spec` le signale) ; un EPIC clos reçoit la proposition `epic-lot`, que `epic-lot` refuse ; les skills de la tranche 5 repèrent la ligne « Avertissement : ».

## 2026-12-10 : tranche 5, consignes des skills et de l'agent planner
- Contexte : AC-9, AC-10 et AC-14 portés par `new`, `plan`, `sign`, `amend` et `agents/planner.md`.
- Conséquence : la procédure « Choisir le lot » est écrite en entier une fois, au §6 de `/atelier:new` (après `check-spec`, quand l'objectif et le `rel_parent` de l'enfant sont connus) ; `sign` et `amend` y renvoient en reprenant ses points essentiels, et partent de la ligne « Avertissement : » de `check-spec`. Le chemin du plan de l'EPIC pour `commit-docs` est le `path` de l'EPIC dans `atelier list --json`, suivi de `plan.md` (valeur calculée par la CLI, ADR 0026). OD8 dit dans `new` : la reprise par `rel_replaces` n'agit que dans le lot du chantier remplacé.
- Écarté : la procédure au §3 de `new` (objectif encore inconnu) ; trois copies complètes de la procédure ; l'écriture directe de la colonne par `/atelier:plan`, qui inscrit toujours par `atelier epic-lot` (il lit le `plan.md` de l'arbre courant, commité ou non, vérifié dans un dépôt jetable).

## 2026-12-10 : tranche 5, libellé des enfants absents du plan connus sur d'autres branches
- Contexte : « en cours ailleurs » est faux pour un enfant `done` ou abandonné non fusionné (idée notée en revue 1 de la tranche 3).
- Conséquence : la liste texte d'`atelier epic-lot` écrit « <ID> absent du plan, connu sur : <branches> » (`lib/cli/epic-lots.mjs`), hors du périmètre prévu de la tranche (skills seules), choix de Didier. Le nom d'un test et un commentaire de `test/epic-lots-command.test.mjs` disent encore « en cours ailleurs » : à renommer à la prochaine réouverture des tests.
- Écarté : garder le libellé ; le changer en tranche 6 avec le site.

## 2026-12-10 : tranche 6, site
- Contexte : description de la colonne « Chantier », d'`atelier epic-lot` et du choix du lot sur le site (AC-12).
- Conséquence : pas de page nouvelle ; la colonne et la concordance d'objectif dans `fondations/types.md` (section EPIC), une ligne par forme d'appel d'`epic-lot` plus une ligne de refus dans `reference/commandes.md`, la limite des branches parallèles dans `reference/limites.md`, et des mentions brèves dans `cycle/` (conception, intention, signature, amendement) et `fondations/chantier.md`. OD8 dit dans la ligne `epic-lot <ordre>`. `<branches>` n'est écrit qu'en code : hors code, VitePress le lit comme une balise et le build échoue.
- Écarté : une page dédiée aux lots, redondante avec la section EPIC.

## 2026-12-10 : tranche 7, migration des plans d'EPIC et version
- Contexte : AC-11, tableau du §7 validé par Didier, revu avec `atelier list --all` (FEAT-111, signé le 2026-12-10, ajouté). main fusionné dans la branche (b67a7f9) : conflits sur les imports de `lib/cli/slices.mjs`, sur `check-spec` (`lib/cli/spec.mjs` : avertissement de lot puis notes `reducedCommand`) et sur sa ligne de `reference/commandes.md`, les deux côtés gardés.
- Conséquence : neuf plans migrés à la main par un script (EPIC-17 et EPIC-50 sont clos, `epic-lot` les refuse). EPIC-14 : lot 7 FEAT-111, recopié de la branche de FEAT-111 (3b351bb, décision de Didier dans ce chantier) avec sa ligne de risque, pour que la fusion du second ne bute que sur la colonne ; lot 8 ajouté pour TEC-64. EPIC-17 : REF-34 et REF-36 au lot 2 avec REF-29, lot 5 ajouté pour REF-41. EPIC-73 : FEAT-100 au lot 6 avec FEAT-91. Préfixes d'ID retirés (EPIC-17, 61, 97), tableau commenté d'EPIC-61 retiré. Version 0.32.0 : TEC-96 a déjà pris 0.31.0 sur sa branche (choix de Didier).
- Vérification : `atelier check-plan <chemin>` juge un plan d'après le type du chantier actif, pas d'après celui du plan : lancé depuis FEAT-108, il refuse tout plan d'EPIC. Chaque plan est donc vérifié par `epicPlanProblems`, la fonction qu'appelle `check-plan` pour un EPIC (neuf « OK »), plus `atelier epic-lot` sur TEC-64 et FEAT-89. Le défaut va en suite au bilan (choix de Didier).
- Écarté : FEAT-111 au lot 3 (dépôt compagnon) : sa branche le place déjà au lot 7 ; un amendement et une tranche de correction de `check-plan` dans ce chantier.

## 2026-12-10 : relecture de l'ADR 0030 avant acceptation
- Contexte : relecture critique de l'ADR 0030 (`/atelier:adr`), points validés par Didier.
- Conséquence : AB1, la Décision admet désormais les écritures à la main que la CLI n'offre pas (retrait ou déplacement hors reprise, ajout de la colonne), tracées dans le `decisions.md` de l'EPIC ; mention de la migration de ce chantier retirée des Conséquences. AD1, le titre cite les lots ajoutés. AD2, alternative « colonne écrite à la main, contrôlée par `check-plan` » et limite au sens de l'ADR 0004 ajoutées. AD3, « abandonné compris » dit dans la Décision, avec sa raison.
- Écarté : AD4, scinder l'ADR en deux (les exceptions du gel sont définies par la colonne). AD5 (version du plan qui fait foi pour le contrôle de divergence de FEAT-89, ADR 0025) : pas dans l'ADR, suite au bilan.

## 2026-12-10 : ADR 0030 acceptée par Claude
