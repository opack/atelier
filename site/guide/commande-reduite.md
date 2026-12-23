# La commande réduite

En fin de tour, atelier lance les contrôles du projet dès que du code a changé. Une **commande réduite** permet de ne vérifier que ce qui découle des fichiers changés, sans attendre toute la suite à chaque tour. La revue et la clôture exigent toujours un vert complet.

## Intérêt d’une commande réduite

Sans commande réduite, chaque tour qui touche du code lance la commande complète de chaque contrôle (voir [Contrôle de fin de tour](../reference/configuration#controle-de-fin-de-tour)). Sur une suite de tests d’une minute, l’agent fait attendre l’utilisateur une minute à chaque tour, même s’il n’a touché qu’un module et ses tests. À la longue, on est tenté de vider `checks`, et on perd le garde-fou entier.

Une commande réduite raccourcit cette attente : la fin de tour ne lance que les tests concernés par ce qui a changé.

## Mettre en place une commande réduite

### Déclarer la commande

Dans `.claude/atelier.json`, ajouter `reducedCommand` au contrôle concerné. La commande complète reste dans `command` :

```json
{
  "checks": [
    { "name": "lint", "command": "npm run lint" },
    { "name": "tests", "command": "npm test", "reducedCommand": "node scripts/tests-reduits.mjs" }
  ]
}
```

L’agent ne peut pas modifier ce fichier : il peut proposer la ligne, c’est l’humain qui l’écrit. Un contrôle sans `reducedCommand`, ici `lint`, lance toujours sa commande complète, même quand un autre contrôle a une commande réduite.

Une `reducedCommand` qui n’est pas un texte non vide (`""`, que des espaces, `null`, un nombre) est signalée par `atelier status` et `atelier check-spec`, sans rien bloquer : la fin de tour lance alors la commande complète de ce contrôle.

### Données reçues par la commande

atelier ne connaît aucun lanceur de tests : il donne à la commande la liste des fichiers changés, et c’est elle qui choisit quoi vérifier.

- **Fichiers listés** : les fichiers de code qui diffèrent du dernier état vu vert, à n’importe quel niveau (réduit ou complet), y compris ceux commités depuis. Un fichier supprimé y figure ; un fichier renommé y figure sous ses deux chemins, l’ancien et le nouveau. Les chemins non-code en sont exclus : chemins libres (`freePaths`), documents de chantier (`workItemsDir`), `.atelier/`.
- **Forme** : un fichier texte UTF-8, `.atelier/changed-files`, un chemin par ligne, relatif à la racine du projet, avec des `/`. La variable d’environnement `ATELIER_CHANGED_FILES` donne son chemin absolu.
- **Destinataires** : les commandes réduites seulement. Une commande complète est lancée sans cette variable.
- **Jamais par le shell** : les noms de fichiers ne sont pas substitués dans la commande. Un nom qui contient des espaces, des guillemets, des accents ou `$`, `;`, `&` arrive intact dans le fichier. Pour le garder intact, le passer au lanceur sans shell.

La commande est lancée depuis la racine du projet, avec la même durée maximale qu’une commande complète (`checkTimeoutSeconds`).

### Déclenchement de la commande

À la fin d’un tour qui doit lancer les contrôles (du code non commité hors des chemins libres, état pas déjà vert) :

- **sans dernier vert connu et lisible** (jamais vu, ou arbre élagué par git), ou si git échoue à calculer la liste : chaque contrôle lance sa commande complète ;
- **aucun fichier de code changé** depuis le dernier vert (seuls des chemins non-code ont changé, ou le code est revenu à un état vert) : rien n’est lancé, l’état est noté vert au niveau réduit. La commande réduite ne reçoit donc jamais une liste vide ;
- **sinon** : chaque contrôle qui a une commande réduite valide la lance, les autres lancent leur commande complète, dans l’ordre de la configuration ; le premier échec arrête la série, et le message de blocage cite la commande réellement lancée.

Un tour suivant sur le même état ne relance rien.

### Un script qui lit la liste

Le plus sûr est un petit script, appelé par `reducedCommand`, qui lit la liste et lance le lanceur de tests du projet. Il doit lancer toute la suite quand la variable est absente : c’est le cas lors d’un lancement à la main, ou si le script est un jour placé dans `command`.

Exemple en Node, pour jest (`scripts/tests-reduits.mjs`) :

```js
// Commande réduite du contrôle « tests » : les tests liés aux fichiers changés.
import { existsSync, readFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'

// Un changement ici peut casser n’importe quel test : toute la suite.
const SHARED = ['package.json', 'package-lock.json', 'jest.config.js', 'src/shared/', 'test/helpers/']

// La liste, ou null : variable absente (lancement à la main) ou fichier illisible.
function changedFiles() {
  const listPath = process.env.ATELIER_CHANGED_FILES
  if (!listPath) return null
  try {
    return readFileSync(listPath, 'utf8').split(/\r?\n/).filter((line) => line !== '')
  } catch {
    return null
  }
}

const changed = changedFiles()
const fullSuite =
  changed === null ||
  changed.length > 300 || // ligne de commande trop longue sous Windows
  changed.some((file) => !existsSync(file)) || // fichier supprimé ou renommé : jest ne retrouve plus ses tests
  changed.some((file) => SHARED.some((shared) => file === shared || file.startsWith(shared)))
const args = fullSuite ? [] : ['--findRelatedTests', '--passWithNoTests', ...changed]
// Sans shell : les noms de fichiers arrivent intacts à jest.
const result = spawnSync(process.execPath, ['node_modules/jest/bin/jest.js', ...args], { stdio: 'inherit' })
process.exit(result.status ?? 1)
```

Le script doit rendre le code de sortie du lanceur : 0 si tout passe, autre chose sinon.

## Conséquences

- **Une fin de tour plus rapide** : seuls les tests choisis par la commande réduite tournent.
- **Une liste limitée à ce qui a changé depuis le dernier vert**, réduit ou complet. Après un vert réduit, la liste du tour suivant part de cet état, pas du dernier vert complet.
- **Un vert réduit ne vaut que pour la fin de tour.** `atelier checks` (que lance la revue), `close-check` et `set-status done` ne réutilisent qu’un vert complet : sur un état vert au niveau réduit, ils lancent les commandes complètes. Un vert complet vient de ces trois commandes, de la fin de tour quand elle a tout lancé au niveau complet, ou des [commandes complètes lancées à l’identique par l’agent](../reference/configuration#controle-lance-par-l-agent), une fois tous les contrôles passés sur le même état.
- **Le rattrapage se fait à la revue et à la clôture**, qui exigent un vert complet. Un test que la commande réduite n’a pas choisi n’est vu qu’à ce moment-là.

## Le risque d’une commande trop étroite

Une commande qui oublie des tests concernés laisse passer une régression en fin de tour. L’agent peut alors finir plusieurs tours sur un état rouge sans le savoir, et la régression n’apparaît qu’à la revue, quand il faut revenir sur plusieurs tours de travail. atelier ne peut pas juger la sélection : sa justesse relève du projet.

Un cas réel, dans le dépôt d’atelier : sa commande réduite (`scripts/affected-tests.mjs`) lance, pour un module modifié, les fichiers de test de son domaine (`lib/checks.mjs` → `checks*.test.mjs`). Elle ne lance pas les tests des autres domaines qui importent ce module : une modification de `lib/checks.mjs` ne lance pas `stop-hook-reduced.test.mjs`, qui pourtant en dépend. Une régression de ce côté-là n’est vue qu’à la revue.

Pour éviter ce piège :

- **Lancer toute la suite dès qu’un fichier partagé change** : utilitaires communs, aides de test, configuration du lanceur, manifeste des dépendances. C’est ce que fait le script d’atelier pour `lib/common.mjs`, `lib/cli/common.mjs`, `test/helpers*.mjs`, `package.json`, etc.
- **Lancer toute la suite pour un fichier impossible à classer**, plutôt que de l’ignorer : un fichier de configuration, un template ou un script peut être lu par des tests.
- **Préférer un lanceur qui suit les imports** (jest, vitest, nx, ci-dessous) à une règle par nom de fichier : il retrouve les tests qui dépendent d’un module, pas seulement ceux qui portent son nom.
- **Lancer toute la suite quand la liste est absente ou illisible**, et quand elle est trop longue pour une ligne de commande.

## Exemples par lanceur

Ces exemples sont des points de départ : vérifier les options sur la documentation de la version utilisée.

### jest

`--findRelatedTests` lance les tests qui importent, directement ou non, les fichiers donnés ; `--passWithNoTests` évite un échec quand aucun test n’est lié. Voir le script ci-dessus :

```sh
jest --findRelatedTests --passWithNoTests src/a.js src/b.js
```

### vitest

`vitest related` fait de même (il suit les imports, y compris `import('./x.js')` quand le chemin est écrit en toutes lettres, mais pas un import dont le chemin est calculé, comme `import(chemin)`). Ajouter `--run`, sinon vitest peut rester en mode surveillance :

```sh
vitest related --run --passWithNoTests src/a.ts src/b.ts
```

Dans le script ci-dessus, remplacer le lancement par `['node_modules/vitest/vitest.mjs', 'related', '--run', '--passWithNoTests', ...changed]` (et `['node_modules/vitest/vitest.mjs', 'run']` pour toute la suite).

### nx

`nx affected` calcule d’ordinaire les projets touchés en comparant à une base git (`--base`, `--head`), pas à une liste. Lui passer la liste par `--files`, qui remplace ce calcul (chemins séparés par des virgules) :

```sh
nx affected -t test --files=libs/a/src/index.ts,apps/web/src/main.ts
```

Dans le script ci-dessus, lancer nx par son script JavaScript, sans shell : sous Windows, `nx` est un `nx.cmd`, que Node ne lance pas sans shell. Garder le repli sur toute la suite (`['node_modules/nx/bin/nx.js', 'run-many', '-t', 'test']`) quand la liste est absente ou trop longue pour une ligne de commande :

```js
const args = fullSuite
  ? ['node_modules/nx/bin/nx.js', 'run-many', '-t', 'test']
  : ['node_modules/nx/bin/nx.js', 'affected', '-t', 'test', `--files=${changed.join(',')}`]
const result = spawnSync(process.execPath, args, { stdio: 'inherit' })
```

nx lance alors tous les tests des projets touchés et de ceux qui en dépendent : la sélection est plus large qu’avec jest ou vitest, mais suit le graphe du dépôt. Dans `SHARED`, remplacer `jest.config.js` par `nx.json` ; inutile d’y mettre les `project.json` : nx retient déjà le projet dont le `project.json` a changé.

### go test

Go teste par paquet : retenir les paquets des fichiers `.go` changés et ceux qui les importent. Exemple en shell POSIX (Linux, macOS, Git Bash) :

```sh
#!/bin/sh
list="$ATELIER_CHANGED_FILES"
# Sans liste, ou go.mod / go.sum changé : tous les paquets.
[ -n "$list" ] && [ -r "$list" ] || exec go test ./...
grep -qE '(^|/)go\.(mod|sum)$' "$list" && exec go test ./...
# Un paquet supprimé : ses dépendants ne compilent plus, tous les paquets.
while IFS= read -r file; do
  case "$file" in *.go) [ -d "$(dirname "$file")" ] || exec go test ./... ;; esac
done < "$list"
# Chemins d’import des paquets touchés.
touched=$(grep '\.go$' "$list" | while IFS= read -r file; do go list "./$(dirname "$file")"; done | sort -u | tr '\n' ' ')
[ -n "$touched" ] || exec go test ./...
# Les paquets dont les tests dépendent d’un paquet touché, y compris par leurs seuls fichiers _test.go.
pkgs=$(go list -test -f '{{.ImportPath}}{{range .Deps}} {{.}}{{end}}' ./... |
  awk -v touched="$touched" 'BEGIN { n = split(touched, t, " "); for (i = 1; i <= n; i++) set[t[i]] = 1 }
    $1 ~ /\.test$/ { for (i = 2; i <= NF; i++) if ($i in set) { print substr($1, 1, length($1) - 5); next } }')
# Les paquets touchés aussi : sans tests, go les compile quand même.
exec go test $touched $pkgs
```

Le déclarer par exemple sous `scripts/tests-reduits.sh`, avec `"reducedCommand": "sh scripts/tests-reduits.sh"`. Sous Windows, la commande passe par `cmd.exe` : `sh` doit alors être dans le `PATH` (Git Bash, par exemple).

Sans la recherche des dépendants (le `go list -test` final), une modification d’un paquet ne lancerait pas les tests des paquets qui l’importent. Sans `-test`, elle oublierait aussi les paquets qui ne l’importent que dans leurs fichiers `_test.go`, typiquement une aide de test : c’est le piège de la commande trop étroite. `go list -test` décrit le binaire de test de chaque paquet (`<paquet>.test`), dont les dépendances comprennent celles de ses tests.

### pytest-testmon

pytest-testmon ne lit pas la liste d’atelier : il tient sa propre base (`.testmondata`), qui associe chaque test au code qu’il a exécuté, et relance les tests touchés par les changements depuis son dernier passage :

```json
{ "name": "tests", "command": "pytest", "reducedCommand": "pytest --testmon" }
```

Sa base n’est pas le dernier vert d’atelier : elle avance à chaque lancement de `pytest --testmon`, y compris un lancement à la main qu’atelier ne voit pas, et le premier lancement exécute tout pour la construire. Elle voit aussi des dépendances qu’une liste de fichiers ne donne pas (le code réellement exécuté), mais ne sait rien d’un fichier de données ou de configuration lu par un test. Pour que la commande complète tienne aussi sa base à jour, utiliser `pytest --testmon-noselect`, qui lance tous les tests et enregistre leurs dépendances.
