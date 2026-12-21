---
name: pilot-ha-plooum
description: Spécificités de HA-Plooum-Cards pour le pilote. À charger avec le skill global `pilot` (plooum/claude-pilot) quand tu es le pilote de ce dépôt.
---

# Pilote : spécificités de HA-Plooum-Cards

Le rôle, la boucle, la relecture et le passage de relais sont dans le skill global `pilot` (`~/.claude/skills/pilot`, de plooum/claude-pilot). Seul ce qui est propre à ce dépôt est ici.

## Premiers pas ici

- Passage de relais : [.claude/pilot/HANDOFF.md](../../pilot/HANDOFF.md).
- `dev/ha.sh status` : le HA du checkout principal sur 8123 peut rester allumé.

## Environnement de dev des sous-agents

- Chaque worktree démarre son propre HA : `dev/ha.sh start`, puis `npm run build` dedans. Ports 8124+, ~270 Mo chacun, `dev/ha.sh list` les montre. Le prompt dit au sous-agent de faire `dev/ha.sh stop` à la fin.
- En parallèle : 3-4 sur le fixe, 1-2 sur le portable (7 Go de RAM).
- Les prompts disent : **navigateur intégré de Claude**, dans leur propre onglet (`tabs_create`) ; suites par `runner.html?suite=...` et `window.uiResult` ; `ui_test.py` / `shot.py` sans interface seulement en repli (utilisateur, 2026-11-07).
- La carte floorplan tient en un fichier de 7 000 lignes : donne aux PR parallèles des travaux disjoints.
- **Moteur et carte en parallèle** (prompts 52–53, 2026-12-21) : le prompt du moteur fixe le **contrat de l'API** (champs, commandes, messages d'erreur), celui de la carte le recopie. L'agent du moteur travaille dans le clone voisin sans worktree ; l'agent de la carte écrit l'interface puis **s'arrête** « en attente du moteur » ; à la PR du moteur, le pilote le relance par `SendMessage` avec ce que le moteur fait en plus du contrat. Son HA de worktree charge déjà le clone du moteur. Moteur 6 min, carte 4 + 5 min.

## Fusionner ici

- Arrête le HA du sous-agent **avant** `gh pr merge` : `--delete-branch` supprime son worktree et laisse son HA orphelin (trouve-le avec `ss -ltnp | grep 812`).
- Règle de rebase : CLAUDE.md, **Workflow Git**. CI = Build + Validate.
- Releases seulement sur ordre de l'utilisateur (CLAUDE.md, **Releases**).
- Le `/plooum-edit` du checkout principal devient périmé quand `plooum-test.yaml` change : `dev/ha.sh reset` puis `dev/ha.sh start`.

## Checklist de relecture : points du projet

- La carte hors de l'éditeur est inchangée ; les cartes du tableau de bord derrière la boîte de dialogue de l'éditeur ne sont pas affectées.
- Cas limites : entité manquante / indisponible, caméra sans image, un autre étage, un plan vide.
- `shot.py` sort avec 0.
- `docs/<card>.md` mis à jour ; README.md et README.fr.md ensemble.
- Aucun bundle commité, aucun changement de `CARD_VERSION` dans une PR de fonctionnalité.
- Branche sans `tags/` ; textes de l'interface en anglais ; PR, commits et prompts en français.

## Prémisses de test

- **Les prompts ne demandent que les tests de ce qui change** (décision de l'utilisateur, 2026-10-15) : `dev/ui_test.py dev/tests/cards-smoke.json --only <carte>:` et la suite de la fonctionnalité, jamais « toute la suite de fumée ».
- Vérifie les cas de test contre `dev/ha-config/dashboards/plooum-test.yaml` (les deux étages) ; le prompt 10 supposait un côté libre qui était l'aile propre du rez-de-chaussée.
- Une tâche d'accélération : mesure d'abord la répartition (`dev/ui_test.py --verbose`) ; le prompt 19 supposait que les chargements de page dominaient, ce qui était faux.

## Skills du projet

| Skill | Pour |
| :--- | :--- |
| `pilot-ha-plooum` | ce fichier |
| `pr-workflow` | tout sous-agent : spécificités de livraison de ce dépôt |
| `ha-dev-testing` | toute tâche qui teste dans le HA de dev |
| `floorplan-card` | toute modification de la carte floorplan |
| `sky-card` | toute modification de la carte ciel |
| `card-i18n` | toute VF de carte, ou tout texte affiché ajouté à une carte |

Idées de skills : `vivarium-card`, `docs-readme`, `new-card`.

## Passage de relais ici

`.claude/pilot/` est commité directement sur `main` (exception de CLAUDE.md). Solution de repli quand un sous-agent travaille dans le checkout principal : un worktree détaché, `git worktree add --detach ../HA-Plooum-Cards-pilot origin/main`, puis `git -C ../HA-Plooum-Cards-pilot push origin HEAD:main`. Le push liste des « Bypassed rule violations » : c'est normal.
