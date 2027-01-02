# Plan : EPIC-135 Atelier avec d'autres agents que Claude Code

<!-- Découpage prévu de l'EPIC, écrit une fois puis laissé tel quel, sauf la colonne « Chantier » et les lots ajoutés
en fin de tableau, que seule la CLI écrit (`atelier epic-lot`) : les écarts vont dans decisions.md,
la confrontation prévu / réalisé dans report.md. -->

## Approche
<!-- 2 à 5 lignes : comment la vision se découpe et dans quel ordre on la réalise, et pourquoi. -->

Deux SPIKE en parallèle éprouvent Copilot et Codex sur l'outil réel, puis le cœur est rendu indépendant de l'agent (garde et fin de tour seulement), puis chaque agent reçoit son adaptateur. Les textes partagés (versions des skills et des agents, syntaxe des commandes, modèles) arrivent avec le premier adaptateur : un lot à part livrerait un générateur sans utilisateur.

Les chantiers réels d'AC-1 et AC-2 ne sont pas un lot : ils se mènent dans un compagnon après les lots 4 et 5 et se citent au bilan de l'EPIC. Un défaut trouvé alors devient un FIX, ajouté en fin de tableau.


## Lots
<!-- Un lot = un chantier enfant à ouvrir (/atelier:new, avec rel_parent: EPIC-135), livrable seul.
| Ordre | Chantier | Lot | Type envisagé | Dépendances pressenties | AC globaux couverts |
|---|---|---|---|---|---|
| 1 | | <lot> | FEAT | — | AC-1 |
| 2 | | <lot> | TEC | lot 1 | AC-2 |
-->

| Ordre | Chantier | Lot | Type envisagé | Dépendances pressenties | AC globaux couverts |
|---|---|---|---|---|---|
| 1 | | Copilot peut-il porter atelier ? Conditions et questions du cadre éprouvées sur l'outil réel, forme par forme, avec `write-tests` puis `build` sur un petit sujet ; appels de hooks réels recopiés dans le dossier du chantier | SPIKE | compte Copilot | — (prépare AC-4 à AC-8 et AC-12) |
| 2 | | Codex peut-il porter atelier ? Mêmes conditions, mêmes questions, mêmes livrables | SPIKE | compte Codex | — (prépare AC-4 à AC-8 et AC-12) |
| 3 | | Garde et fin de tour indépendantes de l'agent : forme commune des appels, lecture des formats de Claude Code, Copilot et Codex, refus d'une édition illisible, réponses propres à chaque agent, marqueur `(Claude)` neutre, pages du site | FEAT | lots 1 et 2 ; amendement des formes prises en charge | AC-4, AC-5, AC-6, AC-11 |
| 4 | | Adaptateur Copilot et ce que les deux adaptateurs partagent : skills et agents tirés d'une source unique, syntaxe des commandes affichées, modèles et efforts par agent, section Process dans un seul fichier ; paquet, hooks, commandes réservées, accès au compagnon, installation, site | FEAT | lot 3 ; FEAT-110, REF-131 | AC-1, AC-3, AC-4, AC-5, AC-6, AC-7, AC-8, AC-9, AC-10, AC-11, AC-12 |
| 5 | | Adaptateur Codex : paquet, hooks, skills, sous-agents et leur installation, commandes réservées, accès au compagnon, site | FEAT | lots 2, 3 et 4 | AC-2, AC-3, AC-4, AC-5, AC-6, AC-7, AC-8, AC-9, AC-10, AC-11, AC-12 |

**Ordre avec les chantiers ouverts**
- FEAT-110 passe avant le lot 4 : il change `hooks.json`, `plugin.json` et `marketplace.json`.
- REF-131 passe avant le lot 4 : il change les skills, que le lot 4 prend pour source.
- FEAT-62 passe avant le lot 3 s'il est fusionné quand les SPIKE sont clos ; sinon le lot 3 passe devant, et FEAT-62 fusionne ensuite `main`.
- FEAT-134 passe avant le lot 4 s'il est livré à temps ; sinon il s'adapte au lot 4.
- FEAT-63 vient après le lot 4.


## Risques et points d'attention
<!-- - risque : parade -->

- Questions à ajouter aux deux SPIKE : comment le shell de l'agent trouve la commande `atelier` ; si l'agent peut commiter et récupérer le remote depuis son bac à sable.
- Preuves perdues à la clôture des SPIKE, dont le code est retiré : les appels réels sont recopiés dans leur dossier et deviennent les données de test du lot 3.
- Garde (lot 3, à relire ligne à ligne) : `specWriteRefusal` raisonne sur les noms d'outils de Claude Code, une suppression sous un autre nom lui échapperait. Raisonner sur l'opération, vérifier les deux chemins d'un déplacement.
- « Refuser ce qu'on ne sait pas lire » ne vise que les outils d'édition, listés aux SPIKE : sinon la garde bloquerait aussi les lectures.
- Marqueur renommé (nom proposé : `(IA)`) : dans une tranche en cours, une ancienne entrée `(Claude)` serait lue sans message comme une décision de l'utilisateur. Le lot 3 la signale (ADR 0037).
- Modèle inscrit dans un plan (FEAT-134) puis changement d'agent : un modèle connu d'un autre agent est ignoré avec un avertissement, un modèle inconnu reste refusé (AC-3).
- Conflits sur les textes : les fichiers actuels de `skills/` et `agents/` restent la source ; seules les versions des autres agents sont générées, et aucune pour un agent qui lit ces fichiers tels quels.
- Un agent échoue à son SPIKE : amender l'EPIC et retirer son format du lot 3. Si c'est Copilot, le lot 5 reprend la partie commune du lot 4.
- ADR à prévoir : la garde refuse une édition illisible (lot 3) ; adaptateur sans règle, source unique des textes (lot 4). Selon les SPIKE : remplaçants des ADR 0013 (commandes réservées), 0032 (réglages de l'utilisateur) et 0036 (relecteur de tests en lecture seule), à accepter avant de fusionner l'adaptateur concerné.
- Commandes réservées (ADR 0013) et neutralité chez le client (ADR 0021) : à relire ligne à ligne aux lots 4 et 5.

