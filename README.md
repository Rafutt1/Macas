# Sitio Maca Peruana · Healthy Superfoods
Carrito multi-producto + Checkout Pro de Mercado Pago + Sheet unificada v3

## Precios (cámbialos en DOS archivos: index.html y netlify/functions/checkout.js)
| SKU | Producto | Precio |
|---|---|---|
| am500 | Maca Amarilla 500 g | $225 |
| am1k  | Maca Amarilla 1 kg  | $360 |
| ne500 | Maca Negra 500 g    | $275 |
| ne1k  | Maca Negra 1 kg     | $500 |
| ro500 | Maca Roja 500 g     | $265 |
| pack3 | Pack Trilogía (Amarilla 1 kg + Negra 1 kg + Roja 500 g) | $1,000 (antes $1,125) + envío gratis |
| prueba| Oculto, con ?prueba o /prueba | $10 |

**Envío:** $130 fijo · GRATIS desde $1,000 de subtotal o con el Pack Trilogía.
Constantes: ENVIO y ENVIO_GRATIS_DESDE (en ambos archivos).

## Instalación (igual que matcha)
1. GitHub: repo nuevo `maca-site` → sube el CONTENIDO de esta carpeta a la raíz.
2. Netlify: Add new site → Import from GitHub → variables:
   - MP_ACCESS_TOKEN  (el mismo de siempre)
   - SHEETS_WEBAPP_URL (la MISMA URL /exec del script unificado v3)
3. La Sheet NO necesita cambios: el webhook manda el campo `producto`
   con el resumen del carrito, ej. "Maca: 2× Amarilla 1 kg, 1× Pack Trilogía Andina",
   y el script v3 lo registra y notifica con ese nombre.
4. Dominio sugerido: CNAME `maca` → tu-sitio.netlify.app y agregar
   maca.healthysuperfoods.mx en Netlify → Domain settings.
5. Prueba: /prueba → producto de $10 → verificar Sheet + Telegram + correo.

Referencias de pedidos de maca: MAC-...
