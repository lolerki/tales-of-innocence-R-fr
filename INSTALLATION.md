# Installer Tales of Innocence R en français

[PS Vita](#ps-vita) · [Vita3K sur PC](#vita3k-pc) · [Vita3K sur Android](#android) · [Mise à jour](#mise-a-jour) · [Dépannage](#depannage)

Vous jouez déjà en français ? [Passez directement à la dernière version](#mise-a-jour) avec les deux fichiers de votre installation.

Pour une première installation, vérifiez que votre copie japonaise du jeu (**PCSG00009**) démarre, puis fermez le jeu. Vous aurez besoin de deux fichiers **complets et déchiffrés** : `eboot.bin` et `toidata_release.l7c`. Gardez une copie des originaux à part.

<a id="android"></a>
## Vita3K sur Android, sans PC

### 1. Trouver les deux fichiers

Dans le gestionnaire de fichiers de votre téléphone, ouvrez le dossier de stockage de Vita3K, puis **`ux0/app/PCSG00009/`**. Si vous voyez `eboot.bin` et `toidata_release.l7c`, passez directement à l’étape 2.

**Android bloque l’accès à `Android/data` ?**

- **Première installation de Vita3K** : créez un dossier `Vita3K` dans le stockage interne, en dehors de `Android/data`. Dans les paramètres de Vita3K, onglet **Emulator**, choisissez ce dossier comme stockage du système émulé (*Emulated System Storage Folder*, *Vita FS* ou *Pref Path* selon la version). Installez ensuite votre copie du jeu et vérifiez qu’elle démarre.
- **Vita3K est déjà configuré** : changer de dossier ne déplace pas vos jeux ni vos sauvegardes. Notez le chemin actuel. Avant de le modifier, sauvegardez et copiez le contenu du stockage émulé dans le nouveau dossier, Vita3K fermé. Si vous ne pouvez pas accéder aux données existantes, gardez le chemin actuel et [demandez de l’aide](#depannage).

Exemple de chemin si vous avez choisi `Vita3K` :

```text
Vita3K/ux0/app/PCSG00009/
├── eboot.bin
├── toidata_release.l7c
└── … autres fichiers du jeu à conserver
```

### 2. Appliquer le patch

1. Fermez Vita3K. Sauvegardez les deux fichiers japonais dans un dossier séparé, par exemple `TOIR-JP`.
2. Ouvrez le **[patcher français](https://lolerki.github.io/tales-of-innocence-R-fr/patcher/)** dans un navigateur récent, par exemple Chrome. Prévoyez environ 4 Go d’espace libre pour le traitement et l’enregistrement, en plus de la sauvegarde.
3. Sélectionnez les deux fichiers et appuyez sur **Appliquer le patch français**. Laissez l’onglet ouvert jusqu’à la fin de la vérification.
4. Enregistrez **les deux fichiers** dans un emplacement séparé. Si le navigateur ajoute `(1)` ou un autre suffixe, redonnez-leur exactement les noms `eboot.bin` et `toidata_release.l7c`. Attendez la fin des deux téléchargements avant de libérer l’espace temporaire.

<details>
<summary><strong>Le navigateur ne fonctionne pas sur mon téléphone : utiliser UniPatcher</strong></summary>

Cette méthode utilise exclusivement les fichiers japonais d’origine. Elle ne nécessite pas de PC.

1. Installez [UniPatcher](https://github.com/btimofeev/UniPatcher/releases). Téléchargez le ZIP **Déchiffré sur PC** de la [dernière version](https://github.com/lolerki/tales-of-innocence-R-fr/releases/latest). Malgré son nom, ce ZIP contient les deux variantes du correctif pour Android.
2. Décompressez l’archive, par exemple avec ZArchiver. Seul le dossier `patch/` vous intéresse. Ignorez les `.bat` et `.exe`.
3. Dans les propriétés de votre `eboot.bin` japonais, regardez sa **taille exacte en octets**. Choisissez une seule des deux premières lignes du tableau. Puis faites la dernière ligne pour les données du jeu.

| Fichier ROM (original japonais) | Fichier patch dans `patch/` | Fichier de sortie |
| --- | --- | --- |
| `eboot.bin` de 834 016 octets | `eboot.bin.xdelta` | `eboot.bin` |
| `eboot.bin` de 1 543 133 octets | `eboot.bin-pc.xdelta` | `eboot.bin` |
| `toidata_release.l7c` | `toidata_release.l7c.xdelta` | `toidata_release.l7c` |

4. Pour chaque opération, choisissez la sortie dans un dossier séparé, par exemple `TOIR-FR`. Laissez **Ignorer les checksums** désactivé. Lancez le patch et attendez chaque fois le message **Patch terminé**.
5. Si les deux opérations ont réussi, passez à l’étape 3 ci-dessous.

</details>

### 3. Installer les fichiers français

Vita3K fermé, copiez les deux fichiers français dans `ux0/app/PCSG00009/` en remplaçant seulement les deux fichiers du même nom. **Conservez le dossier du jeu et tout son autre contenu.** Relancez le jeu. Pour revenir au japonais, restaurez les deux originaux.

*Merci à Oswald pour son aide dans la préparation du guide Android.*

<a id="ps-vita"></a>
## PS Vita

Vous jouez déjà en français ? Suivez la [procédure de mise à jour](#mise-a-jour) pour utiliser les deux fichiers de `rePatch`.

### 1. Récupérer les deux fichiers japonais

**Transfert direct par FTP (recommandé)**

Avec cette méthode, [VitaShell](https://github.com/TheOfficialFloW/VitaShell/releases) déchiffre les fichiers sur la console et vous les récupérez directement sur le PC. Vous évitez ainsi de recopier près de 1,5 Go sur la Vita.

1. Connectez la Vita en Wi-Fi au même réseau que le PC. Dans VitaShell, appuyez sur **START**, réglez **Bouton SELECT** sur **FTP**, puis fermez les paramètres.
2. Ouvrez `ux0:app/` pour le jeu installé ou `gro0:app/` pour une cartouche. Placez le curseur sur le dossier `PCSG00009` sans entrer dedans.
3. Appuyez sur **Triangle → Ouvrir décrypté** (*Open decrypted*). **Sans quitter le dossier qui vient de s’ouvrir**, appuyez sur **SELECT**. Laissez VitaShell ouvert pendant le transfert.
4. Sur le PC, ouvrez [WinSCP](https://winscp.net/eng/download.php) ou FileZilla. Choisissez **FTP** et la connexion anonyme. Recopiez l’adresse IP et le port affichés sur la Vita, puis connectez-vous. Par exemple, pour `ftp://192.168.1.20:1337`, l’hôte est `192.168.1.20` et le port `1337`.
5. Dans le logiciel FTP, ouvrez `ux0:app/PCSG00009/` (ou `gro0:app/PCSG00009/` pour la cartouche). Téléchargez **`eboot.bin` et `toidata_release.l7c`** dans un dossier `TOIR-JP` sur le PC.
6. Attendez la fin des deux transferts, puis déconnectez-vous et arrêtez le serveur FTP dans VitaShell.

<details>
<summary><strong>Autre méthode : transfert par câble USB</strong></summary>

En USB, une copie directe depuis `app/PCSG00009/` peut rester chiffrée. Prévoyez environ 1,5 Go libres sur la Vita pour la copie intermédiaire.

1. Dans VitaShell, créez `ux0:data/TOIR-JP/`. Allez dans `ux0:app/` (ou `gro0:app/` pour une cartouche), placez le curseur sur `PCSG00009` et choisissez **Triangle → Ouvrir décrypté** (*Open decrypted*).
2. Dans cette vue, sélectionnez `eboot.bin` et `toidata_release.l7c`, puis **Triangle → Copier** (*Copy*). Dans `ux0:data/TOIR-JP/`, choisissez **Triangle → Coller** (*Paste*). Attendez la fin de la copie.
3. Appuyez sur **START**, réglez **Bouton SELECT** sur **USB** et choisissez le périphérique correspondant à `ux0:` (carte mémoire ou SD2Vita). Fermez les paramètres, branchez le câble et appuyez sur **SELECT**.
4. Sur le PC, ouvrez `data/TOIR-JP/` sur le lecteur de la Vita. Copiez les deux fichiers dans un dossier `TOIR-JP` sur le PC. Éjectez le lecteur et quittez le mode USB.

</details>

**Vérifier la copie sur le PC**

Dans `TOIR-JP`, le fichier `toidata_release.l7c` doit faire **1 475 397 012 octets**. Si un transfert a échoué, recommencez la copie du fichier concerné avant de continuer. Gardez les deux originaux japonais.

### 2. Appliquer le patch

Dans le **[patcher français](https://lolerki.github.io/tales-of-innocence-R-fr/patcher/)**, sélectionnez `eboot.bin` et `toidata_release.l7c` dans `TOIR-JP`. Appliquez le patch et enregistrez les deux fichiers français à part. Pour une installation hors ligne, utilisez le [lanceur Windows](#windows) du ZIP **Déchiffré sur PS Vita**.

### 3. Installer les fichiers français

Jeu fermé et [rePatch actif](https://github.com/dots-tb/rePatch-reDux0/wiki/Usage-%28GENERAL%29), sauvegardez tout ancien patch. Transférez les deux fichiers **français** sur la Vita **par FTP ou USB**, aux emplacements suivants :

```text
ux0:rePatch/PCSG00009/eboot.bin
ux0:rePatch/PCSG00009/toidata_release.l7c
```

**Gardez le jeu japonais installé.** Ne modifiez pas `ux0:app/`. Pour revenir au japonais, mettez le dossier `PCSG00009` de `rePatch` de côté, jeu fermé.

<a id="vita3k-pc"></a>
## Vita3K sur PC

1. Fermez le jeu. Dans Vita3K, cliquez sur **Open** en haut à gauche pour retrouver le [dossier de stockage](https://vita3k.org/faq#emulator-installed-files), puis ouvrez `ux0/app/PCSG00009/`.
2. Sauvegardez `eboot.bin` et `toidata_release.l7c` hors de ce dossier.
3. Sélectionnez ces deux fichiers dans le **[patcher français](https://lolerki.github.io/tales-of-innocence-R-fr/patcher/)**. Appliquez le patch, puis enregistrez les deux résultats à part. Autre possibilité : le [lanceur Windows](#windows) avec le ZIP **Déchiffré sur PC**.
4. Remplacez uniquement les deux fichiers du même nom dans `ux0/app/PCSG00009/`. Relancez le jeu. Pour revenir au japonais, restaurez les originaux.

<a id="mise-a-jour"></a>
## Mettre à jour le patch

Le [patcher web](https://lolerki.github.io/tales-of-innocence-R-fr/patcher/) reconnaît **toutes les versions françaises depuis la 1.0**. Vous pouvez sauter autant de mises à jour que nécessaire.

1. Fermez le jeu. Sélectionnez `eboot.bin` et `toidata_release.l7c` de votre installation française dans le patcher. Sur PS Vita, prenez-les dans `ux0:rePatch/PCSG00009/` ; sur Vita3K, dans `ux0/app/PCSG00009/`.
2. Cliquez sur **Appliquer le patch français**. Le navigateur affiche la version détectée et prépare directement la dernière version. Si vous avez conservé un ancien `eboot.bin` français, l’outil le met aussi à jour dès qu’il le reconnaît.
3. Enregistrez les deux fichiers à part, puis remplacez les deux anciens dans le même dossier du jeu.

Avec le **lanceur Windows ou UniPatcher**, repartez des deux originaux japonais déchiffrés. Chaque ZIP est autonome.

<a id="windows"></a>
## Lanceur Windows 64 bits, hors ligne

1. Sur la [page de téléchargement](https://github.com/lolerki/tales-of-innocence-R-fr/releases/latest), choisissez **un seul ZIP** selon la provenance des fichiers japonais : **Déchiffré sur PS Vita** pour VitaShell, **Déchiffré sur PC** pour Vita3K ou une extraction réalisée sur ordinateur.
2. Extrayez tout le ZIP. Placez les deux fichiers japonais déchiffrés dans `1_Jeu_japonais`.
3. Double-cliquez sur `2_Appliquer_le_patch.bat`. Attendez **Patch termine**.
4. Le dossier `PCSG00009` créé à côté du lanceur contient les deux fichiers français. Suivez la dernière étape du guide pour votre support. Le `LISEZ-MOI.txt` détaille aussi les méthodes d’extraction.

<a id="depannage"></a>
## Besoin d’aide ?

- **Fichier manquant ou incompatible** : vérifiez la provenance des deux fichiers. L’archive japonaise complète `toidata_release.l7c` attendue fait **1 475 397 012 octets**. Une taille correcte ne suffit pas à garantir l’intégrité du fichier. Ne désactivez pas les contrôles.
- **Espace insuffisant ou navigateur incompatible** : libérez de l’espace, quittez la navigation privée ou utilisez le lanceur Windows ou UniPatcher. [Guide d’extraction de Vita3K](https://vita3k.org/quickstart#dumping).
- **Le jeu est toujours en japonais** : vérifiez le dossier de stockage actif et les deux noms de fichiers. Évitez les doubles dossiers `PCSG00009/PCSG00009/`.

Demandez de l’aide sur [Discord](https://discord.gg/9rVbUEspWB) ou [GitHub](https://github.com/lolerki/tales-of-innocence-R-fr/issues/new/choose). Indiquez la version du patch, votre appareil, la version de Vita3K si nécessaire, l’étape et le message exact. Si le patcher affiche **Détails techniques**, vous pouvez y copier les empreintes SHA-256 pour aider au diagnostic. Ne partagez pas les fichiers du jeu.
