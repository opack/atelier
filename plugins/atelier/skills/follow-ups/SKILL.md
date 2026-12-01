---
description: Liste les suites ouvertes et en cours des bilans de chantiers clos, filtrées selon une demande en langage naturel.
argument-hint: "[demande : « les suites de FIX-22 », « ce qui parle de tests », « celles en cours »…]"
---

# Lister les suites

> La commande `atelier` est fournie par le plugin. Si elle est introuvable, utilise `node "${CLAUDE_PLUGIN_ROOT}/bin/atelier"`. Elle est de la plomberie lancée par toi : l'utilisateur ne tape pas la CLI.

Demande reçue : `$ARGUMENTS`

Une suite est un travail ou une vérification laissé à faire par un chantier clos, `F1`, `F2`… dans la section « Suites » de son bilan.

## 1. Récupérer les suites

Si le dépôt a un remote (`git remote`), lance d'abord `GIT_TERMINAL_PROMPT=0 git fetch --all --prune --quiet` : l'état « en cours » et les chantiers qui traitent une suite viennent aussi des branches distantes. Un échec (réseau, droits) se signale en une ligne et ne bloque pas. Sans remote, ne lance pas de fetch et ne dis rien.

Puis lance `atelier follow-ups --json` **sans `2>&1`** : sortie d'erreur et sortie standard ne se mélangent pas. Tu obtiens un tableau d'objets `id`, `origin`, `text`, `state` (`open` ou `in-progress`), `closedAt` et `by` (les chantiers qui la traitent, avec « ici » ou leurs branches). En cas d'échec, relaie le message et arrête-toi.

## 2. Filtrer selon la demande

Filtre toi-même le tableau selon la demande : un sujet (mot présent dans le texte de la suite), un chantier d'origine (`FIX-22`), un état (ouverte ou en cours). Sans demande, montre tout. Une demande que ces filtres ne savent pas traduire (par auteur, par date…) : dis ce qui ne se filtre pas, et ne l'approche pas par un autre critère.

## 3. Présenter

Pour chaque suite : son identifiant complet `<ID>/Fn` (par exemple `FIX-22/F1`), son texte, son état en français (« ouverte » ou « en cours »), la date de clôture du chantier d'origine et, pour une suite en cours, les chantiers qui la traitent (ici ou sur quelles branches). Sans suite, dis-le. Par défaut, la commande liste et s'arrête là : elle ne demande pas de choisir et ne lance rien.

Seulement si l'utilisateur dit vouloir traiter une suite, propose `/atelier:new` pour un nouveau chantier avec `rel_origin: <ID>/Fn` (par exemple `rel_origin: FIX-22/F1`) : la suite se ferme alors automatiquement quand ce chantier est `done`. Une suite en cours est déjà traitée par le chantier indiqué : dis-le si l'utilisateur la retient.
