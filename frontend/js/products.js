const productList = document.getElementById("productList");
const buttons = document.querySelectorAll(".category-btn");
const API_BASE_URL = window.location.origin;

function getPrimaryImage(p) {
  return (p.images && p.images.length) ? p.images[0] : (p.image || "");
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

async function fetchProducts() {
  try {
    const res = await fetch(`${API_BASE_URL}/api/products`);
    return await res.json();
  } catch (error) {
    console.error("Грешка при взимане на продукти:", error);
    return [];
  }
}

async function renderProducts(filter = "Всички") {
  const products = await fetchProducts();
  productList.innerHTML = "";

  const filtered =
    filter === "Всички" ? products : products.filter((p) => p.category === filter);

  filtered.forEach((p) => {
    const eur = (p.priceBGN / 1.96).toFixed(2);
    const images = getImages(p);
    let currentIndex = 0;

    const card = document.createElement("div");
    card.classList.add("product-card");
    card.innerHTML = `
      <a href="product.html?id=${p._id}" class="card-cover-link" aria-label="${p.name}"></a>
      <div class="card-image-wrapper">
        <img class="card-image" src="${resolveImageUrl(images[0] || "")}" alt="${p.name}">
        ${images.length > 1 ? `
          <button type="button" class="card-arrow prev">❮</button>
          <button type="button" class="card-arrow next">❯</button>
          <div class="card-dots">
            ${images.map((_, i) => `<span class="dot ${i === 0 ? "active" : ""}"></span>`).join("")}
          </div>
        ` : ""}
      </div>
      <h3>${p.name}</h3>
      <p>${p.description}</p>
      <p class="price">${eur} € (${p.priceBGN} лв)</p>
      <button class="buy-btn">Добави в количката</button>
    `;

    // Целият кард е реален <a> линк (card-cover-link) - за да могат Google
    // и потребителите (десен клик/нов таб) да отварят продукта нормално.
    // Стрелките и бутона стоят над него с по-висок z-index, за да си остават кликаеми.
    if (images.length > 1) {
      const cardImage = card.querySelector(".card-image");
      const dots = card.querySelectorAll(".dot");

      const showImage = (index) => {
        currentIndex = (index + images.length) % images.length;
        cardImage.src = `${resolveImageUrl(images[currentIndex])}`;
        dots.forEach((d, i) => d.classList.toggle("active", i === currentIndex));
      };

      card.querySelector(".prev").addEventListener("click", () => showImage(currentIndex - 1));
      card.querySelector(".next").addEventListener("click", () => showImage(currentIndex + 1));
    }

    card.querySelector(".buy-btn").addEventListener("click", () => {
      addToCart(p);
      showCartMessage(`${p.name} е добавен в количката 🛒`);
    });

    productList.appendChild(card);
  });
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

function openCart() {
  productList.innerHTML = "";
  const cart = getCart();
  const cartBox = document.createElement("div");
  cartBox.classList.add("cart-box");

  const totalBGN = cart.reduce((sum, p) => sum + p.priceBGN * p.quantity, 0);
  const totalEUR = (totalBGN / 1.96).toFixed(2);

  cartBox.innerHTML = `
    <h2>🛒 Моята количка</h2>
    ${
      cart.length === 0
        ? "<p>Количката е празна.</p>"
        : `
      <ul class="cart-items">
        ${cart
          .map((p) => {
            const itemEur = (p.priceBGN / 1.96).toFixed(2);
            return `
          <li>
            <img src="${resolveImageUrl(getPrimaryImage(p))}" alt="${p.name}">
            <div>
              <strong>${p.name}</strong><br>
              ${itemEur} € (${p.priceBGN} лв) × ${p.quantity}
            </div>
            <button class="remove-item" data-id="${p._id}">✖</button>
          </li>`;
          })
          .join("")}
      </ul>
      <p class="cart-total"><strong>Общо:</strong> ${totalEUR} € (${totalBGN.toFixed(2)} лв)</p>
      <button id="orderBtn" class="primary-btn">Поръчай</button>
    `
    }
    <button id="backToProducts" class="secondary-btn">⬅ Обратно</button>
  `;

  productList.appendChild(cartBox);

  document.querySelectorAll(".remove-item").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      removeFromCart(e.target.dataset.id);
      openCart();
    });
  });

  document.getElementById("backToProducts").addEventListener("click", () => renderProducts());
  const orderBtn = document.getElementById("orderBtn");
  if (orderBtn) orderBtn.addEventListener("click", openOrderForm);
}

function openOrderForm() {
  productList.innerHTML = `
    <div class="order-form fade-in">
      <h2>Данни за доставка</h2>
      <input type="text" id="customerName" placeholder="Име и фамилия" required>
      <input type="tel" id="customerPhone" placeholder="Телефон" required>
      <input type="email" id="customerEmail" placeholder="Имейл" required>
      <div class="delivery-container">
        <p>Изберете начин на доставка:</p>
        <div class="delivery-options">
          <label><input type="radio" name="deliveryType" value="home" checked> До адрес на дома</label>
          <label><input type="radio" name="deliveryType" value="econt"> До офис на Еконт</label>
          <label><input type="radio" name="deliveryType" value="speedy"> До офис на Спиди</label>
        </div>
      </div>
      <div id="addressContainer">
        <input type="text" id="customerAddress" placeholder="Въведете адрес или офис">
      </div>
      <div class="note-container">
        <textarea id="customerNote" placeholder="Бележка към поръчката"></textarea>
      </div>
      <div class="form-buttons">
        <button id="submitOrder" class="primary-btn">Изпрати поръчката</button>
        <button id="cancelOrder" class="secondary-btn">Откажи</button>
      </div>
    </div>
  `;

  const deliveryRadios = document.querySelectorAll('input[name="deliveryType"]');
  const addressInput = document.getElementById("customerAddress");

  deliveryRadios.forEach((radio) => {
    radio.addEventListener("change", () => {
      if (radio.value === "home") addressInput.placeholder = "Въведете адрес за доставка";
      else addressInput.placeholder = `Въведете офис на ${radio.value === "econt" ? "Еконт" : "Спиди"}`;
    });
  });

  document.getElementById("cancelOrder").addEventListener("click", openCart);
  document.getElementById("submitOrder").addEventListener("click", submitOrder);
}

async function submitOrder() {
  const name = document.getElementById("customerName").value.trim();
  const address = document.getElementById("customerAddress").value.trim();
  const phone = document.getElementById("customerPhone").value.trim();
  const email = document.getElementById("customerEmail").value.trim();
  const note = document.getElementById("customerNote").value.trim();

  if (!name || !address || !phone || !email) {
    alert("Моля, попълнете всички полета!");
    return;
  }

  const cart = getCart();
  const totalBGN = cart.reduce((sum, p) => sum + p.priceBGN * p.quantity, 0);

  const order = {
    customerName: name,
    customerAddress: address,
    customerPhone: phone,
    customerEmail: email,
    note,
    products: cart.map((p) => ({
      name: p.name,
      priceBGN: p.priceBGN,
      quantity: p.quantity,
      image: getPrimaryImage(p),
    })),
    totalPrice: totalBGN,
  };

  try {
    const res = await fetch(`${API_BASE_URL}/api/orders`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(order),
    });
    if (!res.ok) throw new Error("Грешка при изпращане");
    alert("✅ Поръчката е изпратена успешно!");
    clearCart();
    renderProducts();
  } catch (err) {
    alert("❌ Неуспешно изпращане!");
  }
}

buttons.forEach((btn) => {
  btn.addEventListener("click", () => {
    buttons.forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    renderProducts(btn.dataset.cat);
  });
});

window.addEventListener("DOMContentLoaded", () => {
  const cartIcon = document.getElementById("cartIcon");
  if (cartIcon) cartIcon.addEventListener("click", openCart);
  updateCartIcon();

  const params = new URLSearchParams(window.location.search);
  if (params.get("openCart") === "1") openCart();
  else renderProducts();
});
