// The listening page: every line can be spoken, and the page shows the words without the stage directions.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { LINES, shown } from '../public/js/hear.js';
import { VOICED } from '../lib/languages.js';
import { tidy, plain } from '../lib/script.js';

test('every line on the listening page has a voice, and its directions are known ones', () => {
  for (const [language, about, text] of LINES) {
    assert.ok(VOICED.has(language), language);
    assert.equal(tidy(text), text, about); // nothing gets thrown away on the server
    assert.equal(shown(text), plain(text), about);
    assert.doesNotMatch(shown(text), /[<>[\]]/);
  }
});
test('the listening page loads its own script and stays out of search results', async () => {
  const page = await readFile(new URL('../public/hear.html', import.meta.url), 'utf8');
  assert.match(page, /src="js\/hear\.js"/);
  assert.match(page, /noindex/);
});
