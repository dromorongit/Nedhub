# CV Template Previews - Deployment Guide

## Overview
Admins upload a Word (.docx) CV template. The backend:
1. Validates the .docx (ZIP structure, no macros, no external resources)
2. Stores the original (download only via signed token)
3. Converts to PDF with LibreOffice Writer (headless)
4. Renders first 3 pages to watermarked WebP images (sharp + pdftoppm)
5. Serves previews via `/api/careers/cv-templates/:id/preview/:page` with `Cross-Origin-Resource-Policy: cross-origin`

**Thumbnails** (card images on the CV templates listing) are stored separately on **Cloudinary** for fast global CDN delivery. Preview pages and original .docx files remain on the Railway volume.

## Requirements
- **LibreOffice Writer** (`soffice`) for .docx → PDF conversion
- **poppler-utils** (`pdfinfo`, `pdftoppm`) for PDF → PNG rendering
- **Fonts**: Liberation, DejaVu, Carlito, Caladea for faithful rendering
- **Node.js 20+** with `sharp` (libvips) for WebP compositing
- **≥1 GB RAM** (LibreOffice is memory-hungry; serial queue processes one at a time)
- **Cloudinary account** (for thumbnails only)

## Railway Deployment (Dockerfile builder)

1. **Builder**: Dockerfile
2. **Root Directory**: `backend`
3. **Volume**: Mount a persistent volume at `/data` (maps to `CV_STORAGE_DIR=/data/cv`)
4. **Environment Variables** (set in Railway dashboard):
    ```
    CV_DOWNLOAD_SECRET=<32-byte hex, generate with: node -e "console.log(require('crypto').randomBytes(32).toString('hex'))">
    CV_STORAGE_DIR=/data/cv
    CV_MAX_UPLOAD_MB=10
    CV_PREVIEW_PAGES=3
    CV_CONVERT_TIMEOUT_MS=60000
    API_PUBLIC_URL=https://your-api-domain.railway.app
    NODE_ENV=production
    BASE_URL=https://your-api-domain.railway.app
    JWT_SECRET=<your-jwt-secret>
    MONGODB_URI=<your-mongodb-uri>
    # Cloudinary (thumbnails only)
    CLOUDINARY_URL=cloudinary://<api_key>:<api_secret>@<cloud_name>
    ...other required vars...
    ```
5. **Instances**: Run a **single instance** (the conversion queue is in-process; multiple instances would duplicate work and contend for LibreOffice)
6. **Resources**: Allocate ≥1 GB RAM, 1 vCPU

## Environment Variables

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `CV_DOWNLOAD_SECRET` | **Yes (prod)** | - | 32-byte hex for signing download tokens |
| `CV_STORAGE_DIR` | No | `../storage/cv` | Root for originals/, previews/, tmp/ |
| `CV_MAX_UPLOAD_MB` | No | `10` | Max upload size in MB |
| `CV_PREVIEW_PAGES` | No | `3` | Number of pages to render |
| `CV_CONVERT_TIMEOUT_MS` | No | `60000` | LibreOffice conversion timeout |
| `API_PUBLIC_URL` | No | `req.protocol://req.get('host')` | Base URL for preview image links |
| `SOFFICE_BIN` | No | `soffice` | Override LibreOffice binary path |
| `PDFINFO_BIN` | No | `pdfinfo` | Override pdfinfo binary path |
| `PDFTOPPM_BIN` | No | `pdftoppm` | Override pdftoppm binary path |
| `CLOUDINARY_URL` | No | - | Cloudinary connection string (thumbnails only). Format: `cloudinary://<api_key>:<api_secret>@<cloud_name>` |

## Storage Split

| Asset Type | Storage Location | Access |
|------------|-----------------|--------|
| Original .docx | Railway volume (`/data/cv/originals/`) | Private, download via signed token only |
| Preview pages (WebP) | Railway volume (`/data/cv/previews/<templateId>/`) | Public via `/api/careers/cv-templates/:id/preview/:page` with `Cross-Origin-Resource-Policy: cross-origin` |
| Thumbnails | Cloudinary (`nedhub/cv-thumbnails/`) | Public via `res.cloudinary.com` CDN URL |

Thumbnails are uploaded via `POST /api/admin/cv-templates/:id/thumbnail` (max 2 MB, JPEG/PNG/WebP). The server re-encodes to WebP (800×1000 max, quality 80) and uploads to Cloudinary. If Cloudinary is not configured, admins can paste an image URL instead.

Preview pages are generated from the .docx and served locally. They are **never** uploaded to Cloudinary.

## Troubleshooting

### "Cannot start soffice" / `CONVERTER_MISSING`
- LibreOffice binaries not installed. Ensure Dockerfile includes `libreoffice-writer` and `fonts-*` packages.
- In non-Docker environments, install via package manager: `apt-get install libreoffice-writer poppler-utils fonts-liberation fonts-dejavu-core fonts-crosextra-carlito fonts-crosextra-caladea`

### Preview images not showing on the site
1. **Check `Cross-Origin-Resource-Policy` header**: Must be `cross-origin`. The preview route sets this explicitly.
2. **Check `API_PUBLIC_URL`**: If your API is on a different domain than the frontend, set `API_PUBLIC_URL=https://your-api-domain` so preview URLs are absolute and correct.
3. **Verify template status**: Only `Published` templates with `preview.status === 'ready'` serve previews.
4. **Check browser console**: Look for CORS or CORP errors on preview image requests.

### Thumbnail not showing
1. **Check `CLOUDINARY_URL`**: Must be set in Railway environment variables.
2. **Check thumbnail upload**: Admin UI shows upload progress and errors. If Cloudinary is not configured, the admin is prompted to paste an image URL.
3. **Verify thumbnail URL**: The `thumbnailUrl` field on the template will be a `res.cloudinary.com` URL if uploaded via Cloudinary, or a manual HTTPS URL if pasted.

### Conversion fails / times out
- Increase `CV_CONVERT_TIMEOUT_MS` (default 60s). Complex documents may need 120s+.
- Ensure adequate RAM; LibreOffice can spike to 500MB+ per conversion.
- Check logs for `PreviewError` codes: `INVALID_FILE`, `UNSAFE_CONTENT`, `CONVERT_FAILED`, `TIMEOUT`.

### "File too large" on upload
- Adjust `CV_MAX_UPLOAD_MB` (default 10). Also updates multer limit and validation.

### Downloads return 503
- `CV_DOWNLOAD_SECRET` not set in production. Generate and set it.

## Local Development
```bash
# Install system deps (Ubuntu/Debian)
sudo apt-get update && sudo apt-get install -y libreoffice-writer poppler-utils fonts-liberation fonts-dejavu-core fonts-crosextra-carlito fonts-crosextra-caladea

# Generate download secret
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"

# Set env and run
export CV_DOWNLOAD_SECRET=<generated>
export CV_STORAGE_DIR=./storage/cv
# Optional: set Cloudinary URL for thumbnail testing
# export CLOUDINARY_URL=cloudinary://<api_key>:<api_secret>@<cloud_name>
npm run dev
```

## Security Notes
- Original .docx **never** exposed in previews or public API responses
- Downloads only via signed, single-use tokens with purchase verification
- Upload validation: .docx extension only, ZIP structure check, macro/ActiveX rejection, external resource blocking
- Thumbnail validation: content-based (sharp metadata), JPEG/PNG/WebP only, max 8000×8000px, re-encoded to WebP (strips metadata)
- Rate limits: 120 req/min/IP on preview route; global 100/15min exempted for previews
- Helmet's default `Cross-Origin-Resource-Policy: same-origin` overridden to `cross-origin` on preview route only
- Cloudinary secret only read from env on server; never logged or sent to browser; no unsigned upload presets