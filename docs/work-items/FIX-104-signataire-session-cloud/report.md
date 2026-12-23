# Bilan : FIX-104 Signataire juste en session cloud

<!-- Écrit à la clôture, à partir de la spec, du journal de décisions, du diff et de review.md. Se lit seul.
Pour un FIX : sections 1, 2, 4, 7 et 8 suffisent, plus la cause réelle. -->

## 1. Résumé
- `signed_by`, la trace d'un ADR accepté ou rejeté et le « Validé par » du bilan portent désormais le nom de la personne qui décide, en local comme en cloud, sans correction à la main.
- Ce nom vient d'`ATELIER_USER`, plus jamais de `git config user.name`. Il se règle par `/atelier:set-user`.
- **Rupture (0.44.0)** : sans nom réglé, `atelier sign`, `adr accept`, `adr reject`, `close-check` et `set-status done` refusent. L'annonce est sur le site, section « Mise à jour vers 0.44 ».
- À la livraison : lancer `/atelier:set-user` une fois sur chaque poste, ajouter `ATELIER_USER` aux variables de l'environnement cloud, et remettre son script d'installation sur `main`.

## 2. Livré vs spécifié
| Critère | Statut | Test |
|---|---|---|
| AC-1 | livré | `user.test.mjs` › « signe la spec au nom réglé… » |
| AC-2 | livré | `user.test.mjs` (projet) et `adr-companion.test.mjs` (compagnon) › « trace l'acceptation et le rejet… » |
| AC-3 | livré | `user.test.mjs` › « atelier <commande> refuse sans nom réglé… », un test par commande ; « atelier set-status abandoned aboutit sans nom réglé » |
| AC-4 | livré | `user.test.mjs` › trois tests : ordre de lecture, JSON invalide, `CLAUDE_CONFIG_DIR` absente |
| AC-5 | livré | `user.test.mjs` › trois tests : autres clés gardées, fichier créé, `~/.claude` par défaut |
| AC-6 | livré | `user.test.mjs` › trois tests : nom vide ou plusieurs arguments, tiret en tête, JSON invalide |
| AC-7 | livré | `user.test.mjs` › « donne la ligne à ajouter à l'environnement cloud… » |
| AC-8 | livré | vérifié à la revue ; « Validé par » recopié de `userName` par cette clôture, faite avec le plugin de la branche |
| AC-9 | livré | essai en session cloud, consigné dans `decisions.md` ; skill réservée à l'utilisateur et sans nom tiré de git : vérifié à la revue |
| AC-10 | livré | vérifié à la revue |

Écarts par rapport à la spec :
- `set-user` refuse aussi un nom qui commence par un tiret (OD1) : `atelier set-user --help` remplaçait le nom réglé par `--help`. Tests rouverts, puis regelés.
- L'annonce de rupture est dans `site/reference/mises-a-jour.md`, page absente de la spec, où `main` réunit désormais ces annonces.
- AC-8 : l'arrêt de `/atelier:sign` et de `/atelier:close` sans nom réglé est vérifié par relecture des skills, pas par un essai ; seul celui de `/atelier:adr` a été essayé.

## 3. Choix techniques
- ADR 0065 : le nom du décideur vient d'`ATELIER_USER` (source, ordre de lecture, refus, réglage réservé à l'utilisateur).
- Les refus faute de nom sortent tous en code 2, avant tout effet : ni contrôle lancé, ni fichier déplacé.
- `status --json` rend `userName` (ou `null`), sauf dans un dépôt sans atelier ou avec un compagnon inutilisable.
- `set-user` relit et réécrit le fichier de réglages en entier : clés et ordre gardés, indentation ramenée à deux espaces.
- Les tests sont isolés des réglages de la machine dans `test/helpers.mjs`, avec `Opack` pour nom par défaut.

## 4. Éléments de code principaux
À lire en premier :
- `plugins/atelier/lib/user.mjs` : logique pure (choix du nom, mise à jour des réglages, messages).
- `plugins/atelier/lib/cli/user.mjs` : `userName()` rend le nom ou `null` sans jamais échouer ; `requireUserName()` refuse ; `commandSetUser` écrit.

Appels :
- `lib/cli/spec.mjs`, `lib/cli/adr.mjs`, `lib/cli/close.mjs` : le refus, et le nom écrit dans les traces.
- `lib/cli/next-step.mjs` : `userName` dans `status --json`.
- `skills/set-user` (nouvelle) ; `skills/sign`, `skills/close`, `skills/adr` et `skills/init` y renvoient.
- `test/user.test.mjs` : tous les cas du nom.

**Cause réelle : la cause probable est confirmée.** `gitUserName` lisait `git config user.name`, qui dit qui écrit les commits, pas qui décide ; en cloud, c'est l'agent. La fonction est supprimée, avec son repli sur « inconnu ». Pour « Validé par », la skill demandait un nom sans en donner la source.

**Le même schéma ailleurs :**
- `lib/cli/registry.mjs` lit l'auteur git d'une réservation de numéro, pour l'afficher en cas de collision : ce n'est pas la trace d'une décision, rien à corriger.
- « exception acceptée (par qui, pourquoi) » dans `review.md` reste rempli par l'agent, sans source : voir F1.

## 5. Pistes écartées
- Repli sur `git config user.name` en local : la règle différerait entre local et cloud.
- Option du plugin transmise par les skills : elle ne vaut pas pour une commande lancée seule.
- Réglage du nom dans `/atelier:init` : il ne tourne ni sur un projet déjà installé, ni chez un collègue qui le clone.
- Nom demandé par `sign`, `adr` et `close` : la même logique serait recopiée dans chaque skill.

## 6. Dette assumée
- La trace atteste un engagement, pas une identité : un agent peut toujours lancer `atelier set-user` lui-même (ADR 0004 et 0013).
- La CLI ne contrôle pas que « Validé par » est égal au nom réglé.
- Les traces déjà commitées au nom de « Claude » ou « Didier » restent telles quelles.
- Des réglages au JSON valide mais de forme inattendue (racine ou `env` qui n'est pas un objet) ne sont pas traités : cas improbable.

## 7. Suites
- F1 : nommer la personne qui décide dans les autres traces : amendements, validations de revue, « exception acceptée (par qui) » et entrées de `decisions.md`. FEAT à ouvrir, qui réutilise `ATELIER_USER` et change des formats lus par atelier (ADR 0037).

## 8. Verdict de revue
Tranche 1 : une revue, aucun point. Tranche 2 : deux revues. Tranche 3 : une revue, aucun point. Tranche 4 : deux revues. Chantier : une revue, aucun point.

| Point | Traitement |
|---|---|
| RD1. `requireUserName` répète le corps de `refuse` | corrigé (d176239) |
| RB1. Le site dit « la personne qui décide » là où l'ADR 0049 impose « l'utilisateur » | corrigé (f82d2e4) |
| RD2. « ce qu'il signe » peut désigner atelier | corrigé (27cf686) |

- Verdict : accepté
- Validé par : Opack
- Date : 2026-12-23
