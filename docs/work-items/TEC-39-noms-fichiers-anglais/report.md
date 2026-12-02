# Bilan : TEC-39 Noms de fichiers et de dossiers des chantiers en anglais

## 1. Résumé
Les noms qu'atelier lit ou écrit passent en anglais une fois pour toutes, identiques dans toutes les langues (SD8 d'EPIC-14) :
- `docs/chantiers/` devient `docs/work-items/` ;
- `revue.md` et `bilan.md` deviennent `review.md` et `report.md` ;
- la clé `chantiersDir` devient `workItemsDir` ;
- le scope `docs(chantiers)` devient `docs(work-items)`.

Ces noms sont rassemblés dans `FIXED_NAMES` (`lib/common.mjs`). Les 32 chantiers du dépôt sont migrés en un seul commit (272147a), le site documente la rupture, et le plugin passe en version 0.11.0.

## 2. Livré vs spécifié
| Critère | Statut | Test |
|---|---|---|
| AC-1 : `workItemsDir` lu partout, `docs/work-items` par défaut, `chantiersDir` ignoré | livré | `test/identifiers-work-items.test.mjs`, et OD1 dans `stop-hook.test.mjs` et `review.test.mjs` |
| AC-2 : revue lue dans `review.md`, un `revue.md` voisin ignoré | livré | `test/review-names.test.mjs` |
| AC-3 : `atelier template review` et `report` ; `revue` et `bilan` inconnus | livré | `test/review-names.test.mjs` |
| AC-4 : aucun nom fixe en dur dans `lib/` hors de `FIXED_NAMES` | livré | `test/architecture-names.test.mjs` |
| AC-5 : aucun ancien nom dans le plugin, le README, `CLAUDE.md` et `.claude/atelier.json` | livré | `test/architecture-old-names.test.mjs` (plugin, README) ; recherche ponctuelle au commit de migration pour `CLAUDE.md` et `.claude/` (RD15 écarté) |
| AC-6 : migration vérifiée avant et après | livré | vérification manuelle consignée dans decisions.md : 32 specs, même sortie de `check-spec` et de `list`, 142 renommages à 100 %, seuls la spec et le plan d'EPIC-14 modifiés |
| AC-7 : site construit, anciens noms limités aux notes de migration | livré | `npm run build` et recherche des anciens noms (revues de la tranche 4) |
| AC-8 : version 0.11.0, tests et validations verts | livré | `plugin.json`, `npm test` (629 tests), `claude plugin validate` |

Écarts avec la spec :
- **Version** : 0.11.0 au lieu de 0.9.0, par amendement, parce que main était déjà en 0.10.0.
- **`.claude/atelier.json`** : la ligne `chantiersDir` a été retirée par l'agent, sur accord explicite de Didier, au lieu d'une modification par l'utilisateur. `docs/work-items` est la valeur par défaut.
- **Note de mise à jour** : elle contient un paragraphe « Avant de commencer » qui va au-delà de SD20 (RD10 à RD12).

## 3. Choix techniques
- **`FIXED_NAMES`**, une constante gelée dans le socle `lib/common.mjs`, distincte du vocabulaire traduisible `VOCABULARY`. `DEFAULT_CONFIG` en tire `workItemsDir` et `decisionsDir`.
- **Aucune lecture de repli des anciens noms** : aucun projet tiers n'existe (SD11).
- **Migration en dernier, en un seul commit** : le plugin de main guide les sessions jusqu'à ce commit. Après lui, la CLI de la branche prend le relais et l'écriture du code passe par le débrayage.
- **Identifiants JS inchangés** (`readChantier`, `.revue`…) : c'est l'objet d'un REF séparé.

## 4. Éléments de code principaux
- `plugins/atelier/lib/common.mjs` : `FIXED_NAMES` et `DEFAULT_CONFIG`.
- `lib/cli/identifiers.mjs` (`readChantier`, index des chantiers), `lib/write-guard.mjs` (garde des specs), `lib/review.mjs` et `lib/close.mjs` (messages et scope).
- `templates/review.md` et `templates/report.md`.
- `test/architecture-names.test.mjs` (contrôle AC-4 : lecteur de sources, `LETTER_ESCAPE`, double lecture des chaînes) et `test/helpers.mjs` (`readSource`, `mjsFiles`).
- Site : la note « Mise à jour vers 0.11 » dans `site/projet/installation.md` et `site/reference/configuration.md`.

## 5. Pistes écartées
- **REF plutôt que TEC** : la migration du dépôt est une opération, pas un refactoring.
- **Lecture de compatibilité de `chantiersDir`, ou commande de migration pour les autres projets** : aucun projet tiers.
- **Test des anciens noms étendu à `CLAUDE.md` et `.claude/`** (RD15) : il entretiendrait l'historique.
- **Écrire `workItemsDir` dans `.claude/atelier.json`** : redondant avec la valeur par défaut.

## 6. Dette assumée
- (RD14) Le contrôle AC-4 ne fait pas la double lecture pour les expressions régulières (`/C:\\review\.md/`). Aucun cas réel : à ne traiter que si un cas apparaît.
- `testsFrozenBefore` (`lib/cli/tdd.mjs`) lit l'historique de la spec sans `--follow` : après le `git mv`, les gels d'avant la migration ne sont plus visibles. Aucun chantier ouvert n'est concerné, cas hypothétique.

## 7. Suites
- F1 : (OD2) Un `workItemsDir` déclaré avec `/` final ou `./` en tête désactive la garde des specs. Le défaut est antérieur à TEC-39. Petit FIX à ouvrir.
- F2 : (RD16) Le commentaire de template de `docs/work-items/EPIC-17-plugin-lisible/plan.md` cite encore `bilan.md`. À corriger à la clôture d'EPIC-17.
  - écartée le 2026-12-02 : commentaire de template dans le plan d'EPIC-17, clos : les documents d'un chantier clos restent tels quels.
- F3 : la branche `epic/EPIC-40-audit-projet-existant` écrit encore dans `docs/chantiers/`. Après la fusion de TEC-39, elle fusionne main puis déplace son dossier par `git mv`.
  - faite le 2026-11-29 : EPIC-40 fusionné dans `docs/work-items`
- F4 : REF des identifiants JS en anglais (`chantier` devient `workItem`, `revue` devient `review`, `bilan` devient `report`, `tranche` devient `slice`), sous EPIC-17, validé par Didier.
  - faite le 2026-11-29 : par REF-41

## 8. Verdict de revue
Revues des tranches 1 à 5 et revue du chantier (commit revu 7e874b4) : aucun bloquant ne reste ouvert.

| Point | Traitement |
|---|---|
| RD1 | corrigé (0d751b1) |
| RD2 | corrigé (0d751b1) |
| RD3 | corrigé (229bc6f) |
| RD4 | corrigé (plan.md) |
| RD5 | corrigé (974f1e6) |
| RD6 | corrigé (272147a) |
| RD7 | corrigé (a4f02dd) |
| RB1 | corrigé (bb1f8d2) |
| RD8 | corrigé (bb1f8d2) |
| RD9 | corrigé (bb1f8d2) |
| RD10 | corrigé (bb1f8d2) |
| RB2 | corrigé (a3d6283) |
| RD11 | corrigé (a3d6283) |
| RD12 | corrigé (076d7bd) |
| RD13 | corrigé (076d7bd) |
| RD14 | reporté (bilan, dette assumée) ; commentaire complété (d4bcc84) |
| RD15 | écarté (pas de test qui entretient l'historique, Didier) ; commentaire corrigé (d4bcc84) |
| RD16 | reporté (bilan, F2) |
| RD17 | sans objet (branche SPIKE-38 supprimée) |

- Verdict : accepté
- Validé par : Didier
- Date : 2026-11-29
