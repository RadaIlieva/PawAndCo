import express from 'express';
import multer from 'multer';
import { getProducts, getProductById, createProduct, updateProduct, deleteProduct } from '../controllers/ProductsController.js';

const router = express.Router();

const MAX_IMAGES = 4;

const fileFilter = (req, file, cb) => {
  if (file.mimetype === 'image/png' || file.mimetype === 'image/jpeg') {
    cb(null, true);
  } else {
    cb(new Error('Само PNG и JPEG са позволени'), false);
  }
};

// Файловете се пазят временно в паметта - контролерът ги качва в Cloudinary
// (multer-storage-cloudinary не поддържа Multer v2, затова не се използва)
const upload = multer({ storage: multer.memoryStorage(), fileFilter, limits: { files: MAX_IMAGES } });

// Вземане на продукти
router.get('/', getProducts);

// Вземане на един продукт (за страницата с детайли)
router.get('/:id', getProductById);

// Добавяне на продукт с до 4 изображения
router.post('/', upload.array('images', MAX_IMAGES), createProduct);

// Редакция на продукт
router.put('/:id', upload.array('images', MAX_IMAGES), updateProduct);

// Изтриване на продукт
router.delete('/:id', deleteProduct);

// Обработка на грешки от Multer (напр. твърде много файлове, грешен формат)
router.use((err, req, res, next) => {
  if (err) {
    return res.status(400).json({ message: err.message });
  }
  next();
});

export default router;
