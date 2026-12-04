# Bilan : FEAT-65 Statut du chantier en fin de réponse

## 1. Résumé
Une option du plugin, `status_footer` (booléen, désactivée par défaut), ajoute à la fin de chaque réponse finale du fil principal un pied qui reprend le bandeau d'état : séparateur, ligne d'état, prochaine étape. Elle vise les clients qui ne dessinent pas le bandeau (Orca, sessions cloud). Le texte du pied est composé par la CLI (`atelier status --band`, champ `footer`), le mod le recopie tel quel par un hook `turn.step`. Livré en trois tranches, éprouvé dans Orca et le CLI avec Claude Code 2.1.334, version 0.19.0.

## 2. Livré vs spécifié
| Critère | Statut | Test |
|---|---|---|
| AC-1 | Livré | `band.test.mjs` : « rend un séparateur, la ligne d’état puis la prochaine étape en bloc, chaque ton en Markdown », « met les avertissements en gras, comme les segments forts », « atelier status --band donne les lignes et le pied du chantier de la branche » |
| AC-2 | Livré | `band.test.mjs` : « sans chantier actif, reprend « aucun chantier actif » et la prochaine étape », « atelier status --band sans chantier actif donne le pied « aucun chantier actif » » |
| AC-3 | Livré | `band.test.mjs` : « ne rend aucun pied sans atelier, y compris par la CLI » |
| AC-4 | Livré | `band-mod-footer.test.mjs` : quatre tests (un et deux blocs de texte, `engine` après une réflexion, pied lu au `stop`) |
| AC-5 | Livré | `band-mod-footer.test.mjs` : « laisse passer une réponse terminée par un autre motif que end_turn » |
| AC-6 | Livré | `band-mod-footer.test.mjs` : « laisse passer la réponse finale d’un sous-agent » |
| AC-7 | Livré | `band-mod-footer.test.mjs` : « laisse passer une réponse finale sans bloc de texte » |
| AC-8 | Livré | `band-mod-footer.test.mjs` : « n’enregistre aucun hook turn.step sans l’option ou l’option désactivée… » ; constaté aussi pendant l'essai |
| AC-9 | Livré | `band-mod-footer.test.mjs` : « laisse passer la réponse finale sans pied valide dans l’état… » |
| AC-10 | Livré | `band-mod-footer.test.mjs` : « lit le pied dans l’état au morceau stop, sans lancer de commande » |
| AC-11 | Livré | `band-mod-footer.test.mjs` : « transmet la réponse finale inchangée et complète si la lecture de l’état échoue » |
| AC-12 | Livré | `band-mod-footer.test.mjs` : « le manifeste déclare l’option status_footer… » ; documentation (`configuration.md`, `limites.md`) vérifiée par la revue |
| AC-13 | Livré, hors test | Essai consigné dans `decisions.md` (« Tranche 3 : essai réel ») : pied rendu dans Orca (ligne horizontale, gras, italique) et dans le CLI (`---` brut), absent des étapes intermédiaires |
| AC-14 | Livré, hors test | Même essai : 5 tours dans Orca et le terminal, aucun pied écrit par le modèle, aucun enchaînement spontané |
| AC-15 | Livré | `band-mod-footer.test.mjs` : flux terminé sans `stop`, flux qui lève une erreur |

Écarts :
- Les tests du hook sont dans `band-mod-footer.test.mjs` et non `band-mod.test.mjs` (spec §3) : scission à 400 lignes, prévue au plan.
- Les réponses des sous-agents passent sans aucune retenue (la spec dit « dans toute réponse ») : sans effet sur ce qu'on voit, décision du plan.
- Le rendu sur claude.ai/code et dans l'app desktop n'est pas éprouvé (annoncé par AC-13).

## 3. Choix techniques
- Le texte du pied est composé par la CLI (`bandFooter`, fonction pure), le mod ne fait que le recopier : ADR 0002 tenu, sauf le séparateur ` · ` écrit aussi dans le mod (écart accepté, pour garder le grisé du bandeau).
- `atelier status --band` rend `{ lines, footer }` au lieu d'un tableau ; l'ancien format rangé dans l'état est rejeté sans repli (ADR 0011).
- Hook `turn.step` enregistré seulement si `options.status_footer === true` ; option désactivée, aucune réponse ne passe par le code du pied.
- Insertion dans le dernier bloc de texte : les morceaux `engine` qui suivent immédiatement un texte sont retenus jusqu'au morceau suivant, et le pied s'insère avant eux au `stop` d'une réponse `end_turn`.
- Boucle manuelle sur `stream.next()` : aucun `try` autour d'un `yield`, morceaux retenus relâchés avant de relancer une erreur du flux, `finally` qui referme le flux d'en dessous (OD3), résultat du flux rendu (OD4).
- Option globale, sans détection du bandeau affiché : doublon accepté dans le CLI.

## 4. Éléments de code principaux
- `plugins/atelier/hooks/band.mjs` : `footerStep` (hook `turn.step`), `readFooter` (lecture protégée de l'état), `register(on, options)`.
- `plugins/atelier/lib/band.mjs` : `bandFooter(lines)`, rendu Markdown des segments.
- `plugins/atelier/lib/cli/next-step.mjs` : sortie `{ lines, footer }` de `atelier status --band`.
- `plugins/atelier/types/index.d.ts` : contrat d'état `atelier.band: { lines; footer }`.
- `plugins/atelier/.claude-plugin/plugin.json` : option `userConfig.status_footer`.
- `plugins/atelier/test/helpers-mod.mjs` : moteur simulé du mod, partagé par `band-mod.test.mjs` et `band-mod-footer.test.mjs`.
- `site/reference/configuration.md` (section « Statut en fin de réponse ») et `limites.md` (« Le pied de réponse »).

## 5. Pistes écartées
- Texte rendu par `turn.complete` (non enregistré dans l'historique) : Orca ne l'affiche pas, le CLI le montre sur une ligne sans Markdown.
- Valeur `auto` (pied seulement sans bandeau) : le signal `ui.render` n'est pas fiable dans Orca.
- Pied en deux lignes séparées par une ligne vide : trop espacé.
- `for await` ou `stream[Symbol.asyncIterator]()` par précaution : sans besoin constaté (ADR 0011).
- Un second moteur simulé à côté de l'ancien : duplication évitée en rouvrant les tests pour déplacer le moteur.

## 6. Dette assumée
- Le pied est enregistré dans l'historique et relu par le modèle (environ 300 caractères par réponse finale).
- Deux pieds dans le même tour quand le contrôle de fin de tour relance la réponse.
- Doublon avec le bandeau dans le CLI et l'app desktop en session locale.
- Aucun échappement Markdown dans les segments.
- Cas texte, réflexion, puis `end_turn` : pied rattaché à un bloc de texte déjà fermé, effet inconnu, non rencontré pendant l'essai.
- Tests trop faibles signalés, non renforcés : OD2 (segment vide ou bordé d'espaces), OD7 (arrêt par `return()`, résultat du hook confondu avec celui du flux par le moteur simulé, retenue chez un sous-agent).
- RD2 : deux cas FEAT-65 ajoutés dans un test de FEAT-44 (exception acceptée).

## 7. Suites
- F1 : faire valoir `test/**` et `tests/**` à toute profondeur (ou rendre `testPaths` additif), puis retirer la copie des valeurs par défaut de `.claude/atelier.json` (RD7).
- F2 : `atelier checks` et le hook de fin coupent `npm test` sous Windows (`spawnSync … ETIMEDOUT`, suite d'environ 250 s) : allonger ou rendre réglable le délai.
- F3 : éprouver le rendu du pied sur claude.ai/code et dans l'app desktop.

## 8. Verdict de revue
Revues : tranche 1 (2 revues), tranche 2 (2 revues), tranche 3 (4 revues), chantier (1 revue, aucun point). Commit revu : 19221dc.

| Point | Traitement |
|---|---|
| RD1. La doc de `atelier status --band` décrit encore un tableau | corrigé (9716bd7), reporté de la tranche 3 |
| RD2. Deux cas FEAT-65 ajoutés dans un test de FEAT-44 | exception acceptée (Opack) : cas justes, rouvrir les tests figés pour une étiquette n'apporte rien |
| RD3. Garde inutile dans `bandFooter` | corrigé (c5477b9) |
| RD4. Description de l'option trompeuse dans le manifeste | corrigé (ced9edc) |
| RD5. L'en-tête de `band.mjs` ne mentionne pas le pied | corrigé (ced9edc) |
| RD6. Deux suppositions sur le moteur réel absentes de l'essai | corrigé (ba11b85), vérifiées pendant l'essai |
| RD7. `testPaths` recopie les valeurs par défaut d'atelier | reporté : suite F1 |
| RD8. L'extrait `pluginConfigs` ne vaut pas pour les cas visés | corrigé (93f2914) |
| RD9. L'essai consigné omet trois vérifications | corrigé (c87d44b) |
| RD10. « La ligne d'état en gras » est inexact | corrigé (93f2914) |
| RD11. Deux effets visibles du pied non documentés | corrigé (93f2914) |
| RD12. Recopier l'extrait peut écraser les options existantes | corrigé (52c1c3f) |
| RD13. La phrase de RD12 mélange deux cas | corrigé (1d60a24) |

Points de surapprentissage : OD1 corrigé ; OD2 écarté (test trop faible signalé) ; OD3, OD4 corrigés ; OD5 vérifié pendant l'essai (booléen reçu) ; OD6 accepté ; OD7 écarté (tests trop faibles signalés).

- Verdict : accepté
- Validé par : Opack
- Date : 2026-12-04
