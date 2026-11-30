# Décisions : FEAT-44 Bandeau d'état du chantier

<!-- Une entrée par décision, au moment où elle est prise. Court et brut : c'est un journal.
Une décision qui dépasse le chantier (choix de lib, convention, architecture) remonte en ADR.

## AAAA-MM-JJ : décision en une phrase
- Contexte : ce qui a posé la question
- Écarté : option, parce que raison
- Conséquence : ce que ça implique pour la suite
-->

## 2026-11-27 : un mod dans le plugin atelier, pas dans les fils de Projet
- Contexte : besoin de Didier d'un bandeau permanent de l'état du chantier. Une sonde (mod `atelier-bandeau`, `ui.render` AbovePrompt alimenté par `atelier status`) a été éprouvée : affichée en terminal (`claude` 2.1.332, après un délai au démarrage) et dans l'app desktop en session locale ; jamais dans les fils de Projet de claude.ai, même neufs.
- Écarté : viser les fils de Projet, parce qu'ils ne dessinent pas les mods (parade hors code : identifiant du chantier dans le titre du fil et état en tête de checklist, règle du projet) ; un plugin séparé, parce qu'il ajoute une installation sans rien isoler d'utile.
- Conséquence : le mod vit dans `plugins/atelier/hooks/`, en JavaScript pur, déclaré sous `modules` dans `hooks.json` ; `claude plugin validate` l'accepte à côté des hooks actuels.

## 2026-11-27 : le mod affiche, la CLI calcule
- Contexte : un mod en TypeScript ou avec sa propre logique échapperait à `npm test` dans un plugin sans dépendance.
- Écarté : formater l'état dans le mod ; une entrée de ligne d'état (doublon, concurrence une ligne d'état personnelle) ; une minuterie de rafraîchissement.
- Conséquence : `atelier status --band` produit les segments (fonction pure testée) ; le mod n'a ni logique d'état ni texte, et se teste avec un faux moteur. `/atelier:status` rafraîchit le bandeau (demande de Didier, 2026-11-27).

## 2026-11-29 : relecture de la spec, tout est corrigé
- Contexte : spec-critic, SB1-SB2 et SD1-SD9 ; Didier accepte toutes les corrections proposées.
- Conséquence : tableaux tranche et phase (SB1), rafraîchissement non bloquant après l'outil, dernier lancement gagnant, délai de 5 s, dernier état valide conservé (SB2), « même calcul » (SD1), format `--band` figé (SD2), préfixe de tranche retiré de la prochaine étape, pas de troncature (SD3), cas limites et mots des avertissements (SD4), MultiEdit et NotebookEdit (SD5), premier dessin dès `session.start` (SD6), mod sans texte et `lib/band.mjs` (SD7), état par session et projet lu (SD8), VS Code non garanti (SD9).

## 2026-11-29 : les mots du bandeau suivront la langue de l'utilisateur
- Contexte : question de Didier ; EPIC-14 distingue langue du projet (documents) et langue de l'utilisateur (messages).
- Écarté : traduire dans ce chantier, parce que le catalogue des messages est un enfant d'EPIC-14.
- Conséquence : tout texte du bandeau sort de la CLI (messages utilisateur, français aujourd'hui) ; le titre du chantier reste tel qu'écrit dans le projet ; le mod n'aura rien à traduire.

## 2026-11-29 : versions minimales de Claude Code, 2.1.287 en terminal et 2.1.286 dans l'app desktop
- Contexte : question ouverte de la spec ; Didier cite la documentation officielle des mods (https://code.claude.com/docs/fr/plugins/mods/overview) : terminal à partir de 2.1.287, app desktop (copie embarquée) à partir de 2.1.286.
- Écarté : « 2.1.332 ou plus récente » (seule version éprouvée), parce que la documentation donne la vraie borne.
- Conséquence : `limites.md` donne ces deux versions, sans repli pour les plus anciennes.

## 2026-11-29 : le bandeau se calcule sur le résumé de `status`, en trois tranches
- Contexte : plan validé par Didier.
- Écarté : relire le dépôt dans `lib/band.mjs`, parce que `commandStatus` produit déjà le résumé ; les tests sur résumés en mémoire évitent un dépôt jetable par situation.
- Conséquence : tranche 1 CLI (TDD oui), tranche 2 mod au faux moteur (TDD oui), tranche 3 doc et version (TDD non).

## 2026-11-30 : tranche 1, choix de l'implémentation et du contrôle de surapprentissage
- Contexte : implémentation de `lib/band.mjs` et de `atelier status --band`, puis contrôle de surapprentissage (OB1, OD1 à OD3).
- Segment de tranche : `sliceLabel` mis en minuscules ; le préfixe de la prochaine étape est retiré en reconstruisant `sliceLabel(…) + ' : '`, seulement pour une tranche numérotée. Chantier sans spec : reconnu à `testDrivenPhase` nul.
- Mots du bandeau en dur dans `lib/band.mjs` : ce sont des messages utilisateur, pas des termes lus dans les documents ; ils iront au catalogue des messages d'EPIC-14.
- OB1 corrigé : toute phase `none` d'un chantier signé, hors EPIC et revue du chantier, donne « implémentation sans TDD » (le chantier entier sans TDD était oublié) ; OD1 : test ajouté après réouverture.
- OD2 corrigé par amendement : pas de segment de tranche pour un chantier clos ou abandonné.
- OD3 reporté à EPIC-14 : fabriquer « tranche N/M » en mettant en minuscules le libellé « Tranche N/M », et retirer le préfixe par comparaison de chaîne, ne tiendra pas à la traduction ; il faudra un libellé dédié, ou une prochaine étape rendue sans préfixe par `nextStep`.

## 2026-11-30 : la tranche 1 sera retouchée après la fusion de FEAT-46
- Contexte : FEAT-46 (pointeur de chantier actif) supprime la déduction par les commits (`workItemSource: commits`), ajoute les sources `pointer` et `header` (repli par `branch:`) et la liste `candidates` (plusieurs candidats, aucun chantier actif). Question de Didier avant de valider la tranche 1.
- Écarté : attendre FEAT-46 pour valider la tranche 1, parce que la tranche 2 (le mod) n'en dépend pas et que la retouche est petite.
- Conséquence : après fusion de main post-FEAT-46 dans la branche, et avant la revue du chantier : amendement d'AC-4 et AC-5 (mention du repli `header` à la place de « (déduit) », « plusieurs chantiers candidats » avec `/atelier:use`), tests et retouche de `lib/band.mjs`. Si FEAT-44 fusionne d'abord, prévenir le fil de FEAT-46 qu'il doit l'absorber.

## 2026-11-30 : tranche 2, le mod n'enveloppe aucun appel d'outil
- Contexte : contrôle de surapprentissage de la tranche 2. Un hook `tool.call`, même filtré, prive les outils qu'il peut concerner du passage en arrière-plan et de la sortie en direct (types du moteur 2.1.332) ; le faux moteur ne le modélisait pas (OB2, OD4).
- Écarté : filtrer `tool.call` par outil, parce que Bash resterait bloqué.
- Conséquence : rafraîchissement par `classic.PostToolUse` filtré sur les outils, après l'outil ; aussi par `classic.SessionStart`, qui part après `/clear` (OD8) ; commande lancée depuis `$.session.root()` (OD6) ; dernier lancement suivi par session dans `$.state` (`launch`), un module servant plusieurs sessions (OD5) ; une `Text` par ligne, segments imbriqués, couleur de thème `warning` (OD7) ; faux moteur rendu fidèle (filtres en liste, sessions multiples). Spec amendée (e6adb52), tests rouverts (0cfc471).
- Validateur de Claude Code : un hook doit être un littéral de fonction ou une fonction déclarée au sommet du fichier, et `$` ne se passe qu'à de telles fonctions. Il signale en information « gating hook without .catch » sur les hooks `classic.*` : sans effet ici, aucun hook ne lève d'erreur (le rafraîchissement n'est pas attendu et attrape tout).

- 2026-11-30 : tranche 3, version 0.14.0. main n'avait rien de nouveau (FEAT-46 non fusionné). FEAT-46 vise aussi 0.14.0 : le chantier fusionné en second monte en 0.15.0 en résolvant le conflit de `plugin.json`. Doc : section « Bandeau d’état » dans Hooks et configuration, « La version de Claude Code » dans Garanties et limites, option `--band` dans Commandes, mod et contrat d'état dans `CLAUDE.md`.

- 2026-11-30 : FEAT-44 se clôt et fusionne sans attendre FEAT-46 (choix de Didier). Le fil FEAT-46 est prévenu à la fusion : c'est lui qui adapte le bandeau à la source par pointeur (`workItemSource` 'commits' disparu, plusieurs candidats) et qui passe en 0.15.0. Les amendements d'AC-4 et AC-5 prévus ici ne se font donc pas dans FEAT-44.

- 2026-12-01 : essai réel du mod final fait par Didier sur le dépôt atelier lui-même (seul projet qui suit la méthode pour l'instant) : bon (RD14). Le cas `/cd` ou passage en worktree (RD15 : racine de session contre `CLAUDE_PROJECT_DIR` des hooks) n'est pas éprouvé ; `$.process.hookEnv()` écarté, parce qu'il crée le dossier de données du plugin et qu'en cas d'échec le bandeau ne se rafraîchirait plus. Un souci découvert à l'usage fera l'objet d'un FIX.
