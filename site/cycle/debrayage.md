# Débrayage

Débrayer, c’est s’écarter en cours de route de ce que le process prévoit, en gardant une trace : corriger en urgence avant d’écrire la spec, ou changer la [conduite](./conception#tdd-et-supervision-par-tranche) de la tranche en cours.

## Urgence

Quand la production est en panne et que chaque minute compte, le débrayage autorise à corriger avant d’écrire la spec, en gardant une trace.

```text
/atelier:off la synchronisation est bloquée pour tous les utilisateurs
```

### Effets

- Le blocage du code est levé sur la branche courante, pour la durée de l’urgence.
- Chaque commit porte le trailer `Atelier-Bypass: <raison>`.
- `/atelier:status` rappelle à l’utilisateur qu’il reste à mener le chantier après coup (`/atelier:new`).
- `/atelier:close` lève le débrayage.
- Le débrayage est stocké dans `.atelier/bypass.json`, que les outils d’édition de l’agent ne peuvent pas écrire : il passe par la commande, avec l’accord de l’utilisateur.

### Limites d’emploi

Le débrayage n’est pas une voie pour les petites tâches. Une montée de version ou une règle ESLint passe par un chantier `TEC` avec une spec de trois lignes : le *pourquoi* est toujours tracé.

| Situation | Bonne voie |
|---|---|
| Production en panne | Débrayage, puis chantier après coup (`/atelier:new`) |
| Bug gênant mais pas urgent | [Voie rapide](./correction) |
| Petite maintenance | Chantier `TEC`, spec de trois lignes |
| Exploration | Chantier `SPIKE` |

## Changer la conduite en cours de route

Le TDD et la supervision se décident au plan. Deux commandes les changent pour la tranche en cours seulement : la suivante prend ce que déclare son entrée du plan, et le plan garde ce qui était prévu. Chaque changement s’inscrit dans `decisions.md`, daté, avec sa raison, et se commite avec la spec. Ce n’est pas un [amendement](./amendement) : la revue reste à jour et la tranche ne compte pas comme [reprise](./implementation#valider-puis-commiter).

Les deux commandes exigent une spec signée et un plan accepté, hors `EPIC` et chantier clos. Une valeur déjà en vigueur n’écrit rien.

### Supervision en vigueur

```text
atelier set-supervision <full|light|minimal> [raison]
```

La commande change le niveau de la tranche en cours, ou de la revue du chantier pendant celle-ci, et remplace un niveau illisible. La décision revient au seul utilisateur, plus stricte ou plus souple ; l’IA peut la proposer.

### TDD de la tranche en cours

```text
atelier set-tdd [--ai] <yes|no> [raison]
```

La décision revient à l’utilisateur en `full` et `light`, à l’IA en `minimal` ; `--ai` marque alors l’entrée `(Claude)`. La commande refuse quand les tests de la tranche sont figés, `no` pendant qu’une réouverture attend son regel, et tout changement pendant la revue du chantier.

### Tranche à venir

Une tranche à venir se change dans son entrée du plan, selon les règles de l’[écart au plan](./implementation#l-ecart-au-plan) : changer sa supervision demande toujours l’accord de l’utilisateur.
