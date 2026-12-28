# Bilan : FEAT-143 Tableaux exploitables dans la vue d'ensemble

## 1. Résumé
La page de `/atelier:overview` montre chaque chantier et chaque suite ouverte une seule fois, dans deux tableaux qui se trient, se filtrent et se cherchent.
Chaque chantier a un seul état, le même dans la page, dans le modèle JSON et dans `atelier list --ready`. Un identifiant cité mène à sa ligne et ouvre une popup.
Les 22 critères sont livrés, en huit tranches. Rupture annoncée sur le site : `schemaVersion` passe à 3, les brouillons quittent « prêts » et « bloqués », et les travaux en cours ne comptent que les chantiers commencés.

## 2. Livré vs spécifié
Les tests sont dans `plugins/atelier/test/` et portent l'étiquette du critère.

| Critère | Statut | Test |
|---|---|---|
| AC-1, état de chaque chantier | Livré | `overview-states`, `overview-contract` |
| AC-2, `done` en compagnon ou sans branche de référence | Livré | `overview-states`, `overview-companion` |
| AC-3, lot | Livré | `overview-lots` |
| AC-4, tableau unique | Livré | `overview-page-work-items` |
| AC-5, causes, avancement, travaux en cours | Livré | `overview-page-work-items` |
| AC-6, état écrit et coloré | Livré | `overview-page-work-items` |
| AC-7, compteurs | Livré | `overview-page-work-items-filters` |
| AC-8, tri | Livré | `overview-table-script`, `overview-page-work-items-sort` |
| AC-9, filtres cumulés | Livré | `overview-page-work-items-filters` |
| AC-10, clos masqués | Livré | `overview-page-work-items-filters` |
| AC-11, recherche de mots | Livré | `overview-table-script` |
| AC-12, tableau des suites | Livré | `overview-page-follow-ups-table` |
| AC-13, liens | Livré | `overview-page-links` |
| AC-14, ligne masquée | Livré | `overview-page-follow-link` ; défilement et surlignage vérifiés dans Chromium |
| AC-15, popup | Livré | `overview-page-popup`, `overview-page-popup-opening` ; ouverture et fermeture vérifiées dans Chromium, à la souris et au clavier |
| AC-16, textes piégés | Livré | `overview-page-links`, `overview-page-popup` |
| AC-17, sans JavaScript | Livré | `overview-page-work-items-filters`, `overview-page-work-items-sort`, `overview-page-links` |
| AC-18, modules embarqués | Livré | `architecture-embedded-scripts` |
| AC-19, demande comprise par son sens | Livré | aucun test : deux essais de `/atelier:follow-ups` sur ce dépôt, consignés dans `decisions.md` (tranche 6) |
| AC-20, de prêt à en cours | Livré | `overview-states`, `overview-companion` |
| AC-21, `atelier list --ready` | Livré | `ready`, `ready-git`, `overview-states`, `overview-contract` |
| AC-22, accessibilité | Livré | `overview-page-work-items-sort`, `overview-page-work-items-filters`, `overview-page-popup-opening` ; contraste ci-dessous |

La spec a été amendée pendant le chantier : `started_at` abandonné au profit de l'existence du plan, AC-20 réécrit, AC-2 limité aux branches de base inconnues.

Mesures demandées par la spec, sur les 141 chantiers de ce dépôt, avant la seconde revue :

| Mesure | Avant | Après |
|---|---|---|
| `atelier overview --html` | 897 ms | 911 ms |
| `atelier list --ready` | 273 ms | 286 ms |
| Poids de la page | 466 Ko | 691 Ko |
| Poids compressé | 82 Ko | 99 Ko |

- Contraste (seuil AA : 4,5) : pastilles d'état d'au moins 6,16, compteurs 6,33, texte des lignes 7,55, liens 7,83 ; 5,99 au plus bas sur une ligne surlignée.
- Toutes lignes montrées : tri de 8 à 26 ms, recherche 5 ms.

## 3. Choix techniques
- Commencé = `plan.md` existe : ni champ, ni commande, ni commit de plus. L'ADR 0067, qui proposait `started_at`, est rejeté.
- `readyAnalysis` calcule les états et le rapport de `--ready` dans la même boucle : la page et la commande ne peuvent pas diverger.
- Les rangs de tri sont calculés à la génération et posés en attributs `data-` : la page ne recopie aucune règle de la CLI (ADR 0026).
- Le script de la page reste fait de modules sans import, embarqués fonction par fonction (ADR 0034). Un test l'impose à tout fichier `lib/*-script.mjs`.
- Les tests exécutent ce script dans un petit document de test, sans dépendance.
- La popup est un seul élément, rempli en `textContent` et vidé à la fermeture.

## 4. Éléments de code principaux
Dans `plugins/atelier/lib/`, à lire dans cet ordre :
- `ready.mjs` : `hasStarted` et `readyAnalysis`, la règle d'état ;
- `overview.mjs` : le modèle, avec `state`, `lot` et `causes` ; contrat dans `types/overview.d.ts` ;
- `overview-page-table.mjs` : ce que les deux tableaux partagent ;
- `overview-page-work-items.mjs`, `overview-page-work-items-filters.mjs` et `overview-page-follow-ups.mjs` : les deux tableaux ;
- `overview-table-script.mjs` : tri, filtres, recherche et suivi d'un lien, dans la page ;
- `overview-page-links.mjs` : les liens dans un texte déjà échappé ;
- `overview-page-popup.mjs` et `overview-popup-script.mjs` : la popup.

## 5. Pistes écartées
- `started_at` et une commande `atelier start` : le plan suffit à dire qu'un chantier est pris.
- jsdom : le projet n'a aucune dépendance.
- Surlignage par `:target` : un second lien vers la même ligne ne la surlignerait plus.
- Montrer les clos dès qu'un EPIC est choisi : contraire à la spec ; un message dit qu'ils sont peut-être masqués.
- Popup placée dessous : elle couvrirait les identifiants suivants de la colonne.

## 6. Dette assumée
- La popup cache le titre de la ligne survolée. Dans une fenêtre très basse, le clavier ne fait pas défiler une popup qui déborde.
- Un lien coupé sur deux lignes peut fermer la popup quand le pointeur descend vers elle.
- Sans JavaScript, un lecteur d'écran lit les libellés vides de la popup.
- Un FIX, TEC ou SPIKE signé sans plan est « En cours » dès sa signature, jusqu'à FEAT-147.
- Placement de la popup, largeurs et aspect : sans test, ils ne se voient que dans un navigateur.
- `overview-page-work-items.test.mjs` et `helpers-overview-dom.mjs` approchent 400 lignes : le prochain chantier qui les complète les scinde.
- `decisions.md` dépasse le seuil de mots de `atelier commit-docs` : huit tranches en supervision minimale, où chaque choix se consigne.

## 7. Suites
- F1 : `atelier check-plan` lit les critères dans toute la spec, amendements compris : une ligne d'amendement qui commence par un critère supprimé le réclame encore au plan (`specCriteria`, `lib/slices.mjs`).
- F2 : la recherche de `atelier list` ne suit pas la règle de mots de la page (AC-11) : elle cherche une suite de caractères.
- F3 : ménage des tests de la vue d'ensemble : imports en double dans `overview-companion.test.mjs` et `architecture-embedded-scripts.test.mjs`, test d'`overview-script.test.mjs` recouvert par ce dernier, `followUpOf` écrit deux fois dans les tests de liens.
- F4 : essayer la page dans Firefox et Safari, et avec un lecteur d'écran réel : seul Chromium l'a été.
- F5 : pour FEAT-147, pousser le plan dès qu'il est commité, sinon un chantier paraît libre aux autres clones, et ajouter le critère « un FIX signé sans plan est prêt ou bloqué ».

## 8. Verdict de revue
Neuf revues de tranche (deux pour la tranche 1) et deux revues du chantier. Aucun point bloquant.

| Point | Traitement |
|---|---|
| RD1, commentaires gardant l'ancien sens de « started » | corrigé (955ba70) |
| RD2, deux textes du site inexacts | corrigé (cdcaed8) |
| RD3, cinq commits portent [EPIC-73] | exception acceptée (Claude) |
| RD4, état `signed` mal décrit | corrigé (4ee032b) |
| RD5, recherche par numéro sans test | test ajouté (bdc89e0) |
| RD6, message trompeur quand des clos sont masqués | corrigé (273e2cb) |
| RD7, colonne État élargie par le tableau des suites | corrigé (b1587fb) |
| RD8, documentation des liens inexacte | corrigé (da079a2) |
| RD9, API inutilisées du document de test | corrigé (b097edf) |
| RD10, libellés vides lus par un lecteur d'écran | corrigé (2201832) |
| RD11, popup d'une suite mal décrite | corrigé (f5a4d06) |
| RD12, version annoncée dépassée | corrigé (81f16ff, puis d084bae) |
| RD13, « commencé » faux pour un EPIC | corrigé (81f16ff) |
| RD14, variable morte | corrigé (408d0b9) |
| RD15, colonne État élargie par une pastille longue | corrigé (443a71c) |
| RD16, « En cours » coupé en deux lignes par la correction de RD15 | corrigé (cc8a102) |

- Verdict : accepté
- Validé par : Opack
- Date : 2026-12-28
