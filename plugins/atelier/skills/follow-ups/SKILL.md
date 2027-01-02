---
description: Liste les suites non fermées des bilans de chantiers clos, filtrées selon une demande en langage naturel, ou ferme une suite (faite ou écartée) en écrivant la fermeture dans le bilan d'origine.
argument-hint: "[demande : « les suites de FIX-22 », « ce qui parle de tests », « celles que personne ne reprend », « écarte TEC-1/F2 : plus d'actualité », « FIX-25/F1 est faite par la CI »…]"
---

# Lister et fermer les suites

> La commande `atelier` est fournie par le plugin. Si elle est introuvable, utilise `node "${CLAUDE_PLUGIN_ROOT}/bin/atelier"`. Elle est de la plomberie lancée par toi : l'utilisateur ne tape pas la CLI.

Demande reçue : `$ARGUMENTS`

Une suite est un travail ou une vérification laissé à faire par un chantier clos, `F1`, `F2`… dans la section « Suites » de son bilan.

## 1. Récupérer les suites

Une demande de fermeture qui donne une référence `<ID>/Fn` va directement au §4, sans liste ; le fetch du §4 reste unique pour toute la demande.

Lis `atelier remote --json` (sans `2>&1`) ; si `project.remotes` n'est pas vide (`project.push.reason` autre que `no-remote`), lance d'abord `GIT_TERMINAL_PROMPT=0 git fetch --all --prune --quiet` : l'état d'une suite et les chantiers qui la reprennent viennent aussi des branches distantes. Un échec (réseau, droits) se signale en une ligne et ne bloque pas. Sans remote, ne lance pas de fetch et ne dis rien.

Puis lance `atelier follow-ups --json` **sans `2>&1`** : sortie d'erreur et sortie standard ne se mélangent pas. Tu obtiens un tableau d'objets `id`, `origin`, `text`, `state`, `closedAt` et `by` (les chantiers qui la reprennent, chacun avec son `id`, son `state` et ses `branches`, vide pour la branche courante ou, à l'état `done` ou `delivered`, quand il n'y a pas d'autre branche à citer). `state` vaut `open` quand aucun chantier ne la reprend, sinon l'état du plus avancé : `draft`, `signed`, `blocked`, `ready`, `in-progress`, `done` ou `delivered`. En cas d'échec, relaie le message et arrête-toi.

## 2. Filtrer selon la demande

Filtre toi-même le tableau selon la demande : un sujet, un chantier d'origine (`FIX-22`), un état (ouverte, reprise, ou l'un de ceux du §3). Sans demande, montre tout.

Un sujet se comprend par son sens, pas seulement par ses mots : lis le texte de chaque suite, retiens celles qui en traitent même en d'autres termes (« la lenteur des tests » retient une suite sur leur durée d'exécution) et écarte celles qui n'en partagent qu'un mot. Quand le lien n'est pas évident, dis en quelques mots pourquoi la suite est retenue.

Une demande de fermeture ne se filtre pas : elle se traite au §4. Une demande que ces filtres ne savent pas traduire (par auteur, par date…) : dis ce qui ne se filtre pas, et ne l'approche pas par un autre critère.

## 3. Présenter

Pour chaque suite : son identifiant complet `<ID>/Fn` (par exemple `FIX-22/F1`), son texte, son état en français (« ouverte », « brouillon », « signé », « bloqué », « prêt », « en cours », « clos » ou « livré »), la date de clôture du chantier d'origine et, pour une suite reprise, les chantiers qui la reprennent, avec leur état et où ils sont (ici ou sur quelles branches ; aucun lieu pour un chantier « clos » ou « livré » sans autre branche). Sans suite, dis-le. Sans demande de fermeture, la commande liste et s'arrête là : elle ne demande pas de choisir et ne lance rien.

Seulement si l'utilisateur dit vouloir traiter une suite, propose `/atelier:new` pour un nouveau chantier avec `rel_origin: <ID>/Fn` (par exemple `rel_origin: FIX-22/F1`) : la suite se ferme alors automatiquement quand ce chantier est `done`. Une suite reprise l'est déjà par le chantier indiqué : dis-le si l'utilisateur la retient.

## 4. Fermer une suite

Seulement si la demande ferme une ou plusieurs suites (« écarte TEC-1/F2 : plus d'actualité », « FIX-25/F1 est faite par la CI du site »). Reconnais pour chacune la référence `<ID>/Fn`, le genre (faite : `done` ; écartée : `dismissed`) et le texte (le constat ou la raison, sur une seule ligne).

- **Pas de référence `<ID>/Fn` explicite** (« écarte les suites sur les tests ») : ne ferme rien. Montre les suites qui correspondent (§1 à §3) et dis que la fermeture demande la référence exacte.
- **Texte ou genre manquant** : demande-le, c'est ta seule question, et ne lance rien avant la réponse.
- Récupère le remote comme au §1 (fetch sans bloquer en cas d'échec), une fois pour toute la demande.
- **Plusieurs suites** : une à une ; un refus n'arrête pas les autres, rapporte-le à la fin avec les fermetures réussies.
- **Branche d'un SPIKE** : la fermeture d'une suite d'un autre chantier y serait refusée à la clôture du SPIKE (le bilan est hors du dossier du SPIKE). Si la branche courante est celle d'un SPIKE (`atelier status --json` : type du chantier), ne ferme pas : propose une autre branche, ou de citer la suite dans le `rel_origin: <ID>/Fn` du SPIKE.

Pour chaque suite, passe le texte à la commande **par l'entrée standard**, dans un heredoc dont le délimiteur est entre apostrophes (le shell n'interprète alors rien : backticks, `$`, antislash et apostrophes ne sont pas traités par lui) ; jamais `echo` ni `printf`, jamais le texte en argument :

```bash
atelier close-follow-up <ID>/Fn <done|dismissed> <<'EOF'
le texte, tel que l'utilisateur le donne
EOF
```

Si le texte contient une ligne `EOF`, prends un autre délimiteur entre apostrophes (`<<'FIN_TEXTE'`). La commande écrit la fermeture dans le bilan d'origine, sans commiter, et affiche trois lignes : la référence normalisée, le chemin du bilan (relatif à la racine du projet ; chemin complet quand le bilan vit dans un compagnon, même rangé dans l'arbre du projet) et la ligne écrite. Un refus (suite déjà fermée ou reprise par un chantier, bilan modifié, texte invalide…) sort en erreur : relaie son message. En mode projet, elle refuse sur une branche protégée et sur une branche qui suit une branche protégée : relaie son message et, avant de recommencer, propose ce qu'il dit, créer une branche (`git switch --no-track -c <nom>`) ou retirer le suivi (`git branch --unset-upstream`). En compagnon, elle ne refuse pas la branche par défaut (la branche unique du compagnon) : ne propose jamais d'y créer une branche. Une ligne de fermeture mal formée déjà présente sous la suite reste en place : la ligne valide ajoutée l'emporte.

Avant de commiter, compare le texte de la ligne écrite (troisième ligne affichée, après `<genre> le <date> : `) au texte donné par l'utilisateur : un antislash double peut arriver simple, la réduction ayant lieu avant le shell (entre l'agent et l'outil), hors de portée du heredoc. Si elle diffère, ne commite pas : lance `git restore <bilan>` (en compagnon : `git -C "<atelierRoot>" restore "<bilan>"`) et dis-le à l'utilisateur, avec la différence.

Puis commite le seul bilan, avec la référence affichée par la commande ; `<bilan>` est le chemin complet du bilan (la racine d'atelier, `atelierRoot` de `atelier status --json`, jointe au chemin affiché quand il est relatif ; ne le déduis jamais du projet). La commande commite là où le bilan vit (projet ou compagnon) et, en compagnon, le pousse. Un commit par suite :

```bash
atelier commit-docs <ID> 'close <ID>/Fn' "<bilan>"
```

Si le commit échoue, rapporte le message et indique `git restore <bilan>` pour défaire l'écriture (en compagnon : `git -C "<atelierRoot>" restore "<bilan>"`).

Après chaque commit, montre la ligne écrite et le hash du commit, indique `git revert <hash>` pour l'annuler (en compagnon : `git -C "<atelierRoot>" revert <hash>`, puis, si `companion.push.args` de `atelier remote --json` est une liste, `git -C "<atelierRoot>"` suivi de ces arguments, comme `commit-docs` ; sinon selon `companion.push.reason` : `no-remote` (rien à pousser, ne dis rien), `detached` (dis-le : HEAD détaché, rien n'est poussé), `remote-unchosen` (relaie `companion.push.message`) ; `companion` vaut `null` quand le compagnon est inutilisable : relaie `companionProblem` de `atelier status --json`), et, en mode projet, dis que la fermeture ne vaut, ailleurs que sur la branche courante, qu'une fois cette branche fusionnée (en compagnon, la fermeture vaut dès son commit : le compagnon n'a qu'une branche).
