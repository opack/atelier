# 0022. Dans un compagnon, le sujet des commits de documents suit toujours le format par défaut d'atelier

- Date : 2026-12-08
- Chantiers d'origine : FEAT-52, FEAT-53

## Contexte
Dans un projet atelier, les sujets de commit suivent `commitFormat`, la convention du projet. Dans un compagnon (ADR 0016), `commitFormat` décrit les conventions du dépôt du client, qui ne régissent pas le compagnon : c'est un dépôt d'atelier, que l'équipe du client ne voit pas. FEAT-52 avait écrit cette règle dans l'ADR 0018 ; elle en a été séparée parce qu'elle se défait sans toucher au push.

## Décision
- Dans un compagnon, le sujet d'un commit de documents doit toujours suivre le format par défaut d'atelier (`docs(work-items): [<ID>] <description>`), quel que soit `commitFormat`. `commitFormat` ne doit régir que les commits du dépôt du projet.

## Alternatives rejetées
- Le statu quo, `commitFormat` partout : il décrit le client, et mettrait son ticket ou ses préfixes dans un dépôt qu'il ne voit pas, ou exigerait un ticket qui n'existe pas pour un document.
- Un `commitFormat` propre au compagnon : une option de plus sans cas réel (ADR 0011).

## Conséquences
- L'historique d'un compagnon se lit de la même façon chez tous les clients.
- Coût : l'historique du compagnon ne peut pas porter le ticket du client ; le lien entre un document et un ticket ne passe que par les documents eux-mêmes.
