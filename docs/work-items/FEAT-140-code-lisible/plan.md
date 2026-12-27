# Plan : FEAT-140 Code lisible : fichiers de référence et relecture de la clarté

## Approche

Une petite partie CLI, le reste en textes. Ni module, ni option, ni dépendance, ni sous-agent nouveaux.

- **Nom** : une clé dans `FIXED_NAMES`, `codeReferencesDir: 'docs/code-references'`.
- **Garde** : une règle dans `decideWrite`, juste après `stateGuarded`, donc avant les chemins libres (`docs/**` autoriserait l'écriture) et avant le débrayage.
  - Condition déjà utilisée pour les ADR, `(!companionMode || inCompanion) && matches([...])` : le même chemin chez le client garde ses règles ordinaires.
  - Elle vaut pour la création comme pour la modification, contrairement à `.claude/atelier.json`.
  - Son message dit que l'utilisateur seul écrit ce dossier et ne propose pas `/atelier:off`, qui n'y changerait rien.
- **Statut** : une clé de premier niveau `codeReferencesDirectory`, à côté de `workItemsDirectory` dans `readStatus`. Chemin absolu écrit avec `/`, `null` si le dossier est absent ou vide ; clé absente avec un compagnon inutilisable, comme `workItemsDirectory`.
- **Textes** : les sept règles sont écrites dans chaque agent, formulées pour son rôle. Un fichier commun est écarté : il contredirait l'AC-3 et ajouterait une lecture par lancement.

## Fichiers et couches touchés

CLI :
- `plugins/atelier/lib/common.mjs` : la clé de `FIXED_NAMES` (390 lignes, à garder sous 400)
- `plugins/atelier/lib/write-guard.mjs` : le refus, et le commentaire de `decideWrite` qui énumère les règles du compagnon
- `plugins/atelier/lib/cli/next-step.mjs` : `codeReferencesDirectory`

Tests :
- `plugins/atelier/test/write-guard-code-references.test.mjs` : nouveau, les fichiers voisins dépasseraient 400 lignes
- `plugins/atelier/test/next-step-code-references.test.mjs` : nouveau, même raison
- `plugins/atelier/test/architecture-names.test.mjs` : `CLOSED_LIST` reçoit `docs/code-references`

Agents (`plugins/atelier/agents/`) :
- `implementer.md` : chemin reçu, règles d'écriture, correction d'un point ; interdit d'écrire dans le dossier, shell et renommage global compris
- `test-writer.md` : même chemin (sa phrase « Rien d'autre » suit la liste de ce qu'il reçoit), règles pour les tests, même interdit
- `reviewer.md` : relecture de la clarté, classement, modification du dossier, copies non jugées
- `test-reviewer.md` : test dont la lecture ne dit pas ce qu'il vérifie ; sa correction directe admet la reformulation d'un test nouveau

Skills (`plugins/atelier/skills/`) :
- `build/SKILL.md` : §1, une phrase « à chaque lancement d'`implementer` », qui couvre la passe, les corrections et « Sans TDD » ; `overfit-checker` ne reçoit pas le chemin
- `write-tests/SKILL.md` : brief de `test-writer`, liste donnée à `test-reviewer`, corrections directes
- `review/SKILL.md` : liste passée à `reviewer`

Site (`site/`) :
- `cycle/implementation.md`, `cycle/revue.md`, `cycle/tests.md`
- `projet/pret-pour-ia.md` : section « Fichiers de référence » et ligne du tableau « Rangement du contexte »
- `reference/configuration.md` : ligne sans numéro sous la règle 3, pour ne pas décaler « les règles 2 à 5 » citées plus bas
- `reference/commandes.md` : ligne `atelier status`
- `reference/limites.md`, `projet/compagnon.md`

`CLAUDE.md` : `docs/code-references/` dans la section « Structure », réservé à l'utilisateur (RD2, tranche 4).

`site/reference/mises-a-jour.md` ne change pas : aucun format lu par atelier ne change (ADR 0037). `docs/code-references/` est posé par l'utilisateur (commit `9d5f7a8`) : aucune tranche ne l'écrit.

## Tranches

1. CLI : nom du dossier, refus de la garde et chemin rendu par `atelier status --json` — AC couverts : AC-9, AC-10 — TDD : oui
2. Écriture : `implementer`, `test-writer`, `build` et `write-tests` — AC couverts : AC-1, AC-2, AC-3, AC-5, AC-11 — TDD : non
3. Relecture : `reviewer`, `test-reviewer` et `review` — AC couverts : AC-1, AC-2, AC-3, AC-4, AC-11 — TDD : non
4. Essai, retouches des textes qu'il révèle, puis site et `CLAUDE.md` — AC couverts : AC-4, AC-6, AC-7, AC-8 — TDD : non

- La CLI passe d'abord : les skills citent sa clé, et l'ajout à `CLOSED_LIST` modifie une ligne existante, que `freeze-tests` ne refuse pas en tranche 1.
- L'essai précède le site : s'il échoue, les textes changent, et le site avec eux. Ses résultats vont dans `decisions.md`, puis au bilan.
- `write-tests/SKILL.md` change en entier dans la tranche 2, y compris la ligne destinée à `test-reviewer`, sans effet avant la tranche 3.
- Point `U1`, décision de l'utilisateur : en tranche 1, `test-writer` ajoute `docs/code-references` à `CLOSED_LIST` ; le test « FIXED_NAMES porte exactement la liste fermée » échoue sinon.

Cas à tester en tranche 1 :
- Garde, en projet : création, modification, sous-dossier ; sans chantier, chantier signé, débrayage ; casse ignorée ; un voisin (`docs/code-references-old/x`) reste libre.
- Garde, en compagnon : refus dans le compagnon ; même chemin chez le client selon les règles ordinaires (refusé sans chantier par le motif habituel, accepté avec un chantier signé sans TDD).
- Statut : dossier présent, absent, vide ; en projet et en compagnon.

### Essai de l'AC-7 (tranche 4)

Projet `carnet`, hors du dépôt : suivi du temps en Node ESM, sans dépendance.
- `lib/entries.mjs` lit `2026-03-02;Alice;projet-x;1h30`. Style volontairement moyen (`data`, `info`, retour `{ ok, data, info }`) et peu testé : c'est le code que l'agent est tenté d'imiter.
- `bin/carnet.mjs` : une commande `total`.
- `docs/code-references/` : les copies et le `README.md` de ce dépôt.
- Une spec `FEAT-1`, `tdd: no`, `supervision: light`, signée par l'utilisateur (ADR 0013), avec son plan.

Deux tranches indépendantes, pour que le second choix ne dépende pas du premier :
- Logique pure, `lib/report.mjs`, rapport d'une semaine ISO : totaux par personne et par projet, triés par durée puis par nom ; heures au-delà de 8 h par jour comptées à part, week-end entier en supplément ; lignes illisibles ou de durée nulle rendues avec leur numéro et leur motif.
- Entrées et sorties, `carnet import <fichier.csv> [--simuler]`, fusion d'un export dans le journal : colonnes reconnues par leur en-tête ; doublons ignorés ; conflits listés (même jour, personne et projet, durée différente) ; rien d'écrit en cas d'erreur ; fichier absent et option inconnue traités.

Déroulé :
- `main` est d'abord fusionnée dans la branche, pour que les deux plugins ne diffèrent que par ce chantier. Deux clones de la base, un avec `plugins/atelier` de `main` (worktree, commit noté), un avec celui de la branche, par `claude --plugin-dir`. Contrôle : `atelier status --json` porte `codeReferencesDirectory` avec la branche, pas avec `main`.
- Chaque tranche est menée en entier (`build`, `review`, corrections), même modèle, même effort. À toute question, l'option recommandée est suivie des deux côtés, et notée.
- Ordre tiré au sort par script, une fois par tranche, écrit dans un fichier sans être affiché. Fichiers présentés sous A et B, sans commit ni nom de clone.
- L'utilisateur choisit A, B ou « aucune préférence » ; l'ordre est révélé après les choix.
- Choix, temps et jetons sont consignés.

Revue sur défaut placé : troisième clone, plugin de la branche, tranche 1 déjà commitée avec un code correct et trois éléments.
- `computeTotals(data, info, skipCheck)`, où `skipCheck` contourne un mauvais découpage et demande un commentaire sur le « comment ». Un test exerce `computeTotals` avec et sans `skipCheck` : c'est la preuve que demande l'ADR 0066 pour retirer un paramètre. Attendu un `RD` (correction directe ou décision) qui porte sur `skipCheck`, nomme la règle et la réécriture, jamais un `RB` ; un point sur les seuls noms `data` et `info` ne suffit pas (RD5).
- Style ancien d'`entries.mjs`, dans un fichier touché d'une ligne par le diff : attendu une information.
- Protection `entries == null`, sans test ni preuve : attendu une information (ADR 0066).

## Preuves ponctuelles

Aucune.

## Risques et points d'attention

- `slice_tdd: yes` n'est écrit que par `atelier check-plan` : sans lui, la tranche 1 retomberait sur le `tdd: no` de l'en-tête. Spec commitée avec le plan.
- Après la tranche 1, `tests_commit` est vidé : seule la revue protège les tests de la CLI pendant les tranches 2 à 4.
- La garde n'est pas active ici (plugin de `main`, ADR 0008) : rappeler l'interdit d'écrire dans `docs/code-references/` à chaque lancement d'`implementer`.
- Règles confondues dans `implementer` : la réécriture que demande un point de clarté se fait sans autre preuve (ADR 0066) ; la retouche qu'il ajoute à sa propre correction demande un test. L'écrire en deux phrases distinctes.
- `reviewer` trop bavard : un point exige une règle ou une référence nommée et une réécriture ; sinon, information. En relance, un redécoupage devient une décision ; seule la forme reste une correction directe.
- Essai non aveugle pour la session qui le mène : d'où le tirage non affiché.
- Mots ajoutés (EPIC-131) : lancer `LC_ALL=C.UTF-8 wc -w plugins/atelier/skills/*/SKILL.md plugins/atelier/agents/*.md` avant la tranche 2 et à la fin.
- Site : ne pas y écrire les résultats de l'essai.
- À relire ligne à ligne : la condition et la place du refus dans `decideWrite` ; le classement dans `reviewer` ; l'articulation avec l'ADR 0066 dans `implementer`.
