// CSV-style quoting keeps separators, quotes and line breaks inside a key.
export function joinKeys(keys: readonly (string | number)[], separator: string): string {
  return keys
    .map((key) => {
      const text = String(key);
      return !text || text.includes(separator) || /["\r\n]/.test(text)
        ? '"' + text.replaceAll('"', '""') + '"'
        : text;
    })
    .join(separator);
}

export function splitKeys(text: string, separator: string): string[] {
  if (!text) return [];
  const keys: string[] = [];
  let part = '',
    quoted = false;
  for (let i = 0; i < text.length; i++) {
    if (text[i] === '"') {
      if (quoted && text[i + 1] === '"') {
        part += '"';
        i++;
      } else quoted = !quoted;
    } else if (!quoted && text.startsWith(separator, i)) {
      keys.push(part);
      part = '';
      i += separator.length - 1;
    } else part += text[i];
  }
  keys.push(part);
  return keys;
}
