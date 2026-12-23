# Décisions : FEAT-53 Détecter les ADR au fil du chantier

<!-- Une entrée par décision, au moment où elle est prise. Court et brut : c'est un journal.
Une décision qui dépasse le chantier (choix de lib, convention, architecture) remonte en ADR.

## AAAA-MM-JJ : décision en une phrase
- Contexte : ce qui a posé la question
- Écarté : option, parce que raison
- Conséquence : ce que ça implique pour la suite
-->

## 2026-12-02 : l'état d'un ADR est donné par son emplacement, le dossier des ADR devient docs/adr
- Contexte : cadrage de la spec ; un statut écrit dans le fichier ne se voit pas et oblige le code à lire du français.
- Écarté : sous-dossiers par statut dans docs/decisions, parce qu'un ADR changerait de chemin à chaque transition ; suffixe de statut dans le nom du fichier, pour la même raison ; garder docs/decisions, parce que « decisions » désignait aussi le journal du chantier.
- Conséquence : §4 d'EPIC-50 amendé ; ADR 0014 et 0015 ci-dessous.

## 2026-12-02 : relecture d'un ADR par le spec-critic en mode ADR
- Contexte : il faut juger le fond d'un ADR avant son acceptation, après laquelle il est figé.
- Écarté : un nouveau sous-agent, parce que le métier est celui du spec-critic (relire un document avant un engagement humain) ; le reviewer seul, parce qu'il voit l'ADR après son acceptation.

## 2026-12-02 : la règle des ADR devient l'ADR 0014, rédigé à la main en proposé
- Contexte : AC-18 et critère de fin d'EPIC-50 ; `atelier adr new` n'existe qu'à partir de la tranche 2. Numéro vérifié libre sur origin/main et toutes les branches distantes.
- Écarté : attendre la commande pour le créer, parce que la décision se prend au plan, pas après coup ; le scinder par volet (critère, moment, emplacement, numéro, contenu), parce que c'est une seule règle, le dossier des ADR comme liste fermée des règles en vigueur ; la relecture à l'acceptation tranchera.
- Portée : projet, ADR 0014

## 2026-12-02 : l'ADR 0015 remplace l'ADR 0010 pour le dossier docs/adr
- Contexte : le renommage en docs/adr (clé adrDir) et les noms adr, rejected, superseded contredisent l'ADR 0010, en vigueur ; un ADR ne s'amende pas, il se remplace (spec amendée, AC-18).
- Écarté : laisser l'ADR 0010 tel quel, parce que la règle en vigueur nommerait un dossier qui n'existe plus.
- Portée : projet, ADR 0015

## 2026-12-02 : l'ADR 0013 n'est pas remplacé
- Contexte : il parle de « passer de proposée à acceptée » ; avec l'état par emplacement, ce passage est un déplacement.
- Écarté : le remplacer, parce que sa règle (l'acceptation est réservée à l'utilisateur et tracée) tient sur le fond.

## 2026-12-02 : déroulé de /atelier:adr
- Contexte : la spec ne disait pas ce que fait la commande hors du « oui ».
- Décision : `/atelier:adr [NNNN] [accepter|rejeter]` ; sans numéro, liste les ADR proposés du chantier ; sans choix, demande accepter ou rejeter. Acceptation : `atelier adr accept NNNN --check` (forme, sans écrire), relecture du spec-critic, « J'accepte l'ADR NNNN ? », puis `atelier adr accept NNNN` et commit des chemins rendus. Rejet : sans relecture ni contrôle, « Je rejette l'ADR NNNN ? », puis `atelier adr reject NNNN`. Un « non » ne change rien.
- Créer un ADR (`atelier adr new`) n'est pas réservé : Claude le fait à tout moment du chantier quand un choix passe le critère, et le signale à l'utilisateur.

## 2026-12-02 : plan en 10 tranches
- Écarté : scinder la tranche 3 (acceptation et rejet) en deux, jugé inutile par Didier.
- Écarté : déclarer le dossier des ADR dans les chemins non-code (une acceptation après revue périmerait la revue d'un projet où docs/** n'est pas libre), parce qu'aucun cas réel : docs/** est libre par défaut.
- Conséquence : un fil de pilotage et un fil par tranche, comme FEAT-47.

## 2026-12-02 : le nom fixe « adr » s'écrit FIXED_NAMES.adr dans lib/
- Contexte : `architecture-names` refuse un littéral `adr` isolé dans `lib/`, dont la clé de la commande et `/atelier:adr` dans un message.
- Écarté : limiter le test aux segments de chemin, parce qu'il se compliquerait pour un seul nom.

## 2026-12-02 : la clé adrDir de .claude/atelier.json est renommée par Claude, sur l'accord de Didier
- Contexte : `.claude/atelier.json` est réservé à l'utilisateur, mais Didier, dans un fil cloud, n'a pas accès aux fichiers.
- Décision : Claude remplace par une commande shell la seule ligne `"decisionsDir": "docs/decisions"` par `"adrDir": "docs/adr"`, sans rien changer d'autre, accord explicite de Didier le 2026-12-02.
- Écarté : laisser l'ancienne clé, ignorée sans message (ADR 0011), parce que le fichier de configuration du dépôt doit montrer la clé en vigueur.

## 2026-12-02 : contrôle de surapprentissage de la tranche 1 (OD1 à OD3)
- OD1 : le libellé « Remplace » des relations de chantier reste tiré de `VOCABULARY.adr.fields.supersedes`, avec un commentaire qui assume le partage. Écarté : une clé dédiée dans `VOCABULARY`, parce qu'elle demande de rouvrir les tests figés pour un seul libellé ; les libellés des relations (Parent, Dépendances, Origine, Remplace, Enfants) iront ensemble dans `VOCABULARY`, suite au bilan.
- OD2 : écarté ici, AC-16 et AC-17 vérifient en revue que la documentation ne cite plus `decisionsDir` (tranches 8 et 9).
- OD3 : plan aligné sur le journal (clé de `.claude/atelier.json` renommée par Claude, sur l'accord de Didier).

## 2026-12-02 : tranche 2, lecture et création des ADR
- Inventaire des autres branches : `for-each-ref` puis un `git cat-file --batch` par niveau d'arbre (dossier des ADR, dossiers de chantiers, dossiers `adr/`, puis un lot par niveau de sous-dossier), arbres dédoublonnés par identifiant : le nombre d'appels dépend de la profondeur, pas du nombre de branches (ADR 0001). Écarté : `git ls-tree -r` par branche, contraire à l'ADR 0001. `catFileBatch` déplacé dans `lib/cli/common.mjs` plutôt que dupliqué.
- Refus « le fichier existe déjà » d'AC-2 (OD7) : impossible par construction (le numéro dépasse tous ceux de l'inventaire, dossier du chantier actif compris) ; gardé en filet, sans test (accord de Didier à la relecture des tests).
- `adr new` laisse `Date :` vide : la date est celle de l'acceptation (tranche 3).

## 2026-12-02 : contrôle de surapprentissage de la tranche 2 (OD4 à OD10)
- OD4 et OD5 corrigés : `adr list` avertit sur stderr d'un en-tête illisible en nommant le fichier, et prend le numéro dans le nom du fichier, comme la numérotation. Le cas de l'en-tête illisible sera testé en tranche 3, avec le contrôle de forme.
- OD6 reporté (tranche 3) : un test qui compte les appels git de l'inventaire (2 puis 10 branches, même compte), sur le code commun à `new` et `accept`.
- OD7 : voir l'entrée précédente.
- OD8 écarté : titre non contrôlé (saut de ligne, titre en plusieurs arguments) ; Claude passe le titre entre guillemets, l'échec est bruyant et l'acceptation refuse un en-tête cassé.
- OD9 corrigé : import inutilisé retiré.
- OD10 reporté (tranche 7) : la ligne ADR de `/atelier:close` pointe vers l'ancien template ; elle disparaît en tranche 7.

## 2026-12-02 : tranche 3, acceptation et rejet des ADR
- Chemin d'origine d'un ADR jamais commité : avant le déplacement, la CLI le marque `git add --intent-to-add`, pour que les chemins rendus en JSON (anciens emplacements compris, AC-3) soient tous connus de git et que le skill puisse les commiter. Écarté : retirer du JSON les chemins non suivis, contraire à AC-3 ; `git mv`, qui échoue sur un fichier non suivi. Conséquence : la CLI écrit dans l'index, après les contrôles seulement (OD11).
- Un refus nomme toutes les causes d'un coup ; « Chantiers d'origine » exige une valeur ; un « Remplace » qui n'est pas un numéro à quatre chiffres est refusé comme illisible ; plusieurs fichiers du même numéro dans le dossier adr/ du chantier sont refusés en les nommant.
- Les mots se comptent hors commentaires (sinon les commentaires du template mangent environ 200 mots).
- `reject` rend aussi les chemins touchés en JSON et refuse un chantier absent ou clos, un numéro absent, ou une destination existante.

## 2026-12-02 : contrôle de surapprentissage de la tranche 3 (OD11 à OD17)
- OD11 : voir l'entrée précédente, comportement gardé et consigné.
- OD12 écarté : une ligne Date absente est insérée avec une ligne vide en trop ; seul un ADR écrit à la main sans Date est concerné, cosmétique.
- OD13 : l'exception « copie du même chantier » ne vaut que sur les autres branches ; dans l'arbre courant, un doublon du même chantier est refusé, comme le fera close-check (AC-10). Commentaire ajouté.
- OD14 corrigé : accept et reject refusent avant toute écriture une destination déjà présente (racine des ADR, superseded/, adr/rejected/), pour ne jamais écraser un ADR figé.
- OD15 écarté : les ADR que FEAT-52 numéroterait dans docs/decisions/ ne sont pas lus (ADR 0011) ; le plan prévoit de prévenir et d'amender FEAT-52.
- OD16 écarté ici : `today()` est en UTC (partagé avec `sign`) ; suite au bilan.
- OD17 : message des 1 500 mots tiré de la constante et commentaire raccourci, corrigés ; tests manquants (Date déjà remplie, CRLF, destination existante d'OD14, refus de « Remplace » sous --check) reportés à la tranche 5.

## 2026-12-02 : revue 1 de la tranche 3 (RD4 à RD6)
- RD4 : les chemins rendus par `adr accept` et `adr reject` se commitent tels quels par `git commit -- <chemins>`, sans `git add` : la CLI marque `--intent-to-add` les chemins non suivis, ceux d'origine avant les déplacements et ceux créés après (racine des ADR, superseded/, adr/rejected/, decisions.md nouveau), toujours après les contrôles. Le skill de la tranche 6 suivra cette séquence, différente de celle des autres skills. Écarté : un `git add` complet par la CLI, qui indexerait le contenu à la place du skill.
- RD6 : l'ADR remplacé se cherche une fois ; la destination à la racine des ADR n'est plus contrôlée deux fois (doublon de numéro déjà signalé).

## 2026-12-02 : revue 2 de la tranche 3 (RD7 à RD9)
- RD8 reporté à la tranche 5 : l'import inutilisé de `readdirSync` dans adr-accept.test.mjs sera retiré à la prochaine réouverture des tests.
- RD9 accepté : un échec de `git add --intent-to-add` après les écritures laisse l'acceptation faite sans JSON ; bruyant, rare, rattrapé par `git status`.

## 2026-12-03 : tranche 4, garde et fin de tour sur les ADR
- Reconnaissance d'un ADR figé (accepté, remplacé, rejeté) : `isProtectedAdrPath` dans `lib/adr.mjs`, partagée par la garde et la fin de tour. Écarté : la mettre dans `write-guard.mjs`, parce que la fin de tour dépendrait de la garde ; des globs via `matchesAny`, qui ne vérifient pas la structure `<chantier>/adr/rejected/`.
- `adr/rejected/` est protégé à toute profondeur, comme le dossier des ADR.
- Fin de tour : nouveau contexte `changedPathsWithSources` (chemins non commités, un déplacement avec ses deux chemins), lu par `uncommittedPathsWithSources` ; `uncommittedFiles` et `parsePorcelainPaths` inchangés. Le signalement a sa propre clé d'état `reportedAdr` et ne passe pas par le blocage répété (`block()`) : au tour suivant sur le même arbre, la fin de tour reprend son cours.

## 2026-12-03 : contrôle de surapprentissage de la tranche 4 (OD18 à OD23)
- OD18 corrigé : le refus de la garde renvoie la création d'un ADR à `atelier adr new` et l'acceptation à `/atelier:adr`.
- OD19 corrigé : avec `ignoreCase`, le nom du fichier se compare aussi sans casse ; test reporté à la tranche 5.
- OD20 écarté : deux `git status` identiques par fin de tour, quelques millisecondes, aucun échec réel.
- OD21 reporté (tranche 5) : tests d'un sous-dossier quelconque de `docs/adr`, de la profondeur sous `rejected/`, de la casse en fin de tour, de `parsePorcelainPathsWithSources`, de l'ordre face aux tests figés, d'un chemin `./` ou absolu passé au hook.
- OD22 : suite au bilan (validation de la configuration) : un `adrDir` ou un `workItemsDir` écrit avec `./` ou une barre finale désactive la garde sans message.
- OD23 gardé : un ADR modifié et non commité est re-signalé à chaque nouvel état de l'arbre, comme le message « code sans chantier signé » ; à écrire dans `site/reference/limites.md` en tranche 9.

## 2026-12-03 : revue 1 de la tranche 4 (RD10 à RD13)
- RD10 : le refus de la garde ne conseille « Remplace : NNNN » que pour un ADR accepté ; un ADR rejeté ou remplacé se reprend par un nouvel ADR sans « Remplace ».
- RD12 reporté à la tranche 5 : `parsePorcelainPaths` et `parsePorcelainPathsWithSources` se factorisent une fois leur comportement figé par les tests d'OD21.
- RD13 : les tests de la fin de tour sur les ADR restent dans `stop-hook-adr.test.mjs` (sous-domaine ADR), qui recevra aussi ceux d'OD21. Écarté : les déplacer dans `stop-hook.test.mjs`, parce qu'il faudrait rouvrir les tests figés pour un simple rangement.

## 2026-12-03 : tranche 5, clôture et ADR
- `adrCloseProblems` (`lib/adr.mjs`) lit l'inventaire de l'arbre courant (`currentTreePaths` de `lib/cli/adr.mjs`, exporté et réutilisé), fichiers non commités compris. Un ADR proposé est un fichier d'ADR à la racine du dossier `adr/` du chantier actif ; ceux des autres chantiers ne sont pas signalés (chantier abandonné, hors périmètre). Une citation n'est satisfaite que par un ADR figé (`isProtectedAdrPath` : dossier des ADR à toute profondeur, `adr/rejected/`) ; un ADR seulement proposé, où qu'il soit, ne la satisfait pas.
- La portée « projet » se reconnaît sans casse ; une ligne de portée hors entrée est contrôlée (« avant toute entrée ») ; chaque numéro cité est contrôlé, borné à quatre chiffres.
- `closeProblems` accepte `adrFacts` ; le CLI calcule les problèmes d'ADR à part pour choisir la conclusion (OD24). Écarté : passer `adrFacts` à `closeProblems` et recalculer, double calcul.
- RD12 : `parsePorcelainPaths` et `parsePorcelainPathsWithSources` reposent sur une fonction interne `porcelainPaths(output, keepSources)`. Écarté : garder les deux boucles.
- RD8 : import inutilisé retiré à la réouverture des tests (0b8f5bb).

## 2026-12-03 : contrôle de surapprentissage de la tranche 5 (OD24 à OD28)
- OD24 corrigé : quand seuls des ADR bloquent, close-check renvoie à `/atelier:adr` puis `atelier close-check`, pas à une nouvelle revue (accepter ou rejeter n'écrit que sous `docs/`).
- OD25 corrigé : les messages citent `/atelier:adr` (écrit `FIXED_NAMES.adr`).
- OD26 corrigé : un fichier à la racine du `adr/` du chantier qui commence par quatre chiffres sans être un nom d'ADR valide est refusé (ADR écrits à la main, AC-18).
- OD27 corrigé : tous les numéros d'une ligne de portée sont contrôlés.
- OD28 : tests ajoutés par réouverture (98da5fd, regel 5c168b0), avec ceux d'OD24 à OD27 ; `ignoreCase` non testé côté clôture, les chemins venant du disque.

## 2026-12-03 : revue 1 de la tranche 5 (RD14 à RD16)
- RD14 : `closeProblems` est le seul point d'intégration des problèmes d'ADR ; le CLI ne les recalcule que pour choisir la conclusion (calcul pur et bon marché). Remplace l'option retenue à OD24 (calcul à part dans le CLI), qui laissait le paramètre aux seuls tests.
- RD15 : conclusion neutre quand seuls des ADR bloquent (`/atelier:adr` pour un ADR proposé, bilan cité s'il bloque aussi) ; le libellé « avant toute entrée » reste un texte de message, hors `VOCABULARY`.
- RD16 reporté à la tranche 6 : les tests de `parsePorcelainPathsWithSources` se déplacent à l'identique dans `common.test.mjs`.

## 2026-12-03 : tranche 6, commande /atelier:adr et spec-critic en mode ADR
- Tests : trois attentes de TEC-15 qui comparent tous les numéros de `review-ids` complétées par `AB` et `AD`, par réouverture (1f936f3, accord de Didier) ; écarté : rendre `AB` et `AD` hors de `next` (option `--adr`), qui tordait la conception pour éviter le gel.
- `atelier adr accept` et `atelier adr reject` écrivent toujours leurs chemins en JSON : le skill n'ajoute pas d'option `--json`. Écarté : une option `--json`, inutile.
- Les ADR proposés du chantier se lisent dans son dossier `adr/` (racine) : `adr list` ne donne que ceux en vigueur. Après des retouches de l'ADR, le skill relance `adr accept NNNN --check`.
- L'argument de `/atelier:adr` (numéro, choix) fait avertir `atelier agent-settings spec-critic` (« Argument … ignoré ») ; le skill dit de ne pas le répéter. Écarté : ajouter `spec-critic` aux agents qui acceptent un reste, parce que `/atelier:sign` le lance aussi et que c'est hors tranche ; suite au bilan.

## 2026-12-03 : contrôle de surapprentissage de la tranche 6 (OD29 à OD35)
- OD29 corrigé : en mode ADR, le spec-critic ouvre l'ADR remplacé ; une règle perdue sans le dire est bloquante.
- OD30 corrigé : en mode ADR, bloquant = empêche d'accepter l'ADR ; un contenu de chantier reste bloquant (l'ADR accepté est figé).
- OD31 corrigé : sur un « non », le skill commite les retouches de la relecture (ADR, `decisions.md`).
- OD32 corrigé : le numéro et le choix sont ceux des préalables, posés en question si l'argument ne les donne pas.
- OD33 : `nomenclature.md` (tranche 9) et `/atelier:amend` (tranche 7) ajoutés au plan pour les préfixes `AB` et `AD`.
- OD34 écarté : les numéros AB et AD cités dans spec.md et decisions.md comptent, la première relecture d'ADR ne commence donc pas à 1 ; un trou ne coûte rien. À rappeler en tranche 10 (RD21 : rappel écrit sans numéro, qui le consommerait).
- OD35 écarté : un rejet d'ADR inexistant demande l'accord puis échoue avec un message clair.

## 2026-12-03 : revue 1 de la tranche 6 (RD19 à RD21)
- RD19 exception acceptée : l'import de `parsePorcelainPathsWithSources` reste dans stop-hook-adr.test.mjs après le déplacement de RD16 ; à retirer à la prochaine réouverture des tests.
- RD20 : aucun texte du plugin ne cite un chantier d'atelier (EPIC-50) : il sert sur d'autres dépôts. À tenir en tranche 7 pour le critère donné à `/atelier:plan` et au planner.

## 2026-12-03 : revue 1 de la tranche 7 (RD22 à RD28)
- RD27 : `/atelier:sign` dit comment régler une contradiction avec un ADR par un ADR qui le remplace. `/atelier:build` ne dit pas de créer l'ADR d'une décision de portée projet prise par l'implementer : suite au bilan, la revue (RD sur un choix de portée projet non marqué) servant de filet. Écarté : l'ajouter ici, parce que build n'est pas dans le périmètre d'AC-15.
- RD28 : le titre d'un ADR énonce la règle ; la forme « doit / ne doit jamais » vaut pour sa section Décision. Le critère est aligné à l'identique dans plan, le planner et le mode ADR du spec-critic.

## 2026-12-03 : revue 3 de la tranche 7 (RD33 à RD35)
- La renumérotation d'un ADR proposé (numéro en double, nom non reconnu) reste une procédure écrite dans `/atelier:close` (recréation par `atelier adr new`, report du contenu, `git rm` de l'ancien, commit). Suite au bilan : une commande `atelier adr renumber` qui fait tout d'un coup. Écarté ici : l'écrire, parce que la tranche est « TDD : non » et ne touche pas la CLI.

## 2026-12-03 : tranche 8, `docs/adr/` rendu par `adrDir` dans la section Process
- Contexte : la ligne ADR ajoutée à `process.md` nomme `docs/adr/`, comme la ligne des chantiers nomme `docs/work-items/`.
- Écarté : laisser `docs/adr/` en dur dans la section rendue, parce qu'un projet qui déclare un autre `adrDir` recevrait une section fausse que `check-process` exigerait pourtant.
- Conséquence : `renderProcessSection` remplace `docs/adr/` par l'`adrDir` du projet (`/` final ignoré), test ajouté dans `docs-process.test.mjs`. La section Process du `CLAUDE.md` de ce dépôt est désormais la section rendue : `atelier check-process` y passe.

## 2026-12-03 : revue 1 de la tranche 8 (RD37 à RD39)
- RD38 : en tranche 9, `site/reference/templates.md` et `site/reference/commandes.md` disent que la section Process est rendue avec le `workItemsDir`, l'`adrDir` et les conventions du projet.
- RD39 reporté en suite du bilan : `loadConfig` ne normalise pas `workItemsDir` ni `adrDir` (un `/` final désactive la garde des ADR) ; défaut antérieur (FEAT-47), sans cas réel (ADR 0011). En tranche 9, la page de configuration du site écrit ces dossiers « sans `/` final ».

## 2026-12-04 : implémentation de la tranche 9 (site)
- Pas de section « Mise à jour vers 0.19 » dans `site/reference/configuration.md` : AC-17 exige que le site ne cite plus le dossier ni la clé d’avant, et aucun projet réel n’a de migration à faire (ADR 0011). Option écartée : une section de migration sur le modèle de 0.11, qui aurait demandé d’amender AC-17. Validé par Didier.

## 2026-12-04 : revue 1 de la tranche 9 (RD41 à RD44)
- RD42 : la phrase sur les collisions de numéros est corrigée dans le site et dans l'ADR 0014 proposé, encore libre avant son acceptation en tranche 10. Suite au bilan : aucune procédure ne permet de renuméroter un ADR en vigueur en double, qui bloque alors toute clôture (la garde refuse à l'agent de le renommer).

## 2026-12-06 : un ADR en double se règle en recréant l'ADR encore proposé
- Contexte : revue 2 de la tranche 9 (RD45) ; l'ADR 0014 faisait renuméroter un ADR en vigueur, contraire à sa propre règle.
- Écarté : autoriser la renumérotation d'un ADR en vigueur, parce qu'elle contredit « un ADR en vigueur ne doit jamais être modifié ».
- Conséquence : la collision entre deux ADR déjà en vigueur n'a pas de remède outillé ; suite au bilan (avec `atelier adr renumber`, RD33). Les apostrophes de `'<titre>'` dans l'aide de la CLI, relevées à la même revue, vont aussi en suite.

## 2026-12-06 : fusion de main (FEAT-52 compagnon) et revue 3 de la tranche 9
- Contexte : la fusion f3ffcad apporte le mode compagnon (FEAT-52) et ses ADR 0016 à 0018, encore proposés, que sa suite FEAT-52/F4 demande d'adapter au modèle par emplacement.
- Choix de la fusion : `decisionsDir` devient `adrDir` dans le code, les skills, le site et les tests venus de FEAT-52 (`close-spike.test.mjs`, `commit-docs.test.mjs` : le nom de clé seul change, l'intention reste) ; les skills `adr`, `new`, `plan`, `sign` et `close` commitent les ADR par `atelier commit-docs`, qu'exige `architecture-commits.test.mjs` de FEAT-52.
- RB3 : la fusion avait placé 0016 à 0018 à la racine de `docs/adr/`, c'est-à-dire en vigueur sans acceptation. Corrigé : ils reviennent proposés dans `adr/` de FEAT-53 (« Chantiers d'origine : FEAT-52 » gardé, ligne `Statut` et date retirées, `adrDir` dans 0018) et seront acceptés par `/atelier:adr` avec 0014 et 0015. Écarté : les laisser en vigueur, parce que seule l'acceptation de l'utilisateur fait entrer un ADR dans le dossier des ADR.
- RB1, RB2, RD47, RD48 (domaine ADR sans racine d'atelier en compagnon ; `commit-docs` qui échoue sur un ADR jamais commité) : reportés à une nouvelle tranche 10 en TDD, avec un critère compagnon ajouté par amendement (choix de Didier) ; l'ancienne tranche 10 (version, essais, acceptation des ADR) devient la tranche 11, la version restant la dernière tranche.
- RD49 : l'ADR 0014 dit qu'une collision entre deux ADR déjà en vigueur n'a pas de remède outillé.
- Portée : projet, ADR 0016
- Portée : projet, ADR 0017
- Portée : projet, ADR 0018

## 2026-12-07 : implémentation de la tranche 10 (ADR en compagnon)
- Chemins rendus par `atelier adr` : absolus en compagnon (`commit-docs` résout les chemins depuis le dossier courant, le projet), relatifs en projet comme avant. Écarté : des chemins relatifs au compagnon, faux depuis le projet.
- `commit-docs` écarte, après `git add -A`, les chemins connus ni de l'index ni de `HEAD` (source d'un ADR jamais commité puis déplacé) (RD48). Écarté : `git rm --cached` ou `reset` sur ces chemins, inutile : filtrer la liste passée au commit suffit et ne laisse rien d'indexé hors des chemins rendus.
- OB1 : en compagnon, l'état qui évite de re-signaler un ADR figé modifié est un identifiant d'arbre du compagnon, calculé avec un index rangé dans `.atelier/` du projet (`adr-index`). Écarté : l'index du compagnon lui-même, qui écrirait un fichier d'état dans son dépôt.
- OD37 : la CLI `adr` cite des chemins absolus en compagnon ; la fin de tour cite des chemins relatifs et la racine du compagnon. La garde et close-check gardent des chemins relatifs (option la moins chère, choix de Didier).
- OD38 : la trace « acceptée par » / « rejetée par » lit le `user.name` du dépôt du code, comme `signed_by` (choix de Didier). Écarté : celui du compagnon, qui pouvait donner deux noms à la même personne dans un même chantier.
- OD40 : tests rouverts (744f9fa) et refigés (6e78702) pour la seconde retouche d'ADR du compagnon, les chemins de `adr list`, le nom de la trace, le remplacement en compagnon et l'ADR proposé déjà commité.
- OD41 écarté (Didier) : la fin de tour en compagnon calcule l'arbre du compagnon à chaque tour (3 appels git) ; coût négligeable, le calcul paresseux changerait le contrat de `decideStop`.
- OD42 : un numéro en conflit venu d'une autre branche est cité tel quel, suivi de « (autre branche) » ; seuls les chemins de l'arbre courant passent par `shownPath`.
- OD36 corrigé : `adr list` rend en compagnon des chemins absolus (via `shownPath`), en texte et en JSON, comme `new`, `accept` et `reject`.
- OD39 corrigé : `site/projet/compagnon.md` (puce « Les ADR ») et `site/reference/commandes.md` (`adr new`, `list`, `accept`, `reject`, `commit-docs`) décrivent les ADR en compagnon.

## 2026-12-07 : revue 1 de la tranche 10 (RD51 à RD56)
- RD51 reporté en tranche 11 (choix de Didier) : un test où une ligne de portée cite un numéro d'ADR présent seulement chez le client, refusée par close-check en compagnon ; il protège la lecture de `decisions.md` par un chemin absolu (`close.mjs`), qui en compagnon rendait `null` avant cette tranche et en projet échouait depuis un sous-dossier. Ajouté en tranche 11 (TDD : non), sans rouvrir les tests figés.
- RD53 exception acceptée : `adr-companion.test.mjs` réunit les tests compagnon de la garde, de la fin de tour, de close-check et de la section Process ; les déplacer demanderait de rouvrir des tests figés pour du rangement seul.
- RD55 écarté : `isKnownToGit` ne teste pas le statut de ses appels git ; l'échec de `ls-files` juste après un `git add -A` réussi est quasi impossible.

## 2026-12-07 : relecture de l'ADR 0014 (AD2 à AD9)
- AD2 : la numérotation et la citation par numéro sortent de l'ADR 0014 dans l'ADR 0019, parce qu'elles se défont sans le reste (la suite sur les collisions la rouvrira). Écarté : scinder aussi le critère et les règles de forme, qui demandait d'amender AC-18 pour un gain moindre.
- AD3 : un ADR rejeté ou remplacé se reprend par un nouvel ADR sans « Remplace », comme le veulent AC-5 et la garde.
- AD4 : l'ajout de « Remplacée par » par l'acceptation est écrit comme la seule exception à l'immutabilité.
- AD5 : la collision entre deux ADR en vigueur est écrite comme un effet de la règle (aucune sortie prévue, la règle se remplacera), sans décrire `close-check`. Écarté de nouveau : autoriser une réacceptation sous un numéro libre (entrée du 2026-12-06).
- AD6 : un ADR proposé ne quitte `adr/` que par l'acceptation, le rejet ou sa recréation sous un numéro libre.
- AD7 : le constat sur les relecteurs qui ne lisaient pas les ADR est retiré du Contexte. Une règle « une contradiction avec un ADR en vigueur est bloquante en relecture » est une suite possible.
- AD8 : titre de l'ADR 0014 resserré.
- AD9 : l'entrée dans `adr/rejected/` passe par `/atelier:adr`, plus par « la commande d'acceptation ».
- Portée : projet, ADR 0019

## 2026-12-07 : ADR 0014 acceptée par Opack

## 2026-12-08 : relecture de l'ADR 0015 (AD10 à AD13)
- AD10 : seul le dossier des ADR par défaut ne s'appelle jamais `decisions` ; un projet reste libre de son `adrDir`. Écarté : interdire aussi ce chemin dans la configuration, qui refuserait un projet MADR existant.
- AD11 : « en anglais » écrit dans la règle, et l'alternative des noms fixes en français reprise de l'ADR 0010.
- AD12 écarté : la règle des noms invariants et celle de leurs valeurs restent un seul ADR, comme dans l'ADR 0010.
- AD13 : la puce sur la configuration nomme `adr/`, `rejected/` et `superseded/`, en « ne doit jamais ».
- Conséquence précisée (idée de la relecture) : une clé `decisionsDir` est ignorée sans message, le dossier des ADR retombe sur `docs/adr`.

## 2026-12-07 : ADR 0015 acceptée par Opack

## 2026-12-08 : relecture de l'ADR 0016 (AB2 à AB5, AD14 à AD18)
- AB2 : l'ADR 0016 est scindé ; il garde les deux racines et la forme du compagnon, l'ADR 0020 prend le registre, la résolution et le scope utilisateur.
- AB3 : les deux ADR sont réécrits en « doit / ne doit jamais ».
- AB4 : le statu quo d'une seule racine est ajouté aux alternatives des deux ADR.
- AB5 : la règle dit que la garde refuse l'écriture du registre partout où elle tourne ; le manque actuel dans un projet atelier reste la suite FEAT-52/F1, hors ADR.
- AD14 : le registre illisible, jamais lu comme vide, et son coût sont écrits dans l'ADR 0020.
- AD15 : « atelier ne doit jamais écrire dans un fichier versionné du client » devient une règle de l'ADR 0016.
- AD16 : un compagnon sert un seul dépôt du projet (clones, worktrees et forks compris).
- AD17 : retirés de la règle : l'absence de commande de désinscription, les signatures à une racine, les messages du démarrage et des commandes.
- AD18 : la conséquence sur l'ADR 0011 est remplacée par le coût d'un changement de la clé de remote.
- Idées retenues : la racine du code est la racine git ; des remotes vers des compagnons différents sont une erreur ; la divergence entre machines renvoie à l'ADR 0018.
- Portée : projet, ADR 0020
- Relance de la relecture de l'ADR 0016 (AB6, AD20 à AD25) : AB6, le coût d'un changement de clé renvoie à l'ADR 0011 au lieu d'exiger une migration ; AD20, une copie neuve doit être configurée ; AD21, l'alternative « registre illisible lu comme vide » est ajoutée ; AD22, le scope utilisateur passe en conséquence de l'ADR 0016 ; AD23, l'ordre de résolution est écrit en « doit » ; AD24, le fichier de l'ADR 0016 est renommé `0016-depot-compagnon-distinct-du-code.md` ; AD25, la garde protège le registre partout, la configuration du compagnon en usage ou des candidats ; idée retenue : « dépôt du client » défini.

## 2026-12-07 : ADR 0016 acceptée par Opack
- AD19 (relance de la relecture de l'ADR 0016) : le site dit « un compagnon par dépôt du projet » au lieu de « un par mission » (`site/projet/compagnon.md`, `site/reference/glossaire.md`), en tranche 11 (choix de Didier, c51b769).

## 2026-12-08 : relecture de l'ADR 0017 (AB7 à AB10, AD26 à AD28)
- AB7 : l'ADR 0017 ne garde que le sens de `done` ; la neutralité de ce qu'atelier propose au client devient l'ADR 0021 ; les procédures de clôture (lien de PR au bilan, EPIC sans branche, SPIKE sur sa branche) sortent de l'ADR, elles sont dans la skill `close` et sur le site.
- AB8 : l'ADR 0017 est écrit en « doit / ne doit jamais ».
- AB9 : la limite sur la branche d'intégration d'EPIC (contenu de chantier, doublon de FEAT-52/F2) est retirée ; la règle voulue est dans l'ADR 0021.
- AB10 : l'ADR 0017 applique l'ADR 0001 tel quel (arbre courant du compagnon, le disque fait foi), sans « commité » ni changement de lecture.
- AD26 : le statu quo (ADR 0001 lu à la lettre) est nommé.
- AD27 : la dépendance levée sans fusion chez le client est écrite comme un coût.
- AD28 : la clôture est définie par ses contrôles et le verdict, sans liste qui oublierait le SPIKE sans TDD.
- Portée : projet, ADR 0021
- Relance de la relecture de l'ADR 0017 (AB11, AD29) : AB11, l'exception de l'ADR 0021 couvre ce que portent `branchFormat` et `commitFormat` déclarés pour le client, y compris un identifiant que l'utilisateur a choisi d'y garder (`/atelier:init` §C3) ; écarté : interdire l'identifiant dans les conventions d'un compagnon, qui retirerait un choix offert à l'utilisateur. AD29 reporté en suite du bilan : en compagnon, le trailer `Atelier-Bypass:` du débrayage cite atelier dans les commits du client (`lib/cli/write-guard.mjs`, skills `off` et `close`), contraire à l'ADR 0021 ; pas de trailer ou un trailer neutre, à trancher dans ce chantier-là.

## 2026-12-08 : ADR 0017 acceptée par Opack

## 2026-12-08 : relecture de l'ADR 0018 (AB12 à AB15, AD30, AD31)
- AB12 : l'ADR 0018 ne garde que la synchronisation du compagnon (push qui ne bloque jamais, jamais de pull), que cite l'ADR 0016 ; le format du sujet devient l'ADR 0022 ; le fichier est renommé `0018-le-compagnon-se-synchronise-par-un-push-qui-ne-bloque-jamais.md`.
- AB13 : retirés des ADR : la signature de `commit-docs`, le choix du remote, le délai, le code de sortie, `BatchMode`, `index.lock`, `reviewed_companion_commit` et la phrase fausse sur `check-commits` (tous décrits sur le site, sauf cette dernière) ; le point « Revue » est l'ADR 0007 appliqué tel quel.
- AB14 : les ADR 0018 et 0022 sont écrits en « doit / ne doit jamais ».
- AB15 : le statu quo « ne jamais pousser » est écarté, avec la raison du push (copie hors de la machine, réservation de l'identifiant) ; le statu quo « `commitFormat` partout » est nommé dans l'ADR 0022.
- AD30 : le refus du pull se justifie par les conflits que l'agent résoudrait seul, et le coût d'un remote qui a avancé est écrit.
- AD31 : « une seule commande commite les documents » n'est pas un ADR (gardée par `test/architecture-commits.test.mjs`, application de l'ADR 0002) ; elle devient une ligne des Conventions de `CLAUDE.md`.
- Idées retenues : titre qui dit la règle ; conséquence « pas de ticket du client dans l'historique du compagnon » dans l'ADR 0022 ; « dans un projet, la commande ne pousse pas » quitte l'ADR.
- Portée : projet, ADR 0022
- Relance de la relecture de l'ADR 0018 (AD32) : la réservation de l'identifiant par le push ne vaut que pour une copie qui récupère le remote ; idée retenue : le push suit les commits de documents faits par atelier.

## 2026-12-08 : ADR 0018 acceptée par Opack

## 2026-12-08 : relecture des ADR 0019 à 0022 (AD33 à AD35)
- AD33 : l'ADR 0021 couvre le contenu du code poussé chez le client (noms de tests, commentaires), avec le coût « le lien d'un test à son critère ne vit pas dans le code du client ». Écarté : garder les étiquettes `[<ID> AC-x]` comme exception nommée. Suite au bilan : en compagnon, les skills `write-tests`, `build` et l'agent `implementer` imposent `[<ID> AC-x]` dans les noms de tests, contraire à l'ADR 0021.
- AD34 : la conséquence de l'ADR 0021 sur la branche d'intégration d'EPIC reprend l'exception des conventions déclarées.
- AD35 : l'ADR 0019 donne la raison de la citation par numéro (le chemin change avec l'état).
- Idées retenues : dans l'ADR 0020, seul un remote qui a une clé est concerné par un registre illisible ; dans l'ADR 0019, une branche supprimée sans fusion libère ses numéros.

## 2026-12-08 : ADR 0019 acceptée par Opack

## 2026-12-08 : ADR 0020 acceptée par Opack

## 2026-12-08 : ADR 0021 acceptée par Opack

## 2026-12-08 : ADR 0022 acceptée par Opack
- Site aligné sur l'ADR 0021 (`site/projet/compagnon.md`, neutralité chez le client).

## 2026-12-08 : revue 1 de la tranche 11 (RB4, RB5, RD58 à RD61)
- RB4 : `main` était déjà en 0.21.0 (TEC-72) ; `main` est fusionnée dans la branche (96dc54f) et la version passe en 0.22.0. La version 0.21.0 du plan est dépassée.
- RD59 reporté en suite du bilan : `today()` (`lib/cli/common.mjs`) donne la date UTC, pas la date locale (ADR 0015 et 0016 datés du 2026-12-07, acceptés le 8 à Paris) ; fonction partagée hors du domaine ADR.
- RD61 : essai d'AC-14 tenu par les relectures réelles de cette tranche : AB5 (manque du code écrit comme règle dans l'ADR 0016) et AB9 (contenu de chantier dans l'ADR 0017), signalés bloquants par le spec-critic en mode ADR, avec le plugin de la branche. L'essai d'AC-15 reste à mener par Didier dans une session `claude --plugin-dir ./plugins/atelier` avant la revue du chantier.
- Suite au bilan : la spec signée d'EPIC-73 (venue de `main` à la fusion) cite `decisionsDir` dans son AC-11, clé remplacée par `adrDir` (ADR 0015) ; à amender dans EPIC-73.
- RD58 : les tests vivent dans `commit-docs-moved.test.mjs`, car `commit-docs.test.mjs` aurait dépassé 400 lignes ; écarté : déplacer des tests existants.

## 2026-12-08 : revue 2 de la tranche 11 (RD62, RD63)
- RD62 : la suite EPIC-73 est élargie : sa spec signée (venue de main) cite `decisionsDir` (AC-11), l'ADR 0018 pour le format des commits de documents en compagnon (devenu l'ADR 0022), et prévoit un ADR qui « précise » l'ADR 0001, ce que l'ADR 0014 interdit (un remplacement réénonce la règle). Ses enfants partent de main, où les ADR sont encore dans `docs/decisions` : ils doivent attendre la fusion de FEAT-53 et créer leurs ADR par `atelier adr new`, sinon un numéro en double (0019 et suivants) n'apparaît qu'à la fusion.
- RD63 : `commit-docs-moved.test.mjs` importe `GIT_ENV` de `helpers-companion.mjs` et ne porte plus l'étiquette AC-20.
- Suite possible : l'expression qui détecte un report vers une tranche dans `review.md` lit toute parenthèse finissant par « tranche N » (cellule de RD39, reformulée).

## 2026-12-08 : revue 1 du chantier : essai d'AC-15 (RB6) et retouches (RD64 à RD69)
- RB6, essai d'AC-15 : mené dans une session dont le plugin actif est celui de la branche (skills et agents de `./plugins/atelier`, commit 2701f05), sur un clone jetable hors du dépôt. Démonstration FEAT-99 « une dépendance compte comme close dès que sa spec est `done` sur `origin/main` », contraire à l'ADR 0001, avec un code qui l'applique (commit de démonstration 9166606, clone supprimé ensuite). Le spec-critic (opus, high) a rendu **SB1 « La spec contredit l'ADR 0001 sans le remplacer »**, bloquant, avec ADR de remplacement ou option moins chère ; le reviewer (opus, high) a rendu **RB1 « Dépendance jugée close sur origin/main, contre l'ADR 0001 »**, bloquant, avec les mêmes deux voies. AC-15 est observé. Écart à la lettre d'AC-15 : session non relancée par `claude --plugin-dir`, le plugin de la branche étant déjà celui de la session.
- RD66 : la suite RD62 s'étend à EPIC-61 (branche `epic/EPIC-61-conformite-adr`, brouillon) : sa spec reprend TEC-51/F8 avec `decisionsDir` et l'ADR 0010 ; elle doit citer `adrDir` et l'ADR 0015, et ses enfants créer leurs ADR par `atelier adr new` après la fusion de FEAT-53.
- RD67 : les options `spec_critic_model` et `spec_critic_effort` et `site/agent/modes.md` citent `/atelier:adr` (4770169). Écart au plan à noter au bilan : `plan.md` annonçait la version 0.19.0 (0.22.0 livrée, RB4 de la tranche 11) et un test `agent-settings-docs` complété, absent du diff.
- RD68 : `npm ci && npm run build` dans `site/` réussit sur l'état final, sans avertissement.
- RD69 : l'import mort de `stop-hook-adr.test.mjs` est retiré (b4ddb7e), ce que prévoyait l'exception RD19.
- Pour le bilan : les ADR 0019 à 0022 ont été relus ensemble (AD33 à AD35) et acceptés en un seul commit (fd934b0).

## 2026-12-08 : fusion de main après la clôture
- La fusion de `main` (19d08dd) apporte l'ADR 0019 de FEAT-74 (supervision), accepté sur `main` avant notre ADR 0019 (numérotation) : deux ADR en vigueur portaient le même numéro, cas sans remède prévu (suite F7). Décision de Didier : notre ADR devient l'ADR 0023 (renommé par le shell, la garde refusant de toucher un ADR en vigueur), et le renvoi de l'ADR 0014 suit. L'ADR de FEAT-74 passe de `docs/decisions/` à `docs/adr/`, et `site/fondations/supervision.md` le dit.
- Version 0.23.0, 0.22.0 étant prise par FEAT-74 (781b757).
- Conflits résolus en gardant les deux apports : bloc `adr` et bloc `supervision` de `VOCABULARY`, signature qui écrit la supervision et commite les ADR de la relecture, `spec-critic` et `test-reviewer` dans `site/agent/modes.md`, `adrDir` et supervision dans `site/reference/commandes.md`. `npm test` : 1274 tests verts.
