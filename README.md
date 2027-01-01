<p align="center">
  <img src="images/icone.svg" width="86" alt="Logo de Mod Studio VI">
</p>

<h1 align="center">Mod Studio VI</h1>

<p align="center">
  <strong>Des mods VISE et ViceHook dans la même partie de GTA VI.</strong><br>
  Windows x64 · Portable · Français / English · Version 0.11.0 en développement
</p>

<p align="center">
  <a href="https://github.com/feretmarty-art/Mod-Studio-VI/releases/download/v0.11.0/Mod-Studio-VI-0.11.0-win-x64.zip"><strong>⬇ Télécharger pour Windows (24 Mo)</strong></a>
  &nbsp; · &nbsp; <a href="GUIDE.md">Guide d’installation</a> &nbsp; · &nbsp; <a href="https://github.com/feretmarty-art/Mod-Studio-VI/archive/refs/tags/v0.11.0.zip">Sources 0.11.0 (ZIP)</a>
  &nbsp; · &nbsp; <a href="https://github.com/feretmarty-art/Mod-Studio-VI/releases">Toutes les versions</a>
  &nbsp; · &nbsp; <a href="https://ko-fi.com/aktarus27">Soutenir Aktarus</a>
</p>

![Accueil de Mod Studio VI avec les nouveautés du catalogue](images/accueil.png)

J’ai créé **Mod Studio VI** pour simplifier la personnalisation de GTA VI. Tu peux découvrir les créations de la communauté, choisir les mods à utiliser pour chaque partie et voir ce que chaque installation va changer avant de la confirmer.

## Nouveautés de la version 0.11.0

**Un mod, plusieurs sources.** Cherche DriveView et ouvre sa fiche. Dans **Choisir la source**, passe d’une publication à l’autre pour comparer les versions, les images et les options d’installation. Le catalogue regroupe les correspondances par défaut. Tu peux désactiver le regroupement pour consulter chaque fiche séparément.

![Changement de source sur la fiche DriveView](images/sources-0.11.png)

**La cloche à côté des favoris** rassemble les mises à jour détectées pour tes mods suivis, VISE, ViceHook et Mod Studio VI. Clique sur **Tout vérifier** pour relancer les contrôles. Pour une nouvelle version de Studio, **Installer** télécharge le ZIP Windows de la publication officielle, vérifie son empreinte SHA-256 et redémarre Studio après confirmation.

> Tu utilises encore la version 0.10.0 ? Ferme Studio, sauvegarde ton dossier et extrais le ZIP 0.11.0 par-dessus l’installation existante. Garde les dossiers de données. Les prochaines versions stables seront proposées dans l’application.

**English** · Search results now group matching listings. Choose the source on the mod page. The bell beside Favorites shows tracked mod, loader and app updates. Upgrade manually from 0.10.0 once to enable future in-app updates.

## Le mode hybride en pratique

Tu veux utiliser **Speed Trap** sous VISE et **Chrono VI** sous ViceHook ? Choisis un seul profil Suspect Native. Studio examine les mods déjà actifs, prépare chaque fichier pour son moteur et te permet de vérifier une fois en jeu que les deux moteurs tournent ensemble.

![Exemple du mode hybride avec Speed Trap sous VISE et Chrono VI sous ViceHook sur une seule partie](images/hybride.svg)

| Étape | Ce que Studio vérifie pour toi |
| :--- | :--- |
| **Choisir la partie** | La structure du profil, les versions des deux moteurs, les chemins, les doublons et les réglages de chargement. |
| **Tester avec mes mods** | Les collisions de fichiers, les raccourcis partagés, les versions minimales et les dépendances déclarées, en tenant compte des mods actifs. |
| **Corriger avant la copie** | Tu peux réaffecter une touche reconnue depuis la fiche. Pour Speed Trap, Studio recherche aussi VISE Luau, `math_helpers` et VISE Menu pour l’affichage en jeu. |
| **Installer** | Les dépendances vérifiables rejoignent le lot proposé. L’aperçu montre les destinations de chaque fichier. Tu gardes la main sur la confirmation. |
| **Vérifier en jeu** | La page **Mode hybride** distingue les fichiers présents sur le disque et les modules chargés. Elle vérifie si les deux bibliothèques du profil sont actives dans le même processus. |

**Chaque mod garde son moteur.** Les scripts VISE et les modules ViceHook suivent leurs chemins respectifs. Studio tient aussi compte des exceptions connues qui utilisent la couche de compatibilité de ViceHook.

> [!IMPORTANT]
> **Aucun blocage détecté** signifie que les contrôles disponibles avant installation ont réussi. **En jeu** confirme le chargement des deux moteurs sur la page hybride. Vérifie ensuite chaque mod dans ta partie, car certains conflits ne se manifestent qu’à l’exécution.

## Démarrer

1. [Télécharge l’archive Windows](https://github.com/feretmarty-art/Mod-Studio-VI/releases/download/v0.11.0/Mod-Studio-VI-0.11.0-win-x64.zip), extrais **tout le dossier** dans un emplacement accessible en écriture et ouvre **Mod Studio VI.exe**.
2. Pour découvrir l’app, reste dans le **Laboratoire**. Dans **Catalogue**, clique sur **Actualiser** pour récupérer les nouveautés des sources.
3. Pour jouer, sauvegarde ta progression et ferme le jeu et le lanceur. Dans **Profils**, sélectionne le dossier de ta partie Suspect Native contenant `mods` et `native`. Consulte **Mode hybride**.
4. Ouvre une fiche, clique sur **Tester avec mes mods**, puis **Préparer l’installation**. Relis les changements et confirme.
5. Lance cette même partie avec **Native** depuis Suspect. Reviens sur **Mode hybride** pour vérifier la session.

**Prérequis** · Windows x64, [.NET Desktop Runtime 8 x64](https://dotnet.microsoft.com/fr-fr/download/dotnet/8.0) et [WebView2 Runtime](https://developer.microsoft.com/microsoft-edge/webview2/). Le jeu et le lanceur sont à installer séparément. Aucun environnement de développement n’est nécessaire.

**Profils hybrides reconnus en 0.11.0** · VISE 1.2.2 ou 1.2.5 et ViceHook 0.38.1 ou 0.39.0. Le [guide détaillé](GUIDE.md) décrit les réglages du profil, les chemins et les mises à niveau prises en charge.

> **English** · [Download the Windows ZIP](https://github.com/feretmarty-art/Mod-Studio-VI/releases/download/v0.11.0/Mod-Studio-VI-0.11.0-win-x64.zip), extract the entire folder, launch **Mod Studio VI.exe** and select **EN** in the top bar. [Quick start in English](GUIDE.md#premier-lancement).

## Découvrir et organiser ses mods

| Catalogue | Mes mods |
| :--- | :--- |
| [![Catalogue illustré et filtres](images/catalogue.png)](images/catalogue.png) | [![Gestion des mods par profil](images/mods.png)](images/mods.png) |
| Parcours les fiches, compare deux mods et suis tes auteurs préférés. Prépare plusieurs installations avec la file et les collections. | Retrouve les mods de la partie active, leurs fichiers et leurs touches. Vérifie, désactive, réactive ou restaure les installations suivies. |

### Les nouveautés au même endroit

**Découvrir** met à l’honneur les dernières fiches illustrées. Le catalogue regroupe aVIary, Portwatch, GitHub, GTA6-Mods.fr et VISE Hub. Tu peux ajouter des sources publiques compatibles, dont des flux RSS, Atom et JSON.

- **Derniers ajouts** classe l’ensemble des fiches, des plus récentes aux plus anciennes.
- **Dernier lot ajouté** montre uniquement les nouvelles fiches de la dernière synchronisation qui en a trouvé.
- **Tout le catalogue** réinitialise les filtres.

Un projet peut apparaître sur plusieurs sites. Certaines fiches renvoient chez l’auteur pour télécharger l’archive. Utilise alors **ZIP local** pour l’examiner sur ta configuration.

### Suivre VISE et ViceHook

![Page de suivi des versions et des téléchargements de VISE et ViceHook](images/moteurs.png)

Dans **VISE & ViceHook**, compare les versions installées aux publications officielles. **Vérifier les mises à jour** relance le contrôle à la demande. Quand la migration du profil est prise en charge, **Mettre à jour** permet de la préparer et de la confirmer depuis l’app.

[Publications de VISE](https://github.com/letilav0/VISE/releases) · [Publications de ViceHook](https://github.com/0x000NULL/vicehook/releases)

## Questions fréquentes

<details>
<summary><strong>Quel fichier télécharger sur GitHub ?</strong></summary>

Choisis <code>Mod-Studio-VI-0.11.0-win-x64.zip</code> dans les fichiers de la version. Les archives « Source code » de la publication initiale v0.10.0 contiennent la documentation de l’époque. Les <a href="BUILD.md">sources compilables</a> sont désormais sur la branche principale. Le fichier <code>.sha256</code> permet de comparer l’empreinte du ZIP avec le résultat de cette commande PowerShell, exécutée dans le dossier du téléchargement.

```powershell
Get-FileHash .\Mod-Studio-VI-0.11.0-win-x64.zip -Algorithm SHA256
```

</details>

<details>
<summary><strong>Puis-je essayer un ZIP avant de toucher à ma partie ?</strong></summary>

Oui. Le Laboratoire permet d’examiner une archive à part. Pour comparer le mod aux fichiers réellement actifs, sélectionne ensuite le profil voulu et lance <strong>Tester avec mes mods</strong>. Le test ne copie aucun fichier dans la partie et ne lance aucun script.

</details>

<details>
<summary><strong>Comment mettre Studio à jour sans perdre mon historique ?</strong></summary>

Quitte l’application, conserve une copie du dossier et suis le <a href="GUIDE.md#gérer-et-restaurer">guide de mise à jour</a>. Le dossier <code>Donnees</code> contient notamment l’historique des installations et les copies nécessaires à la restauration. Sauvegarde séparément ta progression dans le jeu.

</details>

## Code source et licence

Le [moteur Blood](apps/vistudio/) et [l’interface Windows et React](interface/) sont publiés sous **GNU GPL version 3 uniquement**, avec les [clauses complémentaires de la section 7](ADDITIONAL-TERMS.md). Tu peux étudier, modifier et redistribuer le logiciel dans le respect de la licence. Conserve l’attribution à Aktarus, indique les changements et leur date et distingue les versions modifiées de la version officielle. Si tu distribues des exécutables, respecte les obligations de mise à disposition des sources correspondantes.

[Télécharger les sources actuelles](https://github.com/feretmarty-art/Mod-Studio-VI/archive/refs/heads/main.zip) · [Compiler sous Windows](BUILD.md) · [Résumé en français](LICENCE-FR.md) · [GPLv3](LICENSE) · [Composants tiers](THIRD-PARTY.md)

L’étiquette historique v0.10.0 précède l’ouverture du code. [L’archive des sources 0.10.0](https://github.com/feretmarty-art/Mod-Studio-VI/archive/b432bbc06833379d9e29aee3c66fd0f568a28061.zip) inclut les scripts de compilation autonomes et les mentions de licence. Ce lien reste valable quand la branche principale évolue.

## Suivre le développement

- [Versions et notes de publication](https://github.com/feretmarty-art/Mod-Studio-VI/releases) · Sur GitHub, **Watch → Custom → Releases** permet de suivre les nouvelles versions.
- [Signaler un bug ou proposer une idée](https://github.com/feretmarty-art/Mod-Studio-VI/issues) · Précise les versions, les étapes et le résultat observé. Masque tes chemins personnels sur les captures.
- [Soutenir le développement sur Ko-fi](https://ko-fi.com/aktarus27) · Je développe Mod Studio VI en indépendant. Tes retours et ton soutien m’aident à améliorer les prochaines versions.

---

**Mod Studio VI** est un projet indépendant d’Aktarus, sans affiliation avec Rockstar Games ou Take-Two Interactive. Utilisation prévue en mode histoire hors ligne. Les marques et contenus appartiennent à leurs titulaires respectifs. Les licences des composants tiers accompagnent la distribution. Le dépôt officiel est maintenu par Aktarus.
