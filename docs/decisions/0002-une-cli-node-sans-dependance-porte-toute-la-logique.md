# 0002. Une CLI Node sans dépendance tient les contrôles d'atelier et en fait foi

- Date :
- Décision prise le : 2026-11-30
- Statut : proposée
- Chantiers d'origine : TEC-1, FEAT-44

## Contexte
atelier tient des règles qui doivent donner la même réponse à chaque fois : identifiant suivant, complétude d'une spec, signature, phase du TDD, péremption d'une revue, clôture. Elles servent à trois consommateurs : les skills (de la prose lue par l'agent), les hooks (des commandes lancées par Claude Code) et, depuis FEAT-44, le mod du bandeau d'état. Le plugin s'installe par une marketplace GitHub, sans étape de construction ni `npm install`, sur Windows, macOS, Linux et les conteneurs cloud.

TEC-1 a posé la règle (une CLI partagée par les skills et les hooks, logique testée par `node:test`) ; FEAT-44 l'a étendue au mod, qui n'affiche que ce que rend `atelier status --band`. Alternatives reconstituées au rattrapage (EPIC-50), sauf celles qu'un chantier cite.

## Décision
- Les contrôles suivants, et eux seuls, doivent être tenus par une commande : complétude d'une spec (`check-spec`, `sign`), cohérence du plan (`check-plan`), garde d'écriture, vérifications de fin de tour (`hook-gate`), phase du TDD, péremption d'une revue, conditions de `set-reviewed` et de `close-check`. Ils vivent dans la CLI `plugins/atelier/bin/atelier` et ses modules `lib/`, en JavaScript Node sans aucune dépendance.
- Une skill ne doit jamais être seule à tenir un contrôle qu'une commande tient : elle peut l'anticiper pour s'arrêter avant un long travail, mais la commande reste juge. Les accords de l'utilisateur (ADR 0013), l'enchaînement des commandes git et la forme des messages de commit (`[<ID>]`) restent des consignes de skill.
- Les hooks ne doivent rien faire d'autre que lancer une commande `atelier hook-*`.
- Le mod `hooks/band.mjs` ne doit contenir ni import, ni logique d'état, ni texte affiché autre que le séparateur des segments : il affiche la sortie de `atelier status --band`.

## Alternatives rejetées
- Tout en prose dans les skills (l'option la plus crédible à l'époque, celle des premiers essais) : la complétude d'une spec et le blocage du code doivent être vérifiables et testés ; une consigne en prose se perd ou s'interprète.
- Des hooks en shell ou en PowerShell : deux implémentations à tenir selon la plateforme, sans tests partagés.
- Une CLI avec dépendances (parseur YAML, bibliothèque git) : il faudrait un `npm install` ou un paquet construit, que l'installation par marketplace ne fait pas.
- Un mod qui lit lui-même l'état (FEAT-44) : une deuxième implémentation des règles, dans un environnement où l'on ne peut pas lancer de tests.

## Conséquences
- Une seule implémentation qui fait foi par contrôle, testée : `npm test` couvre ce que voient les skills, les hooks et le bandeau.
- Coût : chaque besoin courant est recodé à la main (lecture de l'en-tête des specs, motifs de chemins, appels à git) ; un parseur maison a des limites qu'une bibliothèque n'aurait pas.
- Coût : ajouter un contrôle à cette liste demande une commande de la CLI, donc un chantier qui touche le code.
- Coût : les autres préalables d'étape restent des consignes de skill (spec signée avant `/atelier:plan`, spec signée et commitée avant `/atelier:amend`).
- Coût : partout sauf en tranche 1 d'un chantier en tranches (chantier à tranche unique, tranches 2 et suivantes, revue du chantier), la divergence de la branche d'intégration n'est vérifiée qu'en prose (`/atelier:review` §2) ; `set-reviewed` ne la contrôle pas (suite F2 du bilan de TEC-51).
- Coût : la présence de `[<ID>]` dans chaque commit n'est vérifiée qu'en prose (`/atelier:review`, `/atelier:close`).
- Coût : des rappels en prose dans les skills doublent certains contrôles de la CLI (code non commité, étape suivante, exemption du SPIKE) et doivent la suivre quand elle change.
- Coût : atelier impose Node 20 au moins, installé à côté de Claude Code (prérequis documenté sur le site, page d'installation).
