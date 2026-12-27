# Bilan : FIX-116 /atelier:new crée toujours la branche du chantier, sauf demande explicite de rester

## 1. Résumé
`/atelier:new` crée la branche du chantier et bascule dessus d'où qu'on parte, sans demander s'il faut rester sur la branche courante. Il annonce le nom et le point de départ, et ne garde la branche courante que sur demande explicite, jamais la branche par défaut ni une HEAD détachée.
Dans une session qui restreint le push, il demande une seule fois l'accord de pousser cette branche, sauf s'il est donné d'avance dans la demande ou le `CLAUDE.md` du projet.

**Changement de comportement par défaut** : la question « rester ou créer une branche » a disparu. Pour garder la branche courante, le demander (« reste sur cette branche »). Aucun format lu par atelier ne change.

**Cause réelle** : la cause probable de la spec est confirmée. La question était une consigne écrite de la skill (§3, étape 3), dont seule la branche par défaut était dispensée.

**Même schéma ailleurs** : `/atelier:init` et le message de `atelier conventions branch` décrivaient encore l'ancien comportement (corrigés). `/atelier:use` et `/atelier:move` poussent aussi une branche qui peut différer de celle de la session, sans parler d'accord (F3).

## 2. Livré vs spécifié
| Critère | Statut | Test |
|---|---|---|
| AC-1 : branche créée depuis `base.ref`, sans question | tenu | essais manuels (quatre), `review.md` |
| AC-2 : branche courante gardée sur demande explicite | tenu | essai manuel ; cas particuliers par revue |
| AC-3 : branche par défaut ou HEAD détachée jamais gardée | tenu | revue |
| AC-4 : nom demandé sans convention de branche | tenu | revue |
| AC-5 : création depuis une HEAD détachée | tenu | essai manuel |
| AC-6 : accord de push demandé une fois par session | tenu à la lecture, jamais essayé | revue (F1) |
| AC-7 : nom et point de départ annoncés avant la création | tenu après RD4 | trois essais manuels |
| AC-8 : message d'erreur de `conventions branch` | tenu | revue ; `conventions.test.mjs` reste vert |
| AC-9 : site à jour | tenu | revue et `npm run build` dans `site/` |
| AC-10 : arrêt si la création échoue | tenu | revue |

Écarts : `skills/init`, `skills/sign` et le `CLAUDE.md` d'atelier ont aussi changé, hors de la liste de la spec (`decisions.md`). La ligne du `CLAUDE.md` a été ajoutée après la revue 2, sur demande de l'utilisateur ; c'est un chemin libre, qui ne périme pas la revue.

## 3. Choix techniques
- Aucun réglage : un seul comportement, et une demande explicite pour en sortir.
- « Garder la branche courante » dans la skill, jamais « rester », qui est une valeur de `switch_after_new` (FEAT-69).
- La restriction de push se lit dans les consignes de la session, sans détection ni push d'essai.
- Aucun test ajouté : un test sur la formulation d'une skill ne protégerait aucun comportement (ADR 0058).
- Le `CLAUDE.md` d'atelier autorise d'avance à pousser la branche d'un chantier, sauf `main`, push forcé et suppression d'une branche distante.

## 4. Éléments de code principaux
- `plugins/atelier/skills/new/SKILL.md` : §3, étape 3 (créer ou garder) et étape 6 (nom, annonce, création, échec) ; §7, « Push restreint ».
- `plugins/atelier/lib/cli/conventions.mjs` : message d'erreur sans convention de branche.
- `site/projet/installation.md` : accord de push en session cloud, et comment le donner d'avance.
- `site/cycle/intention.md`, `site/reference/commandes.md`, `site/reference/configuration.md` : comportement décrit.

## 5. Pistes écartées
- Une clé `newBranch` de `.claude/atelier.json` ou une option du plugin : un réglage à maintenir pour une réponse qui ne change jamais.
- Un cas particulier pour l'EPIC sans branche d'intégration en compagnon : plus coûteux que la branche locale inutile qu'il éviterait.
- Un contrôle préalable à la création de la branche : git signale lui-même l'échec.

## 6. Dette assumée
- Les consignes d'une skill sont suivies par un modèle : leur respect se constate à l'usage, aucun test ne le garantit.
- Un EPIC sans branche d'intégration, en compagnon, crée une branche locale inutile, sauf demande de garder la branche courante.

## 7. Suites
- F1 : après la fusion, ouvrir un vrai chantier en session cloud et y vérifier AC-1 et AC-6 : dans atelier, que la ligne du `CLAUDE.md` est acceptée comme accord ; dans un projet sans cette ligne, que l'accord est demandé une seule fois.
- F2 : décider si `/atelier:init` propose d'ajouter au `CLAUDE.md` du projet l'autorisation de pousser la branche d'un chantier.
- F3 : décider si `/atelier:use` et `/atelier:move` demandent l'accord de push dans une session qui le restreint, comme `/atelier:new`.

## 8. Verdict de revue
Deux revues du chantier (2026-12-27) : aucun point bloquant ; quatre points à discuter à la première, aucun à la seconde.

| Point | Traitement |
|---|---|
| RD1. `/atelier:init` disait qu'atelier ne crée aucune branche sans convention | corrigé (e41b5d9) |
| RD2. Ordre des étapes dans le déroulé du site | corrigé (e41b5d9) |
| RD3. Accord de push absent du rappel de `/atelier:sign` | corrigé (e41b5d9) |
| RD4. Branche créée sans annonce dans un essai | corrigé (e41b5d9), rejoué trois fois |

- Verdict : accepté
- Validé par : Opack
- Date : 2026-12-27
