# Décisions : FEAT-100 Nettoyer les branches locales des chantiers terminés

<!-- Une entrée par décision, au moment où elle est prise. Court et brut : c'est un journal.
Une décision qui dépasse le chantier (choix de lib, convention, architecture) remonte en ADR.

## AAAA-MM-JJ : décision en une phrase
- Contexte : ce qui a posé la question
- Écarté : option, parce que raison
- Conséquence : ce que ça implique pour la suite
-->

## 2026-12-08 : un chantier sous EPIC-73 porte la règle de l'AC-12 et la suppression ; FEAT-91 ne fera qu'afficher
- Contexte : l'AC-12 d'EPIC-73 définit déjà quand une ref est supprimable (FEAT-91, lot 6, brouillon vide), mais EPIC-73 exclut toute suppression ; le besoin est une commande de nettoyage utilisable tout de suite.
- Écarté : compléter FEAT-91, parce qu'il hérite de l'exclusion d'EPIC-73 et attend les lots 4 et 5 ; un chantier hors EPIC-73 avec sa propre règle (statut seul), parce que deux définitions de « supprimable » divergeraient (ADR 0026, qui remplace le 0002).
- Conséquence : amendement d'EPIC-73 (hors périmètre, plan) ; FEAT-91 dépendra de FEAT-100 ; FEAT-90 réutilisera la primitive du commit de fusion.

## 2026-12-08 : la sécurité vient de la comparaison de contenu, pas du seul statut
- Contexte : fusions par squash, `git branch -d` inopérant ; la règle initiale acceptait une branche avec des commits non poussés si son chantier était livré.
- Écarté : le statut `done` seul, parce qu'il ne voit pas un commit fait sur la branche après la fusion, qui serait perdu par `-D`.
- Conséquence : une branche n'est supprimable que si chaque fichier modifié depuis la base commune est identique dans le commit qui a passé le chantier à `done`.

## 2026-12-08 : une branche de chantier `abandoned` est supprimable à la main, jamais nettoyée en masse
- Contexte : un chantier abandonné garde la trace d'une piste écartée, pour ne pas la reproposer sans se reposer la question ; il n'a pas de commit de fusion.
- Écarté : la garder sans recours, parce que l'utilisateur doit pouvoir forcer ; la traiter comme supprimable, parce qu'un nettoyage de masse effacerait cette trace.
- Conséquence : troisième verdict `manual` ; `--delete` sans nom l'ignore, `--delete <branche>` la supprime.

## 2026-12-08 : une branche sans chantier contenue dans la branche de référence est supprimable par `git branch -d`
- Contexte : branches hors convention créées par Orca (`opack/*`), qui pointent sur des commits de `main`.
- Écarté : les signaler seulement, parce qu'atelier vérifie qu'elles sont contenues dans la branche de référence, et que `git branch -d` ajoute une seconde garde (contenance dans leur distante, ou dans `HEAD` sans distante), qui peut refuser : le refus est alors rapporté (SD2).
- Conséquence : `-d` pour elles, `-D` pour les branches de chantier livrées ou abandonnées ; une branche sans chantier non contenue reste gardée.

## 2026-12-08 : la commande ne lance ni `git fetch` ni `git worktree prune`
- Contexte : `[gone]` et la branche de référence dépendent du dernier fetch ; un worktree `prunable` bloque la suppression de sa branche.
- Écarté : un fetch implicite, parce qu'une liste doit rester sans effet de bord et hors ligne, et que l'app de gestion (EPIC-85) gère ses fetchs.
- Conséquence : le skill `/atelier:branches` les propose ; chaque étape reste faisable à la main.

## 2026-12-08 : non disponible dans un compagnon
- Contexte : le commit qui passe un chantier à `done` vit dans le compagnon, sans base commune avec les branches du projet (même limite que l'AC-16 d'EPIC-73).
- Écarté : un repli sur le seul statut, parce qu'il n'offre pas la preuve de contenu (ADR 0011 : pas de cas réel).
- Conséquence : message clair, `unavailable` en JSON, rien supprimé.

## 2026-12-08 : relecture critique avant signature (SB1, SD1 à SD11)
- Contexte : premier passage du relecteur de spec.
- Retenu : branche par défaut locale toujours gardée (SB1) ; identifiant lu par `branchNameIdentifiers` (SD1) ; échecs de suppression rapportés, code 1 (SD2) ; commit de fusion défini comme l'AC-3 d'EPIC-73, historique incomplet (SD4) ; comparaison de contenu précisée, rebase limité (SD5) ; reprise de FEAT-86 motivée (SD7) ; skill qui passe les noms confirmés (SD8) ; contrat JSON complété (SD9) ; chantier ambigu, tri, refus d'une branche inexistante (SD11).
- Écarté : traiter les enfants d'un EPIC à branche d'intégration (SD3), parce qu'aucun cas réel (ADR 0011) : limite documentée ; signer l'amendement d'EPIC-73 avant FEAT-100 (SD6), parce qu'il ne protège de rien de plus qu'avant la fusion : AC-18 ; un tableau exhaustif des 45 branches (SD10), parce qu'il serait périmé avant l'implémentation : cas attendus listés sans réserve, les autres justifiés en revue.
- Conséquence : AC-17, AC-18, AC-19 ajoutés ; AC-2, AC-3, AC-8, AC-9, AC-11, AC-12, AC-14, AC-15 précisés.

## 2026-12-08 : relance de la relecture critique (SD12 à SD15)
- Contexte : second passage du relecteur, sur les sections retouchées.
- Retenu : §7 juste sur les raisons (worktree pour EPIC-55, EPIC-68, EPIC-73, FEAT-86 ; FEAT-74, désormais `done`, jugée sur son contenu) et AC-4, AC-6 sans cas réel périmé (SD12) ; AC-14 limité à la commande sans nom (SD13) ; confirmation du skill limitée aux supprimables, une branche « à la main » nommée par l'utilisateur seul (SD14) ; code de raison par issue du verdict (SD15).
- Conséquence : aucun nouveau critère.

## 2026-12-09 : la commande rend le remote à récupérer et les worktrees `prunable`
- Contexte : l'ADR 0026, accepté après la signature, interdit à un skill de déduire une valeur de git ; le skill choisissait le remote du fetch (règle de `/atelier:new`) et décidait seul de proposer `git worktree prune`.
- Écarté : réutiliser la règle en prose de `/atelier:new`, parce que c'est elle que TEC-96 doit sortir des skills ; une commande générale du remote, parce qu'elle relève de TEC-96 (si elle existe avant le build, la commande s'appuie dessus).
- Conséquence : le remote est celui de la branche de référence (`null` si elle est locale, aucun fetch) ; `--json` rend aussi la liste des worktrees `prunable` ; amendement de la spec (§2, AC-12, AC-15).

## 2026-12-09 : conception en 5 tranches, la dernière sans TDD
- Contexte : `/atelier:plan`, proposition du planner validée par Didier.
- Écarté : skill, site et version en TDD (valeur par défaut de la spec), parce qu'ils n'ont aucune paire entrée / sortie à tester (AC-15 et AC-18 se vérifient à la revue).
- Conséquence : primitive du commit de fusion dans son propre domaine (`lib/merge-commit.mjs`), pour FEAT-90 ; contenance par un seul `for-each-ref --merged` ; un `git branch -d|-D` par branche supprimée, pour attribuer chaque erreur (AC-19), borné au nombre de branches supprimées ; la confrontation au §7 se fait sur un clone complet (le clone cloud est superficiel).

## 2026-12-09 : la preuve de contenu, seule base d'une branche supprimable, devient une règle de projet
- Contexte : FEAT-91 et l'app de gestion (EPIC-85) jugeront aussi qu'une branche peut disparaître ; revenir au seul statut est tentant sans connaître le squash et les commits posés après la fusion.
- Écarté : la laisser dans l'AC-12 d'EPIC-73 et la spec de FEAT-100, parce qu'elle s'impose à d'autres chantiers (ADR 0014).
- Portée : projet, ADR 0029

## 2026-12-09 : tranche 1, chantier lu aussi après un tiret du nom, en majuscules seulement (OD1)
- Contexte : `branchNameIdentifiers` ne lit un identifiant qu'en début de nom ou après `/`, alors que l'AC-17 veut `feat/FEAT-4-FIX-9-x` ambigu ; une lecture après chaque `-` sans casse faisait de `fix/FIX-30-suite-fix-25` une branche ambiguë et de `feature/JIRA-12-tec-2` un chantier TEC-2.
- Écarté : modifier `branchNameIdentifiers`, parce que `next-id` et `reserves-id` s'en servent ; lire les morceaux sans casse, pour les faux chantiers ci-dessus.
- Conséquence : `lib/branches.mjs` lit en plus, après un `-`, les seuls identifiants au type en majuscules (choix de Didier, test ajouté par réouverture).

## 2026-12-09 : tranche 1, points du relecteur de surapprentissage reportés
- OD2 (refus de `deletionTargets` non testés, code `unknown` hors de la liste vérifiée, nom donné deux fois) : tests en tranche 4.
- OD3 (la distante est ignorée par le verdict pur : `[gone]` et l'avance non prouvés) : bout en bout en tranche 3.
- La règle 1 se lit dans l'ordre référence, par défaut, courante ; un statut autre que `done`, `abandoned` ou absent vaut « ouvert » ; le tri compare les noms sans locale.

## 2026-12-09 : tranche 1, étiquettes de deux tests laissées telles quelles (RD1)
- Contexte : le test du contrat `types/branches.d.ts` porte AC-17 au lieu d'AC-12, celui du tri AC-16 au lieu d'AC-1 ; la tranche 1 couvre par avance une partie de l'AC-1 et de l'AC-12.
- Écarté : rouvrir les tests figés pour deux étiquettes.
- Conséquence : exception acceptée par Didier ; à réétiqueter si les tests de la tranche 1 sont rouverts pour une autre raison.

## 2026-12-09 : tranche 2, commit de fusion et comparaison de contenu
- Commit de fusion : le premier commit, du plus ancien au plus récent en suivant le premier parent, où la spec du chantier est `done` (une réouverture puis une nouvelle clôture ne déplacent pas ce commit). Dans un historique superficiel, un `done` lu sur le commit-limite (sans parent connu) rend `null` pour de bon : rien ne prouve que le chantier n'était pas déjà `done` avant. `--root` au `git log`, pour qu'un `log.showRoot=false` de l'utilisateur ne masque pas ce commit-limite (OD6).
- Bases communes : un seul `git rev-parse <référence>...refs/heads/<branche> …` pour toutes les branches, au lieu d'un `git merge-base` par branche qui dépasserait la borne de l'ADR 0025 ; base introuvable : `base` et `differingFiles` valent `null` (`[]` dirait « rien de différent »).
- Comparaison (spec amendée, OB1) : les chemins touchés par les commits propres à la branche (`git log --diff-merges=combined <référence>..refs/heads/<branche>`), blob de la pointe contre blob du commit de fusion, l'absence comptant comme une valeur. Écarté : le diff net depuis la base commune, qui ratait un fichier rétabli ou supprimé de nouveau après la fusion (OB1) ; `-m`, qui faisait compter les fichiers apportés par un merge de la référence dans la branche (OB2, régression d'OB1, test ajouté par réouverture).
- Le nom de la branche est passé en `refs/heads/<nom>` : une étiquette homonyme n'est jamais prise à sa place (OD4, test ajouté par réouverture).
- OD5 (un changement de mode seul, `chmod`, fait après la fusion, n'est pas vu : la comparaison porte sur les blobs, comme le dit le §2) : non corrigé, choix de Didier ; cas très improbable, seul le bit d'exécution serait perdu.

## 2026-12-09 : tranche 2, corrections de la revue 1 (RB1, RD2, RD3) et vérification de surapprentissage (OD7 à OD9)
- RB1 : `parseHistory` ne prend comme ligne de changement qu'un jeton qui commence par `:`, suivi de son chemin ; le séparateur entre l'en-tête et les changements diffère entre un commit simple (`\0\n`) et un commit de fusion (`\0\0`). Test ajouté par réouverture.
- RD2, OD7, OD8 : un chemin que `cat-file --batch-check` ne sait pas désigner compte toujours comme différent, sans être demandé à cat-file : saut de ligne, retour chariot, caractère de remplacement U+FFFD (nom hors UTF-8 lu en utf8), sous-module dans n'importe quel mode du changement (suppression comprise). `parseBatchCheck` lève une erreur sur toute réponse autre qu'un objet trouvé ou `missing`. Écarté : documenter ces cas comme limites (une suppression par `-D` sans preuve de contenu, en silence) ; lire le log en octets pour désigner les noms hors UTF-8 (trop lourd pour un cas sans usage réel).
- cat-file est interrogé avec les hashs complets des commits de fusion, obtenus dans le `rev-parse` des bases (aucun appel git de plus) : plus de réponse `ambiguous`. Le commit rendu reste le hash court reçu.
- RD3 : l'ADR 0029 proposé reprend la règle du §2 amendé (fichiers touchés par les commits propres, commits de fusion, absence comme valeur) et dit qu'un fichier illisible ne prouve rien.

## 2026-12-09 : tranche 2, corrections de la revue 2 (RD4, RD5)
- RD4 : `parseHistory` lit la sortie de `git log -z` par position : un jeton `\x01…` ouvre un commit, un jeton `:…` est un changement suivi de son chemin, pris tel quel (le `\n` que git met avant le premier changement n'est retiré que des jetons d'en-tête et de changement). Un nom qui commence par un saut de ligne ou contient `\x01` n'est plus tronqué. Écarté : ne retirer le `\n` qu'au premier jeton, qui laissait le cas `\x01`. Tests ajoutés par réouverture.
- RD5 : les chemins touchés, illisibles et comparables d'une branche sont calculés une fois (`branchPaths`) ; les hashs complets sont lus par `parseMergeBases` (`lib/`), plus dans `lib/cli/` (ADR 0026). Les utilitaires de test en double (`commitTreeEntries`, `commitRawTree`) restent : les tests sont figés et ne pas les fusionner ne coûte rien.
- Limite assumée (idée de la revue 2) : `--diff-merges=combined` ne liste pas un fichier qu'un commit de fusion de la branche résout en prenant la version d'un seul parent (par exemple une annulation d'un changement de la branche de référence) ; ce fichier n'est comparé que si un autre commit propre à la branche le touche. Cas marginal, non corrigé (choix de Didier).

## 2026-12-09 : tranche 3, contrat de `atelier branches` en lecture (choix de Didier à la relecture des tests)
- Forme du `--json` : `{ schemaVersion: 1, referenceBranch, remote, prunableWorktrees: [chemins], branches: [{ name, workItem: null | { id, status }, verdict, reason, text, upstream: null | { name, gone, ahead } }], unavailable: null | { reason, text } }` ; `referenceBranch` repris d'`atelier overview`.
- Commande indisponible (`no-reference`, `companion`) : code 1, en texte comme en `--json` (`branches: []`). Écarté : le code 0 d'overview, parce que la commande n'a pas fait son travail.
- AC-13 testé aussi avec `--delete` (sans nom et avec un nom) : la tranche 3 accepte déjà l'option pour la refuser quand la commande est indisponible, l'AC-13 n'étant pas dans la tranche 4.
- Chantier ambigu : `workItem: null`, les candidats nommés dans `text` (AC-17 hors de la tranche, pas testé de bout en bout ici).
- Sortie texte non figée mot à mot : une ligne par branche avec son nom, son chantier, son statut, sa raison et « supprimable » ou « gardée ».
- OD3 (reporté de la tranche 1) : `[gone]` et l'avance testés de bout en bout (FEAT-5, FEAT-6 de la fixture).

## 2026-12-10 : tranche 3, implémentation de `atelier branches` en lecture
- Statut du chantier : celui de la spec projetée sur la branche de référence (`projectIndex` puis `specStatus`, `draft` par défaut), `null` si le chantier est absent de la référence ; seuls les chantiers présents dans la référence sont candidats. Écarté : `data.status` brut.
- Remote de la référence, calculé localement en attendant TEC-96 : le plus long remote (`git remote`) qui préfixe la référence, à condition que `refs/remotes/<référence>` existe ; `null` si la référence est locale. Écarté : le seul préfixe `origin/`, qui prendrait une branche locale `origin/x` pour une distante.
- Coût git constant (ADR 0025) : un `for-each-ref` des branches locales (`%(refname)`, jamais `refname:short`, ambigu avec une étiquette ; `%(upstream:short)`, `%(upstream:track)`), un `worktree list --porcelain`, un `for-each-ref --merged=<référence>`, un `git remote`, un `rev-parse` d'existence ; `mergeCommits` et `contentDeliveries` seulement pour les branches à chantier unique `done`, hors worktree, branche de référence, par défaut ou courante.
- Distante : `upstream: null` sans distante configurée ; `ahead` vaut `null` quand la distante est supprimée.
- Worktrees lus sans `-z` : un chemin qui contient un saut de ligne est tronqué dans le texte et dans `prunableWorktrees`, sans que la protection de la règle 2 tombe (ADR 0011, aucun cas réel).
- Indisponible : `companion` contrôlé avant `no-reference` ; en `--json`, `referenceBranch` et `remote` valent `null`. `--delete` sur une commande disponible est refusé (code 1, « pas encore disponible ») jusqu'à la tranche 4.
- Reportés en tranche 4, quand ses tests seront rouverts : OD10 (fixture à deux remotes, dont un avant `origin`, et cas d'un remote seul avec référence locale), OD11 (vérifier le message du refus de l'AC-13 avec `--delete`). Idées à examiner en tranche 4 : branche en cours de rebase vue détachée, donc ni courante ni dans un worktree ; texte `no-reference` qui recopie les candidats au lieu de `BASE_REF_CANDIDATE_NAMES`.

## 2026-12-10 : tranche 4, contrat de `--delete` (choix de Didier à la relecture des tests)
- Avec `--delete`, chaque branche porte `deleted` (booléen) et `error` (erreur de git, `null` sinon), et le résultat porte toujours `refused: [{ name, reason, text }]`, vide si rien n'est refusé (`reason: 'unknown'` pour une branche inexistante). Sans `--delete`, ces champs sont absents (contrat de la tranche 3 inchangé). Écarté : `refused` présent seulement en cas de refus, que l'app devrait tester.
- Le choix de `-d` ou `-D` est prouvé par ses effets : la branche livrée par squash et la branche abandonnée ne partent qu'avec `-D`, la branche sans chantier absente de HEAD est refusée par `-d` (AC-19). Un `-D` refusé est provoqué par une ref verrouillée (`.lock`).
- Une branche nommée deux fois n'est retenue qu'une fois (OD2). OD10 et OD11 couverts (tests qui passent déjà : comportement en place). Écrit en sortie texte : « supprimable à la main » (RD6).
- Branche en cours de rebase (vue détachée, donc ni courante ni dans un worktree) : aucune règle ajoutée, git refuse lui-même `branch -D` (« used by worktree »), ce qui passe par l'AC-19.
- `commitAll` en double de `commitFiles` (`test/helpers-branches.mjs`) : laissé, utilitaire de test figé.

## 2026-12-10 : tranche 4, implémentation de `--delete`
- `-d` seulement pour une branche sans chantier contenue dans la référence (`no-work-item-contained`), `-D` pour une branche livrée ou abandonnée. Écarté : toujours `-D`, qui retirerait le garde-fou de git qu'exige l'AC-19.
- Verdict recalculé à l'invocation (`readResult` dans la même commande), juste avant les suppressions. Écarté : réutiliser une liste précédente, périmée (AC-11).
- Un nom refusé bloque tout : aucune suppression, code 1, `refused` rempli ; le texte liste « refusée : <nom> : <raison> » puis « Rien n'a été supprimé. » (OD13). Une suppression que git refuse n'arrête pas les autres : `deleted: false`, `error` = première ligne de stderr sans `error: `, code 1 à la fin. Sans branche supprimable : « Aucune branche supprimable. », code 0.
- `git branch <flag> -- <nom>` : `--` pour qu'un nom commençant par `-` ne soit pas pris pour une option.
- `defaultBaseRef` résolu une fois : paramètre optionnel `base` de `referenceBranchRef`, branche par défaut passée à `readResult` (`defaultBranchName`). Écarté : un cache global.
- Texte `no-reference` construit depuis `BASE_REF_CANDIDATE_NAMES` ; libellé `manual` « supprimable à la main » (RD6, reporté de la tranche 3).
- Contrat JSON précisé dans `types/branches.d.ts` (OD14) : `refused` toujours présent avec `--delete`, code 1 d'un refus ou d'un échec.
- OD12 (limite assumée) : le verdict vaut à l'invocation, pas à l'instant de chaque suppression ; une branche non extraite qui avance pendant le jugement serait supprimée par `-D` sans que son nouveau commit soit jugé. Écarté : `update-ref -d <sha>`, qui perd le nettoyage de configuration de `git branch` ; aucun cas réel (usage manuel).
- OD15 écarté : la ligne d'erreur rapportée est la première de stderr, même si c'est un `warning:` ; aucun cas réel (ADR 0011).
- OD16 reporté : `/supprimée/` dans `branches-delete.test.mjs` reconnaît aussi « non supprimée » ; à ancrer si les tests sont rouverts pour une autre raison (la suppression reste prouvée par la liste des branches et par `deleted`).

## 2026-12-10 : tranche 5, skill `/atelier:branches` et site
- La skill supprime par `atelier branches --json --delete <noms>` (noms exacts confirmés, jamais `--delete` seul) pour lire `deleted`, `error` et `refused` sans analyser du texte ; `--json` placé avant `--delete` par lisibilité (`parseArguments` le reconnaît à toute place, seuls les arguments sans tiret qui suivent `--delete` sont des noms). Écarté : la sortie texte.
- Une branche nommée dans la demande est retrouvée dans la liste : gardée ou inconnue, la skill le dit et ne la supprime pas ; supprimable à la main, elle compte comme nommée par l'utilisateur (AC-15).
- La skill ne propose jamais `git branch -D` pour contourner un refus de git (AC-19) ; elle ne l'évoque que si l'utilisateur le demande.
- Un échec de `git fetch --prune` ou de `git worktree prune` se signale en une ligne sans bloquer ; sans branche supprimable ni supprimable à la main, la skill le dit et s'arrête sans question.
- Site : `reference/commandes.md` (skill et CLI) et une mention dans `guide/demarrage-rapide.md`, qui énumère les commandes de consultation ; aucune autre page ne liste toutes les skills.
- Version 0.30.0 (mineure) : main est en 0.27.0 et FEAT-77 comme FEAT-88 ont pris 0.28.0 sur leurs branches ; le second des deux à fusionner prendra 0.29.0. Choix de Didier : éviter toute collision, quitte à ajuster si l'ordre de fusion change.

## 2026-12-10 : revue 1 de la tranche 5
- RD12 (option a, choix de Didier) : `--delete --json` rend `commit` (hash court lu avant suppression, `null` si la branche n'est pas supprimée ou pas visée) ; clé ajoutée, `schemaVersion` inchangé (ADR 0024 appliqué par analogie). Le hash vit dans le résultat de suppression, seule source : `formatDeletion` le lit dans `commit` (RD17, RD19 ; aucun test n'appelle cette fonction). Écarté : faire supprimer la skill en sortie texte (option b), qui revenait sur le choix d'une sortie structurée.
- RD14 : noms de branche et remote passés au shell entre apostrophes simples ; une valeur qui en contient une n'est pas lancée.
- RD15 : section « Le nettoyage des branches locales » dans `limites.md`, avec une quatrième puce sur la restauration par `git branch <nom> <commit>`.

## 2026-12-10 : revue du chantier, AC-20 « livrée par sa distante » (RD20)
- Contrat (choix de Didier à la relecture des tests) : code de raison `delivered-upstream`, texte « livrée par sa distante <distante> dans <commit de fusion> », suppression par `-D`. Fait pur `upstreamDelivery` (la comparaison de contenu appliquée à la distante) ; « dernier commit ancêtre de la distante » lu dans `upstream.ahead === 0` et `gone: false` (upstream:track, aucun appel git de plus). Écarté : `-d` pour cette raison (git revérifie l'ancêtre à la suppression) : gain théorique, amendement en plus ; la course est déjà dans `limites.md` (OD21).
- `contentDeliveries` accepte une `ref` complète par entrée (par défaut `refs/heads/<nom>`) ; un second passage groupé ne vise que les branches au contenu différent, à distante présente et `ahead` 0. Écarté : un paramètre de préfixe global (ne mélange pas les refs) ou une seconde fonction (logique dupliquée).
- OB3 corrigé : la ref de la distante est lue dans `%(upstream)` (ref complète, champ interne `upstreamRef`, absent du JSON), jamais reconstruite en `refs/remotes/<nom court>` : une branche qui suit une branche locale faisait échouer toute la commande. Une branche locale suivie compte comme « sa distante » au sens de la règle 9 (même preuve). Tests ajoutés (OB3, OD19 : branche égale à sa distante, gardée), figés 77d4ce2.
- OD17, OD18 : textes de `commandes.md` corrigés (c'est la distante qui passe la comparaison ; phrase du fetch réparée).
- OD20 : `/atelier:list` et `/atelier:follow-ups` élaguent d'office les distantes et effacent la preuve ; documenté dans `limites.md` et au hors périmètre, ces skills inchangés ; suite au bilan.
- OD22 accepté : une branche égale à sa distante (en retard de 0) refait une comparaison inutile (un `git log`) ; sans effet sur le verdict. Écarté : lire `behind` dans upstream:track pour l'éviter.

## 2026-12-10 : revue 2 du chantier
- RB2 : `contentDeliveries` reçoit un cache facultatif `Map ref → { base, paths }`, créé par `readResult` et partagé entre ses deux passages (pas de cache de module) ; refs et commits de fusion dédoublonnés dans un appel ; une ref sans base est mise en cache (`paths: null`). Hashs complets lus en fin de sortie du `rev-parse` (`parseMergeBases` inchangé, son `count` étant celui des refs). Écarté : dédoublonner les requêtes du `cat-file` groupé (un seul appel de toute façon ; la borne de l'ADR 0025 porte sur les appels). Le cache ne vaut que pour une même `reference` (dit dans le commentaire). Ligne « Coût » de l'ADR 0029 : une comparaison par ref, chaque ref lue une fois.
- RD26 : la skill propose `git fetch --no-prune`, pour qu'un réglage `fetch.prune` ou `remote.<nom>.prune` n'efface pas la preuve. Écarté : documenter seulement la limite.
- RD27 : exception acceptée pour le sujet `[EPIC-73]` de 8ad7d9d. Écarté : réécrire l'historique d'une branche poussée.

## 2026-12-10 : relecture de l'ADR 0029 avant acceptation
- AD1 : `abandoned` se lit sur la branche de référence, comme `done` (une seule définition de « supprimable à la main » pour FEAT-91). AD2 : conséquence ajoutée pour un projet suivi par un compagnon (aucune branche prouvée livrée). AD3 : la limite de `--diff-merges=combined` passe en Conséquences et le diff net en Alternatives rejetées. Choix de Didier.

## 2026-12-10 : ADR 0029 acceptée par Claude
