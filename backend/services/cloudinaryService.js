'use strict';

let cloudinary = null;
let initialized = false;

function initCloudinary() {
    if (initialized) return;
    if (!process.env.CLOUDINARY_URL) return;
    try {
        cloudinary = require('cloudinary').v2;
        cloudinary.config({ secure: true });
        initialized = true;
    } catch (err) {
        console.error('[CloudinaryService] Failed to initialize:', err.message);
    }
}

function isEnabled() {
    initCloudinary();
    return !!process.env.CLOUDINARY_URL && initialized && cloudinary !== null;
}

function randomHex8() {
    return require('crypto').randomBytes(4).toString('hex');
}

async function uploadThumbnailBuffer(buffer, templateId) {
    if (!isEnabled()) {
        throw new Error('Cloudinary is not configured');
    }
    const publicId = `nedhub/cv-thumbnails/${templateId}-${randomHex8()}`;
    return new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
            {
                folder: 'nedhub/cv-thumbnails',
                public_id: `${templateId}-${randomHex8()}`,
                resource_type: 'image',
                overwrite: false,
                unique_filename: false
            },
            (err, result) => {
                if (err) return reject(err);
                if (!result?.secure_url) return reject(new Error('Upload succeeded but no secure_url returned'));
                resolve({ url: result.secure_url, publicId: result.public_id });
            }
        );
        stream.end(buffer);
    });
}

async function deleteImage(publicId) {
    if (!isEnabled() || !publicId) return;
    try {
        await cloudinary.uploader.destroy(publicId, { resource_type: 'image', invalidate: true });
    } catch (err) {
        console.warn('[CloudinaryService] Failed to delete image', publicId, err.message);
    }
}

module.exports = {
    isEnabled,
    uploadThumbnailBuffer,
    deleteImage
};