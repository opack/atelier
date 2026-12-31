# Décisions : FEAT-82 Supervision minimal

<!-- Une entrée par décision, au moment où elle est prise. Court et brut : c'est un journal.
Une décision qui s'impose aux chantiers suivants (portée projet) devient un ADR proposé, créé au moment de la décision (pas à la clôture) par la recette de `/atelier:plan` §5 étape 4 (récupération du remote, `atelier adr new <slug> '<titre>'`, commit et push du seul ADR) ; l'entrée porte la ligne `- Portée : projet, ADR NNNN`, et l'utilisateur l'accepte ou le rejette par `/atelier:adr NNNN` avant la clôture.
Une entrée écrite par l'IA sans accord de l'utilisateur, à tout niveau de supervision, porte `(Claude)` après la date : `## AAAA-MM-JJ (Claude) : …` ; une entrée sans ce marqueur porte un accord humain.

## AAAA-MM-JJ : décision en une phrase
- Contexte : ce qui a posé la question
- Écarté : option, parce que raison
- Conséquence : ce que ça implique pour la suite
- Portée : projet, ADR NNNN (seulement si la décision s'impose aux chantiers suivants)
-->

## 2026-12-23 : chantier mené en supervision `light`
- Contexte : le défaut du projet est `full`, mais le plan d'EPIC-68 fait de ce lot la preuve réelle de ses AC-3, AC-5 et AC-6.
- Écarté : `full`, parce que l'AC-3 de l'EPIC demanderait un autre chantier.
- Conséquence : le bilan doit dire qui a validé chaque revue de tranche, et comment l'autopilot s'est conduit.

## 2026-12-23 : un chantier signé `tdd: no` n'inscrit pas ses tranches de code au dossier de décisions
- Contexte : le cadre d'EPIC-68 (§4) inscrit toute tranche « TDD : non » qui modifie du code, sans distinguer qui a écarté le TDD.
- Écarté : l'inscrire toujours, parce que l'utilisateur a lui-même décidé `tdd: no` à la signature : ce n'est pas une décision de l'IA.
- Conséquence : seules les tranches que l'IA sort du TDD dans un chantier `tdd: yes` y figurent ; écart de lecture à rapporter au bilan de l'EPIC.

## 2026-12-23 : les assertions figées modifiées ou retirées sont détectées par la CLI
- Contexte : en `minimal`, l'IA peut modifier une assertion figée ; le dossier doit le montrer.
- Écarté : une mention écrite par l'IA dans la raison de la réouverture, parce qu'un oubli resterait invisible là où la garantie baisse.
- Conséquence : comparaison git entre deux gels ; une reformulation sans effet apparaît aussi au dossier.

## 2026-12-23 : SB1, un chantier signé `tdd: no` inscrit ses tranches de code en une ligne groupée
- Contexte : remplace l'entrée « un chantier signé `tdd: no` n'inscrit pas ses tranches de code au dossier de décisions », qui contredisait l'ADR 0036 et EPIC-68 (§4) ; le TDD par tranche reste d'ailleurs un choix de l'IA en `minimal`.
- Écarté : garder l'exclusion, parce qu'il faudrait remplacer l'ADR 0036 et amender l'EPIC.
- Conséquence : plus d'écart à rapporter au bilan de l'EPIC.

## 2026-12-23 : dossier calculé à la demande, sans fichier (SD13)
- Contexte : question laissée ouverte au cadrage.
- Écarté : un fichier du chantier, parce qu'il doublerait `review.md`, `decisions.md` et git, et pourrait s'en écarter.
- Conséquence : la commande répond à tous les niveaux ; la skill `review` ne présente le dossier qu'en `minimal`.

## 2026-12-23 : relecture de la spec, SB1 à SB3 et SD1 à SD15 retenus
- Contexte : premier passage de `spec-critic` ; l'utilisateur a retenu les 18 points.
- Écarté : ne corriger que les bloquants, parce que SD2, SD5, SD9 et SD10 laisseraient des décisions mal attribuées ou du code non relu.
- Conséquence : chaque point est cité dans la spec là où il change quelque chose ; l'assertion neutralisée par des ajouts (SD15) reste une limite documentée.

## 2026-12-23 : plan en 10 tranches, avec un arrêt avant la tranche 6 jusqu'à la fusion de FEAT-81
- Contexte : FEAT-81 définit la forme des preuves ponctuelles et modifie les mêmes skills, agents, templates et pages du site, mais aucun fichier de `lib/`.
- Écarté : attendre avant toute ligne de code, parce que les tranches 1 à 5 n'ont aucun fichier commun avec lui ; 9 tranches avec un arrêt avant la 4, parce que la comparaison des assertions n'a pas besoin des preuves.
- Conséquence : rien dans la CLI n'impose l'arrêt ; le préalable est écrit au plan, à vérifier avant tout test de la tranche 6.

## 2026-12-23 : tranches 7 à 10 sans TDD
- Contexte : elles ne livrent que des skills, des agents, des templates, le site et la version.
- Écarté : des tests sur ces textes, parce qu'ils figeraient des formulations.
- Conséquence : leurs critères se vérifient par la revue.

## 2026-12-23 : bornes d'une tranche passée lues dans l'historique de `spec.md`
- Contexte : `slice_base` ne donne que le début de la tranche en cours.
- Écarté : un champ d'en-tête écrit par `set-reviewed`, parce qu'il change un format et reste vide pour l'existant ; les commits notés dans `review.md`, parce qu'ils sont saisis par le modèle.
- Conséquence : un commit introuvable (rebase, clone superficiel) sort au dossier en défaut signalé.

## 2026-12-23 : la commande du dossier s'appelle `atelier decisions`
- Contexte : nom laissé au plan (SD13).
- Écarté : rien d'autre n'a été proposé.
- Conséquence : `atelier decisions [--json]`, en lecture seule.

## 2026-12-23 : l'assertion `[FEAT-77 AC-2]` sur `minimal` peut être modifiée
- Contexte : `review-points-validation.test.mjs` affirme qu'un bloquant corrigé en `minimal` revient à l'utilisateur, à l'inverse de l'AC-1.
- Écarté : la garder, parce que l'AC-1 serait impossible.
- Conséquence : accord de l'utilisateur, valable pour cette assertion seule, en tranche 1.

## 2026-12-23 : un ADR dit qui décide du TDD selon la supervision
- Contexte : `minimal` confie à l'IA le TDD de chaque tranche, que l'ADR 0006 réserve à l'humain.
- Écarté : confier aussi à l'IA le `tdd` du chantier, parce que l'utilisateur le signe.
- Conséquence : remplace l'ADR 0006 (AC-16) ; à accepter avant la clôture.
- Portée : projet, ADR 0063

## 2026-12-23 : un ADR remplace l'ADR 0036, qui se contredit
- Contexte : sa table confie à l'IA, en `minimal`, les décisions du relecteur de tests, mais son texte les renvoie à l'utilisateur.
- Écarté : noter ici que la table prévaut, parce que la règle en vigueur resterait fausse et qu'un ADR ne se retouche pas (ADR 0014).
- Conséquence : le nouvel ADR y intègre le dossier de décisions et les preuves ponctuelles ; à accepter après la fusion de FEAT-81, dont il cite l'ADR 0058, et avant la tranche 7.
- Portée : projet, ADR 0064

## 2026-12-23 : les imports retirés avec une preuve figurent au dossier
- Contexte : un fichier dédié à une preuve laisse des lignes d'import non rattachées à son bloc.
- Écarté : les exempter par une liste fermée de formes (recommandé par le planner), parce que c'est une liste par langage à tenir, pour un cas encore jamais rencontré.
- Conséquence : une entrée de plus à presque chaque retrait, regroupée par réouverture ou tranche ; à revoir si le bruit gêne.

## 2026-12-23 : une preuve retirée mais non consignée sera signalée, par un amendement avant la tranche 6
- Contexte : une preuve ajoutée au plan sans entrée `(Claude)` cacherait le retrait d'une assertion.
- Écarté : documenter seulement la limite, parce que le trou est là où la garantie baisse ; amender tout de suite, parce que le format de FEAT-81 n'est pas définitif.
- Conséquence : AC-5 est à amender à l'arrêt, avant tout test de la tranche 6.

## 2026-12-23 : la section `## Preuves ponctuelles` des templates de spec revient à FEAT-81
- Contexte : la CLI lira cette section dans une spec sans plan, mais `spec-ref.md` et `spec-tec.md` n'en ont pas.
- Écarté : l'ajouter ici d'emblée, parce que FEAT-81 est ouvert et modifie déjà ces deux fichiers.
- Conséquence : l'utilisateur le transmet à FEAT-81 ; à vérifier à l'arrêt ; si elle manque, l'ajouter en tranche 7.

## 2026-12-23 : relevé de l'autopilot à l'étape du plan (AC-17)
- Contexte : `/atelier:autopilot` lancé dans une session cloud, en `light`.
- Écarté : rien, c'est un constat.
- Conséquence : mode `direct`, `CLAUDE_CODE_MAX_SUBAGENT_SPAWN_DEPTH` à 1 (seuil 2) ; le plan a été mené dans la session, avec un arrêt pour amender la spec puis une reprise.

## 2026-12-23 : deux titres de tests `[FEAT-77 AC-2]` renommés, et `waiting` vide exigé à la revue du chantier
- Contexte : les titres disaient « en minimal, comme en light » ; l'AC-3 ne parle que de `validation`.
- Écarté : garder les titres, parce qu'ils seraient faux ; retirer l'exigence sur `waiting`, parce que des points déjà traités pourraient rester en attente sans qu'un test le voie.
- Conséquence : aucune assertion de ces deux tests ne change par ce renommage ; la règle d'attente de `minimal` vaut pour toutes les portées.

## 2026-12-23 (Claude) : tranche 1, ce qui compte comme traité en `minimal`
- Contexte : choix d'`implementer` ; l'AC-1 parle d'un « traitement reconnu » sans dire par quelle règle.
- Écarté : une liste de mots propre à la validation, parce qu'elle doublerait celle des contrôles de `review.md` (`isTreatment`) ; faire attendre un `requalifié` dont la cible n'est reprise nulle part, parce que l'AC-2 ne le liste pas et que `reviewPointProblems` le signale déjà.
- Conséquence : un point sans traitement d'une tranche antérieure, hors report, n'attend pas dans la revue en cours, comme en `light`.

## 2026-12-23 : RD3, l'ordre des mots d'un report se fixe dans la skill `review`
- Contexte : la CLI lit la première « tranche N » de la parenthèse ; un motif placé avant peut fausser ou cacher un report écrit par l'IA.
- Écarté : durcir la lecture dans la CLI, parce que ce serait plus lourd qu'un cas aussi rare, dans une règle partagée avec la clôture ; ne rien faire, parce qu'un report pourrait passer inaperçu.
- Conséquence : la tranche 9 écrit la forme `reporté (Claude, tranche N, pourquoi)` ; rien ne l'impose dans le code.

## 2026-12-23 : tranche 2, ce que les tests d'`atelier decisions` fixent
- Contexte : la spec ne dit ni la forme du `--json`, ni le texte de la raison d'une entrée du journal, ni le sort d'un `RB` ou `RD` au traitement inconnu ou d'un `RD` requalifié en bloquant.
- Retenu : `{ entries: [{ category, reference, reason, commit, problems }], unmarkedCount }` ; la raison contient au moins le motif de la ligne « Écarté » ; un traitement inconnu figure au dossier avec son défaut.
- Écarté : imposer le texte exact de la raison, parce que trop rigide ; omettre le traitement inconnu, parce que la spec dit « jamais omise » ; fixer le sort d'un `RD` requalifié en bloquant, parce que le bloquant est suivi de toute façon.
- Conséquence : une entrée du journal sans ligne « Écarté » n'est couverte par aucun test.

## 2026-12-23 : tranche 2, le dossier montre aussi ce qui est mal écrit
- Contexte : décisions de `test-reviewer` ; la spec dit « jamais omise » sans citer ces cas.
- Retenu : une ligne de `review.md` sans traitement, ou dont le point n'a pas d'identifiant lisible, figure avec son défaut (référence : l'identifiant, sinon le texte brut de la cellule), même traitée `corrigé` quand elle n'a pas d'identifiant (sa dernière occurrence ne se suit pas ; non testé) ; tout titre de `decisions.md` qui contient `(Claude)` figure en quatrième catégorie, avec un défaut s'il n'a pas la forme `## date (Claude) : titre` ; tout titre `## ` sans marqueur est compté, quel que soit son séparateur.
- Écarté : laisser les lignes mal formées aux seuls contrôles de `review.md`, parce que le dossier pourrait se dire vide ; ne rien fixer pour les titres, parce qu'une décision de l'IA pourrait passer pour un accord humain.

## 2026-12-23 : tranche 2, lecture des documents par `atelier decisions`
- Contexte : choix d'`implementer` que ni la spec ni les tests ne fixent en entier.
- Retenu : le marqueur d'un traitement est `Claude` en tête de parenthèse, suivi de `,`, `;`, `:` ou `)` ; la raison d'une entrée du journal est tout son corps ; un `(Claude)` cité en code en ligne n'est pas un marqueur ; une spec sans `signed_at` est refusée comme non signée ; un titre de tableau proche, un point hors tableau et un commentaire ou bloc de code non refermé figurent avec leur défaut, parce qu'ils cacheraient des points (seul le bloc de code n'est pas testé).
- Écarté : exempter `requalifié` du défaut « non marqué Claude », parce que l'AC-5 ne prévoit pas cette exception ; dater une entrée par la date du commit, parce qu'ambiguë après un rebase (ordre topologique retenu) ; `-c blame.ignoreRevsFile=`, parce que git 2.43 échoue si le fichier réglé est absent (`--no-ignore-revs-file` retenu).
- Conséquence : une entrée dont le marqueur n'est que dans le corps figure au dossier et reste comptée parmi les entrées sans marqueur.

## 2026-12-23 : tranche 2, points du contrôle de surapprentissage
- OD1 : corrigé, une ligne d'`OB` de forme proche décide et sort avec son défaut, même après une ligne `corrigé`.
- OD2 : corrigé, un titre `(Claude, …)` porte le marqueur et sort avec un défaut de forme.
- OD3 : test ajouté pour le titre de tableau proche, le point hors tableau et le commentaire non refermé.
- Écarté : n'accepter le mot de traitement que juste après les identifiants, parce qu'une forme mal écrite passerait sans signalement ; une puce de prose qui commence par `OBn` et contient un tel mot est donc signalée.
- OD4 : exception acceptée (utilisateur, limite documentée au plan) : une ligne seulement supprimée d'une entrée ne change pas le commit cité.
- OD5 : exception acceptée (utilisateur, aucun titre du dépôt concerné et erreur visible) : un titre qui cite le marqueur en code en ligne figure au dossier.

## 2026-12-23 : RB1, retirer du code au lieu d'ajouter des termes
- Contexte : deux mots français en dur dans la lecture du dossier (« et » entre deux `OB`, initiale de « Bloquant »), contre l'ADR 0009. Dans le dépôt, aucun `OB` n'est écrit avec « et » et les 1 338 titres de tableau de `review.md` sont exacts.
- Retenu : seule la virgule sépare deux `OB` en tête d'une puce ; un titre de tableau mal écrit est toujours signalé parmi les bloquants, sans deviner lequel il visait.
- Écarté : ajouter « et » à `VOCABULARY` ou accepter tout mot court, parce que ce serait du code pour un cas jamais vu.
- Conséquence : l'assertion figée sur deux `OB` joints par « et » est retirée avec l'accord de l'utilisateur ; une telle ligne ne donne une entrée qu'au premier, avec son texte entier, si le second a déjà une ligne `corrigé`.

## 2026-12-23 : tranches sans TDD au dossier, trois choix des tests de la tranche 3
- Contexte : l'AC-5 et l'AC-7 ne disent pas ce que vaut un début de tranche sorti de l'historique mais encore présent dans le dépôt local (D1), si un chantier `tdd: no` à tranche unique figure (D2, 13 chantiers du dépôt sont dans ce cas, sans plan), ni quel commit citer pour une tranche retirée du plan (D3).
- Retenu :
  - D1 : une borne de tranche qui n'est plus un ancêtre de `HEAD` est introuvable, comme un commit absent du dépôt ; même règle que `set-reviewed`, même dossier sur toute machine.
  - D2 : un chantier `tdd: no` à tranche unique figure dès qu'il modifie du code, sur la ligne « TDD écarté à la signature ».
  - D3 : une tranche retirée du plan ne cite aucun commit et porte le défaut « retirée du plan ».
- Écarté : accepter une borne tant que git la garde (résultat propre à la machine, code d'une autre tranche attribué sans alerte) ; laisser les chantiers à tranche unique hors du dossier ; chercher le commit qui a retiré la ligne (une recherche git de plus pour un cas rare).
- Conséquence : après un rebase, une tranche sans TDD qui n'a modifié que de la documentation peut figurer, avec son défaut.

## 2026-12-23 : tranche 3, bornes et contenu des tranches sans TDD
- `sliceTddReasons` va dans `decisions-slices.mjs`, pas dans `slices.mjs` (écart au plan) ; écarté : `slices.mjs`, parce que seul le dossier s'en sert.
- La tranche 1 commence à la base commune avec la branche de base du chantier, comme pour `set-reviewed` ; écarté : le commit de signature, parce qu'en compagnon il n'est pas dans le dépôt du code. Limite à documenter : si la branche a été fusionnée dans la branche par défaut après la tranche 1, cette tranche peut manquer au dossier sans signalement.
- La ligne groupée suit le `tdd` actuel de l'en-tête ; écarté : relire celui du commit de signature, parce que seul un changement fait ensuite par l'utilisateur les distingue.
- Un SPIKE sans TDD qui modifie du code figure sur la ligne groupée ; écarté : l'exclure, parce que la spec ne prévoit pas d'exception.
- OD6 : exception acceptée (l'utilisateur : un dossier de chantier renommé perd ses tranches passées, cas vu une fois, sur TEC-39, lors d'une migration unique ; limite à documenter sur le site en tranche 10). Écarté : suivre les renommages dans l'historique, parce que ce serait du code pour un cas improbable.

## 2026-12-23 : assertions perdues, trois choix des tests de la tranche 4
- Contexte : l'AC-6 ne dit pas si un test antérieur au chantier est figé quand aucune tranche en TDD ne précède (D1 : 4 des 9 chantiers `tdd: no` relevés ont perdu des lignes de test), quel commit citer pour « revue du chantier » (D2), ni si une réouverture faite pendant cette revue sort deux fois (D3, après une dernière tranche sans TDD).
- Retenu :
  - D1 : dans une tranche sans TDD, tout test présent au début de la tranche compte, même sans gel antérieur et dans un chantier `tdd: no` ; l'entrée se nomme `tranche N`. Son commit est celui de la ligne du plan, ou celui de la signature dans un chantier `tdd: no`.
  - D2 : l'entrée « revue du chantier » ne cite aucun commit, sans le défaut « pas encore commitée ».
  - D3 : une ligne perdue par une réouverture faite pendant la revue du chantier sort une seule fois, sous la réouverture, qui porte la raison et le commit.
  - D3, précision : toute réouverture se compare depuis son « gel quitté », même quand il vaut le début de la revue du chantier. Une ligne perdue plus tôt dans cette revue est donc citée sous la réouverture, avec son fichier ; « revue du chantier » ne sort que si aucune réouverture n'a eu lieu pendant cette revue.
- Écarté : ne compter les tests qu'après un premier gel, parce qu'un retrait massif n'aurait pour trace que « TDD écarté à la signature » ; le dernier commit qui a touché le fichier, ambigu avec plusieurs fichiers ; deux entrées, dont une sans raison ni commit ; comparer depuis le commit de l'amendement, parce qu'en compagnon il n'est pas dans le dépôt du code.
- Conséquence : un chantier sans TDD dont le but est de retirer des tests a une entrée de plus au dossier.

## 2026-12-23 (Claude) : tranche 4, contenu des entrées d'assertions perdues
- Un fichier de test binaire ajouté (capture sous un dossier de tests) ne figure pas ; écarté : reprendre telle quelle la liste du gel, qui cite tout binaire, parce que l'AC-6 dit qu'un ajout ne figure pas.
- La lecture des réouvertures va dans un module nouveau, `decisions-frozen-tests.mjs` (écart au plan) ; écarté : `decisions-slices.mjs`, parce qu'une réouverture n'est pas une tranche.
- Une réouverture est faite pendant la revue du chantier quand son gel quitté est le début de cette revue ou un commit postérieur ; écarté : dater chaque amendement dans l'historique de la spec, plus lourd.
- La raison d'une réouverture est la ligne d'amendement entière, suivie des fichiers ; écarté : en extraire le motif, fragile sur une ligne écrite à la main.
- Le défaut d'une tranche au plan (raison absente, tranche retirée) est répété sur son entrée d'assertions perdues ; écarté : ne le dire qu'en troisième catégorie.
- Début de la revue du chantier introuvable : pas d'entrée « revue du chantier », parce que la dernière tranche sans TDD sort déjà avec ce défaut.
- OD7 : corrigé (le début de la tranche 1 se calcule depuis la fin de la tranche ; depuis `HEAD`, il avançait quand la branche par défaut était fusionnée dans une tranche suivante).
- OD8 : test ajouté (réouverture d'une tranche passée, puis ligne perdue pendant la revue du chantier).
- OD9 : test ajouté pour le marqueur cité dans la raison ; pas de test pour un binaire ajouté, aucun cas dans le dépôt.

## 2026-12-23 : tranche 5, cinq choix des tests
Contexte : la spec ne dit rien de ces cinq cas, relevés en écrivant les tests ; l'utilisateur a retenu les cinq recommandations.
- D1, « Contestation de tranche N » quand la tranche figure en catégories 2 et 3 : les deux entrées sont annotées, le texte du point dit laquelle est visée. Écarté : deux références distinctes, parce qu'il faudrait modifier des assertions figées de la tranche 4 ; ne rien fixer.
- D2, contestation dont la référence ne correspond à aucune entrée : rien n'est signalé, le point reste dans `review.md`. Écarté : un défaut au dossier, parce que la référence est recopiée de la commande et que l'erreur est peu probable.
- D3, signature antérieure à la limite d'un clone superficiel : toutes les entrées sans marqueur sont comptées, et la dernière ligne le dit. Le cas est réel (FEAT-82 a 69 commits depuis sa signature). Écarté : « nombre inconnu », moins utile ; ne rien faire, parce qu'un chiffre trop bas passerait pour vrai.
- D4, tranche finie avant la limite que le plan dit « TDD : oui » : le plan est cru. Écarté : lire aussi les amendements, pour un cas vu une fois ; montrer toutes les tranches anciennes, trop de bruit. Conséquence : une tranche sortie du TDD sans correction du plan manque au dossier dans ce clone, limite à documenter (tranche 10).
- D5, forme en JSON : `contestedBy`, liste des points, vide sinon, hors de `problems`. Écarté : un seul identifiant, qui cacherait une seconde contestation ; un texte dans `problems`, qui en ferait un défaut de lecture.

## 2026-12-23 (Claude) : tranche 5, `signatureInHistory` au JSON
Contexte : en clone superficiel, `unmarkedCount` compte toutes les entrées sans marqueur quand la signature est antérieure à la limite (D3).
- Un booléen `signatureInHistory` accompagne `unmarkedCount`. Écarté : le compte seul, parce qu'un lecteur du JSON le prendrait pour un compte depuis la signature.

## 2026-12-23 : tranche 5, entrée contestée dont la perte est corrigée
Contexte : une perte d'assertion calculée jusqu'à `HEAD` (« revue du chantier », tranche unique sans TDD, réouverture pas encore regelée) disparaît quand la correction rétablit l'assertion, alors que le §2 de la spec garde au dossier une entrée contestée.
- D6 : écart accepté par l'utilisateur. L'entrée quitte le dossier, puisqu'il n'y a plus rien à valider ; le point `RD` et sa correction restent dans `review.md`. Écarté : recréer l'entrée depuis la contestation, parce qu'il faudrait du code pour un cas étroit et revenir sur D2.
Conséquence : limite à documenter (tranche 10).

## 2026-12-23 (Claude) : tranche 5, clone superficiel, contestation et durée
Contexte : choix d'implémentation que la spec et le plan laissent ouverts.
- La limite du clone se lit dans le fichier `shallow` de git, en un appel. Écarté : le marqueur `boundary` de `git blame`, parce qu'il marque aussi le premier commit d'un dépôt complet.
- Les tranches antérieures à l'historique ne sont ajoutées que si la signature est hors de l'historique. Écarté : les ajouter dans tout clone superficiel, parce qu'avec la signature présente l'historique du chantier est complet ; OD6 reste inchangé.
- Le titre d'une contestation se compare depuis la référence connue. Écarté : le découper au « : », parce qu'une référence peut en contenir.
- Limite non traitée : quand le clone s'arrête pendant la revue du chantier, les lignes de test perdues pendant cette revue ne sont pas comparées et rien ne le signale. Écarté : du code pour ce cas, qui demande une revue plus longue que l'historique du clone. À documenter (tranche 10).
- Mesure des 5 s : 0,56 s sur un chantier fabriqué de 11 tranches et 121 entrées, 0,59 s sur FEAT-82 ; Linux, 4 cœurs. Windows n'est pas mesuré.

## 2026-12-23 : tranche 5, points du contrôle du surapprentissage
Contexte : comparaison du dossier complet et de clones superficiels sur 36 chantiers du dépôt. L'utilisateur a retenu les trois recommandations.
- OB10 : corrigé par un avertissement en tête du dossier dans tout clone superficiel, projet ou compagnon, avec `git fetch --unshallow`. Sans la base commune d'une fusion de la branche par défaut, git attribue au chantier des changements venus d'elle (18 chantiers sur 36 à 50 commits). Écarté : un défaut par entrée douteuse, parce qu'il double le code et que le dossier reste faux ; ne rien faire.
- OD10 : reporté à la CI Windows de la PR, avant la fusion : y mesurer la durée de la commande, n'optimiser qu'au-delà de 5 s. Écarté : réduire tout de suite les appels git, sans preuve que ce soit utile.
- Commit de la tranche validé d'avance, si la suite complète passe et que le contrôle ne lève aucun point pour l'utilisateur.
Conséquence : la skill `review` (tranche 9) lance `git fetch --unshallow` avant de présenter le dossier quand le clone est superficiel, et prend la référence d'une contestation dans le JSON, sans le commit affiché entre parenthèses.

## 2026-12-23 : fusion de `main` avant la tranche 6
Contexte : `main` contient FEAT-81 (`done`) et TEC-101, qui change le calcul des reports échus dans `review-points-validation.mjs`, où FEAT-82 a ajouté la règle `minimal`. La garde d'écriture refuse la résolution du conflit, la tranche 6 étant en « tests d'abord ».
- L'utilisateur a autorisé la résolution malgré la garde, dans ce seul fichier : la règle `minimal` est gardée et lit les reports par `postponedPoints` (TEC-101). Écarté : fusionner après le gel des tests de la tranche 6, qui seraient écrits sur des utilitaires dépassés ; ne pas fusionner.
Conséquence : comme sur `main`, la revue du chantier reprend tous les reports à une tranche, sans limite de numéro.

## 2026-12-23 : le défaut d'une preuve ponctuelle vise l'entrée marquée manquante, pas son retrait (AC-5)
- Contexte : `/atelier:build` écrit une trace sans marqueur avant chaque retrait ; « aucune entrée ne cite la preuve » ne serait presque jamais vrai. Une preuve écrite puis retirée dans la même tranche sans TDD aurait demandé de chercher dans l'historique git.
- Écarté : garder le premier texte, couvert par la seule consigne de la tranche 8 ; n'exiger `(Claude)` qu'en `minimal`, parce que la commande répond de la même façon à tous les niveaux.
- Conséquence : en `full` et `light`, une preuve validée par l'utilisateur sort aussi avec « non marqué Claude : décision de l'utilisateur ou marqueur oublié ».

## 2026-12-23 : tests des preuves ponctuelles, quatre points de relecture
- L'exemple en commentaire du template de plan entre dans les plans de test : il ne doit jamais être lu comme une preuve. Écarté : ne rien faire, parce que beaucoup de plans gardent ces commentaires.
- Une preuve d'une ligne collée à un test d'une ligne entre dans les refus d'exemption. Écarté : s'en remettre à la relecture du code.
- « Non rattaché » et la preuve ne sont cités que pour les lignes perdues dans le fichier de la preuve ; une fixture retirée d'un autre fichier sort sous le nom de ce fichier. Écarté : citer la preuve partout, au risque de la citer pour une perte sans rapport.
- Une puce sans `fichier › nom` n'est pas signalée comme telle : retirée d'un test figé, ses lignes figurent déjà en deuxième catégorie. Écarté : une entrée de plus pour un cas peu probable. Conséquence : limite à documenter (tranche 10).

## 2026-12-23 : tranche 6, points de surapprentissage et limites des preuves ponctuelles
- OD11 : corrigé. Un test voisin annoté sur sa propre ligne (C#, Java, Rust) disparaissait du dossier avec la preuve.
- OD12 : test ajouté. Une preuve affaiblie en passant dans un autre fichier figure au dossier ; un cas C# courant est ajouté aussi.
- OD13 : écarté du code, limite à documenter. Un commentaire collé au-dessus d'une preuve sort comme « non rattaché ». Écarté : l'exempter, ce qui complique la partie la plus sensible.
- OD14 : écarté du code, limite à documenter et consigne pour la skill `plan` (tranche 7). Une preuve nomme un test, pas un groupe : un `describe` nommé est exempté en entier. Écarté : une liste de mots par outil de test.
- OD15 : écarté du code, limite à documenter. En C#, un voisin annoté sur sa ligne, corps à la ligne suivante, collé à la preuve et retiré avec elle, est pris pour elle ; de même en Kotlin compact. Écarté : rouvrir les tests pour un cas rare.
- Preuve renommée et affaiblie dans le même changement : prise pour retirée, limite à documenter. Écarté : deviner les renommages.

## 2026-12-23 (Claude) : tranche 6, choix de lecture des preuves
- Le nom d'une preuve compte s'il est une chaîne entière derrière un appel, ou le nom d'une fonction déclarée. Écarté : toute occurrence, qui exempterait une assertion citant le nom.
- « Disparu à la fin » se vérifie dans tous les fichiers de test changés entre les deux bornes. Écarté : le seul fichier d'origine.
- Une preuve n'est citée que par une entrée dont le titre porte `(Claude)`, en code en ligne `fichier › nom`. Écarté : le texte libre, où un début de nom suffirait.
- Un commentaire HTML ou un bloc de code non refermé dans le document qui porte les preuves sort en première catégorie, comme pour `review.md` et `decisions.md`.
- Mesure : la commande répond en moins d'une seconde sur ce chantier (Linux) ; Windows reste à mesurer dans la CI de la PR.

## 2026-12-24 : retouches des ADR 0063 et 0064 avant leur acceptation
- ADR 0063 : règle de la tranche unique déplacée (AD1), alternative et conséquence complétées (AD2), l'utilisateur peut toujours changer le TDD d'une tranche (AD3), exception du SPIKE (AD4), refus de `set-tdd no` pour des tests rouverts (AD5), trace de `set-tdd` distinguée d'un amendement (AD6), raison limitée aux chantiers `tdd: yes` (AD7), formulations (AD8).
- ADR 0064 : arrêts de `minimal` rétablis (AB10), seul le retrait d'une preuve est exempté (AB11), le dossier contient ce que la table dit inscrit (AB12), preuve ajoutée en cours de route (AD10), revue d'un chantier à tranche unique (AD11), principe complété pour `minimal` (AD12), limite de la relecture humaine en `full` (AD13), raison de la ligne SPIKE (AD14), titre (AD16).
- AB12 : quand l'IA tranche entre plusieurs options puis corrige, elle écrit une entrée au journal. Écarté : ne le laisser que dans `review.md`, où l'utilisateur ne le verrait pas au dossier.
- Écartés : deux ADR pour le TDD (AD9), une précision sur la preuve nommée dans une spec sans plan (AD15).
- Conséquence : les skills des tranches 7 à 9 portent ces règles (`plan.md`).

## 2026-12-24 : ADR 0063 acceptée par Claude
- « Claude » est le nom git de la session cloud : l'accord vient de l'utilisateur, le 2026-12-24.

## 2026-12-24 : ADR 0064 acceptée par Claude
- « Claude » est le nom git de la session cloud : l'accord vient de l'utilisateur, le 2026-12-24.

## 2026-12-24 (Claude) : tranche 7, choix de rédaction des skills `plan` et `write-tests`
- En `minimal`, une décision prise à la place de l'utilisateur est inscrite même si elle ne change rien. Écarté : n'inscrire que celles qui changent quelque chose, car la table de l'ADR 0064 inscrit aussi « écarté ».
- Ajouter un test, ou le reformuler sans changer ses assertions, ne demande pas d'entrée. Écarté : tout inscrire, ce que la table ne demande pas.
- Sans plan, une preuve ponctuelle que rien ne nomme passe par un amendement, à tous les niveaux. Écarté : laisser l'IA modifier la spec signée.
- `decisions.md` part avec le commit du gel, sinon le dossier signalerait l'entrée « pas encore commitée ». Écarté : un commit par entrée.
- Une réouverture décidée par l'utilisateur reste sans `--ai`, même en `minimal`. Écarté : `--ai` partout, qui attribuerait sa décision à l'IA.
- Le planner donne la raison d'une tranche sans TDD à tous les niveaux ; le plan ne l'exige qu'en `minimal`.
- Une décision de l'IA transmise à `test-writer` reprend les identifiants `U1`, `U2`. Écarté : une seconde série, que rien ne lit.
- La section « Preuves ponctuelles » n'est ajoutée qu'aux templates REF et TEC, comme prévu au plan. Écarté : FEAT et FIX, où une preuve sans plan est rare.

## 2026-12-24 (Claude) : tranche 8, choix de rédaction de la skill `build`
- Chaque point `OB` a sa ligne dans le journal à tous les niveaux, avec `Claude` seulement si l'IA a tranché. Écarté : la réserver à `minimal`, car la commande répond à tous les niveaux et signalerait un `OB` sans traitement lisible.
- En `minimal`, le journal est commité avant la fin de l'étape, hors du commit de code. Écarté : ne rien dire, l'entrée sortirait « pas encore commitée ».
- La trace de retrait d'une preuve complète l'entrée `(Claude)` qui la nomme ; sans une telle entrée, elle reste sans marqueur. Écarté : marquer `(Claude)` une preuve que l'utilisateur a signée.
- Une décision de l'IA se donne à tout agent comme « décision de Claude (supervision minimale) ». Écarté : un second libellé pour `implementer`.
- Limite, à documenter : un `OB` reporté à une tranche dans le journal n'est rappelé par aucune commande.

## 2026-12-24 : rouvrir un test depuis une tranche sans TDD (RD12)
- Dans une tranche numérotée, `atelier set-tdd yes`, puis `/atelier:write-tests` ; à la revue du chantier, `/atelier:write-tests` directement. La CLI l'acceptait déjà, aucune skill ne le disait. Choix de l'utilisateur.
- Écarté : laisser `implementer` modifier le test en `minimal`, car personne ne le relirait avant la revue ; documenter seulement, car l'IA n'aurait pas l'indication là où elle en a besoin.
- Conséquence : la tranche reste en TDD ensuite, et `overfit-checker` y repasse. La limite « aucun chemin écrit », notée par erreur en tranche 8, est retirée.
- Limite restante : dans un chantier signé `tdd: no` dont aucune tranche n'a figé de test, la réouverture est refusée ; elle demanderait de changer le `tdd` du chantier.

## 2026-12-24 (Claude) : tranche 9, choix de rédaction des skills `review` et `sign`
- La ligne `- Validée par :` s'écrit aussi à la revue d'ensemble d'un EPIC. Écarté : l'en exclure, un cas particulier de plus alors que l'EPIC se conduit comme en `full`.
- `sans objet (Claude, pourquoi)` s'ajoute aux formes prévues. Écarté : le laisser sans marqueur, le dossier le dirait « non marqué Claude ».
- Après deux revues en `minimal`, l'IA tranche ce qui reste et ne lance pas de troisième revue. Écarté : la laisser choisir, le plafond ne tiendrait plus.
- La correction issue d'une contestation est relue hors plafond ; les points de cette revue suivent ensuite la règle ordinaire. Écarté : des revues sans limite après chaque contestation.
- Les éléments de `waiting` sont réglés avant la présentation du dossier. Écarté : présenter un dossier avec des points en attente.
- Avant le dossier, les documents se commitent sous le sujet `review points`. Écarté : `review chantier`, réservé au commit d'après validation.
- Le bilan de ce chantier reprendra à la main qui a validé chaque revue (AC-18). Écarté : modifier la skill `close` et le template du bilan, hors du plan.

## 2026-12-24 : fusion de `main` avant la tranche 10 (3b6939b)
- L'utilisateur a choisi de fusionner FEAT-90 et FEAT-133 avant d'écrire le site. Écarté : écrire la tranche 10 d'abord, les pages auraient été à relire deux fois.
- Deux conflits, dans `skills/build/SKILL.md` et `agents/planner.md` : les règles des deux chantiers sont gardées.

## 2026-12-24 (Claude) : la passe de refactorisation en `minimal`
- Avant le premier commit de la passe (FEAT-133), les décisions d'`implementer` se tranchent par l'IA en `minimal`, comme le reste de l'ADR 0064. Écarté : ne rien préciser, la phrase de `main` les renvoyait à l'utilisateur à tous les niveaux.
- Les ADR 0061 et 0066, acceptés sur `main`, citent encore l'ADR 0036, remplacé ici par l'ADR 0064. Écarté : les retoucher, un ADR accepté ne se modifie pas ; l'ADR 0064 dit ce qu'il remplace.

## 2026-12-24 (Claude) : tranche 10, site et version
- Écart au plan : la version ne se monte plus dans la tranche mais à la clôture (`/atelier:close minor`), selon la règle arrivée de `main`. Écarté : la monter à la main, `CLAUDE.md` l'interdit.
- Le dossier de décisions est décrit dans `supervision.md`, sa présentation et la contestation dans `revue.md`. Écarté : tout répéter aux deux endroits.
- La délégation par niveau est un tableau dans `signature.md`. Écarté : une longue parenthèse dans la liste des étapes.
- La note de version propose d'amender en `light` un chantier déjà signé `minimal`. Écarté : annoncer la rupture sans moyen de garder l'ancienne conduite.
- `vue-ensemble.md` et `pret-pour-ia.md`, hors du plan, sont corrigés aussi. Écarté : s'en tenir à la liste, ces pages disaient que l'utilisateur valide toujours le plan et les tranches.

## 2026-12-24 : le site ne fait pas d'état des lieux (RD21)
- Le site présente la méthode : la mention « le mode direct n'a pas encore été éprouvé de bout en bout » est supprimée, pas remplacée par un compte rendu d'essai. Choix de l'utilisateur.
- Écarté : écrire que ce chantier a éprouvé le mode direct. Ce constat relève du bilan (AC-17).

## 2026-12-24 (Claude) : revue du chantier, fichiers réellement touchés (RD23)
- Écart au plan : `templates/decisions.md`, `configuration.md`, `installation.md` et `CLAUDE.md` n'ont pas changé, rien n'y était faux. Écarté : les retoucher pour suivre la liste.
- `planner`, `step-runner`, `autopilot`, `spec-ref.md`, `spec-tec.md` et `modes.md` ont changé sans être prévus : ils portaient une règle qui excluait `minimal`, ou la place des preuves ponctuelles. Écarté : les laisser contredire les skills.
