# 0026. Une CLI Node sans dépendance porte toutes les règles d'atelier, y compris les valeurs tirées de git

- Date : 2026-12-09
- Chantiers d'origine : TEC-1, FEAT-44, TEC-95
- Remplace : 0002

## Contexte
atelier tient des règles qui doivent donner la même réponse à chaque fois : identifiant suivant, complétude d'une spec, signature, phase du TDD, péremption d'une revue, clôture. Elles servent à trois consommateurs : les skills (de la prose lue par l'agent), les hooks (des commandes lancées par Claude Code) et, depuis FEAT-44, le mod du bandeau d'état. Le plugin s'installe par une marketplace GitHub, sans étape de construction ni `npm install`, sur Windows, macOS, Linux et les conteneurs cloud.

TEC-1 a posé la règle (une CLI partagée par les skills et les hooks, logique testée par `node:test`) ; FEAT-44 l'a étendue au mod, qui n'affiche que ce que rend `atelier status --band`. L'ADR 0002 l'a consignée au rattrapage (EPIC-50), avec des alternatives reconstituées.

L'ADR 0002 laissait aux skills « l'enchaînement des commandes git ». Par cette porte, des skills et des agents choisissaient eux-mêmes, à partir de sorties de git, un remote, une base de comparaison, une branche ou une liste de fichiers : des règles écrites en prose, qu'aucun test n'exécute et qu'une revue ne peut éprouver qu'en les relisant. FEAT-74 a enchaîné une dizaine de points de revue sur la seule liste des tests nouveaux transmise au relecteur de tests, sans converger ; TEC-95 a confié ce calcul à la CLI. Cette décision réénonce toute la règle de l'ADR 0002 et n'en change que la phrase sur le déroulé laissé aux skills. Elle corrige aussi le prérequis de Node (22 au moins, celui qu'exigent les `package.json`) : un fait, pas une règle.

## Décision
- Toute règle d'atelier qui accepte, refuse ou calcule un état ou une étape doit être tenue par une commande de la CLI `plugins/atelier/bin/atelier` et ses modules `lib/`, en JavaScript Node sans aucune dépendance.
- Une skill ne doit jamais recoder une telle règle : elle appelle la commande et en rapporte la réponse ; elle peut en rappeler l'effet pour guider l'agent, mais la commande fait foi. Le déroulé (questions à l'utilisateur, recueil de ses accords) reste dans les skills ; une skill ou un agent enchaîne des commandes git avec des valeurs que la CLI lui donne et ne doit jamais les déduire lui-même de git. Déduire une valeur de git, c'est choisir, à partir d'une sortie de git, une valeur (ref, hash, remote, branche, liste de fichiers ou de tests, nombre) qui conditionne une commande ou une décision suivante ; afficher une sortie de git à l'utilisateur, ou lancer une commande git qui agit, n'en est pas.
- Les hooks ne doivent rien faire d'autre que lancer une commande `atelier hook-*`.
- Le mod `hooks/band.mjs` ne doit contenir ni import, ni logique d'état, ni texte affiché autre que le séparateur des segments : il affiche la sortie de `atelier status --band`.

## Alternatives rejetées
- Tout en prose dans les skills (l'option la plus crédible à l'époque, celle des premiers essais) : la complétude d'une spec et le blocage du code doivent être vérifiables et testés ; une consigne en prose se perd ou s'interprète.
- Des hooks en shell ou en PowerShell : deux implémentations à tenir selon la plateforme, sans tests partagés.
- Une CLI avec dépendances (parseur YAML, bibliothèque git) : il faudrait un `npm install` ou un paquet construit, que l'installation par marketplace ne fait pas.
- Un mod qui lit lui-même l'état (FEAT-44) : une deuxième implémentation des règles, dans un environnement où l'on ne peut pas lancer de tests.
- Le statu quo de l'ADR 0002, l'enchaînement des commandes git laissé aux skills sans autre précision : il laisse en prose des règles de choix (remote, base, branche, liste) que rien n'exécute, et chaque nouvelle recette rouvre le même cycle de revues.
- Garder les recettes git en prose sous une relecture renforcée (comparaison règle par règle à chaque revue) : la relecture constate un écart, elle ne l'empêche pas, et elle se refait à chaque changement de la recette.
- Confier aussi à la CLI les commandes git qui agissent (commit, push, fetch, switch, merge) : elles suivent un accord de l'utilisateur que la skill recueille, et les déplacer emporterait le déroulé dans la CLI ; le défaut visé est la valeur déduite, pas l'action.

## Conséquences
- Une seule implémentation qui fait foi par règle, testée : `npm test` couvre ce que voient les skills, les hooks et le bandeau, y compris les valeurs dont dépendent les commandes git des skills et des agents.
- Coût : chaque besoin courant est recodé à la main (lecture de l'en-tête des specs, motifs de chemins, appels à git) ; un parseur maison a des limites qu'une bibliothèque n'aurait pas.
- Coût : une skill ne peut introduire aucune règle nouvelle sans une commande de la CLI, donc sans un chantier qui touche le code ; cela vaut aussi pour une valeur tirée de git, même d'une seule commande de lecture.
- Coût : les rappels en prose qui guident l'agent doublent des règles de la CLI et doivent la suivre quand elle change.
- Limite : la frontière entre déduire une valeur, afficher une sortie de git et lancer une commande qui agit se juge à la lecture de la prose ; aucun test ne la garde, la revue en répond.
- Coût : atelier impose Node 22 au moins, installé à côté de Claude Code (prérequis documenté sur le site, page d'installation).
