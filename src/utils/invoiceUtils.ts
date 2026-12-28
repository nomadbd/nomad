import { Order } from './messageUtils';

type PrintableItem = Order['items'][number] & {
  name?: string;
  sku?: string | null;
  unit_id?: string | null;
};

const escapeHtml = (value: unknown) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const formatItemMeta = (item: PrintableItem) => {
  const parts: string[] = [];
  if (item.sku) parts.push(`SKU: ${escapeHtml(String(item.sku).toUpperCase())}`);
  if (item.unit_id) parts.push(`UNIT: ${escapeHtml(String(item.unit_id).slice(0, 8).toUpperCase())}`);
  if (item.size) parts.push(`SIZE: ${escapeHtml(String(item.size).toUpperCase())}`);
  if (item.color) parts.push(`COLOR: ${escapeHtml(String(item.color).toUpperCase())}`);
  parts.push(`QTY: ${Number(item.quantity || 1)} x ৳${Number(item.price || 0)}`);
  return parts.join(' | ');
};

export const printInvoice = (placedOrderDetails: Record<string, unknown> | null | undefined) => {
  if (!placedOrderDetails) return;

  const now = new Date();
  const formattedDate = now.toLocaleDateString('en-CA');
  const formattedTime = now.toLocaleTimeString('en-US', {
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
  });

  const customerEmail = String(
    placedOrderDetails.customerEmail || placedOrderDetails.email || ''
  );
  const rawItems = Array.isArray(placedOrderDetails.items)
    ? (placedOrderDetails.items as PrintableItem[])
    : [];

  const itemsHtml = rawItems
    .map((item) => {
      const title = escapeHtml(item.name || item.product_name || '');
      const qty = Number(item.quantity || 1);
      const price = Number(item.price || 0);
      return `
        <tr>
          <td style="padding: 14px 0; border-bottom: 1px solid #eee; font-size: 11px; letter-spacing: 0.5px; line-height: 1.6; color: #000 !important;">
            <strong style="color: #000 !important; display: block; margin-bottom: 4px;">${title.toUpperCase()}</strong>
            <div style="color: #555; font-size: 10px; letter-spacing: 0.4px; text-transform: uppercase;">
              ${formatItemMeta(item)}
            </div>
          </td>
          <td style="padding: 14px 0; border-bottom: 1px solid #eee; font-size: 11px; text-align: right; font-family: monospace; vertical-align: bottom; color: #000 !important;">৳${price * qty}</td>
        </tr>
      `;
    })
    .join('');

  document.getElementById('nomad-universal-print-area')?.remove();
  document.getElementById('nomad-universal-print-style')?.remove();

  const printContainer = document.createElement('div');
  printContainer.id = 'nomad-universal-print-area';

  const customerName = escapeHtml(
    placedOrderDetails.customerName || 'GUEST'
  ).toUpperCase();
  const orderId = escapeHtml(placedOrderDetails.orderId || '');
  const customerPhone = escapeHtml(placedOrderDetails.customerPhone || '');
  const shippingAddress = escapeHtml(
    placedOrderDetails.shippingAddress || ''
  ).toUpperCase();

  printContainer.innerHTML = `
    <div class="header">NOMAD</div>
    <div class="sub-header">ORDER SUMMARY</div>

    <table class="info-table">
      <tr>
        <td style="width: 52%; padding: 4px 0; vertical-align: top; color: #000 !important; font-size: 11px; letter-spacing: 0.4px;">
          <span style="color: #666; font-size: 9px; letter-spacing: 1.5px; font-weight: bold; display: block; margin-bottom: 4px;">SHIPPING TO</span>
          <strong style="color: #000 !important; font-weight: 700;">${customerName}</strong>
        </td>
        <td style="width: 48%; text-align: right; padding: 4px 0; vertical-align: top; color: #000 !important; font-size: 11px; letter-spacing: 0.5px;">
          <div style="margin-bottom: 4px;">
            <strong style="color: #000 !important;">ORDER ID:</strong> #${orderId}
          </div>
          <div>
            <strong style="color: #000 !important;">DATE:</strong> ${formattedDate} &nbsp;&nbsp; <strong style="color: #000 !important;">TIME:</strong> ${formattedTime}
          </div>
        </td>
      </tr>
      <tr>
        <td style="padding: 3px 0; vertical-align: top; color: #000 !important; font-size: 11px; letter-spacing: 0.4px;">${customerPhone}</td>
        <td style="text-align: right; padding: 3px 0; vertical-align: top; color: #000 !important; font-size: 11px; letter-spacing: 0.5px;">
          <strong style="color: #000 !important;">PAYMENT:</strong> CASH ON DELIVERY
        </td>
      </tr>
      ${
        customerEmail
          ? `
      <tr>
        <td style="padding: 3px 0; vertical-align: top; color: #000 !important; font-size: 11px; letter-spacing: 0.3px;">${escapeHtml(customerEmail)}</td>
        <td style="text-align: right; padding: 3px 0; vertical-align: top; color: #000 !important; font-size: 11px; letter-spacing: 0.5px;">
          <strong style="color: #ff0000; letter-spacing: 1px;">STATUS: UNPAID / DUE</strong>
        </td>
      </tr>
      `
          : ''
      }
      <tr>
        <td style="padding: 3px 0; vertical-align: top; color: #000 !important; font-size: 11px; letter-spacing: 0.3px; line-height: 1.45; max-width: 320px;">${shippingAddress}</td>
        <td style="text-align: right; padding: 3px 0; vertical-align: top; color: #000 !important; font-size: 11px; letter-spacing: 0.5px;">
          ${!customerEmail ? `<strong style="color: #ff0000; letter-spacing: 1px;">STATUS: UNPAID / DUE</strong>` : ''}
        </td>
      </tr>
    </table>

    <table class="items-table">
      <thead>
        <tr>
          <th style="text-align: left; padding-bottom: 12px; border-bottom: 1.5px solid #000; font-size: 11px; letter-spacing: 1px; color: #000 !important;">DESCRIPTION</th>
          <th style="text-align: right; padding-bottom: 12px; border-bottom: 1.5px solid #000; font-size: 11px; letter-spacing: 1px; color: #000 !important;">TOTAL</th>
        </tr>
      </thead>
      <tbody>${itemsHtml}</tbody>
    </table>

    <table class="summary-table">
      <tr><td style="color: #000 !important;">SUBTOTAL</td><td style="text-align: right; font-family: monospace; color: #000 !important;">৳${Number(placedOrderDetails.subtotal || 0)}</td></tr>
      <tr><td style="color: #000 !important;">SHIPPING</td><td style="text-align: right; font-family: monospace; color: #000 !important;">৳${Number(placedOrderDetails.deliveryCharge || 0)}</td></tr>
      <tr><td style="color: #000 !important;">VAT</td><td style="text-align: right; font-family: monospace; color: #000 !important;">৳${Number(placedOrderDetails.vatAmount || 0)}</td></tr>
      <tr style="font-weight: bold; font-size: 13px; color: #ff0000;">
        <td style="padding-top: 12px; border-top: 1px solid #000; letter-spacing: 1px;">AMOUNT DUE</td>
        <td style="text-align: right; padding-top: 12px; border-top: 1px solid #000; font-family: monospace;">৳${Number(placedOrderDetails.grandTotal || 0)}</td>
      </tr>
    </table>

    <div class="disclaimer">
      This order summary reflects details submitted at checkout and does not constitute a final tax invoice or dispatch commitment. Subject to verification, availability, and correction of any inadvertent errors.
    </div>
  `;

  const styleSheet = document.createElement('style');
  styleSheet.id = 'nomad-universal-print-style';
  styleSheet.innerHTML = `
    @media print {
      @page { margin: 0; }
      html, body {
        position: static !important;
        top: auto !important;
        left: auto !important;
        width: auto !important;
        height: auto !important;
        overflow: visible !important;
        background: #fff !important;
        color: #000 !important;
        margin: 0 !important;
        padding: 0 !important;
      }
      body > *:not(#nomad-universal-print-area):not(#nomad-universal-print-style) {
        display: none !important;
      }
      #nomad-universal-print-area {
        display: block !important;
        position: static !important;
        width: 100% !important;
        background: #fff !important;
        color: #000 !important;
        padding: 44px 36px 36px 36px !important;
        box-sizing: border-box !important;
        font-family: 'Noto Sans Bengali', 'Hind Siliguri', sans-serif !important;
      }
      .header { text-align: center !important; margin-bottom: 10px !important; letter-spacing: 6px !important; font-weight: bold !important; font-size: 22px !important; color: #000 !important; }
      .sub-header { text-align: center !important; font-size: 10px !important; letter-spacing: 3px !important; color: #666 !important; margin-bottom: 40px !important; text-transform: uppercase !important; }
      .info-table { width: 100% !important; margin-bottom: 35px !important; font-size: 11px !important; letter-spacing: 0.4px !important; border-collapse: collapse !important; }
      .items-table { width: 100% !important; border-collapse: collapse !important; margin-bottom: 35px !important; }
      .summary-table { width: 40% !important; margin-left: auto !important; font-size: 11px !important; line-height: 2 !important; letter-spacing: 0.5px !important; margin-bottom: 50px !important; }
      .disclaimer { font-size: 9px !important; color: #777 !important; line-height: 1.6 !important; text-align: center !important; border-top: 1px solid #eee !important; padding-top: 20px !important; letter-spacing: 0.4px !important; }
    }
    @media screen {
      #nomad-universal-print-area { display: none !important; }
    }
  `;

  document.body.appendChild(printContainer);
  document.head.appendChild(styleSheet);

  let cleanedUp = false;
  const cleanup = () => {
    if (cleanedUp) return;
    cleanedUp = true;
    window.removeEventListener('afterprint', cleanup);
    document.getElementById('nomad-universal-print-area')?.remove();
    document.getElementById('nomad-universal-print-style')?.remove();
  };

  window.addEventListener('afterprint', cleanup);

  requestAnimationFrame(() => {
    setTimeout(() => {
      window.print();
      setTimeout(cleanup, 20000);
    }, 500);
  });
};

const buildSingleInvoiceHtml = (order: Order) => {
  const items = order.items as PrintableItem[];
  const subtotal = items.reduce((sum, item) => sum + Number(item.price || 0) * Number(item.quantity || 1), 0);
  const deliveryCharge = Number(order.delivery_charge || 0);
  const vat = Number(order.vat_amount || 0);

  const dateObj = new Date(order.created_at);
  const dateStr = dateObj.toLocaleDateString('en-CA');
  const timeStr = dateObj.toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit' });
  const paymentMethodText = escapeHtml(order.payment_status?.toUpperCase() || 'CASH ON DELIVERY');

  return `
    <div class="invoice-page">
      <div class="header">
        <h1>N O M A D</h1>
        <h2>ORDER SUMMARY</h2>
      </div>
      <div class="top-section">
        <div class="shipping-info">
          <div class="small-title">SHIPPING TO</div>
          <p class="bold" style="text-transform: uppercase;">${escapeHtml(order.customer_name || 'GUEST CUSTOMER')}</p>
          <p>${escapeHtml(order.customer_phone || '')}</p>
          ${order.customer_email ? `<p>${escapeHtml(order.customer_email)}</p>` : ''}
          <p style="text-transform: uppercase; white-space: pre-wrap;">${escapeHtml(order.shipping_address || '')}</p>
        </div>
        <div class="order-info">
          <p><span class="bold">ORDER ID:</span> #${escapeHtml(order.id)}</p>
          <p><span class="bold">DATE:</span> ${dateStr} &nbsp;&nbsp; <span class="bold">TIME:</span> ${timeStr}</p>
          <p><span class="bold">PAYMENT:</span> ${paymentMethodText}</p>
          <p class="bold text-red" style="margin-top: 6px;">STATUS: ${escapeHtml(order.status.toUpperCase())}</p>
        </div>
      </div>
      <div class="table-header">
        <div>DESCRIPTION</div>
        <div>TOTAL</div>
      </div>
      ${
        items.length > 0
          ? items
              .map((item) => {
                const qty = Number(item.quantity || 1);
                const price = Number(item.price || 0);
                return `
                  <div class="item-row">
                    <div class="item-details">
                      <span class="bold" style="text-transform: uppercase;">${escapeHtml(item.product_name)}</span>
                      <span class="item-meta">${formatItemMeta(item)}</span>
                    </div>
                    <div style="font-weight: 600; white-space: nowrap;">৳${price * qty}</div>
                  </div>
                `;
              })
              .join('')
          : '<div style="margin-bottom: 15px;">No item details available.</div>'
      }
      <div class="totals-section">
        <div class="totals-table">
          <div class="totals-row">
            <span>SUBTOTAL</span>
            <span>৳${subtotal > 0 ? subtotal : Number(order.total_amount || 0) - deliveryCharge - vat}</span>
          </div>
          <div class="totals-row">
            <span>SHIPPING</span>
            <span>৳${deliveryCharge}</span>
          </div>
          ${vat > 0 ? `<div class="totals-row"><span>VAT</span><span>৳${vat}</span></div>` : ''}
          <div class="totals-border"></div>
          <div class="totals-row grand-total text-red">
            <span>AMOUNT DUE</span>
            <span>৳${Number(order.total_amount || 0)}</span>
          </div>
        </div>
      </div>
      <div class="footer">This order summary reflects details submitted at checkout and does not constitute a final tax invoice or dispatch commitment. Subject to verification, availability, and correction of any inadvertent errors.</div>
    </div>
  `;
};

const invoiceStyles = `
  @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700&family=Noto+Sans+Bengali:wght@400;600;700&display=swap');
  body { font-family: 'Inter', 'Noto Sans Bengali', sans-serif; color: #000; margin: 0; padding: 0; font-size: 11px; line-height: 1.5; background-color: #fff; }
  .invoice-page { padding: 30px; max-width: 800px; width: 100%; margin: 0 auto; box-sizing: border-box; page-break-after: always; break-after: page; page-break-inside: avoid; }
  .invoice-page:last-child { page-break-after: auto; break-after: auto; }
  .header { text-align: center; margin-bottom: 40px; }
  .header h1 { font-size: 20px; letter-spacing: 6px; margin: 0 0 5px 0; font-weight: 700; }
  .header h2 { font-size: 9px; letter-spacing: 2px; margin: 10px 0 0 0; color: #555; text-transform: uppercase; font-weight: 600;}
  .top-section { display: flex; justify-content: space-between; gap: 20px; margin-bottom: 30px; flex-wrap: wrap; }
  .shipping-info { flex: 1; min-width: 220px; }
  .order-info { text-align: right; flex: 1; min-width: 250px; }
  .shipping-info p, .order-info p { margin: 3px 0; word-break: break-word; }
  .bold { font-weight: 700; }
  .small-title { font-size: 10px; font-weight: 700; margin-bottom: 8px; text-transform: uppercase; }
  .text-red { color: #d93025; }
  .table-header { display: flex; justify-content: space-between; border-bottom: 2px solid #000; padding-bottom: 8px; margin-bottom: 15px; font-weight: 700; font-size: 11px; text-transform: uppercase; }
  .item-row { display: flex; justify-content: space-between; gap: 15px; margin-bottom: 15px; }
  .item-details { display: flex; flex-direction: column; flex: 1; }
  .item-meta { color: #555; font-size: 10px; margin-top: 4px; text-transform: uppercase; }
  .totals-section { display: flex; justify-content: flex-end; margin-top: 30px; }
  .totals-table { width: 100%; max-width: 300px; }
  .totals-row { display: flex; justify-content: space-between; margin-bottom: 8px; font-size: 11px; text-transform: uppercase; }
  .totals-border { border-top: 1px solid #000; margin: 10px 0; }
  .grand-total { font-weight: 700; font-size: 12px; }
  .footer { margin-top: 50px; text-align: center; font-size: 9px; color: #333; line-height: 1.5; }
  @media print { @page { margin: 0; } body { width: 100% !important; max-width: 100% !important; padding: 0 !important; margin: 0 !important; } .invoice-page { padding: 1cm !important; } }
`;

export const handlePrintInvoice = (
  order: Order,
  showToast: (message: string, type: 'success' | 'error') => void
) => {
  const printWindow = window.open('', '_blank', 'width=850,height=900,left=150,top=50');
  if (!printWindow) {
    showToast('Please allow pop-ups in your browser to print the invoice.', 'error');
    return;
  }

  const htmlContent = `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Invoice #${escapeHtml(order.id.slice(0, 8))}</title>
      <style>${invoiceStyles}</style>
    </head>
    <body>
      ${buildSingleInvoiceHtml(order)}
      <script>
        window.onload = function() {
          setTimeout(function() { window.print(); }, 200);
          window.onafterprint = function() { window.close(); };
        }
      </script>
    </body>
    </html>
  `;

  printWindow.document.open();
  printWindow.document.write(htmlContent);
  printWindow.document.close();
  printWindow.focus();
};

export const handlePrintBulkInvoices = (
  ordersToPrint: Order[],
  showToast: (message: string, type: 'success' | 'error') => void
) => {
  if (ordersToPrint.length === 0) {
    showToast('No orders available to print.', 'error');
    return;
  }

  const printWindow = window.open('', '_blank', 'width=850,height=900,left=150,top=50');
  if (!printWindow) {
    showToast('Please allow pop-ups in your browser to print invoices.', 'error');
    return;
  }

  const htmlContent = `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Bulk Invoices (${ordersToPrint.length})</title>
      <style>${invoiceStyles}</style>
    </head>
    <body>
      ${ordersToPrint.map(buildSingleInvoiceHtml).join('')}
      <script>
        window.onload = function() {
          setTimeout(function() { window.print(); }, 200);
          window.onafterprint = function() { window.close(); };
        }
      </script>
    </body>
    </html>
  `;

  printWindow.document.open();
  printWindow.document.write(htmlContent);
  printWindow.document.close();
  printWindow.focus();
};
