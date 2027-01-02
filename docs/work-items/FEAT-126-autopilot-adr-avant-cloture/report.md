# Bilan : FEAT-126 L'autopilot ne réclame un ADR proposé qu'avant la clôture

## 1. Résumé
Un ADR proposé n'arrête plus l'autopilot tant qu'il reste une étape à lancer : il n'est réclamé que lorsque la prochaine commande est `/atelier:close`. Avant de lancer une étape, l'autopilot demande à l'utilisateur s'il tranche l'ADR maintenant ou continue sans.
Un chantier qui garde un ADR ajustable jusqu'à sa dernière tranche (cas réel : TEC-71) peut donc être mené par l'autopilot.
État final : CLI, skill et site livrés en deux tranches, version 0.40.0 ; la question n'a pas encore servi en conditions réelles (F1).

## 2. Livré vs spécifié
Tests dans `plugins/atelier/test/`.

| Critère | Statut | Test |
|---|---|---|
| AC-1 : une étape lançable est rendue en `run` malgré un ADR proposé | livré | `autopilot.test.mjs` : « lance chaque commande d'étape malgré un ou plusieurs ADR proposés » ; lecture du dossier `adr/`, dans le projet et dans le compagnon |
| AC-2 : `adr-to-accept` à la clôture, puis `reserved-command` | livré | `autopilot.test.mjs` : « à la clôture, s'arrête sur le plus petit ADR proposé » ; « revue à jour : réclame chaque ADR proposé… » (par la CLI) |
| AC-3 : un brouillon s'arrête sur `/atelier:sign` | livré | `autopilot.test.mjs` : « sur un brouillon avec un ADR proposé… » (par la CLI) |
| AC-4 : `proposedAdrs`, triés et sans doublon | livré | `autopilot.test.mjs` : six tests étiquetés AC-4 (`run` et `stop`, ADR rejetés, autre chantier, compagnon, chantier illisible) |
| AC-5 : `no-progress` quand l'étape n'a fait que proposer un ADR | livré | `autopilot-progress.test.mjs` : « une étape qui n'a fait que proposer un ADR… » (par la CLI) |
| AC-6 : arrêts prioritaires inchangés | livré | `autopilot.test.mjs` : « garde la raison des arrêts prioritaires avec un ADR proposé » |
| AC-7 : la skill pose la question | livré | revue (texte de `SKILL.md` relu clause par clause) |
| AC-8 : le site décrit la question et l'arrêt | livré | revue ; le site se construit |
| AC-9 : version incrémentée | livré | revue : 0.40.0, contre 0.39.1 sur `main` le 2026-12-22 |

Écarts :
- `site/fondations/supervision.md` est retouchée alors que la spec ne la cite pas : elle affirmait que l'autopilot n'ajoute aucune question.
- Dans le test d'ordre des arrêts, la ligne « brouillon avec un ADR proposé » vérifie la nouvelle règle mais garde l'étiquette de FEAT-79, contrairement au plan ; AC-3 a son propre test étiqueté.

## 3. Choix techniques
- La règle et la conversion des noms de fichiers en numéros vivent dans la fonction pure `autopilotDecision` ; `lib/cli/autopilot.mjs` ne change pas.
- Un champ dédié, `proposedAdrs`, plutôt que `message` : la skill n'exploite jamais `message`. Même nom, deux sens : des noms de fichiers en entrée de la fonction, des numéros dans la réponse.
- Les ADR proposés n'entrent pas dans l'empreinte : une étape qui n'a fait qu'en proposer un donne `no-progress`.
- La réponse à la question n'est pas enregistrée : la question revient à chaque lancement de `/atelier:autopilot`.
- Aucun ADR : la règle est propre à l'autopilot.

## 4. Éléments de code principaux
- `plugins/atelier/lib/autopilot.mjs`, `autopilotDecision` : à lire en premier ; ordre des arrêts, condition d'`adr-to-accept`, `proposedAdrs`.
- `plugins/atelier/skills/autopilot/SKILL.md`, « Question sur les ADR proposés » : les deux options et l'effet de chaque réponse.
- `site/agent/autopilot.md`, « La question sur un ADR proposé » : la même règle, pour l'utilisateur.

## 5. Pistes écartées
- Enregistrer le report (commande, champ d'en-tête, question étendue aux commandes d'étape et à `atelier status`) : trop gros pour le problème de départ.
- Une simple ligne d'information pendant l'enchaînement : l'utilisateur ne la verrait pas à temps.
- Retirer tout contrôle de l'autopilot : l'ADR ne serait découvert que pendant `/atelier:close`, bilan déjà rédigé.
- Exiger l'ADR avant la revue du chantier : une distinction de plus à maintenir pour un cas rare ; la question avertit du risque.

## 6. Dette assumée
- Aucun test ne garde le texte de la question dans la skill : seule la revue l'a vérifié.
- Un ADR changé ou rejeté après la revue du chantier ne fait pas refaire cette revue ; la question le dit.
- À l'inverse, dans un projet dont le dossier des ADR est hors des `freePaths`, accepter un ADR après la revue du chantier la périme : elle est à refaire une fois. Ce dépôt n'est pas concerné.
- TEC-71 réécrit en parallèle les pages du site touchées ici : un conflit est possible pour le chantier fusionné en second.

## 7. Suites
- F1 : éprouver la question en conditions réelles une fois la version 0.40.0 installée, par exemple sur TEC-71 (ADR 0049) : elle apparaît avant l'étape, « continuer sans » enchaîne sans la reposer, et son retour à chaque lancement ne gêne pas ; sinon, rouvrir le choix de ne pas enregistrer la réponse.
  - faite le 2026-12-22 : éprouvée en conditions réelles sur TEC-71 (ADR 0049) : la question revient à chaque lancement de l'autopilot, « continuer sans trancher » enchaîne, et ce retour ne gêne pas l'utilisateur

## 8. Verdict de revue
Tranche 1 : une revue, aucun point. Tranche 2 : deux revues, deux corrections de forme. Chantier : une revue, aucun point, validée par Opack le 2026-12-22 (commit revu `e5e1443`).

| Point | Traitement |
|---|---|
| RD1. La consigne sur les champs qui fondent les décisions oublie `proposedAdrs` | corrigé (ea02ba9) |
| RD2. Énumération à double « et » dans la ligne d'`atelier autopilot` | corrigé (ea02ba9) |

- Verdict : accepté
- Validé par : Opack
- Date : 2026-12-22
