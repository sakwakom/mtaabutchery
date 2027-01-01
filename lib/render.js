import {
  escapeHtml,
  escapeJsonLd,
  safeUrl,
  renderInlineMarkdownSafe,
  readingTimeMinutes,
  slugify
} from './domain.js';
import { formatMoneyMinor } from './rules.js';

export function buildThemeCssVars(theme = {}) {
  const t = theme || {};
  return `--bg:${escapeHtml(t.bg || '#FBF9F4')};--surface:${escapeHtml(t.surface || '#FFFFFF')};--surface-alt:${escapeHtml(t.surfaceAlt || '#F4EFE6')};--text:${escapeHtml(t.text || '#1C1917')};--muted:${escapeHtml(t.muted || '#574F45')};--primary:${escapeHtml(t.primary || '#1C1917')};--primary-ink:${escapeHtml(t.primaryInk || '#FFFFFF')};--accent:${escapeHtml(t.accent || '#C2410C')};--line:${escapeHtml(t.line || '#E5DED3')};--ring:${escapeHtml(t.ring || '#C2410C')};`;
}

export function renderShellPage({
  title,
  description = '',
  canonicalUrl = '',
  ogImage = '',
  noindex = false,
  jsonLd = null,
  bodyHtml,
  theme,
  siteName = 'MtaaButchery',
  blogEnabled = false,
  previewBanner = ''
}) {
  const cssVars = buildThemeCssVars(theme);
  const ldBlocks = Array.isArray(jsonLd)
    ? jsonLd.filter(Boolean).map((obj) => `<script type="application/ld+json">${escapeJsonLd(obj)}</script>`).join('\n  ')
    : (jsonLd ? `<script type="application/ld+json">${escapeJsonLd(jsonLd)}</script>` : '');

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta name="theme-color" content="${escapeHtml(theme?.primary || '#1C1917')}" />
  ${noindex ? '<meta name="robots" content="noindex, nofollow" />' : ''}
  <title>${escapeHtml(title)}</title>
  ${description ? `<meta name="description" content="${escapeHtml(description)}" />` : ''}
  ${canonicalUrl ? `<link rel="canonical" href="${escapeHtml(safeUrl(canonicalUrl, ''))}" />` : ''}
  <meta property="og:title" content="${escapeHtml(title)}" />
  ${description ? `<meta property="og:description" content="${escapeHtml(description)}" />` : ''}
  ${ogImage ? `<meta property="og:image" content="${escapeHtml(safeUrl(ogImage, ''))}" />` : ''}
  <meta property="og:type" content="website" />
  <link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='6' fill='%231C1917'/%3E%3Ctext x='16' y='22' text-anchor='middle' fill='%23FBF9F4' font-family='Georgia,serif' font-size='20'%3EM%3C/text%3E%3C/svg%3E" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=JetBrains+Mono:wght@400;500;600&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" />
  <link rel="stylesheet" href="/styles.css" />
  <style>:root{${cssVars}}</style>
  ${ldBlocks}
</head>
<body class="editorial-body">
  <a href="#pageMain" class="skip-link">Skip to content</a>
  ${previewBanner ? `<div class="closed-bar" role="status">${escapeHtml(previewBanner)}</div>` : ''}
  <header class="site-header-simple">
    <div class="container header-simple-inner">
      <a href="/" class="brand-link">
        <span class="brand-mark" aria-hidden="true">M</span>
        <span class="brand-wordmark">${escapeHtml(siteName)}</span>
      </a>
      <nav aria-label="Secondary navigation" style="display:flex;gap:10px;align-items:center;flex-wrap:wrap">
        <a href="/#categories" class="btn btn-ghost btn-sm">Categories</a>
        ${blogEnabled ? '<a href="/blog" class="btn btn-ghost btn-sm">Journal</a>' : ''}
        <a href="/#catalog" class="btn btn-secondary btn-sm">Shop Fresh Cuts</a>
      </nav>
    </div>
  </header>
  <main id="pageMain" class="container editorial-main">${bodyHtml}</main>
  <footer class="editorial-footer-min">
    <div class="container">
      <span>© 2026 ${escapeHtml(siteName)}</span>
      <a href="/">Back to Storefront</a>
    </div>
  </footer>
</body>
</html>`;
}

export function render404Page(theme, siteName = 'MtaaButchery', blogEnabled = false) {
  return renderShellPage({
    title: `Page Not Found — ${siteName}`,
    noindex: true,
    theme,
    siteName,
    blogEnabled,
    bodyHtml: `
      <section class="empty-state-box">
        <p class="eyebrow">404</p>
        <h1 class="display-title">We couldn't find that cut or page.</h1>
        <p class="muted-copy">The link you followed may have moved or is currently unavailable.</p>
        <div class="action-row">
          <a href="/" class="btn btn-primary">Return Home</a>
          <a href="/#categories" class="btn btn-secondary">Browse Fresh Cuts</a>
        </div>
      </section>`
  });
}

export function render500Page(theme, siteName = 'MtaaButchery') {
  return renderShellPage({
    title: `Something Went Wrong — ${siteName}`,
    noindex: true,
    theme,
    siteName,
    bodyHtml: `
      <section class="empty-state-box">
        <p class="eyebrow">500</p>
        <h1 class="display-title">Temporarily unable to load this page.</h1>
        <p class="muted-copy">Please try refreshing in a moment or return to the storefront.</p>
        <div class="action-row">
          <a href="/" class="btn btn-primary">Return Home</a>
        </div>
      </section>`
  });
}

export function renderPostBlocks(blocks = [], mediaMap = new Map()) {
  return (Array.isArray(blocks) ? blocks : []).map((b) => {
    if (b.type === 'heading') {
      const tag = Number(b.level) === 3 ? 'h3' : 'h2';
      return `<${tag} class="post-heading">${escapeHtml(b.text || '')}</${tag}>`;
    }
    if (b.type === 'quote') {
      return `<blockquote class="post-quote"><p>${escapeHtml(b.text || '')}</p>${b.attribution ? `<cite>— ${escapeHtml(b.attribution)}</cite>` : ''}</blockquote>`;
    }
    if (b.type === 'list') {
      const tag = b.ordered ? 'ol' : 'ul';
      const items = (b.items || []).map((it) => `<li>${renderInlineMarkdownSafe(it)}</li>`).join('');
      return `<${tag} class="post-list">${items}</${tag}>`;
    }
    if (b.type === 'divider') {
      return '<hr class="post-divider" />';
    }
    if (b.type === 'image') {
      const m = mediaMap.get(b.mediaId);
      if (!m) return '';
      const dims = m.width && m.height ? ` width="${Number(m.width)}" height="${Number(m.height)}"` : '';
      return `<figure class="post-figure"><img src="${escapeHtml(m.url || `/api/media/${m.storageKey || m.key}`)}" alt="${escapeHtml(b.alt || m.alt || '')}"${dims} loading="lazy" />${b.caption ? `<figcaption>${escapeHtml(b.caption)}</figcaption>` : ''}</figure>`;
    }
    return `<p class="post-para">${renderInlineMarkdownSafe(b.text || '')}</p>`;
  }).join('\n');
}

export function renderCmsPageHtml(page, d, siteUrl = '', isPreview = false) {
  const mediaMap = new Map((d.media || []).map((m) => [m.id, m]));
  const siteName = d.branding?.siteName || 'MtaaButchery';
  const shareMedia = mediaMap.get(page.shareImageMediaId);
  const canonical = siteUrl && page.slug !== 'home' ? `${siteUrl}/p/${encodeURIComponent(page.slug)}` : (siteUrl ? `${siteUrl}/` : '');
  const sectionsHtml = (page.sections || [])
    .filter((s) => s && s.visible !== false)
    .map((s) => {
      const m = mediaMap.get(s.imageMediaId);
      const dims = m && m.width && m.height ? ` width="${Number(m.width)}" height="${Number(m.height)}"` : '';
      const imgHtml = m ? `<img src="${escapeHtml(m.url || `/api/media/${m.storageKey || m.key}`)}" alt="${escapeHtml(s.alt || m.alt || s.heading || '')}"${dims} class="cms-section-img" loading="lazy" />` : '';
      return `<section class="cms-section">
        ${s.eyebrow ? `<p class="eyebrow">${escapeHtml(s.eyebrow)}</p>` : ''}
        <h2>${escapeHtml(s.heading || '')}</h2>
        ${s.body ? `<p class="post-para">${renderInlineMarkdownSafe(s.body)}</p>` : ''}
        ${imgHtml}
        ${s.ctaLabel ? `<div><a href="${escapeHtml(safeUrl(s.ctaHref || '#categories', '#categories'))}" class="btn btn-primary">${escapeHtml(s.ctaLabel)}</a></div>` : ''}
      </section>`;
    }).join('\n');

  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: siteUrl ? `${siteUrl}/` : '/' },
        { '@type': 'ListItem', position: 2, name: page.title, item: canonical || `/p/${page.slug}` }
      ]
    }
  ];

  return renderShellPage({
    title: `${page.metaTitle || page.title} — ${siteName}`,
    description: page.metaDescription || '',
    canonicalUrl: canonical,
    ogImage: shareMedia ? (shareMedia.url || `/api/media/${shareMedia.storageKey || shareMedia.key}`) : '',
    noindex: Boolean(page.noindex || isPreview),
    jsonLd,
    theme: d.theme,
    siteName,
    blogEnabled: Boolean(d.settings?.blogEnabled),
    previewBanner: isPreview ? `DRAFT PREVIEW — Status: ${(page.status || 'draft').toUpperCase()} (not visible to public visitors)` : '',
    bodyHtml: `
      <nav class="breadcrumbs" aria-label="Breadcrumb"><a href="/">Home</a> / <span>${escapeHtml(page.title)}</span></nav>
      <h1 class="display-title">${escapeHtml(page.title)}</h1>
      ${sectionsHtml || '<p class="muted-copy">No visible sections configured for this page yet.</p>'}`
  });
}

export function renderBlogPostHtml(post, publishedPosts, d, siteUrl = '', isPreview = false) {
  const mediaMap = new Map((d.media || []).map((m) => [m.id, m]));
  const siteName = d.branding?.siteName || 'MtaaButchery';
  const hero = mediaMap.get(post.heroMediaId);
  const shareMedia = mediaMap.get(post.shareImageMediaId) || hero;
  const mins = readingTimeMinutes(post.blocks || []);
  const canonical = siteUrl ? `${siteUrl}/blog/${encodeURIComponent(post.slug)}` : '';
  const shareUrl = encodeURIComponent(canonical || `/blog/${post.slug}`);
  const shareTitle = encodeURIComponent(post.title);
  const idx = publishedPosts.findIndex((p) => p.id === post.id);
  const prevPost = idx > 0 ? publishedPosts[idx - 1] : null;
  const nextPost = idx >= 0 && idx < publishedPosts.length - 1 ? publishedPosts[idx + 1] : null;
  const related = publishedPosts.filter((p) => p.id !== post.id && (p.category === post.category || p.featured)).slice(0, 3);
  const catSlug = slugify(post.category || 'guides');

  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: siteUrl ? `${siteUrl}/` : '/' },
        { '@type': 'ListItem', position: 2, name: 'Journal', item: siteUrl ? `${siteUrl}/blog` : '/blog' },
        { '@type': 'ListItem', position: 3, name: post.title, item: canonical || `/blog/${post.slug}` }
      ]
    },
    {
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: post.title,
      description: post.excerpt || '',
      datePublished: post.publishAt || undefined,
      author: { '@type': 'Person', name: post.author || 'Mtaa Counter' },
      publisher: { '@type': 'Organization', name: siteName }
    }
  ];

  const shareBar = `
    <div style="display:flex;flex-wrap:wrap;gap:8px;padding:16px 0;border-top:1px solid var(--line);border-bottom:1px solid var(--line);align-items:center">
      <span class="field-hint" style="margin-right:4px">Share:</span>
      <a class="btn btn-secondary btn-sm" href="https://wa.me/?text=${shareTitle}%20${shareUrl}" target="_blank" rel="noopener noreferrer">WhatsApp</a>
      <a class="btn btn-secondary btn-sm" href="https://x.com/intent/tweet?text=${shareTitle}&url=${shareUrl}" target="_blank" rel="noopener noreferrer">X</a>
      <a class="btn btn-secondary btn-sm" href="https://www.facebook.com/sharer/sharer.php?u=${shareUrl}" target="_blank" rel="noopener noreferrer">Facebook</a>
      <a class="btn btn-secondary btn-sm" href="mailto:?subject=${shareTitle}&body=${shareUrl}">Email</a>
      <button type="button" class="btn btn-secondary btn-sm" id="copyPostLinkBtn">Copy Link</button>
    </div>
    <script>
      (function(){
        var b = document.getElementById('copyPostLinkBtn');
        if (!b) return;
        b.addEventListener('click', function(){
          if (navigator.clipboard) {
            navigator.clipboard.writeText(window.location.href).then(function(){ b.textContent = 'Copied'; }).catch(function(){});
          }
        });
      })();
    </script>`;

  const navLinks = (prevPost || nextPost)
    ? `<div style="display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;padding-top:12px">
        ${prevPost ? `<a href="/blog/${encodeURIComponent(prevPost.slug)}" class="btn btn-secondary btn-sm">&larr; ${escapeHtml(prevPost.title)}</a>` : '<span></span>'}
        ${nextPost ? `<a href="/blog/${encodeURIComponent(nextPost.slug)}" class="btn btn-secondary btn-sm">${escapeHtml(nextPost.title)} &rarr;</a>` : ''}
      </div>`
    : '';

  const relatedHtml = related.length
    ? `<section style="margin-top:36px;padding-top:24px;border-top:1px solid var(--line)">
        <h2 class="font-heading" style="margin:0 0 14px;font-size:1.7rem">Related Guides</h2>
        <div class="blog-grid">${related.map((p) => `
          <article class="card-ui blog-card">
            <p class="eyebrow">${escapeHtml(p.category || 'Guides')}</p>
            <h3><a href="/blog/${encodeURIComponent(p.slug)}">${escapeHtml(p.title)}</a></h3>
            <p class="muted-copy">${escapeHtml(p.excerpt || '')}</p>
          </article>`).join('')}
        </div>
      </section>`
    : '';

  const heroDims = hero && hero.width && hero.height ? ` width="${Number(hero.width)}" height="${Number(hero.height)}"` : '';
  return renderShellPage({
    title: `${post.title} — ${siteName}`,
    description: post.excerpt || '',
    canonicalUrl: canonical,
    ogImage: shareMedia ? (shareMedia.url || `/api/media/${shareMedia.storageKey || shareMedia.key}`) : '',
    noindex: Boolean(post.noindex || isPreview),
    jsonLd,
    theme: d.theme,
    siteName,
    blogEnabled: true,
    previewBanner: isPreview ? `DRAFT PREVIEW — Status: ${(post.status || 'draft').toUpperCase()} (not visible to public visitors)` : '',
    bodyHtml: `
      <nav class="breadcrumbs" aria-label="Breadcrumb"><a href="/">Home</a> / <a href="/blog">Journal</a> / <a href="/blog/category/${encodeURIComponent(catSlug)}">${escapeHtml(post.category || 'Guides')}</a> / <span>${escapeHtml(post.title)}</span></nav>
      <article class="post-article">
        <p class="eyebrow"><a href="/blog/category/${encodeURIComponent(catSlug)}" style="text-decoration:none">${escapeHtml(post.category || 'Guides')}</a> · ${escapeHtml(post.author || 'Mtaa Counter')} · ${escapeHtml((post.publishAt || '').slice(0, 10))} · ${mins} min read</p>
        <h1 class="display-title">${escapeHtml(post.title)}</h1>
        ${post.sample ? '<div class="notice-box"><strong>Sample article:</strong> Placeholder content for demonstration.</div>' : ''}
        ${hero ? `<figure class="post-figure"><img src="${escapeHtml(hero.url || `/api/media/${hero.storageKey || hero.key}`)}" alt="${escapeHtml(post.heroAlt || hero.alt || post.title)}"${heroDims} /></figure>` : ''}
        ${renderPostBlocks(post.blocks || [], mediaMap)}
        ${shareBar}
        ${navLinks}
        <div class="post-back"><a href="/blog" class="btn btn-secondary">&larr; All Guides</a></div>
      </article>
      ${relatedHtml}`
  });
}

export function renderProductPageHtml(product, d, siteUrl = '') {
  const mediaMap = new Map((d.media || []).map((m) => [m.id, m]));
  const siteName = d.branding?.siteName || 'MtaaButchery';
  const commerceEnabled = d.settings?.commerceEnabled !== false;
  const cat = (d.categories || []).find((c) => c.id === product.categoryId);
  const galleryIds = [...new Set([product.primaryMediaId, product.imageMediaId, ...(product.imageIds || [])].filter(Boolean))];
  const gallery = galleryIds.map((id) => mediaMap.get(id)).filter(Boolean);
  const hero = gallery[0] || null;
  const canonical = siteUrl ? `${siteUrl}/products/${encodeURIComponent(product.slug || product.id)}` : '';
  const activePrice = product.onOffer && Number.isInteger(product.offerPriceMinor) ? product.offerPriceMinor : product.priceMinor;
  const related = (d.products || [])
    .filter((p) => !p.archived && p.id !== product.id && p.categoryId === product.categoryId)
    .slice(0, 3);

  const stockLabel = product.stockStatus === 'out_of_stock'
    ? 'Out of stock'
    : product.stockStatus === 'made_to_order'
      ? 'Made to order'
      : 'In stock';

  const specs = Array.isArray(product.specs) && product.specs.length
    ? product.specs
    : [
        { label: 'Category', value: cat ? cat.name : 'Fresh Cuts' },
        { label: 'Unit', value: product.unit || 'per kg' },
        { label: 'Availability', value: stockLabel },
        ...(product.tag ? [{ label: 'Selection', value: product.tag }] : [])
      ];

  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: siteUrl ? `${siteUrl}/` : '/' },
        { '@type': 'ListItem', position: 2, name: cat ? cat.name : 'Catalog', item: siteUrl ? `${siteUrl}/#catalog` : '/#catalog' },
        { '@type': 'ListItem', position: 3, name: product.name, item: canonical || `/products/${product.slug || product.id}` }
      ]
    },
    ...(commerceEnabled
      ? [
          {
            '@context': 'https://schema.org',
            '@type': 'Product',
            name: product.name,
            description: product.description || '',
            category: cat ? cat.name : 'Butchery',
            ...(hero ? { image: hero.url || `/api/media/${hero.storageKey || hero.key}` } : {}),
            offers: {
              '@type': 'Offer',
              priceCurrency: product.currency || 'KES',
              price: (Number(activePrice || 0) / 100).toFixed(2),
              availability: product.stockStatus === 'out_of_stock'
                ? 'https://schema.org/OutOfStock'
                : 'https://schema.org/InStock'
            }
          }
        ]
      : [])
  ];

  const waDigits = String(d.settings?.whatsapp || '').replace(/[^0-9]/g, '');
  const waHref = waDigits
    ? `https://wa.me/${waDigits}?text=${encodeURIComponent(`Hi ${siteName}, I'd like to order: ${product.name} (${product.unit || 'per kg'}).`)}`
    : '';

  const docsHtml = Array.isArray(product.documents) && product.documents.length
    ? `<div class="card-ui" style="padding:18px;display:grid;gap:8px">
        <h2 class="font-heading" style="margin:0;font-size:1.35rem">Fact Sheets &amp; Care Guides</h2>
        ${product.documents.map((doc) => `<a href="${escapeHtml(safeUrl(doc.url, '#'))}" class="btn btn-secondary btn-sm" style="justify-self:start">${escapeHtml(doc.label || 'Download PDF')}</a>`).join('')}
      </div>`
    : '';

  return renderShellPage({
    title: `${product.name} — ${siteName}`,
    description: product.description || `${product.name} from ${siteName}`,
    canonicalUrl: canonical,
    ogImage: hero ? (hero.url || `/api/media/${hero.storageKey || hero.key}`) : '',
    jsonLd,
    theme: d.theme,
    siteName,
    blogEnabled: Boolean(d.settings?.blogEnabled),
    bodyHtml: `
      <nav class="breadcrumbs" aria-label="Breadcrumb"><a href="/">Home</a> / <a href="/#catalog">${escapeHtml(cat ? cat.name : 'Catalog')}</a> / <span>${escapeHtml(product.name)}</span></nav>
      <div class="featured-split" style="align-items:start">
        <div style="display:grid;gap:12px">
          <div class="featured-media-card art-frame ${cat ? `art-frame-${escapeHtml(cat.slug)}` : 'art-frame-beef'}">
            ${hero
              ? `<img id="prodHeroImg" src="${escapeHtml(hero.url || `/api/media/${hero.storageKey || hero.key}`)}" alt="${escapeHtml(hero.alt || product.name)}"${hero.width && hero.height ? ` width="${Number(hero.width)}" height="${Number(hero.height)}"` : ''} />`
              : `<div class="art-placeholder"><span>${escapeHtml(cat ? cat.name : 'Mtaa Cut')}</span></div>`}
          </div>
          ${gallery.length > 1
            ? `<div style="display:flex;gap:8px;flex-wrap:wrap">
                ${gallery.map((g, i) => `<button type="button" class="btn btn-secondary btn-sm" style="padding:2px;height:60px;width:76px;overflow:hidden" data-thumb-src="${escapeHtml(g.url || `/api/media/${g.storageKey || g.key}`)}" aria-label="View image ${i + 1}"><img src="${escapeHtml(g.url || `/api/media/${g.storageKey || g.key}`)}" alt="${escapeHtml(g.alt || product.name)}" style="width:100%;height:100%;object-fit:cover;border-radius:4px" /></button>`).join('')}
              </div>
              <script>(function(){var h=document.getElementById('prodHeroImg');document.querySelectorAll('[data-thumb-src]').forEach(function(b){b.addEventListener('click',function(){if(h)h.src=b.getAttribute('data-thumb-src');});});})();</script>`
            : ''}
        </div>

        <div style="display:grid;gap:16px">
          <div>
            <p class="eyebrow">${escapeHtml(cat ? cat.name : 'Fresh Cut')}${product.tag ? ` · ${escapeHtml(product.tag)}` : ''}</p>
            <h1 class="display-title">${escapeHtml(product.name)}</h1>
            ${product.sample ? '<span class="mono-tag mono-tag-draft">Sample Item</span>' : ''}
          </div>
          ${commerceEnabled
            ? `<div style="display:flex;align-items:baseline;gap:12px;flex-wrap:wrap">
                <span class="price-big">${escapeHtml(formatMoneyMinor(activePrice, product.currency || 'KES'))}</span>
                ${product.onOffer && Number.isInteger(product.offerPriceMinor) ? `<span style="text-decoration:line-through;color:var(--muted)" class="font-mono-num">${escapeHtml(formatMoneyMinor(product.priceMinor, product.currency || 'KES'))}</span>` : ''}
                <span class="muted-copy">${escapeHtml(product.unit || 'per kg')}</span>
              </div>`
            : ''}
          <p class="post-para">${escapeHtml(product.description || '')}</p>

          <div class="card-ui" style="overflow:hidden">
            <table style="width:100%;border-collapse:collapse;font-size:0.88rem">
              <tbody>
                ${specs.map((sp) => `<tr><th style="text-align:left;padding:10px 14px;border-bottom:1px solid var(--line);color:var(--muted);font-weight:600">${escapeHtml(sp.label)}</th><td style="text-align:right;padding:10px 14px;border-bottom:1px solid var(--line)" class="font-mono-num">${escapeHtml(sp.value)}</td></tr>`).join('')}
              </tbody>
            </table>
          </div>

          <div class="action-row" style="justify-content:flex-start">
            <a href="/?item=${encodeURIComponent(product.id)}#catalog" class="btn btn-primary">${commerceEnabled ? 'Order This Cut' : 'Enquire About This Cut'}</a>
            ${waHref ? `<a href="${escapeHtml(waHref)}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary">WhatsApp Counter</a>` : ''}
          </div>
          ${docsHtml}
        </div>
      </div>

      ${related.length
        ? `<section style="margin-top:48px;padding-top:28px;border-top:1px solid var(--line)">
            <h2 class="font-heading" style="margin:0 0 18px;font-size:1.8rem">Related Cuts</h2>
            <div class="grid-3">
              ${related.map((r) => `
                <article class="card-ui" style="padding:18px;display:grid;gap:8px">
                  <h3 style="margin:0;font-size:1.05rem"><a href="/products/${encodeURIComponent(r.slug || r.id)}" style="text-decoration:none">${escapeHtml(r.name)}</a></h3>
                  <p class="muted-copy" style="font-size:0.84rem">${escapeHtml(r.description || '')}</p>
                  ${commerceEnabled ? `<strong class="font-mono-num">${escapeHtml(formatMoneyMinor(r.onOffer && Number.isInteger(r.offerPriceMinor) ? r.offerPriceMinor : r.priceMinor, r.currency || 'KES'))}</strong>` : ''}
                </article>`).join('')}
            </div>
          </section>`
        : ''}`
  });
}
