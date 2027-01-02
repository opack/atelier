# La trace : dossier de chantier

Chaque chantier laisse une trace dans le dépôt, à côté du code qu’il a produit.

```text
docs/work-items/FEAT-27-total-enveloppes/
  spec.md        l’intention signée
  plan.md        l’approche, les fichiers, les tranches
  decisions.md   le journal tenu pendant le chantier
  adr/           les ADR proposés par le chantier, jusqu’à leur acceptation ; les rejetés y restent, dans adr/rejected/
  review.md      les revues, par tranche puis du chantier : points et leur traitement
  report.md      la synthèse finale et le verdict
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
- `report.md` s’écrit à la fin, se comprend seul, et s’appuie sur le journal et le diff. C’est lui qui sert d’historique.

## Une information à un seul endroit

Une information de chantier n’est écrite que dans un document ; les autres y renvoient sans la recopier.

| Information | Document |
|---|---|
| Besoin, périmètre, critères, amendements et leur raison | `spec.md` |
| Approche retenue, fichiers touchés, tranches, risques | `plan.md` |
| Choix, raisons, options écartées, écarts au plan | `decisions.md` ; pour une décision de portée projet, l’ADR porte le détail |
| Points de la revue de code, traitement et motif | `review.md` |
| Points des autres relectures, quand ils changent quelque chose | `spec.md` ou `decisions.md` |
| Résumé, résultat par critère, écarts à la spec, code principal, dette, suites, verdict ; cause réelle d’un `FIX`, réponse d’un `SPIKE` | `report.md` |

Un renvoi se comprend seul, en une ligne : l’identifiant ou l’endroit, ce dont il s’agit et, s’il y a lieu, ce qui a été décidé (« SDn accepté : le seuil avertit sans bloquer », jamais « SDn accepté »). Un identifiant qui suit une phrase déjà complète n’est pas un renvoi : il en marque l’origine. Ce qu’un ADR ou un format lu par atelier exige ailleurs s’y écrit sous la forme exigée, sans plus, comme une [preuve ponctuelle](../cycle/cloture#preuves-ponctuelles-au-bilan) au bilan.

La longueur de chaque document a un seuil, que [`atelier commit-docs`](../reference/commandes#longueur-des-documents) signale sans bloquer.

## Décisions qui dépassent le chantier

Une décision qui s’impose aux chantiers suivants devient un **ADR** (Architecture Decision Record), écrit au moment où elle se prend, en général au plan, et non à la clôture. Il est proposé dans `adr/` du chantier ; une fois accepté par l’utilisateur, il vit dans `docs/adr/`, avec le chantier d’origine cité. L’entrée de `decisions.md` qui prend la décision renvoie à son numéro. Voir [Les ADR](../projet/pret-pour-ia#les-adr).

## Intérêt d’une trace dans le dépôt

- La trace est versionnée avec le code : on retrouve la spec qui a justifié une ligne avec `git log`.
- Elle survit aux outils : ni Notion, ni Jira, ni le plugin ne sont nécessaires pour la lire.
- L’agent la lit naturellement quand il retravaille sur une zone.

La réflexion peut se mener ailleurs (Notion, papier) : le brouillon s’importe dans `spec.md` au moment d’ouvrir le chantier.
