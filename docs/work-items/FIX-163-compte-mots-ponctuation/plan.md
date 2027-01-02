# Plan : FIX-163 Le compte de mots des documents compte la ponctuation isolée

## Approche
- Dans `countWords`, `.filter(Boolean)` devient un filtre qui garde les éléments contenant une lettre ou un chiffre (`/[\p{L}\p{N}]/u`). `lengthWarnings` et `checkAdrForm` en héritent sans changer ; ni module, ni option, ni fonction en plus.
- Une fois le compteur corrigé, la commande de mesure de FEAT-145 est relancée telle quelle et ses valeurs vont dans `WORD_LIMITS`.

## Fichiers et couches touchés
- `plugins/atelier/lib/document-length.mjs` : `countWords`, `WORD_LIMITS` et leurs commentaires (définition d'un mot ; renvoi au `decisions.md` de FIX-163 pour la mesure).
- `plugins/atelier/test/commit-docs-length.test.mjs` : AC-1 (test direct de `countWords`) et AC-2.
- `plugins/atelier/test/adr-form.test.mjs` : AC-3.
- `site/reference/commandes.md`, « Longueur des documents » : les cinq seuils et la définition d'un mot.
- `decisions.md` du chantier : la mesure (commit, médianes, seuils), avec un renvoi à la commande de FEAT-145.

Inchangés : `lib/adr.mjs`, `lib/cli/commit-docs.mjs`, les templates, les mentions « 1 500 mots » du site et `site/reference/mises-a-jour.md` (aucun format lu ne change).

## Tranches

### 1. Compte des mots sans la ponctuation isolée, seuils et site

| Champ | Valeur | Détail |
|---|---|---|
| AC couverts | AC-1, AC-2, AC-3, AC-4, AC-5 | AC-4 et AC-5 vérifiés par revue, et par la CI pour le build du site |
| TDD | oui | |
| Supervision | light | Changement réduit, aucune zone critique, résultats exacts en test ; `full` n'était que le défaut |

Une seule tranche : sans les seuils, le compteur relâcherait les avertissements ; sans le site, son tableau serait faux.

Ordre : `countWords`, mesure, `WORD_LIMITS` et son commentaire, entrée de `decisions.md`, site.

Consignes pour les tests :
- AC-1 : l'exemple de la spec §2 (4 attendu, 12 aujourd'hui), « é », « ß », « 日 » et un nombre seul ; `l'arrondi`, `docs/adr/0070.md` et `a|b` valent un mot chacun ; un document de seule ponctuation vaut 0.
- AC-2 : pour les cinq documents, `WORD_LIMITS[name]` mots et de la ponctuation isolée n'avertissent pas ; avec un mot de plus, l'avertissement donne `WORD_LIMITS[name] + 1`.
- AC-3 : viser la borne exacte, 1 500 mots acceptés malgré la ponctuation et 1 501 refusés.
- Ne jamais calculer l'attendu avec `countWords`, ni figer une valeur de `WORD_LIMITS`.
- Une moitié de test déjà verte avant la correction (« un mot de plus », « toujours refusé ») va dans le même test que la moitié rouge.
- Ne pas commencer un texte par `---` (lu comme un en-tête) ni écrire une ligne `## |` dans un ADR (lue comme un titre).

## Preuves ponctuelles
Aucune.

## Risques et points d'attention
- Mesure faite avec l'ancien compteur : la lancer après la correction ; le relecteur la relance (AC-4).
- Commit de mesure absent d'un clone superficiel : le récupérer avant ; aucun test n'en dépend.
- Site et `WORD_LIMITS` qui divergent : comparer les cinq valeurs en revue.
- Plugin actif de `main` (ADR 0008) : `commit-docs` suit l'ancien compte pendant le chantier ; éprouver la branche par `node plugins/atelier/bin/atelier`.
