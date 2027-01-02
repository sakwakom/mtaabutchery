import { normalizePhone, normalizeCustomerKey } from './domain.js';

export const APPROVED_FONTS = {
  headings: ['Instrument Serif', 'DM Sans', 'System UI'],
  body: ['Plus Jakarta Sans', 'DM Sans', 'Roboto', 'System UI'],
  mono: ['JetBrains Mono', 'ui-monospace']
};

export const THEME_PRESETS = {
  editorialWarm: {
    id: 'editorialWarm',
    label: 'Editorial Warm',
    description: 'Default craft Kenyan butchery theme',
    bg: '#FBF9F4',
    surface: '#FFFFFF',
    surfaceAlt: '#F4EFE6',
    text: '#1C1917',
    muted: '#574F45',
    primary: '#1C1917',
    primaryInk: '#FFFFFF',
    accent: '#C2410C',
    line: '#E5DED3',
    ring: '#C2410C',
    headingFont: 'Instrument Serif',
    bodyFont: 'Plus Jakarta Sans'
  },
  mtaaGreen: {
    id: 'mtaaGreen',
    label: 'Mtaa Green',
    description: 'Natural pasture & organic herb palette',
    bg: '#F4F8F5',
    surface: '#FFFFFF',
    surfaceAlt: '#E6F0EA',
    text: '#0F291E',
    muted: '#385447',
    primary: '#0F291E',
    primaryInk: '#FFFFFF',
    accent: '#0E7C6B',
    line: '#CFE0D6',
    ring: '#0E7C6B',
    headingFont: 'Instrument Serif',
    bodyFont: 'Plus Jakarta Sans'
  },
  solarNavy: {
    id: 'solarNavy',
    label: 'Solar Navy',
    description: 'Crisp corporate & gourmet counter palette',
    bg: '#F6F8FC',
    surface: '#FFFFFF',
    surfaceAlt: '#EAEFF6',
    text: '#0F172A',
    muted: '#425166',
    primary: '#0F172A',
    primaryInk: '#FFFFFF',
    accent: '#1D4ED8',
    line: '#D4DCE8',
    ring: '#1D4ED8',
    headingFont: 'DM Sans',
    bodyFont: 'Plus Jakarta Sans'
  },
  modernCharcoal: {
    id: 'modernCharcoal',
    label: 'Modern Charcoal',
    description: 'Minimal technical butcher studio palette',
    bg: '#F4F4F5',
    surface: '#FFFFFF',
    surfaceAlt: '#E4E4E7',
    text: '#18181B',
    muted: '#48484F',
    primary: '#18181B',
    primaryInk: '#FFFFFF',
    accent: '#B45309',
    line: '#D4D4D8',
    ring: '#B45309',
    headingFont: 'Instrument Serif',
    bodyFont: 'Plus Jakarta Sans'
  }
};

export const FREE_DELIVERY_THRESHOLD_MINOR = 500000; // KES 5,000
export const STANDARD_DELIVERY_FEE_MINOR = 35000;    // KES 350
export const DEFAULT_CURRENCY = 'KES';

const HEX_RE = /^#[0-9A-Fa-f]{6}$/;

function hexToLuminance(hex) {
  const clean = hex.slice(1);
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const toLinear = (c) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

export function contrastRatio(hexA, hexB) {
  if (!HEX_RE.test(String(hexA || '')) || !HEX_RE.test(String(hexB || ''))) return 0;
  const l1 = hexToLuminance(hexA);
  const l2 = hexToLuminance(hexB);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return Number(((lighter + 0.05) / (darker + 0.05)).toFixed(2));
}

export function validateTheme(input) {
  const errors = [];
  const colorKeys = ['bg', 'surface', 'surfaceAlt', 'text', 'muted', 'primary', 'primaryInk', 'accent', 'line', 'ring'];

  for (const key of colorKeys) {
    if (typeof input?.[key] !== 'string' || !HEX_RE.test(input[key])) {
      errors.push({ path: key, label: key, message: `${key} must be a 6-digit HEX colour (e.g. #1C1917).` });
    }
  }

  if (!APPROVED_FONTS.headings.includes(input?.headingFont)) {
    errors.push({ path: 'headingFont', label: 'Heading font', message: 'Select an approved heading font.' });
  }
  if (!APPROVED_FONTS.body.includes(input?.bodyFont)) {
    errors.push({ path: 'bodyFont', label: 'Body font', message: 'Select an approved body font.' });
  }

  if (errors.length === 0) {
    const textOnBg = contrastRatio(input.text, input.bg);
    const textOnSurface = contrastRatio(input.text, input.surface);
    const primaryInkRatio = contrastRatio(input.primaryInk, input.primary);
    const accentBtnRatio = contrastRatio('#FFFFFF', input.accent);
    if (textOnBg < 7) {
      errors.push({ path: 'text', label: 'Text contrast (bg)', message: `Contrast ${textOnBg}:1 is below the 7:1 target.` });
    }
    if (textOnSurface < 7) {
      errors.push({ path: 'text', label: 'Text contrast (surface)', message: `Contrast ${textOnSurface}:1 is below the 7:1 target.` });
    }
    if (primaryInkRatio < 4.5) {
      errors.push({ path: 'primaryInk', label: 'Primary button text', message: `Contrast ${primaryInkRatio}:1 is below the 4.5:1 minimum.` });
    }
    if (accentBtnRatio < 4.5) {
      errors.push({ path: 'accent', label: 'Accent button contrast', message: `White text on accent is ${accentBtnRatio}:1 (minimum 4.5:1).` });
    }
  }

  return errors;
}

export function validateLead(input) {
  const errors = [];
  const name = typeof input?.name === 'string' ? input.name.trim() : '';
  const contact = typeof input?.contact === 'string' ? input.contact.trim() : '';
  const message = typeof input?.message === 'string' ? input.message.trim() : '';
  const idempotencyKey = typeof input?.idempotencyKey === 'string' ? input.idempotencyKey.trim() : '';
  const channel = input?.channel === 'email' ? 'email' : 'whatsapp';
  const consent = input?.consent !== false;

  if (name.length < 2 || name.length > 100) {
    errors.push({ path: 'name', label: 'Name', message: 'Name must be between 2 and 100 characters.' });
  }
  if (contact.length < 5 || contact.length > 160) {
    errors.push({ path: 'contact', label: 'Phone or Email', message: 'Enter a valid WhatsApp phone number or email address.' });
  }
  if (message.length < 2 || message.length > 1500) {
    errors.push({ path: 'message', label: 'Order notes', message: 'Provide order details or a note (2-1500 characters).' });
  }
  if (!idempotencyKey || idempotencyKey.length > 128) {
    errors.push({ path: 'idempotencyKey', label: 'Idempotency key', message: 'Missing idempotency key.' });
  }
  if (!consent) {
    errors.push({ path: 'consent', label: 'Consent', message: 'Please confirm we may contact you about this order.' });
  }

  const contactNormalized = normalizeCustomerKey(contact);
  return { errors, cleaned: { name, contact, contactNormalized, message, idempotencyKey, channel } };
}

export function formatMoneyMinor(amountMinor, currency = DEFAULT_CURRENCY) {
  const safe = Number.isSafeInteger(amountMinor) ? Math.max(0, amountMinor) : 0;
  const whole = Math.round(safe / 100);
  return `${currency} ${whole.toLocaleString('en-KE')}`;
}

export function computeOrderTotals(basketItems = [], catalog = []) {
  const catalogById = new Map((Array.isArray(catalog) ? catalog : []).map((p) => [p.id, p]));
  const normalizedItems = [];
  let subtotalMinor = 0;

  for (const raw of Array.isArray(basketItems) ? basketItems.slice(0, 60) : []) {
    const qty = Math.floor(Number(raw?.qty || 0));
    if (!Number.isSafeInteger(qty) || qty <= 0 || qty > 500) continue;
    const prod = catalogById.get(String(raw?.id || ''));
    const unitMinor = prod
      ? (prod.onOffer && Number.isSafeInteger(prod.offerPriceMinor) && prod.offerPriceMinor >= 0
          ? prod.offerPriceMinor
          : (Number.isSafeInteger(prod.priceMinor) ? prod.priceMinor : 0))
      : (Number.isSafeInteger(raw?.priceMinor) && raw.priceMinor >= 0 ? raw.priceMinor : 0);
    const lineMinor = unitMinor * qty;
    if (!Number.isSafeInteger(lineMinor) || lineMinor < 0) continue;
    subtotalMinor += lineMinor;
    normalizedItems.push({
      id: prod ? prod.id : String(raw?.id || 'custom').slice(0, 80),
      name: prod ? prod.name : String(raw?.name || 'Item').trim().slice(0, 120),
      unit: prod ? (prod.unit || 'per kg') : String(raw?.unit || 'each').slice(0, 40),
      qty,
      unitPriceMinor: unitMinor,
      lineTotalMinor: lineMinor
    });
  }

  const deliveryMinor = subtotalMinor === 0 || subtotalMinor >= FREE_DELIVERY_THRESHOLD_MINOR
    ? 0
    : STANDARD_DELIVERY_FEE_MINOR;
  const totalMinor = subtotalMinor + deliveryMinor;

  return {
    items: normalizedItems,
    currency: DEFAULT_CURRENCY,
    subtotalMinor,
    deliveryMinor,
    totalMinor
  };
}

export function formatOrderHandoffText(order, siteName = 'MtaaButchery') {
  const currency = order?.currency || DEFAULT_CURRENCY;
  const lines = [
    `${siteName} Order Enquiry`,
    `Ref: ${order.reference || order.id}`,
    `Customer: ${order.name}`,
    `Contact: ${order.contact}`
  ];
  if (Array.isArray(order.basket) && order.basket.length > 0) {
    lines.push('', 'Items:');
    for (const item of order.basket) {
      const unitStr = item.unit ? ` (${item.unit})` : '';
      const lineTotal = Number.isSafeInteger(item.lineTotalMinor)
        ? item.lineTotalMinor
        : (Number(item.qty || 0) * Number(item.unitPriceMinor ?? item.priceMinor ?? 0));
      lines.push(`- ${item.qty}x ${item.name}${unitStr}: ${formatMoneyMinor(lineTotal, currency)}`);
    }
    lines.push('');
    lines.push(`Subtotal: ${formatMoneyMinor(order.subtotalMinor ?? order.totalMinor ?? 0, currency)}`);
    lines.push(`Delivery (estimate): ${(order.deliveryMinor ?? 0) === 0 ? 'FREE' : formatMoneyMinor(order.deliveryMinor, currency)}`);
    lines.push(`Total Estimate: ${formatMoneyMinor(order.totalMinor ?? 0, currency)}`);
  }
  if (order.message) {
    lines.push('', `Notes: ${order.message}`);
  }
  if (order.queuedWhileClosed) {
    lines.push('', 'Note: Placed outside open hours — queued for next open day.');
  }
  return lines.join('\n');
}

export function buildOrderLinks(order, settings = {}, siteName = 'MtaaButchery') {
  const text = formatOrderHandoffText(order, siteName);
  const waNumber = normalizePhone(settings?.whatsapp || '254700000000') || '254700000000';
  const email = String(settings?.email || 'orders@mtaabutchery.example').trim();
  const maxWaChars = 1500;
  const waBody = text.length > maxWaChars
    ? `${text.slice(0, maxWaChars)}\n\n(Full order saved under Ref: ${order.reference || order.id})`
    : text;
  const subject = `${siteName} Order ${order.reference || order.id}`;
  return {
    handoffText: text,
    whatsappUrl: `https://wa.me/${waNumber}?text=${encodeURIComponent(waBody)}`,
    mailtoUrl: `mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`
  };
}

export const ALLOWED_BLOCK_TYPES = new Set(['paragraph', 'heading', 'image', 'quote', 'list', 'divider']);

export function validatePostBlocks(blocks = []) {
  const errors = [];
  if (!Array.isArray(blocks)) return { errors: [{ path: 'blocks', label: 'Blocks', message: 'Blocks must be an array.' }], cleaned: [] };
  const cleaned = [];
  for (let i = 0; i < blocks.length; i++) {
    const b = blocks[i] || {};
    const type = String(b.type || '').trim();
    if (!ALLOWED_BLOCK_TYPES.has(type)) {
      errors.push({ path: `blocks.${i}.type`, label: `Block ${i + 1}`, message: `Unsupported block type: ${type}` });
      continue;
    }
    if (type === 'image') {
      const alt = String(b.alt || '').trim();
      if (alt.length < 3) {
        errors.push({ path: `blocks.${i}.alt`, label: `Image block ${i + 1} alt`, message: 'Image blocks require meaningful alt text (3+ chars).' });
      }
      cleaned.push({ id: String(b.id || `b-${i}`), type, mediaId: b.mediaId || null, alt, caption: String(b.caption || '').trim().slice(0, 240) });
    } else if (type === 'list') {
      cleaned.push({
        id: String(b.id || `b-${i}`),
        type,
        ordered: Boolean(b.ordered),
        items: Array.isArray(b.items) ? b.items.map((x) => String(x).trim()).filter(Boolean).slice(0, 40) : []
      });
    } else if (type === 'divider') {
      cleaned.push({ id: String(b.id || `b-${i}`), type });
    } else {
      cleaned.push({
        id: String(b.id || `b-${i}`),
        type,
        level: type === 'heading' ? (Number(b.level) === 3 ? 3 : 2) : undefined,
        text: String(b.text || '').trim().slice(0, 4000),
        attribution: type === 'quote' ? String(b.attribution || '').trim().slice(0, 160) : undefined
      });
    }
  }
  return { errors, cleaned };
}

export const RULE_TABLE = {
  lead: {
    name: { required: true, min: 2, max: 100 },
    contact: { required: true, min: 5, max: 160 },
    message: { required: true, min: 2, max: 1500 }
  },
  media: {
    alt: { required: true, min: 3, max: 240 },
    maxBytes: 5 * 1024 * 1024,
    allowedTypes: ['image/jpeg', 'image/png']
  },
  product: {
    name: { required: true, min: 2, max: 120 },
    priceMinor: { required: true, min: 0 },
    description: { required: false, max: 800 }
  },
  theme: {
    textContrastMin: 7,
    buttonContrastMin: 4.5,
    tokens: ['bg', 'surface', 'surfaceAlt', 'text', 'muted', 'primary', 'primaryInk', 'accent', 'line', 'ring']
  }
};
