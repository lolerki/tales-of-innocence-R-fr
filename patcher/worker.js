// Adaptateur pour le moteur xdelta-wasm de Kotcrab. Le jeu reste sur l'appareil.
import createXdelta3Module from './vendor/xdelta3.js';
import './vendor/sha256.umd.min.js';

const BOOT = 'eboot.bin';
const DATA = 'toidata_release.l7c';
const block = 1024 * 1024;
const reader = new FileReaderSync();
const cancellation = new AbortController();
let lastProgress;
function progress(text, value) {
    const percent = Math.floor(value);
    if (lastProgress !== text + percent) {
        postMessage({ text, percent });
        lastProgress = text + percent;
    }
}

class PatchError extends Error {
    constructor(message, checks) {
        super(message);
        this.checks = checks;
    }
}

function read(file, offset, length) {
    const bytes = reader.readAsArrayBuffer(file.slice(offset, offset + length));
    return new Uint8Array(bytes);
}

async function chunk(file, offset) {
    cancellation.signal.throwIfAborted();
    return new Uint8Array(await file.slice(offset, offset + 8 * block).arrayBuffer());
}

async function digest(file) {
    const hash = await hashwasm.createSHA256();
    for (let offset = 0; offset < file.size; offset += 8 * block) {
        hash.update(await chunk(file, offset));
        if (file.size > 8 * block) {
            progress('Vérification de la version française…', 20 * offset / file.size);
        }
    }
    return hash.digest();
}

// La taille seule ne distingue ni un eboot français d'un eboot PC, ni la 1.4 de la 1.6.
async function identify(config, boot, data) {
    const versions = Object.entries({ [config.version]: config.output, ...config.updates });
    const bootHash = await digest(boot);
    // Un même exécutable peut être commun à plusieurs versions françaises.
    const bootMatches = versions.filter(([, files]) => files[BOOT].sha256 === bootHash);
    const boots = bootMatches.map(([version]) => version).sort((a, b) => a.localeCompare(b, 'fr', { numeric: true }));
    if (data.size === config.originalBytes) {
        if (boots.length) {
            throw new PatchError('Cet eboot.bin est déjà en français. Choisissez les deux originaux japonais ensemble.');
        }
        return null;
    }
    const dataHash = await digest(data);
    const dataMatch = versions.find(([, files]) => files[DATA].sha256 === dataHash);
    const version = dataMatch?.[0];
    const bootOK = boots.length > 0;
    if (bootOK && version && !(version === config.version && boots.includes(config.version))) {
        // Une ancienne installation peut n’avoir remplacé que le .l7c.
        // Chaque delta doit correspondre à l’empreinte de sa propre source.
        return { version, boots, bootPatch: bootMatches[0][1][BOOT].patch, dataPatch: dataMatch[1][DATA].patch };
    }
    const bootStatus = bootOK ? `exécutable français reconnu (${boots.join(', ')}).`
        : version ? `incompatible avec la version ${version}.` : 'aucune version française reconnue.';
    const checks = [
        { name: BOOT, hash: bootHash, ok: bootOK, status: bootStatus },
        { name: DATA, hash: dataHash, ok: !!version,
          status: version ? `version française ${version} reconnue.` : 'aucune version française reconnue.' }
    ];
    if (version === config.version && bootOK) {
        throw new PatchError(`Ces deux fichiers sont déjà en français en version ${version}. Vous pouvez jouer !`, checks);
    }
    const advice = version ? `Reprenez eboot.bin dans le dossier PCSG00009 créé par le patch ${version}.`
        : bootOK ? 'Reprenez toidata_release.l7c dans le dossier PCSG00009 créé par le même patch français.'
        : 'Choisissez les deux fichiers issus de la même installation française.';
    throw new PatchError(`${advice} Sinon, utilisez vos deux originaux japonais déchiffrés.`, checks);
}

async function download(config, name, start, end) {
    const spec = config.patches[name];
    const label = 'Téléchargement du correctif…';
    progress(label, start);
    try {
        const response = await fetch(`./deltas/${name}?v=${config.version}`, {
            credentials: 'omit', signal: cancellation.signal
        });
        if (!response.ok) throw new Error();
        const stream = response.body.getReader();
        const patch = new Uint8Array(spec.octets);
        const hash = await hashwasm.createSHA256();
        let length = 0;
        while (true) {
            const { value, done } = await stream.read();
            if (done) break;
            patch.set(value, length);
            hash.update(value);
            length += value.length;
            progress(label, start + (end - start) * length / spec.octets);
        }
        if (length !== spec.octets || hash.digest() !== spec.sha256) throw new Error();
        return patch;
    } catch {
        throw new PatchError('Le téléchargement du correctif a échoué ou est incomplet. Vérifiez votre connexion, puis réessayez.');
    }
}

async function decode(file, patch, write, local) {
    const module = await createXdelta3Module({ print: () => {} });
    module.readSource = (buffer, offset, size) => {
        if (local) return local.read(module.HEAP8.subarray(buffer, buffer + size), { at: Number(offset) });
        const bytes = read(file, Number(offset), size);
        module.HEAP8.set(bytes, buffer);
        return bytes.length;
    };
    module.readPatch = (buffer, offset, size) => {
        const bytes = patch.subarray(Number(offset), Number(offset) + size);
        module.HEAP8.set(bytes, buffer);
        return bytes.length;
    };
    module.outputFile = (buffer, size) => write(new Uint8Array(module.HEAP8.buffer, buffer, size));
    module.reportError = () => {};
    // Petits blocs pour les accès dispersés du delta composé. Ne jamais ignorer les checksums.
    if (module.callMain([String(local ? 16384 : block), local ? '64' : '8', 'false']) !== 0) {
        throw new PatchError(`${file.name} est incompatible. Vérifiez la copie japonaise et son déchiffrement.`);
    }
}

async function generate(folder, name, source, patch, expected, start, end, local = null) {
    const file = await folder.getFileHandle(name, { create: true });
    const hash = await hashwasm.createSHA256();
    const output = await file.createSyncAccessHandle();
    let written = 0;
    function write(bytes) {
        if (written + bytes.length > expected.octets) throw new PatchError(`Taille inattendue pour ${name}.`);
        hash.update(bytes);
        if (output.write(bytes, { at: written }) !== bytes.length) {
            throw new PatchError('Écriture interrompue. Libérez de l’espace sur votre appareil, puis réessayez.');
        }
        written += bytes.length;
        progress(`Préparation de ${name}…`, start + (end - start) * written / expected.octets);
    }
    try {
        // Restituer les deux fichiers, même si seul l’un des deux doit être modifié.
        if (patch) await decode(source, patch, write, local);
        else {
            for (let offset = 0; offset < source.size; offset += 8 * block) {
                write(await chunk(source, offset));
            }
        }
        output.flush();
        if (output.getSize() !== expected.octets || hash.digest() !== expected.sha256) {
            throw new PatchError(`La vérification finale de ${name} a échoué. Reprenez les deux fichiers japonais d’origine.`);
        }
    } finally {
        output.close();
    }
}

// Le delta japonais fait plus d'un million de copies, souvent de quelques octets.
// Lire une fois le jeu séquentiellement évite autant d'allers-retours avec le
// sélecteur de fichiers Android. Libérer cette copie avant l'enregistrement final.
async function fromJapanese(folder, data, patch, expected) {
    const name = 'source.tmp';
    const scratch = await folder.getFileHandle(name, { create: true });
    const local = await scratch.createSyncAccessHandle();
    try {
        for (let offset = 0; offset < data.size; offset += 8 * block) {
            const bytes = await chunk(data, offset);
            if (local.write(bytes, { at: offset }) !== bytes.length) {
                throw new PatchError('Espace temporaire insuffisant pour préparer les données du jeu.');
            }
            progress('Lecture du jeu japonais…', 25 + 15 * (offset + bytes.length) / data.size);
        }
        await generate(folder, DATA, data, patch, expected, 40, 100, local);
    } finally {
        local.close();
        await folder.removeEntry(name);
    }
}

onmessage = async ({ data: { cancel, config, boot, data, folder } }) => {
    if (cancel) {
        cancellation.abort();
        return;
    }
    try {
        if (!('createSyncAccessHandle' in FileSystemFileHandle.prototype)) {
            throw new PatchError('Ce navigateur ne permet pas de préparer les fichiers sur disque. Utilisez Chrome à jour ou la méthode hors ligne.');
        }
        progress('Vérification des fichiers…', 0);
        const update = await identify(config, boot, data);
        if (update) {
            postMessage({ identified: update });
            const bootPatch = update.bootPatch ? await download(config, update.bootPatch, 20, 21) : null;
            await generate(folder, BOOT, boot, bootPatch, config.output[BOOT], 21, 22);
            const dataPatch = update.dataPatch ? await download(config, update.dataPatch, 22, 25) : null;
            await generate(folder, DATA, data, dataPatch, config.output[DATA], 25, 100);
        } else {
            const bootPatch = await download(config, config.bootPatch[boot.size], 0, 3);
            await generate(folder, BOOT, boot, bootPatch, config.output[BOOT], 3, 5);
            const dataPatch = await download(config, `${DATA}.xdelta`, 5, 25);
            await fromJapanese(folder, data, dataPatch, config.output[DATA]);
        }
        postMessage({ done: true, update });
    } catch (e) {
        let error = 'Traitement interrompu. Gardez cet onglet ouvert ou essayez la méthode hors ligne.';
        if (e instanceof PatchError) error = e.message;
        if (e.name === 'QuotaExceededError') error = 'Espace temporaire insuffisant. Libérez de la place, puis réessayez hors navigation privée.';
        if (e.name === 'NotReadableError') error = 'Un fichier n’est plus accessible. Sélectionnez à nouveau les deux fichiers sur votre appareil.';
        postMessage({ error, checks: e.checks });
    }
};
