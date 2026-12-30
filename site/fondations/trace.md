# La trace : dossier de chantier

Chaque chantier laisse une trace dans le dépôt, à côté du code qu’il a produit.

```text
docs/work-items/FEAT-27-total-enveloppes/
  spec.md        l’intention signée
  plan.md        la conception, les tranches
  decisions.md   le journal tenu pendant le chantier
  adr/           les ADR proposés par le chantier, jusqu’à leur acceptation ; les rejetés y restent, dans adr/rejected/
  review.md      les revues, par tranche puis du chantier : points et leur traitement
  report.md      la synthèse finale et le verdict de revue
```

| Fichier | Moment | Destinataire | Types |
|---|---|---|---|
| `spec.md` | Avant le code | L’agent et le relecteur | Tous |
| `plan.md` | Après signature, avant tout code | L’agent, pendant l’implémentation | Tous |
| `decisions.md` | Pendant | L’utilisateur, plus tard | Tous, si décisions |
| `review.md` | À la revue | L’utilisateur, le relecteur suivant | Tous, sauf EPIC sans branche d’intégration |
| `report.md` | À la clôture | Le prochain qui touchera ce code | Tous |

## Journal et bilan

Les deux ne font pas doublon :

- `decisions.md` s’écrit pendant, au moment où la décision est prise. Une entrée courte, brute, datée : la décision, l’option écartée, la raison.
- `report.md` s’écrit à la fin, se lit seul, et s’appuie sur le journal et le diff. C’est lui qui sert d’historique.

## Décisions qui dépassent le chantier

Une décision qui s’impose aux chantiers suivants devient un **ADR** (Architecture Decision Record), écrit au moment où elle se prend, en général au plan, et non à la clôture. Il est proposé dans `adr/` du chantier ; une fois accepté par l’utilisateur, il vit dans `docs/adr/`, avec le chantier d’origine cité. L’entrée de `decisions.md` qui prend la décision renvoie à son numéro. Voir [Les ADR](../projet/pret-pour-ia#les-adr).

## Intérêt d’une trace dans le dépôt

- La trace est versionnée avec le code : on retrouve la spec qui a justifié une ligne avec `git log`.
- Elle survit aux outils : ni Notion, ni Jira, ni le plugin ne sont nécessaires pour la lire.
- L’agent la lit naturellement quand il retravaille sur une zone.

La réflexion peut se mener ailleurs (Notion, papier) : le brouillon s’importe dans `spec.md` au moment d’ouvrir le chantier.
