# Bilan : FEAT-90 Historique des chantiers sur 30 jours

## 1. Résumé
`atelier overview` gagne une section « Historique », dans le modèle (clé `history`) et dans la page : par chantier, les signatures, verdicts, fusions (ou clôtures en compagnon), débrayages et autres commits des 30 derniers jours.
Une décision humaine se lit dans les documents, au premier commit qui la porte, jamais à l'auteur git.
Les 19 critères sont livrés, en 7 tranches ; `schemaVersion` reste à 1.

## 2. Livré vs spécifié
Tests dans `plugins/atelier/test/`, étiquetés `[FEAT-90 AC-x]`.

| Critère | Statut | Test |
|---|---|---|
| AC-1 : clé `history` et contrat | livré | `history-command`, `overview-contract` |
| AC-2 : fenêtre de 30 jours | livré | `history-command` |
| AC-3 : chaque commit une seule fois, sans le stash | livré | `history-command` |
| AC-4 : signature | livré | `history-decisions-command` |
| AC-5 : squash qui porte plusieurs décisions | livré | `history-merges-command` |
| AC-6 : verdict au commit qui le remplit | livré | `history-decisions-command` |
| AC-7 : une seule fusion par chantier | livré | `history-merges-command` |
| AC-8 : décision recopiée par rebase ou cherry-pick | livré | `history-decisions-command` |
| AC-9 : date de document illisible | livré | `history-decisions-command` |
| AC-10 : rattachement par `commitFormat` | livré | `history-command`, `history-decisions-command`, `conventions-commits` |
| AC-11 : débrayages et leur chantier | livré | `history-bypasses-command` |
| AC-12 : adresses absentes ou réduites | livré, amendé | `history`, `history-command` |
| AC-13 : clone superficiel | livré | `history-decisions-command`, `history-merges-command`, `overview-page-history` |
| AC-14 : branche de référence inconnue | livré | `history-merges-command`, `history-bypasses-command`, `overview-page-history` |
| AC-15 : compagnon | livré | `history-companion-command` |
| AC-16 : section de la page | livré | `overview-page-history` |
| AC-17 : textes échappés | livré | `overview-escape` |
| AC-18 : appels git constants | livré | `history-command`, `history-companion-command` |
| AC-19 : skill et site | livré, amendé | relecture et `npm run build` dans `site/` |

Écarts :
- AC-12 est limité aux adresses de forme courante (RD2) : une forme rare est affichée telle quelle, et le site le dit (AC-19).
- Trois pages du site hors du plan ont reçu quelques mots : Configuration, Démarrage rapide, Chantier.

Coût mesuré sur ce dépôt (clone superficiel de session cloud), contre `main` sans ce chantier, médiane de 5 lancements, deux séries :

| `atelier overview --json` | Avant | Après |
|---|---|---|
| Durée | 337 à 352 ms | 582 à 618 ms |
| Appels git | 11 | 18 |

En compagnon, 23 appels au lieu de 16 (mesure de la tranche 5). Le nombre ne dépend ni des branches, ni des chantiers, ni des commits. La page passe de 375 à 434 Ko.

## 3. Choix techniques
- ADR 0060 : une décision humaine se reconnaît dans les documents, au premier commit qui la porte, jamais à l'auteur git.
- Le graphe des commits est lu une fois par dépôt ; le reste se calcule en mémoire. Auteur, sujet et message ne sont lus que pour la fenêtre.
- Les fusions réutilisent la recherche de FEAT-100.
- Sans branche de référence, seules les fusions sont dites non disponibles (`mergesUnavailable`) ; le reste de la section est montré.
- Un sujet qui contient deux identifiants est rattaché au premier, règle partagée avec la numérotation et la fermeture des suites (OD4).
- Les commits non rattachés sont comptés, jamais devinés.
- `gitRaw` prend un objet d'options `{ encoding, input }`, qui réunit l'ajout de `main` et celui du chantier.

## 4. Éléments de code principaux
À lire dans cet ordre :
- `types/overview.d.ts` : le contrat de `history`.
- `lib/history.mjs` : fenêtre, rattachement, débrayages, assemblage (`historySection`).
- `lib/history-decisions.mjs` : premier commit d'une décision (`firstCommit`, `firstDecisions`).
- `lib/cli/history.mjs` : lectures git, pour le projet et le compagnon.
- `lib/overview-page-history.mjs` : textes et rendu de la section.

## 5. Pistes écartées
- Déduire l'auteur humain de l'auteur git : en session cloud, tous les commits sont au nom de Claude.
- Suivre les renommages du dossier des chantiers (ADR 0037).
- Ne lire les débrayages que dans les trailers : un squash place les lignes au milieu du message.
- Accepter une ligne `Atelier-Bypass:` indentée : une citation compterait comme un débrayage.
- Exclure la branche `atelier` du registre des numéros : du code, un test et un amendement pour un nombre indicatif (RD15).

## 6. Dette assumée
- Le nombre de commits non rattachés inclut les réservations de numéros de la branche `atelier` ; il grossira avec elles. Le site le dit.
- Dans un clone superficiel, des décisions peuvent manquer, et un débrayage peut être attribué à tort à un chantier (OD6).
- Un squash local au message par défaut de git indente les messages repris : son débrayage n'est pas montré.
- Le signataire et le verdict montrés sont ceux du premier commit connu, sans reprise d'une correction.
- `atelier overview` échoue avec « Invalid time value » sur un commit à la date forgée (OD1) ; aucun code pour ce cas.
- `lib/overview-page.mjs` compte 393 lignes sur 400 : la prochaine section demandera une scission.
- Ajouter une section à la page demande de retoucher la liste figée des titres (FEAT-89 AC-21).

## 7. Suites
- F1 : à la clôture, reporter les débrayages du chantier dans le message de squash. Un débrayage que ce message ne reprend pas disparaît de git avec la branche, et l'historique ne peut plus le montrer (SB1 ; constaté sur FIX-123).

## 8. Verdict de revue
Revues des tranches 1 à 7, puis deux revues du chantier, la seconde sans point. La revue du chantier porte sur le code fusionné avec `main`. Aucun point bloquant.

| Point | Traitement |
|---|---|
| RD1. Commentaire du contrat sur l'auteur | corrigé (2f73807) |
| RD2. AC-12 et adresses de forme inhabituelle | spec amendée (33b22fe) |
| RD3. Trois commits portent l'identifiant de l'EPIC-73 | exception acceptée (Opack, 2026-12-23) |
| RD4. AC-12 amendé et AC-6 de l'EPIC-73 | exception acceptée (Opack, 2026-12-23) |
| RD5. Deux formes de `date` absentes du contrat | corrigé (751083f) |
| RD6. Lecture du chemin d'un document écrite deux fois | corrigé (b14d15b) |
| RD7. Avertissement de `commitFormat`, faux en compagnon | corrigé (e2e3ce9) |
| RD8. Manques affirmés dans un clone superficiel (page) | corrigé (8d4f234) |
| RD9. « Aucune action » contredit par le compteur | corrigé (8d4f234) |
| RD10. Rattachement sans `commitFormat`, faux en compagnon (site) | corrigé (3adaff2) |
| RD11. Décisions manquantes affirmées (site) | corrigé (3adaff2) |
| RD12. Première valeur dite jamais corrigée | corrigé (3adaff2) |
| RD13. Détail noyé dans une cellule de tableau | corrigé (3adaff2) |
| RD14. Exemple de signataire « Claude » périmé | corrigé (1993755) |
| RD15. Réservations de numéros comptées comme non rattachées | corrigé (1993755) : dit sur le site, sans changer le code |

- Verdict : accepté
- Validé par : Opack
- Date : 2026-12-24
