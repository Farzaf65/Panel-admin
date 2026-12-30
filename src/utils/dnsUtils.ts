const BLOCKED_IRANIAN_IPS = ['10.202.10.10', '10.202.10.11'];

function isValidIpToken(token: string): boolean {
  if (!token) return false;
  const ipv4Regex = /^(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}$/;
  if (ipv4Regex.test(token)) return true;

  if (token.includes(':')) {
    try {
      const parsed = new URL(`http://[${token}]`);
      return parsed.hostname.startsWith('[') && parsed.hostname.endsWith(']');
    } catch {
      return false;
    }
  }

  return false;
}

export function validateCustomDnsInput(rawDns?: string): {
  valid: boolean;
  normalized: string;
  ips: string[];
  error?: string;
} {
  const raw = String(rawDns || '').trim();
  if (!raw) {
    return {
      valid: false,
      normalized: '',
      ips: [],
      error: 'لطفاً حداقل یک آی‌پی DNS معتبر وارد کنید (مثال: 1.1.1.1 یا 8.8.8.8).'
    };
  }

  const tokens = raw
    .split(/[,،;\s\r\n]+/)
    .map((t) => t.trim())
    .filter(Boolean);

  if (tokens.length === 0) {
    return {
      valid: false,
      normalized: '',
      ips: [],
      error: 'لطفاً حداقل یک آی‌پی DNS معتبر وارد کنید.'
    };
  }

  const uniqueIps: string[] = [];
  for (const token of tokens) {
    if (!isValidIpToken(token)) {
      return {
        valid: false,
        normalized: '',
        ips: [],
        error: `آی‌پی DNS واردشده معتبر نیست: «${token}». لطفاً فقط آی‌پی IPv4 یا IPv6 صحیح وارد کنید.`
      };
    }
    if (BLOCKED_IRANIAN_IPS.includes(token)) {
      return {
        valid: false,
        normalized: '',
        ips: [],
        error: `آی‌پی ${token} در لیست مسدودی شبکه است و مجاز نیست.`
      };
    }
    if (!uniqueIps.includes(token)) {
      uniqueIps.push(token);
    }
  }

  return {
    valid: true,
    normalized: uniqueIps.join(', '),
    ips: uniqueIps
  };
}

// Pure TypeScript uncompressed PKZIP builder for downloading multiple .conf files as a .zip archive
const crcTable = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    crc = crcTable[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

export function buildZipBlobFromTextFiles(files: Array<{ name: string; content: string }>): Blob {
  const encoder = new TextEncoder();
  const localParts: Uint8Array[] = [];
  const centralParts: Uint8Array[] = [];
  const usedNames = new Map<string, number>();
  let offset = 0;

  for (const file of files) {
    let safeName = file.name.replace(/[/\\]/g, '_') || 'config.conf';
    const seenCount = usedNames.get(safeName) || 0;
    usedNames.set(safeName, seenCount + 1);
    if (seenCount > 0) {
      const dotIdx = safeName.lastIndexOf('.');
      safeName = dotIdx > 0
        ? `${safeName.slice(0, dotIdx)}_${seenCount + 1}${safeName.slice(dotIdx)}`
        : `${safeName}_${seenCount + 1}`;
    }

    const nameBytes = encoder.encode(safeName);
    const dataBytes = encoder.encode(file.content);
    const crc = crc32(dataBytes);

    // Local file header (30 bytes + name)
    const localHeader = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(localHeader.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(6, 0x0800, true); // UTF-8 flag
    lv.setUint16(8, 0, true); // Store (no compression)
    lv.setUint16(10, 0, true);
    lv.setUint16(12, 0x5421, true);
    lv.setUint32(14, crc, true);
    lv.setUint32(18, dataBytes.length, true);
    lv.setUint32(22, dataBytes.length, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true);
    localHeader.set(nameBytes, 30);

    localParts.push(localHeader, dataBytes);

    // Central directory header (46 bytes + name)
    const centralHeader = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(centralHeader.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0x0800, true);
    cv.setUint16(10, 0, true);
    cv.setUint16(12, 0, true);
    cv.setUint16(14, 0x5421, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, dataBytes.length, true);
    cv.setUint32(24, dataBytes.length, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    cv.setUint32(38, 0, true);
    cv.setUint32(42, offset, true);
    centralHeader.set(nameBytes, 46);

    centralParts.push(centralHeader);
    offset += localHeader.length + dataBytes.length;
  }

  let centralSize = 0;
  for (const cp of centralParts) centralSize += cp.length;

  const endRecord = new Uint8Array(22);
  const ev = new DataView(endRecord.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, files.length, true);
  ev.setUint16(10, files.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, 0, true);

  return new Blob([...localParts, ...centralParts, endRecord] as BlobPart[], { type: 'application/zip' });
}
