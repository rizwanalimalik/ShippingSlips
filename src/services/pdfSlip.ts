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
  const dateStr = new Date().toISOString().slice(0, 10);
  const codFormatted = isCod
    ? `PKR ${slip.codAmount.toLocaleString('en-PK', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
    : 'PKR 0.00';
  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=110x110&data=${encodeURIComponent(tracking)}`;
  const barcodeUrl = `https://bwipjs-api.metafloor.com/?bcid=code128&text=${encodeURIComponent(tracking)}&scale=2&height=10&includetext=false`;
  const shareText = [
    `LEOPARDS COURIER - OVERNIGHT`,
    `Tracking #: ${tracking}`,
    `Order ID: #${slip.orderRef}`,
    `COD Amount: ${codFormatted}`,
    `Consignee: ${slip.consigneeName}`,
    `Contact: ${slip.consigneePhone}`,
    `Destination: ${slip.destinationCity}`,
    `Address: ${slip.consigneeAddress}`,
    slip.itemsSummary ? `Items: ${slip.itemsSummary}` : '',
    `Shipper: ${slip.shipperName} (${slip.shipperPhone || '-'})`,
  ]
    .filter(Boolean)
    .join('\n');
  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(shareText)}`;
  const emailUrl = `mailto:?subject=${encodeURIComponent(`Leopards Slip - Order #${slip.orderRef} (${tracking})`)}&body=${encodeURIComponent(shareText)}`;

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <style>
    @page {
      size: A5 landscape;
      margin: 8mm;
    }
    body {
      font-family: Arial, Helvetica, sans-serif;
      color: #000;
      margin: 0;
      padding: 8px;
      font-size: 11px;
    }
    .top-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 6px;
    }
    .brand-box {
      width: 28%;
    }
    .brand-name {
      font-size: 24px;
      font-weight: 900;
      font-style: italic;
      letter-spacing: -0.5px;
      line-height: 1;
    }
    .brand-sub {
      font-size: 9px;
      font-weight: 700;
      margin-top: 2px;
    }
    .service-box {
      width: 44%;
      text-align: center;
    }
    .service-title {
      font-size: 24px;
      font-weight: 900;
      letter-spacing: 1px;
    }
    .service-sub {
      font-size: 12px;
      font-weight: 800;
      margin-top: 2px;
    }
    .spacer-box {
      width: 28%;
    }
    table.slip-table {
      width: 100%;
      border-collapse: collapse;
      border: 1.5px solid #000;
    }
    table.slip-table td {
      border: 1px solid #000;
      padding: 5px 7px;
      vertical-align: top;
    }
    .cod-cell {
      width: 15%;
      text-align: center;
      vertical-align: middle !important;
    }
    .cod-title {
      font-weight: 800;
      font-size: 11px;
      margin-bottom: 4px;
    }
    .cod-amt {
      font-weight: 900;
      font-size: 12px;
      margin-top: 4px;
    }
    .info-row {
      margin-bottom: 3px;
      line-height: 1.3;
    }
    .lbl {
      font-weight: 700;
      display: inline-block;
      min-width: 74px;
    }
    .dest-city {
      font-size: 15px;
      font-weight: 900;
      text-transform: uppercase;
    }
    .qr-cell {
      width: 16%;
      text-align: center;
      vertical-align: middle !important;
    }
    .qr-title {
      font-weight: 800;
      font-size: 11px;
      margin-bottom: 4px;
    }
    .barcode-cell {
      width: 31%;
      text-align: center;
      vertical-align: middle !important;
    }
    .track-spaced {
      font-family: monospace;
      font-size: 13px;
      font-weight: 700;
      letter-spacing: 3px;
      margin-top: 4px;
    }
    .footer {
      display: flex;
      justify-content: space-between;
      font-weight: 800;
      font-size: 12px;
      margin-top: 6px;
      padding: 0 4px;
    }
    @media print {
      .no-print {
        display: none !important;
      }
    }
    .no-print {
      display: flex;
      gap: 10px;
      justify-content: flex-end;
      padding: 8px 0 12px 0;
      border-bottom: 1px dashed #ccc;
      margin-bottom: 10px;
    }
    .no-print button {
      background: #111;
      color: #fff;
      border: none;
      padding: 8px 14px;
      border-radius: 6px;
      font-weight: 700;
      cursor: pointer;
    }
  </style>
</head>
<body>
  <div class="no-print">
    <button onclick="window.print()">Print / Save as PDF</button>
    <button style="background:#25D366;color:#111;" onclick="sharePdfFile()">Share PDF File (WhatsApp / Email)</button>
  </div>
  <div id="slip-sheet">
  <div class="top-header">
    <div class="brand-box">
      <div class="brand-name">Leopards</div>
      <div class="brand-sub">There for You</div>
    </div>
    <div class="service-box">
      <div class="service-title">OVERNIGHT</div>
      <div class="service-sub">${isCod ? 'COD PARCEL' : 'NON-COD PARCEL'}</div>
    </div>
    <div class="spacer-box"></div>
  </div>

  <table class="slip-table">
    <tr>
      <td class="cod-cell">
        <div class="cod-title">COD AMOUNT</div>
        <div class="cod-amt">${escapeHtml(codFormatted)}</div>
      </td>
      <td style="width: 38%;">
        <div class="info-row"><span class="lbl">Consignee:</span> ${escapeHtml(slip.consigneeName)}</div>
        <div class="info-row"><span class="lbl">Contact:</span> ${escapeHtml(slip.consigneePhone)}</div>
        <div class="info-row"><span class="lbl">Destination:</span> <span class="dest-city">${escapeHtml(slip.destinationCity)}</span></div>
      </td>
      <td class="qr-cell" rowspan="2">
        <div class="qr-title">Scan To Track</div>
        <img src="${qrUrl}" width="92" height="92" alt="QR" />
      </td>
      <td class="barcode-cell">
        <img src="${barcodeUrl}" style="max-width: 100%; height: 42px;" alt="Barcode" />
        <div class="track-spaced">${escapeHtml(tracking)}</div>
      </td>
    </tr>
    <tr>
      <td colspan="2">
        <div class="info-row"><strong>Address:</strong> ${escapeHtml(slip.consigneeAddress)}</div>
        ${slip.itemsSummary ? `<div class="info-row" style="margin-top:6px;"><strong>Items:</strong> ${escapeHtml(slip.itemsSummary)}</div>` : ''}
      </td>
      <td>
        <div class="info-row"><span class="lbl">Tracking #:</span> <strong>${escapeHtml(tracking)}</strong></div>
        <div class="info-row"><span class="lbl">Order ID:</span> ${escapeHtml(slip.orderRef)}</div>
        <div class="info-row"><span class="lbl">Book Date:</span> ${escapeHtml(dateStr)}</div>
        <div class="info-row"><span class="lbl">Print Date:</span> ${escapeHtml(dateStr)}</div>
        <div class="info-row"><span class="lbl">Origin City:</span> ${escapeHtml(slip.originCity.toUpperCase())}</div>
        <div class="info-row"><span class="lbl">Pieces:</span> ${escapeHtml(slip.pieces)} PCS (1/${escapeHtml(slip.pieces)})</div>
        <div class="info-row"><span class="lbl">Weight:</span> ${escapeHtml(slip.weightGrams)}.00 (g)</div>
      </td>
    </tr>
    <tr>
      <td colspan="3"><strong>Shipper Name:</strong> ${escapeHtml(slip.shipperName)}</td>
      <td><strong>Shipper Contact:</strong> ${escapeHtml(slip.shipperPhone || '-')}</td>
    </tr>
    <tr>
      <td colspan="4"><strong>Shipper Address:</strong> ${escapeHtml(slip.shipperAddress || '-')}</td>
    </tr>
    <tr>
      <td colspan="4"><strong>Return Address:</strong> ${escapeHtml(slip.shipperAddress || '-')}</td>
    </tr>
    <tr>
      <td colspan="4"><strong>Special Instruction:</strong> ${escapeHtml(slip.specialInstructions || 'Handle with care')}</td>
    </tr>
  </table>

  <div class="footer">
    <div>www.leopardscourier.com</div>
    <div>UAN: 111 300 786</div>
  </div>
  </div>
  <script src="https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js"></script>
  <script>
    async function sharePdfFile() {
      const el = document.getElementById('slip-sheet');
      const fileName = 'Leopards-Slip-${escapeHtml(slip.orderRef)}.pdf';
      const opt = {
        margin: 6,
        filename: fileName,
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: { scale: 2, useCORS: true },
        jsPDF: { unit: 'mm', format: 'a5', orientation: 'landscape' }
      };
      const blob = await html2pdf().set(opt).from(el).outputPdf('blob');
      const file = new File([blob], fileName, { type: 'application/pdf' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: fileName });
      } else {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = fileName;
        a.click();
        URL.revokeObjectURL(url);
      }
    }
  </script>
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
