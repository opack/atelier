# Bilan : TEC-56 README réduit à un résumé qui renvoie au site

<!-- Écrit à la clôture, à partir de la spec, du journal de décisions, du diff et de review.md. Se lit seul.
Pour un FIX : sections 1, 2, 4, 7 et 8 suffisent, plus la cause réelle. -->

## 1. Résumé
Le README passe de 140 à 35 lignes : présentation, public et usage, installation, lien vers le site, partie « Développer le plugin ». Le site est désormais la seule source de la méthode ; `CLAUDE.md` y renvoie et porte la règle `version:patch`. Fin de la double maintenance README / site ouverte par TEC-2/F1.

## 2. Livré vs spécifié
| Critère | Statut | Test |
|---|---|---|
| AC-1 | livré | vérifié à la revue (revues 1 et 2) |
| AC-2 | livré | `docs.test.mjs` : « le README n’a plus les sections détaillées du site et fait au plus 50 lignes [TEC-56 AC-2] » |
| AC-3 | livré | vérifié à la revue ; correspondance retrait → page du site dans `decisions.md` ; la prévisualisation du site, oubliée, rétablie au README (RD1) |
| AC-4 | livré | vérifié à la revue |
| AC-5 | livré | `docs.test.mjs` (FEAT-30 AC-7 sans README), `docs-follow-ups.test.mjs` (FEAT-45 AC-11 renommé) ; `npm test` vert hors 17 échecs propres à Windows, préexistants et identiques avant le chantier (voir F1) |

Écart : les commits de code portent le trailer `Atelier-Bypass`, le hook de fin bloquant sur les 17 échecs Windows préexistants ; décision de l'utilisateur du 2026-12-03.

## 3. Choix techniques
- Rien n'est ajouté au site : tout ce que portait le README y était déjà (correspondance dans `decisions.md`).
- La règle `version:patch` reste hors du site (README « Développer le plugin » et `CLAUDE.md`) : elle concerne le développement du plugin, pas son usage.
- La partie « README » de FEAT-30 AC-7 et FEAT-45 AC-11 est levée (SD1).

## 4. Éléments de code principaux
- `README.md` : le résumé.
- `CLAUDE.md` : renvoi au site, puce « Version » dans « Commandes ».
- `plugins/atelier/test/docs.test.mjs` : garde-fou `[TEC-56 AC-2]` contre la repousse du README.

## 5. Pistes écartées
- Garder une ligne « Mise à jour » au README : interdit par AC-2, l'information est dans `site/projet/installation.md`.
- Comparer les titres du README par égalité stricte : laisserait passer « Commandes détaillées » ; comparaison par préfixe retenue.

## 6. Dette assumée
- Le test AC-2 compare les titres en tenant compte de la casse (« Les commandes » passerait) : le plafond de 50 lignes reste le vrai garde-fou.

## 7. Suites
- F1 : corriger les 17 échecs de `npm test` propres à Windows (`band-mod.test.mjs` FEAT-44 AC-9 à AC-12, `docs-follow-ups.test.mjs` FEAT-45 AC-11 « le skill existe… », `pointer.test.mjs` FEAT-46 AC-5) : ils bloquent le hook de fin de tout chantier sous Windows et ont imposé le débrayage ici.

## 8. Verdict de revue
Revue 1 (926ed49) : un point à discuter, aucun bloquant. Revue 2 (83ca6b1, relance) : aucun point.

| Point | Traitement |
|---|---|
| RD1. Prévisualisation du site retirée du README sans être sur le site ni consignée | corrigé (83ca6b1) |

- Verdict : accepté
- Validé par : Opack
- Date : 2026-12-03
- Commits : `<prefix>(<scope>): [<ID>] <description>` ; titre de PR : `[<ID>] <titre>`.
