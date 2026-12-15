# Décisions : FEAT-111 Compagnon à n'importe quel emplacement, y compris dans le projet

<!-- Une entrée par décision, au moment où elle est prise. Court et brut : c'est un journal.
Une décision qui dépasse le chantier (choix de lib, convention, architecture) remonte en ADR.

## AAAA-MM-JJ : décision en une phrase
- Contexte : ce qui a posé la question
- Écarté : option, parce que raison
- Conséquence : ce que ça implique pour la suite
-->

## 2026-12-10 : le compagnon peut vivre dans le projet, `.atelier/companion/` par défaut
- Contexte : cadrage avec Didier ; le refus d'un compagnon dans l'arbre du projet (ADR 0016) n'avait aucune raison écrite.
- Écarté : `.atelier/` lui-même, parce que l'état local (pointeur, débrayage) devrait déménager, ce qui romprait les projets atelier ; supprimer le compagnon, parce que des documents ignorés sans git perdent l'historique.
- Conséquence : l'emplacement devient libre, sauf le projet et un dossier qui le contient.
- Portée : projet, ADR 0039

## 2026-12-10 : `/atelier:init` clone un compagnon existant, et pose l'exclusion ; `register` refuse seul un dossier non ignoré
- Contexte : cadrage avec Didier (Q2 et Q3 de la spec).
- Écarté : reporter le clonage, parce qu'une copie neuve sans compagnon perd la moitié du gain ; faire poser l'exclusion par `register`, parce qu'un enregistrement doit rester une écriture du registre seule.
- Conséquence : une commande de la CLI prépare le dossier (exclusion) avant la création ou le clonage.

## 2026-12-10 : relecture critique de la spec et de l'ADR 0039 intégrée en entier
- Contexte : relecture par le sous-agent spec-critic ; Didier valide le traitement proposé pour chaque point.
- Écarté : rien.
- Conséquence : SB1 (copie configurée sans `additionalDirectories`, AC-7), SB2 (`.atelier/` lui-même refusé, AC-2), SB3 (emplacement par défaut dans la copie principale, worktree lié refusé, AC-4, AC-8), SD1 (« ignoré » jugé par `git check-ignore`, ligne ancrée seulement si besoin), SD2 (compagnon dans l'arbre plus ignoré = inutilisable, AC-3), SD3 (cas positifs et compagnon hors de `.atelier/`, AC-5, AC-6), SD4 (clonage par la CLI sans invite, délai borné, AC-9), SD5 (réenregistrement proposé, rappel du remote, AC-3, AC-10), SD6 (outils du client, site et ADR), SD7 (amendement du cadre d'EPIC-14, pages du site, AC-11), SD8 (déplacement manuel hors périmètre), SD9 (fichiers suivis, liens, casse, AC-2 ; sous-module documenté), SD10 (création par la CLI) ; AB1 et AD1 à AD3 dans l'ADR 0039 (règles de l'ADR 0016 réénoncées, exclusion, formulations, conséquences).

## 2026-12-10 : relance de la relecture intégrée en entier, squelette du compagnon créé par la CLI
- Contexte : relance du spec-critic, aucun bloquant ; Didier valide les 13 points, avec la création par la CLI pour SD13.
- Écarté : faire écrire la configuration du compagnon par l'utilisateur (SD13), parce que c'est une friction à chaque installation.
- Conséquence : SD11 (`register` refuse un worktree lié), SD12 (réenregistrement proposé pour tout compagnon introuvable), SD13 (AC-12), SD14 (exclusion d'un `.gitignore` versionné insuffisante), SD15 (lien entre racine et compagnon seulement), SD16 (pas de copie principale), SD17 (contrôles du client), SD18 (« distinct » gardé), SD19 (cadre d'EPIC-14), SD20 (clonage 60 s, forme vérifiée), SD21 (AC-7, AC-10 précisés), SD22 (exclusion vérifiée) ; AD4 dans l'ADR 0039.

## 2026-12-10 : plan en 7 tranches, configuration de `create` sur l'entrée standard
- Contexte : proposition du planner en 9 tranches ; Didier préfère moins de tranches, mais pas de tranches denses qui multiplient les tours de revue.
- Écarté : 9 tranches, parce que `prepare` et `create`, puis la skill et le site, partagent les mêmes fichiers et peu de cas limites ; 6 tranches, parce que joindre les emplacements interdits à la résolution ferait une tranche à cas limites (liens, casse, worktrees) comme la tranche 2 de FEAT-52 ; passer la configuration de `create` en argument JSON ou par un fichier temporaire, parce que le quoting des commandes de contrôle est fragile, sous Windows surtout.
- Conséquence : tranches 1 à 7 du plan, toutes en TDD (la tranche 7 pour le test des consignes de la skill, le site suit).

## 2026-12-10 : tranche 1, « ignoré » jugé par `git check-ignore -q` sur `<chemin>/` depuis la racine canonique
- Contexte : implémentation de la tranche 1 (implementer).
- Écarté : `check-ignore -v`, parce que la source de l'exclusion ne sert qu'à la préparation (tranche 5) ; le chemin sans `/` final, parce qu'un motif `dossier/` ne s'applique pas à un dossier qui n'existe pas encore.
- Conséquence : le jugement est fait dans la collecte des états (`ignoredByGit`, `lib/cli/companion-roots.mjs`), passé à `decideRoots` par `states[path].ignored` (absent = non ignoré) ; un seul git de plus, et seulement pour un compagnon dans l'arbre ; toute erreur de git vaut « non ignoré ».

## 2026-12-10 : tranche 1, pas encore de `lib/cli/companion-place.mjs`
- Contexte : `ignoredByGit` tient dans `lib/cli/companion-roots.mjs` (environ 185 lignes).
- Écarté : créer le module dès la tranche 1, parce qu'il n'aurait qu'une fonction.
- Conséquence : la tranche 2 crée `lib/cli/companion-place.mjs` pour les faits d'emplacement et peut y déplacer `ignoredByGit`. Le motif « non ignoré » passe avant « introuvable », comme le motif d'un compagnon dans le projet de FEAT-52.

## 2026-12-10 : tranche 1, OD1 corrigé (fichier d'exclusion nommé par git)
- Contexte : l'overfit-checker relève que le motif de refus nommait `.git/info/exclude` en dur, faux quand `.git` est un fichier (sous-module, `--separate-git-dir`, worktree lié) ; Didier choisit de corriger.
- Écarté : garder le chemin en dur, parce que la consigne serait inapplicable dans ces cas ; calculer le chemin réel, parce que la résolution est pure et qu'un git de plus à chaque commande ne vaut pas ce gain.
- Conséquence : le motif renvoie au « fichier d'exclusion commun de git (`git rev-parse --git-path info/exclude`) ». Informations notées pour plus tard : un nom de dossier avec `*`, `[` ou `:` en tête est lu comme un motif par `check-ignore` (tranche 5, SD22) ; le message gardé pour le projet lui-même dit encore « ni dans son arbre » (à revoir avant la clôture).

## 2026-12-11 : tranche 2, règle d'emplacement pure et faits collectés par `lib/cli/companion-place.mjs`
- Contexte : implémentation de la tranche 2 (implementer) ; `placementProblem` et `mainCopyOf` dans `lib/companion-place.mjs`, faits (ignoré, fichiers suivis, disposition du dépôt, lien) collectés dans le nouveau `lib/cli/companion-place.mjs`, où `ignoredByGit` est déplacé ; `decideRoots` reçoit le motif déjà calculé (`state.placementProblem`), pour éviter un cycle d'import entre `companion.mjs` et `companion-place.mjs`.
- Écarté : un seul chemin (canonique) pour `placementProblem`, parce que le message doit nommer le chemin écrit ; `git worktree list`, parce que la lecture de `<dossier git commun>/worktrees/*/gitdir` suffit sans processus de plus.
- Conséquence : paramètres optionnels `canonical` et `rootLogical` ; ordre des refus : projet ou dossier qui le contient (message actuel), lien, faits inconnus, worktree lié, dossier git commun, `.atelier` lui-même, fichiers suivis, non ignoré (seul motif qui conseille `info/exclude`) ; la commande proposée pour un compagnon introuvable vise le `.atelier/companion` de la copie principale s'il a la forme d'un compagnon.

## 2026-12-11 : tranche 2, points du contrôle de surapprentissage
- Contexte : premier passage (OB1, OD2 à OD8), deux relances (OD9, OD10, puis OD11, OD12) ; Didier suit chaque recommandation ; spec amendée (4e325a7) pour OD3, OD5, OD6, OD7, tests ajoutés (9382b87, 45f6878).
- Écarté : `--literal-pathspecs` (OD2), parce que `check-ignore` échoue avec ; un `maxBuffer` démesuré pour `ls-files` (OD3), parce qu'une sortie qui déborde prouve déjà des fichiers suivis (ENOBUFS = suivi) ; appliquer à la résolution le jugement par rapport à la copie principale (OD5 B), parce qu'il coûterait deux git par hook dans un worktree.
- Conséquence : OB1 et OD9, le lien se juge depuis l'ancêtre le plus éloigné du chemin écrit qui mène à la racine (même code pour `register` et la résolution) ; OD6, un lien hors du projet vers son arbre est refusé ; OD2, chemins passés à git préfixés de `./` ; OD3, une erreur de git est un fait inconnu, donc un refus : l'entrée de la tranche 1 « toute erreur de git vaut non ignoré » est remplacée ; OD4, `gitdir` relatif résolu depuis son dossier ; OD5, `register` lancé depuis un worktree lié juge aussi la copie principale ; OD7, disposition du dépôt lue une fois par résolution ; OD8, chemin proposé entre guillemets ; OD10 et OD11, un dépôt nu se juge depuis le dossier git commun (`rev-parse --is-bare-repository` qui y lit `config.worktree`) ; OD12, commentaire de `reachedThroughLink` corrigé.

## 2026-12-11 : revue 1 de la tranche 2, traitements choisis par Didier
- Contexte : revue 1 de la tranche 2 (RD3 à RD5).
- RD3 : la disposition du dépôt ne demande à git si le dépôt est nu (`rev-parse --is-bare-repository` dans le dossier commun) qu'à la lecture de `bare`, par `mainCopyOf` (enregistrement, compagnon introuvable) : une résolution dans un worktree lié coûte un seul git, comme le dit la ligne Performance.
- RD4 : conséquence assumée d'OB1, OD6 et OD9 (le lien se juge sur tout le chemin écrit) : un compagnon extérieur au projet atteint par un lien de l'arbre du projet (`<projet>/notes` → `/ailleurs/compagnon`) est refusé, avec le motif des liens qui demande d'écrire son chemin réel ; un compagnon FEAT-52 enregistré ainsi se réenregistre par son chemin réel. Seule rupture de la compatibilité du §6, jugée trop rare pour amender la spec ; à écrire dans les limites du site (tranche 7).
- RD5 : regroupement des tests d'emplacements interdits par comportement (déplacer les `describe` d'emplacements de `companion-tree.test.mjs` dans `companion-tree-places.test.mjs`, remplacer `companionIn`, `exclude` et `linkedWorktree` par les utilitaires partagés, fusionner les imports en double, en-têtes nommés par comportement et non par point de contrôle) fait à l'écriture des tests de la tranche 3, qui rouvre ces fichiers.
- Écarté : rouvrir les tests figés maintenant pour RD5, parce qu'un gel de plus pèse plus que ce rangement sans test faux ; amender le §6 pour RD4.

## 2026-12-11 : tranche 3, racine d'atelier testée d'abord seulement pour un compagnon dans l'arbre
- Contexte : implémentation de la tranche 3 (implementer) ; `locateFile` (`lib/companion.mjs`) teste la racine d'atelier avant celle du code quand le compagnon est strictement dans l'arbre du projet (`insideTree`). La garde (AC-5) suit sans autre changement : un fichier du compagnon passe par la branche du compagnon et n'atteint jamais `nonCodePaths`, tandis que `.atelier/bypass.json`, `.atelier/gate.json` et un dossier voisin du compagnon restent de l'état d'atelier du projet.
- Écarté : tester toujours la racine d'atelier d'abord, parce qu'en mode projet les deux racines sont égales et tout le projet serait classé `atelier`.
- Conséquence : l'ordre d'avant (code puis atelier) reste dans tous les autres cas. Les listes de code (`hook-gate`, `set-reviewed`, `check-commits`, contrôles, hook d'arrêt) n'ont pas changé : git ne liste ni un dossier ignoré ni un dépôt imbriqué, et la résolution rend le compagnon inutilisable dès qu'il cesse d'être ignoré ou qu'un de ses fichiers est suivi par le projet. Les tests de ces listes passaient dès l'écriture (signalé au gel) ; seuls `locateFile` et le chemin affiché par `close-follow-up` étaient rouges.

## 2026-12-11 : tranche 3, mode compagnon lu dans la configuration (OD13)
- Contexte : premier passage du contrôle de surapprentissage, aucun bloquant ; OD13 (correction directe) relève que `workItemCommits` (`lib/cli/conventions.mjs`), `workItemFolder` (`lib/cli/slices.mjs`) et `spikeDeliveryOf` (`lib/cli/close.mjs`) reconnaissaient encore le mode compagnon à un chemin de spec hors du projet, juste par chance pour un compagnon dans l'arbre (git ne voit pas le dossier ignoré).
- Écarté : laisser ce résultat reposer sur un effet de bord de git, contraire au §2 de la spec et au plan.
- Conséquence : ces trois endroits et `close-follow-up` (`lib/cli/follow-ups.mjs`, chemin complet du bilan) lisent `config.mode === 'companion'` ; `workItemCommits` reçoit `config` ; un `git log` de moins par `check-commits` en compagnon. Informations du contrôleur sans traitement : AC-5 ne teste pas un ADR accepté dans un compagnon rangé dans le projet (même branche que la spec signée).

## 2026-12-12 : revue 1 de la tranche 3, traitements
- Contexte : revue 1 de la tranche 3 (RD5 repris, RD6, RD7) ; supervision light, tranche reprise.
- RD5 : réglé par le rangement fait à la réouverture des tests (d87a8f5), assertions identiques.
- RD6 (correction directe, commit validé par Didier) : la règle « chemin d'un document du chantier relatif au projet, null en mode compagnon » devient la fonction pure `projectDocumentPath` (`lib/common.mjs`), testée, appelée par `conventions`, `slices`, `close` et `follow-ups` ; tests rouverts (Claude) pour l'ajouter.
- RD7 (choix de Didier, option C) : les tests de `companion-tree-code.test.mjs` se rangent par domaine (garde, hook d'arrêt, revue et tranches, contrôles, conventions, suites) à l'écriture des tests de la tranche 4, déplacés à l'identique.
- Écarté : garder un fichier de tests transversal (A), parce que le dépôt range ses tests par domaine ; rouvrir les tests maintenant (B), parce qu'un gel de plus pèse plus que ce rangement sans test faux.

## 2026-12-13 : tests de la tranche 4
- Contexte : écriture des tests d'AC-7 et AC-8 ; relecture par test-reviewer (supervision light), trois décisions soumises à Didier, qui a suivi les trois recommandations.
- RD7 : tests de `companion-tree-code.test.mjs` déplacés à l'identique dans leurs domaines (abb8e03) ; utilitaires `seed`, `onBranch`, `commitInCompanion` et `PLACES` dans `helpers-companion.mjs` ; le test de `locateFile` reste dans `companion-tree-code.test.mjs`, avec ses imports d'origine (les retirer demanderait une réouverture).
- Décision 1 : un test couvre un compagnon de l'arbre ignoré par le seul `.gitignore` du projet : la copie est configurée (l'exclusion par `info/exclude` ne vaut que pour `.atelier/`).
- Décision 2 : un test interdit le rappel de `/add-dir` au démarrage pour un compagnon de l'arbre avec des réglages versionnés, même avant l'exclusion de `.atelier/`.
- Décision 3 : le texte de sortie de `setup` n'est contraint que par l'absence de « ajouté aux dossiers additionnels ». Écarté : interdire tout mention du compagnon ou des dossiers additionnels, que la spec ne demande pas.
- Les tests d'AC-8 passent dès l'écriture : dans un worktree lié, le comportement est inchangé (spec §2).

## 2026-12-13 : tranche 4, compagnon de l'arbre dans la configuration de la copie
- Contexte : implémentation de la tranche 4 (implementer) ; `companionInTree(roots)` (`lib/cli/companion-roots.mjs`) compare les racines canoniques par `insideTree` avec la casse de la plateforme, et passe un booléen `nested` aux fonctions pures `copyState` et `copyNotice` ; `setup` (`lib/cli/companion.mjs`) ne lit, ne valide ni n'écrit `settings.local.json` pour un compagnon de l'arbre : il pose seulement l'exclusion de `.atelier/` et, si le fichier n'est pas versionné, celle des réglages locaux.
- Écarté : recalculer `insideTree` dans le module pur, parce qu'il faut les chemins canoniques, lus sur le disque ; valider quand même `settings.local.json` pour un compagnon de l'arbre, parce qu'atelier n'y écrit plus et qu'un JSON invalide n'y bloque rien.
- Conséquence : un compagnon de l'arbre non exclu fait toujours demander `/atelier:init` au démarrage, réglages versionnés compris, jamais `/add-dir` (décision 2 des tests). Un worktree lié (AC-8) a son compagnon hors de son arbre et garde le chemin d'avant. Le plan nomme le paramètre `inTree`, le code `nested` : sans conséquence.

## 2026-12-13 : tranche 4, point du contrôle de surapprentissage
- Contexte : premier passage, aucun bloquant, une correction directe (OD14) ; le relecteur de tests a soumis une décision sur le test ajouté, Didier a choisi l'option A.
- OD14 : avec un compagnon de l'arbre et des réglages locaux versionnés, `setup` ajoutait `.claude/settings.local.json` à `info/exclude` (git `check-ignore` sort en 1 sur un fichier suivi) et annonçait « exclu de git ». Tests rouverts (Claude) bddfbad, test ajouté 5e5f100 (aucune mention de `settings.local.json` dans `info/exclude` ni dans la sortie, option A), gel 52606e5 ; l'exclusion n'est posée que pour un fichier non versionné. Commentaire de `copyNotice` corrigé (information du contrôleur).
- Écarté : option B, figer le test sur la seule forme actuelle de la ligne et du message.
- Informations sans traitement : `skills/init/SKILL.md` décrit encore `setup` comme refusant des réglages versionnés et ajoutant toujours le compagnon aux dossiers additionnels : à reprendre en tranche 7 (AC-10).

## 2026-12-13 : RD8, exclusion des réglages locaux pour un compagnon de l'arbre (revue 1 de la tranche 4)
- Contexte : `setup` excluait `.claude/settings.local.json` et l'annonçait « exclu de git » même absent, pour un compagnon de l'arbre où atelier n'écrit plus ce fichier.
- Décision (Didier, option « B réduite ») : sans fichier, `setup` ne l'exclut ni ne l'annonce ; un fichier présent et non suivi reste exclu, pour garder `git status` propre (premier test figé d'AC-7). Tests rouverts c50167f, test ajouté 099a603, gel 1a9ba59, code ffcf6f7.
- Écarté : ne plus jamais l'exclure (B complète), qui modifiait une assertion figée et laissait le fichier visible dans `git status` ; garder l'exclusion inconditionnelle (A).
- Conséquence : si Claude Code crée `.claude/settings.local.json` après `setup`, le fichier apparaît non suivi dans `git status` jusqu'à un nouveau `setup` ; un `git add -A` pourrait le commiter.

## 2026-12-13 : tranche 5, refus de `prepare` hors AC-4 (relecture des tests)
- Contexte : le §2 dit que la préparation refuse les mêmes emplacements que `register` (le projet, un dossier qui le contient, `.atelier` lui-même, un chemin sous le dossier git…), mais AC-4 ne nomme que le worktree lié ; sans test, un `prepare <projet>/.atelier` qui poserait `/.atelier/` passerait.
- Décision (Didier, option A du relecteur de tests) : un test sans étiquette d'AC dans `companion-prepare.test.mjs` (`.atelier` lui-même, sous `.git`, le projet, un dossier qui le contient : sortie ≠ 0, aucune ligne posée, projet intact).
- Écarté : amender AC-4 pour y nommer ces refus (trace plus propre, amendement de plus) ; ne rien tester (refus vus seulement en revue).
- Contrat fixé par les tests : `prepare` imprime le chemin préparé sur la dernière ligne de sa sortie standard ; `create` reçoit la configuration sur l'entrée standard et crée les dossiers `workItemsDir` et `adrDir` qu'elle nomme.

## 2026-12-13 : tranche 5, implémentation de `prepare` et `create`
- Contexte : implémentation de la tranche 5 (implementer) ; `atelier companion prepare` dans le nouveau `lib/cli/companion-prepare.mjs`, `atelier companion create` dans le nouveau `lib/cli/companion-create.mjs`, fonction pure `skeletonFolders` (`lib/companion.mjs`), option `assumeIgnored` de `placementOf` (`lib/cli/companion-place.mjs`) pour juger un emplacement que `prepare` va exclure.
- Écart au plan : `prepare` ne vit pas dans `lib/cli/companion-place.mjs` mais dans `lib/cli/companion-prepare.mjs`, parce que `canonicalPath` vient de `companion-roots.mjs`, qui importe `companion-place.mjs` (cycle d'import). `NO_PROMPT_ENV` et `runGit` ne sont pas déplacés vers `lib/cli/common.mjs` : `create` ne fait aucun accès réseau ; le déplacement revient à la tranche 6 (`clone`).
- Exclusion : la source de la règle qui ignore le dossier est lue par `git check-ignore -v -z --stdin` (`-z` n'existe qu'avec `--stdin`, et les chemins ne sont pas cités) ; elle compte comme « du projet » (dépend de la branche) si elle est dans l'arbre de la racine et hors du dossier git commun, `.gitignore` imbriqués compris.
- Écarté : échapper les caractères de motif dans la ligne posée (le test figé de `[x]` attend une erreur) ; `--literal-pathspecs` (déjà écarté en OD2).

## 2026-12-13 : tranche 5, points du contrôle de surapprentissage
- Contexte : premier passage, aucun bloquant ; OD15 à OD18 en corrections directes, OD19 à OD21 soumis à Didier, qui a suivi les trois recommandations (option A) ; relance : OD22 et OD23 en corrections directes. Tests rouverts (Claude) 01fe34f, tests ajoutés 0e91d69, gel 049759c.
- OD15 : un `core.excludesFile` nommé `.gitignore` était pris pour le `.gitignore` du projet (ligne en trop) : la source se juge par sa position (voir ci-dessus).
- OD16 : un emplacement qui existe sans être un dossier est refusé avant toute écriture ; un échec de création du dossier après la pose remet `info/exclude` en l'état.
- OD17 : tests du retour arrière d'`info/exclude` et de `skeletonFolders` ajoutés (et, après relecture des tests, fichier non suivi ou ignoré, `.gitignore` imbriqué, saut de ligne dans le nom, `create` hors du compagnon, cas où `create` réussit).
- OD18, OD22, OD23 : messages véridiques (git sans réponse distingué d'un refus, « laissé vide » seulement si le nettoyage a réussi, retrait de ligne annoncé seulement s'il y en avait une, cause d'une ligne inopérante : règle « !… » du projet ou caractère du nom).
- OD19 (Didier, option A) : un emplacement de l'arbre dont le chemin relatif contient `*`, `?`, `[` ou `\` est refusé d'emblée, faute de quoi la ligne posée exclurait aussi d'autres dossiers du client. Écarté : échapper ces caractères (amendement d'AC-4) ; ne rien faire.
- OD20 (Didier, option A) : `create` refuse un emplacement de l'arbre du dépôt de lancement que git n'ignore pas (un fait inconnu vaut refus, OD3), avec un renvoi à `prepare`. Écarté : laisser la règle à la skill (ADR 0026). Limite : lancé depuis un worktree lié, `create` juge l'emplacement par rapport à ce worktree, pas à la copie principale ; la skill prépare toujours avant de créer.
- OD21 (Didier, option A) : le commit initial d'un compagnon a pour sujet `chore: initialise le compagnon atelier`, sans identifiant (aucun chantier n'existe encore). Écarté : faire passer l'identifiant d'un chantier par la skill.
- Informations sans traitement : un `workItemsDir` avec `.git` ailleurs qu'en tête est rejeté par `git add`, dossier vidé ; `create` sur un lien cassé annonce un nettoyage incertain alors que rien n'a été écrit (rare).

## 2026-12-13 : tranche 5, dossier ignoré à la fois par `info/exclude` et par un `.gitignore` versionné (relecture des tests)
- Contexte : `git check-ignore -v` ne rend que la règle qui décide, et un `.gitignore` passe avant `info/exclude` : `prepare` pose alors une ligne, alors qu'AC-4 dit « aucune » quand le dossier est déjà ignoré par `info/exclude` ou l'exclusion globale.
- Décision (Didier, option B du relecteur de tests) : tolérer cette ligne en double, sans danger, comme le prévoyait le plan.
- Écarté : interroger chaque source pour ne rien poser (option A : un git de plus, plus de code, une réouverture des tests).

## 2026-12-13 : tranche 5, décisions de la revue 1
- Contexte : aucun bloquant ; RD13 à RD16 corrigés directement (supervision light) ; RD9 à RD12 soumis à Didier, qui a suivi les quatre recommandations (option A).
- RD9 (Didier, option A) : le §2 de la spec est amendé pour décrire l'ordre du code (juger, poser, rejuger, puis créer le dossier : un échec ne laisse rien). Écarté : une entrée ici seulement (spec signée fausse) ; ne rien faire.
- RD10 (Didier, option A) : `create` applique les refus d'emplacement de `prepare`, jugés par rapport à la copie principale, même lancé depuis un worktree lié ; tests ajoutés. Remplace la limite consignée pour OD20. Écarté : documenter que `create` suppose un emplacement préparé ; ne rien faire (un dépôt git resterait dans `.atelier`).
- RD11 (Didier, option A) : le commit initial prend le sujet de la skill init, `chore(atelier): install atelier`, au lieu de celui d'OD21 (en français, différent de la skill). Écarté : aligner la skill en tranche 7 ; ne rien faire.
- RD12 (Didier, option A) : les tests de la tranche 5 se rangent par comportement à la réouverture des tests de la tranche 6, comme RD5 et RD7 (ligne du plan). Écarté : rouvrir maintenant (un gel de plus) ; ne rien faire.

## 2026-12-13 : tranche 5, correction de RD10 et points du contrôle de surapprentissage
- Contexte : RD10 corrigé (cfcfc04) ; la partie commune à `prepare` et `create` (racine, disposition du dépôt, copie principale) est extraite dans `projectOfCommand` de `lib/cli/companion-prepare.mjs` (`lib/cli/companion-place.mjs` ne peut pas importer `canonicalPath` sans cycle). Hors dépôt git, `create` accepte (aucun arbre à protéger) ; un dépôt que git ne sait pas décrire vaut refus (OD3). Tests rouverts (Claude) 5d1ae70, tests 4b24e4d, gel 0899c39 ; commit validé par Didier.
- OD24 (correction directe) : le renvoi à `prepare` n'accompagne que le refus d'un emplacement dont l'exclusion est le seul obstacle (`placementOf` avec `assumeIgnored` rend null).
- OD25 (correction directe) : test ajouté, les refus de `create` arrivent avant toute écriture (pas de « Création du compagnon impossible »).
- OD26 (Didier, option A) : `create` accepte encore (a) un chemin de l'arbre à caractère de motif déjà ignoré par une règle plus large, que `prepare` refuserait, et (b) un dossier ignoré par le seul `.gitignore` du projet, dont l'exclusion dépend de la branche. Limites assumées : ces cas ne viennent que d'un appel direct de la CLI, la skill prépare toujours avant de créer. Écarté : reprendre le refus des caractères de motif (B) ; exiger en plus une exclusion indépendante de la branche (C).
- La limite consignée pour OD20 (create depuis un worktree lié juge par rapport au worktree) disparaît.


## 2026-12-14 : tranche 6, décisions de la relecture des tests
- Contexte : RD12 de la revue 1 de la tranche 5 traité en tête de tranche (tests de `prepare` et `create` rangés par comportement, 8d32806) ; le relecteur de tests a relevé 4 corrections directes (faites : askpass exécutable avec témoin et `GIT_TERMINAL_PROMPT=0` vérifié, identifiants distinctifs, masquage sur deux messages de plus, commande manuelle complète sur une ligne) et 3 décisions, où Didier a suivi les recommandations.
- D1 (Didier, option A) : le clonage refuse, sans rien écrire, un emplacement que la préparation refuserait, comme la création (RD10) ; spec amendée (AC-9, §2), tests ajoutés. Écarté : consigner que `clone` suppose un emplacement préparé (un appel direct laisserait un dépôt git dans l'arbre du client) ; ne rien faire.
- D2 (Didier, option A) : la borne de 60 s n'est testée que par la valeur de `CLONE_LIMIT_MS` (un délai court prouve la coupure) ; son emploi par la commande est vérifié en revue de code. Écarté : un test qui laisse un ssh lent tourner 9 s (coût de la suite, EPIC-55).
- D3 (Didier, option A) : les deux tests sur `notes/[x]` de `prepare` sont fusionnés en un seul, sans perte d'assertion. Écarté : garder le doublon.
- Information : la CLI de la branche n'a pas `record-review` (FEAT-109 non fusionné) : le passage du relecteur de tests n'est pas tracé dans la spec.

## 2026-12-14 : tranche 6, construction et points du contrôle de surapprentissage
- Contexte : `NO_PROMPT_ENV` et `runGit` déplacés de `lib/cli/commit-docs.mjs` vers `lib/cli/common.mjs` ; `atelier companion clone`, `cloneCompanion` et `CLONE_LIMIT_MS` dans `lib/cli/companion-create.mjs`, `maskedAddress` dans `lib/companion-place.mjs`. Premier passage : aucun bloquant, OD27 à OD29 en corrections directes, OD30 à OD32 soumis à Didier, qui a suivi les trois recommandations ; relance : OD33 et OD34 en corrections directes, OD35 soumis à Didier. Tests rouverts 263e027 (Didier) puis 8389069 (Claude), tests 95875c4 et 70f4311, gels 7e20224 et 5f68788.
- Implémentation : le `runGit` local de `companion-create.mjs`, qui lève une exception, est renommé `gitOrThrow` (conflit de nom avec celui de `common.mjs`) ; l'environnement d'une commande git distante sans question est construit par `remoteEnv` (`lib/cli/common.mjs`), commun au clonage et au push du compagnon (écarté : corriger deux copies qui divergeraient) ; un emplacement absent est créé avant le clonage ; le refus « n'est pas un dossier » reste le premier.
- `maskedAddress` ne masque que la partie `utilisateur:secret@` (ou le seul jeton) d'une adresse http(s) ou ftp ; l'utilisateur de `ssh://git@hôte` ou `git@hôte:` n'est pas un secret et reste, pour que la commande manuelle soit exacte.
- D2 : `commandClone` passe `CLONE_LIMIT_MS` à `cloneCompanion`, qui l'a aussi pour valeur par défaut (vérifié par le contrôle de surapprentissage).
- OD27 (correction directe) : `git clone` est lancé depuis le dossier de lancement, pour qu'une adresse relative se lise comme l'utilisateur l'a tapée ; une adresse ssh courte `hôte:chemin` n'est pas transformée.
- OD28 (correction directe) : le refus d'un emplacement interdit passe avant le refus « non vide », dans `clone` et dans `create` : un `.atelier/` non vide n'invite plus à être vidé.
- OD29 (correction directe) : le message d'échec distingue le délai dépassé de git introuvable.
- OD30 (Didier, option A) : au délai dépassé, git et ssh abandonnent d'eux-mêmes un transfert bloqué (`GIT_HTTP_LOW_SPEED_LIMIT=1000` et `GIT_HTTP_LOW_SPEED_TIME=60` sauf réglage de l'utilisateur ; ssh `-o ConnectTimeout=30 -o ServerAliveInterval=15`), clonage seulement, pour que les fils de git tués ne survivent qu'une minute environ. Écarté : tuer le groupe de processus (commande asynchrone, ADR 0033) ; documenter la limite.
- OD31 (Didier, option B) et OD34 (correction directe) : la commande ssh suit l'ordre de git (`GIT_SSH_COMMAND`, puis `core.sshCommand`, puis `GIT_SSH`) ; les deux premières reçoivent `-o BatchMode=yes`, un programme `GIT_SSH` seul reste intact. Écarté : documenter qu'un `GIT_SSH_COMMAND` peut encore demander une phrase de passe.
- OD32 (Didier, option A) : un emplacement absent créé par le clonage reste vide après un échec, comme pour la création. Écarté : retirer le dossier créé.
- OD33 (correction directe) : le push du compagnon (`commit-docs`) passe lui aussi par `remoteEnv` : un `GIT_SSH_COMMAND` de l'utilisateur y reçoit `-o BatchMode=yes`, ce qui remplace sur ce point la décision OB5 de FEAT-52 (« tels quels »). Conséquence : une commande ssh qui n'est pas OpenSSH (`plink`), en `core.sshCommand` comme en `GIT_SSH_COMMAND`, fait échouer le push et le clonage ; la ligne des limites du site (projet/compagnon.md) s'élargit en tranche 7.
- Informations sans traitement : une adresse ou un chemin avec `$`, `"` ou `&` donne une commande manuelle fausse dans un shell (seuls les espaces sont cités) ; après un délai dépassé, un fils de git peut encore écrire un instant après le nettoyage ; `commit-docs` garde son message « délai dépassé ou git indisponible ».
- OD35 (Didier, option B) : le clonage lit `core.sshCommand` dans la configuration du dépôt de lancement, locale comprise, alors qu'un `git clone` manuel ne lit pas celle du projet : gardé (même forge, même clé), dit par un commentaire de `remoteEnv`. Écarté : imiter `git clone` en lisant la configuration hors de tout dépôt (on perdrait la clé du projet).

## 2026-12-14 : tranche 6, fusion de main et contrôle de surapprentissage tracé
- Contexte : main fusionné (d2d5a9e : FEAT-109, FIX-118, FEAT-89), conflit d'ajouts dans `review-companion.test.mjs` résolu en gardant les deux blocs. FEAT-109 exige une section de revue dans `review.md` avant `set-reviewed` : tests rouverts (Didier), une ligne `writeReview` ajoutée avant chaque `set-reviewed` qui doit réussir dans les deux tests AC-6, sans toucher aux assertions (f37780b, regel 61da4aa). Le passage du contrôle de surapprentissage, que la branche ne pouvait pas tracer pendant la construction, est relancé et tracé (90722dc) : aucun bloquant, un point.
- OD36 (Didier, corriger) : `maskedAddress` s'arrêtait au premier `@`, et `https://user:p@ss@hôte/…` laissait voir la fin du secret ; le masque va désormais jusqu'au dernier `@` avant le premier `/`, espace, guillemet, `?` ou `#`, comme git lit l'adresse. Tests rouverts (Didier), test 37d03f9 (dont un `@` du chemin non touché et une phrase de git), gel. Relance du contrôle : rien à signaler. Écarté : laisser le point à la revue ; l'écarter (adresse non conforme, la norme impose `%40`).
- Informations sans traitement : un secret qui contient un `/`, `?`, `#` ou une espace bruts n'est toujours pas masqué (git le lit alors comme un chemin) ; un `@` collé sans séparateur après une adresse sans `/` élargit le masque à l'hôte, sans fuite.

## 2026-12-14 : tranche 6, points de la revue 1
- RD12 réglé (8d32806, et la fusion D3 1a6db3c). RD21 (Didier, option B) : les tests du clonage, encore rangés en partie par point de contrôle, se rangent à l'identique en tête de la tranche 7 (ligne du plan), comme RD5, RD7 et RD12. Écarté : ranger maintenant ; ne rien faire.
- RD19 (Didier, option A) : la règle de l'environnement d'une commande git distante devient la fonction pure `remoteEnvironment` de `lib/remote.mjs`, testée cas par cas (ordre ssh, clonage borné, push non borné, réglages de lenteur de l'utilisateur) ; `remoteEnv` (`lib/cli/common.mjs`) ne fait plus que lire l'environnement et `core.sshCommand`. Écarté : des tests de CLI seuls (B) ; ne rien faire (C).
- RD20 (Didier, option C) : `maskedAddress` passe de `lib/companion-place.mjs` à `lib/remote.mjs`, dans la même réouverture ; seuls l'import et le préfixe des appels changent dans les tests figés.
- Relecture des tests (Didier, recommandations suivies) : un test de `commit-docs` vérifie que le push du compagnon ajoute `BatchMode` à la `GIT_SSH_COMMAND` de l'utilisateur, sans borne de temps (OD33, test étiqueté FEAT-52 AC-18) ; « sauf réglage de l'utilisateur » d'OD30 désigne les variables d'environnement `GIT_HTTP_LOW_SPEED_*` seulement : un réglage `http.lowSpeed*` de la configuration git est écrasé au clonage. Écarté : lire aussi la configuration git (deux lectures de plus pour une borne déjà large).
- OD37 et OD38 (corrections directes) : en-tête de `lib/remote.mjs` mis à jour ; cette entrée.

## 2026-12-14 : tranche 7, tests
- Main fusionné (19e65d8 : FEAT-79, 0.35.0) : la version minor de la tranche visera 0.36.0.
- RD21 rangé à l'identique (réouverture décidée par Didier, c9d0ada) : `companion-clone-arguments.test.mjs` réparti entre `companion-clone-ssh.test.mjs` et `companion-clone.test.mjs`, `preparedProject` partagé dans `helpers-companion.mjs`, refus de `create` réunis, tests de `maskedAddress` dans `remote.test.mjs` (les constantes `USER`, `SECRET`, `LEAK` y sont recopiées plutôt que d'importer `helpers-clone.mjs` dans un test de logique pure).
- Tests d'AC-10 dans `docs.test.mjs` (fichier de domaine des consignes de skills) plutôt que dans un `docs-companion.test.mjs` nouveau qu'annonçait le plan : le fichier reste sous 400 lignes.
- Relecture des tests (Didier, option A pour les trois) : D1 la configuration de `create` doit passer sur l'entrée standard après l'argument entier (`create "<compagnon>"` seul ne suffit plus) ; D2 aucun `git … add -A|--all` dans toute la skill, quelle que soit l'écriture de `-C` ; D3 la variante compagnon ne contient plus de `git init "<compagnon>"` (création à la main). Écarté : geler tels quels (le test D1 passait sans entrée standard).

## 2026-12-14 : tranche 7, construction et points du contrôle de surapprentissage
- Contexte : variante compagnon de la skill init réécrite (préparation en C2, création par `atelier companion create` avec la configuration sur l'entrée standard, clonage par `atelier companion clone`, rappel du remote, plus aucune création à la main ni `git add -A`) ; site mis à jour (`projet/compagnon.md`, `reference/commandes.md`, `reference/configuration.md`, `reference/limites.md`, `projet/installation.md`) ; version 0.36.0. Premier passage du contrôle : un bloquant, six corrections directes, une décision ; relance : deux corrections directes, une décision.
- OB6 (Didier, corriger) : AC-11, rattaché à la tranche, n'était pas couvert : quatre limites ajoutées (recherche depuis la racine, compagnon non poussé perdu avec sa copie, outils qui ne lisent pas l'exclusion de git, worktree lié), marche manuelle de déplacement vers `.atelier/companion/`, `.atelier/**` nuancé dans la configuration (un compagnon rangé dessous y échappe), réserve sur la suppression de `.atelier/` à l'installation.
- OD39 à OD44 (corrections directes) : contrôles qui parcourent tout le dossier signalés en C3, avant que `create` commite la configuration ; en-tête de C4 aligné sur C1 (même emplacement, dossier absent ou vide) ; refus de `prepare`, `create` et `register` décrits comme le code les applique ; limite ssh fusionnée (push et clonage, `core.sshCommand` comme `GIT_SSH_COMMAND`) ; `/add-dir` et `additionalDirectories` non rappelés pour un compagnon dans l'arbre ; ordre des étapes d'init sur le site aligné sur la skill.
- OD45 (Didier, option A) : deux tests d'AC-10 ajoutés (réouverture, test 95d9c77) : appel de `prepare` avec son emplacement dans la section C2, et signalement des contrôles avant le premier `atelier companion create` ; la relecture des tests a fait exiger la forme d'un appel (`prepare` suivi d'un argument), conformément à l'option choisie. Pour satisfaire le second, la puce « Dossier introuvable » de C1 renvoie à la préparation de C2 et à la création de C4 sans écrire les commandes (Claude). Écarté : viser le seul `create` de la section C4 (on ne verrait plus un renvoi placé avant le signalement).
- OD46 (correction directe) : la reformulation de C1 avait perdu le `git init` d'un dossier ordinaire non vide ; rétabli, avec l'exemple juste (dossier qui n'est pas un dépôt git et contient des fichiers).
- OD47 (Didier, option A, validée avec le commit) : `clone` a les deux souplesses de `create` (OD26) : la limite du site et la ligne de `clone` le disent. Écarté : aligner le code de `create` et `clone` sur `prepare` (hors tranche ; possible suite au bilan).
- OD48 (correction directe) : la marche de déplacement fait lancer `prepare` sans condition (il accepte un dossier existant et pose l'exclusion s'il le faut), pour ne pas dépendre d'un `.gitignore` lié à la branche.
- Informations traitées au passage : redondance de la page du compagnon, sous-modules en puce à part, « dossier laissé vide » limité à l'échec du clonage, worktrees liés dans la marche de déplacement.

## 2026-12-15 (Claude) : revue du chantier, corrections directes
- RD29 (354c7b6) : la skill init cite l'ADR 0039 (qui remplace 0016) pour le refus de plusieurs dépôts sur un compagnon ; la skill follow-ups dit que le chemin du bilan est complet pour un compagnon, même rangé dans l'arbre du projet.
- RD30 (2f664d4) : `create` et `clone` partagent `emptiedPlace` (même phrase de nettoyage) ; `prepare` emploie le `pathspec` exporté de `lib/cli/companion-place.mjs`, au lieu d'en recopier la règle, y compris pour le refus des caractères de motif.
- RD31, vérifications de la spec faites au commit 354c7b6 : `npm ci && npm run build` du site réussit (AC-11) ; mesure `npm run measure:tests` du reviewer au commit 607b1ad : suite complète en série 225 à 234 s, fichiers du chantier de 0,7 s (`companion-clone-ssh`) à 5,1 s (`next-step-companion`) (§6 Performance).

## 2026-12-15 : revue du chantier, décisions
- RD28 (Didier, option A) : AC-2 amendé (d608138) ; le refus d'un compagnon qui est le projet ou qui le contient dit « ni le même dossier, ni un dossier qui le contient » (3514fb4), sans plus énoncer la règle de l'ADR 0016. Écarté : suite au bilan (B), ne rien faire (C).
- RD32 (Didier, option B) : suite au bilan : `prepare` dira si l'emplacement est dans l'arbre du projet et s'il a posé une exclusion, pour que la skill init ne juge plus elle-même (ADR 0026). Écarté : corriger maintenant (sortie publique, tests à rouvrir, pour un risque rare et bruyant) ; ne rien faire.
- RD33 (Didier, option A) : tests rouverts, le test d'AC-2 du refus du projet ou d'un dossier qui le contient est renommé et vérifie que le message ne parle plus de l'arbre ; la relecture des tests a fait élargir l'assertion d'absence de « dans son arbre » à « arbre » (correction directe, Claude). Écarté : vérifier la clause en revue seulement (B) ; ne rien faire (C).

## 2026-12-15 : relecture de l'ADR 0039 avant acceptation
- AD5 à AD8 (Didier, tout corriger) : titre resserré (« à côté du projet ou dans un dossier qu'il ignore », au lieu de « à n'importe quel emplacement », six emplacements restant interdits) ; raisons des interdits « ignoré par git », « fichiers suivis » et « dossier git » ajoutées au Contexte ; conséquence du déplacement du projet (registre en chemins absolus) ; chantiers d'origine FEAT-52, FEAT-111. Aucun bloquant.

## 2026-12-15 : ADR 0039 acceptée par Claude
