# Bilan : FIX-163 Le compte de mots des documents compte la ponctuation isolée

<!-- Écrit à la clôture. Se comprend seul, sans porter le détail : une information n'est écrite qu'à un endroit, le bilan y renvoie en une ligne qui dit de quoi il s'agit et ce qui a été décidé.
Pour un FIX : sections 1, 2, 4, 6 et 7 suffisent, plus la cause réelle. -->

## 1. Résumé
`countWords` ne compte plus la ponctuation isolée (barres de tableau, tirets, `##`) : un mot contient au moins une lettre ou un chiffre. Les seuils d'avertissement d'`atelier commit-docs` ont été mesurés de nouveau avec ce compte, et la limite des ADR, gardée à 1 500 mots, en hérite. Un document est désormais jugé sur son texte, plus sur sa mise en forme.

Cause réelle : celle de la spec (§3), confirmée. `countWords` découpait le texte aux espaces et n'écartait que les éléments vides.

Même schéma ailleurs : aucun autre compte de mots dans le code du plugin. Le décompte des skills et des agents (EPIC-131, AC-6) se fait par `wc -w`, hors périmètre (spec §6).

## 2. Livré vs spécifié
| Critère | Statut | Test |
|---|---|---|
| AC-1 | livré | `commit-docs-length.test.mjs`, trois tests `[FIX-163 AC-1]` |
| AC-2 | livré | `commit-docs-length.test.mjs`, un test `[FIX-163 AC-2]` |
| AC-3 | livré | `adr-form.test.mjs`, un test `[FIX-163 AC-3]` |
| AC-4 | livré | par revue : mesure relancée, identique à `WORD_LIMITS` |
| AC-5 | livré | par revue : page conforme au code et `npm run build` réussi ; la CI le rejouera sur la PR |

Aucun écart par rapport à la spec. L'avertissement de longueur reçu sur `plan.md` (512 mots pour 500) venait de l'ancien compte : il fait 426 mots pour un seuil de 450.

## 3. Choix techniques
- Seuils mesurés sur le même commit que FEAT-145, pour que seul le compteur change (spec §4 ; mesure : decisions.md, 2027-01-02).

## 4. Éléments de code principaux
- `plugins/atelier/lib/document-length.mjs` : `countWords` (définition d'un mot) et `WORD_LIMITS` (seuils).
- `site/reference/commandes.md`, « Longueur des documents » : la définition et les seuils publiés.

## 5. Dette assumée
- Les documents surtout en prose sont avertis plus tôt qu'avant : voulu (spec §4).
- Aucun test ne vérifie que le tableau du site suit `WORD_LIMITS` : la revue les a comparés.

## 6. Suites
Aucune.

## 7. Verdict de revue
Points et traitements : `review.md` (une revue, aucun point).

- Verdict : accepté
- Validé par : Opack
- Date : 2027-01-02
