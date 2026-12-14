# Plan : FEAT-88 Suites des bilans dans la vue d'ensemble

## Approche
<!-- 2 à 5 lignes : la solution retenue et pourquoi elle plutôt qu'une autre. -->

Une ligne d'assemblage `followUps` dans `overviewModel`, calculée par les fonctions existantes (`openFollowUps`, `followUpCiters`, `followUpJson`) appliquées à l'index projeté sur la branche de référence (`projectIndex`) : aucune règle nouvelle, la projection donne déjà le bon jugement (citeur absent de la référence : `status` null et branche courante dans `branches`, donc `in-progress` ; citeur présent : `branches` vide). `closedAt` = `String(here.done_at ?? '')` de la version projetée, comme dans `atelier follow-ups`.

Câblage : une fonction pure `followUpReports(index, { referenceBranch, currentBranch })` (`lib/overview.mjs`) rend `[{ id, directory }]` des chantiers `done` dans la référence ; la CLI lit ces bilans par un seul `git cat-file --batch` (rien si la liste est vide) et passe `reports` (Map id → texte) à `overviewModel`, qui reprojette (pure, quasi gratuit ; signature additive). Écartés : la CLI qui projette et passe `reference` au modèle (change la signature testée par `overview.test.mjs`) ; un lecteur injecté dans le module pur (impur dans `lib/`, ADR 0026).

Index : `buildWorkItemIndex` garde `directory` sur chaque version de branche ; `projectIndex` donne à l'entrée projetée le `directory` de la version de la ref (celui de `heads` pour la branche courante). Le `directory` de premier niveau de l'index brut ne change pas (`workItemBase` en tire le nom de la branche d'intégration).

## Fichiers et couches touchés
<!-- - chemin : rôle du changement -->

- `plugins/atelier/lib/relations.mjs` (365 lignes, environ +5) : `directory` par version de branche et dans la projection ; commentaire de `projectIndex` mis à jour.
- `plugins/atelier/lib/overview.mjs` : `followUpReports`, `followUpsOf(reference, reports)`, clé `followUps` ; sans branche de référence, `followUps: []` et `unavailable: [{ section: 'followUps', reason: 'no-reference-branch' }]`.
- `plugins/atelier/lib/cli/overview.mjs` : lecture des bilans par `catFileBatch` sur la ref complète (`refs/heads/…` ou `refs/remotes/…`, d'après `local` dans l'index) ou `HEAD` quand la ref est la branche courante (compagnon compris), `<ref>:<workItemsDir>/<directory>/report.md` ; un bilan absent est ignoré.
- `plugins/atelier/types/overview.d.ts` : type `OverviewFollowUp` et clé `followUps`.
- `plugins/atelier/lib/overview-page.mjs` (322 lignes, environ +35) : `followUpsSection`, `'followUps'` dans `SECTIONS` entre `ready` et `relations`, textes dans `TEXTS`, `TEXTS.unavailableReasons` (code inconnu affiché tel quel) utilisé par `unavailableSection` et `unknownUnavailable` ; scinder `TEXTS` en `overview-texts.mjs` au-delà de 400 lignes.
- Tests nouveaux : `overview-follow-ups.test.mjs` (modèle pur), `overview-follow-ups-command.test.mjs` (dépôts jetables, compagnon, appels git), cas de page (`overview-page.test.mjs`, scindé en `overview-page-follow-ups.test.mjs` au-delà de 400 lignes) et d'échappement (`overview-escape.test.mjs`).
- Tests de FEAT-87 à adapter sans changer ce qu'ils vérifient : `overview-command.test.mjs` (clés, `unavailable`), `helpers-overview-page.mjs` (`followUps: []` dans `modelOf`), `overview-escape.test.mjs` (`ALL_UNAVAILABLE`, modèle `FULL`), ordre des sections, `overview-contract.test.mjs` ; `relations-projection.test.mjs` (dossier projeté).
- `plugins/atelier/skills/overview/SKILL.md`, `site/reference/commandes.md` (ligne `atelier overview`) : section `followUps` et section « Suites ouvertes ».
- Version : `npm run version:minor` (section ajoutée au contrat), en tranche 4.

## Tranches
<!-- Une entrée numérotée de premier niveau par tranche, dans l'ordre : atelier y lit le nombre de tranches.
Chaque tranche : livrable seule, relisible en moins de 15 minutes ; tests, build et revue se font par tranche.
Une tranche garde son numéro ; on ne retire du plan que des tranches à venir.
Chaque tranche déclare son TDD : une tranche qui n'a rien à tester (doc, site, version) se déclare « TDD : non » ; « TDD : oui » exige au moins un AC.
1. <tranche> — AC couverts : AC-1, AC-2 — TDD : oui|non -->

1. Dossier projeté et modèle pur des suites : `directory` par version de branche et dans la projection (dossier renommé) ; `followUpReports` ; `followUps` dans `overviewModel` à partir de `reports` fournis (fermée par une ligne, par un citeur `done` ; citeur en cours dans la référence avec `branches` vide, même `done` ailleurs ; citeur `abandoned` ignoré ; citeur seulement sur la branche courante → `in-progress` avec cette branche ; origine `done` seulement hors de la référence exclue ; liste vide) ; `unavailable` sans référence ; type dans `overview.d.ts` et test du contrat (clés exactes, ordre, `schemaVersion` à 1). — AC couverts : AC-1, AC-2, AC-3, AC-4, AC-5, AC-6 — TDD : oui
2. Lecture des bilans dans la branche de référence et `atelier overview --json` : un `cat-file --batch` sur la ref complète ou `HEAD` ; fermeture commitée ou non sur la branche courante ; `report.md` modifié sans commit ; dossier renommé d'une branche à l'autre ; compagnon ; adaptation de `overview-command.test.mjs` ; appels git comptés par `GIT_TRACE2_EVENT` vers un dossier (un fichier par processus, comme `scripts/measure-tests.mjs`) pour N = 0, 1 et 3 ; équivalence avec `atelier follow-ups` lancé sur `main` (§7) ; tests de `follow-ups` et `close-follow-up` intacts. — AC couverts : AC-1, AC-2, AC-3, AC-4, AC-6, AC-7, AC-9, AC-10 — TDD : oui
3. Section « Suites ouvertes » de la page : après « Prêts et bloqués », avant « Relations » ; titre avec le nombre ; `<ul>`/`<li>` ; référence, texte, état en toutes lettres, date de clôture (« date inconnue » si vide), citeurs et branches ou « branche de référence » ; phrase de vide ; « non disponible » par `TEXTS.unavailableReasons` ; textes piégés (`</script>`, `"`, `&`, U+2028) dans la section et le modèle embarqué ; `followUps: []` dans `modelOf`. Relecture ligne à ligne de l'échappement. — AC couverts : AC-5, AC-6, AC-8 — TDD : oui
4. Skill, site, version et mesure : `SKILL.md` de `/atelier:overview`, ligne `atelier overview` de `site/reference/commandes.md` (clé `followUps`, section de la page, jugement dans la branche de référence, `follow-ups` inchangé) ; `npm run version:minor` ; durée de `atelier overview --json` avant et après sur ce dépôt, consignée pour le bilan. — AC couverts : AC-10, AC-11 — TDD : non

## Risques et points d'attention
<!-- - risque : parade -->

- Ref ambiguë pour `cat-file` (`main:<chemin>` avec un tag homonyme) : ref complète ou `HEAD` ; test avec un tag homonyme si peu coûteux.
- Dossier du bilan : seule la version de la ref fait foi, jamais le dossier de l'arbre courant ; deux dossiers du même identifiant dans la ref : le premier est pris (`find`), cas documenté, non traité (lot 4 d'EPIC-73, AC-15).
- `directory` changé dans l'index projeté : vérifier qu'aucun appelant de `projectIndex` (`lib/ready.mjs`) ne s'en sert.
- Tests de FEAT-87 qui cassent : adaptés à l'étape des tests de la tranche qui les touche, sans changer ce qu'ils vérifient.
- Échappement : les textes des suites viennent de branches poussées par n'importe qui ; tout passe par `escapeHtml`, puis `embedJson` ; relecture ligne à ligne en tranche 3.
- Comptage des appels git sous Windows : `GIT_TRACE2_EVENT` vers un dossier, pas de faux `git` dans le PATH.
- Ordre des suites : par `closedAt` en chaîne ; un `done_at` absent se trie en tête, comme dans `follow-ups`.
- Tailles : `overview-page.mjs` et `overview-page.test.mjs` approchent 400 lignes : scinder si dépassement.
