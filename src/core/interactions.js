// Keep browser commands out of the scenery while preserving text editing and keyboard orientation.
export function setupInteractions() {
  document.addEventListener('contextmenu', event => {
    if (!event.target.closest('input, textarea, [contenteditable="true"]')) event.preventDefault();
  });
  document.addEventListener('pointerdown', () => document.documentElement.classList.add('pointer-input'), true);
  document.addEventListener(
    'keydown',
    event => {
      // Any key that moves or acts (Tab, an arrow, Enter, Escape, Space, a shortcut's key) is the
      // keyboard taking over; a letter typed into a field and a modifier alone are not.
      const modifier = ['Shift', 'Control', 'Alt', 'Meta', 'CapsLock', 'Fn'].includes(event.key);
      if ((event.key.length > 1 || event.key === ' ') && !modifier)
        document.documentElement.classList.remove('pointer-input');
    },
    true,
  );
}
