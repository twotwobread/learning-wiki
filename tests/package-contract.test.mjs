import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('main package and platform packages agree on supported targets and versions', async () => {
  const main = JSON.parse(await readFile(new URL('../npm/nika-skills/package.json', import.meta.url)));
  const targets = JSON.parse(await readFile(new URL('../npm/nika-skills/bin/targets.json', import.meta.url)));
  assert.equal(main.name, '@suyoung9137/nika-skills');
  assert.deepEqual(main.bin, { 'nika-skills': 'bin/nika-skills.cjs', 'learning-wiki': 'bin/nika-skills.cjs' });
  assert.equal(main.repository.url, 'git+https://github.com/twotwobread/nika-skills.git');
  assert.equal(main.repository.directory, 'npm/nika-skills');
  const expected = {
    'linux-x64': { platform: 'linux', arch: 'x64', goos: 'linux', goarch: 'amd64', package: '@suyoung9137/nika-skills-linux-x64', executable: 'nika-skills' },
    'darwin-arm64': { platform: 'darwin', arch: 'arm64', goos: 'darwin', goarch: 'arm64', package: '@suyoung9137/nika-skills-darwin-arm64', executable: 'nika-skills' },
  };
  assert.deepEqual(targets, expected);
  for (const [name, target] of Object.entries(expected)) {
    const pkg = JSON.parse(await readFile(new URL(`../npm/nika-skills-${name}/package.json`, import.meta.url)));
    assert.equal(pkg.name, target.package);
    assert.equal(pkg.repository.url, main.repository.url);
    assert.equal(pkg.repository.directory, `npm/nika-skills-${name}`);
    assert.equal(pkg.version, main.version);
    assert.deepEqual(pkg.os, [target.platform]);
    assert.deepEqual(pkg.cpu, [target.arch]);
    assert.equal(main.optionalDependencies[pkg.name], main.version);
  }
  assert.deepEqual(Object.keys(main.optionalDependencies).sort(), Object.values(expected).map(target => target.package).sort());
});
