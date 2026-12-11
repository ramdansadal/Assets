import test from 'node:test';
import assert from 'node:assert/strict';
import { MAX_LOGO_FILE_BYTES, validateLogoFile } from './logoUpload';

test('validateLogoFile accepts valid SVG and PNG files', () => {
  assert.deepEqual(
    validateLogoFile({ name: 'brand.svg', type: 'image/svg+xml', size: 1024 }),
    { ok: true },
  );
  assert.deepEqual(
    validateLogoFile({ name: 'mark.PNG', type: '', size: 2048 }),
    { ok: true },
  );
});

test('validateLogoFile rejects unsupported file types', () => {
  const result = validateLogoFile({ name: 'notes.txt', type: 'text/plain', size: 120 });
  assert.equal(result.ok, false);
});

test('validateLogoFile rejects empty and oversized files', () => {
  assert.equal(
    validateLogoFile({ name: 'empty.svg', type: 'image/svg+xml', size: 0 }).ok,
    false,
  );
  assert.equal(
    validateLogoFile({
      name: 'huge.png',
      type: 'image/png',
      size: MAX_LOGO_FILE_BYTES + 1,
    }).ok,
    false,
  );
});
