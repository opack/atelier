# Décisions : FEAT-145 Documents de chantier courts

<!-- Une entrée par décision, au moment où elle est prise. Court et brut : c'est un journal.
Une décision qui s'impose aux chantiers suivants (portée projet) devient un ADR proposé, créé au moment de la décision (pas à la clôture) par la recette de `/atelier:plan` §5 étape 4 (`atelier adr new <slug> '<titre>'`, qui réserve le numéro) ; l'entrée porte la ligne `- Portée : projet, ADR NNNN`, et l'utilisateur l'accepte ou le rejette par `/atelier:adr NNNN` avant la clôture.
Une entrée écrite par l'IA sans accord de l'utilisateur, à tout niveau de supervision, porte `(Claude)` après la date : `## AAAA-MM-JJ (Claude) : …` ; une entrée sans ce marqueur porte un accord humain.

## AAAA-MM-JJ : décision en une phrase
- Contexte : ce qui a posé la question
- Écarté : option, parce que raison
- Conséquence : ce que ça implique pour la suite
- Portée : projet, ADR NNNN (seulement si la décision s'impose aux chantiers suivants)
-->

## 2026-12-27 : quatre tranches, le bilan et la clôture à part
- Contexte : le planner proposait trois tranches, dont une de plus de 25 fichiers.
- Écarté : trois tranches, parce que `close` touche au verdict de l'utilisateur et mérite sa propre revue, surtout en `light`.
- Conséquence : seule la tranche 1 est en TDD ; les trois autres sont du texte, vérifié par revue.

## 2026-12-27 : à la relance d'une clôture, « Rien à commiter » n'arrête pas la skill
- Contexte : `commit-docs` sort en erreur sans rien mesurer quand aucun document nommé n'a changé.
- Écarté : faire mesurer la CLI aussi dans ce cas, parce que ce serait du code pour un cas rare (session coupée entre le commit et la lecture des avertissements).
- Conséquence : `close` poursuit ; les dépassements ont été traités au passage précédent.

## 2026-12-27 : une information n'est écrite qu'à un endroit, un renvoi se comprend seul
- Contexte : question ouverte de la spec (§4), posée par le cadre d'EPIC-131.
- Écarté : laisser la règle dans les seuls templates, parce qu'un chantier suivant pourrait la défaire sans en connaître la raison.
- Conséquence : les seuils restent hors de l'ADR, ce sont des choix d'implémentation. La relecture a précisé les formats imposés (AD1), l'endroit des écarts au plan, des amendements et des autres relectures (AD2), et la portée entre EPIC et enfants (AD3).
- Portée : projet, ADR 0070

## 2026-12-27 : la médiane d'un nombre pair de documents est la moyenne des deux valeurs centrales
- Contexte : la spec (§2) ne le précise pas, et l'arrondi à la cinquantaine peut en dépendre.
- Écarté : prendre l'une des deux valeurs, parce que le choix serait arbitraire.
- Conséquence : la commande de mesure, consignée en tranche 1, suit cette règle.

## 2026-12-27 : ADR 0070 acceptée par Opack

## 2026-12-27 (Claude) : seuils mesurés sur `main`, arrondis à la cinquantaine la plus proche
- Contexte : AC-6 ; mesure faite avec `countWords` sur le commit `fe03b95c491fc6da3814dee7c563a8bb59e754e4`.
- Écarté : l'arrondi inférieur ou supérieur, parce que le tableau indicatif de la spec (§2) suit déjà l'arrondi au plus proche.
- Conséquence : `decisions.md` passe à 1 000 mots et `review.md` à 800, contre 1 050 et 850 au tableau indicatif ; la mesure fait foi (spec §2).

| Document | Mesurés | Médiane | Moins 30 % | Seuil |
|---|---|---|---|---|
| `spec.md` | 102 | 1 899,5 | 1 329,65 | 1 350 |
| `plan.md` | 68 | 730,5 | 511,35 | 500 |
| `decisions.md` | 96 | 1 394,5 | 976,15 | 1 000 |
| `review.md` | 94 | 1 177 | 823,9 | 800 |
| `report.md` | 100 | 1 121 | 784,7 | 800 |

Commande, depuis la racine :

```bash
node --input-type=module -e '
import { execFileSync } from "node:child_process"
import { FIXED_NAMES, parseFrontMatter } from "./plugins/atelier/lib/common.mjs"
import { countWords } from "./plugins/atelier/lib/document-length.mjs"
import { CLOSED_STATUSES } from "./plugins/atelier/lib/relations.mjs"
const commit = "fe03b95c491fc6da3814dee7c563a8bb59e754e4"
const git = (...args) => execFileSync("git", args, { encoding: "utf8", maxBuffer: 1 << 26 })
const files = new Set(git("ls-tree", "-r", "-z", "--name-only", commit, "--", FIXED_NAMES.workItemsDir).split("\0"))
const read = (path) => git("show", `${commit}:${path}`)
const closed = [...files].filter((path) => path.split("/").length === 4 && path.endsWith(`/${FIXED_NAMES.spec}`))
  .map((path) => ({ directory: path.slice(0, path.lastIndexOf("/")), data: parseFrontMatter(read(path)).data }))
  .filter(({ data }) => CLOSED_STATUSES.includes(data.status))
for (const name of [FIXED_NAMES.spec, FIXED_NAMES.plan, FIXED_NAMES.decisions, FIXED_NAMES.review, FIXED_NAMES.report]) {
  const counts = closed.filter(({ directory, data }) => files.has(`${directory}/${name}`) && !(name === FIXED_NAMES.plan && data.type === "EPIC"))
    .map(({ directory }) => countWords(read(`${directory}/${name}`))).sort((a, b) => a - b)
  const median = (counts[Math.floor((counts.length - 1) / 2)] + counts[Math.ceil((counts.length - 1) / 2)]) / 2
  console.log(name, "documents", counts.length, "médiane", median, "70 %", median * 7 / 10, "seuil", Math.round(median * 7 / 500) * 50)
}
'
```

## 2026-12-27 (Claude) : sans spec sur le disque, les documents sont mesurés quand même
- Contexte : la spec ne dit rien du cas où `spec.md` est supprimé ; le type et le statut du chantier sont alors inconnus.
- Écarté : ne rien mesurer, parce qu'un avertissement de trop ne coûte rien.
- Conséquence : le chantier n'est tenu ni pour clos ni pour un EPIC.

## 2026-12-27 (Claude) : vérification de surapprentissage de la tranche 1
- OD1 : corrigé (le test « est un EPIC » recopiait `isEpicHeader` de `lib/integration.mjs`, désormais importée).

## 2026-12-27 (Claude) : le bilan et `close` allégés, choix de la tranche 2
- Contexte : AC-5, AC-7, AC-8 ; `close/SKILL.md` répétait le template du bilan.
- Écarté : garder le format des suites et la définition de la dette dans les deux, à cause des mots des skills (EPIC-131) ; écrire « pas de section de revue » sans revue, parce que le verdict vit dans cette section.
- Conséquence : la skill renvoie au template ; sans revue, la section « Verdict de revue » ne garde que ses trois lignes. Un `review.md` non commité part avec le bilan avant le verdict, au lieu de faire refuser `close-check`, qui contrôle toujours ses points.

| Information | Document | Consigne modifiée |
|---|---|---|
| Points de revue et traitements | `review.md` | template du bilan §7, `close` §2 |
| Point reporté | suite `Fn` du bilan | template §7, `close` §2 |
| Choix, options écartées | `decisions.md`, ADR | template §3 (« Pistes écartées » supprimée), `close` §2 |
| Écarts d'un EPIC | `decisions.md` | `close` §2 |

Mots des skills et des agents avant la tranche 2 : 57 161 (AC-6 d'EPIC-131).

## 2026-12-27 (Claude) : autres consignes, choix de la tranche 3
- Contexte : AC-5, relevé des consignes qui font écrire une information deux fois ou citer un identifiant nu.
- Écarté : répéter dans la partie `minimal` de `review` la règle du motif court, déjà au §3, à cause des mots des skills (EPIC-131).
- Conséquence : 57 227 mots de skills et d'agents, contre 57 184 avant la tranche. Agents inchangés : aucun n'écrit de document de chantier.

| Information | Document | Consigne modifiée |
|---|---|---|
| Approche retenue | `plan.md` | templates `plan` et `plan-epic`, `plan` §5 |
| Options écartées, raisons | `decisions.md` | mêmes consignes |
| Point de relecture cité | spec ou `decisions.md` | `sign` §2, `adr` §3, `amend` §1, `build` §2, templates de spec et `decisions` |
| Motif d'un traitement | `review.md` | template `review`, `review` §3 |
| Détail d'une décision de portée projet | l'ADR | template `decisions`, `plan` §5 |

## 2026-12-27 : la liste des fichiers touchés va au plan, pour tous les types
- Contexte : RD7 puis RD8, les templates de spec et de plan demandaient tous deux les fichiers touchés.
- Écarté : le faire pour les FEAT seulement, premier choix de RD7, parce que FEAT-147 donne un plan à tous les types ; garder les deux listes, qui divergent dès que le plan change.
- Conséquence : une spec ne cite un fichier que s'il borne le périmètre. Jusqu'à la livraison de FEAT-147, un FIX ou un TEC mené sans plan n'a pas cette liste.

## 2026-12-27 (Claude) : trois pages du site hors du plan
- Contexte : `cycle/amendement.md`, `agent/revue.md` et `reference/nomenclature.md` (RD9) disaient qu'un identifiant nu suffit dans un document.
- Écarté : les laisser, parce que l'AC-9 vise toute page rendue fausse.
- Conséquence : `plan.md` à jour. « Fondations > Trace » porte seule la répartition ; elle ne dit pas encore que tout type a un plan, ce que livrera FEAT-147.
