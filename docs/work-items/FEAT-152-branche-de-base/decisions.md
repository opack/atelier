# Décisions : FEAT-152 Choisir la branche de base d'un projet, d'un EPIC et d'un chantier

<!-- Une entrée par décision, au moment où elle est prise. Court et brut : c'est un journal.
Un point de relecture s'y cite en une ligne qui se comprend seule : « SDn accepté : le seuil avertit sans bloquer ».
Une décision qui s'impose aux chantiers suivants (portée projet) devient un ADR proposé, créé au moment de la décision (pas à la clôture) par la recette de `/atelier:plan` §5 étape 4 (`atelier adr new <slug> '<titre>'`, qui réserve le numéro) ; l'entrée porte la ligne `- Portée : projet, ADR NNNN`, et l'utilisateur l'accepte ou le rejette par `/atelier:adr NNNN` avant la clôture. L'ADR porte le détail : l'entrée y renvoie en une ligne, sans recopier options ni conséquences.
Une entrée écrite par l'IA sans accord de l'utilisateur, à tout niveau de supervision, porte `(Claude)` après la date : `## AAAA-MM-JJ (Claude) : …` ; une entrée sans ce marqueur porte un accord humain.

## AAAA-MM-JJ : décision en une phrase
- Contexte : ce qui a posé la question
- Écarté : option, parce que raison
- Conséquence : ce que ça implique pour la suite
- Portée : projet, ADR NNNN (seulement si la décision s'impose aux chantiers suivants ; sans « Écarté » ni « Conséquence », que porte l'ADR)
-->

## 2026-12-28 : `branch_base` est livré sans attendre un projet réel (SD12)
- Contexte : aucun projet n'utilise encore `dev`, un hotfix ou des branches de version, et l'ADR 0037 écarte la compatibilité pour un usage sans cas réel.
- Écarté : reporter `branch_base` au premier cas réel, parce que l'utilisateur veut que le système soit présent ce jour-là ; c'est une fonctionnalité demandée, pas une compatibilité ajoutée au cas où.
- Écarté : sortir les EPIC dans un second chantier ; un seul chantier, découpé en tranches.
- Conséquence : la preuve vient des dépôts construits par les tests. L'essai sur un projet réel reste à faire et devient une suite au bilan.

## 2026-12-28 : `integration_branch` devient `epic_delivery` (SD1)
- Contexte : à côté de `branch_base`, l'ancien nom se lit comme un nom de branche.
- Écarté : garder l'ancien nom, moins coûteux, parce qu'il est équivoque et qu'aucun EPIC n'a encore la valeur `yes` : la rupture ne coûtera jamais moins.

## 2026-12-28 : huit tranches
- Contexte : la première conception en comptait treize, trop pour l'utilisateur.
- Écarté : sept tranches, en réunissant la livraison (5) et `atelier branches` (6), parce que la preuve qui autorise une suppression s'appuie sur `deliveryOf`, qui doit être revue d'abord.
- Conséquence : la tranche 2 est la plus grosse ; elle se commite en deux temps et peut se scinder au même endroit.

## 2026-12-28 : les dix specs converties partent dans un seul commit git, au sujet de FEAT-152
- Contexte : `atelier commit-docs FEAT-152` refuse les fichiers d'un autre chantier.
- Écarté : dix commits `EPIC-nn` par `commit-docs`, que `check-commits` signalerait et qu'il faudrait couvrir par une exception de revue.
- Écarté : le débrayage, qui ne lève ni la garde des specs signées, ni les contrôles de commit.
- Conséquence : dérogation, pour ce seul commit, à la règle « un document ne se commite que par `commit-docs` ».

## 2026-12-28 : le modèle de la vue d'ensemble passe en `schemaVersion` 4
- Contexte : `awaitingDelivery` et l'état `delivered` changent de référence.
- Écarté : garder la version 3, parce qu'un script lirait un autre sens sous le même numéro (ADR 0024).

## 2026-12-28 : une base introuvable se signale dans `status` et `list --ready` seulement
- Contexte : la spec ne dit pas si `list --problems` et `overview` la signalent pour un chantier ouvert.
- Écarté : une famille de plus dans `list --problems`, qu'aucun critère n'exige (ADR 0061).

## 2026-12-28 : pas de tolérance pour un chantier déjà déclaré sur une base autre que la branche par défaut
- Contexte : AC-17 ne garde le comportement actuel que pour la branche par défaut.
- Écarté : étendre la tolérance à toute base, par amendement, parce qu'aucun projet n'a ce cas (ADR 0037).

## 2026-12-28 : le plan d'un EPIC `by_lot` se lit dans la base de cet EPIC
- Contexte : la spec ne dit pas où le lire quand l'EPIC déclare son `branch_base`.
- Écarté : la base du projet, où le plan n'arrive qu'après report.

## 2026-12-28 : un champ figé peut être renommé lors d'une rupture de format
- Portée : projet, ADR 0080

## 2026-12-28 : une base déclarée se lit par la règle du remote, sans repli
- Portée : projet, ADR 0081

## 2026-12-28 : la preuve qui rend une branche supprimable se cherche là où son chantier est livré
- Portée : projet, ADR 0082

## 2026-12-28 : la livraison d'un chantier se juge dans sa base
- Portée : projet, ADR 0083

## 2026-12-28 : la branche officielle d'un EPIC livré d'un bloc donne la base de ses enfants
- Portée : projet, ADR 0084

## 2026-12-28 : les branches qui servent de base sont protégées
- Portée : projet, ADR 0085

## 2026-12-28 : seule la fusion de la base du chantier laisse sa revue à jour
- Portée : projet, ADR 0086

## 2026-12-29 : relecture des ADR 0080 à 0086, corrections retenues par l'utilisateur
- AB1 accepté : `language` figure parmi les champs figés (0080).
- AB2 accepté : une base introuvable n'est pas signalée pour un chantier clos (0081).
- AB3 accepté : `move` récupère le remote quand le chantier ou sa branche est introuvable (0084).
- AB4 accepté : la branche d'un compagnon n'est jamais protégée (0085) ; test « compagnon sur sa branche par défaut : push rendu » à prévoir en tranche 4 s'il manque.
- AB5 accepté : un EPIC `by_lot` ne retire pas sa protection à une base déclarée (0085) ; la spec (§2, AC-9) est à amender dans ce sens.
- AD1 et AD2 acceptés : la conversion des specs est un geste ponctuel, facultatif, qui périme une revue enregistrée (0080).
- AD3 à AD5 acceptés : le suivi local ne tranche pas une base déclarée ; coûts et raisons complétés (0081).
- AD6 et AD7 acceptés : « branche protégée » n'est définie qu'au 0085 ; coûts corrigés (0082).
- AD8 à AD11 acceptés : la branche de référence est la base du projet, l'exception du parent introuvable est écrite, alternatives et renvois rétablis ; la borne de coût reste sans chiffre (0083).
- AD12 et AD13 acceptés : un seul ADR, `list` et `branches` lisent les versions déjà lues (0084).
- AD14 et AD15 acceptés : titre précisé, coûts complétés (0085).
- AD16 accepté : les commits que la base contient déjà ne périment pas la revue (0086) ; test « `main` déjà dans `dev` » à écrire en tranche 3.
- AD17 accepté en partie : la mention de TEC-1 est expliquée, les en-têtes restent tels quels (0080).
- `site/reference/limites.md` décrit l'ancienne règle de fusion : à mettre à jour en tranche 8.

## 2026-12-29 : ADR 0080 acceptée par Opack

## 2026-12-29 : ADR 0081 acceptée par Opack

## 2026-12-29 : ADR 0083 acceptée par Opack

## 2026-12-29 : ADR 0082 acceptée par Opack

## 2026-12-29 : ADR 0084 acceptée par Opack

## 2026-12-29 : ADR 0085 acceptée par Opack

## 2026-12-29 : ADR 0086 acceptée par Opack

## 2026-12-30 : les tests existants qui portent `integration_branch` sont convertis en tranche 1
- Contexte : 33 fichiers de test antérieurs au chantier portent la clé, que cette tranche rend inconnue ; les quatre tests de FEAT-21 (AC-2, AC-3) sur ce champ sont remplacés par ceux d'`epic_delivery`.
- Écarté : les laisser tels quels, parce qu'ils casseraient dès l'implémentation et demanderaient une réouverture.
- Conséquence : `yes` devient `whole`, `no` devient `by_lot`, avec un `branch:` explicite pour les EPIC `whole` ; assertions inchangées hors nom du champ.

## 2026-12-30 : `check-merge` refuse une PR de code dont une spec modifiée porte une clé d'en-tête inconnue
- Contexte : AC-23 renvoie au traitement d'une `language` inconnue, que `check-merge` ne contrôle pas aujourd'hui.
- Écarté : avertir sans refuser, parce qu'un EPIC livré d'un bloc resté sur l'ancienne clé pourrait être fusionné avant sa clôture.

## 2026-12-30 : relecture des tests de la tranche 1, décisions de l'utilisateur
- OD1 accepté : le test du contrat de `overview --json` (FEAT-62) attend `key: string` pour la cause d'un chantier illisible. Écarté : élargir le type en gardant le test, parce que rien ne vérifierait l'élargissement.
- OD2 accepté : le test de FEAT-89 qui nomme la branche d'intégration d'après le dossier reste jusqu'à la tranche 3 et s'ajoute aux tests à rouvrir du plan. Écarté : le retirer maintenant, parce que la règle actuelle ne serait plus protégée.
- OD3 accepté : `check-merge` accepte une PR de documents seuls dont une spec porte une clé inconnue ; un test le vérifie.
- OD4 accepté : le test du template cherche le champ `epic_delivery`, pas la constante du code.

## 2026-12-30 : conversion des dix specs d'EPIC acceptée par l'utilisateur sur le diff complet
- Conséquence : `integration_branch` (`no` ou vide) devient `epic_delivery: by_lot` et chaque spec reçoit son entrée d'amendement ; le commentaire d'aide de l'ancienne ligne n'est pas repris.

## 2026-12-30 : portée du contrôle des clés d'en-tête, tranche 1
- Contexte : précisions que ni la spec ni le plan ne donnent, relevées pendant l'implémentation.
- `check-merge` ne refuse que si la PR modifie `spec.md` lui-même. Écarté : tout dossier de chantier touché, parce que la décision du 2026-12-30 parle d'une spec modifiée.
- `check-merge` ne juge que les clés inconnues. Écarté : une valeur inconnue de `language` ou de `slice`, hors de cette décision.
- L'historique de la vue d'ensemble ne contrôle que la langue. Écarté : y appliquer le contrôle des clés, parce qu'il relit d'anciennes versions, qui portent légitimement `integration_branch`.
- Une spec qui cumule plusieurs problèmes signale la langue, puis la tranche, puis la clé inconnue.

## 2026-12-30 : la garde refuse une édition qui introduit une clé d'en-tête inconnue dans une spec signée
- OD7 accepté : le refus nomme la clé, et l'agent corrige aussitôt.
- Écarté : laisser l'agent retirer une clé absente de la version commitée, parce que ce serait une exception permanente dans la garde.
- Conséquence : l'agent ne peut plus rendre lui-même une spec signée illisible.

## 2026-12-30 : points de surapprentissage de la tranche 1
- OD5 corrigé, clé inconnue et écriture de code : la garde refuse d'écrire du code ou un test sous une spec active à clé inconnue.
- OD6 test ajouté, libellé « clé inconnue » : vérifié dans la sortie texte de `list` et dans la page de la vue d'ensemble.

## 2026-12-30 : les tests du libellé « clé inconnue » couvrent une clé avec et sans valeur
- OD8 accepté : les deux tests d'affichage parcourent les trois specs illisibles du jeu de données.
- Écarté : ne corriger que les titres, parce que le cas courant (`integration_branch: no`) resterait sans protection.

## 2026-12-30 : une valeur inconnue d'`epic_delivery` rend la spec illisible
- RB1 accepté : sur un EPIC, toute valeur autre que `whole`, `by_lot` ou vide est un problème d'en-tête, nommé avec les valeurs admises (ADR 0037) ; `check-merge` refuse alors une PR de code qui modifie cette spec.
- Écarté : accepter ou reporter, parce que garder `yes` en renommant la clé serait lu en silence comme une livraison lot par lot.
- Conséquence : le champ posé sur un chantier qui n'est pas un EPIC reste jugé par `check-spec` seul. Cette valeur se signale après la langue, la tranche et la clé inconnue.
- AC-23 n'est pas amendé : cette entrée et l'ADR 0037 portent la règle. La base des enfants d'un tel EPIC, indisponible comme pour une clé inconnue, est à tester en tranche 2.

## 2026-12-30 : la tranche 2 n'est pas scindée
- Contexte : le plan demandait d'en décider avant de la commencer.
- Écarté : séparer `branchBase` et `branch_base`, parce que cela coûterait un cycle complet de plus.
- Conséquence : deux commits de code dans la même tranche, comme prévu au plan.

## 2026-12-30 : `list --ready` signale la base indisponible dès la tranche 2
- Contexte : AC-3 et AC-23 sont de la tranche 2, mais le plan ne touchait `list --ready` qu'en tranche 5.
- Écarté : reporter les trois tests en tranche 5, parce que `list --ready` jugerait entre-temps en silence dans une autre branche.
- Conséquence : `ready` est modifié dès la tranche 2 ; le jugement des dépendances dans `branch_base` reste en tranche 5.

## 2026-12-30 : une `branchBase` vide ou qui n'est pas du texte est invalide
- Contexte : la spec ne disait pas si `"branchBase": ""` vaut une clé absente ou un nom invalide (AC-3).
- Écarté : la traiter comme absente, parce qu'une clé vidée par erreur donnerait `main` en silence ; ne rien trancher.
- Conséquence : seule la clé absente vaut « sans réglage » ; `""` et `42` rendent la base indisponible, avec un message qui nomme `branchBase`.

## 2026-12-30 : le silence sur un chantier clos se vérifie dans `status` dès la tranche 2
- Contexte : le §2 de la spec ne veut aucun signalement pour un chantier clos dont la base a disparu ; AC-29 (tranche 5) ne cite pas `status`.
- Écarté : le tester en tranche 5, parce que le signalement naît dans la tranche 2.
- Conséquence : l'exception s'écrit avec le code qui signale la base indisponible.

## 2026-12-30 : lecture et signalement de `branchBase`
- La ref lue est seule exclue de la revue : des commits locaux non poussés sur la branche de base restent comptés. Écarté : exclure aussi la branche locale du même nom.
- `list --ready` ne juge pas les chantiers basés sur une base indisponible et le dit sur la sortie d'erreur. Écarté : un nouveau code d'avertissement, qui les ferait aussi apparaître dans la vue d'ensemble.
- Les fonctions `integrationBranchOf`, `integrationOfBase` et `integrationRefsOf` deviennent `namedBaseOf`, `namedBaseFrom` et `namedBaseRefs`. Écarté : garder des noms devenus faux.
- Conséquence : `status --json` garde le nom déclaré dans `baseBranch` quand la branche manque, `null` quand la valeur est invalide. `branchBase` n'entre dans `DEFAULT_CONFIG` qu'en tranche 8, avec sa documentation.

## 2026-12-30 : lecture de `branch_base` et des EPIC ancêtres
- Tout problème d'en-tête d'un EPIC ancêtre (langue et tranche comprises) rend la base de ses enfants indisponible. Écarté : se limiter à la clé inconnue et à `epic_delivery`, parce qu'AC-23 suit le traitement d'une langue inconnue.
- Un champ `branch_base:` vide ne déclare rien, contrairement à `"branchBase": ""` : les templates laissent leurs champs vides.
- Conséquence : `atelier base --json` et `new-tests` rendent trois motifs nouveaux, `base-invalid`, `base-missing` et `epic-unreadable`, à documenter en tranche 8.
- Jusqu'à la tranche 5, `list --ready` juge encore dans la branche de référence un chantier dont la `branch_base` est lisible. En compagnon, il ne signale pas de base indisponible : il lit la branche du compagnon.

## 2026-12-30 : la base d'une spec illisible est indisponible, et `list --ready` ne prétend plus qu'il n'y a rien à commencer
- OD11 accepté : quand des chantiers ne sont pas jugés faute de base, `list --ready` affiche « Aucun chantier jugé : base indisponible. » au lieu de « Aucun chantier non commencé. ». Le JSON et la vue d'ensemble ne changent pas. Écarté : reporter en tranche 5, parce que le texte serait faux d'ici là.
- OD12 accepté : la base d'un chantier dont la propre spec est illisible est indisponible (`base --json`, `check-commits`, `baseBranch` à `null` dans `status`), comme celle des enfants d'un EPIC illisible. Écarté : refuser ces commandes, parce que `base --json` rend toujours du JSON ; ne rien faire, parce qu'une faute sur `branch_base` donnerait la base du projet en silence.
- Conséquence : le motif `epic-unreadable` devient `spec-unreadable`, à documenter en tranche 8.

## 2026-12-30 : corrections directes du premier passage d'overfit-checker (tranche 2)
- OD9 corrigé : un parent illisible rend la base indisponible même quand son `type` n'est pas lu ; il était sauté en silence.
- OD10, test ajouté : motifs d'erreur, plusieurs remotes sans `origin`, dépôt sans remote.
- OD13 corrigé : commentaires qui ne citaient que la branche d'intégration.

## 2026-12-30 : tests renforcés à la relecture du regel de la tranche 2
- La base d'une spec illisible est aussi testée avec une `language` inconnue. Écarté : s'en tenir aux clés inconnues, parce que la règle vaut pour toute cause d'illisibilité.
- Le texte « Aucun chantier jugé : base indisponible. » est aussi vérifié sous un EPIC illisible. Écarté : un test séparé, qui demanderait un dépôt git de plus.

## 2026-12-30 : un faux blocage en fin de tour est accepté sous une spec illisible
- OD15, exception acceptée : quand la spec est illisible, que des tests sont figés et qu'une fusion de la base a modifié un test existant, le hook de fin de tour prend ces changements pour des tests figés modifiés. Cas improbable, échec visible, qui disparaît dès que la spec est corrigée.
- Écarté : ne pas juger les tests figés tant que la spec est illisible, ou lire quand même la base pour ce calcul, parce que le cas ne vaut pas un cycle de tests de plus.

## 2026-12-30 : base indisponible, où vit la règle
- La règle d'OD12 vit dans `workItemBaseOf` : elle vaut pour toutes les commandes qui lisent la base du chantier actif. Écarté : la traiter commande par commande.
- OD11 : le texte « base indisponible » vaut pour toute base demandée et non obtenue, branche d'intégration sans remote choisi comprise.
- OD14 corrigé : un commentaire citait encore l'ancien nom `unreadableEpic`.

## 2026-12-31 : tests figés que rend faux la branche officielle d'un EPIC (tranche 3)
- Le test FEAT-89 AC-19 de `problems-epic-plans-base.test.mjs` (branche nommée d'après le dossier) est retiré, remplacé par celui d'AC-12 du même fichier. Écarté : l'inverser, ce qui ferait doublon.
- Le motif `epic-directory-not-found` disparaît du code, de la page de la vue d'ensemble et des types ; ses mentions sont retirées des tests FEAT-86 AC-8 et FEAT-87 AC-5. Écarté : n'adapter que le premier, ce qui laisserait un texte et un type sans usage.
- Le titre du test FEAT-21 AC-4 dit « la branche que déclare l'EPIC » ; assertion inchangée.

## 2026-12-31 : `review-measures` reconnaît la base du chantier en tranche 7
- Contexte : le champ `from` d'une fusion vaut `default-branch` ou `other` ; pour un EPIC basé sur `dev`, une fusion de `dev` est prise pour celle d'un enfant.
- Écarté : le faire en tranche 3, parce que `reviewer.md`, qui lit ce champ, est réécrit en tranche 7.
- Conséquence : d'ici là, ce classement est faux pour un EPIC basé ailleurs que sur la branche par défaut.

## 2026-12-31 : base indisponible sous un EPIC livré d'un bloc, messages et motifs
- `status` et `list --ready` nomment l'EPIC et le champ `branch` quand il est vide, comme pour un EPIC illisible. Écarté : n'exiger que la base absente, ce qui laisserait un enfant disparaître de `list --ready` sans explication.
- `base.error.reason` vaut `ambiguous` pour une branche officielle ambiguë et `epic-branch-empty` pour un `branch` vide ; l'EPIC en erreur reste dans `epics`. Écarté : choisir les codes à l'implémentation, parce que ce contrat est public.
- Conséquence : deux motifs de plus à documenter en tranche 8.

## 2026-12-31 : choix d'implémentation de la tranche 3
- Refs neutres pour la revue : celles de la base nommée ; sans base nommée, celles de la branche par défaut, comme avant ; aucune quand la base est indisponible. Écarté : garder `main` neutre dans ce dernier cas, ce qui laisserait passer du code non relu.
- `check-merge` lit le `branch:` de l'EPIC dans la spec de `HEAD`. Écarté : la branche officielle, qu'aucun critère ne demande ici. Conséquence : après un `move`, une PR d'enfant qui porte l'ancienne copie de l'EPIC est jugée d'après l'ancienne branche.
- Un EPIC `by_lot` rattaché à un EPIC `whole` a toujours son plan lu dans la branche de référence (FEAT-89/F1, hors périmètre).
- Une branche d'intégration qui existe mais ne porte aucune version de l'EPIC qui s'y déclare est introuvable (`missing`), selon l'ADR 0084.
- `base --json` : un EPIC en erreur garde dans `epics` sa `branch`, `null` si elle est vide ou ambiguë.
- `close-check` conseille « la base X », ou « la base de ce chantier, une fois disponible ». Écarté : le texte « branche par défaut », gardé seulement quand rien ne déclare de base.

## 2026-12-31 : points de surapprentissage de la tranche 3
- OD16 reporté (tranche 5) : `list --problems` ne dit pas qu'il n'a pas vérifié le plan d'un EPIC dont la base déclarée est indisponible. Écarté : le corriger ici, ce qui rouvrirait les tests, parce que RD4 traite le même silence en tranche 5.
- OD17 corrigé, sans test : dans un clone superficiel, le refus d'une branche officielle ambiguë ou divergée conseille aussi `git fetch --unshallow`, comme `use` et `move`.

## 2026-12-31 : tests figés que rendent faux les branches protégées (tranche 4)
- Le motif `default-branch` devient `protected-branch` dans les trois tests TEC-96 AC-2 d'`atelier remote`. Écartés : le renommer aussi dans `atelier branches`, dont le contrat se reprend en tranche 6 ; garder deux motifs pour une même consigne.
- Les tests FEAT-52 AC-10 (deux) et AC-12 (deux) créent une branche de travail avant de rattacher leur chantier ; assertions inchangées. Écarté : tolérer un premier rattachement à la branche par défaut, contraire à AC-17 et à l'ADR 0085.
- Les skills `new`, `use` et `move` prennent le nouveau motif en tranche 4, avec le code. Écarté : attendre la tranche 7, ce qui laisserait les skills et la CLI en désaccord.

## 2026-12-31 : `atelier base --branch-base` rend la base demandée, même sous un EPIC livré d'un bloc
- Contexte : la spec ne dit rien de cette demande, qu'AC-8 interdit.
- Écarté : la refuser dès cette commande, au prix d'un motif public de plus.
- Conséquence : `check-spec` et la signature refusent, une fois la branche créée.

## 2026-12-31 : choix d'implémentation de la tranche 4
- La règle des branches protégées a son module, `protected-branches`. Écarté : `integration.mjs`, parce qu'elle sert au push et au rattachement, pas à la base. `pointer.mjs` est scindé (`pointer-spec.mjs`) pour rester sous 400 lignes.
- Un chantier est clos dès qu'une de ses versions l'est, et le `branch:` de toute version d'un chantier ouvert compte comme branche où il est mené. Écarté : calculer la branche officielle de chacun, trop coûteux en appels git. Limite : après un `move`, une copie périmée peut lever la protection d'une base déclarée sur l'ancienne branche.
- Une branche locale suit une branche protégée d'après `branch.<b>.merge`, quel que soit le remote.
- `check-spec` et `sign` ne jugent pas le `branch_base` d'un chantier clos ; sous un EPIC livré d'un bloc, ils ne donnent que cette raison.
- `close-follow-up` refuse toujours quand la branche par défaut est inconnue, même si `branchBase` est lisible : AC-27 ne parle que du push.
- Sur une branche protégée, `protected-branch` passe avant `default-branch-unknown`.
- Sans atelier installé, `atelier remote` ne protège que la branche par défaut.
- `--branch-base` remplace aussi la base du chantier actif, sans `--parent` ni `--no-parent`.
- RD6 ne vise que les commandes d'`integration.mjs` ; le `git merge` affiché par la page de la vue d'ensemble reste sans protection du shell.

## 2027-01-01 : points de surapprentissage de la tranche 4
- OD18 corrigé : `move` n'a plus de repli propre à la branche par défaut, déjà dans l'ensemble protégé.
- OD19 exception acceptée : depuis une branche locale qui suit une branche protégée, le push rendu part vers cette dernière si la configuration git porte `push.default=upstream` (vérifié dans un dépôt d'essai). Écarté : écrire la destination (`<branche>:<branche>`), ce qui modifierait trois assertions figées pour un cas rare. Conséquence : le « jamais » de l'ADR 0085 suppose un autre réglage ; à documenter en tranche 8.

## 2027-01-01 (Claude) : reports de la revue de la tranche 4
- Les textes des skills `new` et `follow-ups` sont inscrits à la tranche 7, ceux du site à la tranche 8 : ces fichiers y sont déjà prévus. Écarté : les reprendre en tranche 4, hors de ses critères.

## 2027-01-01 : fusion de `main` (0.60) et conversion des chantiers clos
- Une seule liste de clés d'en-tête connues (`spec-fields.mjs`), et une spec illisible dès qu'une clé manque à cette liste, quel que soit le statut du chantier. Écarté : la dispense des chantiers clos posée par FEAT-147, au profit de leur conversion (choix de l'utilisateur).
- Les plans des chantiers clos restent à l'ancienne forme : seule `atelier decisions` les relit tranche par tranche, et leur texte reste lisible tel quel.
- La garde laisse l'agent retirer une clé inconnue d'une spec signée, avec une entrée d'amendement (règle de FEAT-147), et lui refuse toute autre correction (règle de ce chantier). Écarté : tout réserver à l'utilisateur, ce qui l'obligerait à éditer à la main chaque chantier ouvert.
- Les ADR 0080, 0083 et 0086 reprennent les règles ajoutées par les 0076, 0077 et 0075, et les remplacent. Écarté : de nouveaux numéros, parce que les trois premiers n'ont pas encore quitté cette branche.
- L'ADR 0078 (livraison en compagnon) cherche encore la preuve dans la branche par défaut du client : à reprendre en tranche 5.

## 2027-01-01 : EPIC-85 et EPIC-94 convertis après la fusion, par une suite du bilan
- Ces deux brouillons ne vivent que sur leur branche, et la 0.60 ne connaît pas `epic_delivery` : convertis avant la fusion de ce chantier, ils y auraient une clé inconnue.
- À écrire dans « Suites » du bilan : dans la branche de chacun, fusionner `main`, puis remplacer `integration_branch: no` par `epic_delivery: by_lot` (EPIC-94) et `integration_branch` vide par `epic_delivery` vide (EPIC-85).

## 2027-01-01 : contrats publics de la tranche 5 (livraison dans la base)
- `schemaVersion` d'`overview --json` passe de 6 à 7, et les tests figés qui fixent 6 sont corrigés (choix de l'utilisateur). Écarté : garder 6, parce qu'un script lirait un autre sens de `delivered` et `awaitingDelivery` sous le même numéro (ADR 0024).
- OD16 est un avertissement de `problems.warnings`, de code `epic-base-unavailable`, qui nomme l'EPIC, et que la page de la vue d'ensemble affiche aussi (choix de l'utilisateur). Écarté : le texte seul, qui laisserait la vue d'ensemble muette. Conséquence : un code public de plus.
- En compagnon, un chantier clos dont la base a disparu a une livraison `unverifiable` de cause `base-not-found`, `awaitingDelivery: false`, sans rien sur la sortie d'erreur (choix de l'utilisateur). Écarté : réutiliser `no-reference-branch`, dont le message serait faux et signalerait la base, contre AC-29. Conséquence : une cause publique de plus, à écrire dans l'ADR qui remplace le 0078.
- `overview --html` n'écrit pas non plus ce chantier sur la sortie standard : la cause reste dans le JSON et sur la page (choix de l'utilisateur). Écarté : garder « Livraison non vérifiable pour… », répété à chaque lancement sans cause ni remède. Conséquence : un test de plus.

## 2027-01-01 : en compagnon, la preuve de livraison se cherche dans la branche de livraison du chantier
- Portée : projet, ADR 0089

## 2027-01-01 : décisions d'implémentation de la tranche 5
- `overview` signale sur la sortie d'erreur une `branchBase` introuvable (clé, valeur, `git fetch`), même sans chantier à juger (AC-3). Écarté : la laisser muette. Conséquence : un test ajouté, par une réouverture ; `list --ready` ne change pas, un test figé l'impose.
- `epic-base-unavailable` porte `{ code, epic, key, value, reason, remote, remotes? }`, d'où la page et le terminal tirent le même message. Écarté : `code` et `epic` seuls, qui ne disent pas quoi corriger. Conséquence : des champs publics de plus.
- Parent introuvable et base du projet absente : `base-fallback` n'est plus dans le JSON, le lien cassé n'est dit que sur la sortie d'erreur. Écarté : un code dédié, pour un cas rare. Conséquence : un lecteur du JSON ne voit pas ce lien cassé tant que la base manque.
- En compagnon, la base cachée par un EPIC illisible donne aussi `base-not-found`. Écarté : une cause distincte, l'EPIC étant déjà signalé lui-même. Conséquence : un texte approximatif tant que l'EPIC n'est pas corrigé.

## 2027-01-01 : points de surapprentissage de la tranche 5
- OB1 : corrigé (en compagnon, une `branchBase` introuvable, invalide ou au remote non choisi retirait en silence les chantiers clos des livraisons en attente ; `overview` la signale une fois sur la sortie d'erreur, dans les deux modes, et le silence reste pour le seul `branch_base` d'un chantier clos)
- OD22 écarté : le message « Retire cette clé » ne nuance pas le cas `integration_branch: yes`, qu'aucune spec de ce dépôt ne porte, sur aucune branche. Écarté : un texte nuancé, un message dédié ou un refus par la garde, sans cas réel. Conséquence : seule la page de mise à jour du site (tranche 8) le dit.

## 2027-01-01 (Claude) : corrections directes du surapprentissage de la tranche 5
- OD20 test ajouté : un enfant clos sous un EPIC illisible n'est pas livré, en projet comme en compagnon.
- OD21 corrigé : en compagnon, l'historique de la vue d'ensemble prend la `branchBase` déclarée pour branche de référence du dépôt du projet, comme le veut l'ADR 0083.
- La ligne qu'écrit `overview` pour OB1 ne dit pas « Les chantiers basés sur elle ne sont pas jugés. » Écarté : le message de `list --ready`, faux en compagnon, où les chantiers sont jugés et où seule la livraison reste inconnue.
- OD23 corrigé : garde superflue et commentaires de `readyOfIndex`.

## 2027-01-01 (Claude) : écart au plan de la tranche 5
- Modules ajoutés à la liste du plan : `delivery`, `history`, `check-merge`, `overview-page-texts`, et côté CLI `delivery`, `history`, `stop-hook`. Livraison en compagnon, messages sur une clé inconnue et corrections OB1 et OD21 passent par eux. Écarté : laisser la liste incomplète.

## 2027-01-01 : relecture de l'ADR 0089, et chantier clos dont la base a disparu en compagnon
- AB7 et AD19 : en compagnon, un chantier clos dont la base a disparu, ou est cachée par un EPIC illisible, reste en attente de livraison (`awaitingDelivery: true`) jusqu'à ce que l'utilisateur la déclare. Remplace, sur ce seul point, la décision du même jour sur `base-not-found` (`awaitingDelivery: false`). Écarté : le sortir de l'attente, parce qu'un chantier jamais fusionné serait oublié. Conséquence : des tests figés à rouvrir ; rien de plus dans le terminal.
- AB6 : l'enfant d'un EPIC livré d'un bloc se prouve dans la branche de livraison de cet EPIC, EPIC imbriqués compris, comme le veut l'ADR 0082. Texte seul, le code le fait déjà.
- AD18 : l'ADR dit que l'ADR 0083 juge si le chantier est clos, et l'ADR 0089 la livraison chez le client. Texte seul.
- AD21, AD22 et AD23 : dans l'ADR, le silence du terminal ne vise que les chantiers clos, l'attente cesse aussi quand la livraison redevient prouvable, et la cause écartée s'appelle « branche par défaut inconnue ». Texte seul.

## 2027-01-01 : ADR 0089 acceptée par Opack

## 2027-01-01 : FEAT-132, arrivé sur `main` après la conversion des specs, se convertit à la prochaine fusion
- RD15 : la spec close de FEAT-132 garde `tdd` et `supervision`, clés inconnues. Sa conversion, avec le contrôle de toutes les specs de `main`, est inscrite à la tranche 8. Écarté : fusionner `main` en pleine revue de la tranche 5, d'autres specs pouvant encore arriver. Conséquence : AC-24 est à revérifier à cette fusion.

## 2027-01-01 : `atelier branches` nomme `protected-branch` toute branche protégée
- Le motif `default-branch` d'`atelier branches` devient `protected-branch`, comme dans `atelier remote` ; le texte dit laquelle est la branche par défaut. Écartés : deux motifs pour une même consigne ; garder `default-branch`, faux pour `dev` ou `release/1.x`. Conséquences : deux tests figés rouverts (`branches.test.mjs`, `branches-git.test.mjs`, FEAT-100 AC-9) et une rupture du contrat JSON, à annoncer sur le site (tranche 8).

## 2027-01-01 : `atelier branches` ne juge rien quand la base du projet manque
- `branchBase` introuvable ou invalide : la commande refuse de juger, nomme la clé, sa valeur et le remède (AC-3, ajouté à la tranche 6), et garde le code `no-reference`. Écartés : juger les seules branches qui n'en dépendent pas, pour un contrat à revoir ; ne rien faire, `--delete` pouvant supprimer sur la foi de `main`.
- La branche de l'enfant clos d'un EPIC illisible est gardée (AC-23, ajouté à la tranche 6), comme quand la base a disparu.

## 2027-01-01 : cas limites d'`atelier branches` ajoutés à la relecture des tests de la tranche 6
- La branche d'un chantier clos dont la propre spec porte une clé inconnue est gardée, jusqu'à la conversion de la spec : une spec illisible ne dit pas sa base. Écarté : la juger sur son contenu, par exception.
- L'enfant d'un EPIC illisible qui déclare sa base reste jugé dans celle-ci ; les enfants d'un EPIC livré restent supprimables une fois sa branche supprimée ; une `branchBase` lisible suffit pour juger, même si la branche par défaut est inconnue.

## 2027-01-01 : `atelier branches` dit `base-not-found` quand la branche de livraison est inconnue
- Base disparue, EPIC illisible ou spec du chantier illisible : la branche est gardée, motif `base-not-found`, celui d'`overview` pour le même cas. Écarté : `history-incomplete`, dont le remède (récupérer l'historique) n'y sert à rien. Conséquence : un code de plus au contrat, à documenter en tranche 8.

## 2027-01-01 : choix de code de la tranche 6
- La version montrée d'un chantier dit où il est livré ; son statut et son `branch:` se lisent ensuite dans cette branche. Écarté : lire l'en-tête dans la branche de référence, qui ne connaît pas toujours le chantier.
- Livré ailleurs que dans la branche de référence et absent de là, un chantier garde le lien avec sa branche par le `branch:` de sa version montrée. Écarté : ne lire que la branche de livraison, une branche au nom sans identifiant passant alors pour « sans chantier », donc supprimable.
- La protection contre la suppression porte sur le nom de la branche. Une branche locale d'un autre nom qui suit `dev` se juge sur son contenu : la spec ne protège ce suivi que pour le push.

## 2027-01-01 : surapprentissage de la tranche 6
- OD26 : `schemaVersion` d'`atelier branches --json` passe de 1 à 2, parce qu'un code est renommé et un autre ajouté, comme 6 → 7 pour `overview`. Écarté : garder 1 faute de lecteur connu. Conséquence : ce nombre change dans des tests figés de `branches-git` et `branches-delete`.

## 2027-01-01 : corrections directes du surapprentissage de la tranche 6
- OD24, motif `base-not-found` non vérifié : test ajouté pour une base disparue, un EPIC illisible et une spec de chantier illisible.
- OD25, lien entre un chantier livré ailleurs et une branche au nom sans identifiant, non vérifié : test ajouté, branche fusionnée dans `main` seul par un commit de fusion.

## 2027-01-01 : points de la tranche 6 tranchés à la revue et au second passage du surapprentissage
- RD20, message de `base-not-found` sans piste : il renvoie à `atelier list --all`, qui nomme la spec illisible et sa clé. Écarté : un texte par cause, qui élargirait un contrat partagé avec `list` et `overview` ; un avertissement sur la sortie d'erreur, dont la skill ne saurait que faire.
- OD28, ce renvoi ne montre rien quand la spec est réparée sur la branche courante mais pas encore dans la branche de livraison : laissé tel quel, le cas disparaît à la fusion et la branche reste gardée.
- OD27, en-tête de `branches.test.mjs` au nom de paramètre disparu : corrigé, commentaire seul.

## 2027-01-01 : contrats JSON de la tranche 7
- `atelier base --json` perd son champ `defaultBranch` : les tests figés d'`integration-base` et d'`integration-base-companion` perdent les assertions qui le lisent, et celui des messages de branche par défaut inconnue les lit dans `base`. Écarté : garder le champ, avec lequel une skill pourrait encore fusionner la branche par défaut à la place de la base (AC-30).
- `atelier review-measures --json` : `from` vaut `base-branch` pour la fusion de la base du chantier, à la place de `default-branch` (ADR 0037) ; deux assertions figées changent de valeur. Écarté : garder l'ancien mot, faux pour un EPIC basé sur `dev`.
- `atelier remote --json` gagne `project.protected`, vrai quand la branche courante est protégée. Écarté : lire `push.reason`, qui ne le dit ni sans remote ni sans remote choisi.
- Conséquence : trois changements de contrat à documenter en tranche 8.

## 2027-01-01 : cas limites des tests de la tranche 7
- D1, `main` avec plusieurs remotes sans choix possible : `project.protected` vaut `false`, parce que la branche par défaut est alors inconnue, comme pour `use` et `move` (ADR 0085). Écarté : `true` d'après le seul nom ; `null`, un troisième cas pour la skill. Conséquence : `/atelier:new` peut y garder `main` si l'utilisateur le demande ; le push reste refusé.
- D2, lecture de la branche par défaut en compagnon : le test d'`integration-base-companion` la vérifie par `base --json --no-parent`. Écarté : raccourcir son titre et perdre cette vérification.
- Base héritée d'un EPIC parent : `review-measures.test.mjs` gagne ce cas, à la relecture de `test-reviewer`. Écarté : s'en remettre à la revue du code, qui laisserait passer une lecture limitée à `branch_base` puis `branchBase`.

## 2027-01-01 : section Process et branches protégées
- En tranche 8, l'autorisation permanente de pousser exclut toute branche protégée (branche par défaut ou base déclarée), dans `templates/process.md`, `templates/en/process.md` et le `CLAUDE.md` du dépôt. Écarté : laisser le texte, où un agent pourrait lire qu'il a le droit de pousser `dev`. Conséquence : les projets existants régénèrent leur section Process.

## 2027-01-01 : choix de code et de textes de la tranche 7
- `review-measures` prend pour base les refs qui laissent la revue à jour (`workItemBaseRefs`, ADR 0086), locales et distantes. Écarté : la seule ref retenue pour la base, qui classerait `other` une fusion que la revue tient pour celle de la base.
- `review-measures` exige `.claude/atelier.json`, comme `atelier base`. Écarté : un repli sur la branche par défaut, sans cas réel. À dire en tranche 8.
- `branch_base` n'est pas dans les templates de spec : `/atelier:new` ajoute la ligne quand une base est demandée. Écarté : un champ vide dans chaque template.
- `/atelier:close` passe le `branch_base` de la spec à `--branch-base` quand le chantier n'est pas actif. Écarté : une option de la CLI qui désigne un chantier.
- `/atelier:new`, base demandée sous un EPIC `whole` : la skill le dit avant de créer la branche. Écarté : attendre le refus de `check-spec`.
- `/atelier:plan` propose toujours `epic/<dossier>` pour un EPIC `whole`, et admet un autre nom, puisque seul `branch:` compte.

## 2027-01-02 : surapprentissage de la tranche 7
- OD29, « base demandée » à double sens dans `/atelier:new` §3 : corrigé, la puce vise la branche courante qui est la base demandée.
- OD30, base locale en avance sur le remote non testée dans `review-measures` : laissé tel quel, sur décision de l'utilisateur. Écarté : ajouter un test. Conséquence : une régression changerait seulement l'ordre de relecture des fusions.

## 2027-01-02 : base et cible de PR lues par `atelier base --json` (RB2)
- Les skills `close`, `plan` et `review` ne lisent plus `baseBranch` d'`atelier status --json`, qui garde l'ancienne branche d'un EPIC déplacé (SB1, ADR 0084). Deux assertions figées de `docs.test.mjs` (FEAT-21 AC-12) exigeaient ce mot : elles vérifient désormais `atelier base --json`. Écarté : remettre le mot dans les skills pour les seuls tests.
- RB3 : à la clôture d'un SPIKE, l'agent ne pousse que la branche d'un EPIC livré d'un bloc ; une base protégée est laissée à l'utilisateur (ADR 0085).
- En tranche 8 : `site/cycle/cloture.md` et `site/cycle/revue.md` disent encore `baseBranch`.

## 2027-01-02 : fusion de `main`, FEAT-132 converti (RD15)
- `main` est fusionné à l'ouverture de la tranche 8 (EPIC-68 clos, FEAT-132 abandonné). La spec de FEAT-132 perd `tdd` et `supervision`, avec son entrée d'amendement. EPIC-68 est déjà au bon format. Restent EPIC-85 et EPIC-94, sur leurs branches, par la suite du bilan.

## 2027-01-02 : l'ADR 0080 garde sa phrase « rien de ce qu'atelier lit ne change »
- Une clé inconnue n'a plus de sens pour atelier : la retirer ne change rien à ce qu'il lit. Le remplacement d'`integration_branch: yes` par `epic_delivery: whole` est une étape de migration, décrite par « Mise à jour vers X.Y ». Écarté : une exception dans l'ADR, prévue au plan.

## 2027-01-02 (Claude) : tranche 8, place des réglages et valeur de `branchBase`
- Les trois réglages et leurs usages sont décrits dans `fondations/chantier.md`, la priorité et les motifs d'erreur dans `configuration.md`. Écarté : `intention.md` ou `types.md`, parce que la base vaut pour tout chantier.
- `branchBase` vaut `undefined` dans `DEFAULT_CONFIG`. Écarté : `null` ou une chaîne vide, que la lecture de la base jugerait invalides. Conséquence : sans la clé, rien ne change, et `configuration.md` doit la documenter.
- Section Process d'un projet existant : relancer `/atelier:init`, puis retirer l'ancienne ligne à la main, parce qu'`init` ajoute sans retirer.

## 2027-01-02 : une base introuvable se signale à la clôture sans la refuser (RD26)
- `close-check` et `set-status done` avertissent de la base indisponible, clé, valeur et `git fetch` compris. Écarté : en faire un motif de refus, qui bloquerait des clôtures aujourd'hui possibles ; ne rien changer, parce qu'AC-3 demande de nommer la base.
- L'avertissement est omis quand un refus porte déjà ce message (SPIKE). Il vient de la base déjà lue pour la revue, pour ne pas relire git. Rien n'est signalé quand aucune base n'est déclarée.
