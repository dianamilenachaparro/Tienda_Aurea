/* =========================================================
   Aurea Colombia — Tienda Virtual (index.html)
   JavaScript Puro: fetch, async/await, try/catch, DOM
   ========================================================= */

const state = {
  inventario: [],
  ventasPorProd: {},
  category: "Todos",
  search: "",
  sort: "popular",
  cart: []
};

const formatCOP = (v) =>
  new Intl.NumberFormat("es-CO", { style: "currency", currency: "COP", maximumFractionDigits: 0 }).format(v);

function getBottleSVG(cat) {
  const c = {
    Skincare: { stroke: "#c9757a", fill: "#fdf3f2", lbl: "SERUM" },
    Maquillaje: { stroke: "#c8a26a", fill: "#f8f1eb", lbl: "COLOR" },
    "Cuidado Corporal": { stroke: "#6b8e78", fill: "#eef6f1", lbl: "BODY" }
  }[cat] || { stroke: "#c9757a", fill: "#fdf3f2", lbl: "AUREA" };

  return `
    <svg width="78" height="102" viewBox="0 0 86 110" fill="none" aria-hidden="true">
      <rect x="33" y="10" width="20" height="14" rx="4" fill="#c8a26a"/>
      <rect x="29" y="24" width="28" height="7" rx="2" fill="${c.stroke}"/>
      <rect x="18" y="31" width="50" height="67" rx="14" fill="#ffffff" stroke="${c.stroke}" stroke-width="2"/>
      <rect x="24" y="48" width="38" height="28" rx="6" fill="${c.fill}"/>
      <text x="43" y="65" text-anchor="middle" font-size="8" font-weight="700" fill="${c.stroke}">${c.lbl}</text>
    </svg>
  `;
}


function handleImgError(img, id, cat) {
  if (!img.dataset.triedPng) {
    img.dataset.triedPng = "1";
    img.src = `img/${id}.png`;
    return;
  }
  if (!img.dataset.triedWebp) {
    img.dataset.triedWebp = "1";
    img.src = `img/${id}.webp`;
    return;
  }
  const parent = img.parentElement;
  if (parent) {
    img.remove();
    parent.insertAdjacentHTML("beforeend", getBottleSVG(cat));
  }
}
window.handleImgError = handleImgError;

async function loadCatalog() {
  try {
    const [invRes, venRes] = await Promise.all([
      fetch("data/inventario.json"),
      fetch("data/ventas.json")
    ]);
    if (!invRes.ok || !venRes.ok) {
      throw new Error("Abre el proyecto usando un servidor local (Live Server) para leer los JSON.");
    }
    state.inventario = await invRes.json();
    const ventas = await venRes.json();
    state.ventasPorProd = ventas.reduce((acc, v) => {
      acc[v.id_producto] = (acc[v.id_producto] || 0) + v.cantidad;
      return acc;
    }, {});
    renderCatalog();
  } catch (err) {
    console.error(err);
    document.getElementById("productGrid").innerHTML = `<div class="soft-card"><p><strong>Error:</strong> ${err.message}</p></div>`;
  }
}

function renderCatalog() {
  const grid = document.getElementById("productGrid");
  const counter = document.getElementById("catalogCounter");
  if (!grid) return;

  const top3 = Object.entries(state.ventasPorProd)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([id]) => id);

  let list = state.inventario.filter((item) => {
    const matchCat = state.category === "Todos" || item.categoria === state.category;
    const matchQ =
      item.producto.toLowerCase().includes(state.search.toLowerCase()) ||
      item.categoria.toLowerCase().includes(state.search.toLowerCase());
    return matchCat && matchQ;
  });

  if (state.sort === "popular") {
    list.sort((a, b) => (state.ventasPorProd[b.id_producto] || 0) - (state.ventasPorProd[a.id_producto] || 0));
  } else if (state.sort === "price-asc") {
    list.sort((a, b) => a.valor_venta - b.valor_venta);
  } else {
    list.sort((a, b) => b.valor_venta - a.valor_venta);
  }

  if (counter) counter.textContent = `Mostrando ${list.length} de ${state.inventario.length} productos`;

  grid.innerHTML = list
    .map((item) => {
      const isTop = top3.includes(item.id_producto);
      const isLow = item.cantidad_existente <= 10;
      const sold = state.ventasPorProd[item.id_producto] || 0;
      return `
        <article class="store-card">
          <div class="store-visual">
            <div class="store-badges">
              ${isTop ? '<span class="badge badge-blush">★ Más vendido</span>' : "<span></span>"}
              ${isLow ? `<span class="badge badge-danger">¡Quedan ${item.cantidad_existente}!</span>` : `<span class="badge badge-neutral">Stock: ${item.cantidad_existente}</span>`}
            </div>
            <img class="product-photo" src="img/${item.id_producto}.jpg" alt="${item.producto}" loading="lazy" onerror="handleImgError(this, '${item.id_producto}', '${item.categoria}')" />
          </div>
          <span style="font-size:0.7rem;text-transform:uppercase;letter-spacing:0.08em;color:var(--accent-deep);font-weight:700;">${item.categoria}</span>
          <h3 class="store-title">${item.producto}</h3>
          <span style="font-size:0.74rem;color:var(--text-muted);">${item.proveedor} · ${sold} uds vendidas</span>
          <div class="store-footer">
            <strong style="font-size:1.05rem;">${formatCOP(item.valor_venta)}</strong>
            <button class="btn-blush add-btn" data-id="${item.id_producto}" type="button">Agregar +</button>
          </div>
        </article>
      `;
    })
    .join("");

  grid.querySelectorAll(".add-btn").forEach((btn) => {
    btn.addEventListener("click", () => addToCart(btn.dataset.id));
  });
}

function addToCart(id) {
  const p = state.inventario.find((x) => x.id_producto === id);
  if (!p) return;
  const ex = state.cart.find((c) => c.id_producto === id);
  if (ex) {
    if (ex.qty < p.cantidad_existente) ex.qty += 1;
    else return showToast("Límite de stock alcanzado.");
  } else {
    state.cart.push({ ...p, qty: 1 });
  }
  updateCartUI();
  showToast(`Agregado: ${p.producto}`);
}

function updateCartUI() {
  const qty = state.cart.reduce((s, c) => s + c.qty, 0);
  const total = state.cart.reduce((s, c) => s + c.qty * c.valor_venta, 0);
  document.getElementById("cartCount").textContent = qty;
  document.getElementById("cartTotal").textContent = `${formatCOP(total)} COP`;

  const box = document.getElementById("cartItems");
  if (state.cart.length === 0) {
    box.innerHTML = `<p style="font-size:0.82rem;color:var(--text-muted);">Tu carrito está vacío. Agrega tus favoritos de Aurea Colombia.</p>`;
    return;
  }
  box.innerHTML = state.cart
    .map(
      (c) => `
      <div class="cart-item">
        <div>
          <strong style="font-size:0.82rem;display:block;">${c.producto}</strong>
          <small style="color:var(--text-muted);">${formatCOP(c.valor_venta)} c/u</small>
        </div>
        <div style="display:flex;align-items:center;gap:0.35rem;">
          <button class="qty-btn" data-id="${c.id_producto}" data-d="-1" type="button">−</button>
          <span>${c.qty}</span>
          <button class="qty-btn" data-id="${c.id_producto}" data-d="1" type="button">+</button>
        </div>
      </div>
    `
    )
    .join("");

  box.querySelectorAll(".qty-btn").forEach((b) => {
    b.addEventListener("click", () => {
      const it = state.cart.find((x) => x.id_producto === b.dataset.id);
      if (!it) return;
      it.qty += Number(b.dataset.d);
      if (it.qty <= 0) state.cart = state.cart.filter((x) => x.id_producto !== b.dataset.id);
      updateCartUI();
    });
  });
}

function toggleDrawer(open) {
  document.getElementById("cartDrawer")?.classList.toggle("open", open);
  document.getElementById("drawerBackdrop")?.classList.toggle("open", open);
}

let toastTimer;
function showToast(msg) {
  const t = document.getElementById("toast");
  if (!t) return;
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("show"), 2400);
}

document.addEventListener("DOMContentLoaded", () => {
  document.querySelectorAll(".soft-pill[data-category]").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".soft-pill[data-category]").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      state.category = btn.dataset.category;
      renderCatalog();
    });
  });

  document.getElementById("promoCorpBtn")?.addEventListener("click", () => {
    state.category = "Cuidado Corporal";
    document.querySelectorAll(".soft-pill[data-category]").forEach((b) => {
      b.classList.toggle("active", b.dataset.category === "Cuidado Corporal");
    });
    renderCatalog();
    document.getElementById("catalogo")?.scrollIntoView({ behavior: "smooth" });
  });

  document.getElementById("searchInput")?.addEventListener("input", (e) => {
    state.search = e.target.value;
    renderCatalog();
  });
  document.getElementById("sortSelect")?.addEventListener("change", (e) => {
    state.sort = e.target.value;
    renderCatalog();
  });
  document.getElementById("cartOpenBtn")?.addEventListener("click", () => toggleDrawer(true));
  document.getElementById("cartCloseBtn")?.addEventListener("click", () => toggleDrawer(false));
  document.getElementById("drawerBackdrop")?.addEventListener("click", () => toggleDrawer(false));
  document.getElementById("checkoutBtn")?.addEventListener("click", () => {
    if (state.cart.length === 0) return showToast("Agrega al menos un producto primero.");
    state.cart = [];
    updateCartUI();
    toggleDrawer(false);
    showToast("¡Pedido demo registrado! Gracias por elegir Aurea Colombia.");
  });

  updateCartUI();
  loadCatalog();
});
