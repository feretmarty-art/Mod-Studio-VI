# Mod Studio VI - Copyright (C) 2026 Aktarus. GNU GPL version 3 only. Section 7 terms: see ADDITIONAL-TERMS.md at the project root.
#requires -Version 7.2
param([string]$Build = $env:STUDIO_BUILD, [string]$CatalogDirectory)
$ErrorActionPreference = 'Stop'
if (!$Build -or ![IO.Path]::IsPathFullyQualified($Build)) { throw 'Indiquer un dossier de compilation dédié et absolu avec -Build.' }
$root = Split-Path -Parent $PSScriptRoot
$Build = [IO.Path]::GetFullPath($Build)
$d = Join-Path $Build 'front'
$engine = Join-Path $Build 'studio'
$out = Join-Path $Build 'dist\Mod Studio VI'
if (Test-Path -LiteralPath $out) { throw "Sortie existante. Choisir un autre dossier de compilation ou déplacer la distribution précédente : $out" }

function Assert-StudioBuild([string]$Step) {
    if ($LASTEXITCODE -ne 0) { throw "Échec de la compilation · $Step" }
}

foreach ($dir in @($d,"$d\temp",$engine)) {
    [void][IO.Directory]::CreateDirectory($dir)
}
$env:TEMP = $env:TMP = "$d\temp"
$env:npm_config_cache = "$d\npm"
$env:NUGET_PACKAGES = "$d\nuget"
$env:NUGET_HTTP_CACHE_PATH = "$d\nuget-http"
$env:DOTNET_CLI_HOME = "$d\dotnet"
$env:DOTNET_CLI_TELEMETRY_OPTOUT = '1'
$env:DOTNET_NOLOGO = '1'
$env:NODE_PATH = "$d\node_modules"
$env:BLOOD_CACHE_DIR = "$Build\cache"
$env:BLOOD_PKG_CACHE = "$Build\packages"
$env:BLOOD_DB = "$Build\db"
Push-Location $root
try {
    $version = & blood version
    Assert-StudioBuild 'Version de Blood'
    if ("$version" -notmatch '^blood 0\.0\.28\b') { throw 'Blood 0.0.28 est requis.' }
    blood pkg fetch
    Assert-StudioBuild 'Paquets Blood'
    blood check apps/vistudio/
    Assert-StudioBuild 'Vérification Blood'
    blood test apps/vistudio/
    Assert-StudioBuild 'Tests Blood'
    blood build vistudio.main -o "$engine\release.exe"
    Assert-StudioBuild 'Moteur Blood'
    Copy-Item -LiteralPath 'interface\package.json','interface\package-lock.json' -Destination $d
    npm.cmd ci --prefix $d --no-audit --no-fund
    Assert-StudioBuild 'Dépendances'
    & "$d\node_modules\.bin\esbuild.cmd" interface/studio.tsx --bundle --loader:.woff2=file --outfile="$d\ui\studio.js" --minify --metafile="$d\ui-assets.json"
    Assert-StudioBuild 'React'
    dotnet publish interface/Studio.csproj -c Release --source https://api.nuget.org/v3/index.json -p:DebugSymbols=false -p:DebugType=None -p:BaseIntermediateOutputPath="$d\obj/" -p:BaseOutputPath="$d\bin/" -o "$d\host" -v:q
    Assert-StudioBuild 'Fenêtre WebView2'

    if ($CatalogDirectory) {
        Copy-Item -LiteralPath "$CatalogDirectory\aviary.json","$CatalogDirectory\aviary.sig" -Destination $engine
    } else {
        $index = 'https://raw.githubusercontent.com/CrumbleCode/aVIary-registry/published/index.json'
        Invoke-WebRequest -Uri $index -OutFile "$engine\aviary.json"
        Invoke-WebRequest -Uri "$index.sig" -OutFile "$engine\aviary.sig"
    }
    # The engine checks the registry signature before using the catalogue.
    foreach ($dir in @("$out\Interface","$out\Moteur","$out\Ressources")) {
        [void][IO.Directory]::CreateDirectory($dir)
    }
    & "$PSScriptRoot\prerequis.ps1" -Build $engine -Output $out
    Copy-Item -LiteralPath "$engine\release.exe" -Destination "$out\Moteur\studio-blood.exe"
    Copy-Item -LiteralPath "$d\host\Mod Studio VI.exe" -Destination "$out\Mod Studio VI.exe"
    Copy-Item -LiteralPath "$engine\aviary.json","$engine\aviary.sig" -Destination "$out\Ressources"
    Copy-Item -LiteralPath 'interface\index.html' -Destination "$out\Interface"
    $assets = (Get-Content -Raw -LiteralPath "$d\ui-assets.json" | ConvertFrom-Json -AsHashtable).outputs.Keys
    foreach ($asset in $assets) {
        $name = [IO.Path]::GetFileName($asset)
        if ($name -match '\.(js|css|woff2)$') {
            Copy-Item -LiteralPath "$d\ui\$name" -Destination "$out\Interface"
        }
    }
    Copy-Item -LiteralPath 'LICENSE','NOTICE','ADDITIONAL-TERMS.md','LICENCE-FR.md','THIRD-PARTY.md','GUIDE.md' -Destination $out
    Copy-Item -LiteralPath 'Licences' -Destination $out -Recurse
    Write-Output "Distribution prête dans $out"
} finally { Pop-Location }
