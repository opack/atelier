# Décisions : FEAT-86 Chantiers prêts et bloqués dans atelier list

<!-- Une entrée par décision, au moment où elle est prise. Court et brut : c'est un journal.
Une décision qui dépasse le chantier (choix de lib, convention, architecture) remonte en ADR.

## AAAA-MM-JJ : décision en une phrase
- Contexte : ce qui a posé la question
- Écarté : option, parce que raison
- Conséquence : ce que ça implique pour la suite
-->

## 2026-12-07 : `parent` est une liste dans `list --ready --json`
- Contexte : `atelier list --json` donne `parent` en chaîne jointe (`listItem`), et le modèle de `atelier overview --json` (EPIC-73, AC-17) reprendra les deux.
- Écarté : la chaîne de `list --json`, parce qu'un contrat de données donne une liste pour une valeur multiple, sans qu'un consommateur ait à la découper.
- Conséquence : deux formes coexistent jusqu'au lot 2 de l'EPIC-73, qui harmonise la section `workItems` avant de fixer `schemaVersion: 1`.

## 2026-12-07 : la branche de référence introuvable est un avertissement de `list --ready`, pas une clé `unavailable`
- Contexte : le plan de l'EPIC-73 prévoit `unavailable: [{ section, reason }]` au niveau du modèle, que le lot 1 ne produit pas.
- Écarté : une clé `unavailable` dans la sortie de `--ready`, parce qu'elle dupliquerait au niveau de la section ce que le modèle porte au niveau supérieur.
- Conséquence : `warnings` porte `no-reference-branch` ; le lot 2 le reporte dans le `unavailable` du modèle.

## 2026-12-07 : la version du disque est rangée dans `branches` de l'index projeté, marquée `uncommitted`
- Contexte : la définition du §2 et l'AC-17 se contredisaient (relevé par le planner).
- Écarté : un champ à part (option B), parce que `describeRelation` et `relationCloseProblems` diraient introuvable un chantier qui n'existe que sur le disque, ou devraient changer, contre l'AC-17.
- Conséquence : amendement du 2026-12-07 ; seule une cause de blocage écarte cette version de ses `branches`.

## 2026-12-07 : `parent` du JSON est celui de la version montrée
- Contexte : la version montrée peut n'avoir aucun `rel_parent` alors qu'une autre version en a un (base et rang viennent alors du premier de l'union).
- Écarté : le parent de l'union, parce que `atelier list` montre celui de la version montrée.
- Conséquence : `parent` peut être vide alors que le rang vient d'un EPIC de l'union.

## 2026-12-07 : HEAD détaché ou sans commit
- Contexte : la « branche courante » n'est pas définie en HEAD détaché (compagnon compris).
- Écarté : refuser la commande, parce qu'une vue en lecture ne doit rien bloquer.
- Conséquence : l'arbre lu est celui du commit HEAD ; sans commit, il est tenu pour vide.

## 2026-12-07 : l'avertissement des dossiers multiples reste sous `--ready`
- Contexte : la spec ne dit pas s'il est gardé avec `--ready`.
- Écarté : le retirer dès ce lot, parce que le lot 4 le remplace par le signalement des doublons.
- Conséquence : même index, aucun coût ; retiré au lot 4.

## 2026-12-07 : `base-fallback` est émis même quand la branche de référence est introuvable
- Contexte : le candidat replié n'est alors pas jugé.
- Écarté : le taire, parce que le repli révèle une erreur de `rel_parent` indépendante de la branche de référence.
- Conséquence : `base-fallback` et `no-reference-branch` peuvent coexister.

## 2026-12-07 : cinq tranches, la partie git scindée dès le plan
- Contexte : le planner proposait quatre tranches, la troisième à scinder si sa revue dépassait 15 minutes.
- Écarté : scinder à mi-revue, parce que la scission se décide mieux avant les tests ; une tranche de documentation sans TDD, parce qu'un cycle de revue de plus pour peu.
- Conséquence : tranche 3 (référence et compagnon), tranche 4 (intégration et repli), configuration et documentation en tranche 5.

## 2026-12-07 : « disque différent du commit » compare en-tête, `sliceCount`, `reopened` et `refreezing`, pas les fichiers (OD1)
- Contexte : la projection range la version du disque parmi les branches, marquée « non commitée », quand elle diffère de la version commitée de la branche courante (tranche 1).
- Écarté : comparer tous les `facts` (première implémentation), parce que `files` vient de `readdirSync` sur le disque (non trié, fichiers non suivis compris) et de l'arbre côté git : un chantier identique au commit ressortait « non commitée » (OD1) ; comparer l'en-tête seul, parce qu'un plan changé (`sliceCount`) ou une réouverture ne seraient pas vus.
- Conséquence : un fichier ajouté sans commit au dossier d'un chantier ne le marque pas « non commitée ».

## 2026-12-07 : les versions commitées de la branche courante vivent dans `index.heads`, propriété non énumérable, pas dans les entrées (OD2)
- Contexte : créer une entrée pour un chantier présent seulement dans HEAD changeait l'index brut (`relationProblems` à la signature), contre « index brut inchangé ».
- Écarté : des champs `head` dans les entrées, pour la raison ci-dessus ; une WeakMap de module, parce qu'elle sépare la donnée de l'index qui la porte.
- Conséquence : un index cloné ou reconstruit perd `heads` et la projection fait alors comme sans HEAD. Les versions ajoutées à `branches` par la projection ont `local: true`, sans `date` ni `directory` : l'index projeté n'est pas destiné à `shownVersions` ni à `mostRecent` (OD4, dit en commentaire). `readWorkItemIndex` expose les noms courts des refs lues, sans symrefs ni branche courante.

## 2026-12-07 : `openFollowUps` sur l'index projeté demande de lire les bilans dans la ref (OD5, reporté au lot 3)
- Contexte : la projection met `herePath` à `null` ; `commandFollowUps` construit ses origines avec `herePath` et ne trouverait aucune suite.
- Écarté : lire les bilans dès la tranche 1, parce que c'est une lecture de la couche cli propre au lot 3 ; les règles pures restent valables.
- Conséquence : le lot 3 de l'EPIC-73 (FEAT-88) lit les bilans dans l'arbre de la ref.

## 2026-12-07 : dossiers en double d'un même chantier sur la ref non traités par la projection (OD6, écarté)
- Contexte : la projection garde la première version du chantier sur la ref ; les liens d'un doublon sur cette même ref sortent de l'union.
- Écarté : les remettre dans `branches`, parce que le cas est très rare et qu'un doublon est déjà signalé ailleurs (lot 4 pour `list`).
- Conséquence : à reprendre si la ligne est touchée pour une autre raison.

## 2026-12-07 : test de l'erreur de `projectIndex` sans `heads` reporté à la tranche 3 (OD7, reporté)
- Contexte : RD1 remplace le repli muet par une erreur ; aucun test figé ne la vérifie.
- Écarté : rouvrir les tests de la tranche 1 pour un test de 4 lignes, parce que la tranche 3 (TDD) écrit de toute façon des tests et crée le premier appelant de `projectIndex`.
- Conséquence : la tranche 3 ajoute à `relations-projection.test.mjs` un test `assert.throws` de `projectIndex` sur un index sans `heads`, avec RD2 (`currentBranch` null).

## 2026-12-07 : dépendances jugées sur l'union des versions, projetées sur la base du candidat (tranche 2)
- Contexte : `readyReport` reçoit les bases en données (`baseOf`) ; une dépendance se juge sur la ref de la base, avec une projection en cache par ref.
- Écarté : déclarer introuvable une dépendance qui n'existe que dans HEAD, parce qu'elle existe pour l'utilisateur ; son statut vient de sa première version projetée.
- Conséquence : causes dans l'ordre `not-found`, `abandoned`, `not-in-base`, `not-done` ; `uncommitted` vrai seulement quand une version `done` est sur le disque sans version `done` commitée sur la branche courante.

## 2026-12-07 : libellés d'étape de `--ready` pris dans `list.mjs` (tranche 2, OD8)
- Contexte : la sortie texte réutilise `formatList`, mais le JSON de `--ready` ne porte que le code d'étape.
- Écarté : une table locale dans `ready.mjs` (première implémentation), parce qu'un renommage dans `stepOf` aurait fait diverger `list` et `--ready` sans test qui le voie (OD8).
- Conséquence : `list.mjs` exporte les libellés, une seule source.

## 2026-12-07 : « ; » sépare branches et disque dans la cause `not-in-base` (tranche 2)
- Écarté : une virgule, ambiguë avec la liste des branches.

## 2026-12-07 : `wipLimit`, `epicPriority` et branche de référence introuvable hors du cœur de la tranche 2
- Contexte : `wipLimit` est un nombre passé tel quel, `warnings` passe au résultat, tri par numéro puis identifiant.
- Conséquence : la tranche 3 fournit `baseOf` et filtre les candidats sans référence ; la tranche 5 valide `wipLimit` et `epicPriority` et trie par priorité.

## 2026-12-07 : test du parent qui fixe la base reporté à la tranche 4 (OD9, reporté)
- Contexte : `baseOf` doit recevoir le parent de la version montrée, sinon le premier de l'union ; le `baseOf` des tests figés ignore `parent`.
- Écarté : rouvrir les tests de la tranche 2, parce que le risque n'existe qu'une fois `workItemBase` branché.
- Conséquence : la tranche 4 vérifie les arguments de `baseOf` (TEC-91 : `parent: 'EPIC-73'` ; versions aux parents différents, §7 de la spec).

## 2026-12-07 : `--ready` accepté mais pas encore aiguillé (OD10, reporté à la tranche 3)
- Contexte : à la fin de la tranche 2, `atelier list --ready` affiche la liste ordinaire.
- Conséquence : la revue de la tranche 3 vérifie que les tests de bout en bout comparent la sortie de `--ready` au rapport, pas seulement le code de sortie ; ne pas fusionner avant la tranche 3.

## 2026-12-08 : vérification de `heads` partagée par `headsOf`, sans faire appeler `knownLinks` par `projectIndex` (tranche 2, RD7)
- Contexte : RD7 sort l'union des liens de toutes les versions de `ready.mjs` vers `relations.mjs` (`knownLinks`), qui doit lever la même erreur claire que `projectIndex` sans `heads`.
- Écarté : faire reposer `projectIndex` sur `knownLinks`, parce que les deux n'ont pas le même rôle ; seule la vérification de `heads` est commune.
- Conséquence : fonction privée `headsOf(index, caller)`, le message d'erreur nomme l'appelant.

## 2026-12-08 : test de l'union avec la version commitée dans `knownLinks` reporté à la tranche 3 (OD11, reporté)
- Contexte : aucun test figé ne déclare un lien du candidat dans sa seule version `head` ; retirer `head` de `knownLinks` passerait tous les tests.
- Écarté : rouvrir les tests de la tranche 2, parce que la tranche 3 (TDD) écrit de toute façon le test de l'erreur sans `heads` (OD7).
- Conséquence : la tranche 3 ajoute un test direct de `knownLinks` (lien présent dans la seule version `head`, erreur sans `heads`).

## 2026-12-08 : branche courante sans commit refusée par `--ready` (tranche 3, RD2)
- Contexte : sur une branche sans commit, `currentBranch` vaut null ; la projection rangeait les versions du disque sous une branche `null` (message de clôture à nom vide).
- Écarté : garder les versions du disque sans nom de branche (une règle de plus dans la projection), ou lire le nom de la branche non née (lecture git partagée modifiée), pour un cas rare.
- Conséquence : `projectIndex` lève une erreur claire sans branche courante ; `atelier list --ready` sur une branche sans commit refuse par un message clair et sort en code 1. Remplace la conséquence « sans commit, tenu pour vide » de l'entrée du 2026-12-07 (OD14).

## 2026-12-08 : cas d'intégration des AC-5 et AC-7 testés en tranche 4
- Contexte : la tranche 3 couvre AC-5 et AC-7 sur la branche de référence ; la liste partielle sans branche de référence (chantiers sur une branche d'intégration) et la branche d'intégration courante lue dans l'arbre commité de HEAD demandent le choix des branches d'intégration.
- Conséquence : la tranche 4 écrit ces tests avec AC-4 et AC-8.

## 2026-12-08 : base provisoire de `--ready` en tranche 3 (référence, ou branche courante dans un compagnon)
- Contexte : `baseOf` de `lib/cli/ready.mjs` doit choisir la base de chaque candidat ; `workItemBase` et les branches d'intégration relèvent de la tranche 4 (AC-4, AC-8).
- Écarté : brancher dès maintenant `workItemBase` et le choix local / distant, hors des tests de la tranche.
- Conséquence : jusqu'à la tranche 4, un candidat à base d'intégration est jugé sur la référence et `base-fallback` n'est jamais émis ; sans référence, `baseOf` rend `null` (candidat ni prêt ni bloqué) et l'avertissement `no-reference-branch` part dans `warnings` et sur stderr, code 0.

## 2026-12-08 : la référence est la ref de suivi, `origin/HEAD` résolu (tranche 3)
- Contexte : `defaultBaseRef` rend `origin/HEAD` sans le résoudre ; l'index connaît les branches par leur nom (`origin/main`).
- Écarté : modifier `defaultBaseRef`, partagé avec d'autres commandes.
- Conséquence : `referenceBranchRef` (`lib/cli/identifiers.mjs`) rend la cible d'`origin/HEAD`, sinon `defaultBaseRef` ; jamais le `main` local quand la ref de suivi existe ; sans remote, la branche locale, lue dans l'arbre commité de HEAD quand c'est la branche courante.

## 2026-12-08 : compagnon : base = branche courante du compagnon, configuration du compagnon (tranche 3)
- Contexte : AC-16 ; `requireConfig` lit déjà la configuration du compagnon.
- Écarté : appeler `defaultBaseRef` du projet.
- Conséquence : aucune lecture de la branche de référence du projet, aucune écriture.

## 2026-12-08 : `wipLimit` filtré au minimum en tranche 3
- Contexte : le test compagnon attend `limit: 2` ; la validation (`invalid-wip-limit`) est la tranche 5.
- Conséquence : entier > 0 passé tel quel, sinon `null`, sans avertissement jusqu'à la tranche 5.

## 2026-12-08 : sortie texte sans branche de référence (OD12, corrigé)
- Contexte : sans référence, aucun candidat n'est jugé et `formatReady` affirmait « Aucun chantier non commencé. », démenti par l'avertissement sur stderr.
- Conséquence : listes vides avec l'avertissement `no-reference-branch` : « Aucun chantier jugé : branche de référence introuvable. » ; en liste partielle (tranche 4), les chantiers jugés s'affichent normalement.

## 2026-12-08 : test d'`origin/HEAD` pointant ailleurs que `main` reporté à la tranche 4 (OD13, reporté)
- Contexte : les tests AC-6 font pointer `origin/HEAD` vers `origin/main`, la cible que `defaultBaseRef` choisit sans lui ; le code résout bien `origin/HEAD`.
- Écarté : rouvrir le gel de la tranche 3 pour un test qui protège un code juste.
- Conséquence : la tranche 4 ajoute une variante où `origin/HEAD` pointe vers `origin/develop` alors qu'`origin/main` existe en retard.

## 2026-12-08 : filtre de `wipLimit` dans `lib/cli/ready.mjs` (OD15, reporté à la tranche 5)
- Contexte : la règle minimale (entier > 0, sinon `null`) vit dans la couche cli ; la validation pure est la tranche 5 (AC-10).
- Conséquence : la tranche 5 déplace la validation dans `lib/ready.mjs` et supprime cette ligne ; sa revue le vérifie.

## 2026-12-08 : résolution d'`origin/HEAD` dupliquée entre `referenceBranchRef` et `defaultBranchName` (OD16, écarté)
- Écarté : extraire une fonction commune, refactorisation hors du sujet de la tranche pour un risque faible.
- Conséquence : à reprendre seulement si ces lignes sont touchées pour une autre raison.

## 2026-12-08 : existence des refs d'intégration lue dans les refs de l'index (tranche 4)
- Contexte : AC-4 et §6 de la spec (existence lue dans l'index, au plus 2 `isAncestor` par branche d'intégration).
- Écarté : `gitObjectExists` par ref comme `integrationRefs` (`lib/cli/integration.mjs`), parce que ce sont des appels git en plus ; déduire l'existence des `branches` de l'index, parce qu'une branche sans chantier dans son arbre serait vue absente.
- Conséquence : `readWorkItemIndex` rend les refs lues ; la branche courante compte comme ref locale existante ; `isAncestor` seulement quand les deux refs existent, en cache par branche d'intégration. Ref locale retenue : son nom (l'arbre commité de HEAD si c'est la branche courante) ; distante : `origin/<branche>`.

## 2026-12-08 : `fallback` absent de `workItemBase` sans repli (tranche 4)
- Écarté : `fallback: null` dans tous les cas, parce que les tests FEAT-21 comparent le retour de `workItemBase` par `deepEqual` strict.
- Conséquence : la clé n'apparaît qu'en cas de repli. Le compagnon ne passe pas par `workItemBase` : sa base reste la branche courante du compagnon. La base provisoire de la tranche 3 est soldée.

## 2026-12-08 : points de surapprentissage de la tranche 4 (OD17 à OD20)
- OD17, corrigé : le message de `base-fallback` dit « base prise sur la branche de référence », vrai aussi sans branche de référence.
- OD18, reporté à la tranche 5 : aucun test ne couvre une branche d'intégration courante en avance sur sa distante, avec une dépendance `done` commitée en local (une régression qui perdrait « branche courante = ref locale existante » lirait la distante sans bruit). Écarté : rouvrir le gel pour protéger un code juste ; la tranche 5 (TDD) ajoute ce test.
  - Suite : finalement couvert dès la tranche 4 (34821e5), avec la réouverture des tests pour RD10, RD11 et RD13.
- OD19, corrigé en partie : `REMOTE` exporté de `lib/cli/integration.mjs` et partagé avec `lib/cli/ready.mjs`. Écarté : factoriser l'appel à `integrationRefChoice` (seule la source de l'existence des refs diffère), hors du sujet de la tranche.
- OD20, écarté : `epic-directory-not-found` testé en pur seulement, parce que ce cas n'est guère atteignable dans un vrai dépôt git.

## 2026-12-08 : une seule source pour l'action d'une branche d'intégration indisponible et pour les raisons du repli (tranche 4, RD4 et RD14)
- Contexte : textes en double entre `integrationRefChoice` et `causeLine` (RD4), entre le `warning` de `workItemBase` et `baseFallbackMessage` (RD14).
- Écarté : une phrase entière commune, parce que les préfixes diffèrent (« ont divergé : … avant de continuer » dans l'erreur, « a divergé … ; … » dans la cause) ; `integrationAction(branch, reason)` ne rend que l'action, avec « jamais un rebase » et « sur elle : », chaque appelant garde son préfixe.
- Écarté : perdre le parcours du cycle dans le `warning` de `next-step`, ou le recalculer dans `ready.mjs` ; `fallbackReasonText(reason, parent, detail)` prend le parcours en `detail` facultatif (« cycle rel_parent (A → B → A) », sinon « sur X »).

## 2026-12-08 : validation de `wipLimit` et `epicPriority` (tranche 5)
- `wipLimit` : seule une clé absente vaut « non déclaré » ; toute valeur présente qui n'est pas un entier strictement positif, `null` compris, donne `invalid-wip-limit` (AC-10). La règle provisoire de `lib/cli/ready.mjs` est supprimée (OD15 soldé).
- Rang : celui du premier EPIC listé rencontré en remontant `rel_parent` (AC-11). Écarté : le meilleur rang parmi les ancêtres, contraire à la spec et au test d'AC-11.
- `unknown-epic` garde l'identifiant tel que saisi, la comparaison se fait en majuscules. Écarté : l'identifiant mis en majuscules, moins parlant pour l'utilisateur.
- `epicPriority` qui n'est pas une liste de chaînes : ignoré en entier (`invalid-epic-priority`), sans `unknown-epic` pour ses entrées.

## 2026-12-08 : points de surapprentissage de la tranche 5 (OD21 à OD25)
- OD21, écarté : un EPIC inconnu en double dans `epicPriority` est signalé deux fois ; bruit visible, sans effet sur l'ordre.
- OD22, corrigé : la sortie d'erreur ne passe à `configWarningMessage` que les trois codes de configuration, un code futur ne fait plus planter `--ready`.
- OD23, écarté : la remontée du rang suit le premier parent de l'union des versions d'un EPIC ; celle de la base (`workItemBase`) suit `headerOf` (version du disque, sinon la première branche) : les deux ne coïncident qu'au premier niveau (RD24) ; remonter le rang par la version affichée ne vaut que pour un cas rare (EPIC re-parenté sur une seule branche), sans effet hors de l'ordre d'affichage.
- OD24, accepté : le test CLI d'un `epicPriority` invalide ne vérifie pas la valeur dans le message (le code l'affiche) ; test figé trop faible, signalé sans renforcement.
- OD25, corrigé : `commandes.md` donne la règle exacte du rang ; `configuration.md` annonce « aucune » comme défaut d'`epicPriority`.

## 2026-12-08 : l'ADR qui précise l'ADR 0001 est l'ADR 0025, qui le remplace (AC-19)
- Contexte : `main` fusionné dans la branche (règle des ADR de l'ADR 0014, numérotation de l'ADR 0023) ; un ADR en vigueur ne se précise plus, il se remplace par un ADR qui réénonce toute la règle.
- Écarté : un ADR dans `docs/decisions/` comme le prévoyait la spec (§3), dossier remplacé sur `main` par `docs/adr/` et l'état par l'emplacement ; un ADR qui ne dirait que la règle de la vue d'ensemble, parce qu'un changement partiel d'un ADR en vigueur est un nouvel ADR qui réénonce toute la règle (ADR 0014).
- Conséquence : ADR 0025 (d'abord numéroté 0024) proposé dans le dossier `adr/` du chantier, « Remplace : 0001 », à accepter par `/atelier:adr 0025` avant la clôture.
- Portée : projet, ADR 0025

## 2026-12-08 : revue du chantier (RD24, RD25)
- RD24, exception acceptée par l'utilisateur : la règle « parent de la version montrée, sinon premier de l'union » est écrite deux fois dans `lib/ready.mjs` (base, l.118 ; rang, l.79), et la remontée du rang au-delà du premier niveau suit l'union, pas `headerOf` comme la base. Écarté : factoriser maintenant (environ 4 lignes, comportement inchangé), parce qu'il faudrait une relance complète pour un refactoring sans effet visible ; seul l'ordre d'affichage peut diverger, dans un cas rare. À reprendre si ces lignes sont touchées. La phrase d'OD23, qui disait la remontée « comme `baseOf` », est corrigée.
- RD25, corrigé : OD5 renvoie au lot 3 (FEAT-88, suites), pas au lot 6. À la clôture, une suite pour FEAT-87 (lot 2) : extraire de `commandReady` (`lib/cli/ready.mjs`) une fonction qui rend le rapport sans rien afficher, et lire l'index par `readWorkItemIndex` pour avoir les `refs` ; pas maintenant, faute d'un second appelant.

## 2026-12-08 : l'ADR proposé passe de 0024 à 0025
- Contexte : `atelier adr accept 0024 --check` refuse, le numéro 0024 est déjà porté par l'ADR proposé de FEAT-87 (`0024-modele-vue-ensemble-contrat-versionne-en-codes.md`, autre branche) ; ADR 0023 : le plus grand numéro vu sur toutes les branches, plus un, jamais réutilisé.
- Conséquence : l'ADR devient 0025 ; les points de revue qui citent l'ADR 0024 (review.md) désignent cet ADR sous son ancien numéro.

## 2026-12-08 : relecture de l'ADR 0025 avant acceptation (AB1, AB2, AD1 à AD3)
- AB1, corrigé : la règle de la branche de base ne vaut que pour la livraison (« clos ou non » d'un autre chantier) ; l'avancement propre d'un chantier se lit dans la version que montre `atelier list`, comme le fait `--ready` (AC-9) ; alternative « tout juger dans la base » ajoutée.
- AB2, corrigé : l'ADR précise que l'ADR 0017 ne fixe que le sens de `done` dans un compagnon et suit cet ADR pour le lieu du jugement. Écarté : remplacer aussi l'ADR 0017, parce que sa décision propre ne change pas.
- AD1, corrigé : « vue d'ensemble » définie dans la Décision.
- AD2, corrigé : alternative qui justifie la lecture différente de la branche d'intégration (plus avancée des deux refs) et de la branche de référence (ref de suivi).
- AD3, corrigé en partie : la seconde exception de coût est chiffrée (au plus un appel git par ref) ; la règle de coût reste dans la Décision.
- AD4, écarté : le choix entre plusieurs parents de l'union reste un détail d'implémentation, à reprendre avec RD24.

## 2026-12-08 : ADR 0025 acceptée par Opack
