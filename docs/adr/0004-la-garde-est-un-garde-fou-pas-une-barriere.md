# 0004. La garde d'atelier est un garde-fou contre l'oubli, pas une barrière

- Date : 2026-12-02
- Décision prise le : 2026-11-19
- Statut : acceptée
- Chantiers d'origine : TEC-1

## Contexte
atelier fait respecter sa méthode par deux hooks : avant chaque outil d'édition (`hook-guard`, `PreToolUse` sur `Edit`, `Write`, `MultiEdit`, `NotebookEdit`) et en fin de tour (`hook-gate`, `Stop`). Un agent garde un shell, peut modifier `.claude/settings*.json` et peut lancer la CLI lui-même. Aucune analyse de commande shell n'est fiable : un interdit côté shell serait contourné par une autre écriture de la même commande.

TEC-1 a tranché pendant sa relecture critique (2026-11-19) et l'a écrit dans sa spec (§5 « Limites connues »), repris dans `site/reference/limites.md`. Alternatives reconstituées au rattrapage (EPIC-50), sauf celles qu'un chantier cite.

## Décision
- La garde doit bloquer les écritures par les outils d'édition (code sans spec signée, tests figés, champs d'état, spec signée sans amendement, chemins sensibles et état d'atelier) et ne doit jamais prétendre bloquer le shell.
- Ce qui passe par le shell doit être détecté au contrôle de fin de tour quand c'est détectable (code modifié, tests figés touchés), et signalé, sans être annulé.
- Les limites que cela laisse doivent être écrites dans la documentation (`site/reference/limites.md`), pas cachées.

## Alternatives rejetées
- Le statu quo des consignes en prose seules : elles se perdent dans une longue session, c'est l'oubli que la garde vise.
- Bloquer aussi le shell (`PreToolUse` sur `Bash` avec analyse de la commande) : aucune analyse n'est fiable ; elle bloquerait des commandes légitimes et laisserait passer `sed`, `tee`, un script ou une redirection.
- Rendre `.claude/settings*.json` non modifiable : `/atelier:init` y déclare le plugin, et ces fichiers portent les réglages propres au projet.

## Conséquences
- La garde arrête l'erreur courante, celle d'un agent qui oublie l'étape, sans gêner le travail légitime.
- Coût : un agent qui veut contourner la méthode le peut (shell, désactivation du plugin, `atelier sign` lancé sans accord) ; seuls la fin de tour, la revue et l'humain le voient.
- Tout chantier qui propose de « fermer » une limite par une analyse du shell doit d'abord remplacer cet ADR.
