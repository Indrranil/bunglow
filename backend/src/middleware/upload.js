// backend/src/middleware/upload.js
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const sharp = require('sharp');

const UPLOADS_DIR = path.join(__dirname, '../../uploads');
fs.mkdirSync(UPLOADS_DIR, { recursive: true });

// Subdirectories by type
const DIRS = {
  tasks: 'task-proofs',
  meter: 'meter-readings',
  bills: 'bills',
  inventory: 'inventory',
  gas: 'gas',
  shopping: 'shopping',
  discarded: 'discarded',
  voice: 'voice-notes',
  register: 'register',
};

Object.values(DIRS).forEach(d => fs.mkdirSync(path.join(UPLOADS_DIR, d), { recursive: true }));

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const type = req.params.uploadType || req.body.uploadType || 'bills';
    const dir = path.join(UPLOADS_DIR, DIRS[type] || 'bills');
    fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase() || '.jpg';
    const name = `${Date.now()}-${Math.random().toString(36).slice(2)}${ext}`;
    cb(null, name);
  },
});

const fileFilter = (req, file, cb) => {
  const allowed = ['.jpg', '.jpeg', '.png', '.webp', '.heic', '.pdf', '.mp3', '.m4a', '.ogg'];
  const ext = path.extname(file.originalname).toLowerCase();
  if (allowed.includes(ext)) cb(null, true);
  else cb(new Error(`File type not allowed: ${ext}`), false);
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 15 * 1024 * 1024 }, // 15MB
});

// Calculate file hash for duplicate detection
async function getFileHash(filePath) {
  return new Promise((resolve, reject) => {
    const hash = crypto.createHash('md5');
    const stream = fs.createReadStream(filePath);
    stream.on('data', d => hash.update(d));
    stream.on('end', () => resolve(hash.digest('hex')));
    stream.on('error', reject);
  });
}

// Compress image after upload (save storage)
async function compressImage(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  if (!['.jpg', '.jpeg', '.png', '.webp'].includes(ext)) return filePath;
  
  try {
    const compressed = filePath.replace(ext, '_c' + ext);
    await sharp(filePath)
      .resize(1200, 1200, { fit: 'inside', withoutEnlargement: true })
      .jpeg({ quality: 80 })
      .toFile(compressed);
    fs.unlinkSync(filePath);
    fs.renameSync(compressed, filePath);
  } catch (e) {
    console.error('Image compression error:', e.message);
  }
  return filePath;
}

// Middleware to process uploaded file
async function processUpload(req, res, next) {
  if (!req.file) return next();
  try {
    await compressImage(req.file.path);
    const hash = await getFileHash(req.file.path);
    req.file.hash = hash;
    // Make URL relative for storage
    req.file.url = `/uploads/${path.relative(UPLOADS_DIR, req.file.path).replace(/\\/g, '/')}`;
    next();
  } catch (e) {
    next(e);
  }
}

module.exports = { upload, processUpload, getFileHash, UPLOADS_DIR };
