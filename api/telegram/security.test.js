import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatTelegramGroup,
  isAllowedOrigin,
  isValidChatId,
} from './_security.js';

test('isAllowedOrigin accepts same-host Origin/Referer and rejects cross-site origins', () => {
  assert.equal(
    isAllowedOrigin({
      headers: { host: 'app.example.com', origin: 'https://app.example.com' },
    }),
    true
  );

  assert.equal(
    isAllowedOrigin({
      headers: { host: 'app.example.com', origin: 'https://evil.example.net' },
    }),
    false
  );

  assert.equal(
    isAllowedOrigin({
      headers: { host: 'app.example.com' },
    }),
    false
  );
});

test('isValidChatId only accepts numeric Telegram chat IDs', () => {
  assert.equal(isValidChatId('-1001234567890'), true);
  assert.equal(isValidChatId('123456789'), true);
  assert.equal(isValidChatId('abc'), false);
  assert.equal(isValidChatId('123'), false);
});

test('formatTelegramGroup normalizes t.me links, usernames, and rejects invalid input', () => {
  assert.equal(formatTelegramGroup('https://t.me/my_shop_group'), '@my_shop_group');
  assert.equal(formatTelegramGroup('my_shop_group'), '@my_shop_group');
  assert.equal(formatTelegramGroup('-1001234567890'), '-1001234567890');
  assert.equal(formatTelegramGroup('<script>alert(1)</script>'), '');
});
