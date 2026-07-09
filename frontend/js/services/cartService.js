// Споделена логика за количката – пази се в localStorage, за да оцелява
// между отделните страници (products.html, product.html и т.н.)
const CART_STORAGE_KEY = "pawco_cart";

function getCart() {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveCart(cart) {
  localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
}

function addToCart(product, quantity = 1) {
  const cart = getCart();
  const existing = cart.find((p) => p._id === product._id);
  if (existing) existing.quantity += quantity;
  else cart.push({ ...product, quantity });
  saveCart(cart);
  updateCartIcon();
  return cart;
}

function removeFromCart(id) {
  const cart = getCart().filter((p) => p._id !== id);
  saveCart(cart);
  updateCartIcon();
  return cart;
}

function clearCart() {
  saveCart([]);
  updateCartIcon();
}

function getCartCount() {
  return getCart().reduce((sum, p) => sum + p.quantity, 0);
}

function updateCartIcon() {
  const el = document.getElementById("cartCount");
  if (el) el.textContent = getCartCount();
}

window.getCart = getCart;
window.saveCart = saveCart;
window.addToCart = addToCart;
window.removeFromCart = removeFromCart;
window.clearCart = clearCart;
window.getCartCount = getCartCount;
window.updateCartIcon = updateCartIcon;
