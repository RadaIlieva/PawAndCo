let products = [];
let existingImages = []; // снимките, които остават активни за продукта в редакция

const MAX_IMAGES = 4;

const list = document.getElementById("adminProducts");
const form = document.getElementById("productForm");

const nameInput = document.getElementById("name");
const descriptionInput = document.getElementById("description");
const categoryInput = document.getElementById("category");
const priceInput = document.getElementById("price");
const imagesInput = document.getElementById("images");
const editIdInput = document.getElementById("editId");
const eurPrice = document.getElementById("eurPrice");
const existingImagesContainer = document.getElementById("existingImages");

const API_BASE_URL = window.location.origin;

function getPrimaryImage(p) {
  return (p.images && p.images.length) ? p.images[0] : (p.image || "");
}

function getImageCount(p) {
  return p.images && p.images.length ? p.images.length : (p.image ? 1 : 0);
}

// Новите снимки идват като пълен Cloudinary URL, старите - като локален
// относителен път (/uploads/...), който трябва да се допълни с API_BASE_URL
function resolveImageUrl(path) {
  if (!path) return "";
  return path.startsWith("http") ? path : `${API_BASE_URL}${path}`;
}

// ---------- LOAD ----------
window.loadProducts = async function () {
  const res = await fetch(`${API_BASE_URL}/api/products`);
  products = await res.json();
  renderProducts();
};

// ---------- RENDER (АДМИН СПИСЪК) ----------
function renderProducts() {
  list.innerHTML = "";

  products.forEach(p => {
    const eur = (p.priceBGN / 1.96).toFixed(2);
    const primaryImage = getPrimaryImage(p);
    const extraCount = getImageCount(p) - 1;

    const card = document.createElement("div");
    card.classList.add("product-card");

    card.innerHTML = `
      <img src="${resolveImageUrl(primaryImage)}" alt="${p.name}">
      <h3>${p.name}</h3>
      <p>${p.description}</p>
      <p class="price">${eur} € (${p.priceBGN} лв)</p>
      ${extraCount > 0 ? `<p class="image-count">+${extraCount} още снимки</p>` : ""}

      <div class="btn-group">
        <button onclick="editProduct('${p._id}')">✏️</button>
        <button class="delete-btn" onclick="deleteProduct('${p._id}')">🗑️</button>
      </div>
    `;

    list.appendChild(card);
  });
}

// ---------- ПРЕГЛЕД НА СЪЩЕСТВУВАЩИТЕ СНИМКИ (ПРИ РЕДАКЦИЯ) ----------
function renderExistingImages() {
  if (!existingImagesContainer) return;

  existingImagesContainer.innerHTML = existingImages
    .map((url, i) => `
      <div class="existing-image">
        <img src="${resolveImageUrl(url)}" alt="снимка ${i + 1}">
        <button type="button" class="remove-existing-image" data-index="${i}" title="Премахни снимката">✖</button>
      </div>
    `)
    .join("");

  existingImagesContainer.querySelectorAll(".remove-existing-image").forEach(btn => {
    btn.addEventListener("click", () => {
      existingImages.splice(Number(btn.dataset.index), 1);
      renderExistingImages();
    });
  });
}

// ---------- CREATE / UPDATE ----------
form.addEventListener("submit", async (e) => {
  e.preventDefault();

  const priceBGN = (parseFloat(priceInput.value) * 1.96).toFixed(2);
  const newFiles = Array.from(imagesInput.files);
  const id = editIdInput.value;

  if (existingImages.length + newFiles.length === 0) {
    alert("⚠️ Моля, качете поне 1 снимка.");
    return;
  }

  if (existingImages.length + newFiles.length > MAX_IMAGES) {
    alert(`⚠️ Може да имате максимум ${MAX_IMAGES} снимки общо. Премахнете съществуващи снимки или изберете по-малко нови.`);
    return;
  }

  const formData = new FormData();
  formData.append("name", nameInput.value);
  formData.append("description", descriptionInput.value);
  formData.append("category", categoryInput.value);
  formData.append("priceBGN", priceBGN);
  formData.append("existingImages", JSON.stringify(existingImages));
  newFiles.forEach(file => formData.append("images", file));

  const url = id ? `/api/products/${id}` : `/api/products`;
  const method = id ? "PUT" : "POST";

  const res = await fetch(url, { method, body: formData });

  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    alert(data.message || "⚠️ Грешка при запис на продукта.");
    return;
  }

  form.reset();
  editIdInput.value = "";
  existingImages = [];
  renderExistingImages();
  eurPrice.textContent = "";

  loadProducts();
});

// ---------- EDIT ----------
window.editProduct = function (id) {
  const p = products.find(x => x._id === id);

  nameInput.value = p.name;
  descriptionInput.value = p.description;
  categoryInput.value = p.category;
  priceInput.value = (p.priceBGN / 1.96).toFixed(2);
  eurPrice.textContent = `≈ ${p.priceBGN} лв`;
  editIdInput.value = id;

  existingImages = p.images && p.images.length ? [...p.images] : (p.image ? [p.image] : []);
  renderExistingImages();
  imagesInput.value = "";

  window.scrollTo({ top: 0, behavior: "smooth" });
};

// ---------- DELETE ----------
window.deleteProduct = async function (id) {
  if (!confirm("Сигурен ли си?")) return;

  await fetch(`/api/products/${id}`, { method: "DELETE" });
  loadProducts();
};

// ---------- PRICE ----------
priceInput.addEventListener("input", () => {
  const val = parseFloat(priceInput.value);
  eurPrice.textContent = isNaN(val) ? "" : `≈ ${(val * 1.96).toFixed(2)} лв`;
});
