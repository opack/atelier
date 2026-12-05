# Décisions : FEAT-52 Dépôt compagnon

<!-- Une entrée par décision, au moment où elle est prise. Court et brut : c'est un journal.
Une décision qui dépasse le chantier (choix de lib, convention, architecture) remonte en ADR.

## AAAA-MM-JJ : décision en une phrase
- Contexte : ce qui a posé la question
- Écarté : option, parce que raison
- Conséquence : ce que ça implique pour la suite
-->

## 2026-12-02 : un seul FEAT de 11 tranches
- Contexte : le planner signale une taille d'EPIC et propose aussi deux FEAT (cœur de la CLI, puis skills, init et site).
- Écarté : deux FEAT, parce que la spec est signée et que les tranches 2 à 8 dépendent toutes de la résolution des racines.
- Conséquence : un fil de pilotage et un fil par tranche, séquentiels.

## 2026-12-02 : la configuration résolue porte `atelierRoot`
- Contexte : faire passer la racine d'atelier dans tout le code.
- Écarté : un objet `roots` à la place de `projectRoot`, parce que le diff serait énorme et que des tests figés (`readWorkItem`) casseraient.
- Conséquence : `projectRoot` désigne la racine du code ; les lectures de documents passent par `atelierRootOf`.

## 2026-12-02 : commandes `atelier companion register|setup` et `atelier commit-docs`, champ `reviewed_companion_commit`
- Contexte : choix laissés au plan par la spec (§4).
- Écarté : une commande unique d'installation, parce que la copie neuve n'a besoin que de `setup`.
- Conséquence : `register` inscrit la clé de chaque remote du dépôt (alias) ; `commit-docs` ne prend que des chemins du dossier du chantier (modèle d'ADR de FEAT-53).

## 2026-12-02 : registre en objet JSON plat, jamais lu comme vide s'il est cassé (tranche 1)
- Contexte : forme du registre, que l'utilisateur édite à la main pour retirer une entrée.
- Écarté : un objet enveloppe (`{ "companions": … }`) ou une liste, parce que la clé seule suffit et que l'objet plat `{ clé: chemin }` est le plus simple à éditer.
- Conséquence : `parseRegistry` lève une erreur sur un JSON invalide ou une autre forme (plutôt qu'un retour `{ error }`) ; `register` refuse alors sans écrire. Clés des remotes dédoublonnées.

## 2026-12-02 : chemins canoniques pour le compagnon (OB1, OD1, OD3)
- Contexte : overfit-checker de la tranche 1 : un lien symbolique (macOS `/var` → `/private/var`) contournait le refus d'un compagnon dans le projet ; `register` lisait le dossier courant plutôt que `CLAUDE_PROJECT_DIR` ; `..atelier` passait pour un parent.
- Écarté : une comparaison de textes de chemins, parce qu'elle laisse écrire dans le dépôt du client sans erreur.
- Conséquence : `canonicalPath` (realpath de l'ancêtre existant le plus proche, plus le reste) sert aux comparaisons et resservira en tranche 2 ; la zone interdite est la racine git (`--show-toplevel`) de la racine trouvée par `findProjectRoot` (RB1). Le registre garde le chemin tel que donné, rendu absolu (RD2 de la revue 1 : un chemin canonique `/private/var/…` sur macOS ferait échouer les tests et surprendrait l'utilisateur) ; toute comparaison canonise ses deux côtés.

## 2026-12-02 : `remoteKey` sans secret dans l'hôte (OD4), `insteadOf` non appliqué (OD2)
- OD4 : un hôte qui garde `@` ou `:` (mot de passe avec `/` non encodé) donne `null`, pour ne jamais écrire un secret dans le registre.
- OD2 écarté : appliquer `url.<base>.insteadOf` coûterait un appel git par remote, au-delà de la borne de performance de la spec ; un clone écrit avec un alias d'URL s'enregistre par alias de registre. Limite à documenter dans la page du compagnon (tranche 11).

## 2026-12-02 : résolution des racines dans `lib/cli/companion-roots.mjs` (tranche 2)
- Contexte : `cli/common.mjs` appelle la résolution, et `cli/companion.mjs` importe `cli/common.mjs`.
- Écarté : `resolveRoots` dans `cli/companion.mjs`, parce que le cycle d'import est refusé par le test d'architecture.
- Conséquence : `cli/companion-roots.mjs` (registre, clés des remotes, `canonicalPath`, `resolveRoots`) n'importe rien de `cli/common.mjs` ; `decideRoots` (pur) prend `{ codeRoot, hasProjectConfig, keys, registry, registryError, states }`, les alias se comparent par chemin canonique. Sans clé de remote, le registre n'est jamais lu (AC-5, validé par Didier à la relecture des tests).

## 2026-12-02 : `loadConfig` muet pour un compagnon inutilisable, motif lu par `requireConfig` et `status` (tranche 2)
- Contexte : AC-7 veut le motif dans les commandes et `status`, alors que les hooks restent sur leur comportement jusqu'aux tranches 3 et 5.
- Écarté : un `loadConfig` qui lève, parce qu'il ferait planter tous les hooks.
- Conséquence : `resolveConfig` rend `{ roots, config }` ; en mode projet, registre et remotes ne sont lus que par `status` (`ignoredCompanion`), aucune autre commande ne paie d'appel git de plus. La garde refusera en tranche 3.

## 2026-12-02 : AC-21 amendé, dossier du chantier absolu dans `status --json`
- Contexte : le test TEC-39 joignait `workItem.directory` à la racine, contredisant AC-2.
- Écarté : un second champ absolu, ou un chemin absolu en compagnon seulement, parce que les skills auraient deux formats à lire.
- Conséquence : amendement 02254ec, une ligne du test retouchée après réouverture (e00ef18).

## 2026-12-02 : minimum posé en tranche 2 pour la revue en compagnon
- `reviewFacts` lit la spec dans le compagnon, à `reviewed_companion_commit` s'il existe ; sans lui la revue est obsolète. Le champ et `check-commits` se font en tranche 6.

## 2026-12-02 : environnement du bandeau, essai réel (tranche 2, OD12)
- Contexte : risque du plan : `hooks/band.mjs` passe `env: { CLAUDE_PROJECT_DIR }` à `$.process.run` ; si le moteur remplaçait l'environnement, `CLAUDE_CONFIG_DIR` serait perdu.
- Essai : mod de sonde chargé par `claude -p --plugin-dir`, `$.process.run` avec `env: { CLAUDE_PROJECT_DIR: '/x' }` : l'enfant voit `HOME` et une variable posée au lancement. Les types du moteur le disent : « Variables set over the host process's own environment ».
- Conséquence : `env` complète l'environnement, `CLAUDE_CONFIG_DIR` est transmis ; ni amendement ni limite à documenter, `hooks/band.mjs` inchangé.

## 2026-12-02 : points du contrôle de surapprentissage de la tranche 2
- OD5, OD7, OD8, OD10, OD14 a-c corrigés, tests ajoutés par réouverture (c91d14f). Les motifs d'un compagnon inutilisable passent tous par `roots.problem` (un seul texte pour `status`, bandeau, `requireConfig`, `loadConfigOrFail`). Écarté : un `try/catch` par commande. Un chemin non absolu du registre est refusé avant la comparaison des alias. `check-process` passe aussi par `loadConfigOrFail`.
- OD6 reporté en tranche 3, OD9 et OD13 en tranche 8 (plan, 5bc2383). OD11 écarté : la spec veut qu'un registre cassé soit signalé partout, le message nomme le fichier ; à réexaminer en tranche 3 si la garde gêne trop. OD12 : essai consigné ci-dessus. OD14 d (`git status` lancé deux fois dans `close`) écarté, coût négligeable.

## 2026-12-02 : en compagnon, Claude se lance à la racine du dépôt du projet (RD8, RD15 de la tranche 2)
- Contexte : lancé dans un sous-dossier, le compagnon s'activait avec ce sous-dossier pour racine du code ; la garde (tranche 3) n'aurait plus protégé le reste du dépôt.
- Écarté : prendre la racine git comme racine du code, parce que Claude Code lit `.claude/settings.local.json` (et son `additionalDirectories`) dans le dossier de lancement.
- Conséquence : hors de la racine git, le compagnon est inutilisable, avec un motif qui donne la racine où lancer Claude. La page du compagnon (tranche 11) le dit (« où lancer Claude »). Un compagnon égal au projet, contenu ou contenant est aussi refusé à la résolution, avant les autres motifs (RD9, RD14).

## 2026-12-02 : garde d'écriture à deux racines (tranche 3)
- `decideWrite` reçoit la racine du fichier (`root`, `code` par défaut) ; `locateFile` (pur) prend des chemins canoniques. En compagnon, la config résolue ne garde que les `freePaths` déclarés (`[]` sinon) : un seul champ, lu tel quel par `nonCodePaths`, `decideUse` et la garde. Écarté : un champ `declaredFreePaths` (deux champs pour un concept) ou relire le JSON dans le module pur.
- `nonCodePaths` en compagnon : `freePaths` déclarés, `.atelier/**`, `.claude/settings.local.json` ; ni `workItemsDir/**` ni les `freePaths` par défaut (OD6 de la tranche 2). `reviewCodeFiles` garde `.claude/**` comme code (D1, Didier) : un `settings.local.json` peut affaiblir les hooks.
- OD11 (tranche 2) confirmé : la spec amendée n'exempte que le projet atelier, AC-7 veut qu'un registre cassé fasse refuser le code ailleurs.
- Contrôle de surapprentissage (choix de Didier) : OB2 (compagnon inutilisable : tout le dépôt git refusé, pas seulement le dossier de lancement), OB3 et OD15 (configuration des compagnons candidats et registre = état d'atelier, amendement 570b6a0), OD17 (messages qui nomment la configuration du compagnon), OD18 puis OD20 (classement par chemin canonique d'abord, chemin écrit si la cible sort des deux racines), OD22, OD23 corrigés ; tests 8105acc et 53636f6. OD16 reporté en tranche 4 (test de `settings.local.json` pour le hook d'arrêt et `use`, liste partagée). OD21 écarté : le registre reste libre depuis un projet atelier, limite à documenter dans la page du compagnon (tranche 11).
- RD16 (revue 1 de la tranche 3) : la garde refuse l'écriture du `.claude/atelier.json` d'un compagnon enregistré (OB3), donc `/atelier:init` (tranche 9) écrit la configuration d'un compagnon neuf avant de l'enregistrer (atelier encore muet), et la fait écrire par l'utilisateur pour un compagnon déjà enregistré ; le motif « sans .claude/atelier.json » le dit. Écarté : une commande de la CLI qui écrit la configuration du compagnon (un concept de plus pour un cas d'installation).

## 2026-12-03 : relecture des tests de la tranche 4 (choix de Didier)
- 4D1 : `atelier companion setup` tient pour illisible un `.claude/settings.local.json` au JSON valide mais d'une autre forme (racine qui n'est pas un objet, `additionalDirectories` qui n'est pas une liste) : la fusion y perdrait des réglages.
- 4D2 : hors d'un compagnon utilisable (projet atelier, compagnon inutilisable), `setup` refuse sans rien écrire.
- 4D3 : après un déplacement du compagnon, l'ancien chemin reste dans `additionalDirectories` (sans danger) ; limite à documenter dans la page du compagnon (tranche 11). Écarté : passer l'ancien chemin à `setup`.
- 4D4 : la partie « le hook de démarrage ne demande plus `/atelier:init` » d'AC-9 se teste en tranche 5 ; ici, `copyConfigured` en tient lieu.
- OD16 (tranche 3) : tests du hook d'arrêt et de `use` ajoutés (déjà verts par `nonCodePaths`) ; `decideWrite` reprendra la même liste au build.

## 2026-12-03 : implémentation de la tranche 4
- `ensureAtelierDirectory` (`lib/cli/companion.mjs`) pose l'exclusion de `.atelier/` puis crée le dossier, à chaque appel (une ligne retirée à la main revient) ; en projet atelier, seulement le dossier. Ses erreurs remontent aux traitements déjà en place (`systemMessage` du hook d'arrêt, `null` de `currentTreeId`, échec de `use` et `bypass on`). Écarté : un `try/catch` propre, qui changerait ces comportements.
- `setup` vérifie tout avant d'écrire, n'écrit que ce qui change, et garde la forme d'un chemin du compagnon déjà présent (slash final, lien) plutôt que de la normaliser. Contrôle de forme pur `settingsProblem` dans `lib/companion.mjs` ; `comparablePath` partagé dans `lib/cli/companion-roots.mjs` ; `LOCAL_SETTINGS` dans `lib/common.mjs`, repris par `nonCodePaths`, que `decideWrite` utilise en compagnon (OD16).
- Contrôle de surapprentissage (choix de Didier) : OD24 (le statut de la copie réutilise `excludeFilePath` et `LOCAL_SETTINGS`), OD25 (`trimEnd` : git garde les espaces de tête d'une ligne d'exclusion), OD26 (le refus de `setup` sans compagnon renvoie à `/atelier:init`) corrigés. OD27 écarté : si l'écriture des réglages échoue, les exclusions déjà posées restent, sans danger, et la relance est idempotente. OD28 consigné sans rouvrir les tests : ordre exclusion puis création, `settings.local.json` seulement indexé, `withExcludeLine` sur `/.atelier` ne sont pas testés (le code est correct) ; un `settings.local.json` avec BOM est refusé comme JSON invalide, limite à documenter en tranche 11.

## 2026-12-03 : réglages locaux versionnés, copie configurée (RD22 de la tranche 4, pour la tranche 5)
- Contexte : `setup` refuse un `.claude/settings.local.json` versionné et conseille l'accès par session (`claude --add-dir` ou `/add-dir`, RD20), qui n'apparaît jamais dans ce fichier : `copyConfigured` resterait faux et le démarrage redemanderait `/atelier:init` en boucle.
- Choix de Didier : en tranche 5, avec des réglages versionnés, la copie compte comme configurée dès que `.atelier/` est exclu (posé par `ensureAtelierDirectory` ou à la main), et le démarrage rappelle `/add-dir` au lieu de demander `/atelier:init`. Tests à écrire avec ceux de la tranche 5.
- Écarté : poser l'exclusion de `.atelier/` malgré le refus de `setup`, parce qu'AC-9 veut que le refus n'écrive rien (amendement nécessaire).

## 2026-12-03 : relecture des tests de la tranche 5 (choix de Didier)
- 5D1 : avec un `.claude/settings.local.json` versionné, le démarrage rappelle `/add-dir` (et dit que l'exclusion de `.atelier/` se pose au premier `/atelier:use`) même avant l'exclusion, jamais `/atelier:init`, que `setup` refuserait aussitôt.
- 5D2 : une session lancée dans un dossier enregistré comme compagnon dit en tête de lancer Claude dans le dossier du projet ; le reste du démarrage est inchangé (le compagnon y est vu comme un projet atelier). Le compagnon est reconnu par chemin canonique, même sans remote.
- RD21 : les tests d'OD16 vont dans un `describe` imbriqué de `write-guard-companion.test.mjs`, avec ses propres utilitaires (le `companionClient` du fichier pointe FEAT-1 et n'a pas FEAT-2).

## 2026-12-03 : implémentation de la tranche 5
- Section Process injectée en compagnon : rendue par la fonction qui sert aussi à `atelier template process` (`renderProcessResult` / `renderedProcess`, `lib/cli/docs.mjs`), avec le dossier absolu des chantiers, le chemin absolu de la configuration du compagnon (OD29) et une dernière ligne sur `atelier commit-docs`, ajoutée par `renderCompanionProcessSection` (`lib/docs.mjs`). Écarté : la ligne dans `templates/process.md`, que `check-process` exigerait alors des `CLAUDE.md` des projets atelier ; une seconde fonction de rendu. Conséquence : en compagnon, `atelier template process` rend la même section.
- Avis de copie (`copyNotice`, 5D1) : réglages versionnés, toujours `/add-dir "<compagnon>"`, avec la phrase sur l'exclusion au premier `/atelier:use` tant que `.atelier/` n'est pas exclu ; sinon `/atelier:init` pour une copie non configurée, rien pour une copie configurée. `excludesAtelier` (pur, OD33) remplace le détour par `copyState`, et le fichier d'exclusion n'est lu qu'une fois.
- 5D2 : `registeredAsCompanion` (`lib/cli/companion-roots.mjs`) compare le chemin canonique du dossier aux valeurs du registre, sans passer par les remotes ; un registre illisible n'y donne rien. En projet atelier, un registre illisible est signalé sans proposer `/atelier:init` (celui-ci ne vaut qu'en compagnon, où `roots.problem` est rempli). Limite : une erreur de résolution de chemin y est aussi annoncée « registre illisible ».
- Contrôle de surapprentissage (choix de Didier) : OB4 corrigé (une convention refusée ne fait plus taire le démarrage : `renderProcessResult` rend `{ error }`, le démarrage cite l'erreur à la place de la section et donne le reste ; `check-process` et `template process` sortent toujours en erreur ; tests rouverts, cb732f4), OD29 corrigé (testé), OD30 corrigé (le motif d'un compagnon inutilisable suit le format de `printCompanionProblem`, sans préfixe répété), OD31 testé (compagnon nommé hors de la section), OD33 corrigé pour `excludesAtelier` (la ligne `commit-docs` reste en dur, à reprendre avec la langue réglable). OD32 reporté en tranche 9 : `/atelier:init` sur un compagnon installé lance `check-process`, qui sort désormais en erreur ; la réécriture d'`init` doit sauter cette étape en compagnon. OD34 écarté : une session lancée dans un sous-dossier du compagnon n'est pas reconnue (cas rare, sans perte), limite à documenter en tranche 11.

## 2026-12-03 : implémentation de la tranche 6
- `set-reviewed` écrit `reviewed_companion_commit` (HEAD du compagnon) dans la CLI (`commandSetReviewed`), en compagnon et seulement quand il écrit `reviewed_commit` (pas à la validation d'une tranche intermédiaire). Écarté : le calculer dans `setReviewedUpdate`, qui resterait pur sans accès à git ni au mode. Le champ rejoint `COMMAND_SPEC_FIELDS` dans tous les modes : plus simple, et sans effet hors compagnon.
- `reviewFacts`, `close-check` et la plage de `check-commits` depuis le `merge-base` gèrent déjà le compagnon depuis la tranche 2 : rien à écrire pour AC-16.
- Fusion de `main` (FIX-54, TEC-56, FIX-66, 66e737c) : conflit dans `reviewFacts`, résolu en gardant `withoutSpikeRevertedFiles` (FIX-54) et la lecture de la spec au commit du compagnon.
- Contrôle de surapprentissage (choix de Didier) : OD35 corrigé (en compagnon, `check-commits` ne cherche plus le commit d'ajout de la spec : le chemin `null` partait à git comme un fichier nommé `null`). OD36 corrigé au moins cher : le message de spec amendée cite le commit du compagnon ; écarté : un fait distinct pour un commit du compagnon absent ou introuvable (aucun cas réel, ADR 0011). OD37 reporté en tranche 8 (parcours complet) : revue de tranche intermédiaire sans `reviewed_companion_commit`, revue sans le champ ou à commit introuvable jugée `stale`, amendement non commité. OD38 reporté en tranche 11 : `reviewed_companion_commit` dans la liste des champs d'en-tête du site (`site/reference/configuration.md`).
- OD39 (relevé sous Windows après FIX-66, code de la tranche 3) corrigé : `isWithin` respecte la casse quand `ignoreCase` est faux, `path.relative` l'ignorant sous Windows.
- Trois tests de `setup` (`companion-copy.test.mjs`, `next-step-companion.test.mjs`) dépendent de la config git de la machine (`~/.config/git/ignore` qui ignore `.claude/settings.local.json`) ; ils passent avec `XDG_CONFIG_HOME` isolé. À traiter hors de ce chantier : isolation de la config git dans les tests et intégration continue sous Windows (chantier TEC à ouvrir).

## 2026-12-04 : implémentation de la tranche 7
- `atelier commit-docs` (`lib/cli/commit-docs.mjs`, choix du remote pur dans `lib/commit-docs.mjs`) : `git add -A -- <chemins>` puis `git commit --only -- <chemins>`, pour ne commiter que les chemins nommés sans toucher au reste de l'index ; l'ajout couvre les fichiers neufs (ADR proposé du chantier). Écarté : un index temporaire ou un `reset` après coup, plus lourds.
- Chemins refusés hors du dossier du chantier par `canonicalPath` et `isWithin` (préfixe commun, `..`, lien, casse). Un chemin du dossier inexistant n'est pas refusé en amont : git échoue et la commande sort en erreur.
- Sujet : en compagnon, toujours le `commitFormat` de `DEFAULT_CONFIG` (`docs(work-items): [<ID>] <description>`), défini à un seul endroit, comme `reserves-id` ; en projet atelier, le `commitFormat` de la configuration, sans push.
- Remote poussé : le remote suivi, sinon `origin`, sinon l'unique remote ; plusieurs remotes sans `origin` ni remote suivi : rien n'est poussé, avec un avertissement (la spec ne tranche pas, on ne devine pas). `git push <remote> <branche>`, sans `-u`.
- Push sans invite : `GIT_TERMINAL_PROMPT=0`, `GCM_INTERACTIVE=never`, `GIT_ASKPASS` et `SSH_ASKPASS` vides, stdin ignoré, délai de 8 s (SIGKILL). Limite : sous Windows, un helper d'identifiants externe pourrait survivre au processus git tué ; aucun cas réel.
- Contrôle de surapprentissage (choix de Didier, tests rouverts et regelés : 1de2cdb) :
  - OB5 corrigé : `GIT_SSH_COMMAND` ou `GIT_SSH` de l'utilisateur gardés tels quels ; sinon `core.sshCommand` du compagnon (ou `ssh`) suivie de `-o BatchMode=yes`, comme le prévoyait le plan.
  - OD40 corrigé : en HEAD détaché avec un remote, avertissement, code 0.
  - OD43 corrigé en partie : « rien à commiter » détecté après l'ajout (`git diff --cached --quiet`), message clair, code 1, dans tous les modes. Écarté : un code 0, et le retrait des chemins de l'index après un commit refusé par un hook (il déferait aussi un ajout de l'utilisateur).
  - OD41 écarté, limite : le push vise la branche de même nom sur le remote, pas `branch.<b>.merge` ; un compagnon n'a normalement qu'une branche suivie sous son nom.
  - OD42 écarté : délai de 8 s au lieu des 15 s du plan, imposé par le test (moins de 10 s) ; un réseau lent donne un avertissement, le commit reste local.
  - OD44 : tests ajoutés (push par ssh avec `core.sshCommand`, `GIT_SSH_COMMAND` de l'utilisateur, HEAD détaché, rien à commiter, `pushRemote` unitaire).

## 2026-12-04 : revue 1 de la tranche 7
- RD30 corrigé : un échec de `git add` ou `git commit` qui mentionne `index.lock` affiche d'abord un message en français (verrou tenu par une autre opération git, réessayer, ne supprimer le verrou que si aucune autre session git ne tourne), puis la sortie brute de git. Détection en une ligne dans `lib/cli/commit-docs.mjs`, sans fonction pure : trop triviale.
  - OD45 corrigé : commentaire rendu exact (la sortie de git reste affichée, notre consigne passe avant).
  - OD46 reporté au début de la tranche 8 (`/atelier:write-tests`) : le test figé (`/index\.lock/`) passait déjà avant RD30 ; y ajouter une assertion sur le message français et la consigne de ne pas supprimer le verrou.
  - OD47 écarté : tout échec qui mentionne `index.lock` (aussi « Permission denied ») déclenche le message ; filtrer sur « File exists » dépendrait de la langue de git, et la sortie brute qui suit donne la vraie cause.
- RD31, limite : sans `GIT_SSH_COMMAND` ni `GIT_SSH`, le push ajoute `-o BatchMode=yes` à `core.sshCommand` (ou `ssh`), ce qui suppose OpenSSH ; une `core.sshCommand` vers `plink` ou `tortoiseplink` fait échouer le push (avertissement, commit local). Aucun cas réel (ADR 0011). L'isolation de `GIT_SSH` dans les tests (`commit-docs.test.mjs`, test ssh) rejoint le chantier TEC d'isolation de l'environnement git des tests, à ouvrir.

## 2026-12-04 : implémentation de la tranche 8
- RD28, AC-26 : en compagnon, `spikeDeliveryProblems` n'exempte plus les dossiers du chantier et des ADR dans le diff net du projet : ces dossiers sont ceux du compagnon, jamais ceux du client ; un fichier du projet sous `docs/decisions/` est du code à retirer. Un SPIKE sans commit dans le projet n'est pas refusé : son travail vit dans le compagnon. Écarté : garder l'exemption des ADR et le refus d'un diff vide comme en projet.
- OD9 : `shownSpecPath` (`lib/cli/spec.mjs`), partagé par `sign` et `set-status` : chemin absolu en compagnon, relatif à la racine atelier sinon. Écarté : un chemin absolu dans les deux modes, qui changerait la sortie existante.
- RD29 : `setReviewedUpdate` reçoit le mode en paramètre ; `lib/` reste pur. Écarté : lire la configuration dans `lib/review.mjs`.
- Aucun module ne dépasse 400 lignes : pas de scission.
- Contrôle de surapprentissage (choix de Didier) : OB6 corrigé (`<dossier du chantier>` défini par `workItem.directory` de `status --json`, chemin d'un chantier neuf sous `atelierRoot`, AC-23) ; OD48 corrigé (`git -C <atelierRoot>` pour les commandes git sur la spec dans `amend` et `use`) ; OD49 corrigé (commit en double de la clôture retiré) ; OD50 corrigé (`decisions.md` commité avec la revue, plus aucune étape ne le commitant) ; OD51 et OD52 corrigés (en compagnon, seules l'exemption des dossiers et le refus d'un diff vide sont levés, les `freePaths` déclarés restent « suite Fn » ; mode lu dans `paths.config`) ; OD53 écarté (chemins génériques dans l'indication de `set-reviewed` : la skill donne la commande complète) ; OD54 : commandes `commit-docs` rendues explicites dans `write-tests` et `plan`, le test d'architecture d'AC-19 reste figé malgré ses angles morts (`git add -A`, `git commit -a`, étapes en prose).
- `commit-docs` de `/atelier:plan` : `plan.md`, `spec.md` (où `check-plan` écrit `slice_tdd`) et `decisions.md`. Écarté : `plan.md` seul, qui laisserait la spec modifiée non commitée.

## 2026-12-05 : revue 1 de la tranche 8
- RD32 et RD35 (a), AC-2 amendé (2026-12-04, restreint le 2026-12-05) : `status --json` écrit avec des `/` le dossier du chantier et le nouveau champ `workItemsDirectory` (dossier des chantiers, absolu). `codeRoot` et `atelierRoot` gardent la forme de leur source. Écarté : les écrire aussi avec des `/`, qui aurait retouché une dizaine de lignes de tests figés hors de la tolérance d'AC-21.
- `workItemsDirectory` vaut `resolve(atelierRoot, workItemsDir)`, qui retire un `/` final. Un `workItemsDir` absolu n'est géré par aucun lecteur (`identifiers`, `pointer`, `docs` composent par `join`) : `/atelier:init` écrit toujours un chemin relatif (RD39 de la revue 2 de la tranche 8).
- Guillemets doubles autour des chemins dans les skills, prose comprise. Écarté : ne les mettre que dans les commandes, distinction fragile à maintenir.
- Contrôle de surapprentissage (choix de Didier) : OD55 corrigé (défaut `docs/decisions` écrit dans `close`) ; écarté : un champ `decisionsDirectory` dans `status --json`, qui demanderait un amendement pour un cas marginal (`/atelier:init` écrit toujours la clé). OD56 corrigé (`"<fichier du chantier>"` et `"<fichier du chantier d'origine>"` entre guillemets dans les modèles de commande).

## 2026-12-05 : tranche 9
- Variante compagnon d'`/atelier:init` en section finale, appelée depuis l'état des lieux ; la variante projet reste intacte. Écarté : des branchements dans chaque étape, qui brouillaient l'installation actuelle.
- Commit d'installation d'un compagnon neuf par `git -C "<compagnon>" commit`, hors convention comme celui d'un projet. Écarté : `atelier commit-docs`, qui exige un chantier et n'accepte que ses fichiers.
- Activation au scope utilisateur vérifiée en lisant `enabledPlugins["atelier@atelier"]` dans `settings.json` (sous `CLAUDE_CONFIG_DIR` s'il est défini). Écarté : `claude plugin list`, qui exécute `claude`. Limite à documenter en tranche 11 : un plugin chargé par `--plugin-dir` n'y apparaît pas.
- Compagnon existant ou déjà enregistré : l'agent n'écrit jamais son `.claude/atelier.json`, l'utilisateur le complète (RD16). Un registre illisible se corrige à la main, `register` refusant de l'écraser.
- OD32 réglé : la variante compagnon saute `check-process`.
- Relecture avant commit (choix de Didier) : `null` sans guillemets précisé pour `branchFormat` et `commitFormat`, rappel de `/add-dir` sans condition invérifiable, ligne `next-id` retirée. Écarté : garder `git init` sans vérifier l'identité git, même risque que l'installation d'un projet.

## 2026-12-05 : tranche 10
- RD38 (choix de Didier) : `atelier commit-docs` accepte aussi les fichiers de `decisionsDir` sous la racine d'atelier (amendement d'AC-17, ac0a514) ; `/atelier:close` commite l'ADR proposé avec la spec et le bilan, dans les deux modes. Écarté : une phrase de skill qui commite et pousse l'ADR par git dans le compagnon (logique de push sans invite recopiée en prose) ; l'ADR proposé dans le dossier du chantier par anticipation de FEAT-53 (écart au modèle en vigueur sur la branche).
- Lien de la PR du client demandé au bilan (§2), avant le commit de clôture ; si la PR est créée au §3, le bilan est recommité seul (`report pr`). Écarté : le demander seulement après la PR, qui ferait toujours recommiter le bilan.
- SPIKE en compagnon : les étapes de retrait du code du §1 restent, pour le code laissé dans le projet (`close-check` le signale, AC-26) ; seule la PR disparaît. Chantier avec du code en compagnon : PR proposée, neutre ; EPIC sans branche d'intégration et SPIKE : aucune PR ; EPIC à branche d'intégration : clôture sur sa branche, PR neutre vers sa `baseBranch` (RD55, RD60).
- Pages du site qui décrivent `commit-docs` limité au dossier du chantier (`site/cycle/revue.md`, `site/reference/commandes.md`) : mises à jour en tranche 11.

## 2026-12-05 : fusion de main avant la tranche 11
- Fusion d'origin/main (FEAT-65, FEAT-67, version 0.19.1) avant la tranche 11 (choix de Didier) : site et README écrits sur l'état réel de main, version montée à 0.20.0 au lieu de 0.19.0 prévu au plan. Écarté : fixer 0.20.0 sans fusionner, conflits reportés à la fusion finale.
- `atelier status --band` garde le contrat `{ lines, footer }` de FEAT-65, compagnon inutilisable compris. Écarté : garder `[]` en compagnon, le mod du bandeau n'attend qu'une forme. Les 4 tests figés de `companion-roots.test.mjs` qui lisent l'ancien format sont rouverts par `/atelier:write-tests`.
- `atelier close-follow-up` (FEAT-67) juge branche, branche par défaut et bilan non commité dans le dépôt des documents (`atelierRootOf`). Écarté : `projectRoot`, qui en compagnon regarderait le dépôt du client. Le chemin du bilan est affiché complet quand il est hors du projet, pour que la skill `follow-ups` le passe tel quel à `atelier commit-docs`.
- Les 4 tests de `companion-roots.test.mjs` (AC-5, AC-7) lisent la sortie `{ lines, footer }` de `status --band` : modifiés dans la tranche 11, sans TDD donc sans réouverture possible (`reopen-tests` refusé), choix de Didier ; la revue vérifie que seul le format lu change.

## 2026-12-05 : tranche 11 (site, ADR, README, version)
- ADR numérotés 0016 à 0018 : `origin/feat/FEAT-53-detecter-adr` a déjà pris 0014 et 0015 (ADR proposés dans son dossier `adr/`), règle d'AC-25 (dernier numéro sur toutes les branches). Écarté : 0014, collision à la fusion.
- ADR écrits selon le modèle de cette branche (`Statut : proposée`, dans `docs/decisions/`). FEAT-53 change le modèle (ADR proposé dans le dossier du chantier, pas de statut écrit) et déplace les ADR vers `docs/adr/` : ces trois ADR seront à adapter à la fusion avec FEAT-53. Écarté : anticiper le modèle de FEAT-53, non fusionné.
- Trois ADR : deux racines et registre réunis (indissociables), `done` en compagnon (complément de l'ADR 0001, qui reste en vigueur), format des commits du compagnon. ADR 0011 inchangé : le bilan dira s'il tient.
- Site : une page `site/projet/compagnon.md` et des renvois courts (installation, commandes, configuration, limites, glossaire). Écarté : éclater le sujet entre les pages existantes. `reviewed_companion_commit` documenté dans la configuration (solde OD38).
- Limite documentée : un plugin chargé par `--plugin-dir` n'apparaît pas dans `enabledPlugins`, la vérification du scope utilisateur de `init` le signale donc à tort comme absent.
- Version 0.20.0 par `npm run version:minor` (0.19.1 → 0.20.0).
- Correction : les 4 tests de `companion-roots.test.mjs` n'ont pas été rouverts par `/atelier:write-tests` (entrée « fusion de main », 2e puce) : la tranche 11 est sans TDD ; ils ont été modifiés directement (ced69a2), consigné en exception acceptée (RD67).

## 2026-12-05 : corrections de la revue 1 du chantier
- RD75 : l'ADR 0016 et `configuration.md` disaient le registre refusé à l'agent. Textes corrigés : la garde ne le refuse qu'en session compagnon (ou compagnon inutilisable) ; limite documentée dans la page du compagnon (OD21 confirmé). Le refus du registre dans tous les modes où la garde tourne est reporté en suite du bilan (choix de Didier) : pas de code dans cette revue.
- RD76 : OD2, OD28, OD34 et RD8 documentés dans « Où lancer Claude » et « Limites » de la page du compagnon, après vérification dans le code.
- RD77 : renvois vers la page du compagnon en tête du tableau de la CLI (`commandes.md`) et de « Au démarrage d'une session » (`configuration.md`) ; `reserves-id` toujours oui, `check-commits` au merge-base et `close-check` d'un SPIKE (AC-26) décrits dans « Au quotidien ».
- RD78 : limite documentée, garde inchangée (choix de Didier) : compagnon inutilisable, `unusableCompanionRefusal` refuse le dépôt du projet, le registre et le `.claude/atelier.json` des compagnons candidats, mais pas le reste des candidats (spec signée comprise) ; registre illisible, rien n'est protégé côté compagnon. Écarté : étendre la garde, probabilité faible pour une tranche de plus.
- RD79 : dans `skills/new`, `<dossier des chantiers>` défini comme relatif à la racine du dépôt qui porte les chantiers. En compagnon, les EPIC à branche d'intégration se cherchent dans les `spec.md` du compagnon (les specs ne sont jamais sur les branches du projet), et le `fetch` avant `next-id` vise le compagnon (`git -C <atelierRoot>`). Écarté : un `git show` sur le projet.
