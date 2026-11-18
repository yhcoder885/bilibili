#!/usr/bin/env python3
"""Build and sign the offline Android edition with stock Android SDK tools."""
import argparse
import os
import secrets
import shutil
import subprocess
import tempfile
import zipfile
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit


HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
KEY_DIR = Path.home() / '.local' / 'share' / 'ashtide-signing'


class LocalFiles(HTMLParser):
    def __init__(self):
        super().__init__()
        self.files = set()

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == 'link':
            value = attrs.get('href')
        else:
            value = attrs.get('src')
        if not value:
            return
        url = urlsplit(value)
        if url.scheme == 'data':
            return
        if url.netloc or url.scheme:
            raise ValueError(f'External asset in offline entry: {value}')
        if url.path:
            self.files.add(unquote(url.path.lstrip('/')))


def run(*args, env=None):
    subprocess.run([str(arg) for arg in args], check=True, env=env)


def signing(env, initialize):
    key = Path(env.get('ASHTIDE_KEYSTORE', KEY_DIR / 'release.p12')).expanduser().resolve()
    alias = env.get('ASHTIDE_KEY_ALIAS', 'ashtide')
    password_file = Path(env.get('ASHTIDE_PASSWORD_FILE', KEY_DIR / 'store-password')).expanduser().resolve()
    if key.is_relative_to(ROOT) or password_file.is_relative_to(ROOT):
        raise SystemExit('Keep signing credentials outside the game repository.')
    if not env.get('ASHTIDE_STORE_PASSWORD'):
        if password_file.exists():
            env['ASHTIDE_STORE_PASSWORD'] = password_file.read_text().strip()
        elif initialize and not key.exists():
            password_file.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
            password = secrets.token_urlsafe(36)
            with os.fdopen(os.open(password_file, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600), 'w') as out:
                out.write(password + '\n')
            env['ASHTIDE_STORE_PASSWORD'] = password
        else:
            raise SystemExit('Set ASHTIDE_STORE_PASSWORD or ASHTIDE_PASSWORD_FILE for the existing release key.')
    if not key.exists():
        if not initialize:
            raise SystemExit('No release key found. Use --init-key for the first release only.')
        key.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
        run('keytool', '-genkeypair', '-keystore', key, '-storetype', 'PKCS12', '-alias', alias,
            '-storepass:env', 'ASHTIDE_STORE_PASSWORD', '-keyalg', 'RSA', '-keysize', '3072',
            '-validity', '10000', '-dname', 'CN=ASHTIDE Release', env=env)
        key.chmod(0o600)
    return key, alias


def game_assets(target, esbuild):
    target.mkdir(parents=True)
    html = (ROOT / 'index.html').read_text()
    parser = LocalFiles()
    parser.feed(html)
    # The bridge is loaded before the original game scripts, under this APK's private origin.
    extra = '<script src="android-compat.js"></script><link rel="stylesheet" href="android-compat.css">'
    if '</head>' not in html:
        raise ValueError('Missing document head in game entry.')
    (target / 'index.html').write_text(html.replace('</head>', extra + '</head>', 1))
    shutil.copyfile(HERE / 'compat.js', target / 'android-compat.js')
    shutil.copyfile(HERE / 'compat.css', target / 'android-compat.css')
    assets = ROOT / 'assets'
    if assets.exists():
        for path in assets.rglob('*'):
            if path.is_file():
                parser.files.add(str(path.relative_to(ROOT)))
    for name in sorted(parser.files):
        source = (ROOT / name).resolve()
        if not source.is_relative_to(ROOT) or not source.is_file():
            raise ValueError(f'Missing local resource: {name}')
        dest = target / name
        dest.parent.mkdir(parents=True, exist_ok=True)
        if source.suffix == '.js':
            run(esbuild, source, '--target=chrome65', '--charset=utf8', '--log-level=warning', f'--outfile={dest}')
        else:
            shutil.copyfile(source, dest)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--init-key', action='store_true', help='Create the first release key if it is missing')
    parser.add_argument('--inspect', action='store_true', help='Enable WebView debugging for a separate test APK')
    parser.add_argument('--output', type=Path, default=ROOT / 'release' / 'ASHTIDE.apk')
    args = parser.parse_args()
    env = os.environ.copy()
    if env.get('JAVA_HOME'):
        env['PATH'] = str(Path(env['JAVA_HOME']) / 'bin') + os.pathsep + env['PATH']
    sdk_path = env.get('ANDROID_HOME') or env.get('ANDROID_SDK_ROOT')
    if not sdk_path:
        raise SystemExit('Set ANDROID_HOME to the Android SDK directory.')
    sdk = Path(sdk_path)
    tools = sdk / 'build-tools' / env.get('ASHTIDE_BUILD_TOOLS', '35.0.0')
    framework = sdk / 'platforms' / 'android-35' / 'android.jar'
    esbuild = env.get('ASHTIDE_ESBUILD') or shutil.which('esbuild')
    if not esbuild:
        raise SystemExit('Install esbuild 0.25.12 or set ASHTIDE_ESBUILD to its executable.')
    key, alias = signing(env, args.init_key)
    output = args.output.resolve()
    if args.inspect and output == ROOT / 'release' / 'ASHTIDE.apk':
        parser.error('Give --inspect a separate --output path.')
    output.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(prefix='.ashtide-apk-', dir=output.parent) as tmp:
        work = Path(tmp)
        classes, dex = work / 'classes', work / 'dex'
        classes.mkdir()
        dex.mkdir()
        game_assets(work / 'assets' / 'game', esbuild)
        run(tools / 'aapt2', 'compile', '--dir', HERE / 'res', '-o', work / 'res.zip')
        unsigned = work / 'unsigned.apk'
        manifest = HERE / 'AndroidManifest.xml'
        if args.inspect:
            debug_xml = manifest.read_text().replace('<application ', '<application android:debuggable="true" ', 1)
            manifest = work / 'AndroidManifest.xml'
            manifest.write_text(debug_xml)
        run(tools / 'aapt2', 'link', '-o', unsigned, '-I', framework, '--manifest', manifest,
            '-A', work / 'assets', '-R', work / 'res.zip', '--no-auto-version', '--auto-add-overlay')
        run('javac', '--release', '8', '-encoding', 'UTF-8', '-classpath', framework, '-d', classes,
            *sorted((HERE / 'src').rglob('*.java')), env=env)
        run(tools / 'd8', '--min-api', '28', '--lib', framework, '--output', dex,
            *sorted(classes.rglob('*.class')), env=env)
        with zipfile.ZipFile(unsigned, 'a', compression=zipfile.ZIP_DEFLATED) as file:
            for path in sorted(dex.glob('*.dex')):
                file.write(path, path.name)
        aligned, signed = work / 'aligned.apk', work / 'signed.apk'
        run(tools / 'zipalign', '-f', '4', unsigned, aligned)
        run(tools / 'apksigner', 'sign', '--ks', key, '--ks-key-alias', alias, '--ks-pass',
            'env:ASHTIDE_STORE_PASSWORD', '--v2-signing-enabled', 'true', '--v3-signing-enabled', 'true',
            '--v4-signing-enabled', 'false', '--out', signed, aligned, env=env)
        run(tools / 'apksigner', 'verify', '--verbose', '--min-sdk-version', '24', '--print-certs', signed, env=env)
        run(tools / 'zipalign', '-c', '4', signed)
        os.replace(signed, output)
    print(f'{output} ({output.stat().st_size:,} bytes)')


if __name__ == '__main__':
    main()
