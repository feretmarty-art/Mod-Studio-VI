# Mod Studio VI · Guide de prise en main

**Version 0.11.0 en développement · Windows 64 bits · Français / English**

[Page du projet](https://github.com/feretmarty-art/Mod-Studio-VI) · [Téléchargements](https://github.com/feretmarty-art/Mod-Studio-VI/releases) · [Signaler un problème](https://github.com/feretmarty-art/Mod-Studio-VI/issues)

## Premier lancement

1. Télécharge `Mod-Studio-VI-0.11.0-win-x64.zip` dans les fichiers de la version. Les archives « Source code » de la publication initiale v0.10.0 précèdent l’ouverture du code. Les sources et les instructions de compilation sont sur la [branche principale](https://github.com/feretmarty-art/Mod-Studio-VI/blob/main/BUILD.md).
2. Utilise **Extraire tout** dans un dossier où ton compte Windows peut écrire. Garde `Interface`, `Moteur`, `Ressources` et `Licences` à côté de `Mod Studio VI.exe`.
3. Ouvre **Mod Studio VI.exe**. Si Windows signale un composant manquant, installe [.NET Desktop Runtime 8 x64](https://dotnet.microsoft.com/fr-fr/download/dotnet/8.0) ou [Microsoft Edge WebView2 Runtime](https://developer.microsoft.com/microsoft-edge/webview2/). L’application utilise aussi `curl.exe` et `tasklist.exe` de Windows.
4. Choisis **FR** ou **EN** dans la barre du haut. Les textes fournis par les auteurs restent dans leur langue d’origine si aucune traduction n’est disponible.
5. Pour explorer sans toucher au jeu, reste dans **Laboratoire**. Utilise **Catalogue → Actualiser** pour récupérer les nouveautés. Un accès Internet est nécessaire pour synchroniser les sources et télécharger les contenus.

**English quick start.** Extract the entire Windows ZIP into a writable folder. Open **Mod Studio VI.exe**, then choose **EN** in the top bar. Start in the lab to preview a ZIP. For in-game use, back up your save, close the game and launcher, and select your existing Suspect Native profile containing both `mods` and `native`. Check Hybrid mode, test the mod against your active setup, review the file list and confirm. Launch the same profile in Native mode. Detection of both engines in one process does not guarantee every script will work.

## Préparer une partie hybride

Utilise une partie de test en mode histoire hors ligne. **Sauvegarde ta progression séparément.** Les sauvegardes de Mod Studio VI concernent les fichiers des mods. L’application ne fournit ni le jeu ni le lanceur.

1. Ferme le jeu et le lanceur. Dans le sélecteur de profil, ouvre **Profils** et choisis le dossier d’une partie Suspect Native déjà configurée. Il doit contenir à la fois `mods` et `native`.
2. Ouvre **Mode hybride**. Vérifie les versions, les chemins et les éventuels doublons. La configuration prise en charge utilise `vise_folder=0` dans la section `[plugins]` de `mods/ViceHook.ini`. Vérifie les indications de la page avant de modifier un fichier.
3. Dans **VISE & ViceHook**, clique sur **Vérifier les mises à jour**. Si une migration est proposée, confirme uniquement après avoir relu le profil cible. Cette version reconnaît VISE 1.2.2 et 1.2.5, ainsi que ViceHook 0.38.1 et 0.39.0. Les mises à niveau intégrées couvrent respectivement 1.2.2 vers 1.2.5 et 0.38.1 vers 0.39.0. Une publication plus récente peut apparaître avant que sa migration soit prise en charge.
4. Après l’installation de tes mods, lance **la même partie** depuis Suspect avec le moteur **Native**. Le choix d’un profil dans Studio ne change pas la sélection du lanceur.
5. Reviens dans **Mode hybride**. **En jeu** indique que les deux bibliothèques du profil sont chargées dans le même processus. Hors jeu, les journaux décrivent une session passée. Vérifie ensuite le comportement de chaque mod dans la partie.

### Où vont les fichiers ?

| Contenu identifié | Destination habituelle dans le profil |
| --- | --- |
| Plugin VISE | `native/native/plugins` |
| Script VISE | `native/native/scripts` |
| Paquet VISE | `native/native/packages` |
| Module ou script ViceHook | `mods` et ses sous-dossiers |

Certaines extensions VISE utilisent la couche de compatibilité de ViceHook. Dans ce cas, suis les destinations de l’aperçu et les indications de l’auteur. Un déplacement manuel global des scripts peut casser leurs dépendances.

## Tester et installer un mod

Sur la fiche, vérifie le profil cible et la mention **Moteur du mod**. **VISE + ViceHook** indique que les deux sont requis. **VISE / ViceHook** signale que les deux sont mentionnés sans certitude sur la variante. Si le moteur reste indéterminé, consulte la documentation de l’auteur.

1. Clique sur **Tester avec mes mods**. Studio relit les mods actifs, examine les destinations et cherche les prérequis connus, les incompatibilités déclarées et les touches communes. Si la fiche ne fournit aucune archive vérifiable, utilise **ZIP local** pour compléter l’analyse. Tu peux aussi glisser une archive dans la fenêtre.
2. Pour une touche en conflit, choisis une autre affectation proposée. Certaines touches explicites dans les fichiers INI et les scripts Lua ou Luau sont modifiables. Une touche intégrée dans un binaire peut nécessiter de déplacer celle de l’autre mod.
3. Avec **Préparer l’installation**, vérifie les destinations et dépendances du lot. Les changements du nouveau mod restent dans l’aperçu et le ZIP d’origine reste intact. Relancer le test ou fermer la fiche abandonne ce choix. Un changement sur un mod déjà installé demande une confirmation distincte, avec copie de l’original dans `Exports`.
4. Valide la copie une fois le jeu et le lanceur fermés. Relance la partie pour charger les nouveaux composants.

**Exemple.** Pour Speed Trap, le Studio peut inclure VISE Luau, `math_helpers` et VISE Menu dans l’aperçu. Chrono VI utilise ViceHook. Teste chaque fiche sur le même profil et choisis deux raccourcis distincts. Si un affichage manque en jeu, contrôle d’abord les composants installés et les touches sous **Mes mods**.

Le test est statique. Il ne lance ni le jeu ni les scripts. Une empreinte valide confirme la correspondance avec l’archive référencée. Elle ne garantit ni la sécurité du contenu ni la compatibilité en jeu. Utilise des sources de confiance. Les dépendances non déclarées, certains imports dynamiques et les conflits à l’exécution peuvent échapper aux contrôles.

## Catalogue et sources

- **Derniers ajouts** trie tout le catalogue. **Dernier lot ajouté** isole la dernière arrivée. **Tout le catalogue** retire les filtres. **Mises à jour récentes** utilise les dates fournies par les sources.
- Dans **Sources**, configure la fréquence ou utilise **Ajouter une source** puis **Vérifier et ajouter**. Utilise un lien HTTPS public sans identifiant ni clé privée. Les flux RSS, Atom et JSON, les plans de site XML, certains dépôts et certaines pages HTML sont lisibles.
- Jusqu’à 24 sources personnelles peuvent afficher jusqu’à 400 fiches chacune. Certaines pages dynamiques restent inaccessibles. Pour les fiches externes, récupère l’archive chez l’auteur puis utilise **ZIP local**. Retirer la source conserve les fichiers installés.
- **Regroupés** rassemble les publications qui correspondent par leur adresse, leur nom ou leur empreinte. Des homonymes peuvent subsister. Désactive le regroupement pour contrôler la liste complète. Les favoris et la file conservent chaque choix individuel.
- **Choisir la source** change la publication, le lien, la version et les contrôles du mod. Vérifie le nom de l’auteur. Les images peuvent provenir d’une autre fiche correspondante. Une source personnelle ne reçoit jamais les autorisations d’installation directe du registre.
- Le chargement des images et des détails manquants contacte les sites publics concernés. Certains bloquent les requêtes externes ou ne publient aucun aperçu.

## Mises à jour

Ouvre la cloche à côté du cœur. Le badge compte les mises à jour détectées. **Tout vérifier** actualise les sources, les moteurs et la version de Studio. Quand la version installée d’un mod est inconnue, indique sa fiche et sa version dans **Mes mods** pour permettre la comparaison.

Hors session privée, Studio consulte les publications stables du dépôt au démarrage et toutes les six heures tant que l’application est ouverte. Le catalogue se synchronise toutes les six heures par défaut. Un choix de fréquence déjà enregistré, y compris le mode manuel, est conservé.

Avec la version 0.10.0, ferme l’application, sauvegarde son dossier puis extrais la distribution complète 0.11.0 dans le dossier existant. Pour les versions suivantes, utilise **Installer** dans la cloche. Termine d’abord tout aperçu en cours. Le logiciel contrôle la taille et le SHA-256 publiés par GitHub puis redémarre. Une copie des anciens fichiers reste dans le dossier de mise à jour `.msvi-…/previous`. Le dossier du jeu, les profils, les téléchargements et les sauvegardes ne font pas partie du remplacement. Une erreur de remplacement déclenche une tentative de restauration. Si GitHub est inaccessible, consulte les [versions officielles](https://github.com/feretmarty-art/Mod-Studio-VI/releases) plus tard.

## Gérer et restaurer

Dans **Mes mods**, ouvre un mod pour consulter ses fichiers, ses touches et les actions disponibles. Les installations externes peuvent avoir moins d’options. Utilise **Fichiers → Gérer des fichiers déjà installés** pour regrouper les éléments reconnus.

**Présent** indique un fichier sur disque. **En jeu** désigne un module observé dans la session. La désactivation d’un mod conserve les composants partagés. Les actions de **Sauvegardes** concernent tout le paquet. Relis sa liste de fichiers avant de restaurer.

Pour mettre à jour Studio, quitte-le complètement, y compris dans la zone de notification. Conserve une copie du dossier actuel. Extrais la nouvelle version dans un dossier distinct et conserve tes dossiers `Donnees`, `Laboratoire`, `Exports` et `Telechargements` au même niveau que le nouvel exécutable. Garde notamment les dossiers `tx-*` de `Donnees` pour retrouver l’historique des installations.

## Raccourcis

| Touches | Action |
| --- | --- |
| Ctrl + 1 / 2 / 3 | Découvrir / Catalogue / Mes mods |
| Ctrl + K | Rechercher |
| Ctrl + O | Ouvrir un ZIP |
| Échap | Fermer une fiche ou annuler un aperçu |

## En cas de problème

Indique la version de Studio, les versions des moteurs, le mod concerné, les étapes et le résultat obtenu dans un [ticket GitHub](https://github.com/feretmarty-art/Mod-Studio-VI/issues/new). Masque les chemins personnels et les noms de profils dans les captures. Ne joins aucune sauvegarde, aucun jeton ni dossier de données complet.
