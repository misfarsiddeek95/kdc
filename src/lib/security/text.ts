/** Strip control and bidi-override characters, normalise whitespace, cap length. */
export function cleanText(input: unknown, max = 2000): string {
  if (typeof input !== 'string') return '';
  return input
    .normalize('NFC')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F‪-‮⁦-⁩​-‏]/g, '')
    .replace(/\r\n?/g, '\n')
    .replace(/[ \t]+/g, ' ')
    .trim()
    .slice(0, max);
}

/** Cheap heuristics: lots of links or obvious spam keywords. The server decides, never the browser. */
export function looksLikeSpam(text: string): boolean {
  const links = (text.match(/https?:\/\//gi) ?? []).length;
  if (links > 3) return true;
  return /\b(viagra|casino|crypto ?airdrop|seo services|backlinks?)\b/i.test(text);
}
