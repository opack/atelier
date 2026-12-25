# Revue : FIX-113 Réserver le numéro d'un ADR dès sa création

<!-- Écrit par /atelier:review : une section par revue (passage du reviewer), la plus récente en dernier. -->

## Revue 1 : 2026-12-11
- Commit revu : 7928f52
- Base : 12a165f

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| RD1. Recette : « push absent, dis-le » contredit le silence sans remote | plugins/atelier/skills/plan/SKILL.md:51 | corrigé (b0e2876) |
| RD2. Recette : « qu'en 3. » se confond avec l'étape 3 du §5 | plugins/atelier/skills/plan/SKILL.md:52 | corrigé (b0e2876) |
| RD3. `close` : la phrase de renumérotation est mal ordonnée | plugins/atelier/skills/close/SKILL.md:57 | corrigé (b0e2876) |
| RD4. `limites.md` : la liste des ADR invisibles est trop étroite | site/reference/limites.md:36 | corrigé (b0e2876) |
| RD5. `close-check` conseille encore une recréation par `atelier adr new` sans fetch ni réservation | plugins/atelier/lib/cli/close.mjs:106 | reporté (« Suites » du bilan : renvoyer le message de `close-check` à la recette de création, choix de l'utilisateur le 2026-12-13 : code hors périmètre de la spec, cas rare et bruyant) |
| RD6. `conception.md` et `commandes.md` décrivent la création d'un ADR sans réservation | site/cycle/conception.md:20 | corrigé (23a26a2) |

- Informations :
  - La spec situe la recette au « §5 étape 3 » ; elle est à l'étape 4, avec une étape 5 pour le rejet (écart consigné dans `decisions.md`, à reprendre au bilan).
  - `adr/SKILL.md` n'a pas dans son en-tête la définition de `<atelierRoot>` utilisée par la recette en compagnon ; risque faible.
  - Le fetch de `/atelier:new` §3 n'a pas la forme `GIT_TERMINAL_PROMPT=0 … '<remote>'` de la recette ; écart antérieur au chantier.
  - ADR 0047, Conséquences : « un commit et un push de plus par ADR » ; hors plan, new et sign, c'est deux commits. À voir à `/atelier:adr 0047`.
  - AC-8 : `/atelier:adr 0047` reste à faire avant `/atelier:close`.
- Bilan de la revue : AC-1 à AC-7 vérifiés ; quatre corrections directes faites sans question (supervision légère) ; RD6 corrigé et RD5 reporté sur décision de l'utilisateur.
