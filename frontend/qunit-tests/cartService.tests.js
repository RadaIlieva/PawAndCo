// QUnit тестове за frontend/js/services/cartService.js
// Изпълнение: отвори frontend/qunit-tests/index.html в браузър.

QUnit.module("cartService", (hooks) => {
  hooks.beforeEach(() => localStorage.clear());
  hooks.afterEach(() => localStorage.clear());

  QUnit.test("getCart връща празен масив, когато localStorage е празно", (assert) => {
    assert.deepEqual(getCart(), []);
  });

  QUnit.test("getCart връща [] при невалиден JSON в localStorage (graceful degradation)", (assert) => {
    localStorage.setItem("pawco_cart", "{невалиден json");
    assert.deepEqual(getCart(), []);
  });

  QUnit.test("addToCart добавя нов продукт с подразбираща се количество 1", (assert) => {
    const cart = addToCart({ _id: "p1", name: "Нашийник", priceBGN: 20 });
    assert.equal(cart.length, 1);
    assert.equal(cart[0].quantity, 1);
    assert.equal(cart[0]._id, "p1");
  });

  QUnit.test("addToCart приема изрично зададена количество", (assert) => {
    const cart = addToCart({ _id: "p1", name: "Нашийник" }, 3);
    assert.equal(cart[0].quantity, 3);
  });

  QUnit.test("addToCart увеличава количеството при вече съществуващ продукт, вместо да дублира запис", (assert) => {
    addToCart({ _id: "p1", name: "Нашийник" }, 1);
    const cart = addToCart({ _id: "p1", name: "Нашийник" }, 2);
    assert.equal(cart.length, 1, "трябва да има само 1 запис за продукта");
    assert.equal(cart[0].quantity, 3, "количествата се сумират");
  });

  QUnit.test("addToCart пази резултата в localStorage между извикванията", (assert) => {
    addToCart({ _id: "p1", name: "Нашийник" });
    assert.deepEqual(getCart().map((p) => p._id), ["p1"]);
  });

  QUnit.test("removeFromCart премахва само продукта с подадения id", (assert) => {
    addToCart({ _id: "p1", name: "A" });
    addToCart({ _id: "p2", name: "B" });
    const cart = removeFromCart("p1");
    assert.equal(cart.length, 1);
    assert.equal(cart[0]._id, "p2");
  });

  QUnit.test("removeFromCart с несъществуващ id не променя количката", (assert) => {
    addToCart({ _id: "p1", name: "A" });
    const cart = removeFromCart("не-съществува");
    assert.equal(cart.length, 1);
  });

  QUnit.test("clearCart изпразва количката напълно", (assert) => {
    addToCart({ _id: "p1", name: "A" });
    addToCart({ _id: "p2", name: "B" });
    clearCart();
    assert.deepEqual(getCart(), []);
  });

  QUnit.test("getCartCount връща сумата от количествата на всички продукти", (assert) => {
    addToCart({ _id: "p1", name: "A" }, 2);
    addToCart({ _id: "p2", name: "B" }, 3);
    assert.equal(getCartCount(), 5);
  });

  QUnit.test("getCartCount връща 0 за празна количка", (assert) => {
    assert.equal(getCartCount(), 0);
  });

  QUnit.test("updateCartIcon обновява текста на #cartCount, ако елементът съществува", (assert) => {
    const span = document.createElement("span");
    span.id = "cartCount";
    document.getElementById("qunit-fixture").appendChild(span);

    addToCart({ _id: "p1", name: "A" }, 4);

    assert.equal(document.getElementById("cartCount").textContent, "4");
  });

  QUnit.test("addToCart/updateCartIcon не хвърлят грешка, ако #cartCount липсва в DOM", (assert) => {
    assert.equal(document.getElementById("cartCount"), null, "предусловие: елементът не съществува в тестовия fixture");
    addToCart({ _id: "p1", name: "A" });
    assert.ok(true, "извикването завърши без хвърлено изключение");
  });
});
