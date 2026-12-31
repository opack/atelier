---
id: {{ID}}
type: SPIKE
title: {{TITLE}}
status: draft
tdd: no              # no par défaut pour un SPIKE ; yes reste possible (process complet : tranches, gel des tests, revues)
supervision:         # full | light | minimal : vide = défaut du projet (full), fixé à la signature
branch:              # rempli par `atelier use`, ne pas éditer à la main
created_at: {{DATE}}
signed_by:
signed_at:
---

# {{ID}} {{TITLE}}

<!-- Exploration bornée dans le temps. Le code produit est jetable : il n'est jamais fusionné, le chantier l'est (spec, bilan, decisions.md, ADR). Le livrable est une réponse. -->
<!-- Avant la clôture, `/atelier:close` retire le code et les tests de la branche. -->

## 1. Question à laquelle répondre
<!-- Une seule question, à laquelle on peut répondre par oui / non ou par un choix entre options. -->

## 2. Pourquoi
<!-- Quelle décision attend cette réponse ? -->

## 3. Budget
<!-- Temps maximum. Au-delà, on s'arrête et on note ce qu'on sait. -->

## 4. Ce qui compte comme réponse
<!-- Critères pour départager les options (perf mesurée, faisabilité, coût, complexité). -->

## 5. Pistes à explorer
<!-- Options envisagées. Optionnel. -->

## Amendements
<!-- Après signature : une entrée datée par modification de la spec. Un point de relecture s'y cite en une ligne qui se comprend seule : « SDn accepté : le seuil avertit sans bloquer ». -->
