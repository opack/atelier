# Décisions : TEC-83 CLI dans le processus des tests

## 2026-12-09 : les tests appellent la CLI dans le processus, le binaire est réservé au bout en bout
- Contexte : 1 385 lancements de `bin/atelier` sur 1 521 `node` ; l'AC-9 d'EPIC-55 vise 400 `node` au plus ; la règle s'impose à chaque test à venir et au lot 8 (cache limité à une commande).
- Écarté : la consigner seulement dans `CLAUDE.md`, parce que la défaire coûterait l'essentiel du gain de l'AC-9 et que le lot 8 doit respecter l'absence d'état entre deux appels de `main`.
- Conséquence : `CLAUDE.md` cite l'ADR (amendement du 2026-12-09).
- Portée : projet, ADR 0033

## 2026-12-09 : base de l'AC-3 au commit de signature
- Contexte : « au moins autant de tests réussis qu'au commit de base » demandait un commit nommé.
- Écarté : la base de fusion avec `main`, parce qu'elle bouge à chaque fusion de `main` dans la branche.
- Conséquence : base `fa25470`, 1 409 tests réussis sur 1 409 sous Linux.

## 2026-12-09 : `commitDocsAsync` reste sur le binaire
- Contexte : ce test fait tourner un serveur HTTP local dans le processus du test ; un `git` synchrone lancé dans le processus le bloquerait.
- Écarté : l'amendement de la spec, parce que l'AC-4 vérifie déjà en revue les tests gardés sur le binaire.
- Conséquence : il figure dans l'inventaire des tests de bout en bout gardés (tranche 3).

## 2026-12-09 : découpage en trois tranches, TDD pour le harnais seul
- Contexte : plan d'EPIC-55, lot 7 (« TDD : oui pour le harnais, non pour la bascule »).
- Écarté : une tranche unique, trop grosse pour une revue utile ; le TDD pour la bascule, dont la preuve est la suite existante qui reste verte.
- Conséquence : tranches 2 et 3 en « TDD : non ».
