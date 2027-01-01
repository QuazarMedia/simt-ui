"""Targeted stdlib fixtures for the source, release, staging and command audits; all secrets assembled, never literal repository leaks."""
import contextlib
import copy
import hashlib
import io
import json
import os
from pathlib import Path
import subprocess
import tempfile
import unittest
from unittest.mock import patch
import zipfile

import check_publication as audit
from publication_fixtures import HEAD, LEGAL_DOCUMENTS, Fixture, digest, encoded, secret


class SourceTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root = Path(self.tmp.name).resolve()
        self.git('init', '-q')
        self.put('.gitignore', 'build/\nignored/\n')
        self.put('safe.txt', 'ordinary source')
        self.commit('initial')

    def git(self, *args):
        env = dict(os.environ, GIT_AUTHOR_NAME='Fixture', GIT_AUTHOR_EMAIL='fixture@example.invalid',
                   GIT_COMMITTER_NAME='Fixture', GIT_COMMITTER_EMAIL='fixture@example.invalid',
                   GIT_CONFIG_NOSYSTEM='1', GIT_CONFIG_GLOBAL=os.devnull)
        result = subprocess.run(['git', '-C', str(self.root), *args], stdout=subprocess.PIPE, stderr=subprocess.PIPE, env=env, check=True)
        return result.stdout

    def put(self, relative, text):
        path = self.root / relative
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(text)
        return path

    def commit(self, message):
        self.git('add', '.gitignore', 'safe.txt')
        self.git('commit', '-qm', message)

    def test_cached_and_untracked_excludes_ignored(self):
        self.put('untracked.txt', secret())
        self.put('ignored/bad.txt', secret())
        result = audit.check_source(self.root)
        self.assertIn(('untracked.txt', 'credential'), result.findings)
        self.assertFalse(any('ignored' in p for p, _ in result.findings))

    def test_deleted_history_secret_and_forbidden_path(self):
        self.put('safe.txt', secret())
        self.commit('history leak')
        self.put('safe.txt', 'safe now')
        self.commit('remove leak')
        self.put('local.properties', 'operational')
        self.git('add', 'local.properties')
        self.git('commit', '-qm', 'operational file')
        (self.root / 'local.properties').unlink()
        self.git('add', 'local.properties')
        self.git('commit', '-qm', 'remove operational file')
        result = audit.check_source(self.root)
        self.assertIn(('history/safe.txt', 'credential'), result.findings)
        self.assertIn(('history/local.properties', 'forbidden-file'), result.findings)
        self.assertNotIn(secret(), json.dumps(result.payload()))

    def test_long_history_is_scanned_whole_within_the_object_limit(self):
        self.put('safe.txt', secret())
        self.commit('oldest leak')
        for index in range(6):
            self.put('safe.txt', f'revision {index}')
            self.commit(f'revision {index}')
        with patch.object(audit, 'MAX_ENTRIES', 3):
            findings = audit.check_source(self.root).findings
        self.assertIn(('history/safe.txt', 'credential'), findings)
        self.assertNotIn('scan-limit', {category for _, category in findings})
        with patch.object(audit, 'MAX_OBJECTS', 8), patch.object(audit, 'source_files', return_value=[]):
            self.assertIn(('history', 'object-limit'), audit.check_source(self.root).findings)

    def test_large_tree_is_scanned_whole_within_the_object_limit(self):
        for index in range(6):
            self.put(f'file-{index}.txt', f'content {index}')
        self.put('last.txt', secret())
        with patch.object(audit, 'MAX_ENTRIES', 3):
            findings = audit.check_source(self.root).findings
        self.assertIn(('last.txt', 'credential'), findings)
        self.assertNotIn('scan-limit', {category for _, category in findings})
        with patch.object(audit, 'MAX_OBJECTS', 3):
            self.assertIn(('source', 'object-limit'), audit.check_source(self.root).findings)

    def test_renaming_identical_blob_does_not_hide_manifest_permissions(self):
        content = '<manifest><uses-permission name="permission"/></manifest>'
        self.put('AndroidManifest.xml', content)
        self.git('add', 'AndroidManifest.xml')
        self.git('commit', '-qm', 'manifest')
        (self.root / 'AndroidManifest.xml').unlink()
        self.put('renamed.txt', content)
        self.git('add', '-u')
        self.git('add', 'renamed.txt')
        self.git('commit', '-qm', 'rename identical blob')
        result = audit.check_source(self.root)
        self.assertIn(('history/AndroidManifest.xml', 'android-permission'), result.findings)

    def test_all_refs_not_just_head(self):
        self.git('branch', 'clean')
        self.put('safe.txt', secret())
        self.commit('other ref leak')
        self.git('branch', 'leak-ref')
        # Move HEAD to the existing clean ref in this disposable fixture only.
        self.git('switch', 'clean')
        result = audit.check_source(self.root)
        self.assertIn(('history/safe.txt', 'credential'), result.findings)

    def test_provenance_prose_and_scanner_patterns_are_not_findings(self):
        self.put('prose.json', json.dumps({'note': 'Excluded google-services.json, local.properties, signing.properties, .env.'}))
        self.put('patterns.py', Path(audit.__file__).read_text())
        result = audit.check_source(self.root)
        self.assertTrue(result.ok, result.payload())

    def test_historical_personal_path_allowance_requires_exact_blob(self):
        relative = '.simt/hooks/agent-hook'
        personal = '/' + 'Users/' + 'fixture/' + 'checkout'
        self.put(relative, personal)
        self.git('add', relative)
        self.git('commit', '-qm', 'generated hook with local path')
        original = (self.root / relative).read_bytes()
        self.put(relative, 'portable hook')
        self.git('add', relative)
        self.git('commit', '-qm', 'portable hook')
        result = audit.check_source(self.root)
        self.assertIn(('history/' + relative, 'personal-path'), result.findings)
        allowance = {relative: digest(original)}
        with patch.dict(audit.HISTORICAL_PERSONAL_PATH_BLOBS, allowance, clear=True):
            result = audit.check_source(self.root)
            self.assertTrue(result.ok, result.payload())
            self.put(relative, personal + '\nchanged')
            self.git('add', relative)
            self.git('commit', '-qm', 'different historical hook')
            self.put(relative, 'portable hook')
            self.git('add', relative)
            self.git('commit', '-qm', 'restore portable hook')
            result = audit.check_source(self.root)
            self.assertIn(('history/' + relative, 'personal-path'), result.findings)

    def test_historical_personal_path_allowance_does_not_hide_credentials(self):
        relative = '.simt/hooks/agent-hook'
        data = ('/' + 'Users/' + 'fixture/' + 'checkout\n' + secret()).encode()
        self.put(relative, data.decode())
        self.git('add', relative)
        self.git('commit', '-qm', 'historical hook')
        self.put(relative, 'portable hook')
        self.git('add', relative)
        self.git('commit', '-qm', 'portable hook')
        with patch.dict(audit.HISTORICAL_PERSONAL_PATH_BLOBS, {relative: digest(data)}, clear=True):
            result = audit.check_source(self.root)
        self.assertIn(('history/' + relative, 'credential'), result.findings)
        self.assertNotIn(('history/' + relative, 'personal-path'), result.findings)

    def test_only_standalone_design_wrangler_config_is_allowed(self):
        self.put('design-site/wrangler.jsonc', '{"name":"simt-design"}')
        self.put('wrangler.jsonc', '{"name":"root"}')
        self.put('other/wrangler.jsonc', '{"name":"other"}')
        result = audit.check_source(self.root)
        self.assertNotIn(('design-site/wrangler.jsonc', 'forbidden-file'), result.findings)
        self.assertIn(('wrangler.jsonc', 'forbidden-file'), result.findings)
        self.assertIn(('other/wrangler.jsonc', 'forbidden-file'), result.findings)

    def test_allowed_wrangler_config_is_still_content_scanned(self):
        self.put('design-site/wrangler.jsonc', '{"token":"' + secret() + '"}')
        result = audit.check_source(self.root)
        self.assertIn(('design-site/wrangler.jsonc', 'credential'), result.findings)
        self.assertNotIn(('design-site/wrangler.jsonc', 'forbidden-file'), result.findings)

    def test_exact_wrangler_allowance_applies_to_history(self):
        self.put('cosmos-site/wrangler.jsonc', '{"name":"simt-cosmos"}')
        self.git('add', 'cosmos-site/wrangler.jsonc')
        self.git('commit', '-qm', 'legacy worker config')
        self.put('design-site/wrangler.jsonc', '{"name":"simt-design"}')
        self.git('add', 'design-site/wrangler.jsonc')
        self.git('commit', '-qm', 'worker config')
        self.git('rm', '-q', 'cosmos-site/wrangler.jsonc')
        result = audit.check_source(self.root)
        self.assertTrue(result.ok, result.payload())

    def test_worktree_symlink_is_rejected(self):
        (self.root / 'link').symlink_to('safe.txt')
        result = audit.check_source(self.root)
        self.assertIn(('link', 'symlink'), result.findings)

    def test_ignored_framework_not_scanned(self):
        path = self.root / 'build/DEBUG.framework/DEBUG'
        path.parent.mkdir(parents=True)
        with path.open('wb') as stream:
            stream.truncate(355 * 1024 * 1024)
        self.assertTrue(audit.check_source(self.root).ok)

    def test_cli_source_redacts_both_streams(self):
        self.put('safe.txt', secret())
        out, err = io.StringIO(), io.StringIO()
        with contextlib.redirect_stdout(out), contextlib.redirect_stderr(err):
            self.assertEqual(audit.main(['source', '--root', str(self.root)]), 1)
        self.assertNotIn(secret(), out.getvalue() + err.getvalue())
        self.assertEqual(err.getvalue(), '')


class ReleaseTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.fixture = Fixture(self.tmp.name, '1.2.3')
        self.root = self.fixture.root
        for relative in audit.RELEASE_DOCS:
            if relative not in LEGAL_DOCUMENTS:
                self.fixture.put(relative, 'Owner-confirmed release document')
        baselines = [library.name + '/api/' + library.name + '.api' for library in audit.LIBRARIES]
        for baseline in baselines:
            self.fixture.put(baseline, 'public class app/simt/ui/Example')
        self.fixture.put('design-spec/scripts/check.js', '// fixed strict schema checker fixture')
        self.fixture.put('design-spec/snapshots/specification.md', 'Approved specification')
        source = json.loads(LEGAL_DOCUMENTS['app-ui/source-provenance.json'])
        cosmos = {'licenses': {'code': {'status': 'confirmed'}, 'documents': {'status': 'confirmed'}},
                  'distribution': {'scope': 'public-redistribution', 'publicRedistribution': 'approved'},
                  'knownSchemaDefects': [], 'inventory': [{'path': 'snapshots/specification.md',
                   'sha256': digest(b'Approved specification')}]}
        self.fixture.put('app-ui/source-provenance.json', encoded(source))
        self.fixture.put('design-spec/provenance.json', encoded(cosmos))
        self.tracked = list(audit.RELEASE_DOCS) + [*baselines, 'app-ui/source-provenance.json',
                        'design-spec/provenance.json', 'design-spec/snapshots/specification.md',
                        'design-spec/scripts/check.js']
        self.command_calls = []
        self.commands = patch.object(audit, 'run_command', side_effect=self.command)
        self.commands.start()
        self.addCleanup(self.commands.stop)

    def command(self, root, args, **kwargs):
        self.command_calls.append(list(args))
        if args[0] == 'node':
            self.assertEqual(args, ['node', str(self.root / 'design-spec/scripts/check.js'), 'canonical-schema'])
            return b'canonical schemas passed'
        rest = args[2:]
        if rest[:2] == ['rev-parse', '--verify']:
            return HEAD.encode() + b'\n'
        if rest[:1] == ['status']:
            return b''
        if rest[:1] == ['ls-files']:
            return b'\x00'.join(p.encode() for p in self.tracked) + b'\x00'
        if rest == ['rev-list', '--all']:
            return HEAD.encode() + b'\n'
        if rest == ['rev-parse', '--is-shallow-repository']:
            return b'false\n'
        objects = {hashlib.sha1((self.root / p).read_bytes()).hexdigest(): (p, (self.root / p).read_bytes())
                   for p in self.tracked if (self.root / p).exists()}
        if rest[:1] == ['ls-tree']:
            return b''.join(('100644 blob ' + oid + '\t' + p).encode() + b'\x00' for oid, (p, _) in objects.items())
        if rest[:2] == ['cat-file', '-s']:
            return str(len(objects[rest[2]][1])).encode()
        if rest[:2] == ['cat-file', 'blob']:
            return objects[rest[2]][1]
        self.fail('Unexpected fixed command')

    def gates(self, version='1.2.3', library='app-ui'):
        return audit.check_release_gates(self.root, version, library)

    def assertGate(self, category, **kwargs):
        result = self.gates(**kwargs)
        self.assertFalse(result.ok, result.payload())
        self.assertIn(category, {c for _, c in result.findings}, result.payload())
        return result

    def test_positive_release_with_fixed_mock_commands(self):
        result = audit.check_release(self.root, self.fixture.repo, '1.2.3', 'app-ui')
        self.assertTrue(result.ok, result.payload())
        self.assertTrue(any(args[0] == 'node' for args in self.command_calls))

    def test_release_tag_is_namespaced_per_library(self):
        self.assertTrue(self.gates(library='app-ui').ok)
        self.assertTrue(any('refs/tags/app-ui-v1.2.3^{commit}' in call for call in self.command_calls))

    def test_invalid_library_slug(self):
        for library in ('', 'App-UI', 'app_ui', '-app-ui', 'app-ui-', '../app-ui'):
            with self.subTest(library=library):
                self.assertGate('invalid-library-name', library=library)

    def test_snapshot_and_prerelease_not_stable(self):
        for version in ('1.2.3-SNAPSHOT', '1.2.3-rc.1', '01.2.3', 'v1.2.3'):
            with self.subTest(version=version):
                self.assertGate('stable-semver-required', version=version)

    def test_dirty_tree(self):
        original = self.command
        def dirty(root, args, **kwargs):
            return b' M dirty.txt\x00' if 'status' in args else original(root, args, **kwargs)
        with patch.object(audit, 'run_command', side_effect=dirty):
            self.assertGate('dirty-tree')

    def test_missing_or_wrong_stable_head_tag(self):
        original = self.command
        for missing in (False, True):
            def tag(root, args, **kwargs):
                if any(str(a).startswith('refs/tags/') for a in args):
                    if missing:
                        raise audit.ValidationError('commands', 'command-failed')
                    return b'b' * 40
                return original(root, args, **kwargs)
            with self.subTest(missing=missing), patch.object(audit, 'run_command', side_effect=tag):
                self.assertGate('matching-version-tag-required')

    def test_source_license_independently_unconfirmed(self):
        self.fixture.put('app-ui/source-provenance.json', encoded({'licenseStatus': 'Unconfirmed; owner review required'}))
        self.assertGate('redistribution-rights-unconfirmed')

    def test_false_ui_rights_block_release(self):
        original = json.loads((self.root / 'app-ui/source-provenance.json').read_bytes())
        for change in (lambda p: p.update(license='CC-BY-4.0'),
                       lambda p: p['ownerReview'].update(rightsConfirmed=False),
                       lambda p: p['ownerReview'].update(reviewer='Other owner'),
                       lambda p: p['ownerReview'].pop('date')):
            source = copy.deepcopy(original)
            change(source)
            self.fixture.put('app-ui/source-provenance.json', encoded(source))
            self.assertGate('redistribution-rights-unconfirmed')

    def test_release_documents_require_full_license_bytes_and_owner_notice(self):
        for relative, content, category in (('LICENSE', b'Apache-2.0', 'license-text-sha256'),
                                            ('LICENSE-DOCS', b'CC-BY-4.0', 'license-text-sha256'),
                                            ('NOTICE', b'Copyright Said Elimam', 'owner-notice-invalid')):
            with self.subTest(relative=relative):
                self.fixture.put(relative, content)
                result = audit.check_release(self.root, self.fixture.repo, '1.2.3', 'app-ui')
                self.assertFalse(result.ok, result.payload())
                self.assertIn((relative, category), result.findings)
                self.fixture.put(relative, LEGAL_DOCUMENTS[relative])

    def test_missing_document_license_blocks_release(self):
        (self.root / 'LICENSE-DOCS').unlink()
        result = audit.check_release(self.root, self.fixture.repo, '1.2.3', 'app-ui')
        self.assertFalse(result.ok)
        self.assertIn(('LICENSE-DOCS', 'missing-or-unreadable'), result.findings)

    def test_cosmos_document_rights_independently_unconfirmed(self):
        path = self.root / 'design-spec/provenance.json'
        data = json.loads(path.read_bytes())
        data['licenses']['documents']['status'] = 'unconfirmed'
        path.write_bytes(encoded(data))
        self.assertGate('redistribution-rights-unconfirmed')

    def test_private_only_provenance_blocks_release(self):
        path = self.root / 'design-spec/provenance.json'
        data = json.loads(path.read_bytes())
        data['distribution']['scope'] = 'private-development-only'
        path.write_bytes(encoded(data))
        self.assertGate('redistribution-rights-unconfirmed')

    def test_known_canonical_schema_defects_block(self):
        path = self.root / 'design-spec/provenance.json'
        data = json.loads(path.read_bytes())
        data['knownSchemaDefects'] = [{'file': 'scoped/rules.json'}] * 4
        path.write_bytes(encoded(data))
        self.assertGate('canonical-schema-blocked')

    def test_fixed_strict_cosmos_command_failure_blocks_not_integrity_pass(self):
        original = self.command
        def strict(root, args, **kwargs):
            if args[0] == 'node':
                raise audit.ValidationError('commands', 'command-failed')
            return original(root, args, **kwargs)
        with patch.object(audit, 'run_command', side_effect=strict):
            self.assertGate('canonical-schema-check-failed')

    def test_missing_release_document_and_abi_block(self):
        (self.root / 'NOTICE').unlink()
        for library in audit.LIBRARIES:
            self.tracked.remove(library.name + '/api/' + library.name + '.api')
        result = audit.check_release(self.root, self.fixture.repo, '1.2.3', 'app-ui')
        self.assertFalse(result.ok)
        for library in audit.LIBRARIES:
            self.assertIn((library.name + '/api', 'missing-abi-baseline'), result.findings)

    def test_deterministic_sorted_fixed_time_unsigned_local_stage(self):
        expected = audit.check_release(self.root, self.fixture.repo, '1.2.3', 'app-ui')
        self.assertTrue(expected.ok, expected.payload())
        artifacts = [{'path': p, **expected.inventory[p]} for p in sorted(expected.inventory)]
        first, second = self.root / 'build/first.zip', self.root / 'build/second.zip'
        for path in (first, second):
            result = audit.stage_release(self.root, self.fixture.repo, '1.2.3', 'app-ui', path)
            self.assertTrue(result.ok, result.payload())
        self.assertEqual(first.read_bytes(), second.read_bytes())
        with zipfile.ZipFile(first) as stream:
            self.assertEqual(stream.namelist(), sorted(stream.namelist()))
            self.assertTrue(all(i.date_time == (1980, 1, 1, 0, 0, 0) for i in stream.infolist()))
            manifest = json.loads(stream.read('artifact-checksums.json'))
            self.assertTrue(manifest['unsigned'])
            self.assertEqual(manifest['artifacts'], artifacts)
            for relative in ('LICENSE', 'LICENSE-DOCS', 'NOTICE'):
                self.assertEqual(stream.read('source/' + relative), LEGAL_DOCUMENTS[relative])
            for target in audit.TARGETS:
                self.assertEqual(stream.read('maven/' + self.fixture.paths[target, ('legal-notices', 'zip')]), self.fixture.legal_zip)
            self.assertFalse(any(name.endswith(('.asc', '.sig')) for name in stream.namelist()))

    def test_stage_does_not_replace_existing_output(self):
        output = self.fixture.put('existing.zip', 'existing user data')
        result = audit.stage_release(self.root, self.fixture.repo, '1.2.3', 'app-ui', output)
        self.assertFalse(result.ok)
        self.assertEqual(output.read_text(), 'existing user data')

    def test_stage_symlink_and_outside_workspace_output_rejected(self):
        link = self.root / 'linked.zip'
        link.symlink_to('outside.zip')
        for output in (link, self.root.parent / 'outside.zip'):
            with self.subTest(output=output.name):
                self.assertFalse(audit.stage_release(self.root, self.fixture.repo, '1.2.3', 'app-ui', output).ok)


class IntegrationStageTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.fixture = Fixture(self.tmp.name)
        for relative in ('README.md', *audit.MODULE_DOCS):
            self.fixture.put(relative, 'Private integration documentation')
        # Legal rights are confirmed; final release/runtime approval still is not.
        self.state = {'head': HEAD, 'sourceSha256': 'b' * 64, 'dirtyTree': True}
        self.real_state = audit.integration_state
        state = patch.object(audit, 'integration_state', return_value=self.state)
        state.start()
        self.addCleanup(state.stop)
        source = patch.object(audit, 'check_source', side_effect=lambda root: audit.Audit('source-safety'))
        source.start()
        self.addCleanup(source.stop)

    def stage(self, name='integration.zip'):
        output = self.fixture.root / 'build' / name
        return audit.stage_integration(self.fixture.root, self.fixture.repo, self.fixture.version, output), output

    def test_snapshot_before_approval_and_consumer_evidence_is_private_only(self):
        result, output = self.stage()
        self.assertTrue(result.ok, result.payload())
        with zipfile.ZipFile(output) as stream:
            manifest = json.loads(stream.read('artifact-checksums.json'))
            self.assertEqual(manifest['purpose'], 'private-consumer-integration')
            self.assertFalse(manifest['publicRedistributionApproved'])
            self.assertFalse(manifest['runtimeValidationApproved'])
            self.assertTrue(manifest['unsigned'])
            self.assertEqual(manifest['head'], HEAD)
            self.assertTrue(manifest['dirtyTree'])
            self.assertFalse(any(p.startswith('source/design-spec/') for p in stream.namelist()))
            for relative in ('LICENSE', 'LICENSE-DOCS', 'NOTICE'):
                self.assertEqual(stream.read('source/' + relative), LEGAL_DOCUMENTS[relative])
                self.assertIn('source/' + relative, {entry['path'] for entry in manifest['artifacts']})
            for target in audit.TARGETS:
                self.assertEqual(stream.read('maven/' + self.fixture.paths[target, ('legal-notices', 'zip')]), self.fixture.legal_zip)
            for entry in manifest['artifacts']:
                data = stream.read(entry['path'])
                self.assertEqual(digest(data), entry['sha256'])
                self.assertEqual(len(data), entry['size'])

    def test_repeated_inputs_are_deterministic(self):
        first, one = self.stage('one.zip')
        second, two = self.stage('two.zip')
        self.assertTrue(first.ok and second.ok)
        self.assertEqual(one.read_bytes(), two.read_bytes())

    def test_missing_license_copies_block_private_stage(self):
        for relative in ('LICENSE', 'LICENSE-DOCS', 'NOTICE'):
            with self.subTest(relative=relative):
                path = self.fixture.root / relative
                data = path.read_bytes()
                path.unlink()
                result, output = self.stage()
                self.assertFalse(result.ok)
                self.assertIn((relative, 'missing-or-unreadable'), result.findings)
                self.assertFalse(output.exists())
                path.write_bytes(data)

    def test_invalid_root_legal_documents_block_private_stage(self):
        for relative, content, category in (('LICENSE', b'Apache-2.0', 'license-text-sha256'),
                                            ('LICENSE-DOCS', b'CC-BY-4.0', 'license-text-sha256'),
                                            ('NOTICE', b'Copyright Said Elimam', 'owner-notice-invalid')):
            with self.subTest(relative=relative):
                self.fixture.put(relative, content)
                result, output = self.stage()
                self.assertFalse(result.ok)
                self.assertIn((relative, category), result.findings)
                self.assertFalse(output.exists())
                self.fixture.put(relative, LEGAL_DOCUMENTS[relative])

    def test_false_ui_grant_blocks_stage_without_final_approval(self):
        provenance = json.loads(LEGAL_DOCUMENTS['app-ui/source-provenance.json'])
        provenance['ownerReview']['rightsConfirmed'] = False
        self.fixture.put('app-ui/source-provenance.json', encoded(provenance))
        result, output = self.stage()
        self.assertFalse(result.ok)
        self.assertIn(('app-ui/source-provenance.json', 'redistribution-rights-unconfirmed'), result.findings)
        self.assertFalse(output.exists())

    def test_license_copy_change_after_audit_blocks_before_output(self):
        original = audit.read_file
        reads = 0
        def changed(base, relative, *args):
            nonlocal reads
            data = original(base, relative, *args)
            if str(relative) == 'LICENSE-DOCS':
                reads += 1
                if reads > 1:
                    return data + b'changed'
            return data
        with patch.object(audit, 'read_file', side_effect=changed):
            result, output = self.stage()
        self.assertFalse(result.ok)
        self.assertIn('stage-input-changed', {c for _, c in result.findings})
        self.assertFalse(output.exists())

    def test_bad_publication_blocks_before_output(self):
        (self.fixture.repo / self.fixture.paths['app-ui-android', ('', 'aar')]).write_bytes(b'changed')
        result, output = self.stage()
        self.assertFalse(result.ok)
        self.assertFalse(output.exists())

    def test_source_safety_remains_required(self):
        blocked = audit.Audit('source-safety')
        blocked.add('source', 'credential')
        with patch.object(audit, 'check_source', return_value=blocked):
            result, output = self.stage()
        self.assertFalse(result.ok)
        self.assertFalse(output.exists())

    def test_source_state_change_blocks_before_output(self):
        with patch.object(audit, 'integration_state', side_effect=[self.state, {**self.state, 'sourceSha256': 'c' * 64}]):
            result, output = self.stage()
        self.assertIn(('source', 'stage-source-changed'), result.findings)
        self.assertFalse(output.exists())

    def test_artifact_change_after_audit_blocks_before_output(self):
        original = audit.read_file
        reads = 0
        def changed(base, relative, *args):
            nonlocal reads
            data = original(base, relative, *args)
            if str(relative) == self.fixture.paths['app-ui-android', ('', 'aar')]:
                reads += 1
                if reads > 1:
                    return data + b'changed'
            return data
        with patch.object(audit, 'read_file', side_effect=changed):
            result, output = self.stage()
        self.assertFalse(result.ok)
        self.assertIn('stage-input-changed', {c for _, c in result.findings})
        self.assertFalse(output.exists())

    def test_existing_output_is_never_replaced(self):
        output = self.fixture.put('build/integration.zip', 'existing user data')
        result, _ = self.stage()
        self.assertFalse(result.ok)
        self.assertEqual(output.read_text(), 'existing user data')

    def test_output_cannot_escape_workspace_or_follow_symlink(self):
        link = self.fixture.root / 'build/linked.zip'
        link.symlink_to('other.zip')
        for output in (link, self.fixture.root.parent / 'outside.zip'):
            with self.subTest(output=output.name):
                result = audit.stage_integration(self.fixture.root, self.fixture.repo, self.fixture.version, output)
                self.assertFalse(result.ok)

    def test_source_fingerprint_changes_without_git_status_change(self):
        path = self.fixture.put('tracked.kt', 'first')
        with patch.object(audit, 'source_files', return_value=['tracked.kt']), patch.object(audit, 'git', side_effect=[HEAD.encode(), b' M tracked.kt', HEAD.encode(), b' M tracked.kt']):
            first = self.real_state(self.fixture.root)
            path.write_text('second')
            second = self.real_state(self.fixture.root)
        self.assertNotEqual(first['sourceSha256'], second['sourceSha256'])
        self.assertEqual(first['dirtyTree'], second['dirtyTree'])


class CommandTests(unittest.TestCase):
    def test_force_and_invalid_arguments_are_redacted(self):
        out, err = io.StringIO(), io.StringIO()
        with contextlib.redirect_stdout(out), contextlib.redirect_stderr(err):
            self.assertEqual(audit.main(['release', '--force', secret()]), 1)
        self.assertNotIn(secret(), out.getvalue() + err.getvalue())
        self.assertEqual(err.getvalue(), '')

    def test_documented_help(self):
        out = io.StringIO()
        with contextlib.redirect_stdout(out), self.assertRaises(SystemExit) as exited:
            audit.main(['--help'])
        self.assertEqual(exited.exception.code, 0)
        self.assertIn('source', out.getvalue())
        self.assertIn('publication', out.getvalue())
        self.assertIn('stage', out.getvalue())

    def test_fixed_command_output_limit_and_failure_do_not_leak(self):
        with self.assertRaises(audit.ValidationError) as error:
            audit.run_command(Path(audit.__file__).parent, ['python3', '-c', 'print("x" * 1000)'], limit=20)
        self.assertEqual(error.exception.category, 'command-limit')
        with self.assertRaises(audit.ValidationError) as error:
            audit.run_command(Path(audit.__file__).parent, ['python3', '-c', 'import sys; sys.stderr.write("sensitive"); sys.exit(1)'])
        self.assertEqual(error.exception.category, 'command-failed')


if __name__ == '__main__':
    unittest.main()
