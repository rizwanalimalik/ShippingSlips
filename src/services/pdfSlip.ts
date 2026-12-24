import { Platform } from 'react-native';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { SlipData } from '../types';

function escapeHtml(value: string | number | undefined): string {
  const str = String(value ?? '');
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function buildSlipHtml(slip: SlipData): string {
  const tracking = slip.trackingNumber || `LOCAL-${slip.orderRef}`;
  const isCod = slip.codAmount > 0;
  const dateStr = new Date().toLocaleDateString('en-PK', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
  });

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <style>
    @page {
      size: A5 portrait;
      margin: 12mm;
    }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
      color: #111;
      margin: 0;
      padding: 0;
    }
    .slip {
      border: 2px solid #000;
      padding: 14px;
    }
    .header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-bottom: 2px solid #000;
      padding-bottom: 10px;
      margin-bottom: 10px;
    }
    .brand {
      font-size: 20px;
      font-weight: 900;
      letter-spacing: 0.5px;
    }
    .brand-sub {
      font-size: 11px;
      color: #444;
    }
    .badge {
      background: #000;
      color: #fff;
      padding: 6px 12px;
      font-weight: 800;
      font-size: 14px;
      border-radius: 4px;
    }
    .tracking-box {
      text-align: center;
      border: 1.5px dashed #000;
      padding: 10px;
      margin-bottom: 12px;
      background: #fafafa;
    }
    .tracking-label {
      font-size: 10px;
      text-transform: uppercase;
      letter-spacing: 1px;
      color: #555;
    }
    .tracking-num {
      font-size: 22px;
      font-weight: 800;
      letter-spacing: 2px;
      margin-top: 2px;
      font-family: monospace;
    }
    .grid {
      display: flex;
      gap: 12px;
      margin-bottom: 12px;
    }
    .box {
      flex: 1;
      border: 1px solid #333;
      padding: 10px;
    }
    .box-title {
      font-size: 10px;
      font-weight: 800;
      text-transform: uppercase;
      background: #eee;
      padding: 3px 6px;
      margin: -10px -10px 8px -10px;
      border-bottom: 1px solid #333;
    }
    .row {
      font-size: 12px;
      margin-bottom: 4px;
      line-height: 1.35;
    }
    .strong {
      font-weight: 700;
    }
    .cod-box {
      border: 2px solid #000;
      padding: 10px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 10px;
    }
    .cod-amount {
      font-size: 20px;
      font-weight: 900;
    }
    .meta {
      font-size: 11px;
      border-top: 1px solid #ccc;
      padding-top: 8px;
      color: #333;
    }
  </style>
</head>
<body>
  <div class="slip">
    <div class="header">
      <div>
        <div class="brand">LEOPARDS COURIER</div>
        <div class="brand-sub">Generated: ${escapeHtml(dateStr)} | Order #${escapeHtml(slip.orderRef)}</div>
      </div>
      <div class="badge">${isCod ? 'COD' : 'NON-COD'}</div>
    </div>

    <div class="tracking-box">
      <div class="tracking-label">Tracking / CN Number</div>
      <div class="tracking-num">${escapeHtml(tracking)}</div>
    </div>

    <div class="grid">
      <div class="box">
        <div class="box-title">Consignee (To)</div>
        <div class="row strong">${escapeHtml(slip.consigneeName)}</div>
        <div class="row">Phone: ${escapeHtml(slip.consigneePhone)}</div>
        <div class="row">City: <span class="strong">${escapeHtml(slip.destinationCity)}</span></div>
        <div class="row">${escapeHtml(slip.consigneeAddress)}</div>
      </div>
      <div class="box">
        <div class="box-title">Shipper (From)</div>
        <div class="row strong">${escapeHtml(slip.shipperName)}</div>
        <div class="row">Phone: ${escapeHtml(slip.shipperPhone || '-')}</div>
        <div class="row">Origin: <span class="strong">${escapeHtml(slip.originCity)}</span></div>
        <div class="row">${escapeHtml(slip.shipperAddress || '-')}</div>
      </div>
    </div>

    <div class="cod-box">
      <div>
        <div class="row"><span class="strong">Pieces:</span> ${escapeHtml(slip.pieces)} &nbsp;|&nbsp; <span class="strong">Weight:</span> ${escapeHtml(slip.weightGrams)}g</div>
        ${slip.itemsSummary ? `<div class="row"><span class="strong">Items:</span> ${escapeHtml(slip.itemsSummary)}</div>` : ''}
      </div>
      <div class="cod-amount">PKR ${escapeHtml(Math.round(slip.codAmount).toLocaleString())}</div>
    </div>

    ${
      slip.specialInstructions
        ? `<div class="meta"><span class="strong">Instructions:</span> ${escapeHtml(slip.specialInstructions)}</div>`
        : ''
    }
  </div>
</body>
</html>`;
}

function printHtmlOnWeb(html: string): void {
  const win = window.open('', '_blank', 'width=800,height=900');
  if (win) {
    win.document.open();
    win.document.write(html);
    win.document.close();
    win.focus();
    setTimeout(() => {
      win.print();
    }, 250);
    return;
  }

  // Fallback if popup was blocked: hidden iframe
  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  iframe.srcdoc = html;
  iframe.onload = () => {
    iframe.contentWindow?.focus();
    iframe.contentWindow?.print();
    setTimeout(() => iframe.remove(), 1000);
  };
  document.body.appendChild(iframe);
}

export async function generateAndShareSlipPdf(slip: SlipData): Promise<string> {
  const html = buildSlipHtml(slip);

  if (Platform.OS === 'web') {
    printHtmlOnWeb(html);
    return 'printed';
  }

  const { uri } = await Print.printToFileAsync({ html });

  const canShare = await Sharing.isAvailableAsync();
  if (canShare) {
    await Sharing.shareAsync(uri, {
      mimeType: 'application/pdf',
      dialogTitle: `Leopards Slip - #${slip.orderRef}`,
      UTI: 'com.adobe.pdf',
    });
  }

  return uri;
}
