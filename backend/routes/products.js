import express from 'express';
import multer from 'multer';
import path from 'path';
import { getProducts, getProductById, createProduct, updateProduct, deleteProduct } from '../controllers/ProductsController.js';

const router = express.Router();

const MAX_IMAGES = 4;

// Настройка на Multer за качване на файлове
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, './uploads'); // папка за изображения
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    // Date.now() сам по себе си не е достатъчен, защото при качване на
    // няколко снимки в една заявка може да съвпадне за повече от 1 файл
    const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, unique + ext);
  }
});

const fileFilter = (req, file, cb) => {
  if (file.mimetype === 'image/png' || file.mimetype === 'image/jpeg') {
    cb(null, true);
  } else {
    cb(new Error('Само PNG и JPEG са позволени'), false);
  }
};

const upload = multer({ storage, fileFilter, limits: { files: MAX_IMAGES } });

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
