#!/usr/bin/env python3
"""Verify archived files, original PNG metadata, trial pairs and local document links."""
import argparse
import hashlib
import json
import re
import struct
import sys
import zlib
from pathlib import Path
from urllib.parse import unquote

ROOT = Path(__file__).resolve().parents[1]
MANIFEST = ROOT / 'manifests/files.json'


def files():
    return sorted(p for p in ROOT.rglob('*') if p.is_file() and p != MANIFEST
                  and not any(part in {'.git', '.scratch', '__pycache__', '.venv'}
                              for part in p.relative_to(ROOT).parts))


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def png_size(path):
    data = path.read_bytes()
    if data[:8] != b'\x89PNG\r\n\x1a\n':
        raise ValueError('PNG signature')
    offset = 8
    last = None
    while offset + 12 <= len(data):
        size = struct.unpack('>I', data[offset:offset + 4])[0]
        kind = data[offset + 4:offset + 8]
        payload = data[offset + 8:offset + 8 + size]
        expected = struct.unpack('>I', data[offset + 8 + size:offset + 12 + size])[0]
        if expected != zlib.crc32(kind + payload) & 0xffffffff:
            raise ValueError('PNG chunk CRC')
        offset += size + 12
        last = kind
        if kind == b'IEND':
            break
    if last != b'IEND' or offset != len(data):
        raise ValueError('PNG termination')
    return struct.unpack('>II', data[16:24])


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--write-manifest', action='store_true', help='Refresh file hashes before verification')
    args = parser.parse_args()
    if args.write_manifest:
        MANIFEST.parent.mkdir(exist_ok=True)
        entries = [{'path': p.relative_to(ROOT).as_posix(), 'bytes': p.stat().st_size,
                    'sha256': sha(p)} for p in files()]
        MANIFEST.write_text(json.dumps({'format_version': 1, 'files': entries},
                                      ensure_ascii=False, indent=2) + '\n')
    errors = []
    manifest = json.loads(MANIFEST.read_text())['files']
    for item in manifest:
        p = ROOT / item['path']
        if not p.is_file() or p.stat().st_size != item['bytes'] or sha(p) != item['sha256']:
            errors.append('Missing/changed file: ' + item['path'])
    expected = {item['path'] for item in manifest}
    actual = {p.relative_to(ROOT).as_posix() for p in files()}
    for name in sorted(actual - expected):
        errors.append('Unindexed file: ' + name)
    originals = ROOT / 'research/mj-collection-study'
    metadata = json.loads((originals / 'GoogleDrive原图元数据.json').read_text())
    if len(metadata) != 10:
        errors.append('Expected 10 original PNGs')
    for item in metadata:
        p = originals / item['local_path']
        try:
            if sha(p) != item['sha256'] or png_size(p) != (item['width'], item['height']):
                errors.append('Original metadata mismatch: ' + item['name'])
        except (ValueError, OSError, struct.error) as error:
            errors.append('Original verification failed: ' + item['name'] + ': ' + str(error))
    trials = json.loads((ROOT / 'manifests/experiments.json').read_text())
    if [item['number'] for item in trials] != list(range(1, 21)):
        errors.append('Expected trials 1 through 20 exactly once')
    for trial in trials:
        for field in ('image', 'prompt'):
            if sha(ROOT / trial[field]) != trial[field + '_sha256']:
                errors.append(f'Trial {trial["number"]} {field} hash mismatch')
        if png_size(ROOT / trial['image']) != (trial['width'], trial['height']):
            errors.append(f'Trial {trial["number"]} dimensions mismatch')
    if (ROOT / trials[5]['prompt']).read_bytes() != (ROOT / trials[6]['prompt']).read_bytes():
        errors.append('Trial 06/07 prompts should be identical')
    provenance = json.loads((ROOT / 'manifests/provenance.json').read_text())['records']
    for entry in provenance:
        if sha(ROOT / entry['path']) != entry['archived_sha256']:
            errors.append('Provenance mismatch: ' + entry['path'])
    for p in files():
        if p.suffix != '.md':
            continue
        for target in re.findall(r'\[[^\]]*\]\(([^)]+)\)', p.read_text()):
            if '://' in target or target.startswith(('#', 'mailto:')):
                continue
            local = unquote(target.strip('<>').split('#')[0])
            if local and not (p.parent / local).exists():
                errors.append(f'Broken local link: {p.relative_to(ROOT)} -> {local}')
    print(json.dumps({'ok': not errors, 'file_count': len(manifest), 'originals': len(metadata),
                      'trials': len(trials), 'bytes': sum(x['bytes'] for x in manifest),
                      'errors': errors}, ensure_ascii=False, indent=2))
    return int(bool(errors))


if __name__ == '__main__':
    sys.exit(main())
