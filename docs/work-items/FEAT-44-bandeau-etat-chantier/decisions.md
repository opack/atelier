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
