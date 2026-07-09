import fs from "fs";
import path from "path";
import { Readable } from "stream";
import Product from "../models/Product.js";
import cloudinary from "../config/cloudinary.js";

const MAX_IMAGES = 4;

const deleteImageFile = (imagePath) => {
  if (!imagePath || imagePath.startsWith("http")) return; // Cloudinary снимки не се трият автоматично тук
  const filePath = path.join(process.cwd(), imagePath.replace(/^\//, ""));
  fs.unlink(filePath, () => {}); // best-effort, за стари локални снимки (преди Cloudinary)
};

const uploadBufferToCloudinary = (buffer) => {
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      { folder: "pawandco/products" },
      (err, result) => (err ? reject(err) : resolve(result))
    );
    Readable.from(buffer).pipe(uploadStream);
  });
};

export const getProducts = async (req, res) => {
  try {
    const products = await Product.find();
    res.json(products);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

export const getProductById = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ message: "Продуктът не е намерен" });
    res.json(product);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

export const createProduct = async (req, res) => {
  try {
    const { name, description, category } = req.body;
    const priceBGN = parseFloat(req.body.priceBGN);
    const files = req.files || [];

    const uploaded = await Promise.all(files.map(f => uploadBufferToCloudinary(f.buffer)));
    const images = uploaded.map(r => r.secure_url);

    const product = new Product({
      name,
      description,
      category,
      priceBGN,
      images,
      image: images[0] || null
    });
    await product.save();
    res.status(201).json(product);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

export const updateProduct = async (req, res) => {
  try {
    const current = await Product.findById(req.params.id);
    if (!current) return res.status(404).json({ message: "Продуктът не е намерен" });

    // Съществуващите снимки, които администраторът е избрал да запази
    let kept = current.images && current.images.length
      ? current.images
      : (current.image ? [current.image] : []);

    if (req.body.existingImages !== undefined) {
      try {
        const keptSet = new Set(JSON.parse(req.body.existingImages));
        const removed = kept.filter(img => !keptSet.has(img));
        removed.forEach(deleteImageFile);
        kept = kept.filter(img => keptSet.has(img));
      } catch {
        // невалиден JSON – пазим текущите снимки без промяна
      }
    }

    const newFiles = req.files || [];

    if (kept.length + newFiles.length > MAX_IMAGES) {
      return res.status(400).json({
        message: `❌ Може да имате максимум ${MAX_IMAGES} снимки. Премахнете съществуващи снимки, преди да добавите нови.`
      });
    }

    const uploaded = await Promise.all(newFiles.map(f => uploadBufferToCloudinary(f.buffer)));
    const newImages = uploaded.map(r => r.secure_url);

    const images = [...kept, ...newImages];

    const updatedData = {
      ...(req.body.name !== undefined && { name: req.body.name }),
      ...(req.body.description !== undefined && { description: req.body.description }),
      ...(req.body.category !== undefined && { category: req.body.category }),
      ...(req.body.priceBGN !== undefined && { priceBGN: parseFloat(req.body.priceBGN) }),
      images,
      image: images[0] || null
    };

    const updated = await Product.findByIdAndUpdate(req.params.id, updatedData, { new: true, runValidators: true });
    res.json(updated);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

export const deleteProduct = async (req, res) => {
  try {
    const deleted = await Product.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: "Продуктът не е намерен" });

    const imgs = deleted.images && deleted.images.length
      ? deleted.images
      : (deleted.image ? [deleted.image] : []);
    imgs.forEach(deleteImageFile);

    res.json({ message: "Продуктът е изтрит успешно" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
