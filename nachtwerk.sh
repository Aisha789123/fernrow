#!/usr/bin/env bash
# Laat Claude Code de mijlpalen uit BOUWPLAN.md een voor een afwerken.
# Komt er geen nieuwe commit bij (bijvoorbeeld omdat de limiet op is),
# dan wacht het script 30 minuten en probeert het opnieuw.

cd "$(dirname "$0")" || exit 1

PROMPT='Lees CLAUDE.md, BOUWPLAN.md en VOORTGANG.md. Werk de eerstvolgende open mijlpaal helemaal af volgens CLAUDE.md: lint, tests en build moeten slagen, werk VOORTGANG.md bij en maak een commit. Stop daarna.'
TOOLS='Bash(npm *),Bash(npx *),Bash(node *),Bash(git add *),Bash(git commit *),Bash(git status *),Bash(git diff *),Bash(git log *)'

for ronde in $(seq 1 40); do
  if grep -q "STATUS: ALLES KLAAR" VOORTGANG.md 2>/dev/null; then
    echo "Alles klaar!" | tee -a nachtlog.txt
    break
  fi

  echo "=== Ronde $ronde - $(date) ===" | tee -a nachtlog.txt
  voor=$(git rev-list --count HEAD)

  claude -p "$PROMPT" \
    --permission-mode acceptEdits \
    --permission-prompts none \
    --allowedTools "$TOOLS" >> nachtlog.txt 2>&1

  na=$(git rev-list --count HEAD)
  if [ "$na" = "$voor" ]; then
    echo "Geen nieuwe commit. Waarschijnlijk is de limiet op. 30 minuten wachten..." | tee -a nachtlog.txt
    sleep 1800
  fi
done
