---
description: Écrit la page de la vue d'ensemble des chantiers (tableau, prêts et bloqués, relations) et l'ouvre dans le navigateur, ou donne son chemin.
---

# Vue d'ensemble des chantiers

> La commande `atelier` est fournie par le plugin. Si elle est introuvable, utilise `node "${CLAUDE_PLUGIN_ROOT}/bin/atelier"`.

Lance `atelier overview --open` et rends à l'utilisateur le chemin de la page qu'elle affiche.

- Si la commande dit qu'elle n'a pas ouvert la page (pas d'affichage, par exemple en session cloud ; commande d'ouverture absente ou en échec), relaie la raison et le chemin : le chemin est la réponse utile.
- Relaie tels quels les avertissements de la sortie d'erreur (configuration invalide, branche de référence introuvable…).
- En cas d'erreur (code 1), relaie le message tel quel.

N'ajoute rien d'autre.
