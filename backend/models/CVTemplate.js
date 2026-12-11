const mongoose = require('mongoose');

const CV_TEMPLATE_CATEGORIES = [
    'Modern',
    'Classic',
    'Creative',
    'Professional',
    'Executive',
    'Basic',
    'Industry-Specific'
];

const CV_TEMPLATE_STATUSES = ['Draft', 'Published', 'Archived'];

const cvTemplateSchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, 'Template name is required'],
        trim: true,
        minlength: [3, 'Name must be at least 3 characters']
    },
    category: {
        type: String,
        enum: CV_TEMPLATE_CATEGORIES,
        required: [true, 'Template category is required']
    },
    description: {
        type: String,
        trim: true,
        maxlength: [500, 'Description cannot exceed 500 characters']
    },
    thumbnailUrl: {
        type: String,
        trim: true,
        required: function () { return !this.originalFile || !this.originalFile.storageKey; }
    },
    thumbnailPublicId: {
        type: String,
        trim: true
    },
    templateFileUrl: {
        type: String,
        trim: true
    },
    previewImages: {
        type: [String],
        default: [],
        validate: {
            validator: function (v) { return Array.isArray(v) && v.length <= 5; },
            message: 'previewImages can have at most 5 entries'
        }
    },
    originalFile: {
        storageKey: { type: String, trim: true },
        originalName: { type: String, trim: true },
        size: { type: Number },
        mimeType: { type: String, trim: true },
        sha256: { type: String, trim: true }
    },
    preview: {
        status: { type: String, enum: ['none', 'processing', 'ready', 'failed'], default: 'none' },
        pages: [{ key: String, width: Number, height: Number }],
        pageCount: { type: Number },
        error: { type: String, trim: true },
        attempts: { type: Number, default: 0 },
        startedAt: { type: Date },
        generatedAt: { type: Date }
    },
    price: {
        type: Number,
        default: 0,
        min: [0, 'Price cannot be negative']
    },
    featured: {
        type: Boolean,
        default: false
    },
    status: {
        type: String,
        enum: CV_TEMPLATE_STATUSES,
        default: 'Draft'
    },
    downloadCount: {
        type: Number,
        default: 0,
        min: [0, 'Download count cannot be negative']
    },
    createdBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Admin',
        default: null
    }
}, {
    timestamps: true
});

cvTemplateSchema.index({ status: 1, featured: -1 });
cvTemplateSchema.index({ category: 1 });
cvTemplateSchema.index({ price: 1 });

cvTemplateSchema.pre('validate', function (next) {
    if (this.status === 'Published' && this.originalFile && this.originalFile.storageKey && this.preview && this.preview.status !== 'ready') {
        this.invalidate('status', 'Preview must be ready before publishing');
    }
    next();
});

cvTemplateSchema.virtual('isPremium').get(function() {
    return this.price > 0;
});

cvTemplateSchema.methods.toPublicObject = function() {
    return {
        id: this._id,
        name: this.name || 'Untitled Template',
        category: this.category || 'Professional',
        description: this.description || '',
        thumbnailUrl: this.thumbnailUrl || '',
        previewImages: Array.isArray(this.previewImages) ? this.previewImages : [],
        templateFileUrl: this.templateFileUrl || '',
        price: this.price || 0,
        isPremium: (this.price || 0) > 0,
        featured: this.featured || false,
        status: this.status || 'Draft',
        downloadCount: this.downloadCount || 0,
        createdBy: this.createdBy,
        createdAt: this.createdAt,
        updatedAt: this.updatedAt
    };
};

cvTemplateSchema.methods.toAdminObject = function() {
    return {
        id: this._id,
        name: this.name || 'Untitled Template',
        category: this.category || 'Professional',
        description: this.description || '',
        thumbnailUrl: this.thumbnailUrl || '',
        templateFileUrl: this.templateFileUrl || '',
        previewImages: Array.isArray(this.previewImages) ? this.previewImages : [],
        price: this.price || 0,
        isPremium: (this.price || 0) > 0,
        featured: this.featured || false,
        status: this.status || 'Draft',
        downloadCount: this.downloadCount || 0,
        originalFile: this.originalFile ? { originalName: this.originalFile.originalName || '', size: this.originalFile.size || 0 } : null,
        preview: {
            status: this.preview && this.preview.status ? this.preview.status : 'none',
            pageCount: this.preview && this.preview.pageCount ? this.preview.pageCount : 0,
            error: (this.preview && this.preview.error) || '',
            attempts: this.preview && this.preview.attempts ? this.preview.attempts : 0
        },
        createdBy: this.createdBy,
        createdAt: this.createdAt,
        updatedAt: this.updatedAt
    };
};

module.exports = {
    CVTemplate: mongoose.model('CVTemplate', cvTemplateSchema),
    CV_TEMPLATE_CATEGORIES,
    CV_TEMPLATE_STATUSES
};
