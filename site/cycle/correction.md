# Corriger un bug : la voie rapide

Un bug ne doit pas coûter une demi-journée de process. La voie rapide garde l’essentiel (intention tracée, signature, preuve de correction) en quelques minutes.

## Le déroulé

1. **L’agent rédige la spec** `FIX` à partir de la source : trace Sentry, breadcrumbs, release, volume, ou issue. Il remplit problème, reproduction et cause probable avec sa preuve.
2. **Il ne pose des questions que sur ce qu’il ne peut pas établir.**
3. **L’utilisateur signe.**
4. **Conception** : le plan, en général d’une seule tranche pour un petit bug, fixe le TDD et la [supervision](../fondations/supervision).
5. **Test de non-régression** qui reproduit le bug, rouge (si la tranche est en TDD).
6. **Correction**, contrôles verts.
7. **Revue** par un agent indépendant.
8. **Bilan court** : cause réelle, correction, autres endroits où le même schéma existe, et ses suites (« Aucune. » s’il n’y en a pas).

Objectif : moins de cinq minutes de surcoût par rapport à une correction sans process.

## Avec atelier

```text
/atelier:new FIX <lien Sentry ou description>
/atelier:sign
/atelier:plan
/atelier:write-tests   (si la tranche est en TDD)
/atelier:build
/atelier:review
/atelier:close
```

::: info Évolution prévue
Une commande `/atelier:fix <source>` enchaînera ces étapes. Elle sera ajoutée quand l’usage l’aura précisée.
:::

## Points à établir

- Reproductibilité du bug ; à défaut, signal qui prouvera la correction (zéro événement Sentry sur la release suivante).
- Preuve de la cause, au-delà de l’intuition.
- Cible de la correction : la cause, ou seulement le symptôme.
- Présence du même schéma ailleurs dans le code.
- Réparation éventuelle des données déjà corrompues.
