const API_BASE_URL = window.location.origin;
const productDetail = document.getElementById("productDetail");

function getProductId() {
  return new URLSearchParams(window.location.search).get("id");
}

function getImages(p) {
  if (p.images && p.images.length) return p.images;
  return p.image ? [p.image] : [];
}

// Новите снимки идват като пълен Cloudinary URL, старите - като локален
// относителен път (/uploads/...), който трябва да се допълни с API_BASE_URL
function resolveImageUrl(path) {
  if (!path) return "";
  return path.startsWith("http") ? path : `${API_BASE_URL}${path}`;
}

function showCartMessage(message) {
  const msg = document.createElement("div");
  msg.textContent = message;
  msg.classList.add("cart-popup");
  document.body.appendChild(msg);

  setTimeout(() => msg.classList.add("visible"), 100);
  setTimeout(() => {
    msg.classList.remove("visible");
    setTimeout(() => msg.remove(), 500);
  }, 2000);
}

async function loadProduct() {
  const id = getProductId();
  if (!id) {
    productDetail.innerHTML = `<p>Продуктът не е намерен. <a href="products.html">Обратно към продуктите</a></p>`;
    return;
  }

  try {
    const res = await fetch(`${API_BASE_URL}/api/products/${id}`);
    if (!res.ok) throw new Error("not found");
    const product = await res.json();
    renderProduct(product);
  } catch (err) {
    productDetail.innerHTML = `<p>Продуктът не е намерен. <a href="products.html">Обратно към продуктите</a></p>`;
  }
}

function renderProduct(product) {
  document.title = `${product.name} - Paw&Co`;

  const images = getImages(product);
  const eur = (product.priceBGN / 1.96).toFixed(2);

  productDetail.innerHTML = `
    <div class="product-gallery">
      <div class="main-image-wrapper">
        <img id="mainImage" class="main-image" src="${resolveImageUrl(images[0] || "")}" alt="${product.name}">
        ${images.length > 1 ? `
          <button type="button" class="gallery-arrow prev">❮</button>
          <button type="button" class="gallery-arrow next">❯</button>
        ` : ""}
      </div>
      ${images.length > 1 ? `
        <div class="thumbnail-row">
          ${images.map((img, i) => `
            <img src="${resolveImageUrl(img)}" alt="${product.name} ${i + 1}" class="thumbnail ${i === 0 ? "active" : ""}" data-src="${resolveImageUrl(img)}">
          `).join("")}
        </div>
      ` : ""}
    </div>

    <div class="product-info">
      <span class="category-badge">${product.category || ""}</span>
      <h2>${product.name}</h2>
      <p class="product-description">${product.description || ""}</p>
      <p class="price">${eur} € (${product.priceBGN} лв)</p>

      <div class="quantity-row">
        <label for="quantity">Количество:</label>
        <div class="quantity-control">
          <button type="button" id="decreaseQty">−</button>
          <input type="number" id="quantity" value="1" min="1">
          <button type="button" id="increaseQty">+</button>
        </div>
      </div>

      <button id="addToCartBtn" class="primary-btn add-to-cart-btn">Добави в количката 🛒</button>
    </div>
  `;

  let currentImageIndex = 0;
  const mainImage = document.getElementById("mainImage");
  const thumbnails = document.querySelectorAll(".thumbnail");

  const showImage = (index) => {
    currentImageIndex = (index + images.length) % images.length;
    mainImage.src = `${resolveImageUrl(images[currentImageIndex])}`;
    thumbnails.forEach((t, i) => t.classList.toggle("active", i === currentImageIndex));
  };

  thumbnails.forEach((thumb, i) => {
    thumb.addEventListener("click", () => showImage(i));
  });

  if (images.length > 1) {
    document.querySelector(".gallery-arrow.prev").addEventListener("click", () => showImage(currentImageIndex - 1));
    document.querySelector(".gallery-arrow.next").addEventListener("click", () => showImage(currentImageIndex + 1));
  }

  const qtyInput = document.getElementById("quantity");
  document.getElementById("decreaseQty").addEventListener("click", () => {
    qtyInput.value = Math.max(1, parseInt(qtyInput.value || "1") - 1);
  });
  document.getElementById("increaseQty").addEventListener("click", () => {
    qtyInput.value = parseInt(qtyInput.value || "1") + 1;
  });

  document.getElementById("addToCartBtn").addEventListener("click", () => {
    const quantity = Math.max(1, parseInt(qtyInput.value || "1"));
    addToCart(product, quantity);
    showCartMessage(`${product.name} е добавен в количката 🛒`);
  });
}

document.addEventListener("DOMContentLoaded", () => {
  const cartIcon = document.getElementById("cartIcon");
  if (cartIcon) cartIcon.addEventListener("click", () => {
    window.location.href = "products.html?openCart=1";
  });
  updateCartIcon();
  loadProduct();
});
