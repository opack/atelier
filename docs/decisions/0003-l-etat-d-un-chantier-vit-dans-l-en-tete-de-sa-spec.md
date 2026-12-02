# 0003. L'état d'un chantier vit dans l'en-tête de sa spec et n'est écrit que par la CLI

- Date :
- Décision prise le : 2026-12-01
- Statut : proposée
- Chantiers d'origine : TEC-1, TEC-3

## Contexte
atelier doit savoir où en est un chantier : statut, signature, commit des tests figés, commit revu, tranche en cours. Cet état doit survivre au plugin, se lire dans git par un humain et voyager avec la branche du chantier. Il doit aussi résister à l'agent : un agent qui passe lui-même sa spec à `signed` ou change le commit revu vide la méthode de son sens.

TEC-1 (2026-11-09) a mis l'état dans l'en-tête de `spec.md` ; TEC-3 (2026-11-20) a fixé quels champs seule la CLI écrit et comment la garde les protège ; FEAT-7 et FIX-20 y ont ajouté les champs de tranche (`slice`, `slice_base`, `last_slice`, `slice_tdd`) ; FEAT-46 (2026-12-01) y a ajouté `branch` (branche où le chantier est mené, repli de la désignation) et a confié la désignation du chantier actif à un pointeur local non versionné (ADR 0005). Alternatives reconstituées au rattrapage (EPIC-50), sauf celles qu'un chantier cite.

## Décision
- L'état d'un chantier doit vivre dans l'en-tête de sa `spec.md`, versionné avec elle, et nulle part ailleurs.
- Les champs d'état (`status`, `signed_by`, `signed_at`, `done_at`, `tests_commit`, `reviewed_commit`, `slice`, `slice_base`, `last_slice`, `slice_tdd`, `branch`) ne doivent être écrits que par une commande `atelier` ; la garde doit refuser leur modification par un outil d'édition.
- La désignation du chantier actif d'une copie de travail (pointeur, ADR 0005) n'est pas de l'état du chantier : elle ne doit jamais être versionnée.

## Alternatives rejetées
- Un fichier d'état séparé ou une base locale (l'option la plus crédible écartée par TEC-1, aucun état n'existant avant lui) : l'état ne voyagerait pas avec la branche, ne se lirait pas dans git et disparaîtrait avec le plugin ou le conteneur.
- Un fichier d'état versionné à côté de la spec : deux fichiers à garder cohérents, et une fusion qui peut les désaccorder.
- Laisser l'agent écrire l'en-tête et faire confiance aux consignes : rien n'empêcherait un `Edit` de signer une spec.

## Conséquences
- `git log -p spec.md` raconte la vie du chantier ; un humain peut lire l'état sans le plugin.
- Coût : chaque écriture de la CLI dans une spec signée doit être commitée aussitôt, sinon la comparaison à la version commitée la prend pour une modification du corps (TEC-3).
- Coût : une erreur dans un champ d'état ne se corrige pas par une simple édition ; il faut une commande, le débrayage, ou une correction à la main assumée (cas de `signed_by` dans les sessions cloud).
- La protection ne vaut que contre les outils d'édition : par le shell, voir ADR 0004.
