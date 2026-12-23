---
description: Règle le nom de la personne qui décide, celui que portent la signature d'une spec, l'acceptation ou le rejet d'un ADR et la validation d'un bilan.
argument-hint: "[nom]"
disable-model-invocation: true
---

# Régler le nom de la personne qui décide

> La commande `atelier` est fournie par le plugin. Si elle est introuvable, utilise `node "${CLAUDE_PLUGIN_ROOT}/bin/atelier"`.

Arguments reçus : `$ARGUMENTS`

Ce nom atteste qui a décidé : seul l'utilisateur le donne. N'en propose aucun, en particulier aucun tiré de git, qui dit qui écrit les commits et non qui décide.

- **Sans nom dans les arguments** : lance `atelier status --json`, montre le nom actuel (`userName` ; `null` : aucun nom n'est réglé) et demande le nouveau. Si la sortie n'a pas de champ `userName` (dépôt sans atelier, compagnon inutilisable), demande le nom sans montrer l'actuel.
- **Avec un nom** (donné en argument, ou en réponse à ta question) : `atelier set-user '<nom>'`. Tout le texte donné forme un seul nom, même en plusieurs mots, sans les guillemets qui l'entourent ; il se passe entre apostrophes (une apostrophe s'y écrit `'\''`). Relaie la sortie de la commande, erreur comprise.
