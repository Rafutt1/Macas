// ============================================================
//  /checkout — Maca Peruana · Healthy Superfoods
//  Carrito multi-producto validado en SERVIDOR.
//  Reglas de envío: GRATIS desde $1,000 MXN de subtotal,
//  o si el carrito incluye el Pack Trilogía. Si no: $130.
//  Variables de entorno en Netlify: MP_ACCESS_TOKEN
// ============================================================

// ⚙️ Si cambias precios, cámbialos TAMBIÉN en index.html (const PRODUCTS)
const PRODUCTS = {
  am500: { nombre: "Maca Amarilla Orgánica 500 g", precio: 225, bolsas: 1 },
  am1k:  { nombre: "Maca Amarilla Orgánica 1 kg",  precio: 360, bolsas: 1 },
  ne500: { nombre: "Maca Negra Orgánica 500 g",    precio: 275, bolsas: 1 },
  ne1k:  { nombre: "Maca Negra Orgánica 1 kg",     precio: 500, bolsas: 1 },
  ro500: { nombre: "Maca Roja Orgánica 500 g",     precio: 265, bolsas: 1 },
  pack3: { nombre: "Pack Trilogía Andina (Amarilla 1 kg + Negra 1 kg + Roja 500 g)",
           precio: 1000, bolsas: 3, envioGratis: true },
  prueba:{ nombre: "PRUEBA — Maca (no surtir)",    precio: 10,  bolsas: 1, envioGratis: true },
};

const ENVIO = 130;
const ENVIO_GRATIS_DESDE = 1000;

// URL del sitio: Netlify la inyecta sola (funciona en .netlify.app y
// en el dominio propio cuando lo agregues, sin tocar nada).
const SITE_URL = process.env.URL || "https://macapremium.netlify.app";

export default async (req) => {
  if (req.method !== "POST") {
    return new Response("Method not allowed", { status: 405 });
  }

  let body;
  try {
    body = await req.json();
  } catch {
    return json({ error: "JSON inválido" }, 400);
  }

  // Validar carrito: [{ sku, qty }]
  const carrito = Array.isArray(body.carrito) ? body.carrito : [];
  const lineas = [];
  for (const item of carrito) {
    const p = PRODUCTS[String(item.sku)];
    const qty = Math.floor(Number(item.qty));
    if (!p || !Number.isFinite(qty) || qty < 1 || qty > 10) continue;
    lineas.push({ sku: String(item.sku), ...p, qty });
  }
  if (!lineas.length) return json({ error: "El carrito está vacío" }, 400);

  const c = body.cliente || {};
  const requeridos = ["nombre", "telefono", "email", "calle", "colonia", "ciudad", "estado", "cp"];
  for (const campo of requeridos) {
    if (!String(c[campo] || "").trim()) {
      return json({ error: `Falta el campo: ${campo}` }, 400);
    }
  }

  const subtotal = lineas.reduce((s, l) => s + l.precio * l.qty, 0);
  const gratis = subtotal >= ENVIO_GRATIS_DESDE || lineas.some((l) => l.envioGratis);
  const envio = gratis ? 0 : ENVIO;
  const total = subtotal + envio;
  const totalBolsas = lineas.reduce((s, l) => s + l.bolsas * l.qty, 0);
  const referencia = "MAC-" + Date.now();

  // Resumen legible para la Sheet / Telegram, ej:
  // "Maca: 2× Amarilla 1 kg, 1× Pack Trilogía Andina"
  const resumen = "Maca: " + lineas
    .map((l) => l.qty + "× " + l.nombre.replace("Maca ", "").replace(" Orgánica", ""))
    .join(", ");

  const items = lineas.map((l) => ({
    title: l.nombre,
    quantity: l.qty,
    unit_price: l.precio,
    currency_id: "MXN",
  }));
  if (envio > 0) {
    items.push({
      title: "Envío a domicilio (paquetería)",
      quantity: 1,
      unit_price: envio,
      currency_id: "MXN",
    });
  }

  const preference = {
    items,
    payer: {
      name: c.nombre,
      email: c.email,
      phone: { number: String(c.telefono) },
    },
    back_urls: {
      success: `${SITE_URL}/gracias.html?monto=${total}&ref=${referencia}`,
      pending: `${SITE_URL}/gracias.html?monto=${total}&ref=${referencia}&pendiente=1`,
      failure: `${SITE_URL}/?pago=fallido`,
    },
    auto_return: "approved",
    notification_url: `${SITE_URL}/.netlify/functions/webhook`,
    external_reference: referencia,
    statement_descriptor: "HEALTHYSUPERFOODS",
    metadata: {
      producto: resumen,
      bolsas: totalBolsas,
      subtotal,
      envio,
      total,
      nombre: c.nombre,
      telefono: c.telefono,
      email: c.email,
      calle: c.calle,
      colonia: c.colonia,
      ciudad: c.ciudad,
      estado: c.estado,
      cp: c.cp,
      referencias: c.referencias || "",
    },
  };

  const resp = await fetch("https://api.mercadopago.com/checkout/preferences", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${process.env.MP_ACCESS_TOKEN}`,
    },
    body: JSON.stringify(preference),
  });

  if (!resp.ok) {
    const detalle = await resp.text();
    console.error("Error MP:", detalle);
    return json({ error: "No se pudo crear el pago. Intenta de nuevo." }, 502);
  }

  const data = await resp.json();
  return json({ init_point: data.init_point, referencia });
};

function json(obj, status = 200) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}
