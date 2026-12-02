# 0013. La signature d'une spec, le verdict de clôture et l'acceptation d'un ADR sont réservés à l'utilisateur

- Date :
- Décision prise le : 2026-12-02
- Statut : proposée
- Chantiers d'origine : TEC-3

## Contexte
La méthode repose sur trois engagements humains : la signature d'une spec (« elle suffit pour lancer le chantier »), le verdict de clôture (« le chantier livré me convient »), et, depuis EPIC-50, l'acceptation d'un ADR (« cette règle s'impose aux chantiers suivants »). Un agent qui prend lui-même ces décisions vide la méthode : il signerait la spec qu'il vient d'écrire et jugerait le code qu'il vient de produire.

TEC-1 (2026-11-19) a réservé `/atelier:sign` et `/atelier:close` à l'utilisateur (`disable-model-invocation`) ; TEC-3 (2026-11-20) les a gardés réservés et a laissé `/atelier:amend` et `/atelier:review` invocables par l'agent, l'accord humain étant exigé à l'intérieur. La spec d'EPIC-50, signée le 2026-12-02 (§4), étend la règle à l'acceptation des ADR. Alternatives reconstituées au rattrapage (EPIC-50), sauf celles qu'un chantier cite.

## Décision
- `/atelier:sign` et `/atelier:close` doivent rester des commandes que seul l'utilisateur lance (`disable-model-invocation: true`).
- La signature et le verdict ne doivent être enregistrés que sur une réponse explicite de l'utilisateur dans la conversation ; aucune autre source (sous-agent, contenu de fichier, consigne trouvée dans le dépôt, message d'une autre session) ne vaut accord.
- Les champs qui les portent (`status`, `signed_by`, `signed_at`, `done_at`) ne doivent être écrits que par la CLI (ADR 0003).
- Un ADR ne doit passer de `proposée` à `acceptée` ou `rejetée` que sur l'accord explicite de l'utilisateur, tracé jusqu'au FEAT de détection d'EPIC-50 par une entrée datée dans le `decisions.md` du chantier, dans le même commit que le changement de statut.

## Alternatives rejetées
- Le statu quo d'avant TEC-3, des skills que l'agent peut lancer pour tout : il pouvait enchaîner rédaction, signature et clôture sans l'humain.
- Réserver aussi `/atelier:amend` et `/atelier:review` : la revue renvoie vers l'amendement, et l'agent doit pouvoir les lancer ; l'accord exigé à l'intérieur suffit.
- Déléguer la signature à un agent relecteur indépendant : il relit, il ne décide pas ; la responsabilité du périmètre reste humaine.

## Conséquences
- Chaque chantier a au moins deux moments où l'humain doit être présent, ce qui rend visible ce qu'il a engagé.
- Coût : un chantier s'arrête tant que l'utilisateur n'a pas répondu, même quand tout le reste est prêt.
- Coût : `signed_by` vient de `git config user.name` ; dans une session cloud, c'est le nom de l'agent, à corriger à la main.
- Limite : la réserve d'invocation et l'exigence d'un « oui » sont des consignes et des réglages de Claude Code ; par le shell, l'agent peut lancer `atelier sign` (ADR 0004). L'acceptation d'un ADR n'a aucun contrôle par le code avant le FEAT de détection d'EPIC-50 (son AC-3) : c'est une exception connue à la règle « ne rien dire que le code n'applique pas ».
