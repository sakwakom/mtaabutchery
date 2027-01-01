export const APPROVED_FONTS = {
  headings: ['Instrument Serif', 'DM Sans', 'System UI'],
  body: ['Plus Jakarta Sans', 'DM Sans', 'Roboto', 'System UI'],
  mono: ['JetBrains Mono', 'ui-monospace']
};

export const THEME_PRESETS = {
  editorialWarm_disabled: {
    id: 'editorialWarm',
    label: 'Editorial Warm',
    bg: '#FBF9F4',
    surface: '#FFFFFF',
    surfaceAlt: '#F3EFE6',
    text: '#1C1917',
    muted: '#574F46',
    primary: '#1C1917',
    accent: '#9A3412',
    line: '#E5DEC9',
    ring: '#9A3412',
    headingFont: 'Instrument Serif',
    bodyFont: 'Plus Jakarta Sans'
  },
  mtaaGreen: {
    id: 'mtaaGreen',
    label: 'Mtaa Green',
    bg: '#F5F9F6',
    surface: '#FFFFFF',
    surfaceAlt: '#E8F1EC',
    text: '#0E1F17',
    muted: '#3F594C',
    primary: '#0E4F34',
    accent: '#0E4F34',
    line: '#CFE0D6',
    ring: '#0E4F34',
    headingFont: 'Instrument Serif',
    bodyFont: 'Plus Jakarta Sans'
  },
  solarNavy: {
    id: 'solarNavy',
    label: 'Solar Navy',
    bg: '#F6F8FB',
    surface: '#FFFFFF',
    surfaceAlt: '#EAEFF6',
    text: '#0F1B2D',
    muted: '#45556D',
    primary: '#1B365D',
    accent: '#9A3412',
    line: '#D4DCE8',
    ring: '#1B365D',
    headingFont: 'DM Sans',
    bodyFont: 'Plus Jakarta Sans'
  },
  modernCharcoal: {
    id: 'modernCharcoal',
    label: 'Modern Charcoal',
    bg: '#0E0E0E',
    surface: '#171717',
    surfaceAlt: '#222222',
    text: '#FAFAFA',
    muted: '#B5B5B5',
    primary: '#FAFAFA',
    accent: '#E07A5F',
    line: '#2E2E2E',
    ring: '#E07A5F',
    headingFont: 'Instrument Serif',
    bodyFont: 'Plus Jakarta Sans'
  }
};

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
  const l1 = hexToLuminance(hexA);
  const l2 = hexToLuminance(hexB);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return Number(((lighter + 0.05) / (darker + 0.05)).toFixed(2));
}

export function validateTheme(input) {
  const errors = [];
  const colorKeys = ['bg', 'surface', 'surfaceAlt', 'text', 'muted', 'primary', 'accent', 'line', 'ring'];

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
    if (textOnBg < 7) {
      errors.push({ path: 'text', label: 'Text contrast (bg)', message: `Contrast ${textOnBg}:1 is below the 7:1 target.` });
    }
    if (textOnSurface < 7) {
      errors.push({ path: 'text', label: 'Text contrast (surface)', message: `Contrast ${textOnSurface}:1 is below the 7:1 target.` });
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

  if (name.length < 2 || name.length > 100) {
    errors.push({ path: 'name', label: 'Name', message: 'Name must be between 2 and 100 characters.' });
  }
  if (contact.length < 5 || contact.length > 160) {
    errors.push({ path: 'contact', label: 'Email or WhatsApp', message: 'Enter a valid email or phone number.' });
  }
  if (message.length < 4 || message.length > 1500) {
    errors.push({ path: 'message', label: 'Message', message: 'Message must be between 4 and 1500 characters.' });
  }
  if (!idempotencyKey || idempotencyKey.length > 128) {
    errors.push({ path: 'idempotencyKey', label: 'Idempotency key', message: 'Missing idempotency key.' });
  }

  return { errors, cleaned: { name, contact, message, idempotencyKey } };
}

