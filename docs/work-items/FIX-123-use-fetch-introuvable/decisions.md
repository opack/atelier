# Décisions : FIX-123 atelier use récupère le remote quand le chantier est introuvable

<!-- Une entrée par décision, au moment où elle est prise. Court et brut : c'est un journal.
Une décision qui s'impose aux chantiers suivants (portée projet) devient un ADR proposé, créé au moment de la décision (pas à la clôture) par la recette de `/atelier:plan` §5 étape 4 (récupération du remote, `atelier adr new <slug> '<titre>'`, commit et push du seul ADR) ; l'entrée porte la ligne `- Portée : projet, ADR NNNN`, et l'utilisateur l'accepte ou le rejette par `/atelier:adr NNNN` avant la clôture.
Une entrée écrite par l'IA sans accord de l'utilisateur, à tout niveau de supervision, porte `(Claude)` après la date : `## AAAA-MM-JJ (Claude) : …` ; une entrée sans ce marqueur porte un accord humain.
-->

## 2026-12-17 : la récupération du remote se fait dans la CLI, seulement sur le chemin introuvable
- Contexte : en session cloud, `use X` refuse un chantier dont la branche n'est pas encore récupérée (cas réel : TEC-71).
- Écarté : une action `fetch` rendue à la skill (seconde passe que la règle des skills traite comme une erreur) ; un fetch systématique à chaque `use` (réseau à chaque commande, échec hors ligne).
- Conséquence : un écart à l'alternative rejetée de l'ADR 0026, justifié dans l'ADR proposé à la conception (SD1).

## 2026-12-17 : `move` reçoit la même récupération que `use`
- Contexte : question du cadrage ; `move` a le même chemin introuvable, et une cible absente des refs connues est créée en local.
- Écarté : `use` seulement (le conseil `/atelier:move` de `use` mènerait à un `move` qui échoue en cloud).
- Conséquence : AC-11 et AC-12 ; l'ADR 0050 n'est pas modifié, un ADR le complète (SB2).

## 2026-12-17 : clone superficiel, refus avec remède, pas d'approfondissement d'office
- Contexte : une session cloud démarre sur un clone superficiel ; un test d'ancêtre sur un historique tronqué répond « non » sans erreur.
- Écarté : `git fetch --unshallow` lancé par la CLI (téléchargement lourd sur un gros dépôt, sans accord).
- Conséquence : AC-13, le refus ajoute le conseil quand le dépôt est superficiel et que le refus repose sur un test d'ancêtre (SD4).

## 2026-12-17 : relecture de la spec, SB1, SB2, SD1 à SD7 corrigés aux réponses par défaut
- Contexte : relecture par spec-critic avant signature.
- SB1 : en compagnon, aucun fetch du compagnon (ADR 0018) ; fetch du projet quand X est dans le compagnon et sa branche absente du projet (AC-9, AC-10).
- SB2 : l'ADR 0050 n'est pas modifié ; un ADR le complète (AC-14).
- SD1 : fetch encadré (`--quiet`, `--no-prune`, `GIT_TERMINAL_PROMPT=0`, délai borné, sortie standard intacte ; AC-6, AC-8).
- SD2 : fetch aussi avant le refus « branche officielle introuvable » de `use` (AC-3).
- SD3 : fetch avant la création d'une cible de `move` absente des refs connues ; échec du fetch : refus (AC-12).
- SD4 : conseil `--unshallow` sur un clone superficiel (AC-13).
- SD5 : remote de la branche par défaut pour un X inconnu, remote de la règle pour une branche ou une cible connue.
- SD6 : messages sans remote précisés (AC-5) ; le test `[FEAT-119 AC-12]` change par réouverture.
- SD7 : ce journal.

## 2026-12-17 : relance de la relecture, SD8 à SD10 corrigés aux réponses par défaut
- SD8 : `move` récupère le remote dès que la règle rend « introuvable », avant tout refus et tout déplacement « remède » ; compagnon compris (AC-11). Pas `use` sur un `branch:` vide (premier rattachement, après le fetch de `/atelier:new`).
- SD9 : délai propre au fetch, constante de 60 secondes ; délai dépassé : refus qui le dit ; options de git vérifiées par un test (AC-6). Écarté : le délai de 8 secondes du push de `commit-docs`, trop court pour un premier fetch en cloud.
- SD10 : après le fetch, `move` avec cible se conduit comme si la cible avait été connue (bascule, avance rapide ou refus) ; plusieurs remotes sans choix : refus (AC-12).


## 2026-12-17 : conception, la décision pure demande la récupération
- Contexte : `/atelier:plan`, proposition du planner.
- Retenu : `decideUse` et `decideMove` rendent une demande de récupération sur le chemin introuvable ; la CLI récupère, relit, vide le cache de la ref de base et redécide une fois.
- Écarté : un prédicat `needsFetch` appelé avant la décision (recopie de ses conditions).
- Modules `lib/pointer-fetch.mjs` et `lib/cli/pointer-fetch.mjs` ajoutés à la liste des fichiers de la spec : `pointer.mjs` est à 399 lignes (règle des 400 lignes).
- Le message d'erreur de git cité passe par `maskedAddress` (jeton possible dans l'URL du remote).

## 2026-12-17 : deux tranches
- Contexte : le planner proposait 7 tranches ; jugé disproportionné pour un FIX.
- Retenu : 1. socle et tout `use`, compagnon compris (AC-1 à AC-10) ; 2. `move`, clone superficiel, skills et site (AC-11 à AC-14). Le socle (boucle, cache, effet sur les tests de FEAT-119) est revu avant que `move` s'appuie dessus.
- Écarté : une seule tranche (diff trop gros, dérive et relecture survolée) ; trois tranches ou plus (cycles complets pour des variations d'argument d'une même boucle).

## 2026-12-17 : `use` et `move` récupèrent le remote sur le chemin introuvable
- Contexte : SB2 de la relecture ; la conséquence « `move` ne récupère pas le remote » de l'ADR 0050 et l'alternative rejetée de l'ADR 0026 sont touchées.
- Décision : récupération une fois, seulement sur le chemin introuvable, remote de la règle du remote, sans compagnon, sans élagage, sans approfondissement d'office.
- Portée : projet, ADR 0052

## 2026-12-17 : relecture de l'ADR 0052, AB1 et AD1 à AD4 corrigés aux réponses par défaut
- AB1 : le Contexte cite le précédent de `commit-docs` (commit et push du compagnon, ADR 0018) ; la conséquence ne prétend plus que toute autre commande git qui agit reste à la skill.
- AD1 : le conseil `git fetch --unshallow` quitte la Décision pour les Conséquences ; la borne « jamais d'approfondissement d'office » reste.
- AD2 : l'exception du premier rattachement d'un `branch:` vide est écrite dans la Décision, sa limite dans les Conséquences.
- AD3 : le remote est celui de la branche cherchée quand elle est nommée, sinon celui de la branche par défaut.
- AD4 : la Décision ne dépend plus d'une liste de cas « introuvable » ; elle couvre la cible présente seulement sur des refs écartées (amendement du 2026-12-17).

## 2026-12-17 : ADR 0052 acceptée par Opack

## 2026-12-17 : relecture des tests de la tranche 1
- Décisions de l'utilisateur sur les tests : U1, l'assertion `/git fetch/` du test `[FEAT-119 AC-12]` retirée (AC-5, prévu au §4) ; U2, ce test renommé « … refuse en le disant » ; U3, `companionWorld()` redirige `https://github.com/client/app.git` vers un dépôt nu local (`url.<nu>.insteadOf`), pour qu'aucun test ne récupère sur le réseau. Écarté : rouvrir les tests compagnon un par un (plus lourd, même effet) ; ne rien faire (fetch réseau en CI).
- Corrections directes de test-reviewer T1 à T5 faites (refus qui citent l'issue de la récupération, cas SD2, `branch:` vide sans récupération, `GIT_TERMINAL_PROMPT=1` forcé dans le test, fetch comptés par la trace de git).
- Délai de 60 s transmis à `runGit` : aucun test ne le prouve (le traçage de git ne voit pas le délai de Node) ; point relu ligne à ligne à la revue de la tranche. Écarté : un lanceur de git injectable dans `fetchRemote` (interface et code pour un seul test) ; un remote qui ne répond pas (60 s par lancement de la suite). Même traitement que `CLONE_LIMIT_MS`.

## 2026-12-17 : choix d'implémentation de la tranche 1 (validés avec le commit de la tranche)
- `decideUse` prend `fetched` à `undefined` par défaut : seul `null` demande la récupération, les appels existants (dont `decideMove`, qui appelle `unknownRefusal(id)`) gardent leur conduite. Écarté : `null` par défaut (tous les appelants purs demanderaient un fetch).
- `unknownRefusal` déplacée à l'identique dans `lib/pointer-fetch.mjs` avec le bloc de refus « branche officielle introuvable », et ré-exportée par `pointer.mjs` (importée par `pointer-move.mjs`) : `pointer.mjs` reste à 399 lignes. La tranche 2 n'a plus de marge dans `pointer.mjs`.
- Le cache de la ref de base est vidé après toute tentative de récupération, réussie ou non ; le cache des remotes est gardé (un fetch ne change pas la liste des remotes).
- « Pas de récupération quand `branch:` est vide » ne vaut que pour X présent dans l'arbre courant ; X absent de l'arbre et connu ailleurs avec un `branch:` vide déclenche la récupération (ce n'est pas un premier rattachement dans l'arbre).
- Échec sans stderr : `error.message`, puis `code <status>` ; seul `ETIMEDOUT` donne `timeout`.

## 2026-12-17 : vérification de surapprentissage de la tranche 1
- OD1 : commentaire du cache de la ref de base devenu faux (`lib/cli/identifiers.mjs`), corrigé.
- OD2 : refus après un fetch raté, point final et erreur de git sur une ligne ; option a (point final, lignes aplaties) retenue par l'utilisateur. Écarté : ne citer que la première ligne `fatal:` (perte de la cause), ne rien faire. Tests rouverts, test ajouté puis renforcé (T6, test-reviewer), regelés au commit e31395e ; aplatissement dans `fetchNote` (`lib/pointer-fetch.mjs`), `fetchFailure` garde le message brut.
- Relance : rien de bloquant ni de nouveau point. Informations : une erreur de git qui finit par « ? » ou « ! » donne « ?. » ; un refus après une récupération sans message (`no-remote`, fetch réussi) ne dit pas pourquoi aucune récupération n'a eu lieu.

## 2026-12-17 : relecture des tests de la tranche 2
- Décisions de l'utilisateur sur les tests figés de FEAT-119 : D1, le bloc « création avec plusieurs remotes sans choix » de `[FEAT-119 AC-22]` retiré (contredit AC-12 et SD10 ; le cas est repris dans le sens d'AC-12 par les tests de la tranche) ; D2 et D3, `[FEAT-119 AC-21]` et `[FEAT-119 AC-25]` montent un `origin` nu distinct (`clonedRepository()`) pour garder leur scénario malgré la récupération, assertions inchangées. Écarté : laisser ces tests récupérer depuis le dépôt lui-même (scénario faussé : la branche « en retard » serait rattrapée).
- Corrections directes de test-reviewer (cinq points, sans numéro) : `move` récupère aussi sur les chemins « absent de la branche courante » et « inconnu » ; issues `failed`, `timeout` et `remote-unchosen` d'une cible seulement sur des refs écartées, et cas CLI à deux remotes sans `origin` ; conseil `--unshallow` après une récupération ; cas négatif de `use` dans un clone superficiel ; `move` sans cible trouvé du premier coup ne récupère pas.

## 2026-12-17 : choix d'implémentation de la tranche 2 (validés avec le commit de la tranche)
- `move` demande la récupération après le refus « branche par défaut » (indépendant du remote) et avant tous les autres refus et le remède. Écarté : la demander avant ce refus (réseau inutile).
- En compagnon, `move` ne récupère pas quand `branch:` est vide (seule une branche déclarée absente du projet est prévue par la spec).
- Cible absente des refs connues et récupération en échec, délai dépassé ou plusieurs remotes sans choix : refus avec la cause (§4) ; après `no-remote` ou une récupération réussie sans `t`, création comme avant.
- Conseil `--unshallow` : `shallowAdvice` dans `lib/pointer-fetch.mjs`, refus de `pointer.mjs` (branche ambiguë, divergée, `HEAD` qui ne contient pas la version officielle) modifiés sur place, `pointer.mjs` reste à 399 lignes , et le refus compagnon « divergé » aussi (sa divergence est un test d'ancêtre sur le projet, OD3). Écarté : déplacer du code hors de `pointer.mjs`.
- `isShallow` (`git rev-parse --is-shallow-repository`) lu une fois par `use` ou `move`, y compris sur le chemin courant. Écarté : une lecture paresseuse (interface pure plus compliquée pour un coût faible).
- L'avertissement de `move` reprend `fetchNote` : `atelier : Récupération du remote impossible : <cause>`.

## 2026-12-17 : vérification de surapprentissage de la tranche 2
- OD3 : le refus compagnon « divergé » repose sur un test d'ancêtre du projet (`readCompanionOfficial`) et n'avait pas le conseil `--unshallow` (AC-13) ; tests rouverts, test ajouté et renforcé (test-reviewer : refus compagnon exact, `use --here`), regelés au commit 9e63521 ; conseil ajouté chez les deux appelants (`decideUse`, `decideMove`) : `pointer-fetch.mjs` importe déjà `pointer-companion.mjs`, l'inverse ferait un cycle.
- OD4 : `isShallow` lu deux fois par `use` sur le chemin de récupération ; lu une fois avant `decideWithFetch`, comme `move`.
- Informations retenues sans traitement : le refus « version officielle portée seulement par r/b » repose aussi sur un test d'ancêtre mais n'est pas énuméré par AC-13 ; `site/reference/commandes.md` ne nomme pas à part le refus « cible absente dont le remote n'a pas pu être récupéré » ; le repli `absentRefusal(id)` de `decideUnfoundMove` perd la cause (cas qui semble inaccessible).
- Relance après le commit de la tranche (4205f70) : corrections OD3 et OD4 tenues, ni bloquant ni nouveau point.

## 2026-12-17 : écart au plan, conseil `--unshallow` (RD3, revue 1 de la tranche 2)
- Décision de l'utilisateur : la constante partagée avec `mergeBaseMissingMessage` (`lib/integration.mjs`) est écartée ; `shallowAdvice` (`lib/pointer-fetch.mjs`) garde son propre texte. Les deux messages ne mènent pas à la même action (relancer `use` ou `move` ; retrouver la base de revue d'`atelier base`) et changer celui d'`atelier base` sort du périmètre de la tranche.
- Le drapeau `ancestry` prévu au plan est devenu un paramètre `shallow` des décisions pures, lu par la CLI.
- Écarté : partager le texte (message d'`atelier base` modifié hors tranche) ; ne rien faire (écart laissé à la revue du chantier).

## 2026-12-17 (Claude) : mode sans récupération retiré (RD4, revue du chantier)
- La raison de la tranche 1 (« les appels existants, dont `decideMove`, gardent leur conduite ») est tombée avec la tranche 2 : `decideMove` passe aussi `fetched`. `unknownRefusal` ne conseille plus jamais `git fetch` ; `fetched` indéfini veut seulement dire qu'aucune récupération n'est demandée.

## 2026-12-18 : D4, montage de `[FEAT-119 AC-25]` sous git ≥ 2.48 (après la clôture, par débrayage)
- Contexte : la CI de la PR (git 2.56.1, Linux et Windows) échoue sur le test figé `[FEAT-119 AC-25]` de `test/pointer-move-unfound.test.mjs` (« X absent de l'arbre courant et seulement sur des refs d'un remote que la règle ne désigne pas… ») ; il passe avec git 2.43. Depuis git 2.48, `git fetch` crée `origin/HEAD` quand il manque (`remote.<nom>.followRemoteHEAD=create`) ; le test monte `repositoryWithOrigin()`, dont l'`origin` est le dépôt lui-même, sans `origin/HEAD` : la récupération de FIX-123 le crée sur la branche courante (`autre`), qu'atelier lit alors comme branche par défaut.
- Décision de l'utilisateur : monter le test sur `clonedRepository()` (`origin` nu distinct, `origin/HEAD` déjà posé par le clone), comme D2 et D3 ; assertions inchangées (commit d4df135, trailer `Atelier-Bypass`, le chantier étant clos).
- Écarté : empêcher le fetch d'atelier de créer `origin/HEAD` (le code se plierait à un artefact de test : un vrai clone a son `origin/HEAD`) ; un nouveau chantier pour une ligne de montage.
