'use strict';
/**
 * CV template preview pipeline:  .docx -> (validate) -> PDF -> watermarked WebP page images
 * - Never executes uploaded files; never uses a shell (spawn with arg arrays).
 * - Needs binaries: soffice (LibreOffice Writer), pdfinfo + pdftoppm (poppler-utils). npm: sharp.
 */
const fs = require('fs');
const fsp = fs.promises;
const path = require('path');
const crypto = require('crypto');
const zlib = require('zlib');
const { spawn } = require('child_process');
const sharp = require('sharp');

const CFG = {
  maxFileBytes: (parseInt(process.env.CV_MAX_UPLOAD_MB, 10) || 10) * 1024 * 1024,
  maxUncompressedBytes: 100 * 1024 * 1024,
  maxZipEntries: 3000,
  convertTimeoutMs: parseInt(process.env.CV_CONVERT_TIMEOUT_MS, 10) || 60000,
  previewPages: parseInt(process.env.CV_PREVIEW_PAGES, 10) || 3,
  previewWidth: parseInt(process.env.CV_PREVIEW_WIDTH, 10) || 1000,
  soffice: process.env.SOFFICE_BIN || 'soffice',
  pdfinfo: process.env.PDFINFO_BIN || 'pdfinfo',
  pdftoppm: process.env.PDFTOPPM_BIN || 'pdftoppm'
};

class PreviewError extends Error {
  constructor(message, code) { super(message); this.code = code || 'PREVIEW_FAILED'; }
}

/* ---------- 1. Validation: inspect the ZIP directory WITHOUT extracting it ---------- */
async function inspectDocx(filePath) {
  const stat = await fsp.stat(filePath);
  if (stat.size === 0) throw new PreviewError('File is empty.', 'INVALID_FILE');
  if (stat.size > CFG.maxFileBytes) throw new PreviewError(`File is larger than ${CFG.maxFileBytes / 1048576} MB.`, 'FILE_TOO_LARGE');
  const buf = await fsp.readFile(filePath);
  if (buf.readUInt32LE(0) !== 0x04034b50) {
    throw new PreviewError('Not a valid .docx file. Please upload a Word (.docx) document.', 'INVALID_FILE');
  }
  // End Of Central Directory record
  let eocd = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 22 - 65535); i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd < 0) throw new PreviewError('Corrupted file.', 'INVALID_FILE');
  const total = buf.readUInt16LE(eocd + 10);
  const cdOffset = buf.readUInt32LE(eocd + 16);
  if (total === 0xffff || cdOffset === 0xffffffff) throw new PreviewError('Unsupported archive format.', 'INVALID_FILE');
  if (total > CFG.maxZipEntries) throw new PreviewError('Document contains too many parts.', 'INVALID_FILE');

  const entries = new Map();
  let p = cdOffset, uncompressed = 0;
  for (let n = 0; n < total; n++) {
    if (p + 46 > buf.length || buf.readUInt32LE(p) !== 0x02014b50) throw new PreviewError('Corrupted file.', 'INVALID_FILE');
    const method = buf.readUInt16LE(p + 10);
    const csize = buf.readUInt32LE(p + 20);
    const usize = buf.readUInt32LE(p + 24);
    const nameLen = buf.readUInt16LE(p + 28), extraLen = buf.readUInt16LE(p + 30), commentLen = buf.readUInt16LE(p + 32);
    const localOffset = buf.readUInt32LE(p + 42);
    const name = buf.toString('utf8', p + 46, p + 46 + nameLen);
    if (name.includes('..') || name.startsWith('/') || name.includes('\\')) throw new PreviewError('Unsafe file structure.', 'INVALID_FILE');
    uncompressed += usize;
    if (uncompressed > CFG.maxUncompressedBytes) throw new PreviewError('Document expands to an unsafe size.', 'INVALID_FILE');
    entries.set(name, { method, csize, usize, localOffset });
    p += 46 + nameLen + extraLen + commentLen;
  }
  if (!entries.has('[Content_Types].xml') || !entries.has('word/document.xml')) {
    throw new PreviewError('This is not a Word document (.docx).', 'INVALID_FILE');
  }
  for (const name of entries.keys()) {
    if (/vbaProject\.bin$/i.test(name) || /^word\/activeX\//i.test(name)) {
      throw new PreviewError('Documents with macros or ActiveX controls are not allowed.', 'UNSAFE_CONTENT');
    }
  }
  // Block external resources (remote images/templates the converter might fetch). Hyperlinks are fine.
  const rels = entries.get('word/_rels/document.xml.rels');
  if (rels) {
    const xml = readEntry(buf, rels, 1024 * 1024);
    for (const m of xml.match(/<Relationship\b[^>]*>/g) || []) {
      if (/TargetMode\s*=\s*"External"/i.test(m) && !/relationships\/hyperlink"/i.test(m)) {
        throw new PreviewError('Documents that link to external resources are not allowed. Embed images instead.', 'UNSAFE_CONTENT');
      }
    }
  }
  return { size: stat.size, sha256: crypto.createHash('sha256').update(buf).digest('hex') };
}

function readEntry(buf, entry, maxOut) {
  const o = entry.localOffset;
  if (buf.readUInt32LE(o) !== 0x04034b50) throw new PreviewError('Corrupted file.', 'INVALID_FILE');
  const start = o + 30 + buf.readUInt16LE(o + 26) + buf.readUInt16LE(o + 28);
  const raw = buf.subarray(start, start + entry.csize);
  try {
    const out = entry.method === 0 ? raw : zlib.inflateRawSync(raw, { maxOutputLength: maxOut });
    return out.toString('utf8');
  } catch (e) { throw new PreviewError('Corrupted file.', 'INVALID_FILE'); }
}

/* ---------- 2. Safe child-process runner (no shell, hard timeout, kills the process group) ---------- */
function run(bin, args, { cwd, env, timeoutMs }) {
  return new Promise((resolve, reject) => {
    const child = spawn(bin, args, { cwd, env, detached: true, stdio: ['ignore', 'pipe', 'pipe'] });
    let out = '', err = '', done = false;
    const kill = () => { try { process.kill(-child.pid, 'SIGKILL'); } catch (_) {} };
    const timer = setTimeout(() => { if (!done) { done = true; kill(); reject(new PreviewError('Conversion timed out.', 'TIMEOUT')); } }, timeoutMs);
    child.stdout.on('data', d => { if (out.length < 8192) out += d; });
    child.stderr.on('data', d => { if (err.length < 8192) err += d; });
    child.on('error', e => { if (!done) { done = true; clearTimeout(timer); reject(new PreviewError(`Cannot start ${path.basename(bin)}: ${e.code || e.message}`, 'CONVERTER_MISSING')); } });
    child.on('close', code => {
      if (done) return; done = true; clearTimeout(timer); kill();
      code === 0 ? resolve(out) : reject(new PreviewError(`${path.basename(bin)} exited with code ${code}`, 'CONVERT_FAILED'));
    });
  });
}

/* Serial queue: LibreOffice is memory-hungry, so convert one document at a time. */
let chain = Promise.resolve();
function enqueue(task) {
  const result = chain.then(task, task);
  chain = result.catch(() => {});
  return result;
}

/* ---------- 3. Conversion ---------- */
async function convertToPdf(docxPath, workDir) {
  const src = path.join(workDir, 'source.docx');
  await fsp.copyFile(docxPath, src);
  const profile = path.join(workDir, 'lo-profile');
  await run(CFG.soffice, [
    `-env:UserInstallation=file://${profile}`,
    '--headless', '--norestore', '--nolockcheck', '--nodefault', '--nofirststartwizard',
    '--convert-to', 'pdf:writer_pdf_Export', '--outdir', workDir, src
  ], { cwd: workDir, env: { PATH: process.env.PATH, HOME: workDir, LANG: 'en_US.UTF-8' }, timeoutMs: CFG.convertTimeoutMs });
  const pdf = path.join(workDir, 'source.pdf');
  try { await fsp.access(pdf); } catch (_) { throw new PreviewError('The document could not be converted.', 'CONVERT_FAILED'); }
  return pdf;
}

function watermarkSvg(w, h) {
  return Buffer.from(
    `<svg width="${w}" height="${h}" xmlns="http://www.w3.org/2000/svg"><defs>` +
    `<pattern id="p" width="420" height="260" patternUnits="userSpaceOnUse" patternTransform="rotate(-30)">` +
    `<text x="10" y="130" font-family="DejaVu Sans, Arial, sans-serif" font-size="38" font-weight="700" ` +
    `fill="#0b1b3f" fill-opacity="0.13">NEDHUB PREVIEW</text></pattern></defs>` +
    `<rect width="100%" height="100%" fill="url(#p)"/></svg>`);
}

async function renderPages(pdfPath, workDir, outDir) {
  const info = await run(CFG.pdfinfo, [pdfPath], { cwd: workDir, env: { PATH: process.env.PATH }, timeoutMs: 15000 });
  const pageCount = parseInt((info.match(/^Pages:\s+(\d+)/m) || [])[1], 10) || 1;
  const last = Math.min(pageCount, CFG.previewPages);
  await run(CFG.pdftoppm, ['-png', '-r', '110', '-f', '1', '-l', String(last), pdfPath, path.join(workDir, 'page')],
    { cwd: workDir, env: { PATH: process.env.PATH }, timeoutMs: 60000 });
  const files = (await fsp.readdir(workDir)).filter(f => /^page-\d+\.png$/.test(f))
    .sort((a, b) => parseInt(a.match(/\d+/)[0], 10) - parseInt(b.match(/\d+/)[0], 10));
  if (!files.length) throw new PreviewError('No pages could be rendered.', 'CONVERT_FAILED');
  await fsp.mkdir(outDir, { recursive: true });
  const pages = [];
  for (const f of files) {
    const resized = await sharp(path.join(workDir, f)).resize({ width: CFG.previewWidth, withoutEnlargement: true }).toBuffer({ resolveWithObject: true });
    const { width, height } = resized.info;
    const key = crypto.randomBytes(16).toString('hex') + '.webp';
    await sharp(resized.data).composite([{ input: watermarkSvg(width, height) }]).webp({ quality: 72 }).toFile(path.join(outDir, key));
    pages.push({ key, width, height });
  }
  return { pages, pageCount };
}

/** Full pipeline. Returns { pages:[{key,width,height}], pageCount, sha256, size }. Throws PreviewError. */
function generatePreview({ docxPath, workRoot, outDir }) {
  return enqueue(async () => {
    const meta = await inspectDocx(docxPath);
    const workDir = path.join(workRoot, crypto.randomBytes(8).toString('hex'));
    await fsp.mkdir(workDir, { recursive: true });
    try {
      const pdf = await convertToPdf(docxPath, workDir);
      const { pages, pageCount } = await renderPages(pdf, workDir, outDir);
      return { pages, pageCount, ...meta };
    } finally {
      fsp.rm(workDir, { recursive: true, force: true }).catch(() => {});
    }
  });
}

module.exports = { generatePreview, inspectDocx, PreviewError, CFG };