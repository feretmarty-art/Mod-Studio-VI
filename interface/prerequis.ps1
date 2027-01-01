# Mod Studio VI - Copyright (C) 2026 Aktarus. GNU GPL version 3 only. Section 7 terms: see ADDITIONAL-TERMS.md at the project root.
param([Parameter(Mandatory)][string]$Build, [Parameter(Mandatory)][string]$Output)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.IO.Compression.FileSystem
$archives = @(
    @('letilav0/VISE','1.2.2','VISE-Runner-Bundle','06f92c6684e45f3eb51930889db33a2e8033fbecb0dd18bd5c2ab4086c249cdd'),
    @('letilav0/VISE','1.2.5','VISE-Runner-Bundle','060867d6dd20eacb64e6b5ac77b8efaa1f78482935c7a5521ff3dd65cc79ad53'),
    @('0x000NULL/vicehook','0.38.1','ViceHook','7c1ad35883c9d06b59e9238a6772ce161a09c485adcce8e7097673f35210977e'),
    @('0x000NULL/vicehook','0.39.0','ViceHook','1c322784289e9fc24600fcab7280ac341d2c7e4a4065412f10748af4b399379f')
)
$cache = Join-Path $Build 'Telechargements'
[void][IO.Directory]::CreateDirectory($cache)
foreach ($spec in $archives) {
    $repo,$version,$product,$digest = $spec
    $stem = "$product-$version-windows-x64"
    $archive = "$cache\$stem.zip"
    if (!(Test-Path -LiteralPath $archive)) {
        Invoke-WebRequest -Uri "https://github.com/$repo/releases/download/v$version/$stem.zip" -OutFile "$archive.part"
        if ((Get-FileHash -LiteralPath "$archive.part").Hash -ne $digest) { throw "Archive incorrecte · $stem" }
        Move-Item -LiteralPath "$archive.part" -Destination $archive
    }
    if ((Get-FileHash -LiteralPath $archive).Hash -ne $digest) { throw "Archive incorrecte · $stem" }
    $dest = "$Output\Ressources\Prerequis\$version"
    [void][IO.Directory]::CreateDirectory($dest)
    $zip = [IO.Compression.ZipFile]::OpenRead($archive)
    try {
        foreach ($entry in $zip.Entries) {
            if ($product -eq 'ViceHook') {
                if ($entry.FullName -notmatch '^(bin/Vice(JS|Luau?|Menu|ModSdk)\.asi|LICENSE|NOTICE.md)$') { continue }
            } else {
                if ($entry.FullName -notmatch ('^'+[regex]::Escape($stem)+'/((plugins/vise-(menu|luau)\.asi)|(scripts/lib/\w+\.luau)|(licenses/[^/]+\.txt))$')) { continue }
            }
            [IO.Compression.ZipFileExtensions]::ExtractToFile($entry,"$dest\$($entry.Name)",$true)
        }
    } finally { $zip.Dispose() }
}
