---
description: Rattache un chantier de l'arbre courant à la branche courante (pointeur local et champ branch: de la spec), puis commite et pousse la spec si branch: a changé.
argument-hint: "<ID>"
---

# Rattacher un chantier à la branche

> La commande `atelier` est fournie par le plugin. Si elle est introuvable, utilise `node "${CLAUDE_PLUGIN_ROOT}/bin/atelier"`.

Arguments reçus : `$ARGUMENTS`

Le chantier actif d'une branche est celui que `atelier use` y a rattaché : le pointeur `.atelier/pointer.json` (propre à la copie de travail, jamais versionné) et le champ `branch:` de la spec (versionné, utilisé en repli quand le pointeur n'a pas d'entrée). Le nom de la branche n'est pas lu.

## 1. Rattacher

- Sans identifiant dans les arguments, demande lequel (`atelier list` aide à le retrouver).
- Lance `atelier use <ID>`.
- **Refus** (code de sortie non nul : chantier absent de l'arbre courant, clos, HEAD détachée, modifications de code non commitées en quittant un autre chantier, nom de branche inutilisable…) : rapporte le message tel quel, ne contourne rien et arrête-toi.
- **Avertissements** (lignes `atelier : …` sur la sortie d'erreur, par exemple un chantier quitté qui a des tests figés sans revue, ou une ancienne branche de ce chantier qui existe encore) : rapporte-les à l'utilisateur.

## 2. Commiter la spec

La commande dit « branch: … : commite la spec » quand la valeur change, mais ne te fie pas à cette seule ligne : elle compare au disque, pas à la version commitée, et une reprise après une interruption (spec déjà modifiée, pas commitée) ne l'affiche plus. Regarde donc `git status --porcelain -- <dossier du chantier>/spec.md` : si la spec diffère de `HEAD`, commite-la seule ; sinon, il n'y a rien à faire.

```
git add <dossier du chantier>/spec.md
git commit -m "docs(work-items): [<ID>] use branch" -- <dossier du chantier>/spec.md
```

Le `--` limite le commit à la spec, même si d'autres fichiers étaient déjà dans l'index.

## 3. Pousser

Pousse selon les règles de `/atelier:new` §7 (remote : celui de la branche de suivi, sinon `origin`, sinon le seul remote ; sans remote, rien à pousser), sauf si l'utilisateur refuse :
- la branche courante suit une branche distante autre que la branche par défaut : `git push <remote> HEAD:<nom distant>`, où `<nom distant>` est `git config branch.<branche>.merge` sans `refs/heads/` ;
- sinon : `git push -u <remote> <branche>`.

**Sur la branche par défaut**, ne pousse jamais : le commit reste local. Dis-le à l'utilisateur : `branch:` y porte le nom de la branche par défaut, et le commit partira avec la prochaine fusion ; rattacher un chantier à la branche par défaut est rarement voulu, un chantier a normalement sa propre branche.

Si le push échoue, dis-le : le `branch:` commité n'est pas partagé tant qu'il n'est pas poussé.
