# Projet prêt pour l’IA

Pour qu’un agent et atelier l’exploitent, un projet doit contenir quelques éléments : un `CLAUDE.md` court, des règles rangées par portée, une mémoire d’entretien léger et des décisions d’architecture consignées. Cette page dit quoi mettre, et où.

## Le CLAUDE.md

Le `CLAUDE.md` est lu par Claude au début de chaque session. C’est le seul contexte qu’il a **toujours**. Chaque ligne coûte de l’attention : elle doit servir.

### La règle : le test de suppression

Pour chaque ligne, demandez-vous : **si je l’enlève, Claude se trompe-t-il ?** Si non, supprimez-la.

N’écrivez que ce qui n’est **ni devinable, ni lisible dans le code, ni connu** de Claude.

| À éviter | À préférer |
|---|---|
| « Écris du code propre » | Rien : Claude le sait déjà |
| « Formate bien le code » | « Indentation 2 espaces, Prettier » |
| « Respecte le lint » | « `npm run lint` doit passer » |
| « Fais attention à la sécurité » | « Toute écriture Firestore passe par une règle testée dans `tests/rules/` » |

### Les sections

```markdown
# <Projet>
<1–2 phrases : ce que fait l’app, pour qui.>

## Commandes
- Dev : `…` · Types : `…` · Lint : `…` · Tests : `…` · Test unique : `…`

## Architecture (uniquement ce qui n’est pas évident)
- <Couches imposées et leur ordre>
- <Où vit quoi quand le nom ne le dit pas>

## Conventions non évidentes
- <Règle précise et vérifiable>
- <Vocabulaire métier : terme canonique, termes interdits>

## Interdits
- Ne jamais <action>.
- Aucune dépendance ajoutée sans validation.

## Process (atelier)
- <Ajouté par /atelier:init>
```

### Taille et entretien

- Moins de **100 lignes** à la racine. Au-delà, déplacez vers des [règles par dossier](#les-regles-par-dossier-claude-rules), un `CLAUDE.md` de sous-dossier, ou la mémoire.
- Pas de contenu qui change souvent (avancement, TODO).
- Erreur répétée de Claude : ajoutez **une** ligne. Ligne inutile : retirez-la. Relisez le fichier chaque mois.

## Où ranger quoi

Le `CLAUDE.md` ne peut pas tout porter. Le reste du contexte se range selon sa portée et sa durée de vie.

| Contenu | Où | Partagé | Exemple |
|---|---|---|---|
| Règles du projet | `CLAUDE.md` (racine), `.claude/rules/` | Oui (git) | Conventions, interdits, commandes |
| Spécificités locales | `CLAUDE.md` (sous-dossier), chargé quand Claude travaille là | Oui (git) | Build, pièges |
| Piège durable | `.claude/memory/` (versionné) | Oui | « Le warning AudioContext est connu, ne pas refactorer » |
| Historique d’un chantier | `docs/work-items/<ID>/` | Oui | Spec, décisions, bilan |
| Décision d’architecture | `docs/decisions/NNN-titre.md` | Oui | Choix d’une bibliothèque |
| Préférences personnelles | `CLAUDE.local.md` (ignoré par git), mémoire utilisateur | Non | Shell préféré |
| Installation, vue d’ensemble | `README.md` | Oui | Pour les humains, pas de règles pour Claude |

**Règle** : tout ce qui profite à un coéquipier va dans le dépôt, jamais dans une mémoire personnelle.

## Les règles par dossier : `.claude/rules/`

Un fichier court par sujet, chargé **seulement** quand Claude travaille sur les chemins concernés :

```markdown
---
paths:
  - "src/**/*.test.ts"
  - "tests/**"
---
# Tests
- Un test par critère d’acceptation, qui cite son identifiant.
- Pas de mock de la couche testée.
```

Exemples utiles : `testing.md`, `security.md`, `database.md`, `a11y-ui.md`. Cinq à quinze lignes, impératives et vérifiables. Une règle qu’un linter peut appliquer va dans la configuration du linter, pas ici.

N’en créez que si vous en avez besoin.

## La mémoire

Une note de mémoire = **un fait + le pourquoi + comment l’appliquer**. Pas de note qui décrit l’état du code : elle se périme dès le prochain commit.

Faites le ménage à la clôture d’un chantier : ce qui relevait du chantier va dans son bilan, pas dans la mémoire.

## Les ADR

Un ADR (Architecture Decision Record) consigne une décision qui dépasse un chantier, en dix lignes : contexte, décision, alternatives rejetées, conséquences. Il cite le chantier d’origine. On ne le modifie pas : une nouvelle décision le remplace par un nouvel ADR.
