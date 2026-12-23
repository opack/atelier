# Décisions : FEAT-125 Réserver identifiants et numéros d'ADR par une branche registre

<!-- Une entrée par décision, au moment où elle est prise. Court et brut : c'est un journal.
Une décision qui s'impose aux chantiers suivants (portée projet) devient un ADR proposé, créé au moment de la décision (pas à la clôture) par la recette de `/atelier:plan` §5 étape 4 (récupération du remote, `atelier adr new <slug> '<titre>'`, commit et push du seul ADR) ; l'entrée porte la ligne `- Portée : projet, ADR NNNN`, et l'utilisateur l'accepte ou le rejette par `/atelier:adr NNNN` avant la clôture.
Une entrée écrite par l'IA sans accord de l'utilisateur, à tout niveau de supervision, porte `(Claude)` après la date : `## AAAA-MM-JJ (Claude) : …` ; une entrée sans ce marqueur porte un accord humain.

## 2026-12-17 : registre des numéros sur une branche `atelier`, réservation par la CLI
- Contexte : FEAT-124 abandonné ; sa conception (fin de son `decisions.md`) est reprise : branche longue `atelier`, fichiers `last-work-item-id` et `last-adr-id`, commit `reserve <ID> · <titre>` construit sans checkout, push sans force, nouvelle tentative si refusé, amorçage au maximum des sources actuelles.
- La CLI (`atelier reserve`) fait toute la boucle. Écarté : la skill enchaîne les commandes git avec des valeurs de la CLI, parce que chaque tentative ferait un aller-retour.
- Une fois amorcé, le registre est la seule source. Écarté : max(registre, sources), deux sources de vérité et une lecture coûteuse à chaque fois.
- En compagnon, la branche vit dans le compagnon, jamais dans le dépôt du code (ADR 0021).
- L'ADR remplace 0047, seul en vigueur sur `main` ; 0053 et 0054, jamais fusionnés, vont dans ses alternatives rejetées.
- Portée : projet, ADR 0055

## 2026-12-17 : un identifiant fourni n'est accepté que s'il est déjà réservé
- Contexte : un identifiant fourni sert à reprendre une réservation sans chantier (session interrompue, chantier perdu). Accepté si un commit `reserve <ID> · …` existe sur la branche `atelier` distante et qu'aucun dossier ne le porte ; sinon refusé.
- Écarté : le réserver s'il dépasse le dernier numéro, parce qu'il ferait de gros trous dans le compteur ; un identifiant calqué sur un ticket relève de TEC-64/F2.
- Portée : projet, ADR 0055

## 2026-12-17 : `atelier conventions reserves-id` retiré, push du brouillon gardé
- Contexte : le push du brouillon ne réserve plus rien ; il reste comme sauvegarde du brouillon et pour en faire une PR avant la réalisation.

## 2026-12-17 : TDD oui
- Contexte : lecture du registre, amorçage, nouvelle tentative après un push refusé : des paires entrée / sortie testables sur deux clones d'un dépôt nu.

## 2026-12-21 : relecture de la spec, tous les points corrigés
- Preuve (SD7) : le 2026-12-17, cette session cloud, imposée sur `claude/nice-lovelace-3nucqg`, a poussé `refs/heads/feat/FEAT-125-registre-identifiants` (`git push -u origin feat/FEAT-125-registre-identifiants`, branche vue par `git ls-remote --heads origin`).
- SB1 : filet des noms de branche du remote (`ls-remote --heads`) au calcul du numéro candidat ; un numéro donné sans réservation est rattrapé dès que sa branche est poussée. Écarté : une réservation de rattrapage au push du brouillon, plus lourde, avec renumérotation si le numéro est déjà pris.
- SB2 : l'amorçage récupère toutes les branches et lit les dossiers de chantier de toutes les branches.
- SD1 : format `<entier>\n`, lecture stricte ; une branche `atelier` qui n'est pas un registre n'est jamais poussée (AC-15).
- SD2 : `reserve` pousse sans demander ; exception à la raison de l'ADR 0026, écrite dans l'ADR 0055 ; le premier amorçage annonce la création de la branche.
- SD3 : remote de la branche par défaut, indépendant de la branche courante.
- SD4 : codes 0, 3 et 1 ; arguments validés avant tout accès réseau (AC-17) ; `adr new` crée l'ADR même sans réservation.
- SD5 : push sans invite, délai borné, classement par `--porcelain` (AC-18), durée totale bornée.
- SD6 : `atelier reserve --check <ID>`, dossiers de toutes les branches ; sans registre lisible, accepté avec l'avertissement « non vérifié ».
- SD8 : récupération au début de l'acceptation d'un ADR et « ni un trou comblé » gardés dans l'ADR 0055.
- SD9 : nom de la branche après la réservation.
- SD10 : pages du site complétées ; protection limitée au force push et à la suppression ; exclusion de la CI.
- SD11 : concurrence provoquée par un hook `pre-push` dans le clone A.
- Portée : projet, ADR 0055

## 2026-12-21 : seconde relecture de la spec, tous les points corrigés
- SB3 : filet propre à chaque compteur, en lectures locales (plus `ls-remote` pour les chantiers) : chantiers = noms de branche du remote et connus, dossiers de l'arbre courant ; ADR = fichiers d'ADR visibles, jamais un nom de branche (AC-19 à AC-21). Nuance l'entrée du 2026-12-17 « le registre est la seule source » : seul le journal des commits n'est plus lu après l'amorçage.
- SD12 : délai et absence d'invite pour chaque appel réseau, 30 s au plus en tout ; `next-id` sans réseau.
- SD13 : sortie de `reserve --check` (0, 2, 3, 1) ; coût de la récupération de toutes les branches au §6.
- SD14 : « la branche a avancé » couvre `[rejected]` et `[remote rejected]` sur verrou ou mise à jour de la ref.
- SD15 : dernière relecture du compteur avant de rendre un numéro non réservé.
- SD16, SD17 : ADR 0055 aligné (règle de nouvelle tentative, identifiant fourni sans registre).
- SD18 : `push --no-verify` ; concurrence testée par un point d'injection. Écarté : documenter seulement la limite, la réservation échouerait toujours dans un projet à hook de push.
- Idées retenues : « registre » distinct du registre des compagnons (le site dit « branche `atelier` » et « compteurs ») ; refspec explicite à l'amorçage ; ref de suivi seulement ; lecture du sujet au premier « · » ; chantier d'avant le registre non recréable, limite écrite.

## 2026-12-21 : filet gardé, identifiant provisoire écarté
- Contexte : un numéro donné sans réservation (hors ligne) doit être rattrapé.
- Écarté : un identifiant provisoire local (`FEAT-x1`, renommé une fois en ligne), parce que l'identifiant est cité partout (dossier, spec, branche et `branch:`, pointeur, sujets de commit, `decisions.md`, ADR, relations) et que les renommages seraient trop contraignants ; le limiter au brouillon serait trop restrictif hors ligne.
- Écarté : refuser de numéroter hors ligne, contraire à « ne bloque jamais ».

## 2026-12-22 : stock de numéros par clone, à la place du filet
- Contexte : le filet ne rattrapait pas toutes les collisions, et une collision se corrigeait à la main ; l'identifiant provisoire imposait un renommage à chaque séance hors ligne.
- Chaque clone garde d'avance des numéros de chantier réservés (`reserve <n> · en réserve`), renouvelés à chaque réservation réussie, pris seulement quand la réservation est impossible, et confirmés au registre à la réservation suivante. Taille : option du plugin `reserve_stock`, 2 par défaut (réglage de l'utilisateur, ADR 0032).
- Stock par clone, noté dans un fichier du dossier git commun : un stock par utilisateur ferait prendre le même numéro à deux machines hors ligne.
- Pas de renouvellement en session cloud : un conteneur éphémère perdrait son stock ; `--ahead` y réserve et affiche seulement, pour réserver depuis un téléphone.
- `--reclaim` reprend, sur la seule désignation de l'utilisateur, le stock d'un clone perdu ; `--check` distingue un numéro réservé par un autre clone (« à confirmer », confirmation explicite) ; `--take` le prend.
- Pas de stock d'ADR : un ADR hors ligne reste non réservé, contrôlé à l'acceptation.
- Écarté : un stock à 0 par défaut avec réservation d'avance manuelle, parce qu'un hors-ligne imprévu retomberait sur le cas non réservé ; le risque de deux trous par clone perdu est accepté.
- Portée : projet, ADR 0055

## 2026-12-22 : découpage, le stock va dans un chantier suivant
- Contexte : la relecture du stock (troisième passage) portait la spec à une trentaine de critères, dont la moitié pour le stock ; le hors-ligne est rare, le registre urgent.
- FEAT-125 garde le registre, la réservation en ligne, et le rattrapage d'un numéro donné hors ligne : noté en attente dans le clone, réservé à la poussée suivante s'il dépasse le compteur, sinon collision signalée (SB6 du troisième passage). `--sync` le demande seul, `--drop` retire un numéro renuméroté.
- Le stock de numéros réservés d'avance (option `reserve_stock`, renouvellement, `--ahead`, `--reclaim`, cas du cloud) devient un chantier suivant, en `rel_depends_on: FEAT-125`, avec son propre ADR (SD27) ; y vont aussi SB4, SB5 (stock), SD19, SD21 à SD25, SD28 de ce passage.
- Retenus ici : identifiant fourni réservé sans dossier toujours montré et confirmé, faute de pouvoir reconnaître le clone qui l'a réservé (SB5) ; fichier des numéros en attente dans le dépôt qui porte le registre (SD19), lu strictement (SD21) ; course entre worktrees laissée en limite (SD25). Sans objet ici : SD20 et SD26 (sujets du stock).
- Portée : projet, ADR 0055

## 2026-12-22 : quatrième relecture de la spec, tous les points corrigés
- SB7, SD34 : `--check <ID> '<titre>'` note en attente un identifiant non vérifié, et refuse celui qui dépasse le prochain numéro visible (faute de frappe qui ferait sauter le compteur).
- SD29 : l'amorçage réserve les numéros en attente qu'il a comptés ; un numéro sous le compteur sans réservation a son propre message ; `reserve ADR` accepté pour renuméroter.
- SD30 : ADR 0055 aligné sur le rattrapage (déjà réservé, amorçage, sans réservation).
- SD31 : code 5 pour `adr new`, 5 l'emporte sur 3, `--sync` à vide rend 0 sans réseau, `--drop` inconnu rend 1, brouillon poussé même en collision.
- SD32 : fichier `<ID>\t<titre>`, jamais réécrit s'il est illisible.
- SD33 : limite écrite (branche poussée par une autre étape sans rattrapage) ; le déclenchement par `commit-docs` peut attendre FEAT-127.
- Idées retenues : `next-id` tient compte des numéros en attente dans tous les cas ; la portée de l'entrée du 2026-12-22 sur le stock passe à l'ADR que FEAT-127 proposera, l'ADR 0055 ne portant plus le stock.
- Pas de cinquième relecture, à la demande de l'utilisateur : les points restants relèvent du plan et de la revue.

## 2026-12-22 : relecture de l'ADR 0055, tous les points corrigés
- AB1 : l'acceptation récupère le remote du dépôt qui porte les ADR, sans jamais bloquer sur son absence ou son échec (règle de l'ADR 0047 reprise).
- AB2 : seule source tant que le registre est lisible ; sources antérieures de l'amorçage et du repli reprises de l'ADR 0047 (arbre courant, branches connues et du remote, sous-dossiers des ADR) ; repli sans registre lisible écrit.
- AD1 : rattrapage seulement quand un remote existe, comme la spec.
- AD2 : l'ADR ne garde que les règles durables du rattrapage et de l'identifiant fourni ; la table des cas reste dans la spec, pour que l'ADR de FEAT-127 complète l'ADR 0055 sans le remplacer.
- AD3 : contexte rattaché au cas vécu (ADR 0032, FEAT-107 et FEAT-89).
- AD4 : garantie bornée à une branche ni réécrite ni supprimée.

## 2026-12-22 : ADR 0055 acceptée par Opack

## 2026-12-22 : plan en 6 tranches
- Première proposition du planner : 10 tranches ; jugé trop par l'utilisateur. Regroupées en 5, puis la tranche « hors ligne » recoupée en numéros en attente / rattrapage sur la recommandation du planner (revue d'environ 30 minutes, deux mécanismes) : 6 tranches.
- Écarté : 5 tranches (revue trop lourde), 10 tranches (trop morcelé).
- Domaine `registry` gardé, comme la spec, avec des identifiants qualifiés ; écarté : renommer en `numbering` (amendement de la spec pour un gain de recherche).
- Tranche 6 en TDD non (textes et garde de la recette), écart au `tdd: yes` du chantier.
- Cinq manques de la spec relevés par le planner, à traiter par `/atelier:amend` avant les tests de la tranche 1.
- La trace d'acceptation de l'ADR 0055 portait le nom git de la session cloud (« Claude ») : corrigée en Opack, qui a accepté.

## 2026-12-22 : noms du registre dans FIXED_NAMES (D1, tranche 1)
- Le test figé `FIXED_NAMES porte exactement la liste fermée des noms fixes [TEC-39 AC-4]` exigeait la liste fermée d'avant ; la spec ajoute les noms du registre à `FIXED_NAMES`.
- Retenu par l'utilisateur (option A) : le test attend la liste fermée plus les noms du registre ; le balayage des chaînes de `lib/` couvre en plus `last-work-item-id`, `last-adr-id` et `atelier-pending-ids` (nom choisi pour le fichier des numéros en attente) ; `atelier` et `reserve`, trop courants dans les messages, restent hors balayage.
- Écartés : une constante séparée (amendement de la spec, écart à la règle de `CLAUDE.md`) ; ne rien faire (tranche bloquée au build).

## 2026-12-22 : relecture des tests de la tranche 1
- Choix de l'utilisateur, option A sur les trois décisions de test-reviewer : AC-3 prouve la nouvelle tentative (deux appels du point d'injection, deux `git push` tracés, chacun avec `--no-verify` et sans force) ; AC-15 exige une vraie désignation de la branche et un message différent par fichier fautif ; AC-16 couvre le titre absent et le titre fait seulement d'espaces.
- Lecture de « titre non vide » retenue : un titre fait seulement d'espaces est vide (erreur d'usage), pour ne jamais graver un sujet `reserve <ID> ·` sans titre au registre. Écartés : options B (preuves partielles) et C (rien).

## 2026-12-22 : numéro de repli des variantes de branche invalide, reporté en tranche 2
- Relecture du regel de la tranche 1 : les variantes « fichier en trop », « valeur non numérique » et « zéro en tête » de l'AC-15 ne vérifient que la forme `FEAT-<n>` du numéro rendu ; une validation partielle du format qui lirait un `last-work-item-id` bien formé passerait.
- Choix de l'utilisateur : couvrir le numéro de repli de chaque variante en tranche 2, qui refait ce numéro avec les numéros en attente. Écartés : assertion « jamais FEAT-131 » ou test FEAT-6 étendu dès la tranche 1 (test figé touché, valeur attendue appelée à changer en tranche 2).

## 2026-12-22 : choix d'implémentation de la tranche 1
- `lib/common.mjs` passait à 407 lignes avec les noms du registre : sa section « chemins qui ne sont pas du code » (`LOCAL_SETTINGS`, `nonCodePaths`) est déplacée à l'identique dans `lib/common-code-paths.mjs`, imports adaptés. Écartés : déplacer la sortie git ou le Markdown (importés par des tests depuis `common.mjs`), ré-exporter depuis `common.mjs` (il n'importe aucun module de `lib/`). Écart au plan (fichier ajouté).
- `reserve ADR` accepté dès cette tranche, avec un numéro de repli tiré des sources d'ADR (essayé à la main, testé en tranche 5).
- Classement `--porcelain` : `[remote ` distingue le refus du serveur ; seuls `fetch first`, `non-fast-forward`, et un échec de verrou ou de mise à jour de la ref côté serveur font recommencer.
- Lecture d'un sujet `reserve` non écrite : rien ne l'utilise avant la tranche 3.
- Un argument en trop (titre sans guillemets) est une erreur d'usage.
- OD1 (overfit-checker) : test ajouté par réouverture `--ai`, implémentation inchangée.

## 2026-12-22 : revue 1 de la tranche 1, décisions
- RD2 : la convention de `CLAUDE.md` sur `FIXED_NAMES` cite désormais les noms du registre ; `atelier` et `reserve` n'étant pas balayés par `architecture-names.test.mjs`, elle dit qu'ils viennent toujours de `FIXED_NAMES`.
- RD3 : l'assertion `/titre/i` des tests de l'AC-16 reste en l'état. L'AC-16 ne porte pas sur le message d'erreur mais sur le code 1, l'absence d'accès au remote, de commit et d'écriture, tous vérifiés ; une régression du message ne serait pas détectée (aide moins précise, sans autre effet).
- RD4 : un titre peut contenir une tabulation (la spec n'exige qu'un titre non vide sur une seule ligne) ; en tranche 2, chaque ligne du fichier des numéros en attente se coupe à la première tabulation, avec un test sur un titre tabulé. Écarté : refuser la tabulation, qui demandait un amendement.

## 2026-12-22 : tests de la tranche 2, découpage
- `--json` de l'AC-10 testé dès la tranche 2, réduit à `reserved`, la raison et l'identifiant (l'AC-10 n'est couvert qu'en tranche 2) ; la tranche 3 le complète (rattrapés, collisions). Écarté : déplacer l'AC-10 en tranche 3.
- `--sync` sans numéro en attente (AC-26) reste en tranche 3 avec le reste de `--sync` ; la tranche 2 ne couvre de l'AC-26 que le fichier illisible.
- Utilitaires de test en double : `registry-reserve.test.mjs` (figé) garde ses copies locales, `helpers-registry.mjs` sert les fichiers suivants. Écarté : une réouverture dédiée pour un gain cosmétique ; le ménage se fera à une réouverture motivée par autre chose.

## 2026-12-22 : vérification du surapprentissage de la tranche 2
- OD2 (correction directe) : test ajouté pour l'AC-4, registre qui avance de deux numéros par tentative ; sans la dernière récupération, le numéro rendu serait déjà pris.
- OD3 (correction directe) : test ajouté pour plusieurs remotes sans choix (code 3, noté en attente, sans accès au réseau). Aucun AC ne nomme ce cas : le test porte l'étiquette AC-10, le critère qui le distingue d'« aucun remote ». Écartés : AC-5 (remote injoignable, autre situation), amender la spec.
- OD4 : le champ `reason` de `reserve --json` prendra en tranche 3 des codes stables dans tous les cas (par exemple `no-remote`, `no-remote-chosen`, `fetch-failed`, `not-a-registry`, `push-failed`, `refused`), le texte allant dans un champ `message` ; les noms des codes se fixent avec les tests de la tranche 3. Écartés : trancher plus tard (le contrat se figerait de fait), texte seul (JSON peu exploitable). Jusque-là, `reason` mêle `no-remote` et du texte.

## 2026-12-22 : choix d'implémentation de la tranche 2
- Après des push refusés parce que la branche a avancé, le numéro de repli dépasse aussi le dernier candidat refusé, gardé en mémoire, en plus de la dernière récupération. Écarté : se fier à la seule dernière récupération, qui peut échouer ou tomber hors budget. Un refus pour une autre cause (hook, protection) ne relève pas ce plancher.
- Sans aucun remote, `reserve` suit les seules sources : le fichier des numéros en attente n'est ni lu ni écrit (spec) ; `next-id` en tient compte dans tous les cas. Plusieurs remotes sans choix : « non réservé » (code 3, noté en attente).
- Fichier des numéros en attente : une ligne finissant par `\r` (fichier réécrit en CRLF) est refusée ; l'absence du saut de ligne final est acceptée. Écarté : tolérer CRLF, contraire à la lecture stricte (ADR 0037), atelier écrivant toujours en LF.
- `next-id` avertit sur la sortie d'erreur quand le fichier est illisible et le lit comme vide. Écarté : se taire, alors que la spec demande de signaler un fichier illisible.
- `--json` rend `{id, reserved, reason}`, `reason: null` quand c'est réservé ; en code 3 le message reste sur la sortie d'erreur. `--json` est accepté à toute position : un titre valant exactement `--json` n'est pas possible.
- Écriture atomique par `<fichier>.<pid>.tmp` puis renommage ; en cas d'échec, le temporaire est supprimé et le message dit que le numéro n'a pas pu être noté, sans nouvel essai.

## 2026-12-22 : revue 1 de la tranche 2
- RB1 : sans aucun remote, le numéro rendu dépasse aussi les numéros déjà en attente du clone (ADR 0055), le fichier étant lu sans jamais être écrit ; un fichier illisible est signalé, code 0. Remplace le choix « le fichier des numéros en attente n'est ni lu ni écrit » de l'entrée « choix d'implémentation de la tranche 2 », qui contredisait l'ADR 0055 ; la spec (AC-10, § Hors ligne) est amendée dans ce sens. Écarté : une exception à l'ADR.
- RD5 : le nettoyage du fichier temporaire après un échec d'écriture ne lève jamais ; le message dit que le numéro n'a pas pu être noté.

## 2026-12-22 : tests de la tranche 3
- Contrat `--json` de `reserve` fixé par des tests : `id`, `reserved`, `reason` (codes `no-remote`, `no-remote-chosen`, `fetch-failed`, `not-a-registry`, `push-failed`, `refused`, `null` quand réservé), `message` (texte, `null` sans remote ou quand réservé), `caughtUp`, `collisions` (`[{ id, reservation: { id, title, author, date } }]`), `belowCounter` ; `id` à `null` pour `--sync`. Écarté : laisser des champs libres, que l'implémentation aurait fixés sans relecture.
- Les tests des codes de `reason` portent l'AC de la situation qu'ils créent (AC-4, AC-5, AC-10, AC-15, AC-17), comme OD3 ; « le code 5 l'emporte sur 3 » porte AC-19 et « rattrapage impossible faute de réseau, code 3 » AC-26, ces comportements venant du tableau de sortie de la spec. Écarté : amender la spec pour un AC dédié.
- Test pur de lecture d'un sujet `reserve <ID> · <titre>` écarté (son import manquant empêchait le chargement d'un fichier figé) ; couvert de bout en bout (titre contenant « · », sujet écrit à la main, sujet `reserve FEAT-129` sans titre).
- `registry-reasons.test.mjs`, absent du plan, reçoit les tests des codes de `reason` : `registry-offline.test.mjs` aurait dépassé 400 lignes.

## 2026-12-22 (Claude) : implémentation de la tranche 3
- Branche `atelier` absente : `reason` vaut `fetch-failed` jusqu'à l'amorçage (tranche 4), qui supprime le cas. Écarté : un septième code hors du contrat fixé.
- Échec d'une commande git locale pendant la préparation (identité absente…) : `push-failed`, l'erreur de git dans `message` (la spec range l'identité absente parmi les échecs sans nouvelle tentative). Écarté : un code de plus.
- Push non abouti : `caughtUp` ne garde que les numéros déjà présents au registre, retirés du fichier ; une collision avec un commit préparé mais non poussé n'est pas annoncée. Écarté : annoncer une réservation qui n'existe pas.
- Le fichier des numéros en attente est relu après le push puis écrit une seule fois (retraits et nouveau numéro), pour réduire la course entre worktrees. Écarté : réécrire à partir de la lecture initiale. Un retrait impossible après un rattrapage est signalé sans changer le code de sortie ; le `--sync` suivant le classe « déjà réservé ».
- `--sync` sans aucun remote : code 0 ; `reason` vaut `no-remote` s'il y a des numéros en attente, `null` sinon.
- `--drop` : désignation mise en majuscules, `--json` ignoré (rien sur la sortie standard) ; fichier illisible ou écriture en échec : code 1.

## 2026-12-22 (Claude) : surapprentissage de la tranche 3
- OD5 (aucun test d'une nouvelle tentative pendant un rattrapage) : test ajouté (`registry-catch-up-push.test.mjs`, scission de `registry-catch-up.test.mjs` qui aurait dépassé 400 lignes, un test figé déplacé à l'identique).
- OD6 (classement entre les deux compteurs non testé) : test pur ajouté. Le cas « ADR 0056 en attente face à `reserve ADR 0056 · Autre` → collision » du brief, contraire à l'AC-20 (même identifiant : rattrapé), est remplacé par le cas symétrique et une collision dans le bon compteur.
- Relecture du regel : test ajouté pour une nouvelle tentative d'un `--sync` qui n'a plus rien à pousser (code 5, collision signalée, numéro gardé en attente).
- Utilitaires de test en double dans `registry-catch-up-push.test.mjs` et import devenu inutile dans `registry-catch-up.test.mjs` : gardés, nettoyés à une réouverture motivée par autre chose (comme la décision de la tranche 2).
- Information relevée pour la revue : `atelier reserve FEAT --sync` réserve un numéro au titre « --sync ».
- Écart au plan : `registry-catch-up-push.test.mjs` s'ajoute aux tests nouveaux (scission de `registry-catch-up.test.mjs` au-delà de 400 lignes) ; plan mis à jour.

## 2026-12-22 : revue 1 de la tranche 3
- RD6 : l'enchaînement du rattrapage passe dans des fonctions pures de `lib/registry.mjs` (`planNumberRegistryCatchUp`, `numberRegistryCatchUpWithoutPush`), testées en pur (`registry-catch-up-plan.test.mjs`) ; le CLI lit les réservations une fois par tentative.
- D1 (sur RD6) : sans push, un numéro classé « sous le compteur » à cause d'un numéro écrit dans ce passage sort de `belowCounter` (le plan porte les compteurs lus), pour les deux compteurs. Écarté : consigner le code 5 erroné comme limite.
- RD7 : une option connue (`--sync`, `--drop`, puis `--check`) placée après le type est une erreur d'usage, code 1, sans rien réserver ; un titre exactement égal à une option est donc impossible, comme pour `--json`. Écarté : refuser tout titre commençant par `--` (trop large) ; ne rien faire (un numéro perdu pour de bon sur une inversion d'arguments). Les tests portent l'étiquette AC-26.

## 2026-12-22 : corrections RD6 et RD7
- Les réservations du registre sont lues une fois par tentative dès qu'un numéro est en attente, jamais sinon. Écarté : ne les lire que si un numéro n'est pas libre au compteur lu (le classement d'un numéro dépassé en cours de passage dépendrait de cette condition).
- Une réservation écrite dans le même passage n'a ni auteur ni date dans le plan pur ; quand une collision la désigne, le CLI les lit sur le commit construit (`git show -s`). Écarté : un second `git log`. OD7 (surapprentissage) : test de bout en bout ajouté, renforcé à la relecture (identité distincte de la pointe lue, date du commit poussé, ligne de collision du texte).
- Écart au plan : `registry-catch-up-plan.test.mjs` (tests purs de RD6) et `registry-usage.test.mjs` (RD7) s'ajoutent aux tests nouveaux ; plan mis à jour (RD8, revue 2 de la tranche 3).
- `numberRegistryReservation` supprimée ; `isNumberRegistryIdFree` et `numberRegistryCountersWith` ne sont plus exportées. `--check` s'ajoutera à `CATCH_UP_OPTIONS` (`registry-command.mjs`) avec la tranche 4.
- RD9 (revue 2 de la tranche 3) : `registry-usage.test.mjs` (tests de RD7, 36 lignes) reste un fichier à part, bien que les erreurs d'usage de `reserve` vivent dans `registry-reserve.test.mjs` (sous 400 lignes) ; regroupement à une réouverture motivée par autre chose. Écarté : rouvrir et regeler les tests pour ce seul rangement. Choix d'Opack.

## 2026-12-22 : tests de la tranche 4
- Contrat `--json` de `--check` : `id`, `status` (`reserved`, `refused`, `unverified`), `reason` (`null` si réservé ; refus : `not-reserved`, `work-item-exists`, `beyond-next-id` ; non vérifié : `fetch-failed`, `not-a-registry`, `no-registry` (branche absente, distinct d'un échec réseau), `no-remote`, `no-remote-chosen`), `message`, `reservation` (`{ id, title, author, date }` ou `null`). L'amorçage s'annonce sur la sortie d'erreur seulement, sans champ `--json` nouveau.
- `--check` sans titre : erreur d'usage (code 1), le titre servant au cas non vérifié. `--check` après le type : erreur d'usage, comme `--sync` et `--drop` (RD7).
- Hors ligne, `--check` accepte (code 3, noté) tout identifiant au plus égal au prochain numéro visible, compteur commun à tous les types ; un identifiant déjà noté n'est pas noté deux fois, son premier titre est gardé.
- Un dossier de l'identifiant présent (arbre, branche locale ou distante) refuse `--check` (code 2) même quand le registre est illisible : ce contrôle est local. Écarté : non vérifié (risque d'un second dossier).
- Sans aucun remote, `--check` au-delà du prochain numéro visible est refusé (code 2), égal donne 3, rien n'est noté.
- La ligne notée par `--check` s'insère dans l'ordre des numéros de son compteur, pour que le rattrapage (dans l'ordre du fichier) ne classe pas à tort « sous le compteur » un numéro jamais réservé noté après un plus grand. Écarté : ajout en fin de fichier avec la fausse alerte consignée comme limite.
- Un identifiant en attente dont le numéro est pris dans les sources par un autre type (FIX-131 face à FEAT-131 en attente) sort, à l'amorçage, « sous le compteur sans réservation » (code 5) et non en collision : la racine n'a aucun commit `reserve` à nommer (lecture littérale de la spec).

## 2026-12-22 : rangement des tests de la tranche 4
- Écart au plan : `registry-check-offline.test.mjs` s'ajoute aux tests nouveaux (scission de `registry-check.test.mjs` au-delà de 400 lignes, `describe` du registre illisible déplacé à l'identique) ; `setHistory` passe dans `helpers-registry.mjs` (ajout seul) ; `OTHER` reste copiée dans les deux fichiers.
- Le cas `reserve FEAT 'Titre' --check` porte l'étiquette AC-7, avec les autres erreurs d'usage de `--check`, et non AC-26 comme les tests de RD7 de la tranche 3. Écarté : sortir ce cas de la boucle pour une étiquette.

## 2026-12-23 : surapprentissage de la tranche 4
- OD8 (`--check` non vérifié avec un fichier des numéros en attente illisible ne dit pas que l'identifiant n'est pas noté, contrairement au § Hors ligne) : test ajouté, correction à suivre.
- OD9 (amorçage dont le push est refusé sans branche avancée : aucune création, aucun rattrapage annoncés) : test ajouté (comportement déjà en place).
- OD10, limite acceptée : après un amorçage dont le push échoue, le numéro de repli suit les sources actuelles (spec), qui ne lisent pas les dossiers des autres branches lus par l'amorçage ; un numéro rendu ainsi peut ressortir « sous le compteur sans réservation » (code 5) à l'amorçage suivant et demander une renumérotation. Cas rare (premier usage, push refusé hors course, branches sans identifiant), signalé bruyamment, comportement d'avant FEAT-125. Écarté : plancher du repli aux compteurs de l'amorçage (amendement de la spec). Choix d'Opack.

## 2026-12-23 : implémentation de la tranche 4
- Écart au plan : `lib/cli/registry-check.mjs` (E/S de `--check`) et `lib/cli/registry-pending.mjs` (fichier des numéros en attente et `--drop`, déplacés à l'identique de `lib/cli/registry.mjs`) s'ajoutent, pour garder `lib/cli/registry.mjs` sous 400 lignes ; `lib/cli/identifiers.mjs` gagne `workItemFolders` (dossiers de l'arbre et de toutes les branches locales et distantes). Écarté : tout garder dans `lib/cli/registry.mjs`.
- `--check` récupère toutes les branches du remote même quand le registre est absent ou invalide (le contrôle des dossiers en a besoin) ; injoignable, il lit les refs déjà connues ; registre lisible mais récupération des branches en échec : non vérifié (`fetch-failed`). Écarté : conclure « réservé » sans avoir vu les branches.
- Ordre des contrôles de `--check` : dossier existant (refus, même hors ligne), registre lisible, prochain numéro visible.
- `--check` n'accepte qu'un identifiant de chantier ; `ADR NNNN` est une erreur d'usage (la spec ne prévoit la reprise que d'un chantier).
- `--check` sans `--json` : la réservation trouvée sort sur la sortie standard, refus et non vérifié sur la sortie d'erreur.
- Sujet du commit racine : `amorçage du registre des numéros` (jamais relu, sans forme `reserve`).
- Push d'amorçage en échec : rien n'est annoncé comme rattrapé, en collision ou sous le compteur, la branche n'existant pas. Annonce `Branche atelier créée sur le remote <remote>.` après un push réussi seulement.
- OD8 corrigé : la ligne « <ID> n'a pas pu être noté en attente » est gardée et l'avertissement identique sur le fichier illisible retiré (comme pour la réservation). Écarté : afficher les deux.
- Limites relevées, non traitées : hors ligne ou branche absente, `--check` lit le prochain numéro visible d'une ref de suivi même périmée (lettre de la spec ; pire effet, un trou) ; l'amorçage lit les sujets avec la limite de `next-id` (5000, `log --all`), compensée par les dossiers et noms de branche ; les refs de suivi sont mises à jour sans `--prune`.

## 2026-12-23 : revue 1 de la tranche 4
- RB2 (`--check` refusé `beyond-next-id` lit en silence un fichier des numéros en attente illisible, contraire à l'ADR 0037) : corrigé, avertissement ajouté au refus, avec un test. Retire la limite correspondante de l'entrée « implémentation de la tranche 4 ».
- RD10 (`reserve --check <ID> --sync` prend l'option pour le titre) : corrigé comme RD7, erreur d'usage, avec un test. Retire la limite correspondante de l'entrée « implémentation de la tranche 4 ».
- RD11, écart à la spec consigné : l'amorçage et `--check` lisent les dossiers de toutes les branches par `workItemFolders` (`lib/cli/identifiers.mjs`) et non par l'index des chantiers d'`atelier list` (`readWorkItemIndex`) que nomme le § 3 : lecture plus légère (ni `spec.md` ni `plan.md` lus), et un dossier sans `spec.md` porte quand même son numéro. Écartés : réutiliser l'index (plus lourd, un dossier sans spec ne bloquerait plus `--check`) ; factoriser les trois lectures des branches (`otherBranchesPaths`, `readWorkItemIndex`, `workItemFolders`), à laisser à un REF.
- RD12, lecture de l'ADR 0055 consignée : « le plus grand numéro de ces sources antérieures » désigne les sortes de sources antérieures au registre (dossiers, sujets, noms de branche), que le repli de `next-id` lit déjà, et non les lieux de lecture de l'amorçage ; le repli suit donc les sources actuelles (spec, AC-10), ce qui laisse la limite d'OD10. Écartés : ajouter les dossiers des branches connues au repli (amendement de la spec, `next-id` changé) ; un ADR qui remplace le 0055.

## 2026-12-23 : tests de la tranche 5
- Tests figés de `reserves-id` (AC-11 retire la commande) : retirés (`conventions.test.mjs`, 5 tests FEAT-47 AC-17 ; `conventions-companion.test.mjs`, 1 test FEAT-52 AC-13) ; le test de `companion-roots.test.mjs` qui mêlait `next-id` et `reserves-id` est réduit à sa moitié `next-id` et renommé, pour garder la couverture de `next-id` en compagnon avec un `commitFormat` invalide. Écarté : tout retirer.
- `adr new` sans aucun remote avec un ADR en attente au-dessus des sources : test ajouté sous AC-10 (amendement RB1), code 0, rien noté.
- Écart au plan : `registry-adr.test.mjs` s'ajoute aux tests nouveaux (appareil du registre : dépôt nu, ref de suivi, numéros en attente), plutôt que d'enrichir `adr-new.test.mjs`, figé. Les tests existants d'`adr new` n'ont aucun remote et ne changent pas.
- Validation d'`adr new` (slug invalide, chantier clos, titre absent ou vide) étiquetée AC-16, par le § ADR (« valide ses arguments et le chantier actif, puis réserve ») ; ces tests passent déjà et protègent l'ordre valider puis réserver.
- Relecture des tests (test-reviewer) : `adr new` hors ligne avec un ADR déjà en attente donne le numéro suivant (test ajouté, choix d'Opack) ; le rattrapage d'`adr new` se fait en un seul push (compté, choix d'Opack) ; l'usage de `conventions` ne cite `reserves-id` nulle part (renforcé). Non exercés, hors de la lettre des AC : l'amorçage déclenché par `adr new` et les arguments de son push (couverts si `adr new` passe par la réservation de `reserve`).

## 2026-12-23 : identité d'un numéro au rattrapage
- Constat à l'implémentation de la tranche 5 : la spec rattrape sans rien dire un numéro « déjà réservé pour le même identifiant », sans regarder le titre. Deux clones qui prennent FEAT-131 (l'un hors ligne, l'autre en ligne, pour deux sujets) ne voient aucune collision ; pour les ADR, l'AC-25 est impossible à la lettre. L'OD6 de la tranche 3 avait écarté le cas ADR comme contraire à l'AC-20 sans voir l'AC-25.
- Choix d'Opack (option B) : un numéro en attente n'est rattrapé que s'il est réservé au registre pour le même identifiant et le même titre, pour les chantiers comme pour les ADR ; même identifiant sous un autre titre : collision signalée (code 5). Le push abouti dont la réponse a expiré (AC-20) garde le même titre et reste rattrapé. Limite : un `--check` hors ligne sous un titre modifié depuis la réservation donne une collision, à retirer par `--drop`. Écartés : marquer les lignes notées par `--check` pour les comparer par identifiant (format du fichier changé, code de la tranche 4 repris) ; le titre pour les seuls ADR (collisions de chantiers d'un même type silencieuses).
- Suite : amendement de la spec (§ Rattrapage), puis réouverture des tests (les deux tests AC-20 « sous un autre titre : rattrapé » deviennent des collisions ; collision de deux clones sur un même FEAT-131), puis extension de la comparaison du titre aux chantiers.
- Amendement enregistré (accord d'Opack) : AC-20 précisé (même titre), AC-27 ajouté et rattaché à la tranche 5 (écart au plan).

## 2026-12-23 : tests de l'amendement du rattrapage
- U13 (Opack) : les deux tests AC-20 « même identifiant, autre titre : rattrapé » deviennent des collisions (AC-27) ; ceux de `registry-catch-up.test.mjs` passent, avec le test AC-20 « même titre » déplacé à l'identique, dans `registry-catch-up-same-id.test.mjs` (le fichier d'origine aurait dépassé 400 lignes), avec la collision de deux clones sur un même FEAT-131.
- U14 (Opack, option B de test-reviewer) : un test `reserve --sync` vérifie de bout en bout la collision d'un ADR (date, JSON, aucun push, gardé en attente) ; écarté : ajouter la date au test figé de l'AC-25.

## 2026-12-23 : implémentation de la tranche 5
- `adr new` réserve par le même `reserveNumber` que `atelier reserve` (rattrapage, amorçage, hors ligne, sans remote, compagnon partagés) ; il valide tout (titre, slug, chantier, template) avant la réservation, et affiche les messages de la réservation avant d'écrire l'ADR ; seul le refus « fichier déjà existant » vient après, le numéro étant alors consommé (cas sans réalité : le numéro réservé est neuf). `reportOnErrorOutput` est partagé entre `reserve` et `adr new`.
- Identité d'un numéro au rattrapage : même identifiant et même titre, pour les chantiers comme pour les ADR (amendement du 2026-12-23) ; le titre en attente est comparé après `trim()` au titre lu dans le sujet (écrit rogné), sinon à l'identique ; écarté : normaliser casse ou espaces, que la spec ne demande pas et qui confondrait deux sujets distincts.
- Surapprentissage : aucun point (ni OB ni OD).

## 2026-12-23 (Claude) : revue 1 de la tranche 5
- RD14 : `plan.md` liste `registry-catch-up-same-id` (scission de U13) parmi les tests nouveaux et ne compte plus les tests d'`adr new` parmi les adaptés (ils ne changent pas).
- RD15 : le commentaire d'`adr new` dit que seul le refus « fichier déjà existant » suit la réservation.

## 2026-12-23 : tests de FIX-118 sur la recette d'ADR
- Constat à l'implémentation de la tranche 6 : `docs-adr.test.mjs` (FIX-118 AC-5), `architecture-adr.test.mjs` (FIX-118 AC-1 à AC-4) et `adrRecipeProblems` (`helpers-adr.mjs`) exigeaient la recette « commit seul, push pour réserver », contraire à l'AC-13 et à l'ADR 0055.
- U15 (Opack) : ces tests sont réécrits pour la nouvelle recette (renvoi, `atelier adr new`, réservation au registre ; refus du commit seul et du push de réservation), étiquettes FIX-118 gardées ; un test `[FEAT-125 AC-13]` ajouté pour les refus. Écarté : garder les tests, qui laissait la recette contraire aux skills et au site.

## 2026-12-23 : implémentation de la tranche 6
- La récupération du remote sort de la recette de création (`adr new` lit le registre distant lui-même) et s'écrit en entier dans la skill `adr`, avant le premier contrôle du numéro à l'acceptation (AC-13) ; lecture retenue de la spec (« l'étape de récupération du remote reste pour l'acceptation »). Écarté : un fetch dans la recette, qui ne sert plus à numéroter.
- La garde de la recette ne refuse « puis pousser » qu'avec un pronom (« puis le pousser ») ou un lien à la réservation : le message de `close-check` garde un « puis pousse » légitime (commit de renumérotation). Limite : garde textuelle.
- Le registre est décrit à un seul endroit du site (`fondations/chantier.md`), les autres pages y renvoient ; écarté : le répéter.
- `/atelier:new` lance `atelier reserve --sync` avant `commit-docs`, qui pousse lui-même en compagnon.
- Titre « Mise à jour vers 0.40 » écrit en dur comme les précédents, à corriger si `main` prend la 0.40 avant la fusion. Version : 0.40.0 par `npm run version:minor`.

## 2026-12-23 : revue 1 du chantier
- RB3 (Opack) : main avait pris la 0.40.0 (FEAT-126) ; fusion de `origin/main` (8 chantiers, dont TEC-71 et EPIC-131 ; conflits résolus en gardant le contenu de FEAT-125 dans le ton de main, `followUpClosingId` de FIX-130 gardé, `reservesIdentifier` retiré) puis `npm run version:minor` : 0.41.0 ; l'annonce devient « Mise à jour vers 0.41 ». La section d'annonce est gardée bien que TEC-71 ait retiré les anciennes : l'ADR 0037 impose d'annoncer une rupture.
- RB4 (Opack) : la skill `adr` signale en une ligne, sans bloquer, l'absence de tout remote à l'acceptation (ADR 0055).
- RD18 (Claude) : la page Configuration cite `next-id`, `reserve` (dont `--sync` et `--check`) et `adr new`, seulement à l'amorçage ou sans registre lisible.

## 2026-12-23 : site après la revue du chantier
- Protection de la branche `atelier` (Opack) : décrite aussi dans « Initialiser un projet » (`projet/installation.md`), qui ne la citait pas ; seule l'annonce de rupture la portait, et un projet neuf ne la voyait nulle part.
- Notes de rupture (Opack) : les sections « Mise à jour vers X.Y » vont sur une page dédiée, `projet/mises-a-jour.md`, la plus récente en haut ; la page d'installation y renvoie. L'ADR 0037 reste respecté (annonce sur le site, section de la version). Écartés : retirer l'annonce, contraire à l'ADR 0037 et à la spec ; remplacer l'ADR 0037, dont la règle reste juste et dont la condition de réexamen (un autre utilisateur) ne se constate pas pour un projet ouvert. Les anciennes sections pourront se retirer plus tard sans ADR.
- Page « Mises à jour » (Opack, RD19) : rangée en fin de « Référence », en annexe, comme les guides de migration des frameworks (SvelteKit, Vite) ; écarté : la garder dans « Préparer le projet », dont elle coupait le parcours. Son emplacement est inscrit dans la règle des ruptures de `CLAUDE.md` (RD21).
