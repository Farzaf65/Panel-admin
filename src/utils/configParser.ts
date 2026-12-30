export interface ParsedFileBatch {
  id: string;
  fileName: string;
  rawContent: string;
  configs: string[];
}

export interface OpenVpnSubEntry {
  subscriptionUrl: string;
  subscriptionPassword?: string;
}

export function validateHttpSubUrl(raw: string): string | null {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
    if (!parsed.hostname) return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

export function formatOpenVpnSubBlock(subscriptionUrl: string, subscriptionPassword?: string): string {
  const cleanUrl = subscriptionUrl.trim();
  const cleanPass = String(subscriptionPassword || '').trim();
  return cleanPass
    ? `🔗 لینک ساب: ${cleanUrl}\n🔑 رمز دانلود: ${cleanPass}`
    : `🔗 لینک ساب: ${cleanUrl}`;
}

export function extractOpenVpnSubAndPassword(text: string): {
  subscriptionUrl?: string;
  subscriptionPassword?: string;
} {
  if (!text || typeof text !== 'string') return {};
  const normalized = text.replace(/\uFEFF/g, '').replace(/\r\n/g, '\n').replace(/\r/g, '\n').trim();
  if (!normalized) return {};

  // Do not misinterpret WireGuard or full .ovpn profiles
  if (/^\s*\[Interface\]/mi.test(normalized) || /^\s*(?:client\b|dev\s+tun\b)/mi.test(normalized)) {
    return {};
  }

  const urlMatch = normalized.match(/https?:\/\/[^\s"'<>|;]+/i);
  if (!urlMatch) return {};
  const safeUrl = validateHttpSubUrl(urlMatch[0]);
  if (!safeUrl) return {};

  let password: string | undefined;

  // 1. Same-line pipe / semicolon / tab / multi-space separator: URL | PASS
  const lines = normalized.split('\n').map(l => l.trim()).filter(Boolean);
  for (const line of lines) {
    if (line.includes(urlMatch[0])) {
      const afterUrl = line.slice(line.indexOf(urlMatch[0]) + urlMatch[0].length).trim();
      const pipeClean = afterUrl.replace(/^[\s|;:,]+/, '').trim();
      if (pipeClean && !/^https?:\/\//i.test(pipeClean)) {
        password = pipeClean.replace(/^(?:🔑\s*)?(?:رمز(?:\s*(?:دانلود|عبور|ورود))?|پسورد|password|pass|pw)(?:\s*[:：=]\s*|\s+)/i, '').trim();
        break;
      }
    }
  }

  // 2. Explicit password label on another line
  if (!password) {
    for (const line of lines) {
      const pwLabelMatch = line.match(/^(?:🔑\s*)?(?:رمز(?:\s*(?:دانلود|عبور|ورود))?|پسورد|password|pass|pw)\s*[:：=]\s*(.+)$/i);
      if (pwLabelMatch && pwLabelMatch[1].trim() && !/^https?:\/\//i.test(pwLabelMatch[1].trim())) {
        password = pwLabelMatch[1].trim();
        break;
      }
    }
  }

  // 3. Two-line pair: line 1 = URL, line 2 = password (no URL)
  if (!password && lines.length >= 2) {
    const urlLineIdx = lines.findIndex(l => l.includes(urlMatch[0]));
    if (urlLineIdx !== -1 && lines[urlLineIdx + 1] && !/https?:\/\//i.test(lines[urlLineIdx + 1])) {
      password = lines[urlLineIdx + 1]
        .replace(/^(?:🔑\s*)?(?:رمز(?:\s*(?:دانلود|عبور|ورود))?|پسورد|password|pass|pw)(?:\s*[:：=]\s*|\s+)/i, '')
        .trim();
    }
  }

  return {
    subscriptionUrl: safeUrl,
    ...(password ? { subscriptionPassword: password } : {})
  };
}

const cleanDividerLines = (text: string): string => {
  return text
    .split('\n')
    .filter((line) => {
      const t = line.trim();
      if (/^={5,}$/.test(t)) return false;
      if (/^-{5,}$/.test(t)) return false;
      if (/^#{2,}\s*\[\d+\].*$/.test(t)) return false;
      return true;
    })
    .join('\n')
    .trim();
};

/**
 * Splits raw pasted text or the contents of a .conf / .txt / .ovpn / .csv file
 * into complete individual config blocks without breaking multi-line WireGuard,
 * OpenVPN .ovpn files, or OpenVPN Subscription Link + Password pairs.
 */
export function splitRawConfigText(raw: string): string[] {
  if (!raw || typeof raw !== 'string') return [];
  const normalized = raw
    .replace(/\uFEFF/g, '')
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .trim();

  if (!normalized) return [];

  // 1. WireGuard .conf format (one or multiple [Interface] ... [Peer] ... blocks)
  if (/^\s*\[Interface\]/mi.test(normalized)) {
    const parts = normalized
      .split(/(?=^\s*\[Interface\])/gmi)
      .map(cleanDividerLines)
      .filter((part) => /\[Interface\]/i.test(part) && part.length > 0);
    if (parts.length > 0) return parts;
  }

  // 2. OpenVPN .ovpn multi-line configs
  if (/^\s*(?:client\b|dev\s+tun\b)/mi.test(normalized) && normalized.includes('\n')) {
    if (/\n\s*={5,}\s*\n/.test(normalized)) {
      const byDivider = normalized.split(/\n\s*={5,}\s*\n/).map(cleanDividerLines).filter(Boolean);
      if (byDivider.length > 0) return byDivider;
    }
    const byClient = normalized
      .split(/(?=^\s*client\s*$)/gmi)
      .map(cleanDividerLines)
      .filter((p) => /\bdev\s+tun\b/i.test(p) || /^\s*client\b/i.test(p));
    if (byClient.length > 0) return byClient;
    return [cleanDividerLines(normalized)].filter(Boolean);
  }

  // 3. Multi-line DNS Gaming packs
  if (/IPv4\s+Primary\s*:/i.test(normalized)) {
    if (/\n\s*={5,}\s*\n/.test(normalized)) {
      const parts = normalized.split(/\n\s*={5,}\s*\n/).map(cleanDividerLines).filter(Boolean);
      if (parts.length > 0) return parts;
    }
    const byPackHeader = normalized
      .split(/(?=^\s*(?:🎮|🎁|🌍)\s*پک\s+DNS)/gmi)
      .map(cleanDividerLines)
      .filter(Boolean);
    if (byPackHeader.length > 1 || /^\s*(?:🎮|🎁|🌍)\s*پک\s+DNS/i.test(normalized)) {
      return byPackHeader;
    }
    const byIpv4 = normalized
      .split(/(?=^\s*(?:🔹\s*)?IPv4\s+Primary\s*:)/gmi)
      .map(cleanDividerLines)
      .filter(Boolean);
    if (byIpv4.length > 0) return byIpv4;
  }

  // 4. Generic divider-separated multi-line blocks (e.g. =====)
  if (/\n\s*={5,}\s*\n/.test(normalized)) {
    const parts = normalized.split(/\n\s*={5,}\s*\n/).map(cleanDividerLines).filter(Boolean);
    if (parts.length > 0) return parts;
  }

  // 5. OpenVPN Subscription Link + Password blocks (keep URL + password paired together)
  if (/https?:\/\/[^\s]+/i.test(normalized)) {
    // Blank-line separated blocks first
    if (/\n\s*\n/.test(normalized)) {
      const blankParts = normalized.split(/\n\s*\n+/).map(cleanDividerLines).filter(Boolean);
      if (blankParts.length > 1 || blankParts.every(p => /https?:\/\//i.test(p))) {
        return blankParts;
      }
    }

    const lines = normalized
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => l.length > 0 && !/^={5,}$/.test(l) && !/^#{2,}\s*\[\d+\]/.test(l));

    const paired: string[] = [];
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (/https?:\/\/[^\s]+/i.test(line)) {
        const hasInlinePass = Boolean(extractOpenVpnSubAndPassword(line).subscriptionPassword);
        const nextLine = lines[i + 1];
        if (!hasInlinePass && nextLine && !/https?:\/\/[^\s]+/i.test(nextLine)) {
          paired.push(`${line}\n${nextLine}`);
          i++;
        } else {
          paired.push(line);
        }
      } else {
        paired.push(line);
      }
    }
    if (paired.length > 0) return paired;
  }

  // 6. Fallback: single-line entries / CSV
  return normalized
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && !/^={5,}$/.test(l) && !/^#{2,}\s*\[\d+\]/.test(l));
}

/**
 * Combines raw pasted text and an optional array of pre-read file contents/blocks
 * into a deduplicated list of intact config blocks.
 */
export function parseRawConfigBlocks(rawText?: string, configsList?: string[]): string[] {
  const result: string[] = [];
  const seen = new Set<string>();

  const pushUnique = (items: string[]) => {
    for (const item of items) {
      const trimmed = item.trim();
      if (trimmed && !seen.has(trimmed)) {
        seen.add(trimmed);
        result.push(trimmed);
      }
    }
  };

  if (Array.isArray(configsList)) {
    for (const entry of configsList) {
      if (typeof entry === 'string' && entry.trim()) {
        pushUnique(splitRawConfigText(entry));
      }
    }
  }

  if (typeof rawText === 'string' && rawText.trim()) {
    pushUnique(splitRawConfigText(rawText));
  }

  return result;
}
