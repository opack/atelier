# Plan : EPIC-97 Réduire l'attente du contrôle de fin de tour

<!-- Découpage prévu de l'EPIC, écrit une fois puis laissé tel quel : les écarts vont dans decisions.md,
la confrontation prévu / réalisé dans report.md. -->

## Approche
Deux lots, un par levier, qui reprennent les deux enfants déjà ouverts en brouillon. Les contrôles réduits passent d'abord : ils portent le gain principal (AC-1), l'ADR des niveaux de vert et la forme à deux niveaux de `.atelier/gate.json`, sur laquelle s'appuie la reconnaissance du vert lancé par l'agent. Les specs des deux lots peuvent avancer en parallèle ; leurs builds se suivent, car tous deux touchent `lib/checks.mjs` et le format de `gate.json`. Sans branche d'intégration : chaque lot part de `main` et y est fusionné, avec montée de version. La mesure de l'AC-1 se fait à la clôture de l'EPIC, une fois le lot 1 fusionné, la version montée et la commande réduite déclarée par l'utilisateur dans `.claude/atelier.json` (ADR 0008 : le plugin actif est celui de `main`).

## Lots
| Ordre | Chantier | Lot | Type envisagé | Dépendances pressenties | AC globaux couverts |
|---|---|---|---|---|---|
| 1 | FEAT-98 | Contrôles réduits en fin de tour : commande réduite facultative par contrôle, lancée seulement en fin de tour, qui reçoit par un fichier de `.atelier/` la liste des fichiers changés depuis le dernier vert complet (niveau complet sans vert complet lisible) ; `gate.json` à deux niveaux de vert, autres clés conservées ; ADR proposé « niveaux de vert et sources d'un vert complet » ; script `scripts/affected-tests.mjs` de ce dépôt dans une tranche à part ; site : page Configuration, page Limites et un guide qui explique pourquoi et comment régler la commande réduite, ce qu'elle implique, avec des exemples par lanceur | FEAT | — | AC-1, AC-3, AC-4 |
| 2 | FEAT-99 | Réutiliser le passage vert d'un contrôle lancé par l'agent : hook après Bash ; commande identique à la commande complète, au premier plan, depuis la racine, réussie ; tous les contrôles ainsi verts = vert complet valable partout, nouvelle base du diff du lot 1 ; respecte l'ADR du lot 1 ; `CLAUDE.md` (section Commandes) et site | FEAT | lot 1 (format de `gate.json`, base du diff) | AC-2, AC-3, AC-4 |

## Risques et points d'attention
- Faux vert complet par le lot 2 (il vaut aussi pour `close-check` et `set-status done`) : égalité stricte, premier plan, racine, succès ; limites (écriture concurrente, état du shell) documentées ; comparaison des commandes relue ligne à ligne.
- Base du diff élaguée par `git gc` (`lastGreen` est un arbre sans commit) : traitée comme « pas de vert complet lisible », donc niveau complet.
- Format de `gate.json` : un état illisible vaut « aucun vert » (ADR 0011) ; un test montre que les autres clés (`lastBlock`, `reportedAdr`, et la future clé de FEAT-103) sont conservées.
- Liste longue sous Windows : passée par un fichier, jamais par une variable d'environnement (limite de 32 767 caractères).
- Clé nouvelle : suivre le modèle de `supervision` (FEAT-74, EPIC-68 lot 1, ADR 0019) : camelCase, clé absente = comportement d'avant, valeur invalide signalée par une fonction pure de `lib/` dans `status` et `check-spec` sans bloquer les hooks, une ligne dans la page Configuration. Le lancement du niveau complet face à une commande réduite invalide est un repli dans le sens sûr : à consigner et justifier face à l'ADR 0019 dans le lot 1.
- EPIC-61 / FEAT-103 réutilise `decideStop` : FEAT-98 fusionné avant le build de FEAT-103 (`rel_depends_on: FEAT-98` dans FEAT-103) ; si FEAT-103 arrive au build le premier, FEAT-98 fusionne `main` au début de son build.
- EPIC-55 lot 7 (hors périmètre, sans dépendance) : s'il passe après le lot 1, ses utilitaires de test partagés rejoignent la liste des fichiers partagés de `scripts/affected-tests.mjs`, et son harnais refuse aussi la nouvelle commande `hook-*` du lot 2 ; la référence de l'AC-1 se mesure sur le même `main` que la mesure de clôture.
- Brouillons des lots partis de `3b112b2` : fusionner `main` dans leur branche (champ `supervision:`) puis les aligner sur la spec signée et amendée de l'EPIC avant de les signer.
- Zones à relire ligne à ligne : `decideStop`, le choix du niveau de vert dans `checksGreenOn`, la comparaison des commandes du lot 2.
