# Bilan : FEAT-79 Autopilot

## 1. Résumé
Lot 3 d'EPIC-68 : `/atelier:autopilot` enchaîne les étapes du chantier actif (`plan`, `write-tests`, `build`, `review`, revue du chantier comprise) jusqu'au prochain moment réservé à l'utilisateur, sans jamais répondre à sa place. La CLI décide de chaque étape (`atelier autopilot --json` : `run` ou `stop`, raison, empreinte, mode). Chaque étape est confiée à un sous-agent `step-runner` neuf, ou menée dans la session principale (mode direct) quand l'imbrication des sous-agents est coupée, comme en session cloud. `write-tests` délègue l'écriture des tests à un sous-agent `test-writer`. Les quatre skills d'étape partagent un contrat de fin d'étape. Trois ADR acceptés (0043, 0046, 0048). Version 0.35.0. Livré en 7 tranches, toutes revues, et revue du chantier validée en quatre passages.

## 2. Livré vs spécifié
| Critère | Statut | Test |
|---|---|---|
| AC-1 : `run` sur `plan`, `write-tests`, `build`, `review` | livré | `test/autopilot.test.mjs` `[FEAT-79 AC-1]` (3) |
| AC-2 : `stop` `reserved-command` sur `sign`, `close` | livré | `test/autopilot.test.mjs` `[FEAT-79 AC-2]` (3) |
| AC-3 : revue du chantier lancée comme une étape | livré | `test/autopilot.test.mjs` `[FEAT-79 AC-3]` (3) |
| AC-4 : `stop` `adr-to-accept` sur un ADR proposé | livré | `test/autopilot.test.mjs` `[FEAT-79 AC-4]` (5) |
| AC-5 : arrêts `epic`, `spike-without-tdd`, `no-spec`, `not-installed`, `supervision-invalid`, `companion`, `closed`, `no-work-item` | livré | `test/autopilot.test.mjs` `[FEAT-79 AC-5]` (5) |
| AC-6 : `--after`, `no-progress`, empreinte illisible (code 2) | livré | `test/autopilot-progress.test.mjs` `[FEAT-79 AC-6]` (15) |
| AC-7 : skill `/atelier:autopilot` | livré, vérifié par revue | revue ; `test/agent-settings-docs.test.mjs` `[FEAT-79 AC-7]` (contrat) |
| AC-8 : sollicitations relayées par `step-runner`, pause, reprise, amendement | livré, vérifié par revue | revue ; `test/agent-settings-docs.test.mjs` `[FEAT-79 AC-8]` (`step-runner` déclare `Skill` et `Agent`) |
| AC-9 : contrat de fin d'étape des quatre skills | livré, vérifié par revue | revue (quatre sections « Fin d'étape » identiques) |
| AC-10 : `test-writer` | livré, vérifié par revue | revue |
| AC-11 : réglages de `step-runner` et `test-writer` | livré | `test/agent-settings.test.mjs` `[FEAT-79 AC-11]` (4) |
| AC-12 : site | livré, vérifié par revue | revue (`site/agent/autopilot.md`, `reference/limites.md`, `commandes.md`, `configuration.md`, `fondations/supervision.md`, `cycle/tests.md`) |
| AC-13 : sollicitations avec options, recommandation, conséquence | livré, vérifié par revue | revue |
| AC-14 : `mode` selon `CLAUDE_CODE_MAX_SUBAGENT_SPAWN_DEPTH` | livré | `test/autopilot-mode.test.mjs` `[FEAT-79 AC-14]` (7) |
| AC-15 : mode direct de la skill autopilot | livré, vérifié par revue | revue (RB2, RB3 de la revue du chantier) |

Écarts par rapport à la spec :
- Mode direct ajouté par amendement en tranche 7 : en session cloud, l'imbrication des sous-agents est coupée et l'autopilot y était inutilisable.
- `atelier agent-settings step-runner` n'est lancé qu'au premier `run` en mode `step-runner`, et jamais en mode direct, et non « une fois par lancement » : pour ne pas annoncer un modèle qui ne sert pas (décision de la tranche 7, sans amendement).
- AC d'EPIC-68 : AC-5 et AC-6 se vérifient sur le lot 4, mené par l'autopilot après la fusion (ce chantier ne peut pas s'éprouver lui-même, ADR 0008). AC-3 d'EPIC-68 (revue de tranche en `light` validée sans question) : `review.md` ne trace pas qui a validé chaque revue de tranche ; voir F4. Le relecteur de tests (FEAT-77/F3) a relu chaque gel des tranches, sauf le regel du 2026-12-14 (RD38).

## 3. Choix techniques
- ADR 0043 : une commande d'étape n'enchaîne jamais la suivante ; seul l'autopilot enchaîne.
- ADR 0046 : l'enchaîneur et ses sous-agents d'étape ne se substituent jamais à l'utilisateur.
- ADR 0048 : une commande d'étape menée dans la session de l'enchaîneur se conduit comme à la main, sans jamais enchaîner.
- Une commande `atelier autopilot --json` plutôt que la lecture directe de `nextCommand` par la skill : les arrêts propres à l'autopilot sont des règles, qui vont dans la CLI (ADR 0026) ; elle réutilise `nextAction`.
- Empreinte : JSON canonique des faits qui changent quand une étape aboutit, encodé en base64url ; vérifiée sur son jeu exact de clés avant toute décision ; illisible, code 2, jamais de repli.
- L'autopilot garde en mémoire l'empreinte, l'identifiant du sous-agent en attente et les comptes rendus, jamais sur le disque (contrairement au cadre d'EPIC-68, qui ne prévoyait aucun état).
- Mode calculé dans le module pur (`stepMode`, seuil 2) et rendu hors de l'empreinte.
- Le « test à revoir » d'`implementer` est une sollicitation de `build` dans les deux modes, pas un arrêt (RB2, revient sur OD21).

## 4. Éléments de code principaux
- `plugins/atelier/lib/autopilot.mjs` : décision pure (`autopilotDecision`), empreinte (`fingerprintOf`, `assertReadableFingerprint`), mode (`stepMode`).
- `plugins/atelier/lib/cli/autopilot.mjs` : lecture de l'état (comme `status --json`, plus les ADR proposés et le `tdd` de la spec), options, sortie JSON.
- `plugins/atelier/skills/autopilot/SKILL.md` : la boucle (étape 2 : CLI ; étape 3 : `step-runner` ; §4 : mode direct ; mémoire ; hook de fin de tour).
- `plugins/atelier/agents/step-runner.md` : mène une skill d'étape, rend ses sollicitations, comptes rendus `Sollicitation :`, `Étape terminée :`, `Arrêt :`.
- `plugins/atelier/agents/test-writer.md` : écrit les tests et vérifie qu'ils échouent pour la bonne raison.
- Section « Fin d'étape » de `skills/{plan,write-tests,build,review}/SKILL.md`, identique dans les quatre.
- `site/agent/autopilot.md` : la page de l'autopilot.

## 5. Pistes écartées
- Les skills d'étape menées dans la session principale avec `/clear` en parade, en mode par défaut : seul l'utilisateur peut lancer `/clear`. Reprises seulement pour le mode direct, quand l'imbrication est coupée.
- L'enchaînement par chaque skill d'étape, ou à la demande par une option : l'utilisateur ne pourrait plus mener une étape seule, et la règle d'arrêt se disperserait (ADR 0043).
- Réserver l'autopilot à un niveau de supervision : les deux axes sont indépendants (ADR 0046).
- Aucun état en mémoire : une étape sans effet serait relancée sans fin.
- Une consigne pour les versions de Claude Code trop anciennes, et un repli sans imbrication : aucun cas réel (ADR 0011).
- En cloud, le refus de l'autopilot, ou la seule documentation du réglage `env` : l'autopilot y serait inutilisable dans l'usage principal ; le réglage est non documenté par Claude Code et impossible en compagnon (ADR 0021).
- Un paramètre qui force l'un des deux modes : aucun cas réel.
- « Arrêt : test à revoir » comme arrêt de la boucle (OD21) : contraire à l'ADR 0046, corrigé par RB2.

## 6. Dette assumée
- Une empreinte mal recopiée mais bien formée est acceptée sans bruit : au pire une étape de plus (RD7).
- Le seuil 2 du mode direct n'est pas éprouvé (observé : 1 en cloud, 3 en local) ; une erreur se verrait par l'`Arrêt :` de `step-runner`.
- Le mode direct n'est éprouvé que dans sa capacité (une skill qui lance un sous-agent, Claude Code 2.1.346), pas de bout en bout : il le sera au lot 4.
- La commande d'étape ne sait qu'elle est menée en mode direct que par la conversation, sans signal de la CLI (ADR 0048).
- La comparaison « étape demandée / étape désignée » est laissée au jugement du modèle ; le doute mène à l'arrêt.
- Un test de réserve de la skill autopilot reste rangé dans `test/agent-settings-docs.test.mjs` (RD24).
- Aucun seuil de contexte n'arrête l'autopilot ; la parade est `/clear` puis `/atelier:autopilot`.
- Pas de contrôle de fin propre aux sous-agents : la revue refait les contrôles de chaque tranche.

## 7. Suites
- F1 : un chantier TEC où `atelier new-tests --json` rend aussi les tests existants modifiés depuis le point de départ, et où `freeze-tests` compare aussi en tranche 1 et pendant une réouverture (RD12).
- F2 : éprouver le mode direct de bout en bout en session cloud, et le seuil 2 de `CLAUDE_CODE_MAX_SUBAGENT_SPAWN_DEPTH`, sur le lot 4 d'EPIC-68.
- F3 : l'acceptation d'un ADR est consignée dans `decisions.md` au nom de `user.name` de git (« ADR 0048 acceptée par Claude », comme 0043 et 0046), qui vaut « Claude » en session cloud, alors qu'elle est réservée à l'utilisateur (ADR 0013) : nommer l'utilisateur, ou signaler l'identité de l'environnement.
- F4 : vérifier AC-3 d'EPIC-68 (revue de tranche en `light` validée sans question) sur un chantier qui trace qui a validé chaque revue, par exemple au lot 4.
- F5 : en mode `step-runner`, comparer aussi l'étape suivante demandée dans une réponse à celle que désigne la CLI, comme en mode direct (ADR 0048), si l'utilisateur veut la même règle dans les deux modes.

## 8. Verdict de revue
Revues de tranche : tranches 1 à 7, chacune validée (tranche 3, tranche 4, tranche 5 et tranche 6 en deux revues). Revue du chantier : quatre revues (la 3 après la montée de version, qui avait rendu obsolète la revue enregistrée), commit revu 0dfaf24.

| Point | Traitement |
|---|---|
| RB1 | corrigé : `write-tests` ne refait plus en prose les contrôles du hook et de `freeze-tests` |
| RB2 | corrigé (08c99cf) : « test à revoir » relayé comme une sollicitation de `build`, option A de l'utilisateur |
| RB3 | corrigé (d644c08) : l'autopilot s'arrête quand la CLI désigne une autre étape que celle demandée (ADR 0048) |
| RD1 | corrigé (bbb3920) |
| RD2 | corrigé (bbb3920) |
| RD3 | corrigé (bbb3920) |
| RD4 | exception acceptée (par l'utilisateur, 2026-12-11) : commits b809085 et 9bdd6bc, amendements d'EPIC-68 |
| RD5 | corrigé |
| RD6 | corrigé |
| RD7 | exception acceptée (par l'utilisateur, 2026-12-13) : empreinte mal recopiée mais bien formée acceptée |
| RD8 | corrigé |
| RD9 | corrigé (af45e4e) |
| RD10 | corrigé |
| RD11 | corrigé |
| RD12 | corrigé (cf16c0a) : limite écrite dans `write-tests` ; contrôle par la CLI en suite F1 |
| RD13 | corrigé |
| RD14 | corrigé |
| RD15 | corrigé |
| RD16 | corrigé |
| RD17 | corrigé |
| RD18 | corrigé |
| RD19 | corrigé |
| RD20 | corrigé |
| RD21 | corrigé |
| RD22 | corrigé (25bd5cb, 07349c0) : imbrication éprouvée en local, reporté de la tranche 5 |
| RD23 | corrigé |
| RD24 | exception acceptée (par l'utilisateur, 2026-12-13) : test laissé dans `agent-settings-docs` |
| RD25 | corrigé |
| RD26 | corrigé |
| RD27 | corrigé |
| RD28 | corrigé |
| RD29 | corrigé (1f7f8a8) |
| RD30 | corrigé |
| RD31 | corrigé (d92d0f8) |
| RD32 | corrigé (d92d0f8) |
| RD33 | corrigé (d92d0f8) |
| RD34 | corrigé (d92d0f8) |
| RD35 | corrigé (03c200e) |
| RD36 | écarté (par l'utilisateur) : entrées validées avec le commit de la tranche |
| RD37 | corrigé (23ca065) |
| RD38 | exception acceptée (par l'utilisateur, 2026-12-14) : regel des tests sans `test-reviewer`, plugin installé (0.30.0) antérieur à la garde de FEAT-109 ; tests relus par la revue du chantier |
| RD39 | corrigé : ADR 0048 proposé puis accepté |
| RD40 | corrigé |
| RD41 | exception acceptée (par l'utilisateur, 2026-12-14) : ADR 0048 commité avec d'autres documents, numéro réservé par le push |
| RD42 | corrigé (1c41936) |
| RD43 | corrigé (41dac8b) |

- Verdict : accepté
- Validé par : Opack
- Date : 2026-12-14
