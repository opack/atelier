# Décisions : TEC-72 Suite de tests portable

## 2026-12-06 : la tranche 1 se fait sans TDD malgré `tdd: yes`
- Contexte : le correctif de l'AC-3 est dans `plugins/atelier/test/helpers.mjs`, dans les `testPaths`, donc figé pendant le build : test et correctif ne peuvent pas être séparés.
- Écarté : TDD sur la tranche 1, parce que le build ne pourrait pas toucher `helpers.mjs`.
- Conséquence : en local (TEMP en nom long), le test de l'AC-3 passerait avant le correctif ; la preuve du nom court vient de la CI `windows-latest` (tranche 3).

## 2026-12-06 : retirer `init.templateDir` vide du fichier de configuration des tests
- Contexte : sans modèles, `git init` ne crée pas `.git/info/exclude` ; `pointTo` (`helpers.mjs`) et `companion-copy.test.mjs` y écrivent et casseraient (ENOENT). La configuration globale et système étant neutralisée et `GIT_TEMPLATE_DIR` retiré, git n'utilise que ses modèles d'origine, inoffensifs.
- Écarté : garder le réglage et ajouter un `mkdirSync` aux deux endroits, parce que c'est de la configuration en plus qui crée elle-même la casse à parer.
- Conséquence : la spec (§ isolation) liste `init.templateDir` vide : amendement requis (`/atelier:amend`) avant les tests de la tranche 2.

## 2026-12-06 : ne pas modifier l'ADR 0002 pour le passage à Node 22
- Contexte : la règle des ADR sur `main` (`site/projet/pret-pour-ia.md`) : « On ne le modifie pas : une nouvelle décision le remplace par un nouvel ADR. » La ligne de 0002 (« atelier impose Node 20 au moins ») est une conséquence factuelle de coût.
- Écarté : un nouvel ADR qui remplace 0002, disproportionné pour une ligne de coût ; une exception à la règle, parce qu'elle affaiblit la règle pour un cas mineur.
- Conséquence : le minimum Node 22 vit dans `engines`, `CLAUDE.md` et le site. L'AC-6 et le § Node 22 de la spec citent l'ADR 0002 : amendement requis (`/atelier:amend`) avant la tranche 3.

## 2026-12-06 : le test de l'AC-3 va dans un nouveau `helpers.test.mjs`
- Contexte : le test porte sur les utilitaires de test partagés (`plugins/atelier/test/helpers.mjs`), un domaine qui n'avait pas de fichier de tests.
- Écarté : `common.test.mjs`, parce qu'il teste `lib/common.mjs`, un autre domaine.
- Conséquence : les prochains tests des utilitaires partagés vont dans `helpers.test.mjs`.
