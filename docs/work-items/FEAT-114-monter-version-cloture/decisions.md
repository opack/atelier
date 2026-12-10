# Décisions : FEAT-114 Monter la version à la clôture

<!-- Une entrée par décision, au moment où elle est prise. Court et brut : c'est un journal.
Une décision qui s'impose aux chantiers suivants (portée projet) devient un ADR proposé, créé au moment de la décision (pas à la clôture) par `atelier adr new <slug> '<titre>'` ; l'entrée porte la ligne `- Portée : projet, ADR NNNN`, et l'utilisateur l'accepte ou le rejette par `/atelier:adr NNNN` avant la clôture.
Une entrée écrite par l'IA sans accord de l'utilisateur, à tout niveau de supervision, porte `(Claude)` après la date : `## AAAA-MM-JJ (Claude) : …` ; une entrée sans ce marqueur porte un accord humain.

## AAAA-MM-JJ : décision en une phrase
- Contexte : ce qui a posé la question
- Écarté : option, parce que raison
- Conséquence : ce que ça implique pour la suite
- Portée : projet, ADR NNNN (seulement si la décision s'impose aux chantiers suivants)
-->

## 2026-12-10 : la version se monte juste après le verdict « accepté », avant `close-check`
- Contexte : il faut monter quand plus rien du chantier ne s'écrira ensuite ; le bilan est généré et relu avant le verdict, sans discussion après (Didier).
- Écarté : monter avant le bilan, parce qu'un verdict « refusé » rouvrirait le chantier avec une version déjà montée.
- Conséquence : le bilan ne cite pas la nouvelle version ; elle se lit dans le commit de montée.

## 2026-12-10 : la fusion avant la clôture est bloquée par une commande de CI, `atelier check-merge`
- Contexte : une fusion avant `/atelier:close` a déjà produit des secondes PR ; mieux vaut prévenir le probable (Didier).
- Écarté : un simple avertissement de `/atelier:status` ou du bandeau, parce qu'il ne retient pas une fusion faite depuis GitHub.
- Conséquence : une PR de documents seuls (spec, plan d'un EPIC) passe ; « un chantier = une PR » reste une bonne pratique proposée sur le site, non imposée.

## 2026-12-10 : la montée de version d'un EPIC à branche d'intégration est hors périmètre
- Contexte : ses enfants fusionnent du code dans la branche d'intégration et suivent la règle commune.
- Conséquence : à rouvrir si un cas réel le demande.

## 2026-12-10 : le commit de montée a pour sujet `chore(release): [<ID>] <version>`
- Conséquence : construit par `atelier conventions commit chore release <ID> '<version>'`.

## 2026-12-10 : TDD oui
- Contexte : neutralité du commit de version, `bump-version` et `check-merge` se décrivent en paires entrée / sortie.

## 2026-12-10 : une montée de version déclarée ne périme pas la revue
- Contexte : la montée après la revue périme la revue (ADR 0007), et les chantiers parallèles obligent à remonter le numéro.
- Écarté : exempter les fichiers de version en entier, ou les commits marqués par atelier sans regarder leur contenu.
- Portée : projet, ADR 0044
