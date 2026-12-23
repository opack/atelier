# Plan : FEAT-125 Réserver identifiants et numéros d'ADR par une branche registre

## Approche
Un domaine pur `lib/registry.mjs` (format strict, sujets `reserve`, classement `--porcelain`, budget de 30 s, fichier des numéros en attente, rattrapage, amorçage, `--check`) et ses entrées / sorties dans `lib/cli/registry.mjs` (fetch, `hash-object` / `mktree` / `commit-tree`, `push --porcelain --no-verify <remote> <sha>:refs/heads/atelier`, tentatives) et `lib/cli/registry-command.mjs` (`reserve`, `next-id`). Le domaine garde le nom `registry` de la spec ; ses identifiants exportés sont qualifiés (`numberRegistry…`) et l'en-tête du module le distingue du registre des compagnons (ADR 0020). Choix de conception :
- branche absente prouvée par `fetch` puis `ls-remote --exit-code` (code 2), jamais déduite d'une ref de suivi périmée ; deux amorçages simultanés se départagent par le refus du second push, sans force ;
- après un push réussi, `update-ref` met à jour `refs/remotes/<remote>/atelier`, que `next-id` lit sans réseau ;
- pas de cycle d'import : l'inventaire des ADR passe dans `lib/cli/adr-inventory.mjs`, `commandNextId` dans `lib/cli/registry-command.mjs` ;
- point d'injection entre lecture du compteur et push par un setter exporté, réservé aux tests ; le clone B de l'AC-3 réserve en processus séparé (ADR 0033) ;
- délai de chaque appel au réseau : `min(PUSH_LIMIT_MS, reste du budget)`, calculé en pur, horloge et délais injectables.

## Fichiers et couches touchés
- `plugins/atelier/lib/registry.mjs` (nouveau, pur), `lib/registry-catch-up.mjs` au-delà de 400 lignes.
- `plugins/atelier/lib/common-code-paths.mjs` (nouveau, tranche 1) : `LOCAL_SETTINGS` et `nonCodePaths`, déplacés à l'identique de `lib/common.mjs` pour le garder sous 400 lignes.
- `plugins/atelier/lib/common.mjs` : `FIXED_NAMES` (branche `atelier`, `last-work-item-id`, `last-adr-id`, fichier des numéros en attente, `reserve`).
- `plugins/atelier/lib/cli/registry.mjs`, `lib/cli/registry-command.mjs`, `lib/cli/adr-inventory.mjs`, `lib/cli/registry-check.mjs` (E/S de `--check`), `lib/cli/registry-pending.mjs` (fichier des numéros en attente, déplacé de `lib/cli/registry.mjs`) (nouveaux).
- `plugins/atelier/lib/cli/identifiers.mjs`, `lib/cli/adr.mjs`, `lib/cli.mjs` ; `lib/cli/conventions.mjs` et `lib/conventions.mjs` (retrait de `reserves-id`) ; `lib/adr.mjs` (`ADR_CREATION_RECIPE`).
- Tests nouveaux : `registry`, `registry-reserve`, `registry-offline`, `registry-catch-up`, `registry-catch-up-push`, `registry-catch-up-plan`, `registry-catch-up-same-id`, `registry-usage`, `registry-reasons`, `registry-bootstrap`, `registry-check`, `registry-check-offline`, `registry-adr`, `registry-companion` ; adaptés : tests de `next-id`, `conventions*.test.mjs`, `companion-roots.test.mjs`, `helpers-adr.mjs` (`adrRecipeProblems`), `architecture-adr.test.mjs`.
- Skills `new`, `plan`, `adr`, `review`, `init`, `close` et celles qui renvoient à la recette ; `templates/decisions.md`.
- Site : pages du §3 de la spec (`site/projet/compagnon.md` et `site/reference/commandes.md` citent `reserves-id`).

## Tranches
1. Réserver en ligne, module pur compris (format, sujets, titre, classement `--porcelain`, budget, push, tentatives, point d'injection, dépôt du registre en compagnon) — AC couverts : AC-2, AC-3, AC-9, AC-15, AC-16, AC-17 — TDD : oui
2. Numéros en attente (fichier `<ID>\t<titre>` atomique et strict, numéro de repli, dernière récupération après refus, `next-id`, extraction `adr-inventory` ; ligne coupée à la première tabulation, le titre pouvant en contenir (RD4, revue 1 de la tranche 1) ; numéro de repli de chaque variante de branche invalide de l'AC-15 vérifié) — AC couverts : AC-4, AC-5, AC-10, AC-15, AC-26 — TDD : oui
3. Rattrapage, `--sync`, `--drop`, code 5, `--json` (champ `reason` en codes stables dans tous les cas, texte dans un champ `message` : OD4 de la tranche 2) — AC couverts : AC-18, AC-19, AC-20, AC-21, AC-22, AC-24, AC-26 — TDD : oui
4. Amorçage et `--check` — AC couverts : AC-1, AC-7, AC-23 — TDD : oui
5. `adr new` par le registre, compagnon, retrait de `conventions reserves-id`, identité d'un numéro au rattrapage (identifiant et titre) — AC couverts : AC-6, AC-8, AC-11, AC-16, AC-25, AC-27 — TDD : oui
6. Textes : skill `new`, recette de création d'un ADR et sa garde `adrRecipeProblems` inversée, skill `adr`, `templates/decisions.md`, site ; version mineure avant fusion — AC couverts : AC-12, AC-13, AC-14 — TDD : non

## Risques et points d'attention
- Arguments du push (AC-9) : construits par une fonction pure et testés (`--no-verify`, ni force, ni `+`, ni source vide, ni `--delete`) ; relecture ligne à ligne.
- Raisons réelles de `[remote rejected]` (`cannot lock ref`, `failed to update ref`, règle de protection) : classement testé en pur, cas « autre » par un hook `pre-receive` du dépôt nu ; l'échec de verrou n'est pas reproductible, à relire.
- Ne jamais pousser une branche qui n'est pas un registre : lecture stricte avant tout push, relue ligne à ligne.
- Ref de suivi périmée quand le fetch échoue : hors-ligne prévu (numéro en attente puis rattrapage).
- Processus orphelins sous Windows quand le délai tue git : `windowsHide`, budget global, vérification en CI Windows.
- Durée de la suite : un dépôt nu par `describe`, clones `--local` ; `npm run measure:tests` avant les revues des tranches 1 et 3.
- Tests existants d'`adr new` (tranche 5) : sans remote, ou registre posé d'avance, pour ne pas déclencher l'amorçage.
- Renommage atomique sous Windows (EPERM, EBUSY) : échec signalé, ancien fichier jamais perdu.
- États transitoires entre tranches (branche absente vue comme réservation impossible jusqu'à la tranche 4 ; `reserves-id` retiré en tranche 5, cité par la skill `new` jusqu'à la tranche 6 ; recette périmée jusqu'à la tranche 6) : tout dans la même PR, aucune fusion en cours de route (le plugin actif est celui de `main`, ADR 0008).
- Compagnon : rien dans le dépôt du code (ADR 0021), relu ligne à ligne.
- Spec incomplète sur cinq points (aucun remote ; amorçage et numéros en attente ; `--check` ; `--sync` sans branche ; désignation d'un ADR pour `--drop`) : `/atelier:amend` avant les tests de la tranche 1.
