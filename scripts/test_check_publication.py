"""Targeted stdlib fixtures for the Maven publication audit; all secrets assembled, never literal repository leaks."""
import contextlib
import io
import json
from pathlib import Path
import stat
import tempfile
import unittest
from unittest.mock import patch
import zipfile

import check_publication as audit
from publication_fixtures import LEGAL_DOCUMENTS, POM_LICENSE_XML, Fixture, aar, archive, digest, encoded, secret


class PublicationTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.fixture = Fixture(self.tmp.name)

    def assertBlocked(self, category=None):
        result = self.fixture.check()
        self.assertFalse(result.ok, result.payload())
        if category:
            self.assertIn(category, {c for _, c in result.findings}, result.payload())
        return result

    def test_every_exact_target_with_generated_docs_and_inventory(self):
        result = self.fixture.check()
        self.assertTrue(result.ok, result.payload())
        for target in audit.TARGETS:
            for key in audit.required_keys(target):
                relative = self.fixture.paths[target, key]
                self.assertIn(relative, result.inventory)
                self.assertEqual(result.inventory[relative]['sha256'], digest((self.fixture.repo / relative).read_bytes()))
        self.assertEqual(result.payload()['selected'], sorted(result.payload()['selected'], key=lambda x: x['path']))

    def test_stable_uses_only_exact_direct_files(self):
        fixture = Fixture(Path(self.tmp.name) / 'stable', '1.2.3')
        result = fixture.check()
        self.assertTrue(result.ok, result.payload())
        self.assertFalse(any('maven-metadata' in p for p in result.inventory))

    def test_legal_zip_is_identical_and_mandatory_without_gradle_variants(self):
        result = self.fixture.check()
        self.assertTrue(result.ok, result.payload())
        for target in audit.TARGETS:
            self.assertIn(('legal-notices', 'zip'), audit.required_keys(target))
            self.assertFalse(any('legal-notices' in v['name'] for v in self.fixture.modules[target]['variants']))
            relative = self.fixture.paths[target, ('legal-notices', 'zip')]
            self.assertEqual((self.fixture.repo / relative).read_bytes(), self.fixture.legal_zip)
            self.assertIn(relative + '.sha256', result.inventory)
        with zipfile.ZipFile(io.BytesIO(self.fixture.legal_zip)) as stream:
            self.assertEqual(stream.namelist(), sorted(LEGAL_DOCUMENTS))
            self.assertTrue(all(i.date_time == (1980, 1, 1, 0, 0, 0) for i in stream.infolist()))
            self.assertEqual(digest(stream.read('LICENSE')), 'c71d239df91726fc519c6eb72d318ec65820627232b2f796219e87dcf35d0ab4')
            self.assertEqual(digest(stream.read('LICENSE-DOCS')), '9ba9550ad48438d0836ddab3da480b3b69ffa0aac7b7878b5a0039e7ab429411')

    def test_missing_legal_classifier_in_each_snapshot(self):
        for target in audit.TARGETS:
            with self.subTest(target=target):
                self.fixture.metadata(target, lambda s: s.replace(
                    '<snapshotVersion><classifier>legal-notices</classifier><extension>zip</extension><value>' + self.fixture.actual +
                    '</value><updated>20261117123456</updated></snapshotVersion>', ''))
                self.assertBlocked('snapshot-missing-classifier')
                self.fixture.metadata(target)

    def test_legal_classifier_requires_zip_extension(self):
        self.fixture.metadata('app-ui', lambda s: s.replace(
            '<classifier>legal-notices</classifier><extension>zip</extension>',
            '<classifier>legal-notices</classifier><extension>jar</extension>'))
        self.assertBlocked('snapshot-metadata')

    def test_missing_legal_zip_in_each_stable_publication(self):
        fixture = Fixture(Path(self.tmp.name) / 'stable', '1.2.3')
        for target in audit.TARGETS:
            with self.subTest(target=target):
                path = fixture.repo / fixture.paths[target, ('legal-notices', 'zip')]
                data = path.read_bytes()
                path.unlink()
                result = fixture.check()
                self.assertFalse(result.ok)
                self.assertIn('missing-or-unreadable', {c for _, c in result.findings})
                path.write_bytes(data)

    def test_legal_zip_exact_entries_required(self):
        for missing in LEGAL_DOCUMENTS:
            with self.subTest(missing=missing):
                entries = dict(self.fixture.legal_entries)
                del entries[missing]
                self.fixture.write('app-ui', ('legal-notices', 'zip'), archive(entries))
                self.assertBlocked('legal-notices-entries')
        for extra in ('design-spec/snapshots/payload.json', 'app-ui/', 'unrelated.txt'):
            with self.subTest(extra=extra):
                self.fixture.write('app-ui', ('legal-notices', 'zip'), archive({**self.fixture.legal_entries, extra: b'{}'}))
                self.assertBlocked('legal-notices-entries')

    def test_legal_zip_cannot_carry_credentials(self):
        entries = {**self.fixture.legal_entries, 'credentials.json': encoded({'token': secret()})}
        self.fixture.write('app-ui', ('legal-notices', 'zip'), archive(entries))
        result = self.assertBlocked('forbidden-file')
        self.assertNotIn(secret(), json.dumps(result.payload()))
        self.assertIn('credential', {c for _, c in result.findings})

    def test_wrong_full_license_bytes_even_with_fresh_sidecars(self):
        for relative in ('LICENSE', 'LICENSE-DOCS'):
            for content in (b'Apache-2.0 / CC-BY-4.0 placeholder', self.fixture.legal_entries[relative][:-1],
                            self.fixture.legal_entries[relative] + b' ', self.fixture.legal_entries['NOTICE']):
                with self.subTest(relative=relative, size=len(content)):
                    entries = {**self.fixture.legal_entries, relative: content}
                    self.fixture.write('app-ui', ('legal-notices', 'zip'), archive(entries))
                    self.assertBlocked('license-text-sha256')

    def test_owner_notice_must_be_meaningful(self):
        for content in (b'', b'NOTICE', b'Copyright Said Elimam', b'\xff',
                        self.fixture.legal_entries['NOTICE'].replace(b'Said Elimam', b'Unknown owner'),
                        self.fixture.legal_entries['NOTICE'].replace(b'LICENSE-DOCS', b'OTHER')):
            with self.subTest(size=len(content)):
                self.fixture.write('app-ui', ('legal-notices', 'zip'), archive({**self.fixture.legal_entries, 'NOTICE': content}))
                self.assertBlocked('owner-notice-invalid')

    def test_false_ui_rights_in_legal_zip_block(self):
        changes = [lambda p: p.update(licenseStatus='unconfirmed'), lambda p: p.update(license='CC-BY-4.0'),
                   lambda p: p.update(publicRedistribution='blocked'), lambda p: p.pop('ownerReview'),
                   lambda p: p['ownerReview'].update(reviewer='Other owner'),
                   lambda p: p['ownerReview'].update(rightsConfirmed=False),
                   lambda p: p['ownerReview'].update(rightsConfirmed=1),
                   lambda p: p['ownerReview'].update(date='2026-11-16')]
        for index, change in enumerate(changes):
            with self.subTest(change=index):
                provenance = json.loads(self.fixture.legal_entries['app-ui/source-provenance.json'])
                change(provenance)
                entries = {**self.fixture.legal_entries, 'app-ui/source-provenance.json': encoded(provenance)}
                self.fixture.write('app-ui', ('legal-notices', 'zip'), archive(entries))
                self.assertBlocked('redistribution-rights-unconfirmed')

    def test_legal_provenance_requires_original_source_records(self):
        for change in (lambda p: p.update(files=[]), lambda p: p.update(sourceCommit='invalid'),
                       lambda p: p['files'][0].update(sha256='invalid'),
                       lambda p: p['files'][0].update(sourcePath='../escape.kt')):
            provenance = json.loads(self.fixture.legal_entries['app-ui/source-provenance.json'])
            change(provenance)
            self.fixture.write('app-ui', ('legal-notices', 'zip'), archive(
                {**self.fixture.legal_entries, 'app-ui/source-provenance.json': encoded(provenance)}))
            self.assertBlocked('malformed-provenance')

    def test_all_targets_must_attach_the_same_legal_zip(self):
        entries = {**self.fixture.legal_entries, 'NOTICE': self.fixture.legal_entries['NOTICE'] + b'\nAdditional attribution.\n'}
        self.fixture.write('app-ui-iosarm64', ('legal-notices', 'zip'), archive(entries))
        self.assertBlocked('legal-notices-mismatch')

    def test_legal_zip_sidecar_cannot_be_stale(self):
        path = self.fixture.repo / self.fixture.paths['app-ui', ('legal-notices', 'zip')]
        path.write_bytes(self.fixture.legal_zip + b'changed')
        self.assertBlocked('checksum-sidecar')

    def test_optional_legal_gradle_variant_checks_its_checksum(self):
        target = 'app-ui'
        key = ('legal-notices', 'zip')
        self.fixture.modules[target]['variants'].append({
            'name': 'legal-notices', 'attributes': {'org.gradle.category': 'documentation'},
            'files': [{'name': audit.logical_name(target, self.fixture.version, key),
                       'url': audit.logical_name(target, self.fixture.version, key),
                       'size': len(self.fixture.legal_zip), 'sha256': digest(self.fixture.legal_zip)}]})
        self.fixture.save_module(target)
        self.assertTrue(self.fixture.check().ok)
        self.fixture.modules[target]['variants'][-1]['files'][0]['sha256'] = '0' * 64
        self.fixture.save_module(target)
        self.assertBlocked('checksum-or-size')

    def test_pom_license_metadata_required_on_every_target(self):
        for target in audit.TARGETS:
            path = self.fixture.repo / self.fixture.paths[target, ('', 'pom')]
            original = path.read_bytes()
            with self.subTest(target=target):
                self.fixture.write(target, ('', 'pom'), original.replace(POM_LICENSE_XML.encode(), b''))
                self.assertBlocked('pom-license-metadata')
                self.fixture.write(target, ('', 'pom'), original)

    def test_wrong_or_duplicate_pom_license_metadata(self):
        target = 'app-ui'
        original = (self.fixture.repo / self.fixture.paths[target, ('', 'pom')]).read_bytes()
        alternatives = [POM_LICENSE_XML.replace('Apache License, Version 2.0', 'CC-BY-4.0'),
                        POM_LICENSE_XML.replace('https://www.apache.org/licenses/LICENSE-2.0.txt', 'https://invalid.example/license'),
                        POM_LICENSE_XML.replace('<distribution>repo</distribution>', '<distribution>manual</distribution>'),
                        POM_LICENSE_XML.replace('<distribution>repo</distribution>', ''),
                        POM_LICENSE_XML + POM_LICENSE_XML,
                        POM_LICENSE_XML.replace('</licenses>', '<license><name>Other</name></license></licenses>')]
        for index, alternative in enumerate(alternatives):
            with self.subTest(change=index):
                self.fixture.write(target, ('', 'pom'), original.replace(POM_LICENSE_XML.encode(), alternative.encode()))
                self.assertBlocked('pom-license-metadata')

    def test_stale_unselected_files_and_versions_ignored(self):
        self.fixture.put(self.fixture.repo.relative_to(self.fixture.root) / 'app/simt/app-ui/1.2.3-SNAPSHOT/app-ui-old.module', '{' + secret())
        self.fixture.put(self.fixture.repo.relative_to(self.fixture.root) / 'app/simt/app-ui/0.0.1-SNAPSHOT/maven-metadata.xml', 'broken')
        self.assertTrue(self.fixture.check().ok)

    def test_compound_native_resource_snapshot_mapping(self):
        result = self.fixture.check()
        native = [target for target, (library, platform) in audit.ARTIFACTS.items()
                  if library.resources and platform.startswith('ios')]
        self.assertTrue(native)
        for target in native:
            relative = self.fixture.paths[target, ('kotlin_resources', 'kotlin_resources.zip')]
            self.assertIn(relative, result.inventory)
            self.assertTrue(relative.endswith('-kotlin_resources.kotlin_resources.zip'))

    def test_missing_target(self):
        (self.fixture.repo / self.fixture.paths['app-ui-iosarm64', ('', 'module')]).unlink()
        self.assertBlocked('missing-or-unreadable')

    def test_missing_snapshot_metadata(self):
        (self.fixture.repo / 'app/simt/app-ui/1.2.3-SNAPSHOT/maven-metadata.xml').unlink()
        self.assertBlocked('missing-or-unreadable')

    def test_malformed_snapshot_xml_redacted(self):
        path = 'app/simt/app-ui/1.2.3-SNAPSHOT/maven-metadata.xml'
        self.fixture.put(self.fixture.repo.relative_to(self.fixture.root) / path, '<broken>' + secret(), sidecar=True)
        result = self.assertBlocked('malformed-xml')
        self.assertNotIn(secret(), json.dumps(result.payload()))

    def test_snapshot_value_not_exact_version_rejected(self):
        self.fixture.metadata('app-ui', lambda s: s.replace('1.2.3-20261117.123456-1', '2.0.0-20261117.123456-1'))
        self.assertBlocked('snapshot-metadata')

    def test_stale_snapshot_entry_rejected(self):
        self.fixture.metadata('app-ui', lambda s: s.replace('<value>1.2.3-20261117.123456-1</value>', '<value>1.2.3-20261116.123456-1</value>', 1))
        self.assertBlocked('snapshot-metadata')

    def test_duplicate_snapshot_classifier_rejected(self):
        self.fixture.metadata('app-ui', lambda s: s.replace('<classifier>sources</classifier>', '<classifier>javadoc</classifier>'))
        self.assertBlocked('snapshot-metadata')

    def test_wrong_metadata_gav(self):
        self.fixture.metadata('app-ui', lambda s: s.replace('<groupId>app.simt</groupId>', '<groupId>other</groupId>'))
        self.assertBlocked('metadata-gav')

    def test_missing_javadoc_classifier(self):
        self.fixture.metadata('app-ui', lambda s: s.replace('<snapshotVersion><classifier>javadoc</classifier><extension>jar</extension><value>' + self.fixture.actual +
                                                         '</value><updated>20261117123456</updated></snapshotVersion>', ''))
        self.assertBlocked('snapshot-missing-classifier')

    def test_root_tooling_metadata_is_a_required_maven_attachment(self):
        self.fixture.modules['app-ui']['variants'] = [v for v in self.fixture.modules['app-ui']['variants']
                                                     if v['name'] != 'app-ui-kotlin-tooling-metadata']
        self.fixture.save_module('app-ui')
        self.assertTrue(self.fixture.check().ok)
        (self.fixture.repo / self.fixture.paths['app-ui', ('kotlin-tooling-metadata', 'json')]).unlink()
        self.assertBlocked('missing-or-unreadable')

    def test_missing_docs_archive(self):
        (self.fixture.repo / self.fixture.paths['app-ui-android', ('javadoc', 'jar')]).unlink()
        self.assertBlocked('missing-or-unreadable')

    def test_text_only_docs_not_generated_html(self):
        self.fixture.write('app-ui', ('javadoc', 'jar'), archive({'README.txt': 'Documentation placeholder'}), True)
        self.assertBlocked('missing-generated-html-docs')

    def test_generated_html_docs_reject_old_only_namespace(self):
        for namespace in ('app.shared.ui', 'app/shared/ui'):
            with self.subTest(namespace=namespace):
                self.fixture.write('app-ui', ('javadoc', 'jar'), archive({
                    'index.html': '<html><body>' + namespace + ' API</body></html>'}), True)
                self.assertBlocked('missing-generated-html-docs')

    def test_generated_html_docs_accept_current_namespace(self):
        for namespace in ('app.simt.ui', 'app/simt/ui'):
            with self.subTest(namespace=namespace):
                self.fixture.write('app-ui', ('javadoc', 'jar'), archive({
                    'index.html': '<html><body>' + namespace + ' API</body></html>'}), True)
                result = self.fixture.check()
                self.assertTrue(result.ok, result.payload())

    def test_empty_sources(self):
        self.fixture.write('app-ui', ('sources', 'jar'), archive({'Example.kt': ''}), True)
        self.assertBlocked('empty-sources')

    def test_actual_pom_gav_not_directory_name(self):
        self.fixture.write('app-ui', ('', 'pom'), b'<project><groupId>app.simt</groupId><artifactId>other</artifactId><version>1.2.3-SNAPSHOT</version></project>')
        self.assertBlocked('pom-gav')

    def test_wrong_module_component(self):
        self.fixture.modules['app-ui']['component']['version'] = '2.0.0'
        self.fixture.save_module('app-ui')
        self.assertBlocked('module-gav')

    def test_gradle_root_component_backlinks_are_validated(self):
        self.fixture.modules['app-ui-iosarm64']['component']['url'] = 'https://private.invalid/root.module'
        self.fixture.save_module('app-ui-iosarm64')
        self.assertBlocked('available-at')

    def test_root_requires_all_advertised_targets(self):
        self.fixture.modules['app-ui']['variants'] = [v for v in self.fixture.modules['app-ui']['variants']
                                                     if v.get('available-at', {}).get('module') != 'app-ui-iosarm64']
        self.fixture.save_module('app-ui')
        self.assertBlocked('missing-target')

    def test_available_at_variant_attributes_match(self):
        link = next(v for v in self.fixture.modules['app-ui']['variants'] if 'available-at' in v)
        link['attributes'] = {'org.jetbrains.kotlin.platform.type': 'wrong'}
        self.fixture.save_module('app-ui')
        self.assertBlocked('target-variant-mismatch')

    def test_native_metadata_required_and_advertised(self):
        target = 'app-ui-iosarm64'
        self.fixture.modules[target]['variants'] = [v for v in self.fixture.modules[target]['variants'] if v['name'] != target + '-metadata']
        self.fixture.save_module(target)
        self.assertBlocked('missing-platform-or-files')

    def test_tampered_module_advertised_sha256(self):
        self.fixture.modules['app-ui']['variants'][0]['files'][0]['sha256'] = '0' * 64
        self.fixture.save_module('app-ui')
        self.assertBlocked('checksum-or-size')

    def test_wrong_advertised_size(self):
        self.fixture.modules['app-ui']['variants'][0]['files'][0]['size'] += 1
        self.fixture.save_module('app-ui')
        self.assertBlocked('checksum-or-size')

    def test_tampered_unadvertised_javadoc_sidecar(self):
        target = 'app-ui'
        self.fixture.modules[target]['variants'] = [v for v in self.fixture.modules[target]['variants'] if v['name'] != target + '-javadoc']
        self.fixture.save_module(target)
        path = self.fixture.repo / self.fixture.paths[target, ('javadoc', 'jar')]
        path.write_bytes(archive({'index.html': '<html><body>dokka changed docs</body></html>'}))
        self.assertBlocked('checksum-sidecar')

    def test_missing_checksum_sidecar(self):
        Path(str(self.fixture.repo / self.fixture.paths['app-ui', ('', 'pom')]) + '.sha256').unlink()
        self.assertBlocked('missing-or-unreadable')

    def test_private_host_and_network_dependencies(self):
        for group, module in (('app.simt', 'host'), ('io.ktor', 'ktor-client'), ('androidx.room', 'room-runtime')):
            with self.subTest(group=group):
                self.fixture.modules['app-ui']['variants'][0]['dependencies'] = [{'group': group, 'module': module}]
                self.fixture.save_module('app-ui')
                self.assertBlocked('private-or-network-dependency')

    def test_only_exactly_approved_dependencies_pass(self):
        for group, module in sorted(audit.APPROVED_DEPENDENCIES):
            with self.subTest(approved=f'{group}:{module}'):
                audit.validate_dependency(group, module, 'label')
        for group, module in (
            ('com.google.android.gms', 'play-services-auth'),
            ('com.google.android.play', 'app-update'),
            ('com.google.android.play', 'review-ktx'),
            ('androidx.credentials', 'credentials-play-services-auth-extra'),
            ('io.github.alexzhirkevich', 'qrose-ios'),
            ('evil.example', 'app-update-ktx'),
        ):
            with self.subTest(blocked=f'{group}:{module}'):
                with self.assertRaises(audit.ValidationError) as raised:
                    audit.validate_dependency(group, module, 'label')
                self.assertEqual(raised.exception.category, 'private-or-network-dependency')

    def test_missing_library_publication(self):
        for target in audit.LIBRARIES[0].targets:
            with self.subTest(target=target):
                path = self.fixture.repo / self.fixture.paths[target, ('', 'pom')]
                data = path.read_bytes()
                path.unlink()
                self.assertBlocked('missing-or-unreadable')
                path.write_bytes(data)

    def test_only_the_declared_libraries_of_this_repository_are_dependencies(self):
        for source, module in (('app-ui', 'app-host'), ('app-ui', 'app-motion-android'),
                               ('app-motion', 'app-ui'), ('app-motion', 'app-motion'),
                               ('app-icons', 'app-motion'), ('app-icons', 'app-ui')):
            with self.subTest(source=source, module=module):
                fixture = Fixture(Path(self.tmp.name) / (source + module))
                fixture.modules[source]['variants'][0]['dependencies'] = [
                    {'group': audit.GROUP, 'module': module, 'version': {'requires': fixture.version}}]
                fixture.save_module(source)
                result = fixture.check()
                self.assertIn('private-or-network-dependency', {c for _, c in result.findings}, result.payload())

    def test_a_library_of_this_repository_has_the_same_version(self):
        target = 'app-ui'
        original = (self.fixture.repo / self.fixture.paths[target, ('', 'pom')]).read_bytes()
        self.fixture.write(target, ('', 'pom'), original.replace(
            ('<artifactId>app-motion</artifactId><version>' + self.fixture.version).encode(),
            b'<artifactId>app-motion</artifactId><version>1.0.0'))
        self.assertBlocked('internal-dependency-version')

    def test_forced_bom(self):
        self.fixture.modules['app-ui']['variants'][0]['dependencies'] = [{'group': 'org.jetbrains.compose.ui', 'module': 'ui',
                                                                        'attributes': {'org.gradle.category': 'enforced-platform'}}]
        self.fixture.save_module('app-ui')
        self.assertBlocked('forced-bom')

    def test_module_file_traversal_and_external_urls(self):
        item = self.fixture.modules['app-ui']['variants'][0]['files'][0]
        for value in ('../escape.jar', '/outside.jar', 'https://evil.invalid/a.jar', 'a%2f../b.jar', 'a\\b.jar'):
            with self.subTest(value=value):
                item['url'] = value
                self.fixture.save_module('app-ui')
                self.assertBlocked('unsafe-path')

    def test_selected_file_symlink(self):
        path = self.fixture.repo / self.fixture.paths['app-ui', ('sources', 'jar')]
        data = path.read_bytes()
        path.unlink()
        outside = self.fixture.put('outside.jar', data)
        path.symlink_to(outside)
        self.assertBlocked('symlink')

    def test_selected_directory_symlink(self):
        directory = self.fixture.repo / 'app/simt/app-ui'
        relocated = directory.with_name('other')
        directory.rename(relocated)
        directory.symlink_to(relocated, target_is_directory=True)
        self.assertBlocked('symlink')

    def test_broken_archive(self):
        self.fixture.write('app-ui-iosarm64', ('', 'klib'), b'not an archive')
        self.assertBlocked('broken-archive')

    def test_nested_archive_traversal(self):
        data = archive({'classes.jar': archive({'../escape.txt': b'content'})})
        self.fixture.write('app-ui-android', ('', 'aar'), data, True)
        self.assertBlocked('unsafe-path')

    def test_archive_symlink(self):
        stream = io.BytesIO()
        with zipfile.ZipFile(stream, 'w') as z:
            info = zipfile.ZipInfo('link')
            info.create_system = 3
            info.external_attr = (stat.S_IFLNK | 0o777) << 16
            z.writestr(info, 'target')
        self.fixture.write('app-ui', ('', 'jar'), stream.getvalue(), True)
        self.assertBlocked('archive-symlink-or-special')

    def test_archive_nesting_limit(self):
        data = b'payload'
        for _ in range(audit.MAX_DEPTH + 1):
            data = archive({'nested.jar': data})
        self.fixture.write('app-ui', ('', 'jar'), data, True)
        self.assertBlocked('archive-depth')

    def test_archive_bomb_ratio(self):
        self.fixture.write('app-ui', ('', 'jar'), archive({'huge.bin': b'0' * (2 * 1024 * 1024)}, zipfile.ZIP_DEFLATED), True)
        self.assertBlocked('archive-limit')

    def test_archive_count_limit(self):
        # The first artifact scanned, so that the limit is reached in this archive however many libraries follow.
        self.fixture.write(audit.TARGETS[0], ('', 'jar'), archive({str(i): b'' for i in range(200)}), True)
        with patch.object(audit, 'MAX_ENTRIES', 100):
            self.assertBlocked('archive-count')

    def test_archive_expanded_size_limit(self):
        self.fixture.write('app-ui', ('', 'jar'), archive({'a': b'a' * 1000, 'b': b'b' * 1000}), True)
        with patch.object(audit, 'MAX_EXPANDED', 1800):
            self.assertBlocked()

    def test_forbidden_filename_inside_nested_archive(self):
        self.fixture.write('app-ui', ('', 'jar'), archive({'nested.jar': archive({'local.properties': b'sdk.dir=relative'})}), True)
        self.assertBlocked('forbidden-file')

    def test_git_history_cannot_be_embedded_in_archive(self):
        self.fixture.write('app-ui', ('', 'jar'), archive({'.git/config': b'operational'}), True)
        self.assertBlocked('forbidden-file')

    def test_android_library_cannot_request_permissions(self):
        self.fixture.write('app-ui-android', ('', 'aar'), archive({'AndroidManifest.xml': '<manifest><uses-permission name="permission"/></manifest>'}), True)
        self.assertBlocked('android-permission')

    def test_android_resources_must_be_published_under_their_prefix(self):
        carriers = [library for library in audit.LIBRARIES if library.android_prefix]
        self.assertTrue(carriers)
        for library in carriers:
            prefixed = library.android_prefix + 'example'
            alternatives = {'none': aar(''),
                            'no-names': aar(library.android_prefix, ''),
                            'foreign-name': aar(library.android_prefix, 'int drawable ' + prefixed + ' 0x0\nint drawable other 0x0\n'),
                            'no-files': archive({'R.txt': 'int drawable ' + prefixed + ' 0x0\n'}),
                            'broken-line': aar(library.android_prefix, 'int\n')}
            for change, data in alternatives.items():
                with self.subTest(library=library.name, change=change):
                    self.fixture.write(library.name + '-android', ('', 'aar'), data, True)
                    self.assertBlocked('android-resources')

    def test_xml_external_entities_rejected(self):
        self.fixture.write('app-ui', ('', 'pom'), b'<!DOCTYPE project [<!ENTITY x SYSTEM "file:///private">]><project>&x;</project>')
        self.assertBlocked('xml-entity')

    def test_malformed_json_and_duplicate_keys(self):
        for content in (b'{"component":', b'{"component":{},"component":{}}', b'{"v":NaN}'):
            with self.subTest(content=content):
                self.fixture.write('app-ui', ('', 'module'), content)
                self.assertBlocked('malformed-json')

    def test_credential_personal_path_and_key_redaction_stdout_stderr(self):
        samples = [secret(), 'api_' + 'key="' + 'topsecretvalue' + '"',
                   '/' + 'Users/' + 'privateperson/' + 'workspace', '-' * 5 + 'BEGIN ' + 'PRIVATE KEY' + '-' * 5]
        for sample in samples:
            with self.subTest(category=sample[:2]):
                self.fixture.write('app-ui', ('', 'jar'), archive({'content.txt': sample}), True)
                out, err = io.StringIO(), io.StringIO()
                with contextlib.redirect_stdout(out), contextlib.redirect_stderr(err):
                    code = audit.main(['publication', '--repo', str(self.fixture.repo), '--version', self.fixture.version])
                self.assertEqual(code, 1)
                self.assertNotIn(sample, out.getvalue() + err.getvalue())
                self.assertEqual(err.getvalue(), '')
                self.assertFalse(json.loads(out.getvalue())['ok'])

    def test_raw_malformed_payload_never_printed(self):
        self.fixture.write('app-ui', ('', 'module'), ('{"oops": ' + secret()).encode())
        out, err = io.StringIO(), io.StringIO()
        with contextlib.redirect_stdout(out), contextlib.redirect_stderr(err):
            self.assertEqual(audit.main(['publication', '--repo', str(self.fixture.repo), '--version', self.fixture.version]), 1)
        self.assertNotIn(secret(), out.getvalue() + err.getvalue())
        self.assertNotIn('oops', out.getvalue() + err.getvalue())


if __name__ == '__main__':
    unittest.main()
