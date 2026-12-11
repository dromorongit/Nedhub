const { CVTemplate, CV_TEMPLATE_CATEGORIES, CV_TEMPLATE_STATUSES } = require('../models/CVTemplate');
const { CVTemplatePurchase } = require('../models/CVTemplatePurchase');
const { CVDownloadToken, createDownloadToken, verifyAndUseToken } = require('../models/CVTemplateDownloadToken');
const axios = require('axios');
const config = require('../config');
const crypto = require('crypto');
const fs = require('fs');
const fsp = fs.promises;
const path = require('path');
const dns = require('dns').promises;
const net = require('net');
const { ActivityLog, ACTIVITY_ACTIONS } = require('../models/ActivityLog');
const { logActivity } = require('../middlewares/auth');
const { isDBConnected } = require('../services/db');
const cvStorage = require('../services/cvStorage');
const { generatePreview, PreviewError } = require('../services/cvPreviewService');
const hubtelService = require('../services/hubtelService');
const cloudinaryService = require('../services/cloudinaryService');
const sharp = require('sharp');

const CV_TEMPLATE_CREATED = ACTIVITY_ACTIONS[26];
const CV_TEMPLATE_UPDATED = ACTIVITY_ACTIONS[27];
const CV_TEMPLATE_ARCHIVED = ACTIVITY_ACTIONS[28];
const CV_TEMPLATE_RESTORED = ACTIVITY_ACTIONS[29];
const CV_TEMPLATE_DOWNLOADED = ACTIVITY_ACTIONS[30];

const TEMPLATE_ID_RE = /^[a-f0-9]{24}$/i;

function sanitizeFileName(name) {
    return String(name || '').replace(/[\/\\<>:"|?*\x00-\x1f]/g, '_').slice(0, 150);
}

async function clearPreviewDir(templateId) {
    const dir = cvStorage.previewDir(templateId);
    try {
        const files = await fsp.readdir(dir);
        await Promise.all(files.map((f) => fsp.unlink(path.join(dir, f))));
    } catch (err) {
        if (err.code !== 'ENOENT') throw err;
    }
}

async function isPrivateAddress(ip) {
    if (net.isIP(ip) === 4) {
        const parts = ip.split('.').map(Number);
        if (parts[0] === 10) return true;
        if (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) return true;
        if (parts[0] === 192 && parts[1] === 168) return true;
        if (parts[0] === 127) return true;
        if (parts[0] === 169 && parts[1] === 254) return true;
        if (parts[0] === 0) return true;
        return false;
    }
    if (net.isIP(ip) === 6) {
        const lower = ip.toLowerCase();
        if (lower === '::1') return true;
        if (lower.startsWith('fc') || lower.startsWith('fd')) return true;
        if (lower.startsWith('fe80')) return true;
        if (lower.startsWith('::ffff:127.') || lower.startsWith('::ffff:10.') || lower.startsWith('::ffff:192.168.')) return true;
        return false;
    }
    return true;
}

async function validateRemoteUrl(url) {
    let parsed;
    try { parsed = new URL(url); } catch (e) { throw new Error('Invalid URL'); }
    if (parsed.protocol !== 'https:') throw new Error('Only https URLs are allowed');
    const host = parsed.hostname;
    let addresses = [];
    try {
        addresses = await dns.lookup(host, { all: true });
    } catch (e) {
        throw new Error('Unable to resolve host');
    }
    for (const entry of addresses) {
        if (await isPrivateAddress(entry.address)) throw new Error('Private or local address is not allowed');
    }
    if (!addresses.length) throw new Error('Unable to resolve host');
    return { parsed, ip: addresses[0].address };
}

const ALLOWED_DOWNLOAD_MIME = [
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/zip',
    'image/png',
    'image/jpeg',
    'text/html'
];
const ALLOWED_DOWNLOAD_EXT = ['pdf', 'doc', 'docx', 'zip', 'png', 'jpg', 'jpeg', 'html', 'htm'];

function isAllowedDownloadType(contentType, url) {
    const lower = String(contentType || '').toLowerCase();
    return ALLOWED_DOWNLOAD_MIME.some(m => lower.includes(m));
}

async function fetchSafeStream(startUrl) {
    let url = startUrl;
    const https = require('https');
    for (let i = 0; i < 4; i++) {
        const { parsed, ip } = await validateRemoteUrl(url);
        const hostHeader = parsed.port ? `${parsed.hostname}:${parsed.port}` : parsed.hostname;
        const ipHost = net.isIP(ip) === 6 ? `[${ip}]` : ip;
        const fetchUrl = `https://${ipHost}${parsed.port ? ':' + parsed.port : ''}${parsed.pathname}${parsed.search}`;
        const agent = new https.Agent({ servername: parsed.hostname });
        const response = await axios.get(fetchUrl, {
            headers: { Host: hostHeader },
            httpsAgent: agent,
            responseType: 'stream',
            timeout: 15000,
            maxRedirects: 0,
            validateStatus: (status) => (status >= 200 && status < 300) || (status >= 300 && status < 400)
        });
        if (response.status >= 300 && response.status < 400 && response.headers.location) {
            url = new URL(response.headers.location, url).toString();
            continue;
        }
        if (response.status !== 200) throw new Error('Upstream error');
        const contentLength = response.headers['content-length'];
        if (contentLength && Number(contentLength) > 25 * 1024 * 1024) throw new Error('File too large');
        if (!isAllowedDownloadType(response.headers['content-type'], url)) throw new Error('Unsupported content type');
        let received = 0;
        response.data.on('data', (chunk) => {
            received += chunk.length;
            if (received > 25 * 1024 * 1024) {
                response.data.destroy(new Error('File too large'));
            }
        });
        return response;
    }
    throw new Error('Too many redirects');
}

async function validatePreviewImages(input) {
    if (input === undefined || input === null) return { value: [], error: null };
    if (!Array.isArray(input)) return { value: null, error: 'previewImages must be an array.' };
    const cleaned = [];
    for (const entry of input) {
        if (typeof entry !== 'string') return { value: null, error: 'Each preview image URL must be a string.' };
        const trimmed = entry.trim();
        if (!trimmed) continue;
        if (!trimmed.toLowerCase().startsWith('https://')) return { value: null, error: 'Preview image URLs must use https.' };
        const urlError = await validateTemplateFileUrl(trimmed);
        if (urlError) return { value: null, error: urlError };
        cleaned.push(trimmed);
        if (cleaned.length > 5) return { value: null, error: 'At most 5 preview images are allowed.' };
    }
    return { value: cleaned, error: null };
}

async function formatCVTemplate(template) {
    return {
        id: template._id,
        name: template.name,
        category: template.category,
        description: template.description,
        thumbnailUrl: template.thumbnailUrl,
        previewImages: Array.isArray(template.previewImages) ? template.previewImages : [],
        templateFileUrl: template.templateFileUrl,
        price: template.price || 0,
        isPremium: template.price > 0,
        featured: template.featured || false,
        status: template.status,
        downloadCount: template.downloadCount || 0,
        createdBy: template.createdBy,
        createdAt: template.createdAt,
        updatedAt: template.updatedAt
    };
}

module.exports = {
    async getAllCVTemplates(req, res) {
        try {
            if (!isDBConnected()) {
                return res.status(503).json({
                    success: false,
                    message: 'Database not available'
                });
            }
            
            const templates = await CVTemplate.find().sort({ createdAt: -1 });
            const formattedTemplates = templates.map(formatCVTemplate);
            
            res.json({
                success: true,
                data: formattedTemplates
            });
        } catch (error) {
            console.error('[CVTemplateController] Error fetching templates:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to fetch CV templates.'
            });
        }
    },

    async createCVTemplate(req, res) {
        try {
            const { name, category, description, thumbnailUrl, templateFileUrl, featured, status, price, previewImages } = req.body;
            
            if (!name || !category) {
                return res.status(400).json({
                    success: false,
                    message: 'Missing required fields: name and category are required.'
                });
            }
            
            if (!CV_TEMPLATE_CATEGORIES.includes(category)) {
                return res.status(400).json({
                    success: false,
                    message: `Invalid category. Must be one of: ${CV_TEMPLATE_CATEGORIES.join(', ')}`
                });
            }
            
            const parsedPrice = price !== undefined ? Number(price) : 0;
            if (price !== undefined && parsedPrice < 0) {
                return res.status(400).json({
                    success: false,
                    message: 'Price cannot be negative.'
                });
            }
            
            if (templateFileUrl) {
                const urlError = await validateTemplateFileUrl(templateFileUrl);
                if (urlError) {
                    return res.status(400).json({ success: false, message: urlError });
                }
            }
            
            const previewValidation = await validatePreviewImages(previewImages);
            if (previewValidation.error) {
                return res.status(400).json({ success: false, message: previewValidation.error });
            }
            const safePreviewImages = previewValidation.value;
            
            const template = await CVTemplate.create({
                name: String(name).trim(),
                category,
                description: description ? String(description).trim() : '',
                thumbnailUrl: thumbnailUrl ? String(thumbnailUrl).trim() : '',
                templateFileUrl: templateFileUrl ? String(templateFileUrl).trim() : '',
                previewImages: safePreviewImages,
                featured: Boolean(featured),
                status: status || 'Draft',
                price: parsedPrice,
                createdBy: req.admin ? req.admin.adminId : null
            });
            
            if (req.admin?.adminId) {
                await logActivity(req.admin.adminId, CV_TEMPLATE_CREATED, 'cvtemplate', template._id.toString(), {
                    name: template.name,
                    category: template.category,
                    isPremium: template.price > 0
                });
            }
            
            res.status(201).json({
                success: true,
                message: 'CV Template created successfully.',
                data: await formatCVTemplate(template)
            });
        } catch (error) {
            console.error('[CVTemplateController] Error creating template:', error);
            if (error.name === 'ValidationError') {
                return res.status(400).json({ success: false, message: error.message });
            }
            res.status(500).json({
                success: false,
                message: 'Failed to create CV template.'
            });
        }
    },

    async updateCVTemplate(req, res) {
        try {
            const { id } = req.params;
            const updates = req.body;
            
            const template = await CVTemplate.findById(id);
            
            if (!template) {
                return res.status(404).json({
                    success: false,
                    message: 'CV Template not found.'
                });
            }
            
            if (updates.name !== undefined) {
                template.name = String(updates.name).trim();
            }
            if (updates.category !== undefined) {
                if (!CV_TEMPLATE_CATEGORIES.includes(updates.category)) {
                    return res.status(400).json({
                        success: false,
                        message: `Invalid category. Must be one of: ${CV_TEMPLATE_CATEGORIES.join(', ')}`
                    });
                }
                template.category = updates.category;
            }
            if (updates.description !== undefined) {
                template.description = String(updates.description).trim();
            }
            if (updates.thumbnailUrl !== undefined) {
                const newUrl = String(updates.thumbnailUrl).trim();
                if (newUrl !== template.thumbnailUrl && template.thumbnailPublicId) {
                    await cloudinaryService.deleteImage(template.thumbnailPublicId).catch(() => {});
                    template.thumbnailPublicId = undefined;
                }
                template.thumbnailUrl = newUrl;
            }
            if (updates.templateFileUrl !== undefined) {
                const urlError = await validateTemplateFileUrl(updates.templateFileUrl);
                if (urlError) {
                    return res.status(400).json({ success: false, message: urlError });
                }
                template.templateFileUrl = String(updates.templateFileUrl).trim();
            }
            if (updates.previewImages !== undefined) {
                const previewValidation = await validatePreviewImages(updates.previewImages);
                if (previewValidation.error) {
                    return res.status(400).json({ success: false, message: previewValidation.error });
                }
                template.previewImages = previewValidation.value;
            }
            if (updates.featured !== undefined) {
                template.featured = Boolean(updates.featured);
            }
            if (updates.status !== undefined) {
                if (!CV_TEMPLATE_STATUSES.includes(updates.status)) {
                    return res.status(400).json({
                        success: false,
                        message: `Invalid status. Must be one of: ${CV_TEMPLATE_STATUSES.join(', ')}`
                    });
                }
                template.status = updates.status;
            }
            if (updates.price !== undefined) {
                const parsedPrice = Number(updates.price);
                if (parsedPrice < 0) {
                    return res.status(400).json({
                        success: false,
                        message: 'Price cannot be negative.'
                    });
                }
                template.price = parsedPrice;
            }
            
            await template.save();
            
            if (req.admin?.adminId) {
                await logActivity(req.admin.adminId, CV_TEMPLATE_UPDATED, 'cvtemplate', template._id.toString(), {
                    name: template.name
                });
            }
            
            res.json({
                success: true,
                message: 'CV Template updated successfully.',
                data: formatCVTemplate(template)
            });
        } catch (error) {
            console.error('[CVTemplateController] Error updating template:', error);
            if (error.name === 'ValidationError') {
                return res.status(400).json({ success: false, message: error.message });
            }
            res.status(500).json({
                success: false,
                message: 'Failed to update CV template.'
            });
        }
    },

    async deleteCVTemplate(req, res) {
        try {
            const { id } = req.params;
            
            const template = await CVTemplate.findById(id);
            
            if (!template) {
                return res.status(404).json({
                    success: false,
                    message: 'CV Template not found.'
                });
            }
            
            template.status = 'Archived';
            await template.save();
            
            if (req.admin?.adminId) {
                await logActivity(req.admin.adminId, CV_TEMPLATE_ARCHIVED, 'cvtemplate', template._id.toString(), {
                    name: template.name
                });
            }
            
            res.json({
                success: true,
                message: 'CV Template archived successfully.'
            });
        } catch (error) {
            console.error('[CVTemplateController] Error archiving template:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to archive CV template.'
            });
        }
    },

    async restoreCVTemplate(req, res) {
        try {
            const { id } = req.params;
            
            const template = await CVTemplate.findById(id);
            
            if (!template) {
                return res.status(404).json({
                    success: false,
                    message: 'CV Template not found.'
                });
            }
            
            template.status = 'Published';
            await template.save();
            
            if (req.admin?.adminId) {
                await logActivity(req.admin.adminId, CV_TEMPLATE_RESTORED, 'cvtemplate', template._id.toString(), {
                    name: template.name
                });
            }
            
            res.json({
                success: true,
                message: 'CV Template restored successfully.',
                data: formatCVTemplate(template)
            });
        } catch (error) {
            console.error('[CVTemplateController] Error restoring template:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to restore CV template.'
            });
        }
    },

    async uploadCVTemplateFile(req, res) {
        try {
            const { id } = req.params;
            if (!TEMPLATE_ID_RE.test(id)) {
                return res.status(400).json({ success: false, message: 'Invalid template id.' });
            }
            const template = await CVTemplate.findById(id);
            if (!template) {
                return res.status(404).json({ success: false, message: 'CV Template not found.' });
            }
            if (!req.file) {
                return res.status(400).json({ success: false, message: 'No file uploaded.' });
            }

            const tmpFile = req.file.path;
            const originalName = sanitizeFileName(req.file.originalname);
            const size = req.file.size;

            template.preview = template.preview || {};
            template.preview.status = 'processing';
            template.preview.attempts = (template.preview.attempts || 0) + 1;
            template.preview.startedAt = new Date();
            template.preview.error = '';
            await template.save();

            if (req.admin?.adminId) {
                await logActivity(req.admin.adminId, CV_TEMPLATE_UPDATED, 'cvtemplate', template._id.toString(), {
                    name: template.name,
                    action: 'upload_file'
                });
            }

            res.status(202).json({ success: true, preview: { status: 'processing' } });
        } catch (error) {
            console.error('[CVTemplateController] Error accepting template file:', error);
            if (error.name === 'ValidationError') {
                return res.status(400).json({ success: false, message: error.message });
            }
            return res.status(500).json({ success: false, message: 'Failed to accept template file.' });
        }

        (async () => {
            const template = await CVTemplate.findById(req.params.id);
            if (!template) {
                await cvStorage.removeFileQuiet(req.file.path).catch(() => {});
                return;
            }
            try {
                const result = await generatePreview({
                    docxPath: req.file.path,
                    workRoot: cvStorage.tmpDir(),
                    outDir: cvStorage.previewDir(template._id.toString())
                });

                const storageKey = crypto.randomBytes(16).toString('hex') + '.docx';
                const dest = cvStorage.originalPath(storageKey);
                await fsp.copyFile(req.file.path, dest);
                await cvStorage.removeFileQuiet(req.file.path);

                if (template.originalFile && template.originalFile.storageKey) {
                    await cvStorage.removeFileQuiet(cvStorage.originalPath(template.originalFile.storageKey)).catch(() => {});
                }
                await clearPreviewDir(template._id.toString());

                template.originalFile = {
                    storageKey,
                    originalName: sanitizeFileName(req.file.originalname),
                    size: req.file.size,
                    mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
                    sha256: result.sha256
                };
                template.preview.status = 'ready';
                template.preview.pages = result.pages;
                template.preview.pageCount = result.pageCount;
                template.preview.error = '';
                template.preview.generatedAt = new Date();
                await template.save();

                if (req.admin?.adminId) {
                    await logActivity(req.admin.adminId, CV_TEMPLATE_UPDATED, 'cvtemplate', template._id.toString(), {
                        name: template.name,
                        action: 'preview_ready',
                        pages: result.pageCount
                    });
                }
            } catch (err) {
                console.error('[CVTemplateController] Preview generation failed:', err);
                await cvStorage.removeFileQuiet(req.file.path).catch(() => {});
                await clearPreviewDir(template._id.toString()).catch(() => {});
                try {
                    const t = await CVTemplate.findById(template._id);
                    if (t) {
                        t.preview = t.preview || {};
                        t.preview.status = 'failed';
                        t.preview.error = err instanceof PreviewError ? err.message : 'Preview generation failed. Please retry.';
                        t.preview.generatedAt = new Date();
                        await t.save();
                    }
                } catch (saveErr) {
                    console.error('[CVTemplateController] Failed to save failed preview state:', saveErr.message);
                }
            }
        })();
    },

    async getPreviewStatus(req, res) {
        try {
            const { id } = req.params;
            if (!TEMPLATE_ID_RE.test(id)) {
                return res.status(400).json({ success: false, message: 'Invalid template id.' });
            }
            const template = await CVTemplate.findById(id);
            if (!template) {
                return res.status(404).json({ success: false, message: 'CV Template not found.' });
            }
            const preview = template.preview || {};
            return res.json({
                success: true,
                status: preview.status || 'none',
                pageCount: preview.pageCount || 0,
                error: preview.error || '',
                attempts: preview.attempts || 0
            });
        } catch (error) {
            console.error('[CVTemplateController] Error fetching preview status:', error);
            return res.status(500).json({ success: false, message: 'Failed to fetch preview status.' });
        }
    },

    async retryPreview(req, res) {
        try {
            const { id } = req.params;
            if (!TEMPLATE_ID_RE.test(id)) {
                return res.status(400).json({ success: false, message: 'Invalid template id.' });
            }
            const template = await CVTemplate.findById(id);
            if (!template) {
                return res.status(404).json({ success: false, message: 'CV Template not found.' });
            }
            if (!template.originalFile || !template.originalFile.storageKey) {
                return res.status(400).json({ success: false, message: 'Please upload the Word file again.' });
            }
            if (template.preview.status !== 'failed' && template.preview.status !== 'ready') {
                return res.status(400).json({ success: false, message: 'Preview can only be retried after a failure.' });
            }

            template.preview = template.preview || {};
            template.preview.status = 'processing';
            template.preview.attempts = (template.preview.attempts || 0) + 1;
            template.preview.startedAt = new Date();
            template.preview.error = '';
            await template.save();

            res.status(202).json({ success: true, preview: { status: 'processing' } });
        } catch (error) {
            console.error('[CVTemplateController] Error retrying preview:', error);
            return res.status(500).json({ success: false, message: 'Failed to retry preview.' });
        }

        (async () => {
            const template = await CVTemplate.findById(req.params.id);
            if (!template) return;
            try {
                const result = await generatePreview({
                    docxPath: cvStorage.originalPath(template.originalFile.storageKey),
                    workRoot: cvStorage.tmpDir(),
                    outDir: cvStorage.previewDir(template._id.toString())
                });

                await clearPreviewDir(template._id.toString());

                template.preview.status = 'ready';
                template.preview.pages = result.pages;
                template.preview.pageCount = result.pageCount;
                template.preview.error = '';
                template.preview.generatedAt = new Date();
                await template.save();
            } catch (err) {
                console.error('[CVTemplateController] Preview retry failed:', err);
                await clearPreviewDir(template._id.toString()).catch(() => {});
                try {
                    const t = await CVTemplate.findById(template._id);
                    if (t) {
                        t.preview = t.preview || {};
                        t.preview.status = 'failed';
                        t.preview.error = err instanceof PreviewError ? err.message : 'Preview generation failed. Please retry.';
                        t.preview.generatedAt = new Date();
                        await t.save();
                    }
                } catch (saveErr) {
                    console.error('[CVTemplateController] Failed to save failed preview state:', saveErr.message);
                }
            }
        })();
    },

    async uploadThumbnail(req, res) {
        try {
            const { id } = req.params;
            if (!TEMPLATE_ID_RE.test(id)) {
                return res.status(400).json({ success: false, message: 'Invalid template id.' });
            }
            const template = await CVTemplate.findById(id);
            if (!template) {
                return res.status(404).json({ success: false, message: 'CV Template not found.' });
            }
            if (!req.file) {
                return res.status(400).json({ success: false, message: 'No image uploaded.' });
            }

            if (!cloudinaryService.isEnabled()) {
                return res.status(503).json({
                    success: false,
                    message: 'Image storage is not configured. Paste an image URL instead.'
                });
            }

            let metadata;
            try {
                metadata = await sharp(req.file.buffer).metadata();
            } catch (err) {
                return res.status(400).json({ success: false, message: 'Invalid image file.' });
            }

            const allowedFormats = ['jpeg', 'png', 'webp'];
            if (!allowedFormats.includes(metadata.format)) {
                return res.status(400).json({ success: false, message: 'Unsupported image format. Use JPEG, PNG, or WebP.' });
            }
            if (metadata.width > 8000 || metadata.height > 8000) {
                return res.status(400).json({ success: false, message: 'Image dimensions too large (max 8000x8000).' });
            }

            const processedBuffer = await sharp(req.file.buffer)
                .rotate()
                .resize({ width: 800, height: 1000, fit: 'inside', withoutEnlargement: true })
                .webp({ quality: 80 })
                .toBuffer();

            const { url, publicId } = await cloudinaryService.uploadThumbnailBuffer(processedBuffer, id);

            const oldPublicId = template.thumbnailPublicId;
            template.thumbnailUrl = url;
            template.thumbnailPublicId = publicId;
            await template.save();

            if (oldPublicId) {
                await cloudinaryService.deleteImage(oldPublicId).catch(() => {});
            }

            if (req.admin?.adminId) {
                await logActivity(req.admin.adminId, CV_TEMPLATE_UPDATED, 'cvtemplate', template._id.toString(), {
                    name: template.name,
                    action: 'thumbnail_upload'
                });
            }

            res.json({ success: true, thumbnailUrl: url });
        } catch (error) {
            console.error('[CVTemplateController] Error uploading thumbnail:', error);
            if (error.name === 'ValidationError') {
                return res.status(400).json({ success: false, message: error.message });
            }
            res.status(500).json({ success: false, message: 'Failed to upload thumbnail.' });
        }
    },

    async deleteCVTemplate(req, res) {
        try {
            const { id } = req.params;
            
            const template = await CVTemplate.findById(id);
            
            if (!template) {
                return res.status(404).json({
                    success: false,
                    message: 'CV Template not found.'
                });
            }
            
            template.status = 'Archived';
            await template.save();
            
            if (template.thumbnailPublicId) {
                await cloudinaryService.deleteImage(template.thumbnailPublicId).catch(() => {});
            }
            
            if (template.originalFile && template.originalFile.storageKey) {
                await cvStorage.removeFileQuiet(cvStorage.originalPath(template.originalFile.storageKey)).catch(() => {});
            }
            await cvStorage.removeDirQuiet(cvStorage.previewDir(template._id.toString())).catch(() => {});
            
            if (req.admin?.adminId) {
                await logActivity(req.admin.adminId, CV_TEMPLATE_ARCHIVED, 'cvtemplate', template._id.toString(), {
                    name: template.name
                });
            }
            
            res.json({
                success: true,
                message: 'CV Template archived successfully.'
            });
        } catch (error) {
            console.error('[CVTemplateController] Error archiving template:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to archive CV template.'
            });
        }
    },

    async downloadCVTemplate(req, res) {
        try {
            const { id } = req.params;
            
            const template = await CVTemplate.findById(id);
            
            if (!template) {
                return res.status(404).json({
                    success: false,
                    message: 'CV Template not found.'
                });
            }
            
            if (template.status !== 'Published') {
                return res.status(400).json({
                    success: false,
                    message: 'This template is not available for download.'
                });
            }
            
            template.downloadCount += 1;
            await template.save();
            
            await ActivityLog.create({
                adminId: req.admin?.adminId || null,
                action: CV_TEMPLATE_DOWNLOADED,
                targetType: 'cvtemplate',
                targetId: template._id.toString(),
                metadata: {
                    name: template.name,
                    downloadCount: template.downloadCount
                }
            });
            
            res.json({
                success: true,
                message: 'Download counted successfully.',
                data: {
                    downloadCount: template.downloadCount
                }
            });
        } catch (error) {
            console.error('[CVTemplateController] Error tracking download:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to track download.'
            });
        }
    },

    async getCVTemplateStats(req, res) {
        try {
            if (!isDBConnected()) {
                return res.status(503).json({
                    success: false,
                    message: 'Database not available'
                });
            }
            
            const totalTemplates = await CVTemplate.countDocuments();
            const publishedTemplates = await CVTemplate.countDocuments({ status: 'Published' });
            const freeTemplates = await CVTemplate.countDocuments({ status: 'Published', price: 0 });
            const premiumTemplates = await CVTemplate.countDocuments({ status: 'Published', price: { $gt: 0 } });
            const totalDownloads = await CVTemplate.aggregate([
                { $group: { _id: null, total: { $sum: '$downloadCount' } } }
            ]);
            
            const mostDownloaded = await CVTemplate.findOne({ status: 'Published' })
                .sort({ downloadCount: -1 })
                .limit(1);
            
            const totalRevenue = await CVTemplatePurchase.aggregate([
                { $match: { paymentStatus: 'Paid' } },
                { $group: { _id: null, total: { $sum: '$amount' } } }
            ]);
            
            const totalPurchases = await CVTemplatePurchase.countDocuments({ paymentStatus: 'Paid' });
            
            const mostPurchasedPipeline = [
                { $match: { paymentStatus: 'Paid' } },
                { $group: { _id: '$templateId', count: { $sum: 1 } } },
                { $sort: { count: -1 } },
                { $limit: 1 }
            ];
            const mostPurchasedResult = await CVTemplatePurchase.aggregate(mostPurchasedPipeline);
            let mostPurchasedTemplate = null;
            
            if (mostPurchasedResult.length > 0) {
                const template = await CVTemplate.findById(mostPurchasedResult[0]._id);
                if (template) {
                    mostPurchasedTemplate = formatCVTemplate(template);
                    mostPurchasedTemplate.purchaseCount = mostPurchasedResult[0].count;
                }
            }
            
            res.json({
                success: true,
                data: {
                    totalTemplates,
                    publishedTemplates,
                    freeTemplates,
                    premiumTemplates,
                    totalDownloads: totalDownloads[0]?.total || 0,
                    totalRevenue: totalRevenue[0]?.total || 0,
                    totalPurchases,
                    mostDownloadedTemplate: mostDownloaded ? formatCVTemplate(mostDownloaded) : null,
                    mostPurchasedTemplate
                }
            });
        } catch (error) {
            console.error('[CVTemplateController] Error fetching stats:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to fetch CV template statistics.'
            });
        }
    },

    async initPayment(req, res) {
        try {
            const { templateId, buyerName, buyerEmail } = req.body;
            
            if (!templateId || !buyerName || !buyerEmail) {
                return res.status(400).json({
                    success: false,
                    message: 'Missing required fields: templateId, buyerName, and buyerEmail are required.'
                });
            }
            
            const template = await CVTemplate.findById(templateId);
            
            if (!template) {
                return res.status(404).json({
                    success: false,
                    message: 'CV Template not found.'
                });
            }
            
            if (template.status !== 'Published') {
                return res.status(400).json({
                    success: false,
                    message: 'This template is not available for purchase.'
                });
            }
            
            if (template.price <= 0) {
                return res.status(400).json({
                    success: false,
                    message: 'This template is free. No payment required.'
                });
            }
            
            const clientReference = `cv-${templateId}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
            
            const orderData = {
                amount: template.price,
                description: `CV Template: ${template.name}`,
                customerName: buyerName,
                customerEmail: buyerEmail,
                customerPhone: req.body.buyerPhone || null
            };
            
            const hubtelResponse = await hubtelService.initiatePayment({
                ...orderData,
                clientReference
            });
            
            await CVTemplatePurchase.createOrUpdatePurchase({
                paymentReference: clientReference,
                templateId: template._id,
                templateName: template.name,
                buyerName,
                buyerEmail,
                amount: template.price
            });
            
            res.status(200).json({
                success: true,
                message: 'Payment initialized successfully.',
                data: {
                    clientReference,
                    checkoutUrl: hubtelResponse.checkoutUrl,
                    amount: template.price,
                    templateName: template.name
                }
            });
        } catch (error) {
            console.error('[CVTemplateController] Error initializing payment:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to initialize payment.'
            });
        }
    },

    async verifyPayment(req, res) {
        try {
            const { clientReference } = req.params;
            
            if (!clientReference) {
                return res.status(400).json({
                    success: false,
                    message: 'Client reference is required.'
                });
            }
            
            const purchase = await CVTemplatePurchase.findOne({ paymentReference: clientReference });
            
            if (!purchase) {
                return res.status(404).json({
                    success: false,
                    message: 'Purchase not found.'
                });
            }
            
            if (purchase.paymentStatus === 'Paid') {
                const template = await CVTemplate.findById(purchase.templateId);
                return res.json({
                    success: true,
                    message: 'Payment already verified.',
                    data: {
                        paymentStatus: 'Paid',
                        downloadCount: purchase.downloadCount + 1
                    }
                });
            }
            
            const template = await CVTemplate.findById(purchase.templateId);
            
            const hubtelResponse = await hubtelService.checkTransactionStatus(clientReference);
            
            if (hubtelResponse.status === 'Success' && hubtelResponse.responseCode === '0000') {
                const paidAmount = Number(hubtelResponse.data?.amount);
                if (template && paidAmount < (template.price || 0)) {
                    return res.status(402).json({
                        success: false,
                        message: 'Payment amount does not match template price.'
                    });
                }
                const updatedPurchase = await CVTemplatePurchase.markAsPaid(clientReference, {
                    transactionId: hubtelResponse.data?.transactionId,
                    checkoutId: hubtelResponse.data?.checkoutId
                });
                
                const template = await CVTemplate.findById(purchase.templateId);
                
                res.json({
                    success: true,
                    message: 'Payment verified successfully.',
                    data: {
                        paymentStatus: 'Paid',
                        downloadCount: updatedPurchase.downloadCount + 1
                    }
                });
            } else {
                res.json({
                    success: true,
                    message: 'Payment pending or failed.',
                    data: {
                        paymentStatus: purchase.paymentStatus,
                        hubtelStatus: hubtelResponse.status,
                        hubtelResponseCode: hubtelResponse.responseCode
                    }
                });
            }
        } catch (error) {
            console.error('[CVTemplateController] Error verifying payment:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to verify payment.'
            });
        }
    },

    async downloadPremium(req, res) {
        try {
            const { clientReference } = req.params;
            const { buyerEmail } = req.body;
            
            if (!clientReference) {
                return res.status(400).json({
                    success: false,
                    message: 'Client reference is required.'
                });
            }
            
            const purchase = await CVTemplatePurchase.findOne({ paymentReference: clientReference });
            
            if (!purchase) {
                return res.status(404).json({
                    success: false,
                    message: 'Purchase not found.'
                });
            }
            
            if (buyerEmail && buyerEmail.toLowerCase() !== purchase.buyerEmail.toLowerCase()) {
                return res.status(403).json({
                    success: false,
                    message: 'Unauthorized download attempt.'
                });
            }
            
            if (purchase.paymentStatus !== 'Paid') {
                return res.status(402).json({
                    success: false,
                    message: 'Payment not verified. Please complete payment before downloading.'
                });
            }
            
            purchase.downloadCount += 1;
            await purchase.save();
            
            const template = await CVTemplate.findById(purchase.templateId);
            
            template.downloadCount += 1;
            await template.save();
            
            await ActivityLog.create({
                adminId: null,
                action: CV_TEMPLATE_DOWNLOADED,
                targetType: 'cvtemplate',
                targetId: template._id.toString(),
                metadata: {
                    name: template.name,
                    buyerEmail: purchase.buyerEmail,
                    paymentReference: clientReference
                }
            });
            
            res.json({
                success: true,
                message: 'Download authorized.',
                data: {
                    downloadUrl: template.templateFileUrl,
                    downloadCount: template.downloadCount,
                    purchaseDownloadCount: purchase.downloadCount
                }
            });
        } catch (error) {
            console.error('[CVTemplateController] Error authorizing download:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to authorize download.'
            });
        }
    },

    async checkDownloadAuthorization(req, res) {
        try {
            const { templateId } = req.params;
            const { buyerEmail } = req.query;
            
            if (!templateId) {
                return res.status(400).json({
                    success: false,
                    message: 'Template ID is required.'
                });
            }
            
            const template = await CVTemplate.findById(templateId);
            
            if (!template) {
                return res.status(404).json({
                    success: false,
                    message: 'Template not found.'
                });
            }
            
            if (template.price === 0) {
                return res.json({
                    success: true,
                    canDownload: true,
                    isFree: true
                });
            }
            
            if (!buyerEmail) {
                return res.json({
                    success: true,
                    canDownload: false,
                    isFree: false,
                    message: 'Email required to verify purchase.'
                });
            }
            
            const purchase = await CVTemplatePurchase.findOne({
                templateId: template._id,
                buyerEmail: buyerEmail.toLowerCase(),
                paymentStatus: 'Paid'
            });
            
            res.json({
                success: true,
                canDownload: !!purchase,
                isFree: false,
                paymentReference: purchase?.paymentReference || null
            });
        } catch (error) {
            console.error('[CVTemplateController] Error checking download authorization:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to check download authorization.'
            });
        }
    },

    async purchaseStatus(req, res) {
        try {
            const ref = req.query.ref;
            if (!ref) {
                return res.status(400).json({ success: false, message: 'Client reference is required.' });
            }
            let purchase = await CVTemplatePurchase.findOne({ paymentReference: ref });
            if (!purchase) {
                return res.status(404).json({ success: false, message: 'Purchase not found.' });
            }
            if (purchase.paymentStatus === 'Pending') {
                const template = await CVTemplate.findById(purchase.templateId);
                try {
                    const hubtelResponse = await hubtelService.checkTransactionStatus(ref);
                    if (hubtelResponse.status === 'Success' && hubtelResponse.responseCode === '0000') {
                        const paidAmount = Number(hubtelResponse.data?.amount);
                        if (!template || paidAmount >= (template.price || 0)) {
                            await CVTemplatePurchase.markAsPaid(ref, {
                                transactionId: hubtelResponse.data?.transactionId,
                                checkoutId: hubtelResponse.data?.checkoutId
                            });
                        }
                    }
                } catch (e) {
                    // leave pending
                }
                purchase = await CVTemplatePurchase.findOne({ paymentReference: ref });
            }
            return res.json({
                success: true,
                data: {
                    paid: purchase.paymentStatus === 'Paid',
                    templateId: purchase.templateId,
                    templateName: purchase.templateName
                }
            });
        } catch (error) {
            console.error('[CVTemplateController] Error checking purchase status:', error);
            return res.status(500).json({ success: false, message: 'Failed to check purchase status.' });
        }
    },

    async createDownloadLink(req, res) {
        try {
            const { id } = req.params;
            const { clientReference, email } = req.body || {};
            const template = await CVTemplate.findById(id);
            if (!template || template.status !== 'Published') {
                return res.status(403).json({ success: false, message: 'We could not confirm this payment.' });
            }
            if ((template.price || 0) === 0) {
                const { token } = await createDownloadToken({ purchaseId: null, templateId: template._id });
                const url = `${config.baseUrl.replace(/\/$/, '')}/api/careers/cv-templates/file/${token}`;
                return res.json({ success: true, data: { url } });
            }
            if (!clientReference || !email) {
                return res.status(403).json({ success: false, message: 'We could not confirm this payment.' });
            }
            const purchase = await CVTemplatePurchase.findOne({
                paymentReference: clientReference,
                templateId: template._id
            });
            if (!purchase || purchase.buyerEmail !== String(email).trim().toLowerCase() || purchase.paymentStatus !== 'Paid') {
                return res.status(403).json({ success: false, message: 'We could not confirm this payment.' });
            }
            const { token } = await createDownloadToken({ purchaseId: purchase._id, templateId: template._id });
            const url = `${config.baseUrl.replace(/\/$/, '')}/api/careers/cv-templates/file/${token}`;
            return res.json({ success: true, data: { url } });
        } catch (error) {
            console.error('[CVTemplateController] Error creating download link:', error);
            return res.status(500).json({ success: false, message: 'Failed to create download link.' });
        }
    },

    async streamTemplateFile(req, res) {
        try {
            const verified = await verifyAndUseToken(req.params.token);
            if (!verified) {
                return res.status(403).json({ success: false, message: 'Invalid or expired download link.' });
            }
            const template = await CVTemplate.findById(verified.payload.t);
            if (!template || template.status !== 'Published' || (!template.templateFileUrl && !template.originalFile?.storageKey)) {
                return res.status(404).json({ success: false, message: 'Template not found.' });
            }
            if (verified.payload.p) {
                const purchase = await CVTemplatePurchase.findById(verified.payload.p);
                if (purchase) {
                    purchase.downloadCount += 1;
                    await purchase.save();
                }
            }
            template.downloadCount += 1;
            await template.save();

            if (template.originalFile && template.originalFile.storageKey) {
                const filePath = cvStorage.originalPath(template.originalFile.storageKey);
                const filename = (template.name || 'template').replace(/[^a-z0-9-_ ]/gi, '_') + '.docx';
                res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
                res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
                res.setHeader('X-Content-Type-Options', 'nosniff');
                const stream = fs.createReadStream(filePath);
                stream.on('error', (err) => {
                    console.error('[CVTemplateController] Error streaming template file:', err.message);
                    if (!res.headersSent) {
                        return res.status(err.code === 'ENOENT' ? 404 : 500).json({ success: false, message: 'Failed to download template.' });
                    }
                    res.end();
                });
                stream.pipe(res);
                return;
            }

            const response = await fetchSafeStream(template.templateFileUrl);
            const filename = (template.name || 'template').replace(/[^a-z0-9-_ ]/gi, '_') + '_CV_Template';
            res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
            res.setHeader('Content-Type', response.headers['content-type'] || 'application/octet-stream');
            response.data.pipe(res);
        } catch (error) {
            console.error('[CVTemplateController] Error streaming template file:', error.message);
            if (!res.headersSent) {
                return res.status(502).json({ success: false, message: 'Failed to download template.' });
            }
        }
    }
};