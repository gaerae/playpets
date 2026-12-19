// Connecting an AI: one dialog for every kind of provider.
import { confirmAction, keepEdits, showFormError } from '../core/confirm.js';
import { joinSentences, t } from '../core/i18n.js';
import { onEscape } from '../core/keys.js';
import { $, call, data, guard, providerLabel, recall, remember, selected, toast } from '../core/state.js';
import { cliChoice, focusSignIn, renderSignIn, signedOut, startSignIn } from './cli-login.js';

// Per-type dialog behavior: which fields show, whether a model name is mandatory, and the data-flow note.
const providerForms = {
  claude: {
    label: 'Claude Code',
    cli: true,
    endpoint: false,
    key: false,
    modelRequired: false,
    placeholder: t('connection.model_default'),
  },
  codex: {
    label: 'Codex CLI',
    cli: true,
    endpoint: false,
    key: false,
    modelRequired: false,
    placeholder: t('connection.model_default'),
  },
  ollama: {
    endpoint: true,
    key: false,
    modelRequired: true,
    placeholder: t('connection.model_installed', { example: 'llama3.2' }),
    // The address Ollama usually listens at comes from the backend (data.defaults).
    defaultEndpoint: true,
  },
  openai: {
    endpoint: false,
    key: true,
    modelRequired: true,
    placeholder: t('connection.model_placeholder'),
  },
  xai: {
    endpoint: false,
    key: true,
    modelRequired: true,
    placeholder: t('connection.model_placeholder'),
  },
  compatible: {
    endpoint: true,
    key: true,
    modelRequired: true,
    placeholder: t('connection.model_placeholder'),
  },
};
let editProvider = null;
// What to do once a connection was saved or deleted; whoever opened the dialog says.
let afterChange = () => {};
// The friend a new or edited connection goes to: the selected one when opened from a friend, none
// when opened from Settings → Friends & AI, where a connection is edited for whoever uses it.
let dialogFriend = null;
// Opened from Settings → Friends & AI, the form unfolds in place there (no window over the sheet);
// opened from a friend, it is the connection dialog.
let inlineHost = null;
function formHome() {
  const form = $('connection-form'),
    dialog = $('connection-dialog');
  if (form.parentNode !== dialog) dialog.append(form);
}
/** Folds an in-place editor away (or closes the dialog), putting the form back in its dialog. */
export function closeConnectionEditor() {
  if (!inlineHost) {
    if ($('connection-dialog')?.open) $('connection-dialog').close();
    return;
  }
  // Folding it away from inside leaves the focus on Connect an AI, not on the page.
  const inside = inlineHost.contains(document.activeElement);
  inlineHost.hidden = true;
  for (const id of ['ai-connections', 'ai-add']) if ($(id)) $(id).hidden = false;
  inlineHost = null;
  formHome();
  if (inside) $('ai-add')?.focus();
}
/** Whether the connection editor is open, as the dialog or in Settings. */
export const connectionEditorOpen = () => !!inlineHost || !!$('connection-dialog')?.open;
// What to do once the very first friend can talk; app.js says (a chat between friends, or the chat box).
let onFirstConnection = () => {};
// What this computer has, as a kind to start from; nothing found leaves the choice to the person.
const detectedType = () => cliChoice()?.type || (data.detected?.ollama?.length ? 'ollama' : '');
// The kind of AI picked on the dialog's cards ('' while none is).
const aiType = () => $('connection-form').querySelector('input[name="ai-type"]:checked')?.value || '';
function setAiType(type) {
  for (const input of $('connection-form').querySelectorAll('input[name="ai-type"]'))
    input.checked = input.value === type;
}
// Friends without an AI, other than `except`.
const unconnected = except => data.pets.filter(p => !p.providerId && p.id !== except);
async function attachAll(pets, providerId) {
  for (const p of pets) await call('updatePet', p.id, { providerId });
  return pets.length;
}
/** The connection a friend without one can take without being asked: the one every talking friend
 * shares, or the only one saved. With two to choose from, the person chooses. */
export function sharedConnection() {
  const used = new Set(data.pets.map(p => p.providerId).filter(Boolean));
  const choices = used.size ? [...used] : (data.providers || []).map(c => c.id);
  return choices.length === 1 ? choices[0] : null;
}
// The first connection is the moment the yard changes: with two or more friends talking they
// start a chat among themselves right away; with one, the chat box is ready. With nobody there
// yet it only waits for the first friend.
function connected(first, able) {
  if (!first || !able) return;
  onFirstConnection(able);
  chatterTip();
}
// Automatic chatter is on by default and spends the person's own AI plan, so the first connection
// says so once, and where it is turned off.
function chatterTip() {
  if (!data.autoChatter || recall('chatter-tip') === '1') return;
  remember('chatter-tip', '1');
  toast(t('toast.auto_chatter_tip', { section: t('settings.friends_ai'), setting: t('settings.auto_chatter') }));
}
/** The first-run card's "connect now": a CLI found on this computer is connected to every friend
 * without an AI in one step; otherwise the dialog opens for the selected friend. */
// A second press while the first is still saving would make a second connection.
let quickConnecting = false;
export async function quickConnect() {
  // A connection belongs to friends: with none in the yard there is nobody to give it to.
  if (!data.pets.length || quickConnecting) return;
  const choice = cliChoice();
  const shared = sharedConnection();
  // A connection to a CLI that is signed out would fail at the first word: the sign-in starts
  // instead, and the chat's card waits for it (and connects once it ends).
  if (!shared && choice?.signedIn === false) {
    await startSignIn(choice.type);
    return focusSignIn($('chat-sign-in'));
  }
  const type = choice?.type || null;
  if (!type && !shared) return openConnectionDialog(null);
  const first = !data.pets.some(p => p.providerId);
  const targets = unconnected();
  quickConnecting = true;
  try {
    const id = shared || (await call('saveProvider', { id: null, type, model: '', endpoint: '', apiKey: '' })).id;
    const able = data.pets.length - targets.length + (await attachAll(targets, id));
    // This path skips the dialog, so what the plan still costs is said here.
    toast(shared ? t('toast.connection_saved') : t(`connection.note_${type}`));
    connected(first, able);
  } finally {
    quickConnecting = false;
  }
}
export function openConnectionDialog(current, onChange = () => {}, { forFriend = selected, inline = null } = {}) {
  if (dialogSaving) return;
  if (inlineHost && inlineHost !== inline) closeConnectionEditor();
  editProvider = current?.id || null;
  afterChange = onChange;
  dialogFriend = forFriend;
  $('connection-form').reset();
  // A new connection can go to every friend still without one, not only the selected friend.
  const others = unconnected(forFriend).length;
  $('share-all-field').hidden = !!current || !others;
  $('ai-share-all').checked = !current && others > 0;
  $('ai-share-all-label').textContent = t('connection.share_all', { count: others });
  $('connection-error').textContent = '';
  setAiType(current?.type || detectedType());
  $('ai-model').value = current?.model || '';
  $('ai-endpoint').value = current?.endpoint || '';
  $('ai-key').value = '';
  $('ai-key').placeholder = current?.hasKey ? t('connection.key_saved') : t('connection.key_enter');
  $('delete-provider').hidden = !current;
  $('dialog-title').textContent = current ? t('connection.title_edit') : t('connection.title_new');
  $('save-provider').textContent = current ? t('connection.save_edit') : t('connection.save_new');
  updateProviderForm();
  rememberConnectionForm();
  // In Settings the section's own lead already says what the dialog's does.
  const lead = $('connection-form').querySelector('.dialog-description');
  if (lead) lead.hidden = !!inline;
  if (inline) {
    inlineHost = inline;
    inline.append($('connection-form'));
    inline.hidden = false;
    for (const id of ['ai-connections', 'ai-add']) if ($(id)) $(id).hidden = true;
    firstField()?.focus?.();
    return;
  }
  formHome();
  $('connection-dialog').showModal();
  firstField()?.focus?.();
}
// With no kind chosen yet the fields wait; the choice of kind comes first.
const firstField = () => (aiType() ? $('ai-model') : $('connection-form').querySelector('input[name="ai-type"]'));
// What the dialog holds, to tell whether anything was typed since it opened.
const connectionForm = () =>
  [aiType(), ...['ai-model', 'ai-endpoint', 'ai-key'].map(id => $(id).value), $('ai-share-all').checked].join('\n');
let connectionOpened = () => {};
let connectionStart = '';
function rememberConnectionForm() {
  connectionStart = connectionForm();
  connectionOpened();
}
function updateProviderForm() {
  const d = data.detected || {},
    type = aiType();
  // What this computer has is marked on its card; the chosen card is outlined by its checked radio.
  const found = { claude: d.claude, codex: d.codex, ollama: d.ollama?.length };
  for (const card of $('ai-types').querySelectorAll('.ai-type'))
    card.querySelector('.ai-found').hidden = !found[card.dataset.type];
  // Until a kind is picked there is nothing to fill in.
  $('type-fields').hidden = !type;
  $('save-provider').disabled = !type;
  $('connection-help').hidden = !['claude', 'codex', 'ollama'].includes(type);
  $('connection-help').textContent = ['claude', 'codex', 'ollama'].includes(type) ? t(`connection.help_${type}`) : '';
  refreshConnectionSignIn();
  if (!type) return;
  const form = providerForms[type];
  $('endpoint-field').hidden = !form.endpoint;
  $('key-field').hidden = !form.key;
  if (form.defaultEndpoint && !$('ai-endpoint').value) $('ai-endpoint').value = data.defaults?.ollamaEndpoint || '';
  $('ai-model').required = form.modelRequired;
  $('ai-model').placeholder =
    type === 'ollama' && d.ollama?.length
      ? t('connection.model_installed', { example: d.ollama[0] })
      : form.placeholder;
  $('provider-note').textContent = t(`connection.note_${type}`);
  $('model-req').hidden = !form.modelRequired;
  loadModels();
}
/** The dialog's sign-in card: shown for Claude Code or Codex when found here and signed out. */
export function refreshConnectionSignIn() {
  const type = aiType();
  renderSignIn($('connection-sign-in'), (type === 'claude' || type === 'codex') && signedOut(type) ? type : null);
}
// Fill the model combobox from the live provider, so people pick instead of typing.
let modelEpoch = 0;
async function loadModels() {
  const epoch = ++modelEpoch,
    type = aiType(),
    form = providerForms[type];
  $('model-list').replaceChildren();
  $('model-status').classList.remove('error');
  if (!form) return;
  // A server or a key comes first; asking without them only fails.
  const saved = data.providers.find(c => c.id === editProvider);
  if (form.endpoint && !$('ai-endpoint').value && !form.defaultEndpoint) {
    $('model-status').textContent = t('connection.models_after_endpoint');
    return;
  }
  if (form.key && !$('ai-key').value && !saved?.hasKey) {
    $('model-status').textContent = t('connection.models_after_key');
    return;
  }
  $('model-status').textContent = t('connection.models_loading');
  try {
    const list = await call('listModels', {
      id: editProvider,
      type,
      endpoint: $('ai-endpoint').value,
      apiKey: $('ai-key').value,
    });
    if (epoch !== modelEpoch) return;
    for (const name of list) {
      const option = document.createElement('option');
      option.value = name;
      $('model-list').append(option);
    }
    if (type === 'ollama' && !$('ai-model').value && list.length) {
      const untouched = connectionForm() === connectionStart;
      $('ai-model').value = list[0];
      // Provider discovery fills a default, but cannot make other edits part of the baseline.
      if (untouched) rememberConnectionForm();
    }
    // A CLI takes short aliases too, so the line says so there.
    const found = form.cli ? 'connection.models_found_cli' : 'connection.models_found';
    $('model-status').classList.remove('error');
    $('model-status').textContent = list.length ? t(found, { count: list.length }) : t('connection.models_none');
  } catch (e) {
    if (epoch === modelEpoch) {
      $('model-status').classList.add('error');
      showFormError('model-status', e.message);
    }
  }
}
// While a save is under way the dialog can be neither closed nor acted on.
const dialogButtons = ['close-dialog', 'cancel-dialog', 'delete-provider'];
let dialogSaving = false;
// Wires the connection dialog. Called once, by app.js, which says what the first connection leads to.
export function setupConnection({ first = () => {} } = {}) {
  onFirstConnection = first;
  $('ai-endpoint').onchange = loadModels;
  $('ai-key').onchange = loadModels;
  $('ai-types').onchange = () => {
    $('ai-endpoint').value = '';
    $('ai-key').value = '';
    $('ai-model').value = '';
    $('connection-error').textContent = '';
    updateProviderForm();
  };
  $('close-dialog').onclick = $('cancel-dialog').onclick = () => {
    if (!dialogSaving) closeConnectionEditor();
  };
  // In place, Esc folds the editor (or, with unsaved typing, says so) before it would close Settings.
  onEscape(event => {
    if (!inlineHost) return;
    event.preventDefault();
    event.stopPropagation?.();
    if (dialogSaving) return;
    if (connectionForm() === connectionStart) closeConnectionEditor();
    else showFormError('connection-error', t('dialog.unsaved'));
  }, $('connection-form'));
  // A click beside the dialog or Esc does not throw away an address or a key being typed: only
  // Cancel does, and the dialog says so.
  connectionOpened = keepEdits(
    $('connection-dialog'),
    connectionForm,
    () => showFormError('connection-error', t('dialog.unsaved')),
    () => dialogSaving,
  );
  $('connection-form').onsubmit = async e => {
    e.preventDefault();
    if (dialogSaving) return;
    const button = $('save-provider'),
      label = button.textContent,
      id = dialogFriend;
    dialogSaving = true;
    button.disabled = true;
    button.textContent = t('connection.saving');
    for (const b of dialogButtons) $(b).disabled = true;
    try {
      const first = !data.pets.some(p => p.providerId);
      const config = await call('saveProvider', {
        id: editProvider,
        type: aiType(),
        model: $('ai-model').value,
        endpoint: $('ai-endpoint').value,
        apiKey: $('ai-key').value,
      });
      if (id) await call('updatePet', id, { providerId: config.id });
      let able = data.pets.filter(p => p.providerId && p.id !== id).length + (id ? 1 : 0);
      if (!$('share-all-field').hidden && $('ai-share-all').checked)
        able += await attachAll(unconnected(id), config.id);
      $('ai-key').value = '';
      closeConnectionEditor();
      afterChange();
      toast(t('toast.connection_saved'));
      connected(first, able);
    } catch (error) {
      showFormError('connection-error', error.message);
    } finally {
      dialogSaving = false;
      button.disabled = false;
      button.textContent = label;
      for (const b of dialogButtons) $(b).disabled = false;
    }
  };
  $('delete-provider').onclick = guard(async () => {
    const uses = data.pets.filter(p => p.providerId === editProvider).length;
    const provider = data.providers.find(c => c.id === editProvider);
    const label = providerLabel(provider) || 'AI';
    const sure = await confirmAction({
      title: t('connection.delete_confirm', { name: label }),
      body: joinSentences(
        [t('connection.delete_body'), uses ? t('connection.delete_uses', { count: uses }) : ''].filter(Boolean),
      ),
      action: t('connection.delete'),
      danger: true,
    });
    if (!sure) return;
    await call('removeProvider', editProvider);
    closeConnectionEditor();
    afterChange();
    toast(t('toast.connection_deleted'));
  });
}
