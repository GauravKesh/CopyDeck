(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.CopyDeckResumeParser = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const MAX_RESUME_BYTES = 10 * 1024 * 1024;

  async function decompressBytes(bytes, format) {
    if (typeof DecompressionStream === 'undefined') {
      throw new Error('DecompressionStream is not supported in this environment.');
    }
    const ds = new DecompressionStream(format);
    const writer = ds.writable.getWriter();
    writer.write(bytes);
    writer.close();

    const reader = ds.readable.getReader();
    const chunks = [];
    let total = 0;
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      if (value) {
        chunks.push(value);
        total += value.length;
      }
    }
    const out = new Uint8Array(total);
    let offset = 0;
    for (const chunk of chunks) {
      out.set(chunk, offset);
      offset += chunk.length;
    }
    return out;
  }

  function readUint16LE(bytes, offset) {
    return bytes[offset] | (bytes[offset + 1] << 8);
  }

  function readUint32LE(bytes, offset) {
    return (
      (bytes[offset] |
        (bytes[offset + 1] << 8) |
        (bytes[offset + 2] << 16) |
        (bytes[offset + 3] << 24)) >>>
      0
    );
  }

  function decodeXmlEntities(str) {
    return str
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&apos;/g, "'")
      .replace(/&#(\d+);/g, (_, num) => String.fromCharCode(Number(num)))
      .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)));
  }

  async function extractTextFromDocxBytes(bytes) {
    if (!(bytes instanceof Uint8Array) || bytes.length < 22) {
      throw new Error('Invalid DOCX file.');
    }

    // Locate End of Central Directory (0x06054b50)
    let eocdOffset = -1;
    const minSearch = Math.max(0, bytes.length - 65557);
    for (let i = bytes.length - 22; i >= minSearch; i -= 1) {
      if (
        bytes[i] === 0x50 &&
        bytes[i + 1] === 0x4b &&
        bytes[i + 2] === 0x05 &&
        bytes[i + 3] === 0x06
      ) {
        eocdOffset = i;
        break;
      }
    }

    if (eocdOffset < 0) {
      throw new Error('Invalid DOCX archive (missing ZIP central directory).');
    }

    const cdOffset = readUint32LE(bytes, eocdOffset + 16);
    const totalEntries = readUint16LE(bytes, eocdOffset + 10);
    const decoder = new TextDecoder('utf-8');

    let pos = cdOffset;
    let docXmlBytes = null;

    for (let idx = 0; idx < totalEntries && pos + 46 <= bytes.length; idx += 1) {
      if (readUint32LE(bytes, pos) !== 0x02014b50) break;

      const compressionMethod = readUint16LE(bytes, pos + 10);
      const compressedSize = readUint32LE(bytes, pos + 20);
      const fileNameLen = readUint16LE(bytes, pos + 28);
      const extraLen = readUint16LE(bytes, pos + 30);
      const commentLen = readUint16LE(bytes, pos + 32);
      const localHeaderOffset = readUint32LE(bytes, pos + 42);

      const fileName = decoder.decode(bytes.subarray(pos + 46, pos + 46 + fileNameLen));
      pos += 46 + fileNameLen + extraLen + commentLen;

      if (fileName.toLowerCase() === 'word/document.xml') {
        if (readUint32LE(bytes, localHeaderOffset) !== 0x04034b50) {
          throw new Error('Invalid DOCX local entry header.');
        }
        const localNameLen = readUint16LE(bytes, localHeaderOffset + 26);
        const localExtraLen = readUint16LE(bytes, localHeaderOffset + 28);
        const dataStart = localHeaderOffset + 30 + localNameLen + localExtraLen;
        const compressedData = bytes.subarray(dataStart, dataStart + compressedSize);

        if (compressionMethod === 0) {
          docXmlBytes = compressedData;
        } else if (compressionMethod === 8) {
          docXmlBytes = await decompressBytes(compressedData, 'deflate-raw');
        } else {
          throw new Error(`Unsupported DOCX compression method (${compressionMethod}).`);
        }
        break;
      }
    }

    if (!docXmlBytes) {
      throw new Error('Could not find word/document.xml inside DOCX file.');
    }

    const xml = decoder.decode(docXmlBytes);
    const withBreaks = xml
      .replace(/<w:tab[^>]*\/>/g, ' ')
      .replace(/<w:br[^>]*\/>/g, '\n')
      .replace(/<\/w:p>/g, '\n')
      .replace(/<\/w:tr>/g, '\n')
      .replace(/<\/w:tc>/g, '  ')
      .replace(/<[^>]+>/g, '');

    return decodeXmlEntities(withBreaks)
      .replace(/[ \t]+\n/g, '\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  }

  function unescapePdfString(raw) {
    let out = '';
    for (let i = 0; i < raw.length; i += 1) {
      const ch = raw[i];
      if (ch !== '\\') {
        out += ch;
        continue;
      }
      i += 1;
      if (i >= raw.length) break;
      const next = raw[i];
      if (next === 'n') out += '\n';
      else if (next === 'r') out += '\r';
      else if (next === 't') out += '\t';
      else if (next === 'b') out += '\b';
      else if (next === 'f') out += '\f';
      else if (next === '(' || next === ')' || next === '\\') out += next;
      else if (/[0-7]/.test(next)) {
        let oct = next;
        if (i + 1 < raw.length && /[0-7]/.test(raw[i + 1])) {
          oct += raw[i + 1];
          i += 1;
        }
        if (i + 1 < raw.length && /[0-7]/.test(raw[i + 1])) {
          oct += raw[i + 1];
          i += 1;
        }
        out += String.fromCharCode(parseInt(oct, 8));
      } else if (next === '\r' || next === '\n') {
        if (next === '\r' && raw[i + 1] === '\n') i += 1;
      } else {
        out += next;
      }
    }
    if (out.charCodeAt(0) === 0xfe && out.charCodeAt(1) === 0xff) {
      let utf16 = '';
      for (let i = 2; i + 1 < out.length; i += 2) {
        utf16 += String.fromCharCode((out.charCodeAt(i) << 8) | out.charCodeAt(i + 1));
      }
      return utf16;
    }
    return out;
  }

  function decodeHexToUnicode(hex) {
    const clean = hex.replace(/\s+/g, '');
    if (!clean) return '';
    if (clean.length === 2) {
      return String.fromCharCode(parseInt(clean, 16));
    }
    let out = '';
    for (let i = 0; i + 3 < clean.length; i += 4) {
      const code = parseInt(clean.slice(i, i + 4), 16);
      if (code > 0) out += String.fromCharCode(code);
    }
    return out;
  }

  function parseToUnicodeCMap(cmapText, cmap2Byte, cmap1Byte) {
    const bfcharBlocks = cmapText.match(/beginbfchar([\s\S]*?)endbfchar/g) || [];
    for (const block of bfcharBlocks) {
      const pairRe = /<([0-9a-fA-F]+)>\s*<([0-9a-fA-F]+)>/g;
      let m;
      while ((m = pairRe.exec(block)) !== null) {
        const src = m[1].toUpperCase();
        const dst = decodeHexToUnicode(m[2]);
        if (!dst) continue;
        if (src.length === 4) cmap2Byte.set(src, dst);
        else if (src.length === 2) cmap1Byte.set(src, dst);
      }
    }

    const bfrangeBlocks = cmapText.match(/beginbfrange([\s\S]*?)endbfrange/g) || [];
    for (const block of bfrangeBlocks) {
      const lines = block.split(/\r?\n/);
      for (const line of lines) {
        const rangeMatch = /<([0-9a-fA-F]+)>\s*<([0-9a-fA-F]+)>\s*<([0-9a-fA-F]+)>/.exec(line);
        if (rangeMatch) {
          const startCode = parseInt(rangeMatch[1], 16);
          const endCode = parseInt(rangeMatch[2], 16);
          let dstCode = parseInt(rangeMatch[3], 16);
          const hexLen = rangeMatch[1].length;
          if (endCode - startCode <= 512) {
            for (let c = startCode; c <= endCode; c += 1) {
              const key = c.toString(16).toUpperCase().padStart(hexLen, '0');
              const val = String.fromCharCode(dstCode);
              if (hexLen === 4) cmap2Byte.set(key, val);
              else if (hexLen === 2) cmap1Byte.set(key, val);
              dstCode += 1;
            }
          }
          continue;
        }
        const arrayMatch = /<([0-9a-fA-F]+)>\s*<([0-9a-fA-F]+)>\s*\[([^\]]+)\]/.exec(line);
        if (arrayMatch) {
          const startCode = parseInt(arrayMatch[1], 16);
          const hexLen = arrayMatch[1].length;
          const items = arrayMatch[3].match(/<([0-9a-fA-F]+)>/g) || [];
          items.forEach((hexToken, idx) => {
            const key = (startCode + idx).toString(16).toUpperCase().padStart(hexLen, '0');
            const dst = decodeHexToUnicode(hexToken.slice(1, -1));
            if (dst) {
              if (hexLen === 4) cmap2Byte.set(key, dst);
              else if (hexLen === 2) cmap1Byte.set(key, dst);
            }
          });
        }
      }
    }
  }

  function decodePdfHexWithCMap(hex, cmap2Byte, cmap1Byte) {
    const clean = hex.replace(/\s+/g, '').toUpperCase();
    if (clean.length < 2) return '';
    const padded = clean.length % 2 === 1 ? `${clean}0` : clean;

    if (padded.startsWith('FEFF') && padded.length >= 8) {
      let out = '';
      for (let i = 4; i + 3 < padded.length; i += 4) {
        out += String.fromCharCode(parseInt(padded.slice(i, i + 4), 16));
      }
      return out;
    }

    if (cmap2Byte && cmap2Byte.size > 0 && padded.length % 4 === 0) {
      let mapped = '';
      let hit = 0;
      for (let i = 0; i + 3 < padded.length; i += 4) {
        const key = padded.slice(i, i + 4);
        if (cmap2Byte.has(key)) {
          mapped += cmap2Byte.get(key);
          hit += 1;
        } else {
          const code = parseInt(key, 16);
          if (code >= 32 && code < 127) mapped += String.fromCharCode(code);
        }
      }
      if (hit > 0) return mapped;
    }

    if (cmap1Byte && cmap1Byte.size > 0) {
      let mapped = '';
      let hit = 0;
      for (let i = 0; i + 1 < padded.length; i += 2) {
        const key = padded.slice(i, i + 2);
        if (cmap1Byte.has(key)) {
          mapped += cmap1Byte.get(key);
          hit += 1;
        } else {
          const code = parseInt(key, 16);
          if (code >= 32 && code < 127) mapped += String.fromCharCode(code);
        }
      }
      if (hit > 0) return mapped;
    }

    let out = '';
    for (let i = 0; i + 1 < padded.length; i += 2) {
      const code = parseInt(padded.slice(i, i + 2), 16);
      if (code >= 32 && code <= 126) {
        out += String.fromCharCode(code);
      } else if (code === 10 || code === 13 || code === 9) {
        out += String.fromCharCode(code);
      }
    }
    return out;
  }

  function readPdfLiteralString(text, startIdx) {
    let depth = 1;
    let i = startIdx + 1;
    const len = text.length;
    while (i < len && depth > 0) {
      if (text[i] === '\\') {
        i += 2;
        continue;
      }
      if (text[i] === '(') depth += 1;
      else if (text[i] === ')') depth -= 1;
      i += 1;
    }
    return {
      value: unescapePdfString(text.slice(startIdx + 1, i - 1)),
      nextIndex: i
    };
  }

  function extractTextOperatorsFromPdfStream(streamText, cmap2Byte, cmap1Byte) {
    const out = [];
    let i = 0;
    const len = streamText.length;
    let lastNumbers = [];
    let lastTmY = null;
    let lastTmX = null;

    function pushText(str) {
      if (!str) return;
      out.push(str);
    }

    function pushSpaceIfNeeded() {
      const prev = out[out.length - 1];
      if (prev && !/[\s\n]$/.test(prev)) {
        out.push(' ');
      }
    }

    function pushNewlineIfNeeded() {
      const prev = out[out.length - 1];
      if (prev && !/\n$/.test(prev)) {
        out.push('\n');
      }
    }

    while (i < len) {
      const ch = streamText[i];

      if (ch === '(') {
        const res = readPdfLiteralString(streamText, i);
        i = res.nextIndex;
        // Look ahead for Tj, ', or "
        const after = streamText.slice(i, i + 12);
        if (/^\s*(?:Tj|'|")/.test(after)) {
          if (/^\s*['"]/.test(after)) pushNewlineIfNeeded();
          pushText(res.value);
        }
        lastNumbers = [];
        continue;
      }

      if (ch === '<' && streamText[i + 1] !== '<') {
        const end = streamText.indexOf('>', i + 1);
        if (end > i) {
          const hex = streamText.slice(i + 1, end);
          i = end + 1;
          if (/^[0-9a-fA-F\s]+$/.test(hex)) {
            const after = streamText.slice(i, i + 10);
            if (/^\s*Tj\b/.test(after)) {
              pushText(decodePdfHexWithCMap(hex, cmap2Byte, cmap1Byte));
            }
          }
          lastNumbers = [];
          continue;
        }
      }

      if (ch === '[') {
        // Parse TJ array: [(Hello) -250 (World)] TJ
        i += 1;
        let tjBuf = '';
        while (i < len && streamText[i] !== ']') {
          const c = streamText[i];
          if (c === '(') {
            const res = readPdfLiteralString(streamText, i);
            tjBuf += res.value;
            i = res.nextIndex;
          } else if (c === '<' && streamText[i + 1] !== '<') {
            const end = streamText.indexOf('>', i + 1);
            if (end > i) {
              const hex = streamText.slice(i + 1, end);
              if (/^[0-9a-fA-F\s]+$/.test(hex)) {
                tjBuf += decodePdfHexWithCMap(hex, cmap2Byte, cmap1Byte);
              }
              i = end + 1;
            } else {
              i += 1;
            }
          } else if (c === '-' || (c >= '0' && c <= '9') || c === '.') {
            const numMatch = /^-?\d+(?:\.\d+)?/.exec(streamText.slice(i, i + 16));
            if (numMatch) {
              const kern = parseFloat(numMatch[0]);
              if (kern <= -140 && tjBuf && !/\s$/.test(tjBuf)) {
                tjBuf += ' ';
              }
              i += numMatch[0].length;
            } else {
              i += 1;
            }
          } else {
            i += 1;
          }
        }
        if (streamText[i] === ']') i += 1;
        const afterTj = streamText.slice(i, i + 10);
        if (/^\s*TJ\b/.test(afterTj)) {
          pushText(tjBuf);
        }
        lastNumbers = [];
        continue;
      }

      if ((ch === '-' || (ch >= '0' && ch <= '9')) && (i === 0 || /[\s[\]()]/.test(streamText[i - 1]))) {
        const numMatch = /^-?\d+(?:\.\d+)?/.exec(streamText.slice(i, i + 20));
        if (numMatch) {
          lastNumbers.push(parseFloat(numMatch[0]));
          if (lastNumbers.length > 6) lastNumbers.shift();
          i += numMatch[0].length;
          continue;
        }
      }

      if (ch === 'T' && i + 1 < len) {
        const op = streamText[i + 1];
        const prevCh = i > 0 ? streamText[i - 1] : ' ';
        const nextCh = i + 2 < len ? streamText[i + 2] : ' ';
        if (/[\s\d)\]>]/.test(prevCh) && /[\s(\[<]/.test(nextCh)) {
          if (op === '*') {
            pushNewlineIfNeeded();
            lastNumbers = [];
          } else if (op === 'd' || op === 'D') {
            const dx = lastNumbers.length >= 2 ? lastNumbers[lastNumbers.length - 2] : 0;
            const dy = lastNumbers.length >= 1 ? lastNumbers[lastNumbers.length - 1] : 0;
            if (Math.abs(dy) >= 2) {
              pushNewlineIfNeeded();
            } else if (Math.abs(dx) >= 2) {
              pushSpaceIfNeeded();
            }
            lastNumbers = [];
          } else if (op === 'm' && lastNumbers.length >= 6) {
            const x = lastNumbers[4];
            const y = lastNumbers[5];
            if (lastTmY !== null && Math.abs(y - lastTmY) >= 2) {
              pushNewlineIfNeeded();
            } else if (lastTmX !== null && Math.abs(x - lastTmX) >= 4) {
              pushSpaceIfNeeded();
            }
            lastTmX = x;
            lastTmY = y;
            lastNumbers = [];
          }
        }
      } else if (ch === 'E' && streamText[i + 1] === 'T') {
        const prevCh = i > 0 ? streamText[i - 1] : ' ';
        const nextCh = i + 2 < len ? streamText[i + 2] : ' ';
        if (/\s/.test(prevCh) && (i + 2 >= len || /\s/.test(nextCh))) {
          pushNewlineIfNeeded();
          lastTmY = null;
          lastTmX = null;
          lastNumbers = [];
        }
      }

      i += 1;
    }

    return out.join('');
  }

  async function extractTextFromPdfBytes(bytes) {
    if (!(bytes instanceof Uint8Array) || bytes.length < 8) {
      throw new Error('Invalid PDF file.');
    }

    const latin1 = new TextDecoder('latin1');
    const rawPdf = latin1.decode(bytes);
    if (!rawPdf.includes('%PDF-')) {
      throw new Error('Invalid PDF header.');
    }

    const decodedStreams = [];
    const cmap2Byte = new Map();
    const cmap1Byte = new Map();
    const streamRegex = /stream[ \t]*\r?\n/g;
    let match;

    while ((match = streamRegex.exec(rawPdf)) !== null) {
      const dataStart = match.index + match[0].length;
      const endIndex = rawPdf.indexOf('endstream', dataStart);
      if (endIndex < 0) break;

      let dataEnd = endIndex;
      if (rawPdf[dataEnd - 1] === '\n') dataEnd -= 1;
      if (rawPdf[dataEnd - 1] === '\r') dataEnd -= 1;

      const dictWindow = rawPdf.slice(Math.max(0, match.index - 500), match.index);
      const rawStreamBytes = bytes.subarray(dataStart, dataEnd);
      const looksZlib = rawStreamBytes.length >= 2 && rawStreamBytes[0] === 0x78;
      const isFlate = /\/FlateDecode\b/.test(dictWindow) || looksZlib;

      let decodedText = '';
      if (isFlate) {
        try {
          const decompressed = await decompressBytes(rawStreamBytes, 'deflate');
          decodedText = latin1.decode(decompressed);
        } catch {
          try {
            const decompressedRaw = await decompressBytes(rawStreamBytes, 'deflate-raw');
            decodedText = latin1.decode(decompressedRaw);
          } catch {
            decodedText = '';
          }
        }
      } else {
        decodedText = latin1.decode(rawStreamBytes);
      }

      if (decodedText) {
        if (decodedText.includes('beginbfchar') || decodedText.includes('beginbfrange')) {
          parseToUnicodeCMap(decodedText, cmap2Byte, cmap1Byte);
        }
        if (/\b(Tj|TJ|BT)\b/.test(decodedText)) {
          decodedStreams.push(decodedText);
        }
      }

      streamRegex.lastIndex = endIndex + 9;
    }

    const extractedBlocks = decodedStreams
      .map((s) => extractTextOperatorsFromPdfStream(s, cmap2Byte, cmap1Byte))
      .filter((t) => t.trim().length > 0);

    // Fallback for uncompressed PDFs without stream markers
    if (extractedBlocks.length === 0 && /\b(Tj|TJ|BT)\b/.test(rawPdf)) {
      const text = extractTextOperatorsFromPdfStream(rawPdf, cmap2Byte, cmap1Byte);
      if (text.trim()) extractedBlocks.push(text);
    }

    return extractedBlocks
      .join('\n')
      .replace(/[ \t]+\n/g, '\n')
      .replace(/[ \t]{2,}/g, ' ')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  }

  async function extractResumeTextFromBuffer(bytes, fileName) {
    if (!(bytes instanceof Uint8Array)) {
      throw new Error('Expected Uint8Array file buffer.');
    }
    if (bytes.length > MAX_RESUME_BYTES) {
      throw new Error('Resume file exceeds 10 MB limit.');
    }

    const name = String(fileName || '').trim().toLowerCase();
    if (name.endsWith('.docx')) {
      return extractTextFromDocxBytes(bytes);
    }
    if (name.endsWith('.pdf')) {
      const text = await extractTextFromPdfBytes(bytes);
      if (!text) {
        throw new Error(
          'Could not extract selectable text from this PDF (it may be a scanned image or custom-encoded font). Try pasting your resume text or uploading a .docx / .txt file.'
        );
      }
      return text;
    }
    return new TextDecoder('utf-8').decode(bytes).trim();
  }

  async function extractResumeTextFromFile(file) {
    if (!file) throw new Error('No file selected.');
    if (file.size > MAX_RESUME_BYTES) {
      throw new Error('Resume file exceeds 10 MB limit.');
    }
    const buf = new Uint8Array(await file.arrayBuffer());
    return extractResumeTextFromBuffer(buf, file.name);
  }

  return {
    MAX_RESUME_BYTES,
    extractTextFromDocxBytes,
    extractTextFromPdfBytes,
    extractResumeTextFromBuffer,
    extractResumeTextFromFile
  };
});
