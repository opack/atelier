# Bilan : FIX-113 Réserver le numéro d'un ADR dès sa création

## 1. Résumé
Les skills récupèrent le remote avant de numéroter un ADR, puis commitent et poussent l'ADR seul dès sa création pour réserver son numéro ; `/atelier:adr` récupère le remote avant de contrôler et d'accepter.
Une recette unique, dans `/atelier:plan` §5 étape 4, est citée par toutes les skills qui créent un ADR ; le site décrit la réservation et ce qui reste invisible. ADR 0047 accepté, qui remplace l'ADR 0023.
État final : livré, version du plugin 0.32.1.

## 2. Livré vs spécifié
| Critère | Statut | Test |
|---|---|---|
| AC-1 : chaque consigne qui crée un ADR applique la recette ou y renvoie | livré | revue 1 (recherche `adr new`, « crée l'ADR ») : `plan`, `review`, `new` §4 et §7, `sign`, `close` (SPIKE, renumérotation), `adr`, `templates/decisions.md` |
| AC-2 : fetch avant `atelier adr new`, forme exacte, remote de `atelier remote --json` | livré | revue 1 |
| AC-3 : ADR commité seul (`propose ADR NNNN`) et poussé avant rédaction, push manqué signalé, contenu commité hors plan/new/sign, rejet jamais suppression | livré | revue 1 (RD1, RD2 corrigés) |
| AC-4 : remote `null`, fetch en échec, compagnon inutilisable | livré | revue 1 (RD1 corrigé : silence sans remote) |
| AC-5 : un seul fetch dans `/atelier:adr`, avant le premier `--check` | livré | revue 1 |
| AC-6 : aucune consigne ne nomme `origin` ni ne déduit un remote de git | livré | revue 1 |
| AC-7 : `limites.md` et `pret-pour-ia.md` décrivent fetch, réservation et cas invisibles ; build du site | livré | revue 1 (RD4 corrigé), `npm run build` dans `site/` |
| AC-8 : ADR 0047 accepté, ADR 0023 dans `superseded/` | livré | `/atelier:adr 0047` (1fb95b8), `atelier close-check` |

Écarts :
- La spec situait la recette au « §5 étape 3 » de `/atelier:plan` ; la création d'un ADR y est l'étape 4, et la recette compte cinq étapes (le rejet en est la cinquième). Consigné dans `decisions.md`.
- RD6 : `site/cycle/conception.md` et `site/reference/commandes.md`, hors de la liste de fichiers de la spec, mentionnent aussi la réservation.

## 3. Choix techniques
- ADR 0047 : le numéro d'un ADR est le plus grand vu après récupération du remote, plus un, et se réserve par un push dès la création (remplace l'ADR 0023).
- Recette écrite une fois, dans `/atelier:plan` §5 étape 4, et citée ailleurs, plutôt qu'une section ou un fichier dédié qui décalerait les renvois existants.
- Le fetch et le push restent dans les skills, avec le remote et la forme du push donnés par `atelier remote --json` (ADR 0026, 0028).
- Le contenu de l'ADR part avec le commit de l'étape quand il nomme `adr` (plan, new, sign), sinon par un commit `ADR NNNN draft`.
- À la renumérotation de `close`, le commit `renumber` tient lieu du commit `ADR NNNN draft`.

## 4. Éléments de code principaux
- `plugins/atelier/skills/plan/SKILL.md` §5 étape 4 : la recette de création d'un ADR, référence unique.
- `plugins/atelier/skills/adr/SKILL.md` §3 : le fetch unique avant le contrôle de forme.
- `plugins/atelier/skills/close/SKILL.md` : la renumérotation d'un ADR en double par la recette.
- `site/reference/limites.md` : ce que la numérotation voit et ne voit pas.

## 5. Pistes écartées
- Faire faire le fetch et le push par `atelier adr new` : l'ADR 0026 a écarté de confier à la CLI les commandes git qui agissent.
- Le fetch seul, sans réservation : un ADR encore local reste invisible, et le cas observé n'aurait sans doute pas été évité.
- Un second fetch avant l'acceptation finale dans `/atelier:adr` : un seul fetch, avant le premier contrôle, suffit à voir les ADR réservés.

## 6. Dette assumée
- Deux chantiers qui numérotent dans les quelques secondes entre le fetch de l'un et le push de l'autre peuvent encore se heurter.
- Sans remote, sur la branche par défaut, en HEAD détachée ou quand le push échoue, rien n'est réservé : la collision reste possible, détectée à l'acceptation ou à la clôture.
- Hors plan, new et sign, un ADR coûte deux commits et deux pushs (réservation, puis contenu).

## 7. Suites
- F1 : le message de `atelier close-check` (`plugins/atelier/lib/cli/close.mjs`) conseille encore de recréer un ADR en double par `atelier adr new`, sans fetch ni réservation ; le faire renvoyer à la recette de `/atelier:plan` §5 étape 4 (RD5).

## Cause réelle
Cause probable confirmée sur ses deux trous : la numérotation ne voyait ni les ADR encore locaux (ils n'étaient poussés qu'à la fin de l'étape) ni les branches non récupérées (aucune skill ne lançait `git fetch` avant `atelier adr new`). La part de chacun dans la collision FEAT-107 / FEAT-89 reste estimée : l'heure du push de 89e2340 n'est pas connue.

Le même schéma existe pour l'identifiant d'un chantier (`atelier next-id`), déjà corrigé de la même façon par `/atelier:new` (fetch avant, push du brouillon aussitôt). Aucun autre numéro partagé entre branches n'est calculé par atelier : les identifiants de points (`RB`, `SD`, `OD`, `F`…) sont propres à un chantier.

## 8. Verdict de revue
Revue 1 (chantier à tranche unique, commit 7928f52, base 12a165f) : aucun bloquant, six points à discuter ; AC-1 à AC-7 vérifiés. Revue enregistrée au commit c1d1183.

| Point | Traitement |
|---|---|
| RD1. Recette : « push absent, dis-le » contredit le silence sans remote | corrigé (b0e2876) |
| RD2. Recette : « qu'en 3. » se confond avec l'étape 3 du §5 | corrigé (b0e2876) |
| RD3. `close` : phrase de renumérotation mal ordonnée | corrigé (b0e2876) |
| RD4. `limites.md` : liste des ADR invisibles trop étroite | corrigé (b0e2876) |
| RD5. `close-check` conseille une recréation sans fetch ni réservation | reporté (suite F1) |
| RD6. `conception.md` et `commandes.md` sans réservation | corrigé (23a26a2) |

Relecture de l'ADR 0047 : AD1 à AD5 retenus avant acceptation (voir `decisions.md`).

- Verdict : accepté
- Validé par : Opack
- Date : 2026-12-13
