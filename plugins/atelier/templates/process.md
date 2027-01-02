## Process (atelier)
- Toute modification passe par un chantier : `docs/work-items/<ID>-<slug>/`, branche `<type>/<ID>-<slug>` (convention recommandée : atelier ne lit plus le nom de la branche, le chantier actif se désigne par `/atelier:use <ID>`).
- Pas de modification de code ni de test tant que `spec.md` n'a pas `status: signed` et que son plan n'est pas accepté (`/atelier:plan`).
- Avant de déclarer une tâche terminée : contrôles de `.claude/atelier.json` verts.
- Commits : `<prefix>(<scope>): [<ID>] <description>` ; titre de PR : `[<ID>] <titre>`.
- Décision prise en cours de chantier : une entrée datée dans `decisions.md`.
- Décision de portée projet : un ADR proposé (dossier `adr/` du chantier, ligne `- Portée : projet, ADR NNNN` dans `decisions.md`), accepté par l'utilisateur via `/atelier:adr` (il passe alors dans `docs/adr/`) ; respecter les ADR en vigueur (`atelier adr list`).
- Sujet qui couvre plusieurs livrables : un EPIC d'abord (`/atelier:new`), puis des chantiers rattachés par `rel_parent` ; les autres liens se déclarent dans l'en-tête de la spec (`rel_depends_on`, `rel_origin`, `rel_replaces`).
- Autorisation permanente, sessions cloud comprises, sauf en mode compagnon : pousser la branche d'un chantier (celle que déclare le `branch:` de sa spec) sans demander. Elle ne vaut ni pour une branche protégée (branche par défaut ou base déclarée), ni pour un push forcé, ni pour la suppression d'une branche distante.
