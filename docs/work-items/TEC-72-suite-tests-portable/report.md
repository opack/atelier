# Bilan : TEC-72 Suite de tests portable

## 1. Résumé
Lot 1 d'EPIC-55. `npm test` ignore désormais toute la configuration git de la machine (module préchargé par `node --import`), les dossiers temporaires des tests sont résolus, une CI lance la suite sous Node 22 et 24 sur Linux et Windows, et son job `tests` est obligatoire pour fusionner sur `main`. Node 22 devient le minimum déclaré ; le plugin passe en 0.21.0. La CI est verte du premier coup sur les 4 lancements : aucune casse propre à une plateforme n'existait.

## 2. Livré vs spécifié
| Critère | Statut | Test |
|---|---|---|
| AC-1 | livré | `git-test-env.test.mjs` : « machine A… », « machine B… », « the preload removes the inherited GIT_* variables… » `[TEC-72 AC-1]` |
| AC-2 | livré | `git-test-env.test.mjs` : « git run by a test file launched by npm test reads the tests configuration » `[TEC-72 AC-2]` |
| AC-3 | livré | `helpers.test.mjs` : « a temporary directory is already resolved… » `[TEC-72 AC-3]` ; le `TEMP` en nom court est prouvé par les jobs `windows-latest` de la PR #61 |
| AC-4 | livré | CI de la PR #61 verte sur les 4 lancements (run 47698620744 sur 57ebbc3, puis run 47709248666 sur d7d8ff8, `tests` vert) ; essai en échec ci-dessous |
| AC-5 | livré | lectures d'avant et d'après ci-dessous |
| AC-6 | livré | vérifié en revue (tranche 3, chantier) : `engines` `>=22` dans les deux `package.json`, `CLAUDE.md`, `site/guide/demarrage-rapide.md`, `site/projet/installation.md` |
| AC-7 | livré | vérifié en revue (tranche 4) : 0.21.0, `main` en 0.20.0 |

Écarts par rapport à la spec signée, tous amendés :
- `init.templateDir` vide retiré du fichier de configuration des tests : sans modèles, `git init` ne crée pas `.git/info/exclude`, où écrivent deux utilitaires de test.
- ADR 0002 non modifié (un ADR ne se modifie pas) : il garde sa mention historique de Node 20 ; l'AC-10 d'EPIC-55 a été amendée en conséquence (RD15).
- Tranche des corrections retirée : la CI n'a révélé aucun échec.
- Tests rouverts une fois (OD3) pour vérifier la liste complète des variables `GIT_*` retirées et gardées.

### Essai en échec (AC-4)
PR jetable #62, branche `tec/TEC-72-essai-echec` (commit 372fc49 : `throw` en tête de `plugins/atelier/lib/common.mjs`), fermée sans fusion et branche supprimée. Relevé `gh pr view 62 --json headRefOid,mergeStateStatus,statusCheckRollup`, une fois les jobs terminés :
- `headRefOid` : `372fc49633713a302ff1ad32a9f3f49b5044f48f`, le commit cassé ;
- `suite` (22 et 24, `ubuntu-latest` et `windows-latest`) : `COMPLETED` / `FAILURE` sur les 4 ;
- `tests` : `COMPLETED` / `FAILURE` ;
- `mergeStateStatus` : `BLOCKED`.

### Protection de `main` (AC-5)
- Avant (2026-12-06) :
  - `gh api repos/opack/atelier/branches/main/protection` : `404 Branch not protected`.
  - `gh api repos/opack/atelier/rules/branches/main` : `deletion` et `non_fast_forward` (ruleset 27767692, `main`).
- Réglage posé (2026-12-06) :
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
- Après :
  - `gh api repos/opack/atelier/branches/main/protection` : `required_status_checks.strict: false`, `checks: [{"context":"tests","app_id":15368}]`, `enforce_admins.enabled: false` ; `allow_force_pushes` et `allow_deletions` à `false` (valeurs par défaut, que le ruleset impose déjà) ; tout le reste à `false`.
  - `gh api repos/opack/atelier/rules/branches/main` : inchangé, `deletion` et `non_fast_forward` (ruleset 27767692).
- Retour arrière :
  - retour à l'état d'avant TEC-72 : `gh api -X DELETE repos/opack/atelier/branches/main/protection` (retire toute la protection classique, y compris une règle ajoutée après TEC-72 ; le ruleset n'est pas touché) ;
  - CI qui bloque à tort, retrait du seul contrôle obligatoire : `gh api -X DELETE repos/opack/atelier/branches/main/protection/required_status_checks`.

## 3. Choix techniques
- Isolation par un module préchargé (`node --import ./scripts/git-test-env.mjs` dans le script `test`) plutôt que par les utilitaires de test : tout `git`, lancé par un test ou par la CLI, hérite de `process.env`, y compris dans un fichier qui n'importe pas `helpers.mjs`.
- Configuration des tests dans un fichier statique versionné (`scripts/git-test-env.gitconfig`), désigné par `GIT_CONFIG_GLOBAL` ; `GIT_CONFIG_NOSYSTEM=1` ; `XDG_CONFIG_HOME` vers un dossier sans `git/`. Le module ne lance pas git et n'écrit rien.
- Variables `GIT_*` héritées retirées par une seule regex insensible à la casse (Windows), construite depuis une liste en dur (celle de `git rev-parse --local-env-vars` plus quelques autres) ; `GIT_TRACE*` et `GIT_EXEC_PATH` gardés.
- Module et configuration sous `scripts/`, hors des `testPaths`, pour que la garde du gel les laisse modifiables en build.
- CI : matrice `suite` (Node 22 / 24 × Ubuntu / Windows, `fail-fast: false`) et job agrégateur `tests`, seul contrôle obligatoire, pour qu'un changement de la matrice ne laisse pas les PR en attente.
- Contrôle obligatoire déclaré par `checks` avec l'`app_id` de GitHub Actions (15368), `strict: false`, `enforce_admins: false`.
- `actions/checkout@v5` et `actions/setup-node@v5`, les `@v4` visant Node 20.

## 4. Éléments de code principaux
- `scripts/git-test-env.mjs` : le préchargement, à lire en premier ; la liste des variables retirées y vit.
- `scripts/git-test-env.gitconfig` : la configuration git que voient les tests.
- `package.json` (racine) : script `test`, qui précharge le module.
- `.github/workflows/tests.yml` : la CI.
- `plugins/atelier/test/git-test-env.test.mjs` : machines piégées A et B, témoin sans préchargement.
- `plugins/atelier/test/helpers.mjs` : `temporaryDirectory` passe par `realpathSync.native`.

## 5. Pistes écartées
- `init.templateDir` vide : supprime `.git/info/exclude`, que deux utilitaires de test écrivent.
- Un ADR qui remplace 0002 pour le passage à Node 22 : disproportionné pour une ligne de coût.
- `shell: bash` sur la matrice : le shell par défaut passe par `npm.cmd`, le lanceur des utilisateurs Windows.
- `contexts: ["tests"]` pour le contrôle obligatoire : forme dépréciée au lien d'application implicite.
- Un ruleset pour le contrôle obligatoire : la spec le lit dans la protection classique.
- Corriger chaque test plutôt que les utilitaires pour les dossiers temporaires.

## 6. Dette assumée
- Un fichier de test lancé seul par `node --test <fichier>` sans `--import ./scripts/git-test-env.mjs` n'est pas isolé (documenté dans `CLAUDE.md`).
- Des variables `GIT_*` gardées changent encore le résultat (`GIT_DEFAULT_HASH`, `GIT_DEFAULT_REF_FORMAT`, `GIT_CEILING_DIRECTORIES`, `GIT_AUTHOR_*`, `GIT_COMMITTER_*`) : aucun cas réel, échec bruyant (RD1).
- L'effet de `core.excludesFile =` et `core.attributesFile =` vides n'est pas prouvé isolément : le déplacement de `XDG_CONFIG_HOME` couvre déjà le piège (OD4).
- `safe.directory` neutralisé : un test dans un dépôt d'un autre propriétaire échouerait ; aucun n'existe.
- Git 2.36, minimum documenté, n'est pas testé par la CI.
- Tout job Actions nommé `tests` satisfait le contrôle, y compris d'un workflow modifié par la PR elle-même : la relecture de la PR reste le garde-fou (RD6).
- Pas de `concurrency` dans `tests.yml` : un nouveau push n'annule pas les runs précédents (RD5).
- L'identifiant du chantier dans les préfixes des dossiers temporaires de `git-test-env.test.mjs` et `helpers.test.mjs` (RD2, RD17).
- Les `-c user.name…` de `helpers.mjs` et les `GIT_ENV` des tests compagnon sont devenus redondants, mais restent valables.
- `plan.md` garde des mentions périmées (`actions/*@v4`, « sous réserve de l'amendement ») : `decisions.md` fait foi.

## 7. Suites
- F1 : `atelier check-commits` accepterait l'identifiant du parent (`rel_parent`) pour un commit qui ne touche que le dossier de ce parent (RD18 : amendement d'EPIC-55 fait depuis la branche de TEC-72).

## 8. Verdict de revue
Revues : tranche 1 (1 revue, aucun point), tranche 2 (1 revue), tranche 3 (2 revues), tranche 4 (5 revues), chantier (4 revues). Aucun point bloquant sur tout le chantier ; dernière revue du chantier (a7b7541) sans point.

| Point | Traitement |
|---|---|
| RD1. Variables `GIT_*` gardées qui changent encore le résultat | corrigé (66d2d9a) : limite documentée dans `decisions.md` ; décidé par Opack |
| RD2. Identifiant du chantier dans les préfixes temporaires de `git-test-env.test.mjs` | exception acceptée (Opack) : cosmétique |
| RD3. `actions/*@v4` visent Node 20 | corrigé (0ab35b8) : `@v5` |
| RD4. Mécanisme faux du shell de la matrice dans `decisions.md` | corrigé (0ab35b8) |
| RD5. Pas de `concurrency` dans `tests.yml` | exception acceptée (Opack) : hors spec, aucun échec réel |
| RD6. Justification de `app_id` inexacte | corrigé (a1cdb8b) |
| RD7. Procédure d'essai en échec et de relecture imprécise | corrigé (a1cdb8b) |
| RD8. Retour arrière qui retire toute la protection | corrigé (a1cdb8b) : deux commandes |
| RD9. `gh pr close --delete-branch` depuis la branche jetable | corrigé (9576c70) |
| RD10. `main` non vérifiée avant la pose | corrigé (9576c70) |
| RD11. Double montée de version | corrigé (54ed7d1) |
| RD12. Arrêt au relevé sans nettoyage | corrigé (54ed7d1) |
| RD13. Relecture qui n'attend pas `tests` | corrigé (54ed7d1) |
| RD14. Attente infinie sur une PR `DIRTY` | corrigé (356fec1) |
| RD15. AC-10 d'EPIC-55 exige l'ADR 0002 mis à jour | spec amendée (13359a6) : AC-10 d'EPIC-55 ; décidé par Opack |
| RD16. CI de tests absente de `CLAUDE.md` et du README | corrigé (6e36372) |
| RD17. Identifiant du chantier dans le préfixe temporaire de `helpers.test.mjs` | exception acceptée (Opack) : même motif que RD2 |
| RD18. Commit 13359a6 au nom d'EPIC-55 | exception acceptée (Opack) : l'identifiant décrit ce que le commit modifie ; suite F1 |
| RD19. Ligne CI de `CLAUDE.md` incomplète | corrigé (cb00e21) |
| RD20. Ligne CI laissant croire `tests` obligatoire sur `epic/**` | corrigé (ec6e926) |

- Verdict : accepté
- Validé par : Opack
- Date : 2026-12-06
