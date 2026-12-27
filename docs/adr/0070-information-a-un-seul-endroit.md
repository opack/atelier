# 0070. Une information de chantier n'est écrite qu'à un endroit ; ailleurs, un renvoi d'une ligne se comprend seul

- Date : 2026-12-27
- Chantiers d'origine : FEAT-145
<!-- Champs facultatifs, une ligne chacun, sous Chantiers d'origine :
- Décision prise le : AAAA-MM-JJ (ADR de rattrapage seulement : date de la décision d'origine)
- Remplace : NNNN (numéro d'un ADR, jamais une règle sans ADR : celle-ci se cite dans le Contexte) -->
<!-- Pas de statut écrit : l'emplacement du fichier le dit (proposé dans adr/ du chantier, rejeté dans adr/rejected/,
accepté dans le dossier des ADR, remplacé dans son sous-dossier superseded/). La Date est celle de l'acceptation,
posée par l'acceptation. Moins de 1 500 mots, dans la langue du chantier. -->

## Contexte
<!-- Ce qui impose une décision : la contrainte, la règle antérieure remplacée si elle n'a pas d'ADR. -->

Un chantier produit jusqu'à cinq documents : spec, plan, décisions, revue, bilan. Jusqu'ici, sans ADR, le bilan devait « se lire seul » : il reprenait les points de la revue, les choix et les options écartées. Les documents s'allongent, l'utilisateur ne les relit plus vraiment, et deux copies d'une même information finissent par diverger.

Le remède inverse échoue aussi : un identifiant nu (« RD1, corrigé ») ne dit rien à qui n'ouvre pas l'autre document.

## Décision
<!-- Une décision, un compromis : un « et » qui joint deux décisions qu'on pourrait défaire séparément en fait deux ADR.
Formule la règle voulue en « doit / ne doit jamais ». Ce que le code n'applique pas encore n'en est pas retiré et n'est
pas écrit ici. -->

Une information de chantier doit être écrite dans un seul document. Les autres doivent y renvoyer, sans jamais la recopier.

- **Endroit** :
  - spec : le besoin, le périmètre, les critères et les amendements avec leur raison ;
  - plan : l'approche retenue et les tranches ;
  - `decisions.md` : les choix, leurs raisons, les options écartées et les écarts au plan ; pour une décision de portée projet, l'ADR porte le détail et l'entrée y renvoie ;
  - `review.md` : les points de la revue de code, leur traitement et sa raison ; ceux des autres relectures, quand ils changent quelque chose, vont dans la spec ou `decisions.md` ;
  - bilan : le résultat, les écarts à la spec, la dette, les suites et le verdict.
- **Renvoi** : il doit se comprendre seul, en une ligne : l'identifiant ou l'endroit, ce dont il s'agit et, s'il y a lieu, ce qui a été décidé. Un identifiant nu ne doit jamais tenir lieu de renvoi ; celui qui suit une phrase déjà complète n'en est pas un, il en marque l'origine. Ce rappel n'est pas une recopie ; le raisonnement, les preuves et les tableaux en sont une.
- **Portée** : les templates, les skills et les agents qui font écrire ces documents, comme les documents eux-mêmes. La règle joue entre les documents d'un même chantier ; la spec d'un enfant peut reprendre ce qu'elle applique du cadre de son EPIC.
- **Exception** : ce qu'un ADR en vigueur ou un format lu par la CLI exige d'écrire ailleurs s'y écrit sous la forme exigée, sans plus (par exemple une preuve ponctuelle au bilan, ADR 0058, ou les critères couverts par une tranche).

## Alternatives rejetées
<!-- Au moins deux options écartées, dont le statu quo, chacune avec sa raison.
Option : raison. -->

- Le statu quo, un bilan qui recopie pour se lire seul : les documents s'allongent jusqu'à ne plus être relus, et les copies divergent.
- Le renvoi par identifiant nu : court, mais il oblige à ouvrir l'autre document pour savoir de quoi il s'agit.
- Un bilan réduit à une liste de liens : il ne dit plus ce qui a été fait.

## Conséquences
<!-- Ce que la règle implique, avec au moins une conséquence négative acceptée.
Aucun contenu de chantier : ni écart du code, ni plan d'action, ni correction ; ces suites vont dans le bilan du chantier. -->

- Un nouveau document, ou une nouvelle section, doit dire quelle information il est seul à porter.
- Coût : le détail demande d'ouvrir un second document.
- Coût : un renvoi résumé en une ligne peut simplifier à l'excès ; le document visé fait foi.
- Limite : la frontière entre rappel et recopie reste un jugement ; aucun contrôle automatique ne la vérifie.
