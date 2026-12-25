# Bilan : FIX-48 Tranche sans code jugée vide

## 1. Résumé
Une tranche qui ne livre que de la documentation (README, `docs/`, `CLAUDE.md`) ou des documents d'autres chantiers n'est plus refusée comme « tranche vide » par `atelier set-reviewed`, et `atelier status` propose bien la revue. La règle : une tranche est vide si rien n'a été commité hors du dossier du chantier actif (et `.atelier/`) depuis son début ; en tranche TDD, les tests ne comptent pas. Version 0.16.1.

## 2. Livré vs spécifié
| Critère | Statut | Test |
|---|---|---|
| AC-1 : doc ou documents d'autres chantiers (dossier voisin au même préfixe compris) = tranche non vide | livré | `test/slices.test.mjs` « tranche sans TDD qui ne livre que de la doc ou des documents d'autres chantiers… [FIX-48 AC-1] » |
| AC-2 : seulement le dossier du chantier ou `.atelier/` = tranche vide, spec intacte | livré | `test/slices.test.mjs` « tranche sans TDD qui ne touche que son propre dossier ou .atelier/… [FIX-48 AC-2] » |
| AC-3 : TDD, tests seuls = vide ; README après le gel, ou regel après implémentation = non vide | livré | `test/slices.test.mjs` « tranche TDD : tests seuls = vide… [FIX-48 AC-3] » |
| AC-4 : `status` (`codeCommitted`, prochaine étape) en tranche 2, tranche unique et tranche TDD | livré | `test/slices.test.mjs` « status : codeCommitted vrai et revue proposée… [FIX-48 AC-4] » |
| AC-5 : message de refus (hors du dossier du chantier ; en TDD, les tests ne comptent pas) | livré | `test/slices.test.mjs` « le refus d'une tranche vide dit… [FIX-48 AC-5] » |
| AC-6 : site et skill `review` décrivent la règle | livré | vérifié en revue : `site/cycle/revue.md`, `site/reference/commandes.md`, `skills/review/SKILL.md` |

Écarts :
- SD1 (en TDD, `set-reviewed` compte depuis le gel des tests) abandonné par amendement après le contrôle de surapprentissage (OB1) : il refusait une tranche déjà implémentée dont les tests étaient rouverts puis regelés. AC-3 amendé en conséquence.
- `rel_origin` amendé pour citer `TEC-37/F1`, le même défaut, fermée par cette clôture.

**Cause réelle** : confirmée. `sliceCodeFiles` filtrait les fichiers de la tranche par `reviewCodeFiles`, donc par `nonCodePaths` (chemins libres de la garde et tout le dossier des chantiers), motifs qui répondent à une autre question que « la tranche a-t-elle livré quelque chose ? ». **Autres endroits du schéma** : `nonCodePaths` sert encore à la garde, au hook d'arrêt, à `atelier use` et (via `reviewCodeFiles`) à l'obsolescence de la revue et au code non commité : laissés tels quels, leur question est différente.

## 3. Choix techniques
- La « tranche vide » répond à « l'implémentation est-elle commitée ? », pas à « est-elle bien faite ? » : pas de contrôles verts exigés à `set-reviewed` (travail de la revue).
- Fonction pure `deliveredFiles` dans `lib/slices.mjs` ; lecture git `sliceDeliveredFiles` (ex-`sliceCodeFiles`) dans `lib/cli/slices.mjs`, qui n'importe plus `lib/review.mjs`.
- Champ JSON `codeCommitted` conservé (contrat public), sens redéfini dans la doc.

## 4. Éléments de code principaux
- `plugins/atelier/lib/slices.mjs` : `deliveredFiles`, la règle. À lire en premier.
- `plugins/atelier/lib/cli/slices.mjs` : `sliceDeliveredFiles` (commits depuis le début de la tranche, dossier du chantier relatif à la racine).
- `plugins/atelier/lib/cli/review.mjs` (`commandSetReviewed`) et `plugins/atelier/lib/review.mjs` (`setReviewedRefusal`, message) ; `plugins/atelier/lib/cli/next-step.mjs` (`codeCommittedFact`).

## 5. Pistes écartées
- Retrouver le premier gel de la tranche pour garder SD1 : 20 à 25 lignes pour un cas hypothétique (OB1).
- Faire enregistrer son commit par `/atelier:build` : plus invasif pour le même résultat.
- Une constante partagée pour `.atelier/**` (RD2).

## 6. Dette assumée
- Un fichier non commité hors du dossier du chantier ne bloque pas `set-reviewed` ; il glisse dans la tranche suivante (SD8).
- Deux `import` de `./helpers.mjs` en tête de `test/slices.test.mjs` (RD4) : la ligne figée de FEAT-7 ne peut pas gagner de noms (voir F3).

## 7. Suites
- F1 : après un regel des tests, `atelier status` compte toujours depuis `tests_commit` en TDD et propose « Implémenter » alors que `set-reviewed` accepte la tranche (OD6). Défaut antérieur ; l'aligner sur `slice_base` touche FIX-26 AC-9 (le code commité avant le gel ne compte pas) : à trancher.
- F2 : dans un projet en sous-dossier d'un dépôt git, les chemins de `git log` sont relatifs à la racine git et non au projet : le dossier du chantier n'est pas reconnu, pour tous les usages de `codeFilesSince` (OD4). Seulement si un cas réel se présente.
  - écartée le 2026-12-02 : aucun cas réel : pas de compatibilité sans usage réel (ADR 0011).
- F3 : `freeze-tests` refuse une ligne d'import figée qui ne fait que gagner des noms, ce qui pousse à empiler des imports du même module (RD1, RD4, cas répété). L'accepter.

## 8. Verdict de revue
Revue 1 (055c19c) : aucun bloquant, RD1 à RD3. Revue 2 (890abc0, après fusion de main) : aucun bloquant, RD4.

| Point | Traitement |
|---|---|
| RD1. Import au milieu du fichier de tests | corrigé (c9dc7f9) |
| RD2. `.atelier/**` en dur à un deuxième endroit | exception acceptée (Didier, 2026-12-02) |
| RD3. Version non montée | corrigé (5aabe30, 0.16.1) |
| RD4. Deux imports de `helpers.mjs` en tête | exception acceptée (Didier, 2026-12-02), cause en F3 |

- Verdict : accepté
- Validé par : Didier
- Date : 2026-12-02
