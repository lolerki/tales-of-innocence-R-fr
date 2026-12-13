const $ = id => document.getElementById(id);
const names = { boot: 'eboot.bin', data: 'toidata_release.l7c' };
const selected = {};
const temp = 'toir-fr-PCSG00009';
let config;
let dataSizes;
let root;

function warning(text = '', checks = []) {
    $('checks').replaceChildren();
    for (const { name, status, ok } of checks) {
        const line = document.createElement('p');
        const file = document.createElement('b');
        file.textContent = name;
        line.append(file, ` : ${status}`);
        line.className = ok ? 'compatible' : 'incompatible';
        $('checks').append(line);
    }
    $('message').textContent = text;
    $('error').hidden = !text;
    $('hint').hidden = checks.length > 0;
    $('technical').open = false;
    $('technical').hidden = !checks.length;
    $('hashes').textContent = checks.map(({ name, hash }) => `${name}\n${hash}`).join('\n\n');
    $('copy').hidden = !navigator.clipboard?.writeText;
    $('copy-status').textContent = '';
}

$('copy').onclick = async () => {
    try {
        await navigator.clipboard.writeText($('hashes').textContent);
        $('copy-status').textContent = 'Empreintes copiées.';
    } catch {
        $('copy-status').textContent = 'Sélectionnez les empreintes ci-dessus pour les copier manuellement.';
    }
};

function refresh() {
    for (const [id, file] of Object.entries(selected)) {
        const label = $(id).parentElement;
        label.classList.toggle('chosen', !!file);
        label.querySelector('.choose').textContent = file ? 'Changer' : 'Choisir';
        label.querySelector('small').textContent = file
            ? `${file.size.toLocaleString('fr-FR')} octets`
            : (id === 'boot' ? 'Exécutable du jeu' : 'Données du jeu');
    }
    const data = selected.data;
    $('apply').disabled = !(selected.boot && data);
    $('hint').textContent = !data && !selected.boot ? 'Sélectionnez les deux fichiers du jeu, pas un ZIP, un .pkg ou un .xdelta.'
        : !data ? 'Choisissez aussi toidata_release.l7c dans le même dossier.'
        : !selected.boot ? 'Choisissez aussi eboot.bin dans le même dossier.'
        : data.size === config.originalBytes ? 'Première installation · environ 68 Mo à télécharger.'
        : 'Le patcher vérifiera les deux fichiers pour identifier votre version française.';
}

async function choose(files, origin) {
    if ($('sources').disabled || !files.length) return;
    $('sources').disabled = true;
    $('apply').disabled = true;
    warning();
    let active = origin;
    try {
        const picked = {};
        for (const file of files) {
            const id = Object.keys(names).find(key => names[key] === file.name.toLowerCase());
            if (!id || picked[id]) throw new Error('Choisissez eboot.bin et toidata_release.l7c une seule fois chacun, sans ZIP ni fichier .xdelta.');
            active = id;
            if (id === 'boot' && !config.bootPatch[file.size]) {
                throw new Error('Taille de eboot.bin non reconnue. Vérifiez que le fichier déchiffré est complet (834 016 ou 1 543 133 octets).');
            }
            if (id === 'data' && !dataSizes.has(file.size)) {
                throw new Error(`Taille de toidata_release.l7c non reconnue (${file.size.toLocaleString('fr-FR')} octets). Choisissez le fichier complet du jeu japonais déchiffré ou de votre installation française.`);
            }
            const signature = await file.slice(0, 4).text();
            if (signature !== (id === 'boot' ? 'SCE\0' : 'L7CA')) {
                throw new Error(`${names[id]} n’est pas reconnu. Vérifiez le déchiffrement de votre copie japonaise.`);
            }
            picked[id] = file;
        }
        Object.assign(selected, picked);
    } catch (e) {
        if (active) selected[active] = null;
        warning(e instanceof DOMException ? 'Lecture impossible. Copiez les fichiers dans un dossier accessible avant de les sélectionner.' : e.message);
    } finally {
        $('sources').disabled = false;
        refresh();
    }
}

for (const id of Object.keys(names)) {
    $(id).onchange = () => {
        const files = Array.from($(id).files);
        $(id).value = '';
        choose(files, id);
    };
}
document.ondragover = event => {
    event.preventDefault();
    $('sources').classList.add('over');
};
document.ondragleave = () => $('sources').classList.remove('over');
document.ondrop = event => {
    event.preventDefault();
    $('sources').classList.remove('over');
    choose(Array.from(event.dataTransfer.files));
};

function updateMessage({ version, boots }, verified) {
    let message = version === config.version ? `Les données sont déjà en version ${version}.`
        : verified ? `Mise à jour ${version} → ${config.version} vérifiée.`
        : `Version française ${version} détectée → mise à jour vers la ${config.version}.`;
    if (!boots.includes(version)) {
        const status = boots.includes(config.version) ? 'déjà à jour'
            : verified ? 'mis à jour et vérifié' : 'mise à jour en cours';
        message += ` eboot.bin (${boots.join(', ')}) : ${status}.`;
    }
    return message;
}

function run(folder) {
    const worker = new Worker('./worker.js?rev=3', { type: 'module' });
    return new Promise((resolve, reject) => {
        let cancelled = false;
        $('cancel').disabled = false;
        worker.onmessage = ({ data }) => {
            if (data.done || data.error) return resolve(cancelled ? null : data);
            if (cancelled) return;
            if (data.identified) {
                $('hint').textContent = updateMessage(data.identified, false);
                return;
            }
            $('status').textContent = `${data.text} ${data.percent} %`;
            document.querySelector('progress').value = data.percent;
        };
        worker.onerror = () => reject(new Error('Le moteur de patch n’a pas pu démarrer. Rechargez la page dans un navigateur récent.'));
        $('cancel').onclick = () => {
            // Attendre la fermeture des fichiers dans le worker avant de nettoyer.
            cancelled = true;
            $('cancel').disabled = true;
            $('status').textContent = 'Annulation et libération de l’espace temporaire…';
            worker.postMessage({ cancel: true });
        };
        worker.postMessage({ ...selected, config, folder });
    }).finally(() => {
        worker.terminate();
        $('cancel').onclick = null;
    });
}

// Ne proposer que des copies vérifiées. Refuser toute destination PCSG00009 existante.
async function saveBoth(files) {
    $('save').disabled = $('finish').disabled = true;
    try {
        const parent = await window.showDirectoryPicker({ mode: 'readwrite' });
        if (parent.name.toUpperCase() === 'PCSG00009') {
            throw new Error('Sélectionnez un dossier de travail hors du jeu.');
        }
        for await (const name of parent.keys()) {
            if (name.toUpperCase() === 'PCSG00009') {
                throw new Error('PCSG00009 existe déjà ici. Choisissez un autre emplacement pour préserver vos fichiers.');
            }
        }
        const dest = await parent.getDirectoryHandle('PCSG00009', { create: true });
        for (const file of files) {
            $('save-status').textContent = `Enregistrement de ${file.name}…`;
            const target = await dest.getFileHandle(file.name, { create: true });
            if ((await target.getFile()).size) throw new Error('Un fichier existe déjà. Choisissez un autre dossier.');
            const stream = await target.createWritable();
            await file.stream().pipeTo(stream);
            if ((await target.getFile()).size !== file.size) throw new Error('Copie incomplète. Choisissez un autre emplacement.');
        }
        $('save-status').textContent = 'Les deux fichiers ont été enregistrés dans PCSG00009.';
    } catch (e) {
        if (e.name !== 'AbortError') {
            $('save-status').textContent = e instanceof DOMException
                ? 'Enregistrement impossible. Vérifiez l’espace disponible ou téléchargez les deux fichiers séparément.'
                : e.message;
        }
    } finally {
        $('save').disabled = $('finish').disabled = false;
    }
}

async function offerFiles(folder, update) {
    const files = [];
    for (const name of Object.values(names)) {
        const handle = await folder.getFileHandle(name);
        files.push(await handle.getFile());
    }
    $('summary').textContent = update ? updateMessage(update, true)
        : `Patch ${config.version} vérifié. Enregistrez les deux fichiers.`;
    if (window.showDirectoryPicker) {
        $('save').hidden = false;
        $('save').onclick = () => saveBoth(files);
        $('save-status').textContent = 'Choisissez un emplacement hors du jeu, ou téléchargez chaque fichier :';
    }
    for (const file of files) {
        const link = document.createElement('a');
        link.download = file.name;
        link.href = URL.createObjectURL(file);
        link.textContent = `Télécharger ${file.name}`;
        $('links').append(link);
    }
    $('selection').hidden = true;
    $('result').hidden = false;
    $('ready').focus();
    await new Promise(resolve => { $('finish').onclick = resolve; });
    for (const link of $('links').children) URL.revokeObjectURL(link.href);
    $('links').replaceChildren();
    $('save').onclick = $('finish').onclick = null;
    selected.boot = selected.data = null;
}

async function clean() {
    try {
        await root.removeEntry(temp, { recursive: true });
    } catch (e) {
        if (e.name !== 'NotFoundError') throw e;
    }
}

// Le verrou couvre aussi le temps d'enregistrement : un autre onglet ne peut pas
// supprimer les fichiers en cours d'utilisation. Reprendre le nettoyage après fermeture.
function exclusive(task) {
    return navigator.locks.request(temp, { ifAvailable: true }, async lock => {
        if (!lock) throw new Error('Le patcher est déjà ouvert dans un autre onglet. Terminez-y l’opération avant de réessayer.');
        await clean();
        if (task) {
            try { await task(); } finally { await clean(); }
        }
    });
}

$('apply').onclick = async () => {
    warning();
    $('sources').disabled = $('apply').hidden = true;
    $('running').hidden = false;
    $('status').textContent = 'Préparation…';
    document.querySelector('progress').value = 0;
    try {
        await exclusive(async () => {
            const folder = await root.getDirectoryHandle(temp, { create: true });
            const result = await run(folder);
            if (result?.error) warning(result.error, result.checks);
            else if (result) await offerFiles(folder, result.update);
        });
    } catch (e) {
        warning(e instanceof DOMException ? `Stockage temporaire indisponible (${e.name}). Rechargez la page ou utilisez la méthode hors ligne.` : e.message);
    } finally {
        $('sources').disabled = $('selection').hidden = $('apply').hidden = false;
        $('result').hidden = $('running').hidden = true;
        refresh();
        if (!$('error').hidden) $('feedback').scrollIntoView({ block: 'nearest' });
    }
};

async function init() {
    if (!window.isSecureContext || !navigator.storage?.getDirectory || !navigator.locks ||
        !window.Worker || !window.WebAssembly || !window.FileSystemFileHandle) {
        warning('Ce navigateur ne permet pas le traitement local des gros fichiers. Essayez Chrome à jour ou consultez le guide pour la méthode hors ligne.');
        return;
    }
    try {
        config = await (await fetch('./version.json?rev=2', { cache: 'no-cache' })).json();
        dataSizes = new Set([config.originalBytes, config.output[names.data].octets,
            ...Object.values(config.updates).map(files => files[names.data].octets)]);
        $('version').textContent = `v${config.version}`;
        root = await navigator.storage.getDirectory();
        await exclusive();
        $('sources').disabled = false;
    } catch (e) {
        warning(e.message?.includes('autre onglet') ? e.message : 'Initialisation impossible. Vérifiez la connexion et le stockage du navigateur, puis rechargez cette page hors navigation privée.');
    }
}
init();
