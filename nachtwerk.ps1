# Laat Claude Code de mijlpalen uit BOUWPLAN.md een voor een afwerken (Windows).
# Komt er geen nieuwe commit bij (bijvoorbeeld omdat de limiet op is),
# dan wacht het script 30 minuten en probeert het opnieuw.
 
Set-Location $PSScriptRoot
 
$prompt = 'Lees CLAUDE.md, BOUWPLAN.md en VOORTGANG.md. Werk de eerstvolgende open mijlpaal helemaal af volgens CLAUDE.md: lint, tests en build moeten slagen, werk VOORTGANG.md bij en maak een commit. Stop daarna.'
$tools = 'Bash(npm *),Bash(npx *),Bash(node *),Bash(git add *),Bash(git commit *),Bash(git status *),Bash(git diff *),Bash(git log *)'
 
for ($ronde = 1; $ronde -le 40; $ronde++) {
    if ((Test-Path VOORTGANG.md) -and (Select-String -Path VOORTGANG.md -Pattern 'STATUS: ALLES KLAAR' -Quiet)) {
        'Alles klaar!' | Tee-Object -FilePath nachtlog.txt -Append
        break
    }
 
    "=== Ronde $ronde - $(Get-Date) ===" | Tee-Object -FilePath nachtlog.txt -Append
    $voor = git rev-list --count HEAD
 
    claude -p $prompt --permission-mode acceptEdits --permission-prompts none --allowedTools $tools *>> nachtlog.txt
 
    $na = git rev-list --count HEAD
    if ($na -eq $voor) {
        'Geen nieuwe commit. Waarschijnlijk is de limiet op. 30 minuten wachten...' | Tee-Object -FilePath nachtlog.txt -Append
        Start-Sleep -Seconds 1800
    }
}
 