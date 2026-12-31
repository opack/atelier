# Bilan : FIX-123 atelier use récupère le remote quand le chantier est introuvable

<!-- Écrit à la clôture, à partir de la spec, du journal de décisions, du diff et de review.md. Se lit seul.
Pour un FIX : sections 1, 2, 4, 7 et 8 suffisent, plus la cause réelle. -->

## 1. Résumé
`atelier use` et `atelier move` récupèrent eux-mêmes le remote (`git fetch --quiet --no-prune`, une fois, sans invite, 60 s au plus) quand le chantier, sa branche officielle ou la cible de `move` est introuvable dans les refs connues, puis redécident. Le refus « introuvable » ne conseille plus `git fetch`, et un clone superficiel conseille `git fetch --unshallow` sur les refus fondés sur un test d'ancêtre.
Pour qui : toute session cloud, dont la copie de travail neuve ne connaît que sa branche ; `/atelier:use <ID>` y marche du premier coup. État final : deux tranches livrées et revues, revue du chantier validée, ADR 0052 accepté.

## Cause réelle
Confirmée : la cause probable de la spec. `use` ne lisait que les refs déjà connues et rendait `unknownRefusal`, qui conseillait un `git fetch` au lieu de le faire, comme le spécifiait AC-12 de FEAT-119. La cause était dans la spec de FEAT-119, pas dans un défaut de code.
Même schéma ailleurs : `move` avait le même défaut, corrigé en tranche 2. D'autres commandes jugent sur les refs connues sans récupérer (`atelier list`, `overview`, `next-id`, `base`) ; elles restent ainsi, l'ADR 0052 bornant la récupération par la CLI à `use` et `move` : `/atelier:new` récupère le remote avant `next-id` et `base`, et `base` dit quand un fetch est à faire.

## 2. Livré vs spécifié
| Critère | Statut | Test |
|---|---|---|
| AC-1 : `use X --json` récupère le remote et bascule sur `b` | livré | `test/pointer-use-fetch.test.mjs` `[FIX-123 AC-1]` |
| AC-2 : `use X --here` après récupération | livré | `test/pointer-use-fetch.test.mjs` `[FIX-123 AC-2]` |
| AC-3 : branche officielle introuvable, récupérée | livré | `test/pointer-use-fetch.test.mjs` `[FIX-123 AC-3]` |
| AC-4 : absent partout, une récupération puis refus sans conseil | livré | `test/pointer-use-fetch.test.mjs` `[FIX-123 AC-4]` |
| AC-5 : sans remote, plusieurs remotes sans choix | livré | `test/pointer-use-fetch.test.mjs`, `test/remote.test.mjs` `[FIX-123 AC-5]` |
| AC-6 : fetch en échec ou au-delà du délai | livré | `test/pointer-use-fetch.test.mjs`, `test/remote.test.mjs` `[FIX-123 AC-6]` (délai de 60 s relu à la revue de la tranche 1, aucun test ne le prouve) |
| AC-7 : rien à récupérer quand tout est trouvé | livré | `test/pointer-use-fetch.test.mjs` `[FIX-123 AC-7]` |
| AC-8 : `--no-prune` malgré `fetch.prune=true` | livré | `test/pointer-use-fetch.test.mjs` `[FIX-123 AC-8]` |
| AC-9 : compagnon, récupération du projet | livré | `test/pointer-companion-fetch.test.mjs` `[FIX-123 AC-9]` |
| AC-10 : compagnon, X absent : aucune récupération | livré | `test/pointer-companion-fetch.test.mjs` `[FIX-123 AC-10]` |
| AC-11 : `move` récupère avant tout refus ou remède | livré | `test/pointer-move-fetch.test.mjs`, `test/pointer-companion-fetch.test.mjs` `[FIX-123 AC-11]` |
| AC-12 : cible de `move` absente ou sur des refs écartées | livré | `test/pointer-move-fetch.test.mjs` `[FIX-123 AC-12]` |
| AC-13 : conseil `--unshallow` en clone superficiel | livré | `test/pointer-shallow.test.mjs` `[FIX-123 AC-13]` |
| AC-14 : skills et site décrivent la récupération | livré, vérifié à la revue | revues de la tranche 2 (RD2) et du chantier |

Écarts à la spec : aucun sur les critères. La liste des fichiers du §4 cite `lib/cli/pointer-official.mjs`, que la livraison n'a pas eu à modifier (la seconde lecture passe par la boucle `decideWithFetch`).
Amendement du 2026-12-17 : le « remède » de `move` quand la récupération n'aboutit pas, et la cible seulement sur des refs écartées (§4, AC-11, AC-12).
Tests figés de FEAT-119 retouchés par décision de l'utilisateur : `[FEAT-119 AC-12]` (U1, U2), `[FEAT-119 AC-22]` (D1), `[FEAT-119 AC-21]` et `[FEAT-119 AC-25]` (D2, D3, assertions inchangées). Après la clôture, par débrayage : un second test `[FEAT-119 AC-25]` monté sur un `origin` nu distinct (D4), parce que git ≥ 2.48 crée `origin/HEAD` au fetch (CI de la PR en git 2.56).

## 3. Choix techniques
- ADR 0052 : `use` et `move` récupèrent le remote une seule fois, et seulement quand le chantier ou sa branche est introuvable.
- La décision pure demande la récupération (`fetched: null` donne `{ fetch: { branch } }`) ; la CLI récupère, vide le cache de la ref de base, relit et redécide une fois (`decideWithFetch`). Écarté : un prédicat `needsFetch` qui recopiait les conditions de la décision.
- Remote : celui de la règle du remote pour la branche cherchée, sinon celui de la branche par défaut ; jamais le compagnon (ADR 0018) ; `--no-prune` (refs distantes qui servent de preuve à `/atelier:branches`).
- Les causes (erreur de git masquée par `maskedAddress`, délai, règle du remote) n'ont qu'une source, `fetchNote` et `fetchWarning`, aplaties sur une ligne (OD2).
- Le caractère superficiel est lu par la CLI (`isShallow`, une fois par commande) et passé aux décisions pures ; le conseil `--unshallow` a son propre texte (RD3), distinct de celui d'`atelier base`.
- Deux tranches au lieu des sept proposées par le planner : le socle et `use` revus avant que `move` s'appuie dessus.

## 4. Éléments de code principaux
- `plugins/atelier/lib/cli/pointer-fetch.mjs` : `decideWithFetch` (la boucle décision, récupération, relecture), `isShallow`.
- `plugins/atelier/lib/pointer-fetch.mjs` : `fetchNote`, `fetchWarning`, `shallowAdvice`, `unknownRefusal`, `unfoundRefusal`.
- `plugins/atelier/lib/remote.mjs` : `FETCH_LIMIT_MS`, `fetchPlan`, `fetchFailure` ; `plugins/atelier/lib/cli/remote.mjs` : `fetchRemote`.
- `plugins/atelier/lib/pointer.mjs` (`decideUse`) et `plugins/atelier/lib/pointer-move.mjs` (`decideMove`, `decideUnfoundMove`) : où la récupération est demandée et comment son issue entre dans les refus et le remède.
- `plugins/atelier/lib/cli/pointer-use.mjs`, `plugins/atelier/lib/cli/pointer-move.mjs` : câblage des commandes.
- Tests : `test/helpers-pointer.mjs` (`clonedRepository`, `bareRepository`, `onRemoteOnly`, `fetchWitness`, `knowsRef`, `tracedRun`) et `test/helpers-pointer-companion.mjs` (`companionWorld()` redirige l'URL du client vers un dépôt nu local).

## 5. Pistes écartées
- Laisser la skill lancer le `git fetch` puis relancer la commande : seconde passe que la règle des skills traite comme une erreur, et la skill ne peut pas savoir quand le fetch est utile.
- Récupérer à chaque `use` ou `move` : coût réseau sur le chemin courant, contraire à AC-7.
- Approfondir d'office un clone superficiel : coûteux, et hors du contrôle de l'utilisateur.
- Un lanceur de git injectable pour prouver le délai de 60 s : interface et code pour un seul test.
- Une constante partagée pour le conseil `--unshallow` avec `atelier base` (RD3).
- Sept, cinq ou trois tranches ; une seule (diff trop gros pour une relecture sérieuse).

## 6. Dette assumée
- Le délai de 60 s n'est prouvé par aucun test, seulement relu ; un fetch tué au délai peut laisser un verrou `.lock`.
- `isShallow` lance un `git` de plus à chaque `use` et `move`, chemin courant compris ; la seconde décision relit aussi `uncommittedFiles` et `git worktree list`, que le fetch ne change pas.
- Hors compagnon, une branche déclarée `b` qui suit un autre remote que celui de la branche par défaut n'est pas récupérée (refus avec les refs écartées).
- La règle « refus divergé en compagnon + conseil » s'écrit chez les deux appelants (`decideUse`, `decideMove`), pour éviter un cycle d'import.
- `isShallow` duplique un appel écrit en ligne dans `lib/cli/integration.mjs` et `lib/cli/merge-commit.mjs`.
- `lib/pointer.mjs` est à 397 lignes : le prochain ajout devra le scinder.
- Les nouveaux tests ajoutent environ 6 s à la suite (mesure locale) ; la durée en CI Windows n'a pas été mesurée.

## 7. Suites
- F1 : le refus « la version officielle de X n'est portée que par r/b » (`lib/pointer.mjs`) repose aussi sur un test d'ancêtre mais n'a pas le conseil `--unshallow` : AC-13 ne l'énumère pas ; à ajouter si un cas réel se présente.
- F2 : `site/fondations/chantier.md` ne mentionne pas la récupération du remote par `use` (« Il refuse quand la branche officielle est introuvable ») ; une demi-phrase suffit.

## 8. Verdict de revue
Revue 1 de la tranche 1 (commit 44025096) : aucun point. Revue 1 de la tranche 2 (commit c07a8952) : RD1 à RD3. Revue 1 du chantier (commit 142d075a) : RD4. Revue 2 du chantier (commit 3604872f, montée de version 0.39.1) : aucun point. Aucun bloquant sur tout le chantier. Version livrée : 0.39.1.

| Point | Traitement |
|---|---|
| RD1. Ré-export `unknownRefusal` devenu inutile | corrigé (4b2b128) |
| RD2. La skill `move` disait à tort que le déplacement a lieu quand la récupération échoue pour une cible | corrigé (4b2b128) |
| RD3. Conseil `--unshallow` en deux textes, écart au plan non consigné | corrigé (écart consigné dans `plan.md` et `decisions.md`, décision de l'utilisateur) |
| RD4. Mode `fetched` indéfini resté de la tranche 1 : conseil « git fetch » mort | corrigé (cf4da37) |

- Verdict : accepté
- Validé par : Opack
- Date : 2026-12-17
