# Plan : FEAT-146 État « Livré » d'un chantier en mode compagnon

## Approche
<!-- 2 à 5 lignes : la solution retenue et pourquoi elle plutôt qu'une autre. -->
Un domaine « livraison » : les règles dans `lib/delivery.mjs`, les commandes et la lecture des PR dans `lib/cli/delivery.mjs`.
- **Commandes** : `atelier record-delivery <ID>…` écrit `delivered_at`, `atelier record-pr <ID> <url>` écrit `pr_url` ; tout est contrôlé avant la première écriture, et elles rendent le chemin de chaque spec à commiter.
- **Modèle** : en compagnon, la livraison remplace `state` et `awaitingDelivery` d'un chantier `done` dans `workItemEntry` ; clé `delivery`, `schemaVersion` 4. `lib/ready.mjs` ne change pas : une dépendance se lève à `done`, et `atelier list --ready` n'appelle jamais `gh`.
- **Lecture des PR** : par `atelier overview`, en compagnon seulement ; `gh pr view` pour `pr_url`, `gh pr list --state all --search <hash>` pour le commit revu ; `execFile` sans shell ni invite, en parallèle, un seul délai global de 10 s, passé en paramètre.

## Fichiers et couches touchés
<!-- - chemin : rôle du changement -->
- `lib/delivery.mjs` (nouveau) : chantier sans rien à livrer, chantiers dont les PR se lisent, état d'une PR, clé `delivery`, refus et lignes de sortie.
- `lib/cli/delivery.mjs` (nouveau) : les deux commandes, la lecture par `gh`.
- `lib/write-guard.mjs` : `delivered_at` et `pr_url` dans `COMMAND_SPEC_FIELDS`.
- `lib/cli/spec.mjs` : écriture de l'en-tête extraite de `updateSpec` et partagée ; `lib/cli.mjs` : table des commandes.
- `lib/overview.mjs`, `lib/cli/overview.mjs`, `types/overview.d.ts` : livraison dans le modèle, lecture des PR, lignes affichées après le chemin.
- `lib/overview-page-work-items.mjs`, `lib/overview-page-texts.mjs` : état de la PR dans la cellule État, que la popup reprend.
- Skills `delivered` (nouvelle), `overview`, `close` ; `templates/report.md` et `templates/en/report.md` : ligne `PR du client` retirée.
- `site/` : `projet/compagnon.md`, `reference/commandes.md`, `reference/configuration.md`, `reference/limites.md`, `reference/mises-a-jour.md`.

## Tranches
<!-- Une entrée numérotée de premier niveau par tranche, dans l'ordre : atelier y lit le nombre de tranches. -->
1. Enregistrer un lien et une livraison : en-tête, garde, deux commandes — AC couverts : AC-5, AC-6, AC-7, AC-8 — TDD : oui
2. La livraison dans le modèle : règle pure, états de PR donnés en mémoire, contrat en version 4 — AC couverts : AC-1, AC-2, AC-10, AC-13, AC-15 — TDD : oui
   - AC-10 : comportement déjà vrai, son test est vert d'emblée (caractérisation).
3. Lire les PR avec `gh` : lancement, délai global, causes regroupées sur la sortie d'erreur — AC couverts : AC-2, AC-3, AC-4, AC-13 — TDD : oui
4. Montrer l'état des PR : page, lignes de `--html` et `--open` — AC couverts : AC-9, AC-14 — TDD : oui
5. Skills, templates et site — AC couverts : AC-11, AC-12, AC-16 — TDD : non
   - AC-11, AC-12, AC-16 : essai à la revue, sous Windows.

## Preuves ponctuelles
<!-- Tests qui ne valident que ce chantier. -->
Aucune.

## Risques et points d'attention
<!-- - risque : parade -->
- Tests existants dont une assertion figée change (à inscrire dans `decisions.md`), tranche 2 : `schemaVersion` dans `overview-command`, `overview-contract`, `overview-fetch`, `overview-follow-ups`, `overview-follow-ups-command`, `problems-command`, `history-command` et `helpers-overview-page.mjs` ; « Clos » en compagnon dans `overview-companion`.
- `pr_url` édité à la main : contrôler `https://` aussi à la lecture, sinon une valeur en `-` devient une option de `gh` ; mal formé, il donne « inconnu » et la cause nomme la spec.
- Vrai `gh` du poste atteint par un test : isoler `gh` dans `helpers.mjs` (`GH_CONFIG_DIR` vide, jetons retirés). Faux `gh` muet : `exec sleep`, sinon le processus enfant survit à l'arrêt.
- Appel de `gh` testé sous Linux seulement ; le choix des chantiers à lire se teste en pur, donc partout.
- Compagnon déjà rempli : tous les clos sont lus d'un coup et certains restent « inconnu » après 10 s ; à mesurer à l'essai, le site conseille l'enregistrement en une fois.
- Enregistrement groupé : un commit et un push par chantier ; à dire dans la skill.
- Skill `close` : la question du lien passe après `done`.
- Site, limites : lien d'une PR fusionnée remplacé à la main par celui d'une PR ouverte (AD8) ; PR fusionnée qui cite le hash complet dans son texte.
- Annonce du site : la section vise la version que donnera la clôture (0.57 aujourd'hui).
- À relire ligne à ligne : lancement de `gh`, écriture de plusieurs specs, échappement du lien dans la page.
