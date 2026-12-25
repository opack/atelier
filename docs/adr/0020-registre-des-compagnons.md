# 0020. Le compagnon se retrouve par un registre de l'utilisateur, interrogé avec la clé de chaque remote

- Date : 2026-12-08
- Chantiers d'origine : FEAT-52, FEAT-53

## Contexte
Un dépôt compagnon (ADR 0016) doit être retrouvé depuis le dépôt du client sans rien y écrire. FEAT-52 l'a fait par un registre propre à l'utilisateur ; cette règle en a été séparée à la relecture de l'ADR 0016, parce qu'elle se défait sans toucher aux deux racines.

## Décision
- Le compagnon doit être retrouvé par un **registre** de l'utilisateur, `~/.claude/atelier/companions.json` (sous `CLAUDE_CONFIG_DIR` s'il est défini), qui associe des clés de remote à des chemins absolus. La clé est l'adresse normalisée (hôte et chemin, sans schéma, identifiant, port, `.git` ni `/` final, casse ignorée) ; seule la clé doit être stockée, jamais l'adresse brute, qui peut porter un jeton. Un remote local n'a pas de clé. Plusieurs clés peuvent mener au même compagnon (alias).
- La résolution doit suivre cet ordre : un `.claude/atelier.json` dans le dépôt en fait un projet atelier, et un compagnon enregistré doit alors être ignoré ; sinon le registre doit être interrogé avec la clé de chaque remote ; sinon atelier doit se taire. Des remotes qui mènent à des compagnons différents doivent être une erreur.
- Un compagnon enregistré mais inutilisable ne doit jamais rendre atelier muet : le motif doit être montré et l'écriture de code refusée. Un registre illisible ne doit jamais être lu comme vide : tout dépôt avec un remote qui a une clé et sans configuration atelier est alors traité comme ayant un compagnon inutilisable.
- Le registre et la configuration du compagnon sont de l'état d'atelier : la garde doit refuser à l'agent l'écriture du registre partout où elle tourne, et celle de la configuration du compagnon en usage, ou des compagnons candidats quand il est inutilisable.

## Alternatives rejetées
- Le statu quo, aucun moyen de retrouver une racine d'atelier hors du dépôt : le compagnon serait impossible.
- Un fichier versionné du client qui pointe vers le compagnon : atelier n'écrit jamais dans un fichier versionné du client (ADR 0016).
- Un registre par dossier plutôt que par remote : une copie neuve (clone, worktree) ne retrouverait pas son compagnon, et un fork perdrait le sien.
- Interroger seulement le remote de la branche courante : un fork avec `origin` et `upstream` perdrait son compagnon sur certaines branches.
- Stocker l'adresse brute du remote : elle peut porter un jeton.
- Lire un registre illisible comme vide : atelier deviendrait muet sur le dépôt du client, sans signal, et la garde n'y protégerait plus rien.

## Conséquences
- Une copie neuve retrouve son compagnon par le registre, mais doit être configurée (`/atelier:init`) ; un compagnon déplacé doit être réenregistré.
- Coût : un registre illisible bloque l'écriture de code dans tous les dépôts de la machine qui ont un remote ayant une clé et pas de configuration atelier, jusqu'à sa correction.
- Coût : changer la normalisation de la clé rend le registre muet sans signal (pas de migration sans cas réel, ADR 0011).
- Limite : dans un dépôt sans atelier, la garde ne tourne pas ; un registre vidé depuis là rend atelier muet sur le dépôt du client, sans signal.
- Limites : pas de compagnon en session cloud (le scope utilisateur et le registre ne survivent pas à un conteneur neuf) ; adresses https et ssh qui ne se rapprochent pas chez Azure DevOps et Bitbucket Server (alias à enregistrer des deux côtés).
