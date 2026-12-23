# Décisions : TEC-72 Suite de tests portable

## 2026-12-06 : la tranche 1 se fait sans TDD malgré `tdd: yes`
- Contexte : le correctif de l'AC-3 est dans `plugins/atelier/test/helpers.mjs`, dans les `testPaths`, donc figé pendant le build : test et correctif ne peuvent pas être séparés.
- Écarté : TDD sur la tranche 1, parce que le build ne pourrait pas toucher `helpers.mjs`.
- Conséquence : en local (TEMP en nom long), le test de l'AC-3 passerait avant le correctif ; la preuve du nom court vient de la CI `windows-latest` (tranche 3).

## 2026-12-06 : retirer `init.templateDir` vide du fichier de configuration des tests
- Contexte : sans modèles, `git init` ne crée pas `.git/info/exclude` ; `pointTo` (`helpers.mjs`) et `companion-copy.test.mjs` y écrivent et casseraient (ENOENT). La configuration globale et système étant neutralisée et `GIT_TEMPLATE_DIR` retiré, git n'utilise que ses modèles d'origine, inoffensifs.
- Écarté : garder le réglage et ajouter un `mkdirSync` aux deux endroits, parce que c'est de la configuration en plus qui crée elle-même la casse à parer.
- Conséquence : la spec (§ isolation) liste `init.templateDir` vide : amendement requis (`/atelier:amend`) avant les tests de la tranche 2.

## 2026-12-06 : ne pas modifier l'ADR 0002 pour le passage à Node 22
- Contexte : la règle des ADR sur `main` (`site/projet/pret-pour-ia.md`) : « On ne le modifie pas : une nouvelle décision le remplace par un nouvel ADR. » La ligne de 0002 (« atelier impose Node 20 au moins ») est une conséquence factuelle de coût.
- Écarté : un nouvel ADR qui remplace 0002, disproportionné pour une ligne de coût ; une exception à la règle, parce qu'elle affaiblit la règle pour un cas mineur.
- Conséquence : le minimum Node 22 vit dans `engines`, `CLAUDE.md` et le site. L'AC-6 et le § Node 22 de la spec citent l'ADR 0002 : amendement requis (`/atelier:amend`) avant la tranche 3. L'AC-10 d'EPIC-55 aussi : amendé le 2026-12-06 (RD15 de la revue du chantier), avec le lot 1 de son plan (sans ADR 0002 ni `templateDir`).

## 2026-12-06 : le test de l'AC-3 va dans un nouveau `helpers.test.mjs`
- Contexte : le test porte sur les utilitaires de test partagés (`plugins/atelier/test/helpers.mjs`), un domaine qui n'avait pas de fichier de tests.
- Écarté : `common.test.mjs`, parce qu'il teste `lib/common.mjs`, un autre domaine.
- Conséquence : les prochains tests des utilitaires partagés vont dans `helpers.test.mjs`.

## 2026-12-06 : une seule regex pour les variables `GIT_*` retirées (tranche 2)
- Contexte : `scripts/git-test-env.mjs` retire une liste de noms exacts et les familles `GIT_CONFIG_KEY_n` / `GIT_CONFIG_VALUE_n`, avec des noms insensibles à la casse sous Windows.
- Écarté : deux listes (noms exacts et préfixes), parce qu'une regex construite depuis la liste, avec le drapeau `i`, traite la casse de Windows en une seule passe.

## 2026-12-06 : OD1 et OD2 corrigés, OD3 rouvre les tests, OD4 écarté (tranche 2)
- OD1 : la regex est écrite dans un template literal, où `\d` devient `d`, donc `GIT_CONFIG_KEY_n` / `GIT_CONFIG_VALUE_n` ne sont pas retirés. Corrigé après la réouverture des tests (OD3), pour que le nouveau test échoue d'abord sur ce défaut.
- OD2 : `XDG_CONFIG_HOME` gardait son `\` final sous Windows ; il vaut maintenant `path.dirname(fileURLToPath(import.meta.url))`.
- OD3 : les tests ne piégeaient que 3 des variables à retirer et ne vérifiaient pas que `GIT_TRACE*` et `GIT_EXEC_PATH` sont gardés, ce qui a laissé passer OD1. Tests rouverts (`/atelier:write-tests`) pour vérifier la liste complète.
- OD4 écarté : l'effet de `core.excludesFile =` et `core.attributesFile =` vides n'est pas prouvé isolément (le déplacement de `XDG_CONFIG_HOME` couvre déjà le piège de la machine A, et aucun piège ne porte sur les attributs). Les deux protections se recouvrent, aucun échec réel possible. L'AC-1 prouve donc moins que la phrase « comportement vérifié par l'AC-1 » de la spec.

## 2026-12-06 : limite connue, des variables `GIT_*` gardées changent encore le résultat des tests (RD1, tranche 2)
- Contexte : la liste des variables retirées (spec §3) garde toute autre `GIT_*`. Certaines changent ce que git produit : `GIT_DEFAULT_HASH=sha256` (hashs de 64 caractères, `companion-flow.test.mjs` en attend 40), `GIT_DEFAULT_REF_FORMAT`, `GIT_CEILING_DIRECTORIES`, et `GIT_AUTHOR_*` / `GIT_COMMITTER_*`, que git passe à ses hooks de commit.
- Écarté : les ajouter à la liste, parce qu'aucun cas réel ne les pose (ni ce dépôt, ni la CI, et `npm test` ne tourne dans aucun hook git) et que la correction coûte un amendement et un nouveau cycle de tests figés.
- Conséquence : un échec dû à l'une d'elles est bruyant (test en échec, pas de résultat faux). Le jour où `npm test` tourne dans un hook git ou sur une machine qui en pose une, elle rejoint la liste, avec amendement et test.

## 2026-12-06 : shell par défaut pour les étapes de la matrice (tranche 3, corrigé par RD4)
- Contexte : sous Windows, npm lance les scripts de `package.json` par `cmd.exe` (`script-shell` par défaut), quel que soit le shell de l'étape : le shell de l'étape ne choisit que le lanceur de npm (`npm.cmd` sous pwsh et cmd, le script shell `npm` sous bash). Le script `test` ne dépend d'aucun shell : Node ≥ 21 développe lui-même le glob `*.test.mjs`.
- Écarté : `shell: bash` sur la matrice, parce que le shell par défaut (pwsh) passe par `npm.cmd`, le lanceur qu'ont les utilisateurs de PowerShell et cmd.
- Conséquence : aucune étape ne fixe de shell ; le job `tests`, sur `ubuntu-latest`, a déjà bash par défaut.

## 2026-12-06 : `actions/checkout@v5` et `actions/setup-node@v5` au lieu des `@v4` du plan (RD3, tranche 3)
- Contexte : les `@v4` visent Node 20 ; GitHub les force sous Node 24 avec une annotation de dépréciation sur chaque job.
- Écarté : `@v4` comme `site.yml` (le plan), parce qu'une CI neuve d'un chantier motivé par la fin de vie de Node 20 ne démarre pas avec des actions qui le visent. `setup-node@v5` n'active pas de cache sans `packageManager` dans `package.json` : rien d'autre ne change. `site.yml` est hors périmètre.

## 2026-12-06 : tranche 4 (corrections révélées par la CI) retirée du plan
- Contexte : la CI de la PR #61 est verte du premier coup sur les 4 lancements (run 47698620744, commit 57ebbc3) : aucun échec à corriger. Le plan prévoyait ce retrait.
- Conséquence : l'ancienne tranche 5 (version, protection de `main`, essai en échec) devient la tranche 4, dernière du chantier. La preuve du `TEMP` en nom court de l'AC-3 est faite par les jobs `windows-latest`.

## 2026-12-06 : protection de `main`, lectures d'avant, requête et retour arrière (tranche 4)
- Lectures d'avant (2026-12-06) :
  - `gh api repos/opack/atelier/branches/main/protection` : `404 Branch not protected`, aucune protection classique.
  - `gh api repos/opack/atelier/rules/branches/main` : `[{"type":"deletion",…,"ruleset_id":27767692},{"type":"non_fast_forward",…,"ruleset_id":27767692}]`, ruleset `main` actif (interdiction de supprimer `main` et de forcer le push). Le `PUT` de la protection classique ne touche pas aux rulesets : ces deux règles restent.
  - Dépôt public : la protection classique est disponible (pas de 403).
- Requête, à exécuter avec l'accord de l'utilisateur, après la revue de la tranche :
  ```
  gh api -X PUT repos/opack/atelier/branches/main/protection --input - <<'JSON'
  {
    "required_status_checks": { "strict": false, "checks": [ { "context": "tests", "app_id": 15368 } ] },
    "enforce_admins": false,
    "required_pull_request_reviews": null,
    "restrictions": null
  }
  JSON
  ```
  À lancer sous bash (outil Bash, Git Bash), le heredoc n'existant pas sous PowerShell. `app_id` 15368 est GitHub Actions (lu sur les check runs de 57ebbc3) : un statut posé par un autre outil ne satisfait pas le contrôle. Limite (RD6) : tout job Actions nommé `tests` le satisfait, y compris dans un workflow modifié par la PR elle-même (un workflow `pull_request` tourne avec les fichiers de la PR) ; la relecture de la PR reste le garde-fou. Aucune règle classique à reprendre (404).
- Retour arrière (RD8), consigné aussi au bilan :
  - retour à l'état d'avant TEC-72 : `gh api -X DELETE repos/opack/atelier/branches/main/protection` (aucune protection classique ; le ruleset n'est pas touché) ; il retire toute la protection classique, y compris des règles ajoutées après TEC-72 ;
  - CI qui bloque à tort (spec §6), retrait du seul contrôle obligatoire : `gh api -X DELETE repos/opack/atelier/branches/main/protection/required_status_checks`.
- Écarté : `contexts: ["tests"]`, forme dépréciée dont le lien à l'application est implicite (celle qui a posé le statut récemment), là où `checks` le rend explicite et stable ; un ruleset pour le contrôle obligatoire, parce que la spec (AC-5) le lit dans la protection classique.
- Fenêtre (SD15, SD20) : la PR #51 (`opack/Atelier`), ouverte vers `main`, attendra le contrôle `tests` entre la pose et la fusion de TEC-72.
- Procédure de fin (RD7), dans l'ordre SD20, chaque étape avec l'accord de l'utilisateur, sous bash :
  1. Vérifier que `main` n'a pas bougé (RD10) : `git fetch origin main && git merge-base --is-ancestor origin/main HEAD` ; en échec, intégrer `main` (`git merge --no-edit origin/main`), remettre la version de `main` puis la monter (RD11) : `git checkout origin/main -- plugins/atelier/.claude-plugin/plugin.json && npm run version:minor` (jamais `version:minor` seul, qui monterait la version déjà montée), `git add plugins/atelier/.claude-plugin/plugin.json && git commit --no-edit` pour conclure la fusion, repasser par la revue, puis reprendre ici. Ensuite pousser la branche du chantier, puis poser la protection (requête ci-dessus).
  2. Essai en échec (AC-4) : `git switch -c tec/TEC-72-essai-echec` depuis HEAD ; ajouter `throw new Error('TEC-72 failing trial');` en tête de `plugins/atelier/lib/common.mjs` (la plupart des fichiers de tests le chargent, directement ou par la CLI : échec certain sur les 4 lancements) ; `git commit -am 'test(lib): [TEC-72] failing trial, do not merge'`, dans le même appel bash que la modification (sinon le hook de fin lancerait les contrôles sur un `lib/` cassé) ; `git push -u origin tec/TEC-72-essai-echec` ; `gh pr create --base main --head tec/TEC-72-essai-echec --title '[TEC-72] Essai en échec (ne pas fusionner)' --body 'PR jetable de TEC-72 (AC-4) : fermée sans fusion.'`. Jamais de `gh pr merge`, avec ou sans `--admin`.
  3. Relevé : `gh pr view <n> --json headRefOid,mergeStateStatus,statusCheckRollup`, relu tant que `tests` n'y figure pas encore (RD13 ; sauf `mergeStateStatus` `DIRTY`, qui arrête tout de suite, RD14), qu'un check run n'est pas `COMPLETED` ou que l'état vaut `UNKNOWN`. Attendu : `headRefOid` égal au commit cassé, `tests` en `FAILURE`, `mergeStateStatus` `BLOCKED`. Tout autre résultat : nettoyage (étape 4), puis arrêt ; la suite se décide avec l'utilisateur (RD10, RD12). Cas possibles : `UNSTABLE`, le contrôle n'est pas obligatoire (la pose a échoué) ; `DIRTY`, conflit avec `main` (aucune CI lancée) ; `tests` en succès, la casse n'a pas pris.
  4. Nettoyage (RD9) : `git switch tec/TEC-72-suite-tests-portable` d'abord (depuis la branche de tête, gh basculerait sur `main`, extraite dans un autre worktree, et s'arrêterait avant de supprimer la branche distante), puis `gh pr close <n> --delete-branch`.
  5. Relecture (AC-5) : `gh api repos/opack/atelier/branches/main/protection` donne `required_status_checks.strict: false`, `checks: [{"context":"tests","app_id":15368}]`, `enforce_admins.enabled: false` ; `allow_force_pushes.enabled: false` et `allow_deletions.enabled: false` y apparaissent : ce sont les valeurs par défaut de la protection classique, que le ruleset impose déjà, pas des règles nouvelles. `gh api repos/opack/atelier/rules/branches/main` donne toujours `deletion` et `non_fast_forward` (ruleset 27767692).
  6. Lectures d'avant et d'après, relevé de l'essai, réglage et les deux retours arrière recopiés au bilan (`report.md`).
