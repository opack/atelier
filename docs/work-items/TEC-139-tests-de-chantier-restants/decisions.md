# Décisions : TEC-139 Retirer les tests de chantier ajoutés après TEC-80

<!-- Une entrée par décision, au moment où elle est prise. Court et brut : c'est un journal. -->

## 2026-12-23 : une seule tranche
- Contexte : le planner en proposait deux, pour isoler `docs-adr` et `docs-slices-no-code`, les deux vrais jugements.
- Écarté : deux tranches, parce que trois revues coûtent trop pour un diff surtout fait de suppressions et de renommages.
- Conséquence : ces deux fichiers sont signalés au relecteur.

## 2026-12-23 : les contrôles de l'ancienne recette d'ADR dans les messages de la CLI restent
- Contexte : `adrRecipeProblems` (`helpers-adr.mjs`) et « refuse le commit seul de l'ADR vide et le push pour réserver » (`architecture-adr.test.mjs`, FEAT-125) refusent la recette d'avant FEAT-125 ; ils manquent au tableau de la spec.
- Écarté : les retirer (amendement du tableau), parce que cette forme contredit une règle en vigueur, l'ADR 0055, et que le texte lu est un message de la CLI : forme interdite, pas seulement retirée.
- Conséquence : cas douteux gardé, à citer au bilan.

## 2026-12-23 : recherche du recensement élargie, autres cas douteux gardés
- Contexte : la méthode de l'AC-3 ne trouve ni les absences vérifiées par un `.test(` nié, ni certains noms.
- Décidé : chercher aussi les `.test(` niés et les noms en « encore », « toujours », « actuel », « reopening », « cases added » ; renommer « schemaVersion vaut toujours 1 » en « vaut 1 » (`problems-command`).
- Gardés, avec leur raison : `Statut` dans `adr-new` et `adr-accept` (forme que le contrôle d'un ADR refuse) ; `stepLabel` dans `overview-contract` (modèle en codes, ADR 0024) ; `--args` dans `agent-settings-docs` (appel exact de la commande) ; les `describe` qui citent une revue entre parenthèses (`companion-roots`, `companion`, `next-step-companion`, `write-guard-companion` : SD3) ; « n'est plus un ancêtre », « ne remplace plus un titre » et semblables (un état, pas l'histoire du code).
