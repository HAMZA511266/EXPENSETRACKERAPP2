const fs = require('fs');
const path = require('path');
const multer = require('multer');

// backend/uploads/avatars — created on first require if it doesn't exist yet,
// so a fresh clone of this project doesn't need a manual mkdir step.
const AVATARS_DIR = path.join(__dirname, '..', '..', 'uploads', 'avatars');
fs.mkdirSync(AVATARS_DIR, {recursive: true});

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, AVATARS_DIR),
  filename: (req, file, cb) => {
    // req.user is attached by the protect middleware, which always runs
    // before this on the avatar route — one file per user, so re-uploading
    // just overwrites the old one instead of piling up orphaned files.
    const ext = path.extname(file.originalname) || '.jpg';
    cb(null, `${req.user._id}${ext}`);
  },
});

function imageFileFilter(req, file, cb) {
  if (!file.mimetype.startsWith('image/')) {
    return cb(new Error('Only image files are allowed'));
  }
  cb(null, true);
}

const uploadAvatar = multer({
  storage,
  fileFilter: imageFileFilter,
  limits: {fileSize: 5 * 1024 * 1024}, // 5MB — plenty for a profile picture
});

module.exports = {uploadAvatar, AVATARS_DIR};
