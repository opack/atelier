# Bilan : FEAT-146 État « Livré » d'un chantier en mode compagnon

## 1. Résumé
En compagnon, la vue d'ensemble dit enfin si le client a fusionné le code d'un chantier clos. Git seul le prouve, chez tout hébergeur ; quand il ne le peut pas, l'utilisateur le déclare par `/atelier:delivered`.
Livré avec la page, les deux skills et le site, essayé sous Linux et Windows. FEAT-151, livré avant, a refait cette page : les deux chantiers y sont réunis.

## 2. Livré vs spécifié
| Critère | Statut | Test |
|---|---|---|
| AC-1 | Livré | `overview-companion.test.mjs`, `overview-contract.test.mjs`, `[FEAT-146 AC-1]` |
| AC-2 | Livré | `delivery-proof.test.mjs`, `[FEAT-146 AC-2]` |
| AC-3 | Livré | `delivery-proof.test.mjs`, `delivery-proof-fetch.test.mjs`, `[FEAT-146 AC-3]` |
| AC-4 | Livré | `delivery-proof.test.mjs`, `[FEAT-146 AC-4]` |
| AC-5 | Livré | `delivery-command.test.mjs`, `[FEAT-146 AC-5]` |
| AC-6 | Livré | `delivery-command.test.mjs`, `[FEAT-146 AC-6]` |
| AC-8 | Livré | `write-guard-delivery.test.mjs`, `[FEAT-146 AC-8]` |
| AC-9 | Livré | `overview-page-work-items-filters.test.mjs`, `overview-escape.test.mjs`, `[FEAT-146 AC-9]` |
| AC-10 | Livré | `ready-companion.test.mjs`, `close.test.mjs`, `[FEAT-146 AC-10]` |
| AC-11 | Livré | Essai sous Linux (revue de la tranche 6) et sous Windows (Opack, 2026-12-31) |
| AC-13 | Livré | `delivery-proof.test.mjs`, `[FEAT-146 AC-13]` |
| AC-14 | Livré | `overview-html.test.mjs`, `[FEAT-146 AC-14]` |
| AC-15 | Livré | `delivery-proof.test.mjs`, `[FEAT-146 AC-15]` |
| AC-17 | Livré | `delivery-proof-fetch.test.mjs`, `[FEAT-146 AC-17]` |
| AC-18 | Livré | Essai sous Linux (revue de la tranche 6) et sous Windows (Opack, 2026-12-31) |

AC-7, AC-12 et AC-16 ont été supprimés par l'amendement du 2026-12-28.

Écarts :
- Ajout à la spec : sur une phrase comme « ça y est, FEAT-12 est livré », Claude propose d'enregistrer la livraison et n'écrit que sur un oui (`decisions.md`, 2026-12-30).
- Lot 9 d'EPIC-14 : son objectif annonce le lien de la PR. Il n'est pas livré, git l'ayant rendu inutile.

## 3. Choix techniques
- ADR 0078 : dans un compagnon, la livraison se prouve par git ou se déclare dans la spec, sans changer le statut (remplace l'ADR 0068).
- ADR 0079 : atelier ne parle à un dépôt distant que par git, jamais par un hébergeur ni ses outils.
- Simulations groupées en un appel, `git merge-tree --stdin`, qui demande git 2.39 (`decisions.md`, 2026-12-28).
- Base commune calculée sur un seul graphe lu dans git, au lieu d'un appel par chantier (`decisions.md`, 2026-12-29).
- Fiabilité mesurée sur ce dépôt : 89 chantiers livrés reconnus sur 100, aucun faux « Livré » (`decisions.md`, 2026-12-30).

## 4. Éléments de code principaux
- `lib/delivery.mjs` : la règle, pure. `deliveryOf` donne la livraison d'un chantier, `statesToTry` les états à simuler, `proofsFromSimulations` la réponse.
- `lib/cli/delivery.mjs` : `commandRecordDelivery` (déclaration) et `deliveryProofs` (lectures de git, récupération des commits absents, échéance de 10 s).
- `lib/overview.mjs`, `types/overview.d.ts` : la clé `delivery` du modèle.
- `lib/overview-page-work-items.mjs`, `stateHtml` : l'état et le résultat de la preuve dans la page.
- `skills/delivered/SKILL.md`, `skills/overview/SKILL.md` : la déclaration et la proposition d'enregistrer.
- `site/projet/compagnon.md`, « Livraison chez le client » : la règle pour l'utilisateur.

## 5. Pistes écartées
- Lire la PR du client avec `gh` : ne vaut que pour GitHub et demande un outil connecté. Codé en partie dans la tranche 1, retiré avant toute publication.
- Garder `gh` en complément de git : la déclaration à la main couvre les cas restants à moindre coût.
- Enregistrer sans demander une livraison prouvée : l'affichage n'écrit rien.
- Skill `delivered` verrouillée, avec un rappel au démarrage de session : du code de hook pour un gain faible.

## 6. Dette assumée
- Un code modifié entre la revue et la fusion n'est pas reconnu : il faut le déclarer.
- Rien ne vérifie une déclaration, et aucune commande ne l'annule. Quand Claude la propose d'après une phrase, seule une consigne le retient d'écrire sans oui.
- Les limites de la preuve (très gros dépôt, clone superficiel ou partiel, commits perdus, récupération coupée, pilote de fusion du client) sont dans `site/reference/limites.md`.
- Une suite reprise par un chantier livré se lit « Clos » et non « Livré », seulement si ce chantier a été clos sur une autre branche du compagnon ; l'ADR 0077 demande le même état partout (`decisions.md`, 2026-12-31).
- Après la fusion de FEAT-151, la page et l'enregistrement ont été réessayés sous Linux, pas sous Windows.
- Pas essayés : git 2.39 à 2.42, GitLab et Bitbucket.

## 7. Suites
- F1 : préciser dans `site/projet/compagnon.md` et `site/reference/commandes.md` qu'un commit revu absent n'est demandé au remote que si la récupération du remote a abouti.
- F2 : revoir les causes de blocage « pas livrée » et « livrée mais pas dans la branche de base » (`lib/ready.mjs`, `lib/overview-page-texts.mjs`) : elles parlent du statut `done`, alors que « Livré » a maintenant un autre sens en compagnon.

## 8. Verdict de revue
Dix revues, toutes validées : tranches 1, 2, 3 et 5 (une chacune), tranches 4 et 6 (deux chacune), chantier (deux, la seconde après la fusion de FEAT-151). Aucun bloquant.

| Point | Traitement |
|---|---|
| RD1 | exception acceptée (Opack) : échéance dépassée sur un très gros dépôt, limite documentée |
| RD2 | corrigé (dde9db4), test ajouté (d66fce6) |
| RD3 | corrigé (d66fce6) |
| RD4 | exception acceptée (Opack) : fichier temporaire après une récupération coupée, limite documentée |
| RD5 | exception acceptée (Opack) : clone partiel, limite documentée |
| RD6, RD7, RD8 | corrigé (ca833ba) |
| RD9 | sans objet : essai sous Windows réussi le 2026-12-31 |
| RD10 | corrigé (c88eb8e) |

- Verdict : accepté
- Validé par : Opack
- Date : 2026-12-31
