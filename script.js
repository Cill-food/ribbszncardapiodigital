const $ = (s) => document.querySelector(s);
const $$ = (s) => Array.from(document.querySelectorAll(s));

const catalogRoot = $("#catalog");
const categoriesRoot = $("#categories");
const searchInput = $("#search-input");

const cartToggle = $("#cart-toggle");
const cartPanel = $("#cart-panel");
const closeCartBtn = $("#close-cart");
const blurOverlay = $("#blur-overlay");
const cartItemsEl = $("#cart-items");
const cartSubtotalEl = $("#cart-subtotal");
const cartTotalEl = $("#cart-total");
const cartQtyEl = $(".cart-qty");
const clearCartBtn = $("#clear-cart");
const openCheckoutBtn = $("#open-checkout");

const confirmClearModal = $("#confirm-clear-modal");
const cancelClearBtn = $("#cancel-clear");
const confirmClearBtn = $("#confirm-clear");

const checkoutModal = $("#checkout-modal");
const closeCheckoutBtn = $("#close-checkout");
const confirmSendBtn = $("#confirm-send");
const checkoutName = $("#checkout-name");
const checkoutAddress = $("#checkout-address");
const resumoContainer = $("#resumo-container");

const orderTypeModal = $("#order-type-modal");
const orderButtons = $$(".order-btn");
const continueCheckoutBtn = $("#continue-checkout");
const pickupMsg = $("#pickup-msg");

/* === Modal de ingredientes === */
let ingredientsModal = null;
let currentItem = null;

const LS_CART = "cart";
let cart = JSON.parse(localStorage.getItem(LS_CART) || "[]");
let catalog = [];
let orderType = null;

/* ============ Helpers ============ */
function moneyBR(v) {
  return v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}
function saveCart() {
  localStorage.setItem(LS_CART, JSON.stringify(cart));
}
function showToast(msg) {
  $$(".toast").forEach((t) => t.remove());
  const t = document.createElement("div");
  t.className = "toast";
  t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => t.classList.add("show"), 80);
  setTimeout(() => {
    t.classList.remove("show");
    setTimeout(() => t.remove(), 300);
  }, 2000);
}

/* ============ Animação fly to cart ============ */
function flyToCart({
  button,
  cart,
  imageSelector,
  duration = 800,
  scale = 0.3,
}) {
  let img = button.closest(".item").querySelector(imageSelector);
  if (!img) return;

  let imgRect = img.getBoundingClientRect();
  let clone = img.cloneNode(true);
  clone.style.position = "fixed";
  clone.style.left = imgRect.left + "px";
  clone.style.top = imgRect.top + "px";
  clone.style.width = imgRect.width + "px";
  clone.style.height = imgRect.height + "px";
  clone.style.pointerEvents = "none";
  clone.style.transition = `all ${duration}ms cubic-bezier(.75,-0.5,0,1.75)`;
  clone.style.zIndex = 9999;
  document.body.appendChild(clone);

  let cartRect = cart.getBoundingClientRect();
  let destX = cartRect.left + cartRect.width / 2 - (imgRect.width * scale) / 2;
  let destY = cartRect.top + cartRect.height / 2 - (imgRect.height * scale) / 2;

  setTimeout(() => {
    clone.style.left = destX + "px";
    clone.style.top = destY + "px";
    clone.style.width = imgRect.width * scale + "px";
    clone.style.height = imgRect.height * scale + "px";
    clone.style.opacity = "0.6";
  }, 10);

  setTimeout(() => clone.remove(), duration + 30);
}

/* ============ Verificar se está aberto ============ */
function isOpen() {
  const nowStr = new Date().toLocaleString("en-US", {
    timeZone: "America/Recife",
  });
  const now = new Date(nowStr);
  const day = now.getDay(); // 0=Dom,1=Seg,2=Ter,3=Qua,4=Qui,5=Sex,6=Sab
  const hours = now.getHours();
  const minutes = now.getMinutes();
  const currentTime = hours * 60 + minutes;

  // terça-feira sempre fechada
  if (day === 2) return false;

  const openingHours = {
    0: { open: 18 * 60 + 0, close: 23 * 60 + 50 }, // Domingo: 18:00 – 23:50
    1: { open: 19 * 60 + 20, close: 23 * 60 + 59 }, // Segunda: 19:20 – 23:59
    3: { open: 19 * 60 + 20, close: 23 * 60 + 50 }, // Quarta: 19:20 – 23:50
    4: { open: 19 * 60 + 20, close: 23 * 60 + 50 }, // Quinta: 19:20 – 23:50
    5: { open: 19 * 60 + 20, close: 23 * 60 + 59 }, // Sexta: 19:20 – 23:59
    6: { open: 19 * 60 + 20, close: 23 * 60 + 59 }, // Sábado: 19:20 – 23:59
  };

  const daily = openingHours[day];
  if (!daily) return false;

  return currentTime >= daily.open && currentTime <= daily.close;
}

/* ============ Atualizar status da loja (visível no topo) ============ */
function updateStoreStatus() {
  const openLabel = document.querySelector("#open-label");
  if (!openLabel) return;

  const nowStr = new Date().toLocaleString("en-US", {
    timeZone: "America/Recife",
  });
  const now = new Date(nowStr);
  const day = now.getDay();
  const h = now.getHours();
  const m = now.getMinutes();
  const current = h * 60 + m;

  const openingHours = {
    0: { open: 18 * 60 + 0, close: 23 * 60 + 50 }, // Domingo
    1: { open: 19 * 60 + 20, close: 23 * 60 + 59 }, // Segunda
    2: null, // Terça
    3: { open: 19 * 60 + 20, close: 23 * 60 + 50 }, // Quarta
    4: { open: 19 * 60 + 20, close: 23 * 60 + 50 }, // Quinta
    5: { open: 19 * 60 + 20, close: 23 * 60 + 59 }, // Sexta
    6: { open: 19 * 60 + 20, close: 23 * 60 + 59 }, // Sábado
  };

  const daily = openingHours[day];
  if (!daily) {
    openLabel.textContent = "Fechado agora";
    openLabel.classList.remove("open");
    openLabel.classList.add("closed");
    removeCloseTimeLabel();
    return;
  }

  const isOpenNow = current >= daily.open && current <= daily.close;
  const closeHour = Math.floor(daily.close / 60);
  const closeMin = daily.close % 60;

  if (isOpenNow) {
    openLabel.textContent = "Aberto agora";
    openLabel.classList.add("open");
    openLabel.classList.remove("closed");
    updateCloseTimeLabel(
      `Fechamento previsto: ${String(closeHour).padStart(2, "0")}:${String(
        closeMin
      ).padStart(2, "0")}`
    );
  } else {
    openLabel.textContent = "Fechado agora";
    openLabel.classList.remove("open");
    openLabel.classList.add("closed");
    removeCloseTimeLabel();
  }
}

function updateCloseTimeLabel(text) {
  let closeTimeLabel = document.querySelector("#close-time-label");
  if (!closeTimeLabel) {
    closeTimeLabel = document.createElement("div");
    closeTimeLabel.id = "close-time-label";
    closeTimeLabel.style.fontSize = "0.8rem";
    closeTimeLabel.style.color = "#bbb";
    document.querySelector("#store-status").appendChild(closeTimeLabel);
  }
  closeTimeLabel.textContent = text;
}

function removeCloseTimeLabel() {
  const closeTimeLabel = document.querySelector("#close-time-label");
  if (closeTimeLabel) {
    closeTimeLabel.textContent = "";
  }
}

/* ============ Carregar cardápio (mostra mesmo se estiver fechado) ============ */
async function loadCatalog() {
  // Mostra aviso se estiver fechado
  if (!isOpen()) {
    const aviso = document.createElement("div");
    aviso.style.textAlign = "center";
    aviso.style.background = "#ff4d4d";
    aviso.style.color = "#fff";
    aviso.style.padding = "8px";
    aviso.style.borderRadius = "6px";
    aviso.style.margin = "10px auto";
    aviso.style.maxWidth = "90%";
    aviso.style.fontWeight = "600";
    aviso.textContent =
      "⚠️ Estamos fechados no momento, mas você pode visualizar o cardápio.";
    document.querySelector("#main-content").prepend(aviso);
  }

  try {
    const res = await fetch("cardapio.json");
    if (!res.ok) throw new Error("Cardápio não encontrado");
    const data = await res.json();

    const day = new Date().getDay();
    const promotions = await getPromotionsByDay(day);
    catalog = promotions.concat(data);

    const categorias = [
      ...new Set(
        catalog
          .filter((i) => i.category !== "Ingredientes Adicionais")
          .map((i) => i.category)
      ),
    ];

    renderCategories(categorias);
    renderCatalog(catalog.filter((i) => i.category === categorias[0]));
  } catch (err) {
    catalogRoot.innerHTML = `<p style="text-align:center;color:#ff6a6a;">Erro ao carregar cardápio: ${err.message}</p>`;
  }
}

async function getPromotionsByDay(day) {
  try {
    const res = await fetch("promocoespordia.json");
    const data = await res.json();
    return data[day] || [];
  } catch {
    return [];
  }
}

/* ============ Render categorias (COM CENTRALIZAÇÃO EM MOBILE) ============ */
function renderCategories(categorias) {
  categoriesRoot.innerHTML = categorias
    .map(
      (cat, idx) =>
        `<button class="category-pill ${
          idx === 0 ? "active" : ""
        }" data-cat="${cat}">${cat}</button>`
    )
    .join("");

  $$(".category-pill").forEach((pill) => {
    pill.onclick = () => {
      $$(".category-pill").forEach((p) => p.classList.remove("active"));
      pill.classList.add("active");

      const cat = pill.dataset.cat;
      renderCatalog(catalog.filter((i) => i.category === cat));

      const sectionId = `cat_${cat.toLowerCase().replace(/\s/g, "")}`;
      const section = document.getElementById(sectionId);
      if (section) {
        section.scrollIntoView({ behavior: "smooth", block: "start" });
      }

      /* ✅ CENTRALIZAR CATEGORIA NO MOBILE */
      categoriesRoot.scrollTo({
        left:
          pill.offsetLeft -
          categoriesRoot.clientWidth / 2 +
          pill.clientWidth / 2,
        behavior: "smooth",
      });
    };
  });
}

/* ============ Render catálogo ============ */
function renderCatalog(items) {
  catalogRoot.innerHTML = "";
  let lastCategory = "";
  items.forEach((item, i) => {
    if (item.category !== lastCategory) {
      const section = document.createElement("section");
      section.className = "catalog-section";
      section.id = `cat_${item.category.toLowerCase().replace(/\s/g, "")}`;
      section.innerHTML = `<h2>${item.category}</h2>`;
      catalogRoot.appendChild(section);
      lastCategory = item.category;
    }

    const section = $$(".catalog-section").pop();
    const div = document.createElement("div");
    div.className = "item";
    div.style.opacity = "0";
    div.style.transform = "translateY(10px)";
    div.innerHTML = `
      <img src="${item.image}" alt="${item.name}">
      <div class="item-info">
        <h3>${item.name}</h3>
        <span class="price">${moneyBR(item.price)}</span>
      </div>
      <button class="add-cart" data-id="${item.id}">Adicionar</button>
    `;
    section.appendChild(div);

    setTimeout(() => {
      div.style.opacity = "1";
      div.style.transform = "translateY(0)";
      div.style.transition = "all 0.3s ease";
    }, i * 50);
  });

  $$(".add-cart").forEach((btn) => {
    const id = btn.dataset.id;
    const item = catalog.find((i) => i.id === id);

    if (item) {
      if (item.subItems) {
        btn.onclick = () => handlePromotionAdd(item, btn);
      } else {
        btn.onclick = async () => {
          const custom = await openModalForItem(item);
          if (custom !== null) {
            addToCart(
              item,
              custom.sem,
              custom.adicionais,
              custom.adicionaisValor,
              custom.obs
            );
            flyToCart({ button: btn, cart: cartToggle, imageSelector: "img" });
          }
        };
      }
    }
  });
}

/* ============ Busca ============ */
searchInput.oninput = () => {
  const q = searchInput.value.toLowerCase();
  renderCatalog(
    catalog.filter(
      (i) =>
        i.name.toLowerCase().includes(q) || i.category.toLowerCase().includes(q)
    )
  );
};
/* ============ Adicionar ao carrinho ============ */
function addToCart(
  item,
  sem = [],
  adicionais = [],
  adicionaisValor = 0,
  obs = ""
) {
  const basePrice = item.price;
  const totalPrice = basePrice + adicionaisValor;

  // 🧩 Define quais categorias devem devem exibir "(completo)"
  const categoriasCompletas = ["Artesanais", "Costela Bovina", "Batata Frita"];

  // Verifica se o item pertence a uma categoria que mostra "(completo)"
  const deveExibirCompleto = categoriasCompletas.some((c) =>
    item.category?.toLowerCase().includes(c.toLowerCase())
  );

  let semStr = sem.length ? ` (sem ${sem.join(", ")})` : "";

  // ✅ Agora sem mostrar preço dos adicionais
  const adicionaisStr = adicionais.map((a) => ` +${a.name}`).join("");
  const obsStr = obs ? ` [Obs: ${obs}]` : "";

  const fullName = item.name + semStr + adicionaisStr + obsStr;

  const existing = cart.find((c) => c.fullName === fullName);
  if (existing) {
    existing.qty++;
  } else {
    cart.push({ ...item, price: totalPrice, fullName, qty: 1 });
  }

  saveCart();
  renderCart();
  showToast(`${fullName} adicionado!`);

  cartToggle.classList.add("pulse");
  setTimeout(() => cartToggle.classList.remove("pulse"), 400);
}

/* ============ Handle promotion add ============ */
async function handlePromotionAdd(promotion, btn) {
  let totalExtra = 0;
  let customDescs = [];

  for (let subId of promotion.subItems) {
    let subItem = catalog.find((i) => i.id === subId);
    if (!subItem) continue;

    let custom = await openModalForItem(subItem);
    if (custom === null) return;

    totalExtra += custom.adicionaisValor;

    let desc = subItem.name;
    let descSemStr = "";

    if (custom.sem.length === 0) {
      descSemStr = " (completo)";
    } else {
      let salada = [];
      if (custom.sem.includes("Alface")) salada.push("Alface");
      if (custom.sem.includes("Tomate")) salada.push("Tomate");

      if (salada.length === 2) {
        custom.sem = custom.sem.filter(
          (r) => !["Alface", "Tomate"].includes(r)
        );
        descSemStr =
          " (sem salada" +
          (custom.sem.length ? ", " + custom.sem.join(", ") : "") +
          ")";
      } else {
        descSemStr = custom.sem.length ? ` (sem ${custom.sem.join(", ")})` : "";
      }
    }

    const adicionaisStr = custom.adicionais.map((a) => ` +${a.name}`).join("");
    const obsStr = custom.obs ? ` [Obs: ${custom.obs}]` : "";

    desc += descSemStr + adicionaisStr + obsStr;
    customDescs.push(desc);
  }

  let fullName =
    promotion.name + (customDescs.length ? ` (${customDescs.join("; ")})` : "");

  addToCart(
    { ...promotion, price: promotion.price + totalExtra, fullName },
    [],
    [],
    0
  );

  flyToCart({ button: btn, cart: cartToggle, imageSelector: "img" });
}

/* ============ Decide modal apropriado ============ */
function openModalForItem(item) {
  const category = item.category.toLowerCase();

  // ✅ Sempre usar modal correto mesmo se estiver na aba Promoções
  if (item.id === "batata_g") {
    return openBatataGModal(item);
  }

  if (item.id === "smash_simples") {
    return openSmashSimplesModal(item);
  }

  function openSmashSimplesModal(item) {
    return new Promise((resolve) => {
      const modal = document.createElement("div");
      modal.className = "ingredients-modal";

      modal.innerHTML = `
      <div class="modal-box">
        <img src="${item.image}" alt="${item.name}" 
             style="width:80%;border-radius:8px;margin-bottom:15px;">

        <h2>${item.name}</h2>

        <h3>Retirar ingredientes?</h3>
        <div class="ingredientes-list">
          <label><input type="checkbox" class="remove-check" value="Cebola Caramelizada"> Sem Cebola Caramelizada</label>
          <label><input type="checkbox" class="remove-check" value="Cheddar"> Sem Cheddar</label>
          <label><input type="checkbox" class="remove-check" value="Molho Artesanal"> Sem Molho Artesanal</label>
        </div>

        <h3>Adicionais</h3>
        <div class="adicionais-list">
          <label><input type="checkbox" class="add-check" data-price="4" value="Bacon"> Bacon (+R$4)</label>
          <label><input type="checkbox" class="add-check" data-price="5" value="Carne Smash"> Carne Smash (+R$5)</label>
          <label><input type="checkbox" class="add-check" data-price="3" value="Cheddar Extra"> Cheddar Extra (+R$3)</label>
        </div>

        <h3>Observações</h3>
        <textarea id="obs-text" placeholder="Escreva observações..." 
        style="width:90%;height:60px;margin-bottom:10px;"></textarea>

        <div class="total-line">
          Total: <strong id="modal-total">${moneyBR(item.price)}</strong>
        </div>

        <div class="modal-actions">
          <button id="cancel-smash" class="btn-ghost">Cancelar</button>
          <button id="confirm-smash" class="btn-success">Adicionar</button>
        </div>
      </div>
    `;

      document.body.appendChild(modal);
      setTimeout(() => modal.classList.add("show"), 10);

      const addChecks = modal.querySelectorAll(".add-check");
      const totalEl = modal.querySelector("#modal-total");
      let adicionaisValor = 0;

      addChecks.forEach((c) => {
        c.onchange = () => {
          adicionaisValor = [...addChecks].reduce(
            (s, ch) => s + (ch.checked ? +ch.dataset.price : 0),
            0
          );
          totalEl.textContent = moneyBR(item.price + adicionaisValor);
        };
      });

      modal.querySelector("#cancel-smash").onclick = () => {
        modal.remove();
        resolve(null);
      };

      modal.querySelector("#confirm-smash").onclick = () => {
        const removals = [
          ...modal.querySelectorAll(".remove-check:checked"),
        ].map((c) => c.value);

        const adds = [...modal.querySelectorAll(".add-check:checked")].map(
          (c) => ({
            name: c.value,
            price: +c.dataset.price,
          })
        );

        const obs = modal.querySelector("#obs-text").value.trim();

        modal.remove();
        resolve({
          sem: removals,
          adicionais: adds,
          adicionaisValor,
          obs,
        });
      };

      modal.onclick = (e) => {
        if (e.target === modal) {
          modal.remove();
          resolve(null);
        }
      };
    });
  }

  if (category === "batata frita") {
    return openBatataPMModal(item);
  } else if (category === "milk shakes") {
    return openMilkShakeModal(item);
  } else if (["bebidas", "sucos de polpa 300ml"].includes(category)) {
    return Promise.resolve({
      sem: [],
      adicionais: [],
      adicionaisValor: 0,
      obs: "",
    });
  } else {
    return openIngredientsModal(item);
  }
}

/* ============ Modal ingredientes burgers ============ */
function openIngredientsModal(item) {
  return new Promise((resolve) => {
    const isTriplo = item.id.includes("triplo");
    const modal = document.createElement("div");
    modal.className = "ingredients-modal";

    modal.innerHTML = `
      <div class="modal-box">
        <img src="${item.image}" alt="${
      item.name
    }" style="width:60%;border-radius:8px;margin-bottom:15px;">
        <h2>${item.name}</h2>
        <h3>Retirar ingredientes?</h3>

        <div class="ingredientes-list">
          <label><input type="checkbox" class="remove-check" value="Alface"> Sem Alface</label>
          <label><input type="checkbox" class="remove-check" value="Tomate"> Sem Tomate</label>
          <label><input type="checkbox" class="remove-check" value="Cebola"> Sem Cebola</label>
          <label><input type="checkbox" class="remove-check" value="Queijo"> Sem Queijo</label>
          <label><input type="checkbox" class="remove-check" value="Molho"> Sem Molho</label>
          ${
            isTriplo
              ? '<label><input type="checkbox" class="remove-check" value="Bacon"> Sem Bacon</label>'
              : ""
          }
        </div>

        <h3>Adicionais</h3>
        <div class="adicionais-list">
          <label><input type="checkbox" class="add-check" data-price="4" value="Bacon"> Bacon (+R$4)</label>
          <label><input type="checkbox" class="add-check" data-price="5" value="Carne Smash"> Carne Smash (+R$5)</label>
          <label><input type="checkbox" class="add-check" data-price="6" value="Carne Costela Bovina"> Costela Bovina (+R$6)</label>
          <label><input type="checkbox" class="add-check" data-price="2" value="Ovo"> Ovo (+R$2)</label>
          <label><input type="checkbox" class="add-check" data-price="3" value="Cream Cheese"> Cream Cheese (+R$3)</label>
        </div>

        <h3>Observações</h3>
        <textarea id="obs-text" placeholder="Escreva observações..." style="width:90%;height:60px;margin-bottom:10px;"></textarea>

        <div class="total-line">
          Total: <strong id="modal-total">${moneyBR(item.price)}</strong>
        </div>

        <div class="modal-actions">
          <button id="cancel-ing" class="btn-ghost">Cancelar</button>
          <button id="confirm-ing" class="btn-success">Adicionar</button>
        </div>
      </div>
    `;

    document.body.appendChild(modal);
    setTimeout(() => modal.classList.add("show"), 10);

    const checks = $$(".add-check", modal);
    const totalEl = $("#modal-total", modal);
    let adicionaisValor = 0;

    checks.forEach((c) => {
      c.onchange = () => {
        adicionaisValor = checks.reduce(
          (s, ch) => s + (ch.checked ? +ch.dataset.price : 0),
          0
        );
        totalEl.textContent = moneyBR(item.price + adicionaisValor);
      };
    });

    modal.querySelector("#cancel-ing").onclick = () => {
      modal.classList.remove("show");
      setTimeout(() => {
        modal.remove();
        resolve(null);
      }, 300);
    };

    modal.querySelector("#confirm-ing").onclick = () => {
      const removals = Array.from(
        modal.querySelectorAll(".remove-check:checked")
      ).map((c) => c.value);

      const adds = Array.from(modal.querySelectorAll(".add-check:checked")).map(
        (c) => ({ name: c.value, price: +c.dataset.price })
      );

      const obs = modal.querySelector("#obs-text").value.trim();

      modal.classList.remove("show");
      setTimeout(() => {
        modal.remove();
        resolve({
          sem: removals,
          adicionais: adds,
          adicionaisValor,
          obs,
        });
      }, 300);
    };

    modal.onclick = (e) => {
      if (e.target === modal) {
        modal.classList.remove("show");
        setTimeout(() => {
          modal.remove();
          resolve(null);
        }, 300);
      }
    };
  });
}

/* ============ Modal Batata P/M (com inclusão condicional e observações) ============ */
function openBatataPMModal(item) {
  return new Promise((resolve) => {
    const modal = document.createElement("div");
    modal.className = "ingredients-modal";
    modal.innerHTML = `
      <div class="modal-box">
        <img src="${item.image}" alt="${
      item.name
    }" style="width:80%;border-radius:8px;margin-bottom:15px;">
        <h2>${item.name}</h2>
        <h3>Adicionar ingredientes?</h3>

        <div class="adicionais-list">
          <label><input type="checkbox" class="add-check" data-id="cheddar" data-price="2" value="Cheddar"> Cheddar (+R$2)</label>
          <div class="placement" id="placement-cheddar" style="display:none; margin-left:15px;">
            <label><input type="radio" name="placement-cheddar" value="Incluso"> Incluso</label>
            <label><input type="radio" name="placement-cheddar" value="Separado"> Separado</label>
          </div>

          <label><input type="checkbox" class="add-check" data-id="bacon" data-price="2" value="Bacon"> Bacon (+R$2)</label>
          <div class="placement" id="placement-bacon" style="display:none; margin-left:15px;">
            <label><input type="radio" name="placement-bacon" value="Incluso"> Incluso</label>
            <label><input type="radio" name="placement-bacon" value="Separado"> Separado</label>
          </div>
        </div>

        <h3>Observações</h3>
        <textarea id="obs-text" placeholder="Escreva observações..." style="width:90%;height:60px;margin-bottom:10px;"></textarea>

        <div class="total-line">
          Total: <strong id="modal-total">${moneyBR(item.price)}</strong>
        </div>

        <div class="modal-actions">
          <button id="cancel-batata-pm" class="btn-ghost">Cancelar</button>
          <button id="confirm-batata-pm" class="btn-success">Adicionar</button>
        </div>
      </div>
    `;

    document.body.appendChild(modal);
    setTimeout(() => modal.classList.add("show"), 10);

    const checks = $$(".add-check", modal);
    const totalEl = $("#modal-total", modal);
    let adicionaisValor = 0;

    // Mostrar radios apenas quando o ingrediente for marcado
    checks.forEach((c) => {
      c.onchange = () => {
        const id = c.dataset.id;
        const placementBox = modal.querySelector(`#placement-${id}`);
        placementBox.style.display = c.checked ? "block" : "none";
        adicionaisValor = checks.reduce(
          (s, ch) => s + (ch.checked ? +ch.dataset.price : 0),
          0
        );
        totalEl.textContent = moneyBR(item.price + adicionaisValor);
      };
    });

    modal.querySelector("#cancel-batata-pm").onclick = () => {
      modal.remove();
      resolve(null);
    };

    modal.querySelector("#confirm-batata-pm").onclick = () => {
      const adds = [];

      checks.forEach((ch) => {
        if (ch.checked) {
          const placementSelected = modal.querySelector(
            `input[name="placement-${ch.dataset.id}"]:checked`
          );
          if (!placementSelected)
            return alert(
              `Selecione se o ${ch.value} será incluso ou separado.`
            );
          adds.push({
            name: `${ch.value} (${placementSelected.value})`,
            price: +ch.dataset.price,
          });
        }
      });

      const obs = modal.querySelector("#obs-text").value.trim();

      modal.remove();
      resolve({
        sem: [],
        adicionais: adds,
        adicionaisValor,
        obs,
      });
    };

    modal.onclick = (e) => {
      if (e.target === modal) {
        modal.remove();
        resolve(null);
      }
    };
  });
}

/* ============ Modal Batata G (com observações adicionadas) ============ */
function openBatataGModal(item) {
  return new Promise((resolve) => {
    const modal = document.createElement("div");
    modal.className = "ingredients-modal";

    modal.innerHTML = `
      <div class="modal-box">
        <img src="${item.image}" alt="${
      item.name
    }" style="width:80%;border-radius:8px;margin-bottom:15px;">
        <h2>${item.name}</h2>

        <h3>Remover ingredientes?</h3>
        <div class="ingredientes-list">
          <label><input type="checkbox" class="remove-check" data-discount="-2" value="Cheddar"> Sem Cheddar (-R$2)</label>
          <label><input type="checkbox" class="remove-check" data-discount="-2" value="Bacon"> Sem Bacon (-R$2)</label>
        </div>

        <h3>Incluso ou separado?</h3>
        <div class="placement-options">
          <label><input type="radio" name="placement" value="Incluso"> Incluso</label><br>
          <label><input type="radio" name="placement" value="Separado"> Separado</label>
        </div>

        <h3>Observações</h3>
        <textarea id="obs-text" placeholder="Escreva observações..." style="width:90%;height:60px;margin-bottom:10px;"></textarea>

        <div class="total-line">
          Total: <strong id="modal-total">${moneyBR(item.price)}</strong>
        </div>

        <div class="modal-actions">
          <button id="cancel-batata-g" class="btn-ghost">Cancelar</button>
          <button id="confirm-batata-g" class="btn-success">Adicionar</button>
        </div>
      </div>
    `;

    document.body.appendChild(modal);
    setTimeout(() => modal.classList.add("show"), 10);

    const checks = $$(".remove-check", modal);
    const totalEl = $("#modal-total", modal);
    let adicionaisValor = 0;

    checks.forEach((c) => {
      c.onchange = () => {
        adicionaisValor = checks.reduce(
          (s, ch) => s + (ch.checked ? +ch.dataset.discount : 0),
          0
        );
        totalEl.textContent = moneyBR(item.price + adicionaisValor);
      };
    });

    modal.querySelector("#cancel-batata-g").onclick = () => {
      modal.remove();
      resolve(null);
    };

    modal.querySelector("#confirm-batata-g").onclick = () => {
      const removals = Array.from(
        modal.querySelectorAll(".remove-check:checked")
      ).map((c) => c.value);

      let adicionais = [];
      if (removals.length < 2) {
        const selectedPlacement = modal.querySelector(
          'input[name="placement"]:checked'
        );
        if (!selectedPlacement) return alert("Selecione incluso ou separado.");

        const included = ["Cheddar", "Bacon"].filter(
          (x) => !removals.includes(x)
        );
        adicionais = [
          {
            name: `${included.join(" e ")} (${selectedPlacement.value})`,
            price: 0,
          },
        ];
      }

      const obs = modal.querySelector("#obs-text").value.trim();

      modal.remove();
      resolve({
        sem: removals,
        adicionais,
        adicionaisValor,
        obs,
      });
    };

    modal.onclick = (e) => {
      if (e.target === modal) {
        modal.remove();
        resolve(null);
      }
    };
  });
}

/* ============ Modal MilkShake ============ */
function openMilkShakeModal(item) {
  return new Promise((resolve) => {
    const milkModal = document.createElement("div");
    milkModal.className = "ingredients-modal";

    milkModal.innerHTML = `
      <div class="modal-box">
        <img src="${item.image}" alt="${
      item.name
    }" style="width:80%;border-radius:8px;margin-bottom:15px;">
        <h2>Escolha a calda para ${item.name}</h2>

        <div class="calda-options">
          <label><input type="radio" name="calda" value="Chocolate"> Chocolate</label><br>
          <label><input type="radio" name="calda" value="Morango"> Morango</label>
        </div>

        <div class="total-line">
          Total: <strong id="modal-total">${moneyBR(item.price)}</strong>
        </div>

        <div class="modal-actions">
          <button id="cancel-milk" class="btn-ghost">Cancelar</button>
          <button id="confirm-milk" class="btn-success">Adicionar</button>
        </div>
      </div>
    `;

    document.body.appendChild(milkModal);
    setTimeout(() => milkModal.classList.add("show"), 10);

    milkModal.querySelector("#cancel-milk").onclick = () => {
      milkModal.remove();
      resolve(null);
    };

    milkModal.querySelector("#confirm-milk").onclick = () => {
      const selectedCalda = milkModal.querySelector(
        'input[name="calda"]:checked'
      );
      if (!selectedCalda) return alert("Selecione a calda.");

      const adicionais = [
        { name: `Calda de ${selectedCalda.value}`, price: 0 },
      ];

      milkModal.remove();
      resolve({
        sem: [],
        adicionais,
        adicionaisValor: 0,
        obs: "",
      });
    };

    milkModal.onclick = (e) => {
      if (e.target === milkModal) {
        milkModal.remove();
        resolve(null);
      }
    };
  });
}

/* ============ Render carrinho ============ */
function renderCart() {
  cartItemsEl.innerHTML = cart.length
    ? cart
        .map(
          (i, idx) => `
      <div class="cart-item">
        <img src="${i.image}" alt="">
        <div class="info">
          <h4>
  ${(i.fullName || i.name).replace(/\[Obs:.*?\]/, "").trim()}
</h4>

${
  /\[Obs:(.*?)\]/.test(i.fullName)
    ? `<small style="color:#ccc; font-size:0.75rem; display:block; margin-top:2px;">
         Obs: ${i.fullName.match(/\[Obs:(.*?)\]/)[1].trim()}
       </small>`
    : ""
}

<span>${moneyBR(i.price * i.qty)}</span>
        </div>

        <div class="actions">
          <button class="dec" data-index="${idx}">-</button>
          <span>${i.qty}</span>
          <button class="inc" data-index="${idx}">+</button>
        </div>
      </div>
    `
        )
        .join("")
    : `<p style="text-align:center;color:#aaa;">Carrinho vazio</p>`;

  const subtotal = cart.reduce((s, i) => s + i.price * i.qty, 0);
  cartSubtotalEl.textContent = moneyBR(subtotal);
  cartTotalEl.textContent = moneyBR(subtotal);
  cartQtyEl.textContent = cart.reduce((s, i) => s + i.qty, 0) || "0";

  $$(".inc").forEach((btn) => {
    btn.onclick = () => {
      const idx = btn.dataset.index;
      cart[idx].qty++;
      saveCart();
      renderCart();
    };
  });

  $$(".dec").forEach((btn) => {
    btn.onclick = () => {
      const idx = btn.dataset.index;
      if (cart[idx].qty > 1) {
        cart[idx].qty--;
      } else {
        cart.splice(idx, 1);
      }
      saveCart();
      renderCart();
    };
  });
}

/* ============ Abrir/Fechar carrinho ============ */
cartToggle.onclick = () => {
  cartPanel.classList.add("open-half");
  blurOverlay.classList.add("show");
  cartPanel.classList.add("bounce");
  cartPanel.setAttribute("aria-hidden", "false");

  cartToggle.style.opacity = "0";
  cartToggle.style.pointerEvents = "none";
};

closeCartBtn.onclick = closeCart;
blurOverlay.onclick = closeCart;

function closeCart() {
  cartPanel.classList.remove("open-half");
  blurOverlay.classList.remove("show");
  cartPanel.setAttribute("aria-hidden", "true");

  cartToggle.style.opacity = "1";
  cartToggle.style.pointerEvents = "auto";
}

clearCartBtn.onclick = () => {
  confirmClearModal.classList.add("show");
  blurOverlay.classList.add("show");
};

cancelClearBtn.onclick = () => {
  confirmClearModal.classList.remove("show");
  blurOverlay.classList.remove("show");
};

confirmClearBtn.onclick = () => {
  cart = [];
  saveCart();
  renderCart();
  showToast("Carrinho limpo");

  confirmClearModal.classList.remove("show");
  blurOverlay.classList.remove("show");
};

confirmClearModal.onclick = (e) => {
  if (e.target === confirmClearModal) {
    confirmClearModal.classList.remove("show");
    blurOverlay.classList.remove("show");
  }
};

/* ============ Slider de Promoções ============ */
function initPromoSlider() {
  const slides = $$("#promo-banner .slide");
  const dotsContainer = $("#promo-dots");
  dotsContainer.innerHTML = "";

  slides.forEach((_, i) => {
    const dot = document.createElement("div");
    dot.className = "dot";
    if (i === 0) dot.classList.add("active");
    dot.onclick = () => showSlide(i);
    dotsContainer.appendChild(dot);
  });

  let current = 0;

  const showSlide = (n) => {
    slides.forEach((s) => (s.style.opacity = "0"));
    slides[n].style.opacity = "1";

    $$(".dot").forEach((d) => d.classList.remove("active"));
    $$(".dot")[n].classList.add("active");

    current = n;
  };

  setInterval(() => {
    showSlide((current + 1) % slides.length);
  }, 5000);
}

/* ============ Checkout ============ */
openCheckoutBtn.onclick = () => {
  if (!cart.length) return alert("Seu carrinho está vazio!");

  orderTypeModal.classList.add("show");
  orderTypeModal.setAttribute("aria-hidden", "false");
  blurOverlay.classList.add("show");
};

orderButtons.forEach((btn) => {
  btn.onclick = () => {
    orderButtons.forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");

    orderType = btn.dataset.type;
    pickupMsg.style.display = orderType === "Retirada" ? "block" : "none";
  };
});

continueCheckoutBtn.onclick = () => {
  if (!orderType) return alert("Escolha o tipo de pedido.");

  orderTypeModal.classList.remove("show");
  orderTypeModal.setAttribute("aria-hidden", "true");

  checkoutModal.classList.add("show");
  checkoutModal.setAttribute("aria-hidden", "false");

  checkoutAddress.style.display = orderType === "Retirada" ? "none" : "block";

  buildResumo();
};

closeCheckoutBtn.onclick = () => {
  checkoutModal.classList.remove("show");
  checkoutModal.setAttribute("aria-hidden", "true");
  blurOverlay.classList.remove("show");
};

function buildResumo() {
  const total = cart.reduce((s, i) => s + i.price * i.qty, 0);

  resumoContainer.innerHTML = `
    <div class="resumo">
      <h3>Resumo do Pedido</h3>
      <ul>
        ${cart
          .map((i) => {
            // Extrai nome base e complementos
            const nomeBase = i.fullName || i.name;

            // Divide as partes (sem + adicionais + obs)
            let mainName = nomeBase;
            let adicionaisTxt = "";
            let obsTxt = "";

            // Extrai observações se existirem
            if (/\[Obs:(.*?)\]/.test(nomeBase)) {
              obsTxt = `<br><small>Obs: ${nomeBase
                .match(/\[Obs:(.*?)\]/)[1]
                .trim()}</small>`;
              mainName = mainName.replace(/\[Obs:.*?\]/, "").trim();
            }

            // Se houver "+", divide e extrai os adicionais
            if (mainName.includes("+")) {
              const partes = mainName.split("+");
              mainName = partes.shift().trim();
              adicionaisTxt = `<br><small>Adicionais: ${partes
                .map((p) => p.replace("Adicional de", "").trim())
                .join(", ")}</small>`;
            }

            return `<li>${i.qty}x ${mainName}${adicionaisTxt}${obsTxt}</li>`;
          })
          .join("")}
      </ul>
      <strong>Total: ${moneyBR(total)}</strong>
      <p><small>Tipo: ${orderType}</small></p>
    </div>
  `;
}

/* ============ Enviar pedido para o WhatsApp (formatado) ============ */
/* ============ Enviar pedido para o WhatsApp (formatado) ============ */
confirmSendBtn.onclick = () => {
  // Função para deixar o nome com iniciais maiúsculas
  function formatarNome(nome) {
    return nome
      .trim()
      .split(" ")
      .filter(Boolean)
      .map((p) => p.charAt(0).toUpperCase() + p.slice(1).toLowerCase())
      .join(" ");
  }

  // Função para deixar o endereço padronizado e com vírgula antes do número
  function formatarEndereco(end) {
    if (!end) return "";

    let texto = end
      .trim()
      .split(" ")
      .filter(Boolean)
      .map((p) => p.charAt(0).toUpperCase() + p.slice(1).toLowerCase())
      .join(" ");

    // Insere vírgula antes de números se não houver
    texto = texto.replace(/([A-Za-zÀ-ÿ])\s*(\d+)/, "$1, $2");

    return texto;
  }

  const nome = formatarNome(checkoutName.value);
  const endereco = formatarEndereco(checkoutAddress.value);

  if (!nome) return alert("Digite seu nome completo.");
  if (orderType === "Entrega" && !endereco)
    return alert("Digite seu endereço completo.");

  const total = cart.reduce((s, i) => s + i.price * i.qty, 0);

  // 🧾 Monta mensagem item por item no formato desejado
  const itens = cart
    .map((i) => {
      // Extrai nome base e complementos
      const nomeBase = i.fullName || i.name;

      // Divide as partes (sem + adicionais + obs)
      let mainName = nomeBase;
      let adicionaisTxt = "";
      let obsTxt = "";

      // Extrai observações se existirem
      if (/\[Obs:(.*?)\]/.test(nomeBase)) {
        obsTxt = "- Obs: " + nomeBase.match(/\[Obs:(.*?)\]/)[1].trim() + " -";
        mainName = mainName.replace(/\[Obs:.*?\]/, "").trim();
      }

      // Se houver "+", divide os adicionais
      if (mainName.includes("+")) {
        const partes = mainName.split("+");
        mainName = partes.shift().trim();
        adicionaisTxt =
          "- Adicional de " +
          partes
            .map((p) => p.replace("Adicional de", "").trim())
            .join(", Adicional de ") +
          " -";
      }

      return `• ${i.qty}x ${mainName}\n${adicionaisTxt}\n${obsTxt}\n${moneyBR(
        i.price * i.qty
      )}`;
    })
    .join("%0A%0A");

  // 🧩 Monta texto completo final
  let msg = `Olá! Gostaria de fazer um pedido:%0A%0A${itens}%0A%0A`;
  msg += `Total: ${moneyBR(total)}%0A`;
  msg += `Tipo: ${orderType}%0A`;
  if (orderType === "Entrega") msg += `Endereço: ${endereco}%0A`;
  msg += `Nome: ${nome}`;

  // Número de destino (ajuste aqui)
  const phone = "5581985299617"; // seu número WhatsApp
  window.open(`https://wa.me/${phone}?text=${msg}`, "_blank");
};

/* ============ Inicialização ============ */
document.addEventListener("DOMContentLoaded", () => {
  // ✅ Evita travamentos de clique apenas no fundo do modal, não nos botões
  document.body.addEventListener(
    "click",
    (e) => {
      const modalBg = e.target.classList?.contains("ingredients-modal");
      const orderBg = e.target.id === "order-type-modal";
      const checkoutBg = e.target.id === "checkout-modal";
      if (modalBg || orderBg || checkoutBg) {
        e.stopPropagation();
      }
    },
    true
  );

  loadCatalog();
  renderCart();
  initPromoSlider();

  updateStoreStatus();
  setInterval(updateStoreStatus, 60000);
});
