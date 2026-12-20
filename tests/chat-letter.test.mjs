// The year-end letter in its writer's conversation (panel/chat.js with yard/letter.js): drawn on
// paper before the session's lines, answered from the message box with or without an AI, and read
// once the conversation shows (docs/design/2026-11-09-a-winter-to-share.md, 2026-12-20).
import assert from 'node:assert/strict';
import test from 'node:test';
import { installDom, installStorage } from './support/dom.mjs';

let history = [];
const answers = [],
  chats = [];
globalThis.playPets = {
  getChat: async () => ({ ok: true, data: history }),
  answerLetter: async (...args) => {
    answers.push(args);
    return { ok: true, data: null };
  },
  letterBack: async () => ({ ok: true, data: null }),
  chat: async (...args) => {
    chats.push(args);
    return { ok: true, data: null };
  },
  updatePet: async () => assert.fail('no AI is connected to answer a letter'),
  befriend: async () => ({ ok: true, data: {} }),
  befriendMany: async () => ({ ok: true, data: {} }),
};
const state = await import('../src/core/state.js');
const { list, t } = await import('../src/core/i18n.js');
const { messagesChanged, refreshChat, renderChat, setupChat } = await import('../src/panel/chat.js');

const LETTER = { year: 2026, friend: 'a', text: 'Dear you,\nWhat a year.', answer: null, at: 5 };
function page(ctx, { providerId, letters = [LETTER], panelHidden = false } = {}) {
  const { document } = installDom(ctx, {
    anyId: true,
    props: { value: '', scrollHeight: 40, scrollTop: 0, clientHeight: 100 },
  });
  installStorage(ctx);
  globalThis.Option = class {};
  const friend = { id: 'a', assetId: 'cat', name: 'Mochi', providerId };
  state.setData({ pets: [friend], providers: [], assets: [], busy: [], letters: letters.map(l => ({ ...l })) });
  state.setSelected('a');
  state.temporaryMessages.clear();
  history = [];
  answers.length = 0;
  chats.length = 0;
  const get = id => document.getElementById(id);
  get('panel-pet').hidden = panelHidden;
  setupChat();
  renderChat(friend);
  return get;
}
const lines = get => [...get('chat-log').children].filter(n => n.classList?.contains('message'));
const submit = get => get('chat-form').onsubmit({ preventDefault() {} });

test('a friend\u2019s letter opens its conversation on paper, before the session\u2019s lines', async ctx => {
  const get = page(ctx, { providerId: 'local' });
  history = [{ role: 'user', content: 'Hi' }];
  await refreshChat();
  const [letter, said] = lines(get);
  assert.ok(letter.classList.contains('letter'));
  assert.ok(letter.textContent.includes(t('letter.title', { name: 'Mochi' })));
  assert.ok(letter.textContent.includes('Dear you,\nWhat a year.'));
  assert.ok(letter.querySelector('.letter-reply'), 'it can be written back to');
  assert.equal(said.textContent, 'Hi');
  assert.equal(get('clear-chat').disabled, false);
  history = [];
  await refreshChat();
  assert.equal(get('clear-chat').disabled, false, 'a letter alone can be cleared too');
});

test('without an AI an unanswered letter starts the box as its answer, and nothing goes to an AI', async ctx => {
  const get = page(ctx);
  await refreshChat();
  assert.equal(get('message').placeholder, t('letter.answer_placeholder'));
  assert.equal(get('message').maxLength, 200);
  assert.equal(get('chat-note').textContent, t('letter.private'));
  get('message').value = '  More hikes  ';
  await submit(get);
  assert.deepEqual(answers, [[2026, 'More hikes']]);
  assert.deepEqual(chats, []);
  assert.equal(state.data.letters[0].answer, 'More hikes');
  assert.equal(get('message').value, '');
  await refreshChat();
  const shown = lines(get).map(n => n.textContent);
  assert.ok(shown.includes('More hikes'));
  assert.ok(
    list('letter.thanks').some(line => shown.some(text => text.includes(line))),
    'the friend thanks',
  );
  assert.ok(!get('chat-log').querySelector('.letter-reply'), 'answered: no button');
  assert.equal(get('message').placeholder, t('chat.placeholder'), 'the box is the chat\u2019s again');
  assert.equal(get('message').maxLength, 4000);
});

test('with an AI, Write back under the letter turns the box to its answer, and Escape turns it back', async ctx => {
  const get = page(ctx, { providerId: 'local' });
  await refreshChat();
  assert.equal(get('message').placeholder, t('chat.placeholder'));
  const reply = get('chat-log').querySelector('.letter-reply');
  assert.equal(reply.textContent, t('letter.answer_label'));
  const chatNote = get('chat-note').textContent;
  assert.notEqual(chatNote, t('letter.private'));
  reply.onclick();
  assert.equal(get('message').placeholder, t('letter.answer_placeholder'));
  assert.equal(reply.getAttribute('aria-pressed'), 'true');
  assert.equal(get('chat-note').textContent, t('letter.private'), 'the note says an answer stays here');
  await get('message').dispatch('keydown', { key: 'Escape', preventDefault() {} });
  assert.equal(get('message').placeholder, t('chat.placeholder'));
  assert.equal(reply.getAttribute('aria-pressed'), 'false');
  assert.equal(get('chat-note').textContent, chatNote, 'and goes back to the chat\u2019s own note');
  reply.onclick();
  get('message').value = 'Camping';
  await submit(get);
  assert.deepEqual(answers, [[2026, 'Camping']]);
  assert.deepEqual(chats, [], 'an answer is not a chat turn');
});

test('the letter is read once its conversation shows', async ctx => {
  page(ctx, { providerId: 'local', panelHidden: true });
  await refreshChat();
  assert.equal(state.recall('letter-opened-2026-5'), null, 'drawn out of sight: not read');
  page(ctx, { providerId: 'local' });
  await refreshChat();
  assert.equal(state.recall('letter-opened-2026-5'), '1');
});

// The first friend is selected the moment it comes, so its conversation was drawn before any letter:
// one that comes later (or a note) asks for the conversation to be drawn again (app.js drawPushed),
// or opening it from the name tag would show the empty log.
test('a letter that comes to the friend already selected asks for its conversation again', async ctx => {
  const get = page(ctx, { letters: [] });
  await refreshChat();
  assert.equal(lines(get).length, 0);
  assert.equal(messagesChanged(), false);
  state.data.letters = [{ ...LETTER }];
  assert.equal(messagesChanged(), true, 'a new letter');
  await refreshChat();
  assert.equal(messagesChanged(), false);
  assert.ok(lines(get)[0].classList.contains('letter'));
  state.data.notes = [{ friend: 'a', days: 100, years: 0, at: 9 }];
  assert.equal(messagesChanged(), true, 'a new note');
  state.data.notes = [{ friend: 'b', days: 100, years: 0, at: 9 }];
  await refreshChat();
  state.data.notes.push({ friend: 'b', days: 200, years: 0, at: 10 });
  assert.equal(messagesChanged(), false, 'another friend\u2019s note');
});

// Connecting an AI from the first steps opens the friend's conversation with the letter waiting:
// the box it started as an answer only for want of an AI turns back into the chat's, while one the
// person turned with Write back stays an answer.
test('a friend given an AI while its letter waits gets the chat box back, unless Write back was pressed', async ctx => {
  const get = page(ctx, { letters: [{ ...LETTER, year: 2027, at: 7 }] });
  await refreshChat();
  assert.equal(get('message').placeholder, t('letter.answer_placeholder'));
  const friend = state.data.pets[0];
  friend.providerId = 'local';
  renderChat(friend);
  assert.equal(get('message').placeholder, t('chat.placeholder'));
  assert.equal(get('message').maxLength, 4000);
  assert.notEqual(get('chat-note').textContent, t('letter.private'));
  await refreshChat();
  get('chat-log').querySelector('.letter-reply').onclick();
  renderChat(friend);
  assert.equal(get('message').placeholder, t('letter.answer_placeholder'), 'pressed: it stays an answer');
  await get('message').dispatch('keydown', { key: 'Escape', preventDefault() {} });
});
