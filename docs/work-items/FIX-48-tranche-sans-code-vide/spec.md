---
id: FIX-48
type: FIX
title: Tranche sans code jugée vide
status: done
branch: fix/FIX-48-tranche-sans-code-vide
created_at: 2026-12-01
source: FEAT-45, tranche 4 (migration des bilans refusée par set-reviewed)
rel_origin: FEAT-45, TEC-37/F1
signed_by: Opack
signed_at: 2026-12-01
tests_commit: c9dc7f9
slice: 1
reviewed_commit: 890abc07662d39ba1d40a9cdbf9a32a432a39cbb
done_at: 2026-12-02
---

# FIX-48 Tranche sans code jugée vide

## 1. Problème
<!-- Observé, attendu, impact (qui, combien, gravité), source (lien Sentry / issue, release, plateforme). -->
- Observé : `atelier set-reviewed` refuse comme « tranche vide » une tranche qui n'a commité que des fichiers des chemins libres de la garde d'écriture (`docs/**`, `README.md`, `CLAUDE.md`, `.gitignore` ; `.claude/**` compte déjà comme code, SD4) ou des documents de chantier, y compris ceux d'**autres** chantiers. Une tranche qui ne livre que la mise à jour du README, d'une page de doc sous `docs/` ou des bilans d'autres chantiers est donc bloquée. `atelier status` fait la même erreur : `codeCommitted` vaut `false` et la prochaine étape reste « Implémenter » alors que le travail est commité.
- Attendu : une tranche n'est vide que si elle n'a rien livré, c'est-à-dire aucun fichier commité hors du dossier du chantier actif depuis son début ; en tranche TDD, les fichiers de tests ne comptent pas non plus (ils sont commités et figés avant l'implémentation).
- Impact : tout projet qui découpe un chantier avec une tranche de documentation (README, `docs/`) ou de migration de documents de chantier ; le refus bloque la validation de la revue de la tranche. Contournement actuel : fusionner la tranche avec une autre.
- Source : FEAT-45, tranche 4 (migration des 34 bilans + un test, tranche « TDD : oui ») refusée par `set-reviewed` le 2026-12-01.

## 2. Reproduction
<!-- Étapes, environnement, données, compte. Reproduit en local : oui / non (si non : comment prouvera-t-on la correction ?).
Question si manquant : arrive-t-on à reproduire ? Sinon, quel signal prouvera que c'est corrigé ? -->
Reproduit en local (dépôt jetable des tests, `makeSlicedRepository`) :
1. Chantier à deux tranches sans TDD, en tranche 2 avec `slice_base` = HEAD.
2. Commiter seulement `README.md` (ou `docs/guide.md`, ou `docs/work-items/<autre chantier>/report.md`).
3. `atelier set-reviewed` : sortie 2, « tranche vide : aucun code commité depuis le début de la tranche ». `atelier status --json` : `codeCommitted: false`.

## 3. Cause probable
<!-- Hypothèse AVEC sa preuve (ligne de code, trace, breadcrumb). Confiance : forte / moyenne / faible.
Question si manquant : qu'est-ce qui prouve la cause, au-delà de l'intuition ? -->
Confiance forte. `sliceCodeFiles` (`plugins/atelier/lib/cli/slices.mjs`), utilisé par `set-reviewed` (`lib/cli/review.mjs`) et par `codeCommittedFact` (`lib/cli/next-step.mjs`), filtre les fichiers de la tranche par `reviewCodeFiles` (`lib/review.mjs`), qui écarte `nonCodePaths` (`lib/common.mjs`) : les chemins libres de la garde, **tout** le dossier des chantiers et `.atelier/**`. Ces motifs répondent à une autre question (« qu'est-ce que la garde laisse écrire sans spec signée ? », « quel code la revue doit-elle couvrir ? ») que « la tranche a-t-elle livré quelque chose ? ». Une tranche de documentation ou de migration de documents de chantier n'a donc jamais de « code ».

## 4. Solution proposée
<!-- Correction de la cause, pas du symptôme (sinon le dire et pourquoi). Fichiers touchés.
Questions si manquant : corrige-t-on la cause ou le symptôme ? Des données déjà corrompues sont-elles à réparer ? -->
Correction de la cause : le contenu d'une tranche (« a-t-elle livré quelque chose ? ») a sa propre règle, distincte des chemins libres de la garde et du code couvert par la revue.

- La question posée est « l'implémentation de la tranche est-elle commitée ? » (garde-fou contre une revue validée avant tout build, FEAT-7 AC-20), pas « est-elle bien faite ? », qui reste le travail de la revue.
- Compte comme livré par la tranche : tout fichier commité depuis le début de la tranche (même calcul de commits qu'aujourd'hui, fusions de la branche par défaut et de la branche d'intégration exclues), **sauf** les fichiers du dossier du chantier actif (spec, plan, revue, décisions, bilan, tout autre fichier de ce dossier) et `.atelier/**` (état local d'atelier). En tranche TDD, les fichiers de tests (`testPaths`) ne comptent pas non plus.
- Dossier du chantier actif (SD5) : son chemin relatif à la racine du projet suivi de `/**`, comparé avec `matchesAny` et `config.ignoreCase` ; un dossier voisin au même préfixe (`FIX-48-x-bis` pour `FIX-48-x`) n'en fait pas partie.
- Début de la tranche (inchangé) : `set-reviewed` compte depuis `slice_base`, ou pour la tranche 1 la base de fusion avec la base du chantier, tests exclus en tranche TDD ; `atelier status` compte depuis `tests_commit` en TDD. (SD1, qui alignait `set-reviewed` sur `tests_commit`, est abandonné : voir Amendements, OB1.)
- La règle vaut pour les deux usages de `sliceCodeFiles` : le refus « tranche vide » de `set-reviewed` et `codeCommitted` / la prochaine étape de `atelier status` et du hook de début de session, dans tous leurs cas (SD2) : chantier à tranche unique, tranche 1 (base de fusion), tranches suivantes (`slice_base`), tranches TDD (`tests_commit`). Un commit du seul `README.md` y fait donc passer la prochaine étape à la revue.
- Logique pure dans le domaine des tranches, `lib/slices.mjs` (SD7 ; `lib/review.mjs` l'importe déjà, l'inverse ferait un cycle) ; lecture git inchangée dans `lib/cli/slices.mjs`, qui n'utilise plus `reviewCodeFiles`. La fonction `sliceCodeFiles` est renommée `sliceDeliveredFiles` (SD3) ; le champ JSON `codeCommitted` de `atelier status` garde son nom (contrat public), son sens est redéfini dans la doc.
- Le message de refus dit la règle : rien n'a été commité hors du dossier du chantier depuis le début de la tranche (en tranche TDD : hors tests).
- Site et skill mis à jour (SD3) : `site/cycle/revue.md` (« sans aucun commit de code »), `site/reference/commandes.md` (sens de `codeCommitted`, « tranche vide » de `set-reviewed`), `skills/review/SKILL.md` ; `site/reference/limites.md` si concerné.

Aucune donnée à réparer.

## 5. Critère de non-régression
<!-- Format : - [ ] AC-1 : Étant donné …, quand …, alors … (le test échoue avant la correction). -->
- [ ] AC-1 : Étant donné un chantier en tranche 2 sans TDD dont seul `README.md` a été commité depuis `slice_base`, quand on lance `atelier set-reviewed`, alors la commande ne refuse pas pour « tranche vide » (et réussit si rien d'autre ne bloque). Même résultat quand le seul fichier commité est `docs/guide.md`, `CLAUDE.md` ou un document d'un **autre** chantier (`docs/work-items/<autre ID>-<slug>/report.md`), y compris d'un chantier dont le dossier commence par le nom du dossier du chantier actif (`docs/work-items/<dossier du chantier>-bis/report.md`).
- [ ] AC-2 : Étant donné un chantier en tranche 2 sans TDD dont seuls des fichiers de son propre dossier (spec, plan, revue, un autre fichier de ce dossier), ou un fichier sous `.atelier/`, ont été commités depuis `slice_base`, quand on lance `atelier set-reviewed`, alors elle refuse avec « tranche vide », sortie 2, spec inchangée.
- [ ] AC-3 : Étant donné une tranche TDD dont seuls les tests ont été commités depuis `slice_base`, quand on lance `atelier set-reviewed`, alors elle refuse avec « tranche vide » ; avec en plus un commit de `README.md` après `tests_commit`, elle ne refuse pas pour « tranche vide » ; avec du code commité après le gel puis les tests rouverts (`atelier reopen-tests`) et regelés (`atelier freeze-tests`), elle ne refuse pas pour « tranche vide » (OB1).
- [ ] AC-4 : Étant donné un chantier dont seul `README.md` a été commité depuis le début de la tranche, quand on lance `atelier status --json`, alors `workItem.codeCommitted` vaut `true` et la prochaine étape propose la revue, dans chacun de ces cas : tranche 2 sans TDD (depuis `slice_base`), chantier à tranche unique sans TDD (depuis la base de fusion), tranche TDD avec `README.md` commité après `tests_commit` (SD2). Avec seulement un fichier du dossier du chantier, `codeCommitted` vaut `false`.
- [ ] AC-5 : Étant donné une tranche vide, quand `set-reviewed` refuse, alors le message dit que rien n'a été commité hors du dossier du chantier depuis le début de la tranche, et, en tranche TDD, que les tests ne comptent pas.
- [ ] AC-6 : Étant donné la PR du chantier, quand on la relit, alors `site/cycle/revue.md`, `site/reference/commandes.md` et la skill `review` décrivent la « tranche vide » par la nouvelle règle (vérifié en revue, hors test).

## 6. Notes complémentaires
<!-- Hors périmètre, contournement temporaire, communication utilisateur, autres endroits où ce schéma existe. Optionnel. -->
- Hors périmètre : l'obsolescence de la revue (`reviewProblems`, « du code a été commité depuis le commit revu ») et le code non commité de `set-reviewed` et `close-check` gardent `reviewCodeFiles` : un README retouché après la revue ne la périme pas. Aucun cas réel n'a montré de problème de ce côté.
- Hors périmètre, limite assumée (SD8) : un fichier non commité hors du dossier du chantier (de la doc, par exemple) ne bloque pas `set-reviewed` ; il est compté dans la tranche suivante. Rien n'est perdu, le cas est rare.
- Hors périmètre : exiger des contrôles verts à `set-reviewed` (écarté avec Didier le 2026-12-01 : c'est le travail de la revue, dont la skill lance déjà `atelier checks`).
- Hors périmètre : la garde d'écriture et le hook d'arrêt (`nonCodePaths`), et le refus de `atelier use` sur du code non commité : leur question est différente.
- Autres endroits où ce schéma existe : `nonCodePaths` sert aussi à `lib/pointer.mjs` et `lib/stop-hook.mjs`, laissés tels quels (voir ci-dessus).

## Amendements
<!-- Après signature : une entrée datée par modification de la spec. -->
- 2026-12-01 : tests rouverts (gel quitté : 359ae74) : AC-4 : le cas tranche unique utilisait un FEAT sans plan, dont la prochaine étape est toujours /atelier:plan ; il lui faut un plan à une tranche
- 2026-12-01 : tests regelés : 4ad54b1
- 2026-12-01 : SD1 abandonné (OB1 du contrôle de surapprentissage, accord Didier) : compter depuis `tests_commit` en TDD faisait refuser comme « vide » une tranche déjà implémentée dont les tests sont rouverts puis regelés (le regel déplace `tests_commit`). `set-reviewed` compte de nouveau depuis le début de la tranche, tests exclus en TDD ; le cas « README commité pendant l'écriture des tests » est hypothétique (`/atelier:write-tests` ne commite que des tests). AC-3 : cas « README avant le gel » retiré, cas « regel après implémentation » ajouté.
- 2026-12-01 : tests rouverts (gel quitté : 4ad54b1) : amendement OB1 : AC-3 sans le cas README avant le gel, avec le cas regel après implémentation
- 2026-12-01 : tests regelés : a39c17e
- 2026-12-01 : tests rouverts (gel quitté : a39c17e) : RD1 : import de helpers.mjs placé au milieu du fichier, à remonter en tête
- 2026-12-01 : tests regelés : c9dc7f9
- 2026-12-02 : `rel_origin` cite aussi `TEC-37/F1` (suite du bilan de TEC-37 : « tranche vide » d'une tranche qui ne livre que des documents de chantier), pour la fermer à la clôture ; accord Didier.
- 2027-01-01 : `tdd: yes` retiré de l’en-tête, qui ne porte plus la conduite du chantier (ADR 0071, FEAT-152)
