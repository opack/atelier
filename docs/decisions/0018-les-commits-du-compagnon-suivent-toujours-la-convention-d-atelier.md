# 0018. Les commits de documents du compagnon suivent toujours la convention d'atelier, et une seule commande les fait

- Date : 2026-12-05
- Statut : proposée
- Chantiers d'origine : FEAT-52

## Contexte
Dans un projet atelier, les sujets de commit suivent `commitFormat`, et les skills composaient eux-mêmes les commits de documents. Dans un compagnon, `commitFormat` décrit les conventions du dépôt du client, qui ne régissent pas les commits du compagnon. Par ailleurs, le compagnon n'a pas d'autre rôle que d'héberger les documents : un push échoué ou qui attend des identifiants ne doit ni bloquer l'agent ni perdre le commit.

## Décision
- **Une seule commande**, `atelier commit-docs <ID> <description> <fichier>…`, commite les documents d'un chantier là où ils vivent. Aucune skill ni aucun agent ne commite un document de chantier autrement : un test d'architecture le vérifie.
- Elle prend les fichiers à commiter explicitement, tous dans le dossier du chantier ou celui des ADR (`decisionsDir`) ; tout autre chemin est refusé. Le commit ne nomme que ces chemins, jamais tout l'index.
- **Sujet** : dans un compagnon, toujours `docs(work-items): [<ID>] <description>`, quel que soit `commitFormat`, qui ne régit que le dépôt du projet. Dans un projet atelier, le sujet suit `commitFormat`.
- **Push** : dans un compagnon, la commande pousse ensuite la branche courante (remote suivi, sinon `origin`, sinon l'unique remote ; aucun remote, rien), sans invite d'identifiants et avec un délai borné (8 s). Jamais de pull ni de rebase. Un push refusé ou expiré donne un avertissement, le commit reste, le code de sortie est 0. Dans un projet atelier, la commande ne pousse pas.
- **Revue** : `set-reviewed` enregistre aussi le commit du compagnon (`reviewed_companion_commit`), pour que la comparaison de la spec avec celle de la revue se fasse dans le compagnon. `check-commits` y part du `merge-base` avec la base de la revue.

## Alternatives rejetées
- Appliquer `commitFormat` aux commits du compagnon : il décrit le client, et laisserait `[<ID>]` ou un ticket du client dans le mauvais dépôt.
- Laisser chaque skill composer ses commits : les formats et les pushs divergeraient, et un test d'architecture ne pourrait pas garantir la règle.
- Pousser avec les invites habituelles de git : une demande d'identifiants bloquerait la session.
- Tirer (pull) ou rebaser le compagnon avant de pousser : un compagnon n'a qu'un utilisateur et une seule machine, et un pull pourrait réécrire des documents.

## Conséquences
- Un compagnon sans remote ou dont le push échoue garde ses commits en local ; seul l'avertissement le dit.
- Une session git concurrente sur le compagnon (`index.lock`) bloque le commit, signalé clairement.
- Limites : sans `GIT_SSH_COMMAND`, le push suppose OpenSSH (`-o BatchMode=yes`) ; il vise la branche de même nom sur le remote.
