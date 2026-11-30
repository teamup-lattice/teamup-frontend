const HEAD_BYTES = 4096;

const MIME_BY_EXTENSION = {
  pdf: "application/pdf",
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  gif: "image/gif",
  webp: "image/webp",
  mp4: "video/mp4",
  mov: "video/quicktime",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  zip: "application/zip",
  doc: "application/msword",
  rar: "application/vnd.rar",
  "7z": "application/x-7z-compressed",
  txt: "text/plain",
  bin: "application/octet-stream",
};

function startsWith(bytes, signature) {
  if (bytes.length < signature.length) return false;
  return signature.every((value, index) => bytes[index] === value);
}

function asciiAt(bytes, start, length) {
  let text = "";
  for (let index = start; index < start + length && index < bytes.length; index += 1) {
    text += String.fromCharCode(bytes[index]);
  }
  return text;
}

function asLatin1(bytes) {
  let text = "";
  for (let index = 0; index < bytes.length; index += 1) {
    text += String.fromCharCode(bytes[index]);
  }
  return text;
}

function isProbablyText(bytes) {
  if (bytes.length === 0) return false;
  if (bytes.includes(0)) return false;

  let text;
  try {
    text = new TextDecoder("utf-8", { fatal: false }).decode(bytes);
  } catch {
    return false;
  }

  if (text.includes("\uFFFD")) return false;
  if (!text.trim()) return false;

  for (let index = 0; index < text.length; index += 1) {
    const code = text.charCodeAt(index);
    if (code === 9 || code === 10 || code === 13) continue;
    if (code < 32 || code === 127) return false;
  }

  return true;
}

function detectFormat(head) {
  if (startsWith(head, [0x25, 0x50, 0x44, 0x46])) {
    return { extension: "pdf", mime: "application/pdf" };
  }
  if (startsWith(head, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) {
    return { extension: "png", mime: "image/png" };
  }
  if (startsWith(head, [0xff, 0xd8, 0xff])) {
    return { extension: "jpg", mime: "image/jpeg" };
  }
  if (startsWith(head, [0x47, 0x49, 0x46, 0x38])) {
    return { extension: "gif", mime: "image/gif" };
  }
  if (
    startsWith(head, [0x52, 0x49, 0x46, 0x46]) &&
    asciiAt(head, 8, 4) === "WEBP"
  ) {
    return { extension: "webp", mime: "image/webp" };
  }
  if (asciiAt(head, 4, 4) === "ftyp") {
    const brand = asciiAt(head, 8, 4);
    return brand === "qt  "
      ? { extension: "mov", mime: "video/quicktime" }
      : { extension: "mp4", mime: "video/mp4" };
  }
  if (
    startsWith(head, [0x50, 0x4b]) &&
    ((head[2] === 0x03 && head[3] === 0x04) ||
      (head[2] === 0x05 && head[3] === 0x06) ||
      (head[2] === 0x07 && head[3] === 0x08))
  ) {
    const text = asLatin1(head);
    if (text.includes("word/")) {
      return {
        extension: "docx",
        mime: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      };
    }
    if (text.includes("xl/")) {
      return {
        extension: "xlsx",
        mime: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      };
    }
    if (text.includes("ppt/")) {
      return {
        extension: "pptx",
        mime: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
      };
    }
    return { extension: "zip", mime: "application/zip" };
  }
  if (
    startsWith(head, [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1])
  ) {
    return { extension: "doc", mime: "application/msword" };
  }
  if (startsWith(head, [0x52, 0x61, 0x72, 0x21, 0x1a, 0x07])) {
    return { extension: "rar", mime: "application/vnd.rar" };
  }
  if (startsWith(head, [0x37, 0x7a, 0xbc, 0xaf, 0x27, 0x1c])) {
    return { extension: "7z", mime: "application/x-7z-compressed" };
  }
  if (isProbablyText(head)) {
    return { extension: "txt", mime: "text/plain" };
  }
  return null;
}

function splitFileName(value) {
  const trimmed = typeof value === "string" ? value.trim() : "";
  if (!trimmed) return { base: "", extension: "" };

  let name = trimmed;
  if (/^https?:\/\//i.test(name)) {
    try {
      const lastSegment = new URL(name).pathname.split("/").filter(Boolean).pop();
      if (lastSegment) name = decodeURIComponent(lastSegment);
    } catch {
      // Keep the original value when it is not a parseable URL.
    }
  } else {
    name = name.split(/[\\/]/).pop() || name;
  }

  const match = name.match(/\.([A-Za-z0-9]{1,8})$/);
  if (match && /[A-Za-z]/.test(match[1])) {
    return {
      base: name.slice(0, -(match[1].length + 1)),
      extension: match[1].toLowerCase(),
    };
  }

  return { base: name, extension: "" };
}

function sanitizeBaseName(value) {
  let cleaned = "";
  for (const char of value) {
    const code = char.codePointAt(0);
    if (code < 32 || code === 127 || '<>:"/\\|?*'.includes(char)) {
      cleaned += "-";
      continue;
    }
    cleaned += char;
  }

  cleaned = cleaned
    .replace(/\s+/g, " ")
    .replace(/^[\s.-]+|[\s.-]+$/g, "")
    .trim()
    .slice(0, 120);

  return cleaned || "evidence";
}

function fallbackForFileType(fileType) {
  const normalized =
    typeof fileType === "string" ? fileType.trim().toUpperCase() : "";

  if (normalized === "IMAGE") {
    return { extension: "png", mime: "image/png" };
  }
  if (normalized === "VIDEO") {
    return { extension: "mp4", mime: "video/mp4" };
  }
  return { extension: "bin", mime: "application/octet-stream" };
}

export function isCloudinaryRawUrl(value) {
  const trimmed = typeof value === "string" ? value.trim() : "";
  if (!trimmed) return false;

  try {
    const url = new URL(trimmed);
    const hostname = url.hostname.toLowerCase();
    const isCloudinary =
      hostname === "res.cloudinary.com" ||
      hostname.endsWith(".cloudinary.com");
    return isCloudinary && /\/raw\/upload\//i.test(url.pathname);
  } catch {
    return false;
  }
}

export async function downloadEvidenceFile(url, { name, fileType } = {}) {
  if (!isCloudinaryRawUrl(url)) {
    throw new Error("This file cannot be downloaded directly.");
  }

  let response;
  try {
    response = await fetch(url);
  } catch {
    throw new Error(
      "Couldn't download this file. Check your connection and try again.",
    );
  }

  if (!response.ok) {
    const error = new Error("Couldn't download this file. Try again.");
    error.status = response.status;
    throw error;
  }

  const blob = await response.blob();
  const head = new Uint8Array(await blob.slice(0, HEAD_BYTES).arrayBuffer());
  const detected = detectFormat(head);
  const fallback = fallbackForFileType(fileType);
  const parsedName = splitFileName(name);
  const extension =
    parsedName.extension || detected?.extension || fallback.extension;
  const mime =
    MIME_BY_EXTENSION[extension] ||
    detected?.mime ||
    fallback.mime ||
    blob.type ||
    "application/octet-stream";
  const filename = `${sanitizeBaseName(parsedName.base)}.${extension}`;
  const downloadBlob = blob.type === mime ? blob : new Blob([blob], { type: mime });

  const objectUrl = URL.createObjectURL(downloadBlob);
  const anchor = document.createElement("a");
  anchor.href = objectUrl;
  anchor.download = filename;
  anchor.rel = "noopener";
  anchor.style.display = "none";
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();

  setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);

  return filename;
}
