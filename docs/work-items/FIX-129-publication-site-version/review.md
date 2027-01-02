# Revue : FIX-129 Publication du site bloquée par le contrôle de version

## Revue 1 : chantier : 2026-12-22
- Commit revu : 9d5e8e7992dd96b9faf6f6dcfa57dc28a8923518
- Base : 65c4f59 (base de fusion avec `origin/main`)

### Bloquant
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

### À discuter
| Point | Fichier | Traitement |
|---|---|---|
| Aucun | | |

- Informations :
  - AC-4 vérifié par exécution (version absente, page absente, `@include` non résolu : `npm run build` sort en code 1) ; AC-5 se constate sur la PR, le YAML doit le produire.
  - `site.yml:37` et `:43` : `github.event_name != 'pull_request' &&` est redondant, `github.ref` ne vaut jamais `refs/heads/main` sur une PR ; sans effet.
  - `scripts/check-site.mjs` n'affiche rien en cas de succès : la preuve de son passage est la ligne écrite par npm.
  - `postbuild` est sauté si npm est réglé avec `ignore-scripts=true` ; ni le dépôt ni la CI ne le font.
  - `isMain` est recopié de `scripts/affected-tests.mjs` : à mettre en commun au troisième usage.
  - `README.md` décrit la CI sans la construction du site en PR ; le texte reste exact.
  - Avant la fusion : `npm run version:patch` (0.40.2, comme sur `main`).
- Bilan de la revue : aucun point ; scripts et HTML réel éprouvés par le reviewer, workflow relu sans être exécuté.
