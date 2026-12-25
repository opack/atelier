# Bilan : FEAT-86 Chantiers prêts et bloqués dans atelier list

## 1. Résumé
`atelier list --ready` (et `/atelier:list` : « quoi prendre ensuite », « ce qui est bloqué ») liste les chantiers non commencés prêts à démarrer et les bloqués avec la cause de chaque dépendance non livrée, jugée dans la branche de base du chantier (branche d'intégration de son EPIC, sinon branche de référence), avec la limite de travaux en cours (`wipLimit`) et l'ordre des EPIC (`epicPriority`). Premier lot de l'EPIC-73 : il pose la projection de l'index sur une ref, réutilisée par les lots suivants, et l'ADR 0025 qui remplace l'ADR 0001. Livré en cinq tranches TDD, version 0.24.0.

## 2. Livré vs spécifié
| Critère | Statut | Test |
|---|---|---|
| AC-1 : prêts (non commencés, dépendances livrées dans la base, union des versions) | livré | `ready.test.mjs`, `ready-git.test.mjs`, `relations-projection.test.mjs` |
| AC-2 : bloqués et causes dans l'ordre (abandonnée, pas dans la base, pas livrée, introuvable) | livré | `ready.test.mjs`, `ready-git.test.mjs` |
| AC-3 : dépendance qui ne vit que sur la branche courante (commit, disque, draft) | livré | `ready.test.mjs`, `ready-git.test.mjs` |
| AC-4 : branche d'intégration (plus avancée des refs, `diverged`, `missing`) | livré | `ready-integration.test.mjs` |
| AC-5 : base = branche courante, lue dans l'arbre commité de `HEAD` | livré | `ready-git.test.mjs`, `ready-integration.test.mjs` |
| AC-6 : `origin/HEAD` résolu, `main` local en retard ignoré | livré | `ready-git.test.mjs` |
| AC-7 : branche de référence introuvable (`no-reference-branch`, liste partielle, code 0) | livré | `ready.test.mjs`, `ready-git.test.mjs`, `ready-integration.test.mjs` |
| AC-8 : repli de la base signalé (`base-fallback` et ses raisons) | livré | `integration.test.mjs`, `ready-integration.test.mjs` |
| AC-9 : travaux en cours et « limite atteinte » | livré | `ready-config.test.mjs` |
| AC-10 : `wipLimit` invalide (`invalid-wip-limit`) | livré | `ready-config.test.mjs` |
| AC-11 : tri par rang d'EPIC, numéro, identifiant ; casse, doublon, cycle | livré | `ready-config.test.mjs` |
| AC-12 : `epicPriority` inconnu ou invalide (`unknown-epic`, `invalid-epic-priority`) | livré | `ready-config.test.mjs` |
| AC-13 : refus des combinaisons avec `--ready`, `atelier list` inchangé | livré | `list-output.test.mjs`, `ready-git.test.mjs` |
| AC-14 : forme JSON exacte, sans phrase affichée | livré | `ready.test.mjs` |
| AC-15 : sections vides | livré | `ready.test.mjs` |
| AC-16 : compagnon (HEAD du compagnon, sa configuration, rien d'écrit) | livré | `ready-companion.test.mjs` |
| AC-17 : projection de l'index sur une ref | livré | `relations-projection.test.mjs` |
| AC-18 : skill `list`, pages Commandes et Configuration du site | livré | vérifié par revue (tranche 5, RD18, RD19, RD23) |
| AC-19 : ADR qui précise l'ADR 0001 pour la vue d'ensemble | livré | vérifié par revue ; ADR 0025 accepté, remplace l'ADR 0001 |

Écarts :
- AC-19 : l'ADR ne « précise » pas l'ADR 0001, il le **remplace** (ADR 0014, arrivé par la fusion de `main` : un changement partiel d'un ADR en vigueur est un nouvel ADR qui réénonce toute la règle), et vit dans `docs/adr/`, pas `docs/decisions/` comme le prévoyait la spec.
- AC-19 : à la relecture critique, la règle de la branche de base est limitée à la **livraison** ; l'avancement propre d'un chantier se lit dans la version que montre `atelier list` (AB1), comme le fait le code (AC-9).
- Numéro 0024 pris par FEAT-87 sur une autre branche : l'ADR est devenu 0025 (ADR 0023).

## 3. Choix techniques
- ADR 0025 : le statut d'un chantier se juge dans l'arbre courant, sauf pour la vue d'ensemble qui le juge dans la branche de base ou de référence ; ses liens dans toutes les branches (remplace l'ADR 0001).
- Projection pure `projectIndex(index, { ref, currentBranch })` : la version du disque est rangée dans `branches` sous le nom de la branche courante, marquée `uncommitted`, pour que `describeRelation` et `relationCloseProblems` jugent sans changement (amendement du 2026-12-07).
- Versions commitées de la branche courante dans `index.heads`, propriété non énumérable, lue dans les lots `cat-file` existants : index brut inchangé, aucun appel git de plus (OD2).
- « Disque différent du commit » : en-tête, nombre de tranches et regel comparés, pas la liste des fichiers (OD1 ; `reopened` retiré après TEC-78, RD26).
- Liens par `knownLinks` (union de toutes les versions, version commitée comprise), partagé par `ready.mjs` (RD7).
- `parent` en liste dans `list --ready --json`, celui de la version montrée ; deux formes coexistent avec `list --json` jusqu'au lot 2.
- Branche de référence introuvable : avertissement `no-reference-branch`, pas de clé `unavailable` (le modèle du lot 2 le reprend).
- Existence des refs d'intégration lue dans les refs de l'index ; au plus deux `isAncestor` en cache par branche d'intégration.
- Une seule source pour l'action d'une base indisponible (`integrationAction`) et les raisons du repli (`fallbackReasonText`) (RD4, RD14).
- Messages d'avertissement de configuration : seuls les trois codes de `CONFIG_WARNING_CODES` passent par `configWarningMessage` (OD22).

## 4. Éléments de code principaux
- `plugins/atelier/lib/ready.mjs` : cœur pur de `--ready` (candidats, causes `causeOf`, `wip`, validation de `wipLimit` et `epicPriority`, rang `epicRank`, tri, JSON, `formatReady`). À lire en premier.
- `plugins/atelier/lib/cli/ready.mjs` : `commandReady`, bases réelles (référence, `origin/HEAD` résolu, intégration locale / distante), une projection par base, avertissements sur la sortie d'erreur.
- `plugins/atelier/lib/relations.mjs` : `projectIndex`, `knownLinks`, `headsOf` ; `readWorkItemIndex` (`lib/cli/relations.mjs`) rend `{ index, refs }`.
- `plugins/atelier/lib/integration.mjs` : `workItemBase` (avec `fallback`), `integrationRefChoice` (`missing`, `diverged`), `integrationAction`, `fallbackReasonText`.
- `plugins/atelier/lib/list.mjs` / `lib/cli/list.mjs` : `--ready` dans `parseListArguments`, refus des combinaisons, aiguillage.
- `plugins/atelier/skills/list/SKILL.md`, `site/reference/commandes.md`, `site/reference/configuration.md`.

## 5. Pistes écartées
- Version du disque dans un champ à part de l'index projeté (option B) : `describeRelation` aurait dit introuvable un chantier présent seulement sur le disque.
- Champs `head` dans les entrées de l'index, ou une WeakMap de module : l'un change l'index brut, l'autre sépare la donnée de son index.
- Comparer tous les `facts` pour « disque différent du commit » : la liste des fichiers diffère toujours entre disque et arbre.
- Refuser `--ready` en HEAD détaché : une vue en lecture ne bloque rien ; l'arbre lu est celui du commit HEAD.
- Un ADR qui ne dirait que la règle de la vue d'ensemble : interdit par l'ADR 0014 ; remplacer aussi l'ADR 0017 : sa décision propre ne change pas (AB2).
- Juger aussi l'avancement propre d'un chantier dans la base : tout chantier en cours y paraîtrait non commencé (AB1).

## 6. Dette assumée
- Parent qui fixe la base et le rang écrit deux fois dans `lib/ready.mjs`, remontée du rang par l'union au-delà du premier niveau (RD24) : seul l'ordre d'affichage peut diverger, dans un cas rare.
- Rang de priorité recalculé à chaque comparaison du tri (RD20) : négligeable au volume réel.
- Import en double de `relations.mjs` et message qui recopie `BASE_REF_CANDIDATES` (RD12) : cosmétique.
- Dossiers en double d'un même chantier sur la ref : la projection garde le premier (OD6).
- Test CLI d'un `epicPriority` invalide sans vérification de la valeur dans le message (OD24) : test figé trop faible.
- Un EPIC inconnu en double dans `epicPriority` est signalé deux fois (OD21).
- `atelier checks` expire (suite > 300 s) : la suite complète passe sans limite (1344/1344) ; problème connu, hors de ce chantier.

## 7. Suites
- F1 : FEAT-87 (lot 2 de l'EPIC-73) : extraire de `commandReady` (`lib/cli/ready.mjs`) une fonction qui rend le rapport sans rien afficher, et lire l'index par `readWorkItemIndex` pour avoir les `refs` (RD25).
- F2 : FEAT-88 (lot 3 de l'EPIC-73) : `openFollowUps` sur l'index projeté exige de lire les bilans dans l'arbre de la ref, `herePath` y valant `null` (OD5).

## 8. Verdict de revue
Revues de tranche : tranche 1 (2 revues), tranche 2 (2), tranche 3 (2), tranche 4 (2), tranche 5 (3) ; revues du chantier : 2 (dernière sur 998245a, après la fusion de `main`, l'acceptation de l'ADR 0025 et la version 0.24.0). Aucun point ouvert.

| Point | Traitement |
|---|---|
| RD1. `projectIndex` retombe sans bruit sur un HEAD vide sans `heads` | corrigé (d8b394a) ; test en tranche 3 (OD7) |
| RD2. `currentBranch` null (branche orpheline sans commit) | corrigé (c5af51b), reporté de la tranche 3 |
| RD3. Lisibilité de `projectIndex` | corrigé (d8b394a) |
| RD4. Texte de `base-unavailable` en double | corrigé (c692108), reporté de la tranche 2 |
| RD5. `base.unavailable` étalé tel quel dans le JSON | corrigé (2d0be64) |
| RD6. Champs et tri recopiés de `list.mjs` | corrigé (2d0be64) |
| RD7. `ready.mjs` lit `index.heads` et refait l'union des liens | corrigé (2d0be64) |
| RD8. Lignes trop longues | corrigé (2d0be64) |
| RD9. Avertissement des dossiers multiples perdu sous `--ready` | corrigé (6c2d0a2) |
| RD10. Message « branche de référence introuvable » sans test | test ajouté (34821e5), reporté de la tranche 3 |
| RD11. Variante « sans origin/HEAD » de l'AC-6 non assurée | test ajouté (34821e5), reporté de la tranche 3 |
| RD12. Import en double, message qui recopie les candidats | exception acceptée (utilisateur) : cosmétique |
| RD13. Test de bout en bout des dossiers multiples sous `--ready` | test ajouté (34821e5) |
| RD14. Raisons de `base-fallback` écrites deux fois | corrigé (c692108) |
| RB1. ADR : règle limitée aux prêts et bloqués | corrigé (fc408a2) |
| RD15. ADR : ref de suivi contre choix local / distant ; compagnon | corrigé (fc408a2) |
| RD16. ADR : règle de coût contradictoire | corrigé (fc408a2) |
| RD17. ADR : alternatives et conséquence de l'ADR 0001 perdues | corrigé (fc408a2) |
| RD18. Référence de `--ready` incomplète | corrigé (7e3d388) |
| RD19. Skill `list` et site sans `--ready` hors des exemples | corrigé (7e3d388) |
| RD20. Rang recalculé à chaque comparaison | exception acceptée (utilisateur) : coût négligeable |
| RD21. Renvois faux dans `decisions.md` et `plan.md` | corrigé (fc408a2) |
| RD22. ADR : formulation affaiblie | corrigé (70f09a0) |
| RD23. Référence : cas du compagnon ambigu | corrigé (4086add) |
| RD24. Parent de la base et du rang écrit deux fois | exception acceptée (utilisateur) : sans effet visible |
| RD25. Renvois aux lots suivants de l'EPIC-73 | corrigé (69d663a) ; suite F1 |
| RD26. Clé `reopened` encore lue par `projectIndex` | corrigé (998245a) |
| RD27. Renvoi à l'ADR 0001 remplacé | corrigé (998245a) |

- Verdict : accepté
- Validé par : Opack
- Date : 2026-12-09
