"""Construire Pages avec les seuls correctifs du ZIP PC, sans déposer le jeu dans Git."""
import hashlib
import json
import shutil
import sys
import zipfile
from pathlib import Path

root = Path(__file__).resolve().parents[1]
src = root / 'patcher'
config = json.loads((src / 'version.json').read_text(encoding='utf-8'))
version = config['version']
archive = Path(sys.argv[1]) / f'Tales-of-Innocence-R-FR-v{version}-Dechiffre-sur-PC.zip'
site = Path(sys.argv[2])
site.mkdir(exist_ok=True)
target = site / 'patcher'
(target / 'deltas').mkdir(exist_ok=True, parents=True)
(site / 'images').mkdir(exist_ok=True)
shutil.copyfile(root / 'images/ecran-titre.jpg', site / 'images/ecran-titre.jpg')
for name in ['index.html', 'style.css', 'version.json', 'patcher.js', 'worker.js']:
    shutil.copyfile(src / name, target / name)
shutil.copytree(src / 'vendor', target / 'vendor', dirs_exist_ok=True)
updates = {spec['patch'] for files in config['updates'].values()
           for spec in files.values() if 'patch' in spec}
originals = {*config['bootPatch'].values(), 'toidata_release.l7c.xdelta'}
if updates & originals or updates | originals != config['patches'].keys():
    raise ValueError('Liste de correctifs incohérente')
with zipfile.ZipFile(archive) as z:
    for name, spec in config['patches'].items():
        if Path(name).name != name or not name.endswith('.xdelta'):
            raise ValueError(name)
        patch = (src / name).read_bytes() if name in updates else z.read('patch/' + name)
        if len(patch) != spec['octets'] or hashlib.sha256(patch).hexdigest() != spec['sha256']:
            raise ValueError(f'Correctif non conforme : {name}')
        (target / 'deltas' / name).write_bytes(patch)
(site / 'index.html').write_text(
    '<!doctype html><html lang="fr"><meta charset="utf-8"><title>Tales of Innocence R</title>'
    '<meta http-equiv="refresh" content="0;url=./patcher/"><a href="./patcher/">Patch français</a></html>',
    encoding='utf-8')
print(f'Site v{version} préparé dans {site}.')
