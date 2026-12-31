# Plan : FEAT-146 État « Livré » d'un chantier en mode compagnon

## Approche
<!-- 2 à 5 lignes : la solution retenue et pourquoi elle plutôt qu'une autre. -->
Un domaine « livraison » : la règle, pure, dans `lib/delivery.mjs`, les commandes et les lectures de git dans `lib/cli/delivery.mjs`.
- **Déclaration** : `atelier record-delivery <ID>…` écrit `delivered_at` ; tout est contrôlé avant la première écriture.
- **Modèle** : en compagnon, la livraison remplace `state` et `awaitingDelivery` d'un chantier `done` dans `workItemEntry` ; `schemaVersion` 5 (4 est la version publiée par FEAT-151). Clé `delivery` : `null`, ou un `code` parmi `recorded` (avec `at`), `proven`, `nothing-to-deliver`, `not-proven`, `unverifiable` (avec `cause` : `commit-not-found`, `no-reference-branch`, `incomplete-history`, `timeout`, `git-failed`). `lib/ready.mjs` ne change pas.
- **Preuve** : dans `commandOverview`, après `fetchRemote` et la lecture des refs du projet, avec un nombre d'appels git constant (ADR 0041) :
  1. choisir les chantiers (compagnon, `done`, sans `delivered_at`, avec du code à livrer) ; aucun : aucun appel git ;
  2. lire en groupe les commits revus, les bases communes et les fichiers de chaque chantier ; un commit revu déjà dans l'historique de la référence est livré sans simulation ;
  3. retenir les états de la branche de référence sur la chaîne des premiers parents, hors ancêtres du commit revu, qui touchent un fichier du chantier et où tous ses fichiers ont été touchés au moins une fois depuis la base, et toujours l'état présent, en dernier (OD2) ; l'historique se lit depuis le plus récent état que tous les commits revus contiennent (OD3) ;
  4. simuler par `git merge-tree --stdin --allow-unrelated-histories` (OD4) en deux lots : le premier état de chaque chantier, puis les autres pour les seuls chantiers pas encore prouvés. Prouvé si l'arbre obtenu est celui de l'état.
- **Échéance** : 10 s pour toute la preuve, passée en paramètre ; les simulations déjà rendues comptent, le reste est « non vérifiable ».
- **Commits absents** : `git fetch` par hash, sans référence créée ; un hash refusé et cité dans l'erreur est écarté, le reste redemandé, 8 demandes au plus. Pas de demande si `fetchRemote` a échoué.

## Fichiers et couches touchés
<!-- - chemin : rôle du changement -->
- `lib/delivery.mjs` : retrait du lien de PR ; choix des chantiers, états candidats, preuve, clé `delivery`, lignes de sortie.
- `lib/cli/delivery.mjs` : retrait de `commandRecordPr` ; lectures de git, simulations, récupération des commits absents.
- `lib/cli.mjs`, `lib/write-guard.mjs` : retrait de `record-pr` et de `pr_url`.
- `lib/cli/spec.mjs`, `lib/cli/list-open.mjs` : écriture de l'en-tête et recherche d'un chantier partagées (tranche 1).
- `lib/cli/common.mjs` : `maxBuffer` de `runGit` (1 Mo par défaut, trop peu pour l'historique).
- `lib/remote.mjs` : arguments de la récupération par hash, à côté de `fetchPlan`.
- `lib/overview.mjs`, `lib/cli/overview.mjs`, `types/overview.d.ts` : livraison dans le modèle, recherche de la preuve, lignes affichées après le chemin.
- `lib/overview-page-work-items.mjs`, `lib/overview-page-texts.mjs` : résultat de la preuve dans la cellule État.
- Skills `delivered` (nouvelle) et `overview`.
- `site/` : `projet/compagnon.md`, `projet/installation.md`, `guide/demarrage-rapide.md`, `cycle/revue.md`, `fondations/chantier.md`, `reference/commandes.md`, `reference/configuration.md`, `reference/limites.md`, `reference/mises-a-jour.md`.

## Tranches
<!-- Une entrée numérotée de premier niveau par tranche, dans l'ordre : atelier y lit le nombre de tranches. -->
1. Enregistrer une livraison : en-tête, garde, commande — AC couverts : AC-5, AC-6, AC-8 — TDD : oui
2. Retirer `pr_url` et `atelier record-pr`, puis porter la livraison dans le modèle, résultats de preuve donnés en mémoire — AC couverts : AC-1, AC-5, AC-8, AC-10 — TDD : oui
   - Rouvrir d'abord les tests de la tranche 1 (spec amendée, AC-7 supprimé).
   - AC-10 : comportement déjà vrai, son test est vert d'emblée (caractérisation).
3. Prouver la livraison par git, sur les commits présents : états passés, simulations groupées, échéance, causes regroupées — AC couverts : AC-2, AC-3, AC-4, AC-13, AC-15 — TDD : oui
   - Si le diff devient trop long à relire, AC-3 passe en entier en tranche 4.
4. Récupérer les commits revus absents — AC couverts : AC-3, AC-17 — TDD : oui
5. Montrer le résultat : page, lignes de `--html` et `--open` — AC couverts : AC-9, AC-14 — TDD : oui
6. Skills et site — AC couverts : AC-11, AC-18 — TDD : non
   - AC-11, AC-18 : essai à la revue, sous Windows.
   - `CLAUDE.md`, conventions : une ligne qui renvoie à l'ADR 0079, s'il est accepté.

## Preuves ponctuelles
<!-- Tests qui ne valident que ce chantier. -->
Aucune.

## Risques et points d'attention
<!-- - risque : parade -->
- Assertions figées à modifier en tranche 2 (accord de l'utilisateur du 2026-12-28) : `record-pr` et `pr_url` dans `delivery-command` et `write-guard-delivery` ; `schemaVersion` dans `overview-command`, `overview-contract`, `overview-fetch`, `overview-follow-ups`, `overview-follow-ups-command`, `problems-command`, `history-command` et `helpers-overview-page.mjs` ; `WORK_ITEM_KEYS` d'`overview-command` ; `[FEAT-143 AC-2]` d'`overview-companion`.
- Simuler tous les états coûte environ 10 ms pièce (3 300 sur ce dépôt : 35 s) : le premier lot passe toujours avant, et l'échéance borne le second.
- `merge-tree --stdin` s'arrête en entier sur deux histoires sans lien : écarter avant le chantier sans base commune. Avec `--no-messages`, chaque réponse commence par `1` (sans conflit) ou `0`, puis l'arbre ; à vérifier aussi sous Windows.
- Windows : paires et fichiers passent par l'entrée standard. CI lente : un seul dépôt de test avec tous les cas, lu par un seul `overview --json`.
- Délai dépassé : le tester par une échéance minuscule, jamais par une attente réelle.
- Revue de la tranche 3 : refaire la mesure de fiabilité avec le vrai code, résultats dans `decisions.md`, sans script gardé.
- Aucun code ne contrôle la version de git (ADR 0037) : elle est documentée dans `guide/demarrage-rapide.md`, `projet/installation.md` et `reference/limites.md` ; `cycle/revue.md` garde le lien sans le numéro.
- Enregistrement groupé : un commit et un push par chantier ; la skill passe chaque identifiant une seule fois.
- Site, limites : sur un très gros dépôt (100 000 commits et plus de 100 chantiers pas enregistrés), l'ouverture peut dépasser 10 s, et enregistrer les livraisons réduit la recherche (RD1) ; à partir de huit commits revus disparus du remote, aucun commit absent n'est récupéré, et déclarer livrés ces chantiers les retire de la recherche ; dans un clone superficiel, demander un vieux commit revu télécharge presque tout l'historique, et au-delà de 10 s les preuves restantes sont perdues : `git fetch --unshallow`, ou enregistrer les livraisons (OD5) ; une récupération coupée laisse un fichier temporaire dans le dépôt du client, que `git gc --prune=now` retire, avec les autres objets git sans référence (RD4) ; dans un clone partiel, git demande les commits absents un par un et la première ouverture peut finir en « délai dépassé » (RD5) ; deux chantiers fusionnés en un seul squash dont le second retouche les lignes du premier ; pilote de fusion du client (`merge=ours`) ; celles que nomme la spec.
- Annonce du site : la section vise la version que donnera la clôture (0.58 depuis la fusion de FEAT-151).
- À relire ligne à ligne : exclusion des ancêtres du commit revu, contrôle du hash avant git, tri des hash refusés, absence de référence créée, échappement de la cause dans la page.
