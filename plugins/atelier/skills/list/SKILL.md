---
description: Liste les chantiers du projet (arbre courant et autres branches) avec leur statut et leur étape, filtrés selon une demande en langage naturel, ou prêts, bloqués et quoi prendre ensuite, ou leurs incohérences.
argument-hint: "[demande : « les FIX en cours », « les enfants d'EPIC-17 », « tout, triés par statut », « prêts, bloqués, quoi prendre ensuite », « les incohérences »…]"
---

# Lister les chantiers

> La commande `atelier` est fournie par le plugin. Si elle est introuvable, utilise `node "${CLAUDE_PLUGIN_ROOT}/bin/atelier"`. Elle est de la plomberie lancée par toi : l'utilisateur ne tape pas la CLI.

Demande reçue : `$ARGUMENTS`

## 1. Récupérer le remote

Lis `atelier remote --json` (sans `2>&1`) ; si `project.remotes` n'est pas vide (`project.push.reason` autre que `no-remote`), lance `GIT_TERMINAL_PROMPT=0 git fetch --all --prune --quiet`. Un échec (réseau, droits) se signale en une ligne et ne bloque pas : la liste se fait avec les branches distantes telles qu'elles sont. Sans remote, ne lance pas de fetch et ne dis rien.

## 2. Traduire la demande

Traduis la demande en arguments de `atelier list` :

| Option | Rôle |
|---|---|
| texte libre (un ou plusieurs mots) | identifiant ou titre contenant chaque mot, sans casse ni accents |
| `--status <s,…>` | `draft`, `signed`, `done`, `abandoned` ; remplace le défaut « ouverts » |
| `--type <T,…>` | `FEAT`, `FIX`, `REF`, `TEC`, `SPIKE`, `EPIC` |
| `--parent <ID>` | enfants d'un EPIC (ou d'un parent) |
| `--all` | ajoute les chantiers clos (`done`, `abandoned`) |
| `--sort id\|status\|type` | tri (par défaut : numéro) |
| `--ready` | chantiers non commencés : prêts, bloqués et brouillons, avec les causes ; seul, avec au plus `--json` |
| `--problems` | incohérences des chantiers (quatre familles) ; seul, avec au plus `--json` |

Sans `--status` ni `--all`, seuls les chantiers ouverts sont listés. Exemples :

- « les FIX en cours » : `atelier list --type FIX`
- « les enfants d'EPIC-17 » : `atelier list --parent EPIC-17`
- « tout, triés par statut » : `atelier list --all --sort status`
- « les chantiers clos » : `atelier list --status done,abandoned`
- « ce qui parle de relecture » : `atelier list relecture`
- « quoi prendre ensuite », « les chantiers prêts », « ce qui est bloqué » : `atelier list --ready` (prêts, bloqués et, à part, brouillons, avec les causes des blocages)
- « les incohérences », « les doublons », « les chantiers à l’arrêt », « les débrayages oubliés », « les plans d’EPIC incohérents » : `atelier list --problems`

Une demande qui filtre les prêts, les bloqués ou les brouillons de ce calcul (« les FEAT prêts », « prêts dans EPIC-73 ») : lance `atelier list --ready` sans filtre et dis que ses groupes ne se filtrent pas.

Une demande qui filtre les incohérences (« les doublons des FEAT », « les chantiers à l’arrêt d’EPIC-73 ») : lance `atelier list --problems` sans filtre et dis que les incohérences ne se filtrent pas. `--problems` montre quatre familles, sans rien corriger : les doublons (identifiant porté par plusieurs dossiers, même numéro sous deux préfixes, chantier pas clos réclamé par deux branches), les chantiers à l’arrêt (signés pas clos, sans commit depuis plus de `staleDays` jours, valeur par défaut : 14) ou à la branche introuvable, les débrayages de tous les worktrees (« oubliés » quand leur branche a disparu ou leur chantier est clos) et les écarts entre le plan d’un EPIC et ses enfants. Un chantier déplacé par `/atelier:move` vers une autre branche alors que l’ancienne existe encore apparaît en doublon de branche, avec ses deux branches (locales ou distantes) : l’ancienne, celle qu’on a quittée, se supprime à la main ; `/atelier:branches`, qui ne juge que les branches locales, la garde tant que le chantier n’est pas livré.

Une demande qu'aucun de ces filtres ne sait traduire (par auteur, par date, par dépendance : « ce qui dépend de TEC-5 »…) : dis ce que `atelier list` ne peut pas filtrer, et ne l'approche pas par un autre filtre. Une demande dont une partie seulement se traduit (« les FIX que j'ai écrits ») : ne lance pas la partie traduisible : dis ce qui ne se filtre pas, et propose la commande de la partie filtrable sans la lancer.

## 3. Lancer et présenter

Lance la commande **sans `2>&1`** : sortie d'erreur et sortie standard ne se mélangent pas. Présente la sortie standard telle quelle. Quand `atelier list` (texte) écrit sur la sortie d’erreur la ligne qui annonce des doublons et renvoie à `atelier list --problems`, relaie-la et propose cette commande. Si la sortie d'erreur contient un avertissement (par exemple, avec `--problems`, une valeur de `staleDays` ignorée), relaie-le à l'utilisateur (avec `--ready` : valeur de `wipLimit` ou d'`epicPriority` ignorée, EPIC inconnu, base de repli). En cas d'échec (argument refusé), relaie le message. N'ajoute rien d'autre. Si l'utilisateur veut ouvrir le dossier d'un chantier, renvoie-le vers `/atelier:open <ID>`.
