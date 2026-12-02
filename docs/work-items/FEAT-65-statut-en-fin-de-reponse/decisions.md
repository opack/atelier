# FEAT-65 Décisions

## 2026-12-03 — Essai d'un pied fixe avant signature
- Contexte : un mod jetable (hors dépôt) ajoutait un texte fixe en fin de réponse finale par un hook `turn.step` : séparateur `---` précédé d'une ligne vide, puis le bandeau fictif sous deux formes, (a) deux lignes séparées par deux espaces et un saut de ligne, (b) deux lignes séparées par une ligne vide. Le texte rejoignait le dernier bloc de texte : les morceaux `engine` qui suivent le dernier texte étaient retenus et transmis après lui.
- Constat : dans Orca, le pied s'affiche à la fin de la réponse finale et le Markdown est rendu (`---` devient une ligne horizontale). Dans le CLI, le pied s'affiche aussi, mais `---` reste en texte brut.
- Décision : forme (a), qui fait des deux lignes un bloc de pied de page ; ajout au dernier bloc de texte. Les tons du bandeau passent en Markdown (gras pour `strong` et `warning`, italique pour `dim`), à la demande de Didier, pour distinguer le pied du reste de la réponse.
- Second essai, forme (a) avec ces tons en Markdown : gras et italique rendus dans Orca et dans le CLI.
- Écarté : forme (b), deux lignes trop séparées ; un bloc de texte à part, que l'essai n'a pas eu besoin d'éprouver.
- Non éprouvé : claude.ai/code et l'app desktop ; Didier s'attend à un rendu proche de celui d'Orca.
