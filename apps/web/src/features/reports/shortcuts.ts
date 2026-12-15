type Key = Pick<KeyboardEvent, 'key' | 'ctrlKey' | 'metaKey' | 'altKey' | 'shiftKey' | 'isComposing' | 'defaultPrevented'>;

export function inboxCommand(event: Key, editing: boolean, modal: boolean) {
  if (editing || modal || event.defaultPrevented || event.isComposing || event.metaKey ||
      event.ctrlKey || event.altKey || (event.shiftKey && event.key !== '?')) return;
  switch (event.key) {
    case '/': return 'search';
    case '?': return 'help';
    case 'j': return 'next';
    case 'k': return 'previous';
    case 'c': return 'comment';
    case 'Escape': return 'back';
  }
}

export function adjacentReport(ids: string[], selected: string | null, direction: 'next' | 'previous') {
  const current = selected ? ids.indexOf(selected) : -1;
  return ids[Math.max(current, 0) + (direction === 'next' ? 1 : -1)];
}

export function sendNote(event: Key) {
  return event.key === 'Enter' && (event.metaKey || event.ctrlKey) &&
    !event.isComposing && !event.shiftKey && !event.altKey && !event.defaultPrevented;
}
