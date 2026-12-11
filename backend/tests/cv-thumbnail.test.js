'use strict';
process.env.CV_DOWNLOAD_SECRET = 'test-secret';
process.env.NODE_ENV = 'test';
process.env.CLOUDINARY_URL = 'cloudinary://test:test@test';

const assert = require('node:assert');

const dbPath = require.resolve('../services/db');
require.cache[dbPath] = { exports: { isDBConnected: () => true } };

const templateId = '507f1f77bcf86cd799439011';
const templateDoc = { _id: templateId, name: 'Modern CV', price: 50, status: 'Published', thumbnailUrl: '', thumbnailPublicId: null, save: async function () { return this; } };

const cvTemplateModulePath = require.resolve('../models/CVTemplate');
require.cache[cvTemplateModulePath] = { exports: { CVTemplate: { findById: async (id) => (String(id) === templateId ? templateDoc : null) }, CV_TEMPLATE_CATEGORIES: [], CV_TEMPLATE_STATUSES: [] } };

const cloudinaryModulePath = require.resolve('cloudinary');
const cloudinaryMock = {
    v2: {
        config: () => {},
        uploader: {
            upload_stream: (opts, cb) => {
                if (global.__CLOUDINARY_FAIL__) return cb(new Error('Upload failed'));
                const stream = require('stream');
                const ws = new stream.Writable({ write(chunk, enc, cb) { cb(); } });
                setTimeout(() => cb(null, { secure_url: 'https://res.cloudinary.com/demo/image/upload/test.webp', public_id: 'nedhub/cv-thumbnails/test-id' }), 10);
                return ws;
            },
            destroy: async () => ({ result: 'ok' })
        }
    }
};
require.cache[cloudinaryModulePath] = { exports: cloudinaryMock };

const sharpModulePath = require.resolve('sharp');
const sharpMock = (buffer) => ({
    metadata: async () => global.__SHARP_METADATA__ || { format: 'webp', width: 400, height: 500 },
    rotate: function() { return this; },
    resize: function() { return this; },
    webp: function() { return this; },
    toBuffer: async () => Buffer.from('processed')
});
require.cache[sharpModulePath] = { exports: sharpMock };

const cloudinaryServicePath = require.resolve('../services/cloudinaryService');
require.cache[cloudinaryServicePath] = { exports: require('../services/cloudinaryService') };

const activityModulePath = require.resolve('../models/ActivityLog');
require.cache[activityModulePath] = { exports: { ActivityLog: { create: async () => {} }, ACTIVITY_ACTIONS: [] } };

const authModulePath = require.resolve('../middlewares/auth');
require.cache[authModulePath] = { exports: { logActivity: async () => {} } };

const controller = require('../controllers/cvTemplateController');

function mockReq(params = {}, file = null, admin = { adminId: 'admin1' }) {
    return { params, file, admin };
}

function mockRes() {
    const res = { statusCode: 200, body: null, headers: {} };
    res.status = (c) => { res.statusCode = c; return res; };
    res.json = (d) => { res.body = d; return res; };
    return res;
}

async function main() {
    // Test 1: Success case
    console.log('Test 1: Successful thumbnail upload');
    global.__CLOUDINARY_FAIL__ = false;
    global.__SHARP_METADATA__ = { format: 'webp', width: 400, height: 500 };
    let req = mockReq({ id: templateId }, { buffer: Buffer.from('fake-image') });
    let res = mockRes();
    await controller.uploadThumbnail(req, res);
    assert.strictEqual(res.statusCode, 200, 'status 200');
    assert.ok(res.body.success, 'success true');
    assert.ok(res.body.thumbnailUrl.includes('res.cloudinary.com'), 'cloudinary URL');
    console.log('PASS');

    // Test 2: Non-image rejected
    console.log('Test 2: Non-image format rejected');
    global.__SHARP_METADATA__ = { format: 'gif', width: 400, height: 500 };
    req = mockReq({ id: templateId }, { buffer: Buffer.from('fake-gif') });
    res = mockRes();
    await controller.uploadThumbnail(req, res);
    assert.strictEqual(res.statusCode, 400, 'status 400');
    assert.ok(res.body.message.includes('Unsupported'), 'error message');
    console.log('PASS');

    // Test 3: SVG rejected
    console.log('Test 3: SVG rejected');
    global.__SHARP_METADATA__ = { format: 'svg', width: 400, height: 500 };
    req = mockReq({ id: templateId }, { buffer: Buffer.from('fake-svg') });
    res = mockRes();
    await controller.uploadThumbnail(req, res);
    assert.strictEqual(res.statusCode, 400, 'status 400');
    console.log('PASS');

    // Test 4: Over 8000px rejected
    console.log('Test 4: Over 8000px rejected');
    global.__SHARP_METADATA__ = { format: 'webp', width: 9000, height: 500 };
    req = mockReq({ id: templateId }, { buffer: Buffer.from('fake-large') });
    res = mockRes();
    await controller.uploadThumbnail(req, res);
    assert.strictEqual(res.statusCode, 400, 'status 400');
    assert.ok(res.body.message.includes('dimensions'), 'error message');
    console.log('PASS');

    // Test 5: Cloudinary disabled returns 503
    console.log('Test 5: Cloudinary disabled returns 503');
    const origUrl = process.env.CLOUDINARY_URL;
    delete process.env.CLOUDINARY_URL;
    const cloudinaryServicePath2 = require.resolve('../services/cloudinaryService');
    delete require.cache[cloudinaryServicePath2];
    const controllerPath = require.resolve('../controllers/cvTemplateController');
    delete require.cache[controllerPath];
    const controller2 = require('../controllers/cvTemplateController');
    req = mockReq({ id: templateId }, { buffer: Buffer.from('fake-image') });
    res = mockRes();
    await controller2.uploadThumbnail(req, res);
    assert.strictEqual(res.statusCode, 503, 'status 503');
    assert.ok(res.body.message.includes('not configured'), 'error message');
    console.log('PASS');
    process.env.CLOUDINARY_URL = origUrl;

    // Test 6: Old asset deleted on replace
    console.log('Test 6: Old asset deleted on replace');
    global.__CLOUDINARY_FAIL__ = false;
    global.__SHARP_METADATA__ = { format: 'webp', width: 400, height: 500 };
    let destroyCalled = false;
    cloudinaryMock.v2.uploader.destroy = async () => { destroyCalled = true; return { result: 'ok' }; };
    templateDoc.thumbnailPublicId = 'old-public-id';
    req = mockReq({ id: templateId }, { buffer: Buffer.from('fake-image') });
    res = mockRes();
    await controller.uploadThumbnail(req, res);
    assert.ok(destroyCalled, 'destroy called for old asset');
    console.log('PASS');

    // Test 7: Invalid template ID
    console.log('Test 7: Invalid template ID');
    req = mockReq({ id: 'invalid' }, { buffer: Buffer.from('fake-image') });
    res = mockRes();
    await controller.uploadThumbnail(req, res);
    assert.strictEqual(res.statusCode, 400, 'status 400');
    console.log('PASS');

    // Test 8: Template not found
    console.log('Test 8: Template not found');
    req = mockReq({ id: '507f1f77bcf86cd799439999' }, { buffer: Buffer.from('fake-image') });
    res = mockRes();
    await controller.uploadThumbnail(req, res);
    assert.strictEqual(res.statusCode, 404, 'status 404');
    console.log('PASS');

    // Test 9: No file uploaded
    console.log('Test 9: No file uploaded');
    req = mockReq({ id: templateId }, null);
    res = mockRes();
    await controller.uploadThumbnail(req, res);
    assert.strictEqual(res.statusCode, 400, 'status 400');
    console.log('PASS');

    console.log('All thumbnail endpoint tests passed.');
}

main().catch(e => { console.error(e); process.exit(1); });