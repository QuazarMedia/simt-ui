"""Publication fixtures shared by the check_publication tests; every secret is assembled, never a literal repository leak."""
import hashlib
import io
import json
from pathlib import Path
import stat
import zipfile

import check_publication as audit


HEAD = 'a' * 40
PROJECT_ROOT = Path(audit.__file__).resolve().parents[1]
LEGAL_DOCUMENTS = {p: (PROJECT_ROOT / p).read_bytes() for p in
                   ('LICENSE', 'LICENSE-DOCS', 'NOTICE', 'app-ui/source-provenance.json')}
POM_LICENSE_XML = ('<licenses><license><name>Apache License, Version 2.0</name>'
                   '<url>https://www.apache.org/licenses/LICENSE-2.0.txt</url>'
                   '<distribution>repo</distribution></license></licenses>')


def digest(data):
    return hashlib.sha256(data).hexdigest()


def encoded(value):
    return json.dumps(value, sort_keys=True).encode()


def archive(entries, compression=zipfile.ZIP_STORED):
    result = io.BytesIO()
    with zipfile.ZipFile(result, 'w', compression=compression) as stream:
        for name, data in sorted(entries.items()):
            info = zipfile.ZipInfo(name, date_time=(1980, 1, 1, 0, 0, 0))
            info.create_system = 3
            info.external_attr = (stat.S_IFREG | 0o644) << 16
            info.compress_type = compression
            stream.writestr(info, data)
    return result.getvalue()


def aar(prefix, symbols=None):
    """An Android archive; with a `prefix` it carries one drawable and names it in R.txt."""
    entries = {'AndroidManifest.xml': '<manifest package="app.simt.ui"/>',
               'classes.jar': archive({'app/simt/ui/Example.class': b'compiled-code'})}
    if prefix:
        entries['R.txt'] = 'int drawable ' + prefix + 'example 0x0\n' if symbols is None else symbols
        entries['res/drawable/' + prefix + 'example.xml'] = '<vector/>'
    return archive(entries)


def secret():
    return 'gh' + 'p_' + 'sensitive' * 5


class Fixture:
    def __init__(self, base, version='1.2.3-SNAPSHOT'):
        self.root = Path(base).resolve()
        self.repo = self.root / 'build' / 'maven-repository'
        self.version = version
        self.actual = version.replace('SNAPSHOT', '20261117.123456-1')
        self.modules = {}
        self.paths = {}
        self.legal_entries = dict(LEGAL_DOCUMENTS)
        self.legal_zip = archive(self.legal_entries)
        for relative, data in self.legal_entries.items():
            self.put(relative, data)
        for target in audit.TARGETS:
            for key in audit.required_keys(target):
                self.paths[target, key] = 'app/simt/' + target + '/' + version + '/' + audit.logical_name(target, self.actual, key)
        for target in audit.TARGETS:
            library, platform = audit.ARTIFACTS[target]
            attrs = {'org.jetbrains.kotlin.platform.type': 'common'}
            if platform == 'android':
                attrs = {'org.jetbrains.kotlin.platform.type': 'androidJvm'}
            elif platform:
                attrs = {'org.jetbrains.kotlin.platform.type': 'native',
                         'org.jetbrains.kotlin.native.target': 'ios_arm64' if platform == 'iosarm64' else 'ios_simulator_arm64'}
            dependencies = [('org.jetbrains.kotlin', 'kotlin-stdlib', '2.4.21')]
            dependencies += [(audit.GROUP, name + ('-' + platform if platform else ''), version) for name in library.internal]
            variants = []
            for key in sorted(audit.required_keys(target) - {('', 'pom'), ('', 'module')}):
                classifier, extension = key
                if classifier == 'legal-notices':
                    self.write(target, key, self.legal_zip)
                    continue  # Required Maven attachment, deliberately no Gradle variant.
                if classifier == 'sources':
                    data = archive({'commonMain/app/simt/ui/Example.kt': 'package app.simt.ui\nclass Example'})
                elif classifier == 'javadoc':
                    data = archive({'index.html': '<html><body>Dokka documentation for app.simt.ui</body></html>',
                                    'app-ui/app.simt.ui/-example/index.html': '<html><body><h1>Example</h1>app.simt.ui API</body></html>'})
                elif extension == 'json':
                    data = encoded({'schemaVersion': '1.0', 'buildSystem': 'Gradle'})
                elif extension == 'aar':
                    data = aar(library.android_prefix)
                elif extension == 'klib':
                    data = archive({'default/manifest': 'compiler_version=2.4.21', 'default/ir/strings.knt': b'Example'})
                elif extension == 'kotlin_resources.zip':
                    data = archive({'composeResources/app.simt.ui/values/strings.xml': '<resources><string name="clear">Clear</string></resources>'})
                else:
                    data = archive({'META-INF/module.kotlin_metadata': b'metadata'})
                self.write(target, key, data)
                item = {'name': audit.logical_name(target, version, key), 'url': audit.logical_name(target, version, key),
                        'size': len(data), 'sha256': digest(data)}
                variants.append({'name': target + '-' + (classifier or extension), 'attributes': dict(attrs), 'files': [item],
                                 'dependencies': [{'group': group, 'module': module, 'version': {'requires': required}}
                                                  for group, module, required in dependencies]})
            component = {'group': audit.GROUP, 'module': target, 'version': version}
            if platform:
                component = self.link(library.name)
            self.modules[target] = {'formatVersion': '1.1', 'component': component, 'variants': variants}
            pom = ('<project><groupId>app.simt</groupId><artifactId>' + target + '</artifactId><version>' + version +
                   '</version>' + POM_LICENSE_XML + '<dependencies>' +
                   ''.join('<dependency><groupId>' + group + '</groupId><artifactId>' + module + '</artifactId><version>' +
                           required + '</version></dependency>' for group, module, required in dependencies) +
                   '</dependencies></project>').encode()
            self.write(target, ('', 'pom'), pom)
            if version.endswith('SNAPSHOT'):
                self.metadata(target)
        for library in audit.LIBRARIES:
            for target in library.targets[1:]:
                for variant in self.modules[target]['variants']:
                    self.modules[library.name]['variants'].append({'name': variant['name'], 'attributes': variant['attributes'],
                                                                   'available-at': self.link(target)})
        for target in audit.TARGETS:
            self.save_module(target)

    def link(self, target):
        return {'group': audit.GROUP, 'module': target, 'version': self.version,
                'url': '../../' + target + '/' + self.version + '/' + audit.logical_name(target, self.version, ('', 'module'))}

    def put(self, relative, data, sidecar=False):
        data = data.encode() if isinstance(data, str) else data
        path = self.root / relative
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(data)
        if sidecar:
            Path(str(path) + '.sha256').write_text(digest(data))
        return path

    def write(self, target, key, data, update_module=False):
        path = self.repo / self.paths[target, key]
        self.put(path.relative_to(self.root), data, sidecar=True)
        if update_module:
            for variant in self.modules[target]['variants']:
                for item in variant.get('files', []):
                    if item['url'] == audit.logical_name(target, self.version, key):
                        item['size'] = len(data)
                        item['sha256'] = digest(data)
            self.save_module(target)
        return path

    def save_module(self, target):
        self.write(target, ('', 'module'), encoded(self.modules[target]))

    def metadata(self, target, transform=None):
        entries = []
        for classifier, extension in sorted(audit.required_keys(target)):
            entries.append('<snapshotVersion><classifier>' + classifier + '</classifier><extension>' + extension + '</extension><value>' +
                           self.actual + '</value><updated>20261117123456</updated></snapshotVersion>')
        text = ('<metadata><groupId>app.simt</groupId><artifactId>' + target + '</artifactId><version>' + self.version +
                '</version><versioning><snapshot><timestamp>20261117.123456</timestamp><buildNumber>1</buildNumber></snapshot>'
                '<snapshotVersions>' + ''.join(entries) + '</snapshotVersions></versioning></metadata>')
        if transform:
            text = transform(text)
        return self.put(self.repo.relative_to(self.root) / ('app/simt/' + target + '/' + self.version + '/maven-metadata.xml'), text, sidecar=True)

    def check(self):
        return audit.check_publication(self.repo, self.version)
