import { forwardRef } from 'react';
import { formatCurrency, formatDateTime } from '../../utils/helpers';

const STORE_NAME = 'EMPIRE SELECT';
const STORE_CNPJ = '12.345.678/0001-90';
const RECEIPT_WIDTH = 32; // characters per line for 58mm paper

function padLine(left, right) {
  const spaces = RECEIPT_WIDTH - left.length - right.length;
  return left + ' '.repeat(Math.max(1, spaces)) + right;
}

function centerText(text) {
  const totalPad = RECEIPT_WIDTH - text.length;
  const leftPad = Math.floor(totalPad / 2);
  return ' '.repeat(Math.max(0, leftPad)) + text;
}

function separator() {
  return '-'.repeat(RECEIPT_WIDTH);
}

function generateReceiptText(sale) {
  const lines = [];

  // Header
  lines.push(centerText(STORE_NAME));
  lines.push(centerText(`CNPJ: ${STORE_CNPJ}`));
  lines.push('');

  // Sale info
  const saleNumber = sale.id.replace(/\D/g, '').slice(-4) || '0000';
  lines.push(`Venda #${saleNumber}`);
  lines.push(formatDateTime(sale.date || sale.createdAt));
  lines.push('');
  lines.push(`Cliente: ${sale.client}`);

  // Products
  lines.push(separator());
  sale.products.forEach((item) => {
    const name = item.name.length > 20 ? item.name.substring(0, 20) : item.name;
    const priceStr = formatCurrency(item.unitPrice).replace('R$\u00a0', '').replace('R$ ', '');
    const qtyPrice = `${item.quantity}x ${priceStr}`;
    lines.push(padLine(name, qtyPrice));
  });
  lines.push(separator());

  // Delivery info, Discount & Total
  const isDelivery = sale.deliveryType === 'delivery';
  const deliveryFee = sale.deliveryFee || 0;
  const discountValue = sale.discountValue || 0;
  const discountPercent = sale.discountPercent || 0;
  const hasBreakdown = (isDelivery && deliveryFee > 0) || discountValue > 0;

  if (hasBreakdown) {
    const subtotalProducts = sale.total + discountValue - deliveryFee;
    lines.push('');
    lines.push(padLine('Subtotal:', formatCurrency(subtotalProducts)));
    if (discountValue > 0) {
      lines.push(padLine(`Desconto(${discountPercent}%):`, `-${formatCurrency(discountValue)}`));
    }
    if (isDelivery && deliveryFee > 0) {
      lines.push(padLine('Taxa Entrega:', formatCurrency(deliveryFee)));
    }
  }

  const totalStr = formatCurrency(sale.total);
  lines.push('');
  lines.push(padLine('TOTAL:', totalStr));
  lines.push('');

  // Delivery type
  if (isDelivery) {
    lines.push(centerText('*** DELIVERY ***'));
  } else {
    lines.push(centerText('RETIRADA NA LOJA'));
  }
  lines.push('');

  // Payment and employee
  lines.push(`Pagamento: ${sale.paymentMethod}`);
  lines.push('');
  lines.push(`Vendedor: ${sale.employeeName}`);
  lines.push('');

  // Footer
  lines.push(centerText('Obrigado pela preferencia!'));
  lines.push(centerText(STORE_NAME));

  return lines.join('\n');
}

const Receipt = forwardRef(function Receipt({ sale }, ref) {
  if (!sale) return null;

  const receiptText = generateReceiptText(sale);

  return (
    <div
      ref={ref}
      id="receipt-print-area"
      className="receipt-container"
    >
      <pre className="receipt-content">{receiptText}</pre>
    </div>
  );
});

export function printReceipt(sale) {
  // Create a hidden iframe for printing
  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  document.body.appendChild(iframe);

  const receiptText = generateReceiptText(sale);

  const doc = iframe.contentWindow.document;
  doc.open();
  doc.write(`
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <title>Cupom - Empire Select</title>
      <style>
        @page {
          size: 58mm auto;
          margin: 2mm 0;
        }
        * {
          margin: 0;
          padding: 0;
          box-sizing: border-box;
        }
        html, body {
          font-family: 'Courier New', 'Lucida Console', monospace;
          font-size: 10px;
          line-height: 1.4;
          width: 58mm;
          max-width: 58mm;
          overflow: visible;
          height: auto;
          color: #000;
          background: #fff;
        }
        pre {
          white-space: pre-wrap;
          word-break: break-word;
          overflow: visible;
          font-family: inherit;
          font-size: inherit;
          line-height: inherit;
          margin: 0;
          padding: 2mm 3mm;
          width: 100%;
        }
      </style>
    </head>
    <body>
      <pre>${receiptText}</pre>
    </body>
    </html>
  `);
  doc.close();

  // Wait for content to render, then print
  iframe.contentWindow.onafterprint = () => {
    document.body.removeChild(iframe);
  };

  setTimeout(() => {
    iframe.contentWindow.focus();
    iframe.contentWindow.print();
    // Fallback removal after 60s if onafterprint doesn't fire
    setTimeout(() => {
      if (document.body.contains(iframe)) {
        document.body.removeChild(iframe);
      }
    }, 60000);
  }, 250);
}

export default Receipt;
