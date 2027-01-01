# Compiler Mod Studio VI sous Windows x64

Ce dépôt contient le moteur Blood, la fenêtre Windows, l’interface React et les scripts de construction. La version 0.11.0 inclut le regroupement des fiches, la cloche et la mise à jour intégrée. Le ZIP Windows d’origine reste disponible dans la [version 0.10.0](https://github.com/feretmarty-art/Mod-Studio-VI/releases/tag/v0.10.0).

## Environnement

| Outil | Configuration testée |
| --- | --- |
| [Blood](https://github.com/anomalyco/blood/releases/tag/v0.0.28) | 0.0.28, SDK Windows x64 avec bibliothèque standard |
| Compilateur natif | Clang 21.1.8 avec les outils de liaison Windows et le SDK Windows |
| [.NET SDK](https://dotnet.microsoft.com/download/dotnet/8.0) | 8.0.425 |
| [Node.js](https://nodejs.org/) et npm | 22.19.0 et 10.9.3 |
| Autres | Git, PowerShell 7.2 ou supérieur, accès à Internet |

Utilise un terminal PowerShell dans lequel les commandes `blood`, `clang`, `git`, `dotnet`, `pwsh` et `npm.cmd` sont disponibles. Tu peux extraire Blood et LLVM dans un dossier local et modifier le PATH uniquement pour ce terminal. Aucun réglage de l’éditeur ou de Codex n’est nécessaire.

## Construction complète

Depuis un dossier de ton choix, exécute les commandes suivantes. Le répertoire de travail doit être dédié à cette compilation. Remplace la valeur de `$build` pour choisir un autre emplacement.

```powershell
git clone https://github.com/feretmarty-art/Mod-Studio-VI.git
Set-Location Mod-Studio-VI
$env:BLOOD_CC = (Get-Command clang.exe -ErrorAction Stop).Source
$build = Join-Path ([IO.Path]::GetTempPath()) ('ModStudioVI-' + [guid]::NewGuid().ToString('N'))
pwsh -NoProfile -File ./interface/compiler.ps1 -Build $build
if ($LASTEXITCODE -ne 0) { throw 'La compilation a échoué.' }
Get-ChildItem -LiteralPath (Join-Path $build 'dist/Mod Studio VI')
```

Le dossier **dist/Mod Studio VI** contient la distribution portable. Les caches et les sorties intermédiaires restent dans le dossier de compilation. Le script refuse de remplacer une distribution existante. Pour reconstruire, utilise un autre dossier vide. Déplace la distribution dans un répertoire permanent avant de jouer pour conserver tes données hors du dossier temporaire.

Pour exécuter le logiciel, installe .NET Desktop Runtime 8 x64 et [WebView2 Runtime](https://developer.microsoft.com/microsoft-edge/webview2/) si nécessaire. Ouvre **Mod Studio VI.exe** dans la distribution. Le [guide](GUIDE.md) explique le fonctionnement du laboratoire et des profils.

## Ce que fait le script

1. Il vérifie la version de Blood, récupère les paquets `ui.desktop` et `zip` verrouillés par [package.lock](package.lock), vérifie et teste le moteur, puis compile `vistudio.main`.
2. Il installe les dépendances de l’interface avec `npm ci` à partir de [package-lock.json](interface/package-lock.json), génère les fichiers React et CSS avec esbuild, puis compile la fenêtre [WinForms et WebView2](interface/Studio.csproj).
3. Il récupère le catalogue signé de [aVIary](https://github.com/CrumbleCode/aVIary-registry/tree/published). Le moteur vérifie sa signature avant utilisation. Pour reprendre un instantané existant, ajoute `-CatalogDirectory` suivi du chemin absolu d’un dossier contenant `aviary.json` et `aviary.sig`. L’index évolue avec le temps, une compilation ne produit donc pas nécessairement le même ZIP.
4. Il prépare les composants VISE et ViceHook à partir de quatre archives officielles avec contrôle SHA-256. Les versions, empreintes et fichiers retenus figurent dans [prerequis.ps1](interface/prerequis.ps1). Il ajoute les [licences et notices](THIRD-PARTY.md). Aucun fichier du jeu ni profil personnel n’est nécessaire.

## Tests du moteur uniquement

Depuis la racine du dépôt, dans le même environnement Blood et Clang, utilise ces commandes. Elles fonctionnent sans lancer le jeu.

```powershell
blood pkg fetch
blood check apps/vistudio/
blood lint apps/vistudio/
blood test apps/vistudio/
```

## Organisation des sources

| Chemin | Rôle |
| --- | --- |
| [apps/vistudio](apps/vistudio/) | Moteur, installation, profils, routage hybride, simulation et tests |
| [interface/Window.cs](interface/Window.cs) | Fenêtre Windows, WebView2 et échanges avec le moteur |
| [interface/FeedReader.cs](interface/FeedReader.cs) | Lecture des sources supplémentaires |
| [interface/studio.tsx](interface/studio.tsx) | Interface et navigation |
| [interface/compiler.ps1](interface/compiler.ps1) | Construction de la distribution Windows |

## Vérifier la publication

Les tests du dossier `tests` vérifient les images de flux, les adresses privées, les versions, les archives altérées et les chemins exclus. Fournis le ZIP Windows comme premier argument pour vérifier aussi l’extraction et la restauration après un verrouillage de fichier.

```powershell
dotnet run --project tests/Tests.csproj --artifacts-path "$build/checks" -- "$build/Mod-Studio-VI-0.11.0-win-x64.zip"
& "$build/front/node_modules/.bin/esbuild.cmd" tests/catalog.ts --bundle --platform=node --outfile="$build/catalog.cjs"
node "$build/catalog.cjs"
```

Utilise une étiquette `vX.Y.Z`, un ZIP `Mod-Studio-VI-X.Y.Z-win-x64.zip` avec un seul dossier racine `Mod Studio VI/` et un exécutable de même version. Le client contrôle la taille et le champ `digest` de l’API GitHub. Le fichier séparé `.sha256` permet aussi la vérification manuelle.

## Redistribution

Consulte [LICENSE](LICENSE), les [clauses de la section 7](ADDITIONAL-TERMS.md), [NOTICE](NOTICE) et les [avis tiers](THIRD-PARTY.md). Pour une version binaire distribuée en ligne selon la section 6(d), propose les sources correspondantes et les scripts nécessaires à côté du téléchargement. Identifie précisément la révision utilisée. Ne diffuse pas les profils, caches, journaux ou sauvegardes d’une installation utilisée pour jouer.
