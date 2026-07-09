import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import path from "path";
import connectDB from "./config/db.js";
import { startCleanupJob } from "./cleanupJob.js"; 
import { fileURLToPath } from "url";
import { dirname, join } from "path";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

import product from "./routes/products.js";
import orderRoutes from "./routes/orderRoutes.js";
import bookingRoutes from "./routes/bookingRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";
import Product from "./models/Product.js";

dotenv.config();
connectDB();

//();

const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(
  cors({
    origin: "*",
    methods: ["GET", "POST", "PUT", "DELETE", "PATCH"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

app.use("/uploads", express.static(path.join(process.cwd(), "uploads")));

app.use(express.static(path.join(__dirname, "..", "frontend")));

app.use("/api/products", product);
app.use("/api/orders", orderRoutes);
app.use("/api/bookings", bookingRoutes);
app.use("/api/admin", adminRoutes);

app.get("/", (req, res) => {
  res.sendFile(join(__dirname, "..", "frontend", "html", "index.html"));
});
app.get("/index.html", (req, res) => {
  res.sendFile(join(__dirname, "..", "frontend", "html", "index.html"));
});
app.get("/booking.html", (req, res) => {
  res.sendFile(path.join(__dirname, "..", "frontend/html/booking.html"));
});

app.get("/products.html", (req, res) => {
  res.sendFile(path.join(__dirname, "..", "frontend/html/products.html"));
});

app.get("/product.html", (req, res) => {
  res.sendFile(path.join(__dirname, "..", "frontend/html/product.html"));
});

app.get("/admin.html", (req, res) => {
  res.sendFile(path.join(__dirname, "..", "frontend/html/admin.html"));
});

app.get('/robots.txt', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'frontend', 'robots.txt'));
});

// Динамичен sitemap - включва и отделните страници на продуктите,
// които не могат да се изброят в статичен XML файл, защото се менят
app.get('/sitemap.xml', async (req, res) => {
  const baseUrl = "https://pawandco.onrender.com";
  const toDateStamp = (date) => (date ? new Date(date).toISOString().split("T")[0] : undefined);

  const urls = [
    { loc: `${baseUrl}/`, changefreq: "weekly", priority: "1.0" },
    { loc: `${baseUrl}/booking.html`, changefreq: "weekly", priority: "0.8" },
    { loc: `${baseUrl}/products.html`, changefreq: "weekly", priority: "0.7" },
  ];

  try {
    const products = await Product.find().select("_id updatedAt createdAt");
    products.forEach((p) => {
      urls.push({
        loc: `${baseUrl}/product.html?id=${p._id}`,
        lastmod: toDateStamp(p.updatedAt || p.createdAt),
        changefreq: "weekly",
        priority: "0.6",
      });
    });
  } catch (err) {
    console.error("⚠️ Грешка при генериране на sitemap:", err.message);
  }

  const urlEntries = urls
    .map(
      (u) => `  <url>
    <loc>${u.loc}</loc>
${u.lastmod ? `    <lastmod>${u.lastmod}</lastmod>\n` : ""}    <changefreq>${u.changefreq}</changefreq>
    <priority>${u.priority}</priority>
  </url>`
    )
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urlEntries}
</urlset>`;

  res.set("Content-Type", "application/xml");
  res.send(xml);
});



app.use((req, res, next) => {
  if (req.path.startsWith("/api/")) return next(); 
  res.status(404).send("Page not found");
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`✅ Server running on http://localhost:${PORT}`);
});
