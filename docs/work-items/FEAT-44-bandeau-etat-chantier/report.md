# Bilan : FEAT-44 Bandeau d'état du chantier

## 1. Résumé
Un bandeau au-dessus de la zone de saisie montre en permanence le chantier actif : identifiant, titre, tranche, phase, avertissements, branche, puis la prochaine étape. C'est un mod Claude Code (`hooks/band.mjs`) qui ne fait qu'afficher `atelier status --band`, calculé et testé côté CLI. Il fonctionne dans le terminal et l'app desktop en session locale, pas dans les fils de Projet. Le site le présente dans Référence > Hooks et configuration (section « Bandeau d’état »), avec la version minimale de Claude Code dans Garanties et limites et l'option `--band` dans Commandes ; le README le cite dans « Ce que font les hooks ». Version 0.14.0.

## 2. Livré vs spécifié
| Critère | Statut | Test |
|---|---|---|
| AC-1 | livré | `test/band.test.mjs` (lignes du bandeau, `atelier status --band` par la CLI) |
| AC-2 | livré | `test/band.test.mjs` (tranche unique, revue du chantier, tranche absente du plan, chantier clos) |
| AC-3 | livré | `test/band.test.mjs` (tableau des phases, à planifier, sans TDD, pas de spec) |
| AC-4 | livré | `test/band.test.mjs` (aucun chantier actif) |
| AC-5 | livré | `test/band.test.mjs` (chantier déduit des commits) |
| AC-6 | livré | `test/band.test.mjs` (débrayage, revue obsolète) |
| AC-7 | livré | `test/band.test.mjs` (aucune branche, dépôt sans atelier) |
| AC-8 | livré | `test/band-mod.test.mjs` (déclaration dans `hooks.json` et `plugin.json`, contrat de types) |
| AC-9 | livré | `test/band-mod.test.mjs` (événements, outils réussis ou en échec, PowerShell, racine du projet, `CLAUDE_PROJECT_DIR`, aucun appel d'outil enveloppé) |
| AC-10 | livré | `test/band-mod.test.mjs` (dernier lancement gagnant, deux sessions, échec, délai) |
| AC-11 | livré | `test/band-mod.test.mjs` (dessin et styles) |
| AC-12 | livré | `test/band-mod.test.mjs` (dessin après `session.start` et après `/clear`) |
| AC-13 | livré | `test/band-mod.test.mjs` (aucun texte destiné à l'utilisateur dans le mod) |
| AC-14 | livré | vérifié par lecture et build du site (pages Hooks et configuration, Garanties et limites, Commandes) |

Écarts : la spec a été amendée en cours de route (`classic.PostToolUse` au lieu d'un hook d'appel d'outil, `classic.SessionStart` pour `/clear`, outil en échec, PowerShell, `CLAUDE_PROJECT_DIR`, phase « à planifier »), chaque fois tracé dans ses Amendements.

## 3. Choix techniques
- La CLI calcule, le mod affiche : `bandLines(summary)` (pur, testé) produit des segments `{ text, tone }`, le mod n'a ni logique d'état ni texte affiché hors le séparateur.
- Rafraîchissement après coup (`classic.PostToolUse` et `classic.PostToolUseFailure`), jamais en enveloppant un appel d'outil, pour ne pas casser l'arrière-plan ni la sortie en direct.
- Dernier lancement gagnant par session (jeton dans `$.state`), délai de 5 s, dernier état gardé en cas d'échec.
- Commande lancée depuis `$.session.root()` avec `CLAUDE_PROJECT_DIR` valant cette racine, que Claude Code ne transmet pas aux commandes d'un mod.
- Pas de repli pour les versions de Claude Code sans mods : versions minimales documentées (2.1.287 terminal, 2.1.286 desktop).

## 4. Éléments de code principaux
- `plugins/atelier/lib/band.mjs` : `bandLines(summary)`, le contenu du bandeau à partir du résumé de `atelier status`.
- `plugins/atelier/lib/cli/next-step.mjs` : option `--band` de `atelier status`.
- `plugins/atelier/hooks/band.mjs` : le mod (événements, lancement, dessin `AbovePrompt`).
- `plugins/atelier/types/index.d.ts` : contrat de l'état du mod (`atelier.band`, `atelier.launch`), nommé dans `plugin.json`.
- `plugins/atelier/test/band-mod.test.mjs` : faux moteur des mods, à lire avant de toucher au mod.

## 5. Pistes écartées
- Ligne d'état (`$.ui.status`) en plus du bandeau : doublon, concurrence une ligne d'état personnelle.
- Minuterie de rafraîchissement : inutile avec les rafraîchissements par événement et `/atelier:status`.
- Hook `tool.call` autour des outils : empêche leur passage en arrière-plan (OB2).
- `$.process.hookEnv()` pour l'environnement des hooks : crée le dossier de données du plugin, et un échec couperait le rafraîchissement.
- Attendre FEAT-46 avant de clore : c'est FEAT-46, qui change la source du chantier actif, qui adapte le bandeau (choix de Didier).

## 6. Dette assumée
- Limite assumée : bandeau absent des fils de Projet de claude.ai (hors de portée du plugin).

## 7. Suites
- F1 : (RD15) éprouver que le bandeau et les hooks lisent le même dossier après `/cd` ou un passage en worktree ; FIX si un écart apparaît.
- F2 : FEAT-46 (chantier actif par pointeur) adapte le bandeau : plus de chantier « déduit » des commits, source par pointeur ou en-tête, plusieurs candidats ; amender AC-4 et AC-5 dans FEAT-46 ; version 0.15.0.
  - faite le 2026-12-01 : par FEAT-46
- F3 : (RD2, OD3) libellés de phase en double avec `lib/list.mjs`, et mots du bandeau dans la langue de l'utilisateur : catalogue des messages d'EPIC-14.

## 8. Verdict de revue
Revues : tranche 1 (2 revues), tranche 2 (2 revues), tranche 3 (3 revues), chantier (2 revues). Aucun bloquant sur tout le chantier.

| Point | Traitement |
|---|---|
| RD1. « tests d'abord » affiché avant le plan | corrigé (0edcf60), spec amendée, test ajouté |
| RD2. Apostrophe droite, libellés de phase en double | corrigé (0edcf60) ; mise en commun reportée à EPIC-14 (F3) |
| RD3. Un appel d'outil en échec ne rafraîchit pas le bandeau | corrigé (9a0c438), test ajouté, spec amendée |
| RD4. Spec incohérente avec un amendement | spec amendée (252a572) |
| RD5. Place de « (déduit) » mal décrite | corrigé (8b946a8) |
| RD6. Seconde ligne de l'exemple inventée | corrigé (8b946a8) |
| RD7. Versions minimales jamais éprouvées | corrigé (8b946a8) : versions de la documentation de Claude Code, éprouvé en 2.1.332 |
| RD8. CLAUDE.md dit le mod « sans logique » | corrigé (8b946a8) |
| RD9. README non mis à jour | corrigé (8b946a8) |
| RD10. « Claude Code la coupe » laisse croire à une ligne tronquée | corrigé (2db2259) |
| RD11. « ni texte » trop absolu | corrigé (2db2259) |
| RD12. `CLAUDE_PROJECT_DIR` non transmis au bandeau | corrigé (d6985f9), spec amendée, test ajouté |
| RD13. L'outil PowerShell ne rafraîchit pas le bandeau | corrigé (d6985f9), spec amendée, test ajouté |
| RD14. Essai réel du mod final non consigné | corrigé : essai de Didier le 2026-12-01, consigné dans decisions.md |
| RD15. Racine de session contre `CLAUDE_PROJECT_DIR` des hooks | reporté (Dette et suites, F1) |

- Verdict : accepté
- Validé par : Didier
- Date : 2026-12-01
