# Bilan : FEAT-149 Accord de push proposé par /atelier:init, respecté par /atelier:use et /atelier:move

## 1. Résumé
La section « Process (atelier) » du `CLAUDE.md` porte désormais une autorisation permanente de pousser la branche d'un chantier. `/atelier:init` la propose et ne l'écrit qu'après accord : dans une session cloud qui restreint le push, l'accord n'est alors plus redemandé à chaque chantier.
Sans cette autorisation, `/atelier:use`, `/atelier:move` et `/atelier:plan` demandent l'accord avant de pousser une autre branche que celle de la session, comme `/atelier:new`.

**À faire dans un projet déjà installé** : relancer `/atelier:init` pour recevoir la ligne. D'ici là, rien n'est cassé, mais `atelier check-process` la signale absente.

## 2. Livré vs spécifié
| Critère | Statut | Test |
|---|---|---|
| AC-1 : autorisation rendue mot pour mot, en français et en anglais | tenu | `atelier template process` lancé, revue |
| AC-2 : seule cette ligne signalée sur l'ancienne section | tenu | `atelier check-process` lancé sur un projet jetable |
| AC-3 : `CLAUDE.md` du dépôt complet, autorisation unique | tenu | `atelier check-process` lancé, revue |
| AC-4 : `/atelier:init` demande l'accord avant d'écrire | tenu à la lecture, jamais essayé | revue (F1) |
| AC-5 : accord demandé avant le push, avertissement en cas de refus | tenu après RD3 ; `/atelier:use`, `/atelier:plan` et le mode compagnon à la lecture seulement | revue ; essais 1 et 2 de `/atelier:move`, `review.md` |
| AC-6 : aucune question avec l'autorisation | tenu | essai 3 de `/atelier:move`, `review.md` |
| AC-7 : rien ne change sans restriction de push | tenu | revue |
| AC-8 : site à jour | tenu | revue et `npm run build` dans `site/` |

Écarts :
- La spec demande un renvoi à la règle de `/atelier:new`, sans la recopier. `/atelier:use` et `/atelier:move` répètent la conséquence d'un refus : à l'essai, le renvoi seul ne suffisait pas (RD3).
- `/atelier:init` demande un accord propre à l'autorisation aussi quand il complète ou remplace une section existante (`decisions.md`).

## 3. Choix techniques
- L'autorisation vit dans la section Process, que toute session lit et que `/atelier:init` et `atelier check-process` savent déjà apporter et vérifier : aucun code modifié.
- Le mode compagnon en est exclu : la branche du projet y appartient à un dépôt tiers.
- Aucun test ajouté : un test sur la présence d'une formulation ne protégerait aucun comportement (ADR 0058) ; la parité des templates et la détection d'une ligne absente sont déjà testées.

## 4. Éléments de code principaux
- `plugins/atelier/templates/process.md` et `templates/en/process.md` : l'autorisation.
- `plugins/atelier/skills/init/SKILL.md` (§1 et §3) : accord demandé avant l'écriture, ligne refusée non remise.
- `plugins/atelier/skills/use/SKILL.md` (§3), `skills/move/SKILL.md` (§4), `skills/plan/SKILL.md` (étape 7) : accord avant le push.
- `site/projet/installation.md`, `site/reference/commandes.md` : comportement décrit.

## 5. Pistes écartées
- Une clé de `.claude/atelier.json` ou une option du plugin : la restriction vient des consignes de la session, que seul un accord écrit lève.
- Les règles `permissions` de `.claude/settings.json` : ce n'est pas l'outil qui refuse le push.
- La phrase d'exemple du site (« Accord donné pour pousser… ») : elle donnerait deux formulations de la même permission.

## 6. Dette assumée
- Un refus dans `/atelier:init` n'est pas mémorisé : `atelier check-process` signale la ligne absente et chaque relance la repropose.
- Les consignes d'une skill sont suivies par un modèle : leur respect se constate à l'usage, aucun test ne le garantit.

## 7. Suites
- F1 : après la fusion, relancer `/atelier:init` dans un projet déjà installé et y vérifier que l'autorisation est montrée et son accord demandé avant l'écriture (AC-4).
- F2 : `atelier status` propose encore `/atelier:plan` quand un chantier mené sans plan a une revue à jour ; décider s'il doit alors proposer `/atelier:close`.
- F3 : à la réalisation de FEAT-144, qui ajoute une seconde autorisation à la section Process, nommer celle de la branche du chantier dans `/atelier:move` (§4) et `/atelier:init` (§3), et amender son AC-5 en conséquence.

## 8. Verdict de revue
Deux revues du chantier (2026-12-27) : aucun point bloquant ; trois points à discuter à la première, aucun à la seconde.

| Point | Traitement |
|---|---|
| RD1. Conséquence d'un refus inexacte en compagnon sur le site | corrigé (1107136) |
| RD2. `/atelier:plan` ne couvrait que l'échec du push, pas le refus | corrigé (1107136) |
| RD3. Avertissement absent après un refus dans `/atelier:move` | corrigé (1107136), essai rejoué |

- Verdict : accepté
- Validé par : Opack
- Date : 2026-12-27
