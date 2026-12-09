'use strict';

const fs = require('fs');
const fsp = fs.promises;
const path = require('path');

const STORAGE_ROOT = process.env.CV_STORAGE_DIR || path.join(__dirname, '..', 'storage', 'cv');
const ORIGINALS_DIR = path.join(STORAGE_ROOT, 'originals');
const PREVIEWS_DIR = path.join(STORAGE_ROOT, 'previews');
const TMP_DIR = path.join(STORAGE_ROOT, 'tmp');

const ORIGINAL_KEY_RE = /^[a-f0-9]{32}\.docx$/;
const PREVIEW_KEY_RE = /^[a-f0-9]{32}\.webp$/;
const TEMPLATE_ID_RE = /^[a-f0-9]{24}$/;

async function ensureDirs() {
    await fsp.mkdir(ORIGINALS_DIR, { recursive: true });
    await fsp.mkdir(PREVIEWS_DIR, { recursive: true });
    await fsp.mkdir(TMP_DIR, { recursive: true });
}

function originalPath(key) {
    if (!ORIGINAL_KEY_RE.test(key)) {
        throw new Error('Invalid original file key');
    }
    return path.join(ORIGINALS_DIR, key);
}

function previewDir(templateId) {
    if (!TEMPLATE_ID_RE.test(templateId)) {
        throw new Error('Invalid template id');
    }
    return path.join(PREVIEWS_DIR, templateId);
}

function previewPath(templateId, key) {
    if (!TEMPLATE_ID_RE.test(templateId)) {
        throw new Error('Invalid template id');
    }
    if (!PREVIEW_KEY_RE.test(key)) {
        throw new Error('Invalid preview file key');
    }
    return path.join(previewDir(templateId), key);
}

function tmpDir() {
    return TMP_DIR;
}

async function removeFileQuiet(filePath) {
    try {
        await fsp.unlink(filePath);
    } catch (err) {
        if (err.code !== 'ENOENT') throw err;
    }
}

async function removeDirQuiet(dirPath) {
    try {
        await fsp.rm(dirPath, { recursive: true, force: true });
    } catch (err) {
        if (err.code !== 'ENOENT') throw err;
    }
}

module.exports = {
    STORAGE_ROOT,
    ORIGINALS_DIR,
    PREVIEWS_DIR,
    TMP_DIR,
    ensureDirs,
    originalPath,
    previewDir,
    previewPath,
    tmpDir,
    removeFileQuiet,
    removeDirQuiet
};