"""Static invariants for the public release workflow."""

from pathlib import Path
import re
import subprocess
import sys
import unittest

import check_publication as audit


ROOT = Path(__file__).resolve().parents[1]
WORKFLOW = (ROOT / '.github/workflows/publish.yml').read_text()
sys.path.insert(0, str(ROOT / 'simt-font/sources'))

from families import FAMILIES, WEB_FLAVORS  # noqa: E402


class PublishWorkflowTests(unittest.TestCase):
    def test_every_action_is_pinned_to_an_immutable_commit(self):
        actions = re.findall(r'^\s*- uses:\s*(\S+)', WORKFLOW, re.MULTILINE)
        self.assertTrue(actions)
        for action in actions:
            with self.subTest(action=action):
                self.assertRegex(action, r'@[0-9a-f]{40}$')

    def test_every_checkout_builds_the_tag_on_push_and_on_dispatch(self):
        self.assertIn('  workflow_dispatch:\n    inputs:\n      tag:\n', WORKFLOW)
        refs = re.findall(r'actions/checkout@.*\n        with:\n          ref: (.*)$', WORKFLOW, re.MULTILINE)
        self.assertEqual(len(refs), WORKFLOW.count('actions/checkout@'))
        self.assertEqual(refs[0], 'refs/tags/${{ inputs.tag || github.ref_name }}')
        self.assertEqual(set(refs[1:]), {'refs/tags/${{ needs.resolve.outputs.tag }}'})
        # Only the run's own tag name may differ between the two triggers.
        self.assertEqual(WORKFLOW.count('github.ref_name'), WORKFLOW.count('inputs.tag || github.ref_name'))
        self.assertNotIn('github.ref }}', WORKFLOW)

    def test_all_release_units_have_exact_package_guards(self):
        self.assertIn('package="app.simt:app-ui"', WORKFLOW)
        self.assertIn('package="@simt-dev/web-ui"', WORKFLOW)
        self.assertIn("manifest.name !== '@simt-dev/web-ui'", WORKFLOW)
        self.assertIn('manifest.version !== version', WORKFLOW)
        self.assertIn('does not match VERSION_NAME=', WORKFLOW)

    def test_font_release_is_guarded_by_its_documented_version(self):
        font_job = WORKFLOW.split('\n  simt_font:\n', 1)[1].split('\n  release:\n', 1)[0]
        self.assertIn("if: needs.resolve.outputs.library == 'simt-font'", font_job)
        self.assertIn(
            'python3 simt-font/scripts/check_release.py --tag-version "$TAG_VERSION"',
            font_job,
        )
        # The version rule has one executable owner, not an inline shell parser.
        self.assertNotIn('sed -n', font_job)

    def test_font_release_compares_the_released_binaries_with_the_rebuild(self):
        font_job = WORKFLOW.split('\n  simt_font:\n', 1)[1].split('\n  release:\n', 1)[0]
        self.assertIn('--released-root simt-font/fonts', font_job)
        self.assertIn('--rebuilt-root "$RUNNER_TEMP/simt-font-sources/fonts"', font_job)
        self.assertIn('simt-font/scripts/check_release.py', font_job)

    def test_font_release_checks_both_builds_against_the_sources(self):
        font_job = WORKFLOW.split('\n  simt_font:\n', 1)[1].split('\n  release:\n', 1)[0]
        self.assertIn('python3 simt-font/scripts/check-integrity.py', font_job)
        self.assertIn('python3 -m venv "$RUNNER_TEMP/font-build-venv"', font_job)
        self.assertIn('pip" install --quiet -r simt-font/requirements.txt', font_job)
        self.assertEqual(font_job.count('simt-font/scripts/check_ufo_sources.py'), 2)
        self.assertIn('--font-dir simt-font/fonts/ttf', font_job)
        self.assertIn('--font-dir "$RUNNER_TEMP/simt-font-sources/fonts/ttf"', font_job)
        self.assertIn('simt-font/scripts/check_design.py', font_job)
        self.assertIn('simt-font/scripts/check_outlines.py', font_job)
        self.assertIn('simt-font/scripts/check_shaping.py', font_job)
        # Compiled table order depends on the build interpreter, so a raw byte
        # comparison would fail on a different platform for identical fonts.
        self.assertNotIn('cmp "simt-font/$file"', font_job)

    def test_font_release_attaches_every_face_of_every_family_and_nothing_else(self):
        upload = re.search(r'gh release upload "\$TAG" \\\n((?:.*\\\n)*.*)', WORKFLOW).group(1)
        attached = sorted(
            path.relative_to(ROOT).as_posix()
            for pattern in re.findall(r'simt-font/\S+', upload)
            for path in ROOT.glob(pattern)
        )
        recorded = sorted(
            f'simt-font/fonts/{folder}/{family.id}-{style}.{extension}'
            for family in FAMILIES.values()
            for style in family.styles
            for folder, extension in (('ttf', 'ttf'), *(('webfonts', flavor) for flavor in WEB_FLAVORS))
        )
        self.assertEqual(attached, recorded)

    def test_release_tag_pattern_accepts_each_library(self):
        match = re.search(r'\[\[ "\$TAG" =~ \^(.*)\$ \]\]', WORKFLOW)
        self.assertIsNotNone(match)
        pattern = re.compile(match.group(1))
        for tag in ('app-ui-v0.1.0', 'web-ui-v0.1.3', 'simt-font-v0.4.0'):
            with self.subTest(tag=tag):
                self.assertIsNotNone(pattern.fullmatch(tag))
        for tag in ('simt-font-v1.100', 'simt-font-v0.4', 'simt-font-0.4.0', 'app-ui-0.1.0'):
            with self.subTest(tag=tag):
                self.assertIsNone(pattern.fullmatch(tag))

    def test_every_release_library_has_a_publish_job(self):
        libraries = re.findall(r'^            ([a-z0-9][a-z0-9-]*)\)$', WORKFLOW, re.MULTILINE)
        self.assertEqual(sorted(libraries), ['app-ui', 'simt-font', 'web-ui'])
        for library in libraries:
            with self.subTest(library=library):
                self.assertIn(f"needs.resolve.outputs.library == '{library}'", WORKFLOW)

    def test_web_publish_uses_only_workflow_bound_oidc(self):
        web_job = WORKFLOW.split('\n  web_ui:\n', 1)[1].split('\n  release:\n', 1)[0]
        self.assertIn('id-token: write', web_job)
        self.assertIn('environment: release', web_job)
        self.assertIn('npm publish --provenance --access public', web_job)
        self.assertNotIn('NPM_TOKEN', web_job)
        self.assertNotIn('NODE_AUTH_TOKEN', web_job)
        self.assertIn('scripts/check_publication.py source --root .', web_job)
        self.assertIn('npm --prefix web-ui run check', web_job)

    def test_web_publish_installs_a_supported_npm_cli(self):
        web_job = WORKFLOW.split('\n  web_ui:\n', 1)[1].split('\n  release:\n', 1)[0]
        self.assertIn("node-version: '24'", web_job)
        self.assertIn('npm install --global npm@11.21.3', web_job)

    def test_current_library_release_notes_are_extractable(self):
        releases = (
            ('app-ui', '0.1.0', 'Maven Central publication'),
            ('app-ui', '0.2.0', 'PlayCoreUpdateChecker'),
            ('app-ui', '0.3.0', '`SimtSpacing`'),
            ('web-ui', '0.1.0', 'Published `@simt-dev/web-ui`'),
            ('web-ui', '0.1.1', 'Reusable marquee and finale sections'),
            ('simt-font', '0.4.0', 'Font software version `1.100`'),
            ('simt-font', '0.10.2', 'Simt Display and Simt Text'),
            ('simt-font', '0.11.0', 'WOFF2'),
        )
        for library, version, marker in releases:
            with self.subTest(library=library, version=version):
                result = subprocess.run(
                    ['awk', '-v', f'lib={library}', '-v', f'v={version}',
                     '-f', 'scripts/release-notes.awk', 'CHANGELOG.md'],
                    cwd=ROOT, capture_output=True, text=True, check=True,
                )
                self.assertIn(marker, result.stdout)
                self.assertNotIn('\n## ', result.stdout)

    def test_app_ui_installs_the_font_tooling_before_the_release_check(self):
        app_job = WORKFLOW.split('\n  app_ui:\n', 1)[1].split('\n  web_ui:\n', 1)[0]
        install = app_job.index('-r simt-font/requirements.txt')
        self.assertLess(install, app_job.index('releaseCheck\n'))
        self.assertIn('font-build-venv/bin" >> "$GITHUB_PATH"', app_job)

    def test_registry_credentials_are_scoped_to_the_maven_publish_step(self):
        self.assertNotIn('Check release secrets', WORKFLOW)
        self.assertEqual(WORKFLOW.count('secrets.'), 4)
        publish_step = WORKFLOW.split('- name: Publish to Maven Central', 1)[1].split('\n  web_ui:', 1)[0]
        for name in ('CENTRAL_PORTAL_USERNAME', 'CENTRAL_PORTAL_PASSWORD', 'SIGNING_KEY', 'SIGNING_PASSWORD'):
            self.assertIn('secrets.' + name, publish_step)

    def test_publication_checks_are_retry_safe(self):
        self.assertIn('Check Maven Central publication', WORKFLOW)
        self.assertIn('Check npm publication', WORKFLOW)
        self.assertIn("steps.central.outputs.published != 'true'", WORKFLOW)
        self.assertIn("steps.npm.outputs.published != 'true'", WORKFLOW)

    def test_the_published_check_covers_every_maven_library(self):
        listed = re.search(r'^          libraries=\((.*)\)$', WORKFLOW, re.MULTILINE)
        self.assertIsNotNone(listed)
        self.assertEqual(listed.group(1).split(), [library.name for library in audit.LIBRARIES])

    def test_release_notes_are_checked_before_publication(self):
        resolve_job = WORKFLOW.split('\n  resolve:\n', 1)[1].split('\n  app_ui:\n', 1)[0]
        self.assertIn('scripts/release-notes.awk', resolve_job)
        self.assertIn('Missing CHANGELOG.md section', resolve_job)

    def test_github_release_requires_notes_and_updates_existing_releases(self):
        release_job = WORKFLOW.split('\n  release:\n', 1)[1]
        self.assertIn('needs: [resolve, app_ui, web_ui, simt_font]', release_job)
        self.assertIn("needs.simt_font.result == 'success'", release_job)
        self.assertIn('gh release upload "$TAG"', release_job)
        self.assertIn('--clobber', release_job)
        self.assertIn('the TTF, WOFF2 and WOFF files are attached', release_job)
        self.assertIn('Missing CHANGELOG.md section', release_job)
        self.assertIn('gh release view', release_job)
        self.assertIn('gh release edit', release_job)
        # A tag move turns an existing release into a draft; a rerun must publish it.
        self.assertIn('--draft=false', release_job)
        self.assertIn('gh release create', release_job)
        self.assertIn('--verify-tag', release_job)


if __name__ == '__main__':
    unittest.main()
