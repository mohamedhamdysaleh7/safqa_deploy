import { BrokerProfile, Language, PropertyListing } from '../types/safqa';
import { getTranslations } from './i18n';
import {
  cleanPropertyHighlights,
  extractPropertySpecs,
  formatPriceArabic,
  PropertySpecItem,
} from './whatsappParser';

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let currentLine = '';

  for (const word of words) {
    const testLine = currentLine ? `${currentLine} ${word}` : word;
    if (ctx.measureText(testLine).width > maxWidth && currentLine) {
      lines.push(currentLine);
      currentLine = word;
    } else {
      currentLine = testLine;
    }
  }
  if (currentLine) {
    lines.push(currentLine);
  }
  return lines;
}

function drawArchitecturalWatermark(
  ctx: CanvasRenderingContext2D,
  width: number,
  headerHeight: number
) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, width, headerHeight);
  ctx.clip();

  // Subtle geometric architectural lines on left side of navy header
  ctx.strokeStyle = 'rgba(16, 185, 129, 0.14)';
  ctx.lineWidth = 2;

  // Concentric diagonal roofline geometry
  for (let i = 0; i < 4; i++) {
    const offset = i * 38;
    ctx.beginPath();
    ctx.moveTo(-20 + offset, headerHeight + 20);
    ctx.lineTo(140 + offset, 20);
    ctx.lineTo(310 + offset, headerHeight + 20);
    ctx.stroke();
  }

  // Subtle architectural grid frame
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
  ctx.lineWidth = 1.5;
  for (let x = 48; x < 340; x += 48) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, headerHeight);
    ctx.stroke();
  }
  for (let y = 48; y < headerHeight; y += 48) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(360, y);
    ctx.stroke();
  }

  ctx.restore();
}

function drawSpecIcon(
  ctx: CanvasRenderingContext2D,
  specId: PropertySpecItem['id'],
  cx: number,
  cy: number
) {
  ctx.save();
  ctx.strokeStyle = '#065F46';
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (specId === 'area') {
    // Expand / area box
    ctx.strokeRect(cx - 11, cy - 11, 22, 22);
    ctx.beginPath();
    ctx.moveTo(cx - 5, cy + 5);
    ctx.lineTo(cx + 5, cy - 5);
    ctx.moveTo(cx + 1, cy - 5);
    ctx.lineTo(cx + 5, cy - 5);
    ctx.lineTo(cx + 5, cy - 1);
    ctx.stroke();
  } else if (specId === 'rooms') {
    // House / layout icon
    ctx.beginPath();
    ctx.moveTo(cx - 12, cy);
    ctx.lineTo(cx, cy - 11);
    ctx.lineTo(cx + 12, cy);
    ctx.moveTo(cx - 9, cy - 2);
    ctx.lineTo(cx - 9, cy + 11);
    ctx.lineTo(cx + 9, cy + 11);
    ctx.lineTo(cx + 9, cy - 2);
    ctx.stroke();
  } else if (specId === 'finishing') {
    // Shield / check badge
    ctx.beginPath();
    ctx.arc(cx, cy, 11, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - 5, cy);
    ctx.lineTo(cx - 1, cy + 4);
    ctx.lineTo(cx + 6, cy - 4);
    ctx.stroke();
  } else {
    // Building / floors icon
    ctx.strokeRect(cx - 9, cy - 12, 18, 24);
    ctx.beginPath();
    ctx.moveTo(cx - 4, cy - 6);
    ctx.lineTo(cx + 4, cy - 6);
    ctx.moveTo(cx - 4, cy);
    ctx.lineTo(cx + 4, cy);
    ctx.moveTo(cx - 4, cy + 6);
    ctx.lineTo(cx + 4, cy + 6);
    ctx.stroke();
  }

  ctx.restore();
}

function drawPhoneIcon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number
) {
  ctx.save();
  ctx.strokeStyle = '#0F172A';
  ctx.lineWidth = 2.8;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - 7, cy - 9);
  ctx.lineTo(cx - 2, cy - 9);
  ctx.lineTo(cx, cy - 4);
  ctx.lineTo(cx - 3, cy - 1);
  ctx.quadraticCurveTo(cx - 1, cy + 3, cx + 3, cy + 5);
  ctx.lineTo(cx + 6, cy + 2);
  ctx.lineTo(cx + 11, cy + 4);
  ctx.lineTo(cx + 11, cy + 9);
  ctx.quadraticCurveTo(cx + 3, cy + 12, cx - 5, cy + 4);
  ctx.quadraticCurveTo(cx - 11, cy - 4, cx - 7, cy - 9);
  ctx.stroke();
  ctx.restore();
}

export async function exportListingCardPng(
  listing: PropertyListing,
  profile: BrokerProfile,
  _lang: Language = 'ar'
): Promise<void> {
  if (document.fonts && document.fonts.ready) {
    await document.fonts.ready;
  }

  const ar = getTranslations('ar');
  const width = 1080;
  const pad = 64;
  const innerW = width - pad * 2;

  // Measure dynamic text heights first using a scratch context
  const scratch = document.createElement('canvas').getContext('2d');
  if (!scratch) return;

  scratch.font = '700 44px Cairo, "Roboto Slab", sans-serif';
  const titleLines = wrapTextLines(scratch, listing.title, innerW).slice(0, 2);
  const titleBlockH = titleLines.length * 64;

  const headerTopPad = 48;
  const headerPillsH = 48;
  const headerTitleGap = 24;
  const headerBottomPad = 42;
  const headerHeight =
    headerTopPad + headerPillsH + headerTitleGap + titleBlockH + headerBottomPad;

  const priceBoxGapTop = 32;
  const priceBoxH = 148;

  const specGridGapTop = 26;
  const specCardH = 108;
  const specRowGap = 18;
  const specGridH = specCardH * 2 + specRowGap;

  const cleanHighlights = cleanPropertyHighlights(listing.description);
  scratch.font = '600 30px Cairo, Roboto, sans-serif';
  const descLines = wrapTextLines(scratch, cleanHighlights, innerW - 32).slice(0, 6);

  const highlightsGapTop = 28;
  const highlightsTitleH = 44;
  const highlightsBodyH = descLines.length * 48 + 36;
  const highlightsBottomGap = 36;

  const footerHeight = 168;

  const totalHeight =
    headerHeight +
    priceBoxGapTop +
    priceBoxH +
    specGridGapTop +
    specGridH +
    highlightsGapTop +
    highlightsTitleH +
    highlightsBodyH +
    highlightsBottomGap +
    footerHeight;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = totalHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Card white canvas
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, totalHeight);

  // 1. Rich Dark-Navy Hero Header (#0F172A)
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(0, 0, width, headerHeight);
  drawArchitecturalWatermark(ctx, width, headerHeight);

  // Emerald bottom accent line on hero header
  ctx.fillStyle = '#10B981';
  ctx.fillRect(0, headerHeight - 4, width, 4);

  // Header Top Row (RTL): Type Pill on Right, "متاح" Emerald Pill on Left
  const typeLabel = `${ar.propertyTypes[listing.type]} · ${ar.transactionTypes[listing.transactionType]}`;
  ctx.font = '600 24px Cairo, Roboto, sans-serif';
  const typeW = Math.max(150, ctx.measureText(typeLabel).width + 48);
  const typeX = width - pad - typeW;

  drawRoundedRect(ctx, typeX, headerTopPad, typeW, headerPillsH, 24);
  ctx.fillStyle = '#1E293B';
  ctx.fill();
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#E2E8F0';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  ctx.direction = 'rtl';
  ctx.fillText(typeLabel, typeX + typeW / 2, headerTopPad + headerPillsH / 2);

  // Emerald "متاح" pill on Left
  const availLabel = 'متاح';
  const availW = Math.max(116, ctx.measureText(availLabel).width + 52);
  const availX = pad;
  drawRoundedRect(ctx, availX, headerTopPad, availW, headerPillsH, 24);
  ctx.fillStyle = '#10B981';
  ctx.fill();
  ctx.fillStyle = '#0F172A';
  ctx.font = '700 24px Cairo, Roboto, sans-serif';
  ctx.fillText(availLabel, availX + availW / 2, headerTopPad + headerPillsH / 2);

  // Bold White Property Title (RTL, right-aligned)
  ctx.font = '700 44px Cairo, "Roboto Slab", sans-serif';
  ctx.fillStyle = '#FFFFFF';
  ctx.textBaseline = 'top';
  ctx.direction = 'rtl';
  ctx.textAlign = 'right';
  let titleY = headerTopPad + headerPillsH + headerTitleGap;
  for (const line of titleLines) {
    ctx.fillText(line, width - pad, titleY);
    titleY += 64;
  }

  // 2. Highlighted Asking Price Box (RTL)
  const priceBoxY = headerHeight + priceBoxGapTop;
  drawRoundedRect(ctx, pad, priceBoxY, innerW, priceBoxH, 18);
  ctx.fillStyle = '#ECFDF5';
  ctx.fill();
  ctx.strokeStyle = '#10B981';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Right side: "السعر المطلوب" + formatted price
  ctx.direction = 'rtl';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'top';
  ctx.font = '600 22px Cairo, Roboto, sans-serif';
  ctx.fillStyle = '#065F46';
  ctx.fillText('السعر المطلوب', width - pad - 32, priceBoxY + 24);

  ctx.font = '700 44px Cairo, "Roboto Slab", sans-serif';
  ctx.fillStyle = '#0F172A';
  ctx.fillText(formatPriceArabic(listing.price), width - pad - 32, priceBoxY + 62);

  // Left side of price box: Total Area pill badge
  if (listing.size !== null && listing.size > 0) {
    const areaBadgeText = `${listing.size} م²`;
    ctx.font = '700 28px Cairo, Roboto, sans-serif';
    const areaBadgeW = Math.max(160, ctx.measureText(areaBadgeText).width + 48);
    const areaBadgeH = 62;
    const areaBadgeX = pad + 28;
    const areaBadgeY = priceBoxY + (priceBoxH - areaBadgeH) / 2;
    drawRoundedRect(ctx, areaBadgeX, areaBadgeY, areaBadgeW, areaBadgeH, 14);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.strokeStyle = '#A7F3D0';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#065F46';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(areaBadgeText, areaBadgeX + areaBadgeW / 2, areaBadgeY + areaBadgeH / 2);
  }

  // 3. 2x2 Key Spec Grid (RTL order: item 0 top-right, item 1 top-left, item 2 bottom-right, item 3 bottom-left)
  const specs = extractPropertySpecs(listing);
  const specGridY = priceBoxY + priceBoxH + specGridGapTop;
  const colGap = 18;
  const colW = (innerW - colGap) / 2;

  specs.forEach((spec, idx) => {
    const row = Math.floor(idx / 2);
    const colFromRight = idx % 2;
    const tileX = colFromRight === 0 ? width - pad - colW : pad;
    const tileY = specGridY + row * (specCardH + specRowGap);

    drawRoundedRect(ctx, tileX, tileY, colW, specCardH, 16);
    ctx.fillStyle = '#F8FAFC';
    ctx.fill();
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Icon badge on the right inside tile (RTL)
    const iconBoxSize = 56;
    const iconBoxX = tileX + colW - 20 - iconBoxSize;
    const iconBoxY = tileY + (specCardH - iconBoxSize) / 2;
    drawRoundedRect(ctx, iconBoxX, iconBoxY, iconBoxSize, iconBoxSize, 12);
    ctx.fillStyle = '#ECFDF5';
    ctx.fill();
    drawSpecIcon(ctx, spec.id, iconBoxX + iconBoxSize / 2, iconBoxY + iconBoxSize / 2);

    // Label + Value to the left of icon badge
    const textRightX = iconBoxX - 18;
    ctx.direction = 'rtl';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'top';
    ctx.font = '600 20px Cairo, Roboto, sans-serif';
    ctx.fillStyle = '#475569';
    ctx.fillText(spec.label, textRightX, tileY + 20);

    ctx.font = '700 26px Cairo, Roboto, sans-serif';
    ctx.fillStyle = '#0F172A';
    ctx.fillText(spec.value, textRightX, tileY + 52);
  });

  // 4. Highlights Section ("أبرز المميزات")
  const highlightsY = specGridY + specGridH + highlightsGapTop;
  ctx.direction = 'rtl';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'top';
  ctx.font = '700 24px Cairo, Roboto, sans-serif';
  ctx.fillStyle = '#0F172A';
  ctx.fillText('أبرز المميزات', width - pad, highlightsY);

  // Subtle decorative divider line next to header
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(pad, highlightsY + 18);
  ctx.lineTo(width - pad - 165, highlightsY + 18);
  ctx.stroke();

  const descBoxY = highlightsY + highlightsTitleH;
  drawRoundedRect(ctx, pad, descBoxY, innerW, highlightsBodyH, 16);
  ctx.fillStyle = '#F8FAFC';
  ctx.fill();
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.font = '600 30px Cairo, Roboto, sans-serif';
  ctx.fillStyle = '#0F172A';
  ctx.direction = 'rtl';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'top';
  let descY = descBoxY + 20;
  for (const line of descLines) {
    ctx.fillText(line, width - pad - 20, descY);
    descY += 48;
  }

  // 5. Polished Dark-Navy Broker Branding Footer (#0F172A)
  const footerY = totalHeight - footerHeight;
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(0, footerY, width, footerHeight);

  // Subtle emerald top trim on footer
  ctx.fillStyle = '#10B981';
  ctx.fillRect(0, footerY, width, 4);

  // Broker Display Name & Brand Title on Right (RTL)
  ctx.direction = 'rtl';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'top';
  ctx.font = '700 34px Cairo, Roboto, sans-serif';
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(
    profile.displayName,
    width - pad,
    profile.brandTitle.trim() ? footerY + 42 : footerY + 64
  );

  if (profile.brandTitle.trim()) {
    ctx.direction = 'ltr';
    ctx.textAlign = 'right';
    ctx.font = '500 24px Roboto, Cairo, sans-serif';
    ctx.fillStyle = '#CBD5E1';
    ctx.fillText(profile.brandTitle, width - pad, footerY + 94);
  }

  // Jade Green Phone Icon Badge on Left (RTL)
  const phoneText = profile.phone.trim();
  if (phoneText) {
    ctx.direction = 'ltr';
    ctx.font = '700 30px Roboto, sans-serif';
    const phoneTextW = ctx.measureText(phoneText).width;
    const badgeW = Math.max(270, phoneTextW + 104);
    const badgeH = 72;
    const badgeX = pad;
    const badgeY = footerY + (footerHeight - badgeH) / 2;

    drawRoundedRect(ctx, badgeX, badgeY, badgeW, badgeH, 14);
    ctx.fillStyle = '#10B981';
    ctx.fill();

    drawPhoneIcon(ctx, badgeX + 36, badgeY + badgeH / 2);

    ctx.fillStyle = '#0F172A';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillText(phoneText, badgeX + 64, badgeY + badgeH / 2 + 1);
  }

  await new Promise<void>((resolve) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        resolve();
        return;
      }
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `safqa-${listing.id}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      resolve();
    }, 'image/png');
  });
}
