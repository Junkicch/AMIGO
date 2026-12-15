import multer from 'multer';
import crypto from 'crypto';
import { put } from '@vercel/blob';

const EXT_BY_MIME = {
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/png': '.png',
  'image/gif': '.gif',
  'image/webp': '.webp',
};

// Storage engine do Multer que envia o arquivo direto para o Vercel Blob.
// req.file.filename passa a ser a URL pública do Blob.
const blobStorage = {
  _handleFile(req, file, cb) {
    const ext = EXT_BY_MIME[file.mimetype] || '.jpg';
    const key = `amigo/${Date.now()}-${crypto.randomUUID()}${ext}`;
    const chunks = [];

    file.stream.on('data', (chunk) => chunks.push(chunk));
    file.stream.on('error', cb);
    file.stream.on('end', async () => {
      try {
        const buffer = Buffer.concat(chunks);
        const blob = await put(key, buffer, {
          access: 'public',
          contentType: file.mimetype,
          addRandomSuffix: false,
        });

        cb(null, {
          filename: blob.url,
          originalname: file.originalname,
          mimetype: file.mimetype,
          size: buffer.length,
          pathname: blob.pathname,
          url: blob.url,
        });
      } catch (error) {
        cb(error);
      }
    });
  },

  _removeFile(req, file, cb) {
    // Não remove automaticamente: o Blob é o armazenamento persistente.
    cb(null);
  },
};

const fileFilter = (req, file, cb) => {
  const allowedTypes = /jpeg|jpg|png|gif|webp/;
  const extname = allowedTypes.test(file.originalname.split('.').pop()?.toLowerCase() || '');
  const mimetype = allowedTypes.test(file.mimetype);

  if (extname && mimetype) {
    cb(null, true);
  } else {
    cb(new Error('Apenas imagens são permitidas (jpeg, jpg, png, gif, webp)'));
  }
};

const upload = multer({
  storage: blobStorage,
  fileFilter,
  // 4 MB: limite de body das Vercel Functions (5 MB do antigo disk storage
  // não é seguro em serverless).
  limits: { fileSize: 4 * 1024 * 1024 },
});

export default upload;
