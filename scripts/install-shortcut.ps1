# Crée les raccourcis NyroxDebrid (Bureau + menu Démarrer) via l'exécutable empaqueté
$exe = Join-Path $PSScriptRoot "..\..\app\NyroxDebrid.exe" | Resolve-Path
$p = Start-Process $exe -ArgumentList "--install-shortcuts" -PassThru -Wait
if ($p.ExitCode -eq 0) { "Raccourcis créés." } else { "Échec de création des raccourcis (code $($p.ExitCode))." }
