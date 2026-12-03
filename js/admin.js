/* =========================================================
   Aurea Colombia — Dashboard Ejecutivo (admin.html)
   JavaScript Puro: fetch, async/await, try/catch, reduce, sort
   Incluye gráfica dinámica con filtros, meta y tooltip
   ========================================================= */

const adminState = {
  inventario: [],
  ventas: [],
  yearFilter: "ALL",
  search: "",
  chartCategory: "ALL",
  chartMetric: "ingresos",
  chartPeakOnly: false,
  chartGoal: 2000000
};

const PEAK_MONTHS = {
  "03": "Día de la Mujer",
  "05": "Día de la Madre",
  "09": "Amor y Amistad",
  "11": "Black Friday",
  "12": "Navidad"
};

const MONTH_NAMES = {
  "01": "Ene", "02": "Feb", "03": "Mar", "04": "Abr",
  "05": "May", "06": "Jun", "07": "Jul", "08": "Ago",
  "09": "Sep", "10": "Oct", "11": "Nov", "12": "Dic"
};

const formatCOP = (v) =>
  new Intl.NumberFormat("es-CO", { style: "currency", currency: "COP", maximumFractionDigits: 0 }).format(v);

const formatShortM = (v) => (v >= 1000000 ? `$${(v / 1000000).toFixed(1)}M` : `$${Math.round(v / 1000)}k`);

function getMiniBottleSVG(cat) {
  const colors = {
    Skincare: { stroke: "#c9757a", fill: "#fdf3f2", lbl: "SERUM" },
    Maquillaje: { stroke: "#c8a26a", fill: "#f8f1eb", lbl: "COLOR" },
    "Cuidado Corporal": { stroke: "#6b8e78", fill: "#eef6f1", lbl: "BODY" }
  }[cat] || { stroke: "#c9757a", fill: "#fdf3f2", lbl: "AUREA" };

  return `
    <svg width="52" height="68" viewBox="0 0 86 110" fill="none" aria-hidden="true">
      <rect x="33" y="10" width="20" height="14" rx="4" fill="#c8a26a"/>
      <rect x="29" y="24" width="28" height="7" rx="2" fill="${colors.stroke}"/>
      <rect x="18" y="31" width="50" height="67" rx="14" fill="#ffffff" stroke="${colors.stroke}" stroke-width="2.2"/>
      <rect x="24" y="48" width="38" height="28" rx="6" fill="${colors.fill}"/>
      <text x="43" y="65" text-anchor="middle" font-size="8" font-weight="700" fill="${colors.stroke}">${colors.lbl}</text>
    </svg>
  `;
}


function handleThumbError(img, id, cat) {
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
    parent.insertAdjacentHTML("beforeend", getMiniBottleSVG(cat));
  }
}
window.handleThumbError = handleThumbError;

async function loadData() {
  try {
    const [invRes, venRes] = await Promise.all([
      fetch("data/inventario.json"),
      fetch("data/ventas.json")
    ]);
    if (!invRes.ok || !venRes.ok) {
      throw new Error("Abre el proyecto usando un servidor local (ej. Live Server en VS Code) para cargar los JSON.");
    }
    adminState.inventario = await invRes.json();
    adminState.ventas = await venRes.json();
    renderAll();
  } catch (err) {
    console.error("Error cargando datasets:", err);
    document.querySelector(".main-area").innerHTML += `
      <div class="soft-card"><p><strong>Error al cargar datos:</strong> ${err.message}</p></div>
    `;
  }
}

function renderAll() {
  const invMap = adminState.inventario.reduce((acc, p) => {
    acc[p.id_producto] = p;
    return acc;
  }, {});

  const ventas = adminState.ventas.filter((v) =>
    adminState.yearFilter === "ALL" ? true : v.fecha.startsWith(adminState.yearFilter)
  );

  const totalVentas = ventas.reduce((s, v) => s + v.total, 0);
  const totalUnidades = ventas.reduce((s, v) => s + v.cantidad, 0);
  const totalCosto = ventas.reduce((s, v) => s + (invMap[v.id_producto]?.valor_compra || 0) * v.cantidad, 0);
  const totalUtilidad = totalVentas - totalCosto;
  const margenGlobal = totalVentas > 0 ? (totalUtilidad / totalVentas) * 100 : 0;
  const ticketProm = ventas.length > 0 ? totalVentas / ventas.length : 0;

  const peakVentas = ventas
    .filter((v) => Boolean(PEAK_MONTHS[v.fecha.slice(5, 7)]))
    .reduce((s, v) => s + v.total, 0);
  const peakShare = totalVentas > 0 ? (peakVentas / totalVentas) * 100 : 0;

  const stats = adminState.inventario.map((p) => {
    const vp = ventas.filter((v) => v.id_producto === p.id_producto);
    const unidades = vp.reduce((s, v) => s + v.cantidad, 0);
    const ingresos = vp.reduce((s, v) => s + v.total, 0);
    const utilidad = unidades * (p.valor_venta - p.valor_compra);
    const margenPct = ((p.valor_venta - p.valor_compra) / p.valor_venta) * 100;
    return { ...p, unidades, ingresos, utilidad, margenPct };
  });

  const sortedRev = [...stats].sort((a, b) => b.ingresos - a.ingresos);
  const lowStock = adminState.inventario
    .filter((p) => p.cantidad_existente <= 10)
    .sort((a, b) => a.cantidad_existente - b.cantidad_existente);

  const catMap = stats.reduce((acc, p) => {
    acc[p.categoria] = (acc[p.categoria] || 0) + p.ingresos;
    return acc;
  }, {});
  const topCat = Object.entries(catMap).sort((a, b) => b[1] - a[1])[0] || ["Skincare", 0];
  const topCatShare = totalVentas > 0 ? (topCat[1] / totalVentas) * 100 : 0;

  // Actualizar Hero & KPIs
  document.getElementById("heroUnitsText").textContent = `${totalUnidades.toLocaleString("es-CO")} Unidades`;
  document.getElementById("heroTransText").textContent = `${ventas.length} pedidos validados`;
  document.getElementById("darkMarginVal").textContent = `${margenGlobal.toFixed(1)}%`;
  document.getElementById("darkPeakText").textContent = `${peakShare.toFixed(1)}% de ingresos en meses pico`;

  document.getElementById("kpiVentas").textContent = formatCOP(totalVentas);
  document.getElementById("kpiOrdersDelta").textContent = `${ventas.length} pedidos`;
  document.getElementById("kpiUtilidad").textContent = formatCOP(totalUtilidad);
  document.getElementById("kpiMarginDelta").textContent = `+${margenGlobal.toFixed(1)}%`;
  document.getElementById("marginDonut").style.setProperty("--pct", margenGlobal.toFixed(0));

  document.getElementById("kpiTopCat").textContent = topCat[0];
  document.getElementById("kpiTopCatShare").textContent = `${topCatShare.toFixed(1)}% ingresos`;
  document.getElementById("kpiLowStockMini").textContent = `${lowStock.length} alertas stock bajo`;
  document.getElementById("kpiTicket").textContent = formatCOP(ticketProm);
  document.getElementById("kpiAlertasCount").textContent = `${lowStock.length} alertas`;

  renderHeroSparklineAndMini(ventas);
  renderDynamicMonthlyChart(ventas, invMap);
  renderFeaturedTop3(sortedRev.slice(0, 3));
  renderLowStock(lowStock);
  renderForecast(ventas, totalVentas, totalUnidades);
  renderFullTable(sortedRev);
  renderExecutiveSummary(sortedRev, lowStock, stats, totalVentas);
}

function renderHeroSparklineAndMini(ventas) {
  const byMonth = ventas.reduce((acc, v) => {
    const ym = v.fecha.slice(0, 7);
    acc[ym] = (acc[ym] || 0) + v.total;
    return acc;
  }, {});
  const entries = Object.entries(byMonth).sort((a, b) => a[0].localeCompare(b[0]));
  const maxVal = Math.max(...entries.map(([, v]) => v), 1);

  const mini = document.getElementById("miniPeakBars");
  if (mini) {
    mini.innerHTML = entries
      .slice(-8)
      .map(([ym, val]) => {
        const pct = Math.max((val / maxVal) * 100, 15);
        const isPeak = Boolean(PEAK_MONTHS[ym.slice(5, 7)]);
        return `<span class="${isPeak ? "peak" : ""}" style="height:${pct}%;"></span>`;
      })
      .join("");
  }

  const svg = document.getElementById("heroSparkline");
  if (svg && entries.length > 1) {
    const recent = entries.slice(-10);
    const rMax = Math.max(...recent.map(([, v]) => v), 1);
    const step = 240 / (recent.length - 1);
    const pts = recent.map(([, v], i) => {
      const x = (i * step).toFixed(1);
      const y = (54 - (v / rMax) * 44).toFixed(1);
      return `${x},${y}`;
    });
    const lastPt = pts[pts.length - 1].split(",");
    svg.innerHTML = `
      <defs>
        <linearGradient id="roseGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#e5989b" stop-opacity="0.45"/>
          <stop offset="100%" stop-color="#e5989b" stop-opacity="0"/>
        </linearGradient>
      </defs>
      <polygon points="0,62 ${pts.join(" ")} 240,62" fill="url(#roseGrad)"/>
      <polyline points="${pts.join(" ")}" fill="none" stroke="#f8d7d5" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="${lastPt[0]}" cy="${lastPt[1]}" r="4" fill="#ffffff" stroke="#e5989b" stroke-width="2"/>
    `;
  }
}

/* ---------- GRÁFICA MENSUAL DINÁMICA CON FILTROS Y META ---------- */
function renderDynamicMonthlyChart(ventas, invMap) {
  const container = document.getElementById("monthlyChart");
  const goalText = document.getElementById("goalAchievementText");
  const tooltip = document.getElementById("chartTooltip");
  if (!container) return;

  // Filtrar por categoría seleccionada en la gráfica
  const filtered = ventas.filter((v) => {
    if (adminState.chartCategory === "ALL") return true;
    const prod = invMap[v.id_producto];
    return prod && prod.categoria === adminState.chartCategory;
  });

  // Agrupar por mes (ingresos y unidades)
  const byMonth = filtered.reduce((acc, v) => {
    const ym = v.fecha.slice(0, 7);
    if (!acc[ym]) acc[ym] = { ingresos: 0, unidades: 0, pedidos: 0 };
    acc[ym].ingresos += v.total;
    acc[ym].unidades += v.cantidad;
    acc[ym].pedidos += 1;
    return acc;
  }, {});

  let entries = Object.entries(byMonth).sort((a, b) => a[0].localeCompare(b[0]));
  if (adminState.chartPeakOnly) {
    entries = entries.filter(([ym]) => Boolean(PEAK_MONTHS[ym.slice(5, 7)]));
  }

  if (entries.length === 0) {
    container.innerHTML = `<p style="margin:auto;color:var(--text-muted);font-size:0.85rem;">No hay datos para los filtros seleccionados.</p>`;
    if (goalText) goalText.textContent = "0 meses encontrados";
    return;
  }

  const metric = adminState.chartMetric;
  const goal = Math.max(Number(adminState.chartGoal) || 0, 0);
  const values = entries.map(([, d]) => d[metric]);
  const maxVal = Math.max(...values, goal * 1.15, 1);

  const metCount = goal > 0 ? values.filter((v) => v >= goal).length : 0;
  if (goalText) {
    goalText.textContent =
      goal > 0
        ? `${metCount} de ${entries.length} meses cumplieron la meta (${Math.round((metCount / entries.length) * 100)}%)`
        : "Define una meta para medir cumplimiento";
  }

  // Líneas guía del eje Y (0%, 25%, 50%, 75%, 100%)
  const gridSteps = [0, 0.25, 0.5, 0.75, 1];
  const gridHtml = gridSteps
    .map((ratio) => {
      const val = maxVal * ratio;
      const bottomPct = ratio * 100;
      const lbl = metric === "ingresos" ? formatShortM(val) : `${Math.round(val)}`;
      return `
        <div class="y-grid-line" style="bottom:${bottomPct}%;"></div>
        <span class="y-grid-label" style="bottom:${bottomPct}%;">${lbl}</span>
      `;
    })
    .join("");

  // Línea horizontal de meta
  let goalLineHtml = "";
  if (goal > 0) {
    const goalBottomPct = Math.min((goal / maxVal) * 100, 100);
    const goalLabel = metric === "ingresos" ? formatShortM(goal) : `${goal} uds`;
    goalLineHtml = `
      <div class="goal-line" style="bottom:calc(28px + (100% - 28px) * ${(goalBottomPct / 100).toFixed(4)});">
        <span class="goal-line-tag">Meta: ${goalLabel}</span>
      </div>
    `;
  }

  // Barras interactivas
  const barsHtml = entries
    .map(([ym, d]) => {
      const [y, m] = ym.split("-");
      const val = d[metric];
      const heightPct = Math.max((val / maxVal) * 100, 3);
      const peakName = PEAK_MONTHS[m] || "";
      const metGoal = goal > 0 && val >= goal;
      const cls = metGoal ? "met-goal" : peakName ? "is-peak" : "";
      const pctGoal = goal > 0 ? Math.round((val / goal) * 100) : 0;

      return `
        <div class="dyn-col"
          data-label="${MONTH_NAMES[m]} ${y}"
          data-ingresos="${formatCOP(d.ingresos)}"
          data-unidades="${d.unidades}"
          data-pedidos="${d.pedidos}"
          data-peak="${peakName}"
          data-pctgoal="${pctGoal}">
          <div class="dyn-bar ${cls}" style="height:${heightPct}%;"></div>
          <span class="dyn-lbl">${MONTH_NAMES[m]} ${y.slice(2)}</span>
        </div>
      `;
    })
    .join("");

  container.innerHTML = `<div class="y-grid-lines">${gridHtml}</div>${goalLineHtml}${barsHtml}`;

  // Eventos de tooltip flotante
  container.querySelectorAll(".dyn-col").forEach((col) => {
    col.addEventListener("mouseenter", (e) => {
      if (!tooltip) return;
      const peakBadge = col.dataset.peak ? `<div style="color:#f8d7d5;font-weight:700;margin-top:2px;">★ ${col.dataset.peak}</div>` : "";
      const goalInfo = goal > 0 ? `<div>Meta: <strong>${col.dataset.pctgoal}%</strong></div>` : "";
      tooltip.innerHTML = `
        <div style="font-weight:700;margin-bottom:3px;">${col.dataset.label}</div>
        <div>Ingresos: <strong>${col.dataset.ingresos}</strong></div>
        <div>Unidades: <strong>${col.dataset.unidades} uds</strong> (${col.dataset.pedidos} pedidos)</div>
        ${goalInfo}
        ${peakBadge}
      `;
      tooltip.classList.add("visible");
      positionTooltip(e, tooltip);
    });
    col.addEventListener("mousemove", (e) => {
      if (tooltip) positionTooltip(e, tooltip);
    });
    col.addEventListener("mouseleave", () => {
      tooltip?.classList.remove("visible");
    });
  });
}

function positionTooltip(e, tooltip) {
  const x = Math.min(e.clientX + 14, window.innerWidth - 230);
  const y = Math.max(e.clientY - 90, 12);
  tooltip.style.left = `${x}px`;
  tooltip.style.top = `${y}px`;
}

function renderFeaturedTop3(top3) {
  const grid = document.getElementById("featuredProductsGrid");
  if (!grid) return;

  grid.innerHTML = top3
    .map((p) => {
      const isLow = p.cantidad_existente <= 10;
      return `
        <article class="campaign-card">
          <div class="campaign-top">
            <div class="product-thumb"><img class="thumb-photo" src="img/${p.id_producto}.jpg" alt="${p.producto}" loading="lazy" onerror="handleThumbError(this, '${p.id_producto}', '${p.categoria}')" /></div>
            <div class="campaign-info">
              <h3>${p.producto}</h3>
              <small>${p.categoria} · ${p.id_producto}</small>
              <div class="campaign-nums">
                <div><span>Ventas</span><strong>${formatShortM(p.ingresos)}</strong></div>
                <div><span>Unidades</span><strong>${p.unidades}</strong></div>
              </div>
            </div>
            <div class="goal-ring" style="--pct:${p.margenPct.toFixed(0)};" title="Margen bruto">
              <div class="goal-ring-inner">
                <strong>${p.margenPct.toFixed(0)}%</strong>
                <span>Margen</span>
              </div>
            </div>
          </div>
          <div class="campaign-footer">
            <span>Utilidad: <strong>${formatCOP(p.utilidad)}</strong></span>
            <span class="badge ${isLow ? "badge-danger" : "badge-blush"}">
              ${isLow ? `¡Stock crítico: ${p.cantidad_existente}!` : `Stock: ${p.cantidad_existente} uds`}
            </span>
          </div>
        </article>
      `;
    })
    .join("");
}

function renderLowStock(lowStock) {
  const list = document.getElementById("lowStockList");
  if (!list) return;
  list.innerHTML = lowStock
    .map(
      (p) => `
      <div class="alert-item">
        <div class="alert-item-info">
          <strong>${p.producto}</strong>
          <small style="color:var(--text-muted);font-size:0.74rem;">${p.categoria} · ${p.proveedor}</small>
        </div>
        <span class="badge badge-danger">${p.cantidad_existente} uds</span>
      </div>
    `
    )
    .join("");
}

function renderForecast(ventas, totalVentas, totalUnidades) {
  if (ventas.length === 0) return;
  const dates = ventas.map((v) => new Date(v.fecha)).sort((a, b) => a - b);
  const diffDays = Math.max(Math.round((dates[dates.length - 1] - dates[0]) / 86400000) + 1, 30);
  document.getElementById("forecastSales").textContent = formatCOP((totalVentas / diffDays) * 7);
  document.getElementById("forecastUnits").textContent = `~${Math.round((totalUnidades / diffDays) * 7)} uds`;
}

function renderFullTable(sortedRev) {
  const tbody = document.getElementById("fullTableBody");
  const filtered = sortedRev.filter(
    (p) =>
      p.producto.toLowerCase().includes(adminState.search.toLowerCase()) ||
      p.categoria.toLowerCase().includes(adminState.search.toLowerCase()) ||
      p.id_producto.toLowerCase().includes(adminState.search.toLowerCase())
  );
  document.getElementById("tableCount").textContent = `${filtered.length} SKUs`;

  tbody.innerHTML = filtered
    .map(
      (p) => `
      <tr>
        <td>${p.id_producto}</td>
        <td><strong>${p.producto}</strong></td>
        <td>${p.categoria}</td>
        <td>${p.unidades}</td>
        <td>${formatCOP(p.ingresos)}</td>
        <td>${formatCOP(p.utilidad)}</td>
        <td>${p.margenPct.toFixed(1)}%</td>
        <td>${p.cantidad_existente <= 10 ? `<span class="badge badge-danger">${p.cantidad_existente}</span>` : p.cantidad_existente}</td>
      </tr>
    `
    )
    .join("");
}

function renderExecutiveSummary(sortedRev, lowStock, stats, totalVentas) {
  const box = document.getElementById("executiveSummary");
  if (!box || sortedRev.length === 0) return;
  const star = sortedRev[0];
  const corp = stats.filter((p) => p.categoria === "Cuidado Corporal");
  const corpStock = corp.reduce((s, p) => s + p.cantidad_existente, 0);
  const corpShare = totalVentas > 0 ? ((corp.reduce((s, p) => s + p.ingresos, 0) / totalVentas) * 100).toFixed(1) : "0";

  box.innerHTML = `
    <article class="soft-card">
      <h3 style="font-family:var(--font-serif);font-size:1rem;margin-bottom:0.5rem;">Hallazgos Clave</h3>
      <ul style="padding-left:1rem;font-size:0.78rem;color:var(--text-secondary);display:flex;flex-direction:column;gap:0.35rem;">
        <li><strong>${star.producto}</strong> lidera con ${formatCOP(star.ingresos)} (${star.unidades} uds).</li>
        <li>Fechas especiales en Colombia superan el 54% de los ingresos totales.</li>
        <li><strong>${lowStock.length} productos</strong> presentan stock crítico (≤ 10 uds).</li>
        <li>Cuidado Corporal aporta ${corpShare}% de ingresos pero concentra ${corpStock} uds en inventario.</li>
      </ul>
    </article>

    <article class="soft-card">
      <h3 style="font-family:var(--font-serif);font-size:1rem;margin-bottom:0.5rem;">Insights de Negocio</h3>
      <ul style="padding-left:1rem;font-size:0.78rem;color:var(--text-secondary);display:flex;flex-direction:column;gap:0.35rem;">
        <li>Los dos productos más vendidos (Sérum y Protector Solar) tienen riesgo real de quiebre.</li>
        <li>Cuidado Corporal tiene márgenes superiores al 62%, ideal para absorber descuentos.</li>
        <li>El público profesional concentra pedidos múltiples en temporadas de regalo.</li>
      </ul>
    </article>

    <article class="soft-card">
      <h3 style="font-family:var(--font-serif);font-size:1rem;margin-bottom:0.5rem;">Recomendaciones</h3>
      <ul style="padding-left:1rem;font-size:0.78rem;color:var(--text-secondary);display:flex;flex-direction:column;gap:0.35rem;">
        <li>Reponer AUR-001 y AUR-002 de inmediato y lanzar <strong>Email 1 (Estrella)</strong>.</li>
        <li>Impulsar el dúo favorito de Skincare en <strong>Email 2 (Popularidad)</strong>.</li>
        <li>Activar 15% OFF en Cuidado Corporal mediante <strong>Email 3 (Oportunidad)</strong>.</li>
      </ul>
    </article>
  `;
}

document.addEventListener("DOMContentLoaded", () => {
  // Filtros de año globales
  document.querySelectorAll(".soft-pill[data-year]").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".soft-pill[data-year]").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      adminState.yearFilter = btn.dataset.year;
      renderAll();
    });
  });

  // Buscador de tabla
  document.getElementById("adminSearch")?.addEventListener("input", (e) => {
    adminState.search = e.target.value;
    renderAll();
  });

  // Controles dinámicos de la gráfica
  const catSel = document.getElementById("chartCatFilter");
  const metricSel = document.getElementById("chartMetricFilter");
  const peakBtn = document.getElementById("chartPeakOnlyBtn");
  const goalInput = document.getElementById("chartGoalInput");

  catSel?.addEventListener("change", (e) => {
    adminState.chartCategory = e.target.value;
    renderAll();
  });

  metricSel?.addEventListener("change", (e) => {
    adminState.chartMetric = e.target.value;
    // Ajustar meta sugerida al cambiar entre Ingresos y Unidades
    if (goalInput) {
      if (adminState.chartMetric === "unidades") {
        adminState.chartGoal = 30;
        goalInput.step = "5";
      } else {
        adminState.chartGoal = 2000000;
        goalInput.step = "100000";
      }
      goalInput.value = adminState.chartGoal;
    }
    renderAll();
  });

  peakBtn?.addEventListener("click", () => {
    adminState.chartPeakOnly = !adminState.chartPeakOnly;
    peakBtn.classList.toggle("active", adminState.chartPeakOnly);
    renderAll();
  });

  goalInput?.addEventListener("input", (e) => {
    adminState.chartGoal = Number(e.target.value) || 0;
    renderAll();
  });

  loadData();
});
