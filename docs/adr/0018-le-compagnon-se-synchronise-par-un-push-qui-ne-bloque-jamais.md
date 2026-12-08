# 0018. Le compagnon se synchronise par un push qui ne bloque jamais, jamais par un pull

- Date : 2026-12-08
- Chantiers d'origine : FEAT-52

## Contexte
Un compagnon (ADR 0016) n'a pas d'autre rôle que d'héberger les documents d'atelier. Son dépôt distant est leur seule copie hors de la machine, et c'est là qu'un identifiant de chantier se réserve, pour une autre copie qui récupère ce remote (`git fetch`, qu'atelier ne fait pas). Dans un projet atelier, les documents voyagent avec le code, que les skills poussent ; dans un compagnon, rien ne les pousserait.

## Décision
- Chaque commit de documents fait par atelier dans un compagnon doit être suivi d'un push de sa branche.
- Ce push ne doit jamais attendre de réponse de l'utilisateur ni durer sans limite. Son échec ne doit jamais annuler le commit ni faire échouer la commande qui l'a fait ; il doit être signalé.
- atelier ne doit jamais tirer, fusionner ni rebaser le compagnon.

## Alternatives rejetées
- Le statu quo, ne jamais pousser, comme dans un projet atelier : les documents ne vivraient que sur une machine, et l'identifiant d'un chantier ne serait pas réservé.
- Pousser avec les invites habituelles de git : une demande d'identifiants bloquerait la session.
- Tirer (pull) ou rebaser le compagnon avant de pousser : un conflit dans des documents serait résolu par l'agent, sans l'utilisateur, et l'usage depuis plusieurs machines n'est pas pris en charge (ADR 0016).

## Conséquences
- Un compagnon sans remote, ou dont le push échoue, garde ses commits en local ; seul l'avertissement le dit.
- Coût : un remote qui a avancé (autre machine, modification à la main) fait refuser tous les pushs suivants, jusqu'à une synchronisation manuelle.
