# 0016. atelier distingue la racine du code et la racine d'atelier, et retrouve le compagnon par un registre de l'utilisateur

- Date : 2026-12-05
- Statut : proposée
- Chantiers d'origine : FEAT-52

## Contexte
Jusqu'à FEAT-52, atelier n'avait qu'une racine : le dépôt où Claude est lancé. Configuration, chantiers, décisions, état local et section Process y étaient lus et écrits, et sans `.claude/atelier.json` tous les hooks se taisaient. Sur un dépôt où l'on ne peut pas ajouter de fichiers (mission chez un client), on travaillait sans le cadre ou on polluait le dépôt du client. EPIC-14 a posé le cadre d'un dépôt compagnon ; FEAT-52 le réalise.

## Décision
- atelier distingue la **racine du code** (`codeRoot`, le dépôt où Claude est lancé) et la **racine d'atelier** (`atelierRoot`, où vivent configuration, chantiers et décisions). Elles sont confondues dans un projet atelier, séparées dans un compagnon : un seul mode, seul l'emplacement des fichiers change. Le code, les tests, la branche, les contrôles et les plages de revue se lisent dans le dépôt du projet ; tout ce qui concerne les chantiers se lit dans le compagnon.
- Le compagnon est un dépôt git, un par mission, d'une seule branche, qui a la forme d'un projet atelier sans code. Il n'a aucun état local : pointeur, débrayage et états des hooks restent dans `.atelier/` de chaque copie de travail du projet, exclu dans le fichier d'exclusion de git (`info/exclude`), jamais dans un fichier versionné du client. Il ne peut être ni le projet, ni dans son arbre, ni un dossier qui le contient.
- Le compagnon est retrouvé par un **registre** de l'utilisateur, `~/.claude/atelier/companions.json` (sous `CLAUDE_CONFIG_DIR` s'il est défini), qui associe des clés de remote à des chemins absolus. La clé est l'adresse normalisée (hôte et chemin, sans schéma, identifiant, port, `.git` ni `/` final, casse ignorée) ; seule la clé est stockée, jamais l'adresse brute, qui peut porter un jeton. Un remote local n'a pas de clé. Plusieurs clés peuvent mener au même compagnon (alias).
- Ordre de résolution : un `.claude/atelier.json` dans le dépôt (projet atelier ; un compagnon enregistré est alors ignoré, et le démarrage le dit), sinon le registre interrogé avec la clé de chaque remote, sinon silence. Un compagnon enregistré mais inutilisable n'est jamais une raison de se taire : le motif est donné, la garde refuse l'écriture de code, les commandes sortent en erreur.
- Le registre et la configuration du compagnon sont de l'état d'atelier : en session compagnon (et tant qu'un compagnon enregistré est inutilisable), la garde les refuse à l'agent. Depuis un projet atelier ou un dépôt sans atelier, le registre reste modifiable (limite documentée : un registre vidé rend atelier muet sur le dépôt du client, sans signal). Le retrait d'une entrée se fait à la main : aucune commande de désinscription.
- Le plugin est activé au scope utilisateur : rien dans le dépôt du client ne le déclare.

## Alternatives rejetées
- Configuration, chantiers et décisions dans le dépôt du client, ignorés par git : l'historique, les revues et les ADR seraient perdus, ou polluerait le dépôt du client.
- Un compagnon identifié par un fichier versionné du client (pointeur vers le compagnon) : atelier n'écrit jamais dans un fichier versionné du client.
- Un registre par dossier plutôt que par remote : une copie neuve (clone, worktree) ne retrouverait pas son compagnon, et un fork perdrait le sien.
- Interroger seulement le remote de la branche courante : un fork avec `origin` et `upstream` perdrait son compagnon sur certaines branches.
- Stocker l'adresse brute du remote : elle peut porter un jeton.

## Conséquences
- Chaque lecteur ou écrivain de documents doit viser la bonne racine ; les signatures historiques à une seule racine restent valides pour un projet atelier.
- Une copie neuve doit être configurée (`/atelier:init`), et un compagnon déplacé réenregistré.
- Limites : pas de compagnon en session cloud (le scope utilisateur et le registre ne survivent pas à un conteneur neuf) ; adresses https et ssh qui ne se rapprochent pas chez Azure DevOps et Bitbucket Server (alias à enregistrer des deux côtés) ; un même compagnon utilisé depuis plusieurs machines n'est jamais tiré et divergerait.
- La règle « pas de rétrocompatibilité » (ADR 0011) vaut pour ce format comme pour les autres.
