# ✿ Aurea Colombia — Data Commerce Challenge

MVP funcional de comercio electrónico, analítica comercial y email marketing para **Aurea Colombia**, una marca ficticia de cosmética botánica colombiana (Skincare, Maquillaje y Cuidado Corporal) con precios en pesos colombianos (COP).

Desarrollado íntegramente con **HTML5 semántico, CSS3 puro (Flexbox y Grid) y JavaScript vanilla** (`fetch`, `async/await`, `try/catch`, `reduce`, `sort`), sin frameworks ni librerías externas.

---

## 📁 Estructura del Proyecto

```text
data-commerce/
├── index.html               # Tienda virtual con catálogo dinámico y carrito interactivo
├── admin.html               # Dashboard ejecutivo con KPIs, gráfica dinámica y alertas
├── README.md                # Documentación del proyecto
├── css/
│   └── styles.css           # Estilos Editorial Blush (mobile-first, responsive desde 320px)
├── js/
│   ├── app.js               # Lógica de la tienda, filtros, carrito y respaldo de imágenes
│   └── admin.js             # Cálculos de negocio, gráfica dinámica con meta y tooltips
├── data/
│   ├── inventario.json      # 15 productos con costos, precios de venta, stock y proveedores
│   └── ventas.json          # 300 registros históricos (2025–2026) con picos estacionales
├── img/
│   ├── hero-aurea.jpg       # Banner principal (acepta .jpg, .png o .webp)
│   └── AUR-001.jpg ...      # Fotos de productos por ID (con respaldo automático a SVG)
└── emails/
    ├── email-01.html        # Campaña 1: Producto Estrella (Sérum Vitamina C)
    ├── email-02.html        # Campaña 2: Recomendación por Popularidad (Rutina diaria)
    └── email-03.html        # Campaña 3: Categoría con Oportunidad (Cuidado Corporal 15% OFF)
```

---

## 📊 Datasets y Validación de Calidad

* **`data/inventario.json` (15 SKUs):** 5 productos de *Skincare*, 5 de *Maquillaje* y 5 de *Cuidado Corporal*, con `id_producto` único (`AUR-001` a `AUR-015`), 4 proveedores locales y regla `valor_venta > valor_compra`.
* **`data/ventas.json` (300 transacciones):** historial desde **enero de 2025 hasta noviembre de 2026** cumpliendo `total = cantidad * valor_unitario`, sin duplicados ni valores negativos, simulando picos en las principales fechas comerciales de Colombia:
  * **Día de la Mujer** (marzo)
  * **Día de la Madre** (mayo)
  * **Amor y Amistad** (septiembre)
  * **Black Friday** (noviembre)
  * **Navidad** (diciembre)

---

## ✨ Funcionalidades Principales

### 1. Tienda Virtual (`index.html`)
* Carga dinámica del catálogo desde JSON con `fetch`.
* Filtros por categoría, barra de búsqueda por nombre/ingrediente y ordenamiento por popularidad o precio.
* Etiquetas automáticas de **★ Más vendido** (Top 3 histórico) y **¡Quedan X!** para productos con stock crítico (≤ 10 uds).
* Carrito de compras lateral con control de cantidades, validación de stock disponible y cálculo de total en COP.
* Carga automática de fotografías desde `img/` (`.jpg`, `.png`, `.webp`) con respaldo automático a ilustraciones SVG.

### 2. Dashboard Ejecutivo (`admin.html`)
* **Filtros globales por año:** `2025 – 2026`, `2025` y `2026`.
* **Tarjetas KPI:** Ventas Totales, Utilidad Bruta, Margen Global (con gráfico donut en CSS puro y curva sparkline en SVG), Categoría Líder y Ticket Promedio.
* **Top 3 Productos por Ingresos:** tarjetas destacadas con anillos circulares de margen bruto y estado de inventario.
* **Gráfica Mensual Dinámica:**
  * Filtros independientes por categoría y métrica (*Ingresos COP* o *Unidades*).
  * Botón para aislar **Solo fechas pico**.
  * **Meta mensual editable** con línea punteada horizontal y contador automático de meses que cumplieron el objetivo.
  * Tooltip interactivo al pasar el cursor sobre cada barra.
* **Alertas de Inventario Bajo** (≤ 10 uds) y **Proyección Simple de Demanda (7 días)** basada en el promedio diario del periodo (estimación simple, no modelo predictivo avanzado).
* **Tabla completa de rentabilidad** con buscador en vivo y **Resumen Ejecutivo**.

### 3. Campañas de Email Marketing (`emails/`)
Cada correo HTML incluye ficha de campaña (Asunto, Preheader e Insight real) y botón CTA directo a la tienda:
1. **`email-01.html` (Producto Estrella):** destaca el *Sérum Vitamina C & Café Verde* (`AUR-001`), #1 en ingresos ($9.010.000 COP y 106 uds) con alerta de últimas unidades.
2. **`email-02.html` (Popularidad):** impulsa la rutina diaria más repetida por la comunidad (*Protector Solar Mineral SPF 50+* + *Crema Hidratante de Aguacate*).
3. **`email-03.html` (Oportunidad):** activa un **15% OFF** (`AUREA15`) en *Cuidado Corporal*, la categoría con mayores márgenes (>62%) y 200 unidades en inventario disponible.

---

## 🚀 Cómo Ejecutar en Local

Debido a que el proyecto utiliza `fetch()` para leer los archivos JSON locales, debe abrirse a través de un servidor local (no haciendo doble clic directo en el archivo HTML):

### Opción A — Visual Studio Code (Live Server)
1. Abre la carpeta `data-commerce/` en **VS Code**.
2. Haz clic derecho sobre `index.html` o `admin.html` y selecciona **Open with Live Server**.

### Opción B — Python (desde la terminal)
```bash
cd data-commerce
python -m http.server 8000
```
Luego abre en tu navegador:
* Tienda: `http://localhost:8000/index.html`
* Dashboard: `http://localhost:8000/admin.html`

---

## 📈 Resumen Ejecutivo (Periodo 2025 – 2026)

* **Ventas totales:** $39.821.000 COP (596 unidades en 300 pedidos).
* **Utilidad bruta:** $23.037.000 COP (**57,9%** de margen promedio).
* **Producto estrella:** *Sérum Vitamina C & Café Verde* (`AUR-001`) con $9.010.000 COP y 106 unidades vendidas.
* **Hallazgo clave:** las fechas especiales en Colombia concentran el **54,6%** de los ingresos totales, mientras que *Cuidado Corporal* acumula **200 unidades** en bodega con márgenes superiores al **62%**, convirtiéndose en la principal oportunidad para campañas promocionales.
