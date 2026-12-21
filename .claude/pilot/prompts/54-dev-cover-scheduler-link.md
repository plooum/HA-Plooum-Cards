# Prompt 54-dev-cover-scheduler-link (voie rapide : ne plus versionner le lien du moteur des volets)

Tu travailles dans ton worktree de HA-Plooum-Cards sur la branche **`feature/dev-lien-cover-scheduler`**, à partir d'un `main` à jour. Charge les skills : `pilot-subagent` (voie rapide), `pr-workflow`. Pas de HA à démarrer. Ouvre la PR, ne la fusionne jamais.

## Objectif

La #161 a versionné par erreur le lien symbolique `dev/ha-config/custom_components/plooum_cover_scheduler`, qui pointe vers `/home/doudou/git/HA-Plooum-Cards/HA-Plooum-CoverScheduler/...` (un chemin qui n'existe pas). `dev/ha.sh start` le recrée (`link_cover_scheduler`), donc il apparaît toujours comme modifié. Celui du moteur de chauffage est ignoré, lui : `dev/.gitignore`, ligne 16, `ha-config/custom_components/plooum_climate_scheduler`.

- Ajoute `ha-config/custom_components/plooum_cover_scheduler` à `dev/.gitignore`, juste après la ligne 16.
- `git rm --cached dev/ha-config/custom_components/plooum_cover_scheduler` (le lien reste sur le disque).

## Vérifications

- `git ls-files dev/ha-config/custom_components/plooum_cover_scheduler` ne sort rien ; `git check-ignore -v dev/ha-config/custom_components/plooum_cover_scheduler` cite `dev/.gitignore`.

## Livraison

PR « HA de dev : ne plus versionner le lien du moteur des volets » sur `feature/dev-lien-cover-scheduler`. Ouvre-la, ne la fusionne jamais. Rapport court au format de `pilot-subagent`.
