# 0021. Rien de ce qu'atelier propose au dépôt du client ne cite atelier, le chantier ou le compagnon

- Date : 2026-12-08
- Chantiers d'origine : FEAT-52, FEAT-53

## Contexte
Dans un compagnon (ADR 0016), le dépôt du client ne reçoit aucun fichier d'atelier. Il reçoit pourtant le travail fait avec atelier : branches, commits de code et PR. Dans un projet atelier, ces objets citent l'identifiant du chantier et les documents ; chez un client, ils exposeraient un outillage et des documents que l'équipe du client n'a ni choisis ni ne peut lire. FEAT-52 avait écrit cette règle dans l'ADR 0017 ; elle en a été séparée parce qu'elle se défait sans toucher au sens de `done`.

## Décision
- Rien de ce qu'atelier propose ou crée dans le dépôt du client (branche, commit de code et son contenu, dont les noms de tests et les commentaires, PR) ne doit citer atelier, l'identifiant d'un chantier ou les documents du compagnon, sauf ce que portent les conventions déclarées pour le client (`branchFormat`, `commitFormat`), y compris un identifiant que l'utilisateur a choisi d'y garder.

## Alternatives rejetées
- Le statu quo d'un projet atelier : identifiant dans les branches, les commits et la PR, liens vers la spec. L'équipe du client verrait des références à des documents qu'elle ne peut pas lire.
- Citer le chantier seulement dans la PR : la PR est la partie la plus visible du travail chez le client.

## Conséquences
- Le lien entre le code du client et son chantier n'est que dans le compagnon (bilan, `branch:` de la spec), jamais dans le dépôt du client.
- Coût : un relecteur du client ne peut pas remonter d'une PR à sa spec, et le lien d'un test à son critère d'acceptation ne vit pas dans le code du client.
- Coût : tout nom ou texte qu'atelier pose chez le client doit être choisi sans l'identifiant hors ce que portent les conventions déclarées, y compris pour une branche d'intégration d'EPIC.
