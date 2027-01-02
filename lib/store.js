import fs from 'node:fs';
import path from 'node:path';
import { THEME_PRESETS } from './rules.js';
import { getPool, hasPostgresConfig } from './pg.js';
import {
  nonNilArray,
  normalizeCustomerKey,
  getScheduleStatus,
  isBusinessClosedNow
} from './domain.js';

export { getScheduleStatus, isBusinessClosedNow, hasPostgresConfig };

const DATA_FILE = path.join(process.cwd(), 'data.json');
const STORE_MODE = process.env.STORE_MODE === 'file' ? 'file' : 'memory';

export const DEFAULT_SITE_WORDING = {
  heroEyebrow: 'Grass-Fed Kenyan Heritage Butchery',
  heroHeading: 'Elevate Your Meat Experience.',
  heroSubtitle: 'Pasture-raised Laikipia beef, dry-aged steaks, prime nyama choma cuts, heritage lamb & mbuzi, and small-batch Kenyan spice blends — cut to order and delivered chilled across Nairobi.',
  heroPrimaryCta: 'Shop Fresh Cuts',
  heroSecondaryCta: 'Recipes & Calculators',
  categoriesEyebrow: 'Shop By Cook',
  categoriesHeading: 'What are you making?',
  categoriesNote: 'Every cut trimmed by our master butchers and vacuum-sealed for maximum freshness.',
  seasoningsEyebrow: 'Small-Batch Spices',
  seasoningsHeading: 'Use It On Everything®',
  seasoningsNote: 'Zero anti-caking fillers. Freshly cracked Kenyan peppercorns, sea salt, garlic, and smoked paprika.',
  catalogEyebrow: 'Approved Counter Catalog',
  catalogHeading: 'Fresh Cuts & Offers',
  searchPlaceholder: 'Search nyama choma, ribeye, boerewors, rub...',
  basketTitle: 'Your Enquiry Basket',
  orderButtonLabel: 'Save & Send Order',
  backToTopLabel: 'Back to top'
};

export const REF_HERO_IMAGE = 'https://images.unsplash.com/photo-1558030006-450675393462?auto=format&fit=crop&w=1800&q=85';

export function defaultData() {
  return {
    version: 8,
    updatedAt: new Date().toISOString(),
    theme: { ...THEME_PRESETS.editorialWarm },
    draftTheme: null,
    adminAuth: null,
    branding: {
      siteName: 'MtaaButchery',
      tagline: 'Craft Kenyan Cuts',
      offer: 'Pasture-raised Laikipia beef, dry-aged steaks, prime nyama choma cuts, heritage lamb & mbuzi, and small-batch Kenyan spice blends — cut to order and delivered chilled across Nairobi.',
      logoMediaId: null,
      faviconMediaId: null
    },
    siteWording: { ...DEFAULT_SITE_WORDING },
    settings: {
      email: 'hello@mtaabutchery.co.ke',
      whatsapp: '254700000000',
      phone: '+254 700 000 000',
      address: 'Nkaimoronya / Nairobi, Kenya',
      blogEnabled: false,
      commerceEnabled: true,
      portfolioEnabled: true,
      socials: { facebook: '', x: '', instagram: '', linkedin: '', youtube: '', tiktok: '' }
    },
    schedule: {
      timezone: 'Africa/Nairobi',
      hours: {
        mon: { closed: true, open: '08:00', close: '19:00' },
        tue: { closed: false, open: '08:00', close: '19:00' },
        wed: { closed: false, open: '08:00', close: '19:00' },
        thu: { closed: false, open: '08:00', close: '19:00' },
        fri: { closed: false, open: '08:00', close: '19:00' },
        sat: { closed: false, open: '08:00', close: '19:00' },
        sun: { closed: false, open: '08:00', close: '19:00' }
      },
      closedTickerMessage: 'Closed right now — Orders placed today are saved and queued for our next open day.',
      closedOrderMessage: 'We are currently closed. Your order request is saved and our counter team will confirm on the next open day.'
    },
    menus: {
      header: [
        { id: 'm-calc', label: 'DIY Calculator', href: '#calculator', children: [] },
        { id: 'm-cuts', label: 'Cuts & Bundles', href: '#bundle', children: [] },
        { id: 'm-spices', label: 'Spices & Rubs', href: '#seasonings', children: [] },
        { id: 'm-about', label: 'About', href: '#promises', children: [] }
      ],
      footer: [
        { id: 'f-cuts', label: 'Fresh Cuts', href: '#categories', children: [] },
        { id: 'f-spices', label: 'Spice Blends', href: '#seasonings', children: [] },
        { id: 'f-box', label: 'Weekend Boxes', href: '#bundle', children: [] },
        { id: 'f-calc', label: 'DIY Calculator', href: '#calculator', children: [] }
      ],
      spotlight: {
        title: '21-Day Dry-Aged Tomahawk',
        pitch: 'Pasture-raised Laikipia beef, bone-in for deep charcoal flavour.',
        ctaLabel: 'Explore Featured Cut',
        ctaHref: '#featured',
        imageUrl: 'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=600&q=80',
        mediaId: null
      }
    },
    footerConfig: {
      columns: [
        {
          title: 'Shop',
          links: [
            { label: 'Fresh Cuts', href: '#categories' },
            { label: 'Spice Blends', href: '#seasonings' },
            { label: 'Weekend Boxes', href: '#bundle' },
            { label: 'DIY Calculator', href: '#calculator' }
          ]
        },
        {
          title: 'Contact',
          links: [
            { label: 'Working Hours', href: '#hours' },
            { label: 'Mtaa Rewards', href: '#rewards' },
            { label: 'Our Standards', href: '#promises' }
          ]
        }
      ],
      newsletterTitle: "Butcher's Dispatch Newsletter",
      newsletterCopy: 'Weekly dry-aged drop alerts and nyama choma tips straight from our counter.',
      newsletterPlaceholder: 'you@example.com',
      copyright: '© 2026 MtaaButchery. All rights reserved.',
      rightNote: 'Sample prices shown pending live inventory confirmation.',
      showWatermark: false
    },
    categories: [
      { id: 'cat-choma', name: 'Nyama Choma', slug: 'nyama-choma', tagline: 'Tender ribs & charcoal classics', sortOrder: 0, showInNav: true, archived: false, promoOnly: false, imageMediaId: null, imageUrl: 'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=600&q=80' },
      { id: 'cat-steaks', name: 'Ribeye & Steaks', slug: 'ribeye-steaks', tagline: 'Dry-aged Laikipia reserve cuts', sortOrder: 1, showInNav: true, archived: false, promoOnly: false, imageMediaId: null, imageUrl: 'https://images.unsplash.com/photo-1607623814075-e51df1bdc82f?auto=format&fit=crop&w=600&q=80' },
      { id: 'cat-brisket', name: 'Slow-Cook Brisket', slug: 'slow-cook-brisket', tagline: 'Smoker-ready flat & point cuts', sortOrder: 2, showInNav: true, archived: false, promoOnly: false, imageMediaId: null, imageUrl: 'https://images.unsplash.com/photo-1529692236671-f1f6cf9683ba?auto=format&fit=crop&w=600&q=80' },
      { id: 'cat-sausage', name: 'Homemade Sausages', slug: 'homemade-sausages', tagline: 'Coarse boerewors in natural casings', sortOrder: 3, showInNav: true, archived: false, promoOnly: false, imageMediaId: null, imageUrl: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=600&q=80' },
      { id: 'cat-burgers', name: 'Burgers & Mince', slug: 'burgers-mince', tagline: 'Fresh daily 80/20 chuck blend', sortOrder: 4, showInNav: true, archived: false, promoOnly: false, imageMediaId: null, imageUrl: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=600&q=80' },
      { id: 'cat-lamb', name: 'Lamb & Mbuzi', slug: 'lamb-mbuzi', tagline: 'Highland racks & heritage goat', sortOrder: 5, showInNav: true, archived: false, promoOnly: false, imageMediaId: null, imageUrl: 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=600&q=80' },
      { id: 'cat-spices', name: 'Spice Blends', slug: 'spices', tagline: 'Small-batch Kenyan shaker rubs', sortOrder: 6, showInNav: true, archived: false, promoOnly: false, imageMediaId: null, imageUrl: 'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?auto=format&fit=crop&w=600&q=80' },
      { id: 'cat-boards', name: 'Cutlery & Boards', slug: 'cutlery-boards', tagline: 'Solid acacia carving boards', sortOrder: 7, showInNav: true, archived: false, promoOnly: false, imageMediaId: null, imageUrl: 'https://images.unsplash.com/photo-1590794056226-79ef3a8147e1?auto=format&fit=crop&w=600&q=80' },
      { id: 'cat-promo-empty', name: 'Seasonal Drops', slug: 'seasonal-drops', tagline: 'Limited campaign bundles', sortOrder: 8, showInNav: true, archived: false, promoOnly: true, imageMediaId: null, imageUrl: '' }
    ],
    products: [
      {
        id: 'cat-choma-ribs',
        slug: 'mbuzi-choma-ribs',
        categoryId: 'cat-choma',
        name: 'Mbuzi Choma Ribs',
        description: 'Tender pasture-raised goat ribs, trimmed for slow charcoal roasting.',
        unit: 'per kg',
        tag: 'Best Seller',
        priceMinor: 185000,
        offerPriceMinor: null,
        onOffer: false,
        currency: 'KES',
        stockStatus: 'in_stock',
        groupKey: '',
        variantLabel: '',
        isAlcoholic: false,
        featured: false,
        imageUrl: 'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=600&q=80',
        imageIds: [],
        primaryMediaId: null,
        sortOrder: 0,
        archived: false,
        sample: true,
        priceStatus: 'sample',
        sourceRef: 'reference-html'
      },
      {
        id: 'tomahawk-reserve',
        slug: '21-day-dry-aged-tomahawk',
        categoryId: 'cat-steaks',
        name: '21-Day Dry-Aged Tomahawk',
        description: '1.2kg bone-in Laikipia ribeye steak aged 21 days for deep nutty flavour.',
        unit: '1.2kg cut',
        tag: 'Reserve',
        priceMinor: 485000,
        offerPriceMinor: null,
        onOffer: false,
        currency: 'KES',
        stockStatus: 'in_stock',
        groupKey: 'tomahawk-21d',
        variantLabel: '1.2kg Bone-In',
        isAlcoholic: false,
        featured: true,
        imageUrl: 'https://images.unsplash.com/photo-1607623814075-e51df1bdc82f?auto=format&fit=crop&w=1000&q=80',
        imageIds: [],
        primaryMediaId: null,
        sortOrder: 1,
        archived: false,
        sample: true,
        priceStatus: 'sample',
        sourceRef: 'reference-html'
      },
      {
        id: 'tomahawk-reserve-xl',
        slug: '21-day-dry-aged-tomahawk-1-6kg',
        categoryId: 'cat-steaks',
        name: '21-Day Dry-Aged Tomahawk',
        description: '1.6kg sharing bone-in Laikipia ribeye steak aged 21 days over Himalayan salt.',
        unit: '1.6kg cut',
        tag: 'Reserve',
        priceMinor: 615000,
        offerPriceMinor: null,
        onOffer: false,
        currency: 'KES',
        stockStatus: 'in_stock',
        groupKey: 'tomahawk-21d',
        variantLabel: '1.6kg Sharing',
        isAlcoholic: false,
        featured: false,
        imageUrl: 'https://images.unsplash.com/photo-1607623814075-e51df1bdc82f?auto=format&fit=crop&w=1000&q=80',
        imageIds: [],
        primaryMediaId: null,
        sortOrder: 2,
        archived: false,
        sample: true,
        priceStatus: 'sample',
        sourceRef: 'reference-html'
      },
      {
        id: 'cat-brisket-whole',
        slug: 'whole-packer-brisket',
        categoryId: 'cat-brisket',
        name: 'Whole Packer Brisket',
        description: 'Well-marbled beef brisket flat & point ideal for 12-hour low smoke.',
        unit: 'per kg',
        tag: 'Smoker Cut',
        priceMinor: 320000,
        offerPriceMinor: 285000,
        onOffer: true,
        currency: 'KES',
        stockStatus: 'in_stock',
        groupKey: '',
        variantLabel: '',
        isAlcoholic: false,
        featured: false,
        imageUrl: 'https://images.unsplash.com/photo-1529692236671-f1f6cf9683ba?auto=format&fit=crop&w=600&q=80',
        imageIds: [],
        primaryMediaId: null,
        sortOrder: 3,
        archived: false,
        sample: true,
        priceStatus: 'sample',
        sourceRef: 'reference-html'
      },
      {
        id: 'cat-sausage-coil',
        slug: 'heritage-boerewors-coil',
        categoryId: 'cat-sausage',
        name: 'Heritage Boerewors Coil',
        description: 'Coarse-ground beef & coriander coil stuffed in natural casings.',
        unit: 'per kg',
        tag: 'House-Made',
        priceMinor: 125000,
        offerPriceMinor: null,
        onOffer: false,
        currency: 'KES',
        stockStatus: 'in_stock',
        groupKey: '',
        variantLabel: '',
        isAlcoholic: false,
        featured: false,
        imageUrl: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=600&q=80',
        imageIds: [],
        primaryMediaId: null,
        sortOrder: 4,
        archived: false,
        sample: true,
        priceStatus: 'sample',
        sourceRef: 'reference-html'
      },
      {
        id: 'cat-burger-patties',
        slug: 'wagyu-style-smash-patties',
        categoryId: 'cat-burgers',
        name: 'Wagyu-Style Smash Patties',
        description: 'Four 180g chuck-and-brisket patties ground fresh every morning.',
        unit: 'pack of 4',
        tag: '80/20 Blend',
        priceMinor: 140000,
        offerPriceMinor: null,
        onOffer: false,
        currency: 'KES',
        stockStatus: 'in_stock',
        groupKey: '',
        variantLabel: '',
        isAlcoholic: false,
        featured: false,
        imageUrl: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=600&q=80',
        imageIds: [],
        primaryMediaId: null,
        sortOrder: 5,
        archived: false,
        sample: true,
        priceStatus: 'sample',
        sourceRef: 'reference-html'
      },
      {
        id: 'cat-lamb-rack',
        slug: 'rack-of-highland-lamb',
        categoryId: 'cat-lamb',
        name: 'Rack of Highland Lamb',
        description: 'Frenched 8-bone rack ready for rosemary garlic crusting.',
        unit: 'per rack',
        tag: 'Premium',
        priceMinor: 265000,
        offerPriceMinor: null,
        onOffer: false,
        currency: 'KES',
        stockStatus: 'in_stock',
        groupKey: '',
        variantLabel: '',
        isAlcoholic: false,
        featured: false,
        imageUrl: 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=600&q=80',
        imageIds: [],
        primaryMediaId: null,
        sortOrder: 6,
        archived: false,
        sample: true,
        priceStatus: 'sample',
        sourceRef: 'reference-html'
      },
      {
        id: 'cat-spices-box',
        slug: 'weekend-choma-box',
        categoryId: 'cat-spices',
        name: 'Weekend Choma Box',
        description: '3kg mixed heritage cuts paired with 2 full-size shaker rubs.',
        unit: '3kg box',
        tag: 'Save 12%',
        priceMinor: 590000,
        offerPriceMinor: null,
        onOffer: false,
        currency: 'KES',
        stockStatus: 'in_stock',
        groupKey: '',
        variantLabel: '',
        isAlcoholic: false,
        featured: false,
        imageUrl: 'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?auto=format&fit=crop&w=600&q=80',
        imageIds: [],
        primaryMediaId: null,
        sortOrder: 7,
        archived: false,
        sample: true,
        priceStatus: 'sample',
        sourceRef: 'reference-html'
      },
      {
        id: 'cat-boards-acacia',
        slug: '32-inch-acacia-choma-board',
        categoryId: 'cat-boards',
        name: '32" Acacia Choma Board',
        description: 'Hand-oiled solid acacia carving board with deep juice moat.',
        unit: 'each',
        tag: 'Heirloom',
        priceMinor: 420000,
        offerPriceMinor: null,
        onOffer: false,
        currency: 'KES',
        stockStatus: 'in_stock',
        groupKey: '',
        variantLabel: '',
        isAlcoholic: false,
        featured: false,
        imageUrl: 'https://images.unsplash.com/photo-1590794056226-79ef3a8147e1?auto=format&fit=crop&w=600&q=80',
        imageIds: [],
        primaryMediaId: null,
        sortOrder: 8,
        archived: false,
        sample: true,
        priceStatus: 'sample',
        sourceRef: 'reference-html'
      },
      {
        id: 'rub-choma',
        slug: 'nyama-choma-rub',
        categoryId: 'cat-spices',
        name: 'Nyama Choma Rub',
        description: 'Cracked coriander, roasted garlic, sea salt & bird’s eye warmth.',
        unit: '180g shaker',
        tag: '4.9 (142)',
        priceMinor: 65000,
        offerPriceMinor: null,
        onOffer: false,
        currency: 'KES',
        stockStatus: 'in_stock',
        groupKey: 'choma-rub',
        variantLabel: '180g Shaker',
        isAlcoholic: false,
        featured: false,
        imageUrl: 'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?auto=format&fit=crop&w=500&q=80',
        imageIds: [],
        primaryMediaId: null,
        sortOrder: 9,
        archived: false,
        sample: true,
        priceStatus: 'sample',
        sourceRef: 'reference-html'
      },
      {
        id: 'rub-choma-refill',
        slug: 'nyama-choma-rub-refill',
        categoryId: 'cat-spices',
        name: 'Nyama Choma Rub',
        description: 'Pantry refill pouch of cracked coriander, roasted garlic, sea salt & bird’s eye chilli.',
        unit: '400g refill',
        tag: 'Value Pack',
        priceMinor: 115000,
        offerPriceMinor: null,
        onOffer: false,
        currency: 'KES',
        stockStatus: 'in_stock',
        groupKey: 'choma-rub',
        variantLabel: '400g Refill',
        isAlcoholic: false,
        featured: false,
        imageUrl: 'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?auto=format&fit=crop&w=500&q=80',
        imageIds: [],
        primaryMediaId: null,
        sortOrder: 10,
        archived: false,
        sample: true,
        priceStatus: 'sample',
        sourceRef: 'reference-html'
      },
      {
        id: 'rub-spgb',
        slug: 'classic-spgb',
        categoryId: 'cat-spices',
        name: 'Classic SPG&B',
        description: 'Balanced salt, coarse pepper, garlic & butter powder for steaks.',
        unit: '180g shaker',
        tag: '4.8 (98)',
        priceMinor: 55000,
        offerPriceMinor: null,
        onOffer: false,
        currency: 'KES',
        stockStatus: 'in_stock',
        groupKey: '',
        variantLabel: '',
        isAlcoholic: false,
        featured: false,
        imageUrl: 'https://images.unsplash.com/photo-1532336414038-cf19250c5757?auto=format&fit=crop&w=500&q=80',
        imageIds: [],
        primaryMediaId: null,
        sortOrder: 11,
        archived: false,
        sample: true,
        priceStatus: 'sample',
        sourceRef: 'reference-html'
      },
      {
        id: 'rub-rift',
        slug: 'bold-rift-valley-pepper',
        categoryId: 'cat-spices',
        name: 'Bold Rift Valley Pepper',
        description: 'Coarse highland black peppercorn blend built for brisket bark.',
        unit: '180g shaker',
        tag: '4.9 (76)',
        priceMinor: 70000,
        offerPriceMinor: null,
        onOffer: false,
        currency: 'KES',
        stockStatus: 'in_stock',
        groupKey: '',
        variantLabel: '',
        isAlcoholic: false,
        featured: false,
        imageUrl: 'https://images.unsplash.com/photo-1506368249639-73a05d6f6488?auto=format&fit=crop&w=500&q=80',
        imageIds: [],
        primaryMediaId: null,
        sortOrder: 12,
        archived: false,
        sample: true,
        priceStatus: 'sample',
        sourceRef: 'reference-html'
      },
      {
        id: 'rub-smoke',
        slug: 'smokehouse-black',
        categoryId: 'cat-spices',
        name: 'Smokehouse Black',
        description: 'Activated charcoal, smoked paprika & espresso dust.',
        unit: '180g shaker',
        tag: '5.0 (64)',
        priceMinor: 75000,
        offerPriceMinor: null,
        onOffer: false,
        currency: 'KES',
        stockStatus: 'in_stock',
        groupKey: '',
        variantLabel: '',
        isAlcoholic: false,
        featured: false,
        imageUrl: 'https://images.unsplash.com/photo-1615485290382-441e4d049cb5?auto=format&fit=crop&w=500&q=80',
        imageIds: [],
        primaryMediaId: null,
        sortOrder: 13,
        archived: false,
        sample: true,
        priceStatus: 'sample',
        sourceRef: 'reference-html'
      }
    ],
    offerPackages: [
      {
        id: 'pkg-weekend-choma',
        eyebrow: "Butcher's Reserve Flagship",
        name: 'The 21-Day Dry-Aged Tomahawk & Choma Board',
        description: 'A show-stopping 1.2kg bone-in ribeye steak carved from grass-fed highland cattle, paired with our solid acacia 32" Mtaa Carving Board with deep juice channels.',
        bullets: [
          'Rich, nutty marbling developed over 21 days in our climate-controlled locker.',
          'Hand-trimmed to 2 inches thick — ideal for reverse-sear or open charcoal.',
          'Delivered chilled at 0–4°C with complimentary Nyama Choma seasoning sample.'
        ],
        priceMinor: 485000,
        currency: 'KES',
        ctaLabel: 'Add to Basket',
        imageMediaId: null,
        imageUrl: 'https://images.unsplash.com/photo-1607623814075-e51df1bdc82f?auto=format&fit=crop&w=1000&q=80',
        alt: '21-Day Dry-Aged Tomahawk and Carving Board',
        startsAt: null,
        endsAt: null,
        active: true,
        sortOrder: 0,
        sample: true
      }
    ],
    offers: [
      {
        id: 'off-brisket-weekend',
        title: 'Weekend Smoker Brisket Special',
        description: 'Save KES 350/kg on Whole Packer Brisket when ordering for your weekend cook.',
        discountType: 'fixed',
        discountValueMinor: 35000,
        targetType: 'product',
        targetId: 'cat-brisket-whole',
        startsAt: null,
        endsAt: null,
        active: true,
        sortOrder: 0
      }
    ],
    branches: [
      {
        id: 'br-nairobi-hq',
        name: 'Nairobi Flagship Counter (Nkaimoronya)',
        address: 'Nkaimoronya / Nairobi, Kenya',
        phone: '+254700000000',
        lat: -1.3917,
        lng: 36.7586,
        radiusKm: 25,
        active: true,
        sortOrder: 0
      }
    ],
    holidays: [],
    users: [{ id: 'usr-owner', email: process.env.ADMIN_EMAIL || 'owner@mtaabutchery.co.ke', role: 'owner', status: 'active' }],
    invites: [],
    pages: [
      {
        id: 'pg-home',
        slug: 'home',
        title: 'Home',
        status: 'published',
        archived: false,
        metaTitle: 'MtaaButchery — Craft Kenyan Butchery & Spice Shop',
        metaDescription: 'Grass-fed Kenyan beef, dry-aged steaks, nyama choma cuts, heritage lamb & mbuzi, and signature spice blends. Cold-chain Nairobi delivery.',
        noindex: false,
        sections: [
          {
            id: 'sec-hero',
            type: 'hero',
            visible: true,
            eyebrow: 'Grass-Fed Kenyan Heritage Butchery',
            heading: 'Elevate Your Meat Experience.',
            body: 'Pasture-raised Laikipia beef, dry-aged steaks, prime nyama choma cuts, heritage lamb & mbuzi, and small-batch Kenyan spice blends — cut to order and delivered chilled across Nairobi.',
            ctaLabel: 'Shop Fresh Cuts',
            ctaHref: '#categories',
            mediaPosition: 'background',
            imageUrl: REF_HERO_IMAGE,
            imageMediaId: null,
            alt: 'Freshly grilled prime steak over glowing embers'
          }
        ]
      }
    ],
    posts: [
      {
        id: 'post-trimming-sear',
        slug: 'trimming-for-sear',
        title: 'How to Dry-Pat & Sear Counter Steaks',
        status: 'published',
        archived: false,
        publishAt: '2026-01-01T00:00:00.000Z',
        excerpt: 'Pat steaks bone dry, salt 45 minutes ahead, and let your charcoal settle into glowing white embers.',
        category: 'Guides',
        tags: ['steak', 'sear', 'choma'],
        author: 'Mtaa Counter',
        featured: true,
        heroMediaId: null,
        heroAlt: '',
        noindex: false,
        sample: true,
        oldSlugs: [],
        blocks: [
          { id: 'b-1', type: 'paragraph', text: 'Moisture is the enemy of a good crust. Always pat your steak dry and read **our counter notes** before firing the jiko.' },
          { id: 'b-2', type: 'heading', level: 2, text: 'Timing your salt' },
          { id: 'b-3', type: 'paragraph', text: 'Salt draws moisture up in the first ten minutes, then reabsorbs into the fibres. Season **45 minutes prior** for a deep, even sear.' }
        ]
      }
    ],
    redirects: [],
    media: [],
    leads: [],
    newsletter: [],
    activityLog: [],
    sectionTemplates: []
  };
}

let memoryState = defaultData();
let cachedFile = { mtimeMs: -1, size: -1, data: null };

export function normalize(parsed) {
  const base = defaultData();
  const src = parsed && typeof parsed === 'object' ? parsed : {};
  const out = { ...base, ...src };
  out.branding = { ...base.branding, ...(src.branding || {}) };
  out.siteWording = { ...DEFAULT_SITE_WORDING, ...(src.siteWording && typeof src.siteWording === 'object' ? src.siteWording : {}) };
  out.settings = {
    ...base.settings,
    ...(src.settings || {}),
    blogEnabled: Boolean(src.settings?.blogEnabled),
    commerceEnabled: src.settings?.commerceEnabled !== false,
    portfolioEnabled: src.settings?.portfolioEnabled !== false,
    socials: { ...base.settings.socials, ...(src.settings?.socials || {}) }
  };
  out.schedule = {
    ...base.schedule,
    ...(src.schedule || {}),
    hours: { ...base.schedule.hours, ...(src.schedule?.hours || {}) }
  };
  out.menus = {
    ...base.menus,
    ...(src.menus || {}),
    spotlight: { ...base.menus.spotlight, ...(src.menus?.spotlight || {}) }
  };
  out.menus.header = nonNilArray(out.menus.header).length ? out.menus.header : base.menus.header;
  out.menus.footer = nonNilArray(out.menus.footer);
  out.footerConfig = { ...base.footerConfig, ...(src.footerConfig || {}) };
  out.footerConfig.columns = nonNilArray(out.footerConfig.columns).length ? out.footerConfig.columns : base.footerConfig.columns;
  out.theme = { ...base.theme, ...(src.theme || {}) };
  if (!out.theme.primaryInk) out.theme.primaryInk = '#FFFFFF';
  out.adminAuth = src.adminAuth && typeof src.adminAuth === 'object' ? src.adminAuth : null;

  for (const key of ['categories', 'offerPackages', 'offers', 'branches', 'holidays', 'pages', 'posts', 'redirects', 'media', 'leads', 'products', 'users', 'invites', 'newsletter', 'activityLog', 'sectionTemplates']) {
    out[key] = nonNilArray(src[key]);
  }

  out.categories = out.categories.map((c) => ({
    ...c,
    promoOnly: Boolean(c?.promoOnly ?? c?.promo_only),
    tagline: String(c?.tagline || ''),
    imageUrl: String(c?.imageUrl || c?.image_url || ''),
    imageMediaId: c?.imageMediaId ?? c?.image_media_id ?? null
  }));
  out.pages = out.pages.map((pg) => ({
    ...pg,
    sections: nonNilArray(pg?.sections)
  }));
  out.posts = out.posts.map((pt) => ({
    ...pt,
    tags: nonNilArray(pt?.tags),
    oldSlugs: nonNilArray(pt?.oldSlugs),
    blocks: nonNilArray(pt?.blocks)
  }));
  out.products = out.products.map((p) => ({
    ...p,
    slug: String(p?.slug || p?.id || 'cut').toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '') || 'cut',
    groupKey: String(p?.groupKey ?? p?.group_key ?? '').trim(),
    variantLabel: String(p?.variantLabel ?? p?.variant_label ?? '').trim(),
    isAlcoholic: Boolean(p?.isAlcoholic ?? p?.is_alcoholic),
    featured: Boolean(p?.featured),
    imageUrl: String(p?.imageUrl ?? p?.image_url ?? ''),
    specs: nonNilArray(p?.specs),
    documents: nonNilArray(p?.documents),
    imageIds: nonNilArray(p?.imageIds)
  }));
  out.offerPackages = out.offerPackages.map((o) => ({
    ...o,
    bullets: nonNilArray(o?.bullets),
    imageUrl: String(o?.imageUrl ?? o?.image_url ?? ''),
    startsAt: o?.startsAt ?? o?.starts_at ?? null,
    endsAt: o?.endsAt ?? o?.ends_at ?? null
  }));
  out.leads = out.leads.map((l) => ({
    ...l,
    contactNormalized: String(l?.contactNormalized || l?.contact_normalized || normalizeCustomerKey(l?.contact || '')),
    branchId: l?.branchId ?? l?.branch_id ?? null,
    basket: nonNilArray(l?.basket),
    read: Boolean(l?.read ?? l?.isRead)
  }));
  out.branches = out.branches.map((b) => ({
    ...b,
    lat: b?.lat === null || b?.lat === undefined || b?.lat === '' ? null : Number(b.lat),
    lng: b?.lng === null || b?.lng === undefined || b?.lng === '' ? null : Number(b.lng),
    radiusKm: b?.radiusKm === null || b?.radiusKm === undefined || b?.radiusKm === '' ? (b?.radius_km != null ? Number(b.radius_km) : null) : Number(b.radiusKm),
    active: b?.active !== false
  }));
  out.holidays = out.holidays.map((h) => ({
    ...h,
    date: String(h?.date || h?.holidayDate || h?.holiday_date || '').slice(0, 10),
    label: String(h?.label || 'Public Holiday'),
    closedMessage: String(h?.closedMessage || h?.closed_message || '')
  }));
  return out;
}

export function computeOverviewAnalytics(data, now = new Date()) {
  const leads = nonNilArray(data?.leads);
  const products = nonNilArray(data?.products).filter((p) => !p.archived);
  const categories = nonNilArray(data?.categories).filter((c) => !c.archived);

  const safeNow = now instanceof Date ? now : new Date(now);
  const nowMs = Number.isNaN(safeNow.getTime()) ? Date.now() : safeNow.getTime();
  // 7-day order trend (real data only — zeroes when empty)
  const dayBuckets = [];
  for (let i = 6; i >= 0; i -= 1) {
    const dt = new Date(nowMs - i * 86400 * 1000);
    const key = dt.toISOString().slice(0, 10);
    dayBuckets.push({ date: key, label: key.slice(5), orders: 0, revenueMinor: 0 });
  }
  const bucketMap = new Map(dayBuckets.map((b) => [b.date, b]));

  const itemTallies = new Map();
  const customerMap = new Map();
  let totalValueMinor = 0;

  for (const l of leads) {
    const ordVal = Number(l.totalMinor || 0);
    totalValueMinor += ordVal;
    const dateKey = String(l.createdAt || '').slice(0, 10);
    if (bucketMap.has(dateKey)) {
      const b = bucketMap.get(dateKey);
      b.orders += 1;
      b.revenueMinor += ordVal;
    }
    for (const item of nonNilArray(l.basket)) {
      const key = String(item.id || item.name || 'item');
      const prev = itemTallies.get(key) || { id: key, name: item.name || key, qty: 0, revenueMinor: 0 };
      prev.qty += Number(item.qty || 0);
      prev.revenueMinor += Number(item.lineTotalMinor ?? (Number(item.qty || 0) * Number(item.unitPriceMinor ?? item.priceMinor ?? 0)));
      itemTallies.set(key, prev);
    }
    const custKey = l.contactNormalized || normalizeCustomerKey(l.contact || '') || l.name || l.id;
    const prevCust = customerMap.get(custKey) || {
      key: custKey,
      name: l.name || 'Customer',
      contact: l.contact || '',
      orders: 0,
      totalSpentMinor: 0,
      totalMinor: 0,
      lastOrderAt: l.createdAt || null
    };
    prevCust.orders += 1;
    prevCust.totalSpentMinor += ordVal;
    prevCust.totalMinor += ordVal;
    if (l.createdAt && (!prevCust.lastOrderAt || l.createdAt > prevCust.lastOrderAt)) {
      prevCust.lastOrderAt = l.createdAt;
      prevCust.name = l.name || prevCust.name;
    }
    customerMap.set(custKey, prevCust);
  }

  const catCounts = categories.map((c) => ({
    id: c.id,
    name: c.name,
    count: products.filter((p) => p.categoryId === c.id).length
  }));

  const topItems = [...itemTallies.values()].sort((a, b) => b.qty - a.qty).slice(0, 5);
  const customers = [...customerMap.values()].sort((a, b) => b.orders - a.orders || b.totalSpentMinor - a.totalSpentMinor);

  return {
    totalOrders: leads.length,
    totalValueMinor,
    last7Days: dayBuckets,
    categoryShare: catCounts,
    topItems,
    recentOrders: leads.slice(0, 5).map((l) => ({
      id: l.id,
      reference: l.reference || `MB-${String(l.id).slice(0, 6).toUpperCase()}`,
      name: l.name,
      status: l.status || 'pending',
      totalMinor: Number(l.totalMinor || 0),
      createdAt: l.createdAt || null
    })),
    customers
  };
}

export function recordActivity(data, actorEmail, action, target = '') {
  if (!data || typeof data !== 'object') return;
  data.activityLog = nonNilArray(data.activityLog);
  data.activityLog.unshift({
    id: `act-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    actorEmail: String(actorEmail || 'system'),
    action: String(action || 'update'),
    target: String(target || '').slice(0, 140),
    createdAt: new Date().toISOString()
  });
  if (data.activityLog.length > 100) data.activityLog.length = 100;
}

export async function readStorePg() {
  const pool = getPool();
  if (!pool) return { ok: false, error: 'DATABASE_URL is not configured.' };
  const client = await pool.connect();
  try {
    const stateRes = await client.query('SELECT * FROM site_state WHERE id = 1');
    if (!stateRes.rows.length) {
      return { ok: true, data: defaultData() };
    }
    const row = stateRes.rows[0];
    const [
      cats, prods, pkgs, offersRes, branchesRes, holidaysRes,
      footerRow, pages, posts, redirects, media, leads, users, invites, newsRows, actRows, tplRows
    ] = await Promise.all([
      client.query('SELECT * FROM categories ORDER BY sort_order ASC, name ASC'),
      client.query('SELECT * FROM products ORDER BY sort_order ASC, name ASC'),
      client.query('SELECT * FROM offer_packages ORDER BY sort_order ASC, name ASC'),
      client.query('SELECT * FROM offers ORDER BY sort_order ASC, title ASC').catch(() => ({ rows: [] })),
      client.query('SELECT * FROM branches ORDER BY sort_order ASC, name ASC').catch(() => ({ rows: [] })),
      client.query('SELECT * FROM holidays ORDER BY holiday_date ASC').catch(() => ({ rows: [] })),
      client.query('SELECT config_json FROM footer_config WHERE id = 1'),
      client.query('SELECT * FROM pages ORDER BY id ASC'),
      client.query('SELECT * FROM posts ORDER BY publish_at DESC NULLS LAST'),
      client.query('SELECT * FROM redirects ORDER BY from_path ASC'),
      client.query('SELECT * FROM media ORDER BY created_at DESC'),
      client.query('SELECT * FROM leads ORDER BY created_at DESC'),
      client.query('SELECT id, email, role, status FROM users ORDER BY created_at ASC'),
      client.query('SELECT * FROM invites ORDER BY created_at DESC'),
      client.query('SELECT * FROM newsletter ORDER BY created_at DESC'),
      client.query('SELECT * FROM activity_log ORDER BY created_at DESC LIMIT 100'),
      client.query('SELECT * FROM section_templates ORDER BY created_at DESC')
    ]);

    const data = normalize({
      version: row.version,
      updatedAt: row.updated_at ? new Date(row.updated_at).toISOString() : new Date().toISOString(),
      theme: row.theme_json,
      draftTheme: row.draft_theme_json,
      branding: row.branding_json,
      siteWording: row.site_wording_json || {},
      settings: row.settings_json,
      menus: row.menus_json,
      schedule: row.schedule_json,
      footerConfig: footerRow.rows[0]?.config_json || {},
      categories: cats.rows.map((c) => ({
        id: c.id, name: c.name, slug: c.slug, tagline: c.tagline || '',
        imageMediaId: c.image_media_id || null, imageUrl: c.image_url || '',
        promoOnly: Boolean(c.promo_only), sortOrder: c.sort_order, showInNav: c.show_in_nav, archived: c.archived
      })),
      products: prods.rows.map((p) => ({
        id: p.id, slug: p.slug || undefined, tag: p.tag || '', stockStatus: p.stock_status || 'in_stock',
        groupKey: p.group_key || '', variantLabel: p.variant_label || '',
        isAlcoholic: Boolean(p.is_alcoholic), featured: Boolean(p.featured), imageUrl: p.image_url || '',
        specs: nonNilArray(p.specs_json), documents: nonNilArray(p.documents_json),
        categoryId: p.category_id, name: p.name, description: p.description, unit: p.unit,
        priceMinor: p.price_minor, offerPriceMinor: p.offer_price_minor, onOffer: p.on_offer, currency: p.currency,
        imageIds: nonNilArray(p.image_ids_json), primaryMediaId: p.primary_media_id, sortOrder: p.sort_order,
        archived: p.archived, sample: p.sample, priceStatus: p.price_status, sourceRef: p.source_ref
      })),
      offerPackages: pkgs.rows.map((o) => ({
        id: o.id, eyebrow: o.eyebrow, name: o.name, description: o.description, bullets: nonNilArray(o.bullets_json),
        priceMinor: o.price_minor, currency: o.currency, ctaLabel: o.cta_label, imageMediaId: o.image_media_id,
        imageUrl: o.image_url || '', alt: o.alt,
        startsAt: o.starts_at ? new Date(o.starts_at).toISOString() : null,
        endsAt: o.ends_at ? new Date(o.ends_at).toISOString() : null,
        active: o.active, sortOrder: o.sort_order
      })),
      offers: offersRes.rows.map((of) => ({
        id: of.id, title: of.title, description: of.description || '',
        discountType: of.discount_type || 'percent', discountValueMinor: Number(of.discount_value_minor || 0),
        targetType: of.target_type || 'all', targetId: of.target_id || null,
        startsAt: of.starts_at ? new Date(of.starts_at).toISOString() : null,
        endsAt: of.ends_at ? new Date(of.ends_at).toISOString() : null,
        active: of.active !== false, sortOrder: of.sort_order ?? 0
      })),
      branches: branchesRes.rows.map((b) => ({
        id: b.id, name: b.name, address: b.address || '', phone: b.phone || '',
        lat: b.lat === null || b.lat === undefined ? null : Number(b.lat),
        lng: b.lng === null || b.lng === undefined ? null : Number(b.lng),
        radiusKm: b.radius_km === null || b.radius_km === undefined ? null : Number(b.radius_km),
        active: b.active !== false, sortOrder: b.sort_order ?? 0
      })),
      holidays: holidaysRes.rows.map((h) => ({
        id: h.id, date: h.holiday_date ? String(h.holiday_date).slice(0, 10) : '',
        label: h.label, closedMessage: h.closed_message || ''
      })),
      pages: pages.rows.map((pg) => ({
        id: pg.id, slug: pg.slug, title: pg.title, status: pg.status, archived: pg.archived,
        metaTitle: pg.meta_title, metaDescription: pg.meta_description, noindex: pg.noindex, sections: nonNilArray(pg.sections_json)
      })),
      posts: posts.rows.map((pt) => ({
        id: pt.id, slug: pt.slug, title: pt.title, status: pt.status, archived: pt.archived,
        publishAt: pt.publish_at ? new Date(pt.publish_at).toISOString() : null, category: pt.category,
        tags: nonNilArray(pt.tags_json), author: pt.author, featured: pt.featured, heroMediaId: pt.hero_media_id,
        heroAlt: pt.hero_alt, noindex: pt.noindex, oldSlugs: nonNilArray(pt.old_slugs_json), blocks: nonNilArray(pt.blocks_json)
      })),
      redirects: redirects.rows.map((r) => ({ from: r.from_path, to: r.to_path, statusCode: r.status_code })),
      media: media.rows.map((m) => ({
        id: m.id, storageKey: m.storage_key, key: m.storage_key, url: `/api/media/${m.storage_key}`,
        sha256: m.sha256, mime: m.mime_type, mimeType: m.mime_type, sizeBytes: m.size_bytes,
        width: m.width, height: m.height, alt: m.alt,
        createdAt: m.created_at ? new Date(m.created_at).toISOString() : null
      })),
      leads: leads.rows.map((l) => ({
        id: l.id, reference: `MB-${String(l.id).slice(0, 6).toUpperCase()}`,
        name: l.name, contact: l.contact, contactNormalized: l.contact_normalized || normalizeCustomerKey(l.contact),
        branchId: l.branch_id || null, message: l.message, idempotencyKey: l.idempotency_key,
        basket: nonNilArray(l.basket_json), totalMinor: l.total_minor, status: l.status, notes: l.notes,
        read: Boolean(l.is_read), isRead: Boolean(l.is_read),
        createdAt: l.created_at ? new Date(l.created_at).toISOString() : null
      })),
      users: nonNilArray(users.rows),
      invites: invites.rows.map((i) => ({
        id: i.id, email: i.email, role: i.role, status: i.status, createdAt: i.created_at ? new Date(i.created_at).toISOString() : null
      })),
      newsletter: newsRows.rows.map((n) => ({
        id: n.id, email: n.email, source: n.source || 'footer', createdAt: n.created_at ? new Date(n.created_at).toISOString() : null
      })),
      activityLog: actRows.rows.map((a) => ({
        id: a.id, actor: a.actor_email, action: a.action, target: a.target || '',
        at: a.created_at ? new Date(a.created_at).toISOString() : null
      })),
      sectionTemplates: tplRows.rows.map((t) => ({
        id: t.id, name: t.name, type: t.sec_type, section: t.payload_json || {},
        createdAt: t.created_at ? new Date(t.created_at).toISOString() : null
      }))
    });
    return { ok: true, data };
  } catch (err) {
    return { ok: false, error: `PostgreSQL read failed: ${err.message}` };
  } finally {
    client.release();
  }
}

export async function writeStorePg(nextData) {
  const pool = getPool();
  if (!pool) return { ok: false, error: 'DATABASE_URL is not configured.' };
  const clean = normalize(nextData);
  clean.updatedAt = new Date().toISOString();
  const validCatIds = new Set(clean.categories.map((c) => c.id));
  const validBranchIds = new Set(clean.branches.map((b) => b.id));

  // Rule #5: validate foreign keys before any write
  for (const p of clean.products) {
    if (p.categoryId && !validCatIds.has(p.categoryId)) {
      return { ok: false, error: `Foreign key error: categoryId "${p.categoryId}" does not exist for product "${p.name}".` };
    }
  }
  for (const l of clean.leads) {
    if (l.branchId && !validBranchIds.has(l.branchId)) {
      return { ok: false, error: `Foreign key error: branchId "${l.branchId}" does not exist for order "${l.id}".` };
    }
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    await client.query(
      `INSERT INTO site_state (id, version, updated_at, theme_json, draft_theme_json, branding_json, site_wording_json, settings_json, menus_json, schedule_json)
       VALUES (1, $1, $2, $3::jsonb, $4::jsonb, $5::jsonb, $6::jsonb, $7::jsonb, $8::jsonb, $9::jsonb)
       ON CONFLICT (id) DO UPDATE SET
         version = EXCLUDED.version, updated_at = EXCLUDED.updated_at,
         theme_json = EXCLUDED.theme_json, draft_theme_json = EXCLUDED.draft_theme_json,
         branding_json = EXCLUDED.branding_json, site_wording_json = EXCLUDED.site_wording_json,
         settings_json = EXCLUDED.settings_json, menus_json = EXCLUDED.menus_json, schedule_json = EXCLUDED.schedule_json`,
      [
        clean.version || 8, clean.updatedAt,
        JSON.stringify(clean.theme),
        clean.draftTheme ? JSON.stringify(clean.draftTheme) : null,
        JSON.stringify(clean.branding),
        JSON.stringify(clean.siteWording),
        JSON.stringify(clean.settings),
        JSON.stringify(clean.menus),
        JSON.stringify(clean.schedule)
      ]
    );

    await client.query(
      `INSERT INTO footer_config (id, config_json, updated_at)
       VALUES (1, $1::jsonb, $2)
       ON CONFLICT (id) DO UPDATE SET config_json = EXCLUDED.config_json, updated_at = EXCLUDED.updated_at`,
      [JSON.stringify(clean.footerConfig), clean.updatedAt]
    );

    for (const [idx, c] of clean.categories.entries()) {
      await client.query(
        `INSERT INTO categories (id, name, slug, tagline, image_media_id, image_url, promo_only, sort_order, show_in_nav, archived)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
         ON CONFLICT (id) DO UPDATE SET
           name=EXCLUDED.name, slug=EXCLUDED.slug, tagline=EXCLUDED.tagline,
           image_media_id=EXCLUDED.image_media_id, image_url=EXCLUDED.image_url,
           promo_only=EXCLUDED.promo_only, sort_order=EXCLUDED.sort_order,
           show_in_nav=EXCLUDED.show_in_nav, archived=EXCLUDED.archived`,
        [c.id, c.name, c.slug, c.tagline || '', c.imageMediaId || null, c.imageUrl || '', Boolean(c.promoOnly), c.sortOrder ?? idx, c.showInNav !== false, Boolean(c.archived)]
      );
    }

    const keepProductIds = clean.products.map((p) => p.id);
    if (keepProductIds.length > 0) await client.query('DELETE FROM products WHERE NOT (id = ANY($1::text[]))', [keepProductIds]);
    else await client.query('DELETE FROM products');

    const keepCategoryIds = clean.categories.map((c) => c.id);
    if (keepCategoryIds.length > 0) await client.query('DELETE FROM categories WHERE NOT (id = ANY($1::text[]))', [keepCategoryIds]);

    for (const [idx, p] of clean.products.entries()) {
      await client.query(
        `INSERT INTO products (id, slug, tag, stock_status, group_key, variant_label, is_alcoholic, featured, image_url, specs_json, documents_json, category_id, name, description, unit, price_minor, offer_price_minor, on_offer, currency, image_ids_json, primary_media_id, sort_order, archived, sample, price_status, source_ref)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10::jsonb,$11::jsonb,$12,$13,$14,$15,$16,$17,$18,$19,$20::jsonb,$21,$22,$23,$24,$25,$26)
         ON CONFLICT (id) DO UPDATE SET
           slug=EXCLUDED.slug, tag=EXCLUDED.tag, stock_status=EXCLUDED.stock_status,
           group_key=EXCLUDED.group_key, variant_label=EXCLUDED.variant_label,
           is_alcoholic=EXCLUDED.is_alcoholic, featured=EXCLUDED.featured, image_url=EXCLUDED.image_url,
           specs_json=EXCLUDED.specs_json, documents_json=EXCLUDED.documents_json,
           category_id=EXCLUDED.category_id, name=EXCLUDED.name, description=EXCLUDED.description, unit=EXCLUDED.unit,
           price_minor=EXCLUDED.price_minor, offer_price_minor=EXCLUDED.offer_price_minor, on_offer=EXCLUDED.on_offer,
           currency=EXCLUDED.currency, image_ids_json=EXCLUDED.image_ids_json, primary_media_id=EXCLUDED.primary_media_id,
           sort_order=EXCLUDED.sort_order, archived=EXCLUDED.archived, sample=EXCLUDED.sample,
           price_status=EXCLUDED.price_status, source_ref=EXCLUDED.source_ref`,
        [
          p.id, p.slug || null, p.tag || '', p.stockStatus || 'in_stock',
          p.groupKey || '', p.variantLabel || '', Boolean(p.isAlcoholic), Boolean(p.featured), p.imageUrl || '',
          JSON.stringify(nonNilArray(p.specs)), JSON.stringify(nonNilArray(p.documents)),
          p.categoryId, p.name, p.description || '', p.unit || 'per kg', Math.max(0, Number(p.priceMinor || 0)),
          p.offerPriceMinor ?? null, Boolean(p.onOffer), p.currency || 'KES', JSON.stringify(nonNilArray(p.imageIds)),
          p.primaryMediaId || null, p.sortOrder ?? idx, Boolean(p.archived), Boolean(p.sample),
          p.priceStatus || 'sample', p.sourceRef || 'sample-seed'
        ]
      );
    }

    const keepPkgIds = clean.offerPackages.map((o) => o.id);
    if (keepPkgIds.length > 0) await client.query('DELETE FROM offer_packages WHERE NOT (id = ANY($1::text[]))', [keepPkgIds]);
    else await client.query('DELETE FROM offer_packages');

    for (const [idx, o] of clean.offerPackages.entries()) {
      await client.query(
        `INSERT INTO offer_packages (id, eyebrow, name, description, bullets_json, price_minor, currency, cta_label, image_media_id, image_url, alt, starts_at, ends_at, active, sort_order, updated_at)
         VALUES ($1,$2,$3,$4,$5::jsonb,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16)
         ON CONFLICT (id) DO UPDATE SET
           eyebrow=EXCLUDED.eyebrow, name=EXCLUDED.name, description=EXCLUDED.description, bullets_json=EXCLUDED.bullets_json,
           price_minor=EXCLUDED.price_minor, currency=EXCLUDED.currency, cta_label=EXCLUDED.cta_label,
           image_media_id=EXCLUDED.image_media_id, image_url=EXCLUDED.image_url, alt=EXCLUDED.alt,
           starts_at=EXCLUDED.starts_at, ends_at=EXCLUDED.ends_at,
           active=EXCLUDED.active, sort_order=EXCLUDED.sort_order, updated_at=EXCLUDED.updated_at`,
        [
          o.id, o.eyebrow || 'OFFER PACKAGE', o.name, o.description || '', JSON.stringify(nonNilArray(o.bullets)),
          Math.max(0, Number(o.priceMinor || 0)), o.currency || 'KES', o.ctaLabel || 'Order',
          o.imageMediaId || null, o.imageUrl || '', o.alt || o.name, o.startsAt || null, o.endsAt || null,
          o.active !== false, o.sortOrder ?? idx, clean.updatedAt
        ]
      );
    }

    const keepOfferIds = clean.offers.map((x) => x.id);
    if (keepOfferIds.length > 0) await client.query('DELETE FROM offers WHERE NOT (id = ANY($1::text[]))', [keepOfferIds]);
    else await client.query('DELETE FROM offers');
    for (const [idx, of] of clean.offers.entries()) {
      await client.query(
        `INSERT INTO offers (id, title, description, discount_type, discount_value_minor, target_type, target_id, starts_at, ends_at, active, sort_order, updated_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
         ON CONFLICT (id) DO UPDATE SET
           title=EXCLUDED.title, description=EXCLUDED.description, discount_type=EXCLUDED.discount_type,
           discount_value_minor=EXCLUDED.discount_value_minor, target_type=EXCLUDED.target_type, target_id=EXCLUDED.target_id,
           starts_at=EXCLUDED.starts_at, ends_at=EXCLUDED.ends_at, active=EXCLUDED.active, sort_order=EXCLUDED.sort_order, updated_at=EXCLUDED.updated_at`,
        [
          of.id, of.title, of.description || '', of.discountType || 'percent', Number(of.discountValueMinor || 0),
          of.targetType || 'all', of.targetId || null, of.startsAt || null, of.endsAt || null,
          of.active !== false, of.sortOrder ?? idx, clean.updatedAt
        ]
      );
    }

    const keepBranchIds = clean.branches.map((b) => b.id);
    if (keepBranchIds.length > 0) await client.query('DELETE FROM branches WHERE NOT (id = ANY($1::text[]))', [keepBranchIds]);
    else await client.query('DELETE FROM branches');
    for (const [idx, b] of clean.branches.entries()) {
      await client.query(
        `INSERT INTO branches (id, name, address, phone, lat, lng, radius_km, active, sort_order, updated_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
         ON CONFLICT (id) DO UPDATE SET
           name=EXCLUDED.name, address=EXCLUDED.address, phone=EXCLUDED.phone,
           lat=EXCLUDED.lat, lng=EXCLUDED.lng, radius_km=EXCLUDED.radius_km,
           active=EXCLUDED.active, sort_order=EXCLUDED.sort_order, updated_at=EXCLUDED.updated_at`,
        [b.id, b.name, b.address || '', b.phone || '', b.lat, b.lng, b.radiusKm, b.active !== false, b.sortOrder ?? idx, clean.updatedAt]
      );
    }

    const keepHolidayIds = clean.holidays.map((h) => h.id);
    if (keepHolidayIds.length > 0) await client.query('DELETE FROM holidays WHERE NOT (id = ANY($1::text[]))', [keepHolidayIds]);
    else await client.query('DELETE FROM holidays');
    for (const h of clean.holidays) {
      if (!h.date) continue;
      await client.query(
        `INSERT INTO holidays (id, holiday_date, label, closed_message, updated_at)
         VALUES ($1,$2,$3,$4,$5)
         ON CONFLICT (id) DO UPDATE SET holiday_date=EXCLUDED.holiday_date, label=EXCLUDED.label, closed_message=EXCLUDED.closed_message, updated_at=EXCLUDED.updated_at`,
        [h.id, h.date, h.label || 'Holiday', h.closedMessage || '', clean.updatedAt]
      );
    }

    const keepPageIds = clean.pages.map((pg) => pg.id);
    if (keepPageIds.length > 0) await client.query('DELETE FROM pages WHERE NOT (id = ANY($1::text[]))', [keepPageIds]);
    else await client.query('DELETE FROM pages');
    for (const pg of clean.pages) {
      await client.query(
        `INSERT INTO pages (id, slug, title, status, archived, meta_title, meta_description, noindex, sections_json, updated_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9::jsonb,$10)
         ON CONFLICT (id) DO UPDATE SET
           slug=EXCLUDED.slug, title=EXCLUDED.title, status=EXCLUDED.status, archived=EXCLUDED.archived,
           meta_title=EXCLUDED.meta_title, meta_description=EXCLUDED.meta_description, noindex=EXCLUDED.noindex,
           sections_json=EXCLUDED.sections_json, updated_at=EXCLUDED.updated_at`,
        [pg.id, pg.slug, pg.title, pg.status || 'published', Boolean(pg.archived), pg.metaTitle || '', pg.metaDescription || '', Boolean(pg.noindex), JSON.stringify(nonNilArray(pg.sections)), clean.updatedAt]
      );
    }

    const keepPostIds = clean.posts.map((pt) => pt.id);
    if (keepPostIds.length > 0) await client.query('DELETE FROM posts WHERE NOT (id = ANY($1::text[]))', [keepPostIds]);
    else await client.query('DELETE FROM posts');
    for (const pt of clean.posts) {
      await client.query(
        `INSERT INTO posts (id, slug, title, status, archived, publish_at, category, tags_json, author, featured, hero_media_id, hero_alt, noindex, old_slugs_json, blocks_json, updated_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8::jsonb,$9,$10,$11,$12,$13,$14::jsonb,$15::jsonb,$16)
         ON CONFLICT (id) DO UPDATE SET
           slug=EXCLUDED.slug, title=EXCLUDED.title, status=EXCLUDED.status, archived=EXCLUDED.archived,
           publish_at=EXCLUDED.publish_at, category=EXCLUDED.category, tags_json=EXCLUDED.tags_json,
           author=EXCLUDED.author, featured=EXCLUDED.featured, hero_media_id=EXCLUDED.hero_media_id,
           hero_alt=EXCLUDED.hero_alt, noindex=EXCLUDED.noindex, old_slugs_json=EXCLUDED.old_slugs_json,
           blocks_json=EXCLUDED.blocks_json, updated_at=EXCLUDED.updated_at`,
        [
          pt.id, pt.slug, pt.title, pt.status || 'draft', Boolean(pt.archived),
          pt.publishAt || null, pt.category || 'Guides', JSON.stringify(nonNilArray(pt.tags)),
          pt.author || 'Mtaa Counter', Boolean(pt.featured), pt.heroMediaId || null,
          pt.heroAlt || '', Boolean(pt.noindex), JSON.stringify(nonNilArray(pt.oldSlugs)),
          JSON.stringify(nonNilArray(pt.blocks)), clean.updatedAt
        ]
      );
    }

    for (const r of clean.redirects) {
      if (!r?.from || !r?.to) continue;
      await client.query(
        `INSERT INTO redirects (from_path, to_path, status_code)
         VALUES ($1,$2,$3)
         ON CONFLICT (from_path) DO UPDATE SET to_path=EXCLUDED.to_path, status_code=EXCLUDED.status_code`,
        [r.from, r.to, Number(r.statusCode || 301)]
      );
    }

    const keepMediaIds = clean.media.map((m) => m.id);
    if (keepMediaIds.length > 0) await client.query('DELETE FROM media WHERE NOT (id = ANY($1::text[]))', [keepMediaIds]);
    else await client.query('DELETE FROM media');
    for (const m of clean.media) {
      const storageKey = m.storageKey || m.key;
      if (!storageKey) continue;
      await client.query(
        `INSERT INTO media (id, storage_key, sha256, mime_type, size_bytes, width, height, alt)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
         ON CONFLICT (id) DO UPDATE SET alt=EXCLUDED.alt`,
        [m.id, storageKey, m.sha256 || m.id, m.mime || m.mimeType || 'image/jpeg', Number(m.sizeBytes || 0), m.width || null, m.height || null, m.alt || '']
      );
    }

    const keepLeadIds = clean.leads.map((l) => l.id);
    if (keepLeadIds.length > 0) await client.query('DELETE FROM leads WHERE NOT (id = ANY($1::text[]))', [keepLeadIds]);
    else await client.query('DELETE FROM leads');
    for (const l of clean.leads) {
      await client.query(
        `INSERT INTO leads (id, name, contact, contact_normalized, branch_id, message, idempotency_key, basket_json, total_minor, status, notes, is_read)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8::jsonb,$9,$10,$11,$12)
         ON CONFLICT (idempotency_key) DO UPDATE SET
           status=EXCLUDED.status, notes=EXCLUDED.notes, is_read=EXCLUDED.is_read, contact_normalized=EXCLUDED.contact_normalized`,
        [
          l.id, l.name, l.contact, l.contactNormalized || normalizeCustomerKey(l.contact), l.branchId || null,
          l.message, l.idempotencyKey || l.id, JSON.stringify(nonNilArray(l.basket)), Number(l.totalMinor || 0),
          l.status || 'pending', l.notes || '', Boolean(l.read ?? l.isRead)
        ]
      );
    }

    for (const inv of clean.invites) {
      await client.query(
        `INSERT INTO invites (id, email, role, status) VALUES ($1,$2,$3,$4) ON CONFLICT (id) DO NOTHING`,
        [inv.id, inv.email, inv.role || 'editor', inv.status || 'pending_manual_send']
      );
    }
    for (const n of clean.newsletter) {
      if (!n?.email) continue;
      await client.query(
        `INSERT INTO newsletter (id, email, source) VALUES ($1,$2,$3) ON CONFLICT (email) DO NOTHING`,
        [n.id || `nl-${n.email}`, n.email, n.source || 'footer']
      );
    }
    for (const a of clean.activityLog.slice(0, 100)) {
      if (!a?.id) continue;
      await client.query(
        `INSERT INTO activity_log (id, actor_email, action, target) VALUES ($1,$2,$3,$4) ON CONFLICT (id) DO NOTHING`,
        [a.id, a.actor || a.actorEmail || 'owner', a.action || 'update', a.target || '']
      );
    }
    const keepTplIds = clean.sectionTemplates.map((t) => t.id).filter(Boolean);
    if (keepTplIds.length > 0) await client.query('DELETE FROM section_templates WHERE NOT (id = ANY($1::text[]))', [keepTplIds]);
    else await client.query('DELETE FROM section_templates');
    for (const t of clean.sectionTemplates) {
      if (!t?.id) continue;
      await client.query(
        `INSERT INTO section_templates (id, name, sec_type, payload_json)
         VALUES ($1,$2,$3,$4::jsonb)
         ON CONFLICT (id) DO UPDATE SET name=EXCLUDED.name, sec_type=EXCLUDED.sec_type, payload_json=EXCLUDED.payload_json`,
        [t.id, t.name || 'Saved Section', t.type || 'text', JSON.stringify(t.section || {})]
      );
    }

    await client.query('COMMIT');
    return { ok: true, data: clean };
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    return { ok: false, error: `PostgreSQL write failed: ${err.message}` };
  } finally {
    client.release();
  }
}

export function readStore() {
  if (hasPostgresConfig()) {
    return { ok: false, error: 'Use async readStorePg() when DATABASE_URL is configured.' };
  }
  if (STORE_MODE === 'memory') return { ok: true, data: normalize(structuredClone(memoryState)) };
  try {
    if (!fs.existsSync(DATA_FILE)) return { ok: true, data: defaultData() };
    const stat = fs.statSync(DATA_FILE);
    if (cachedFile.data && cachedFile.mtimeMs === stat.mtimeMs && cachedFile.size === stat.size) {
      return { ok: true, data: cachedFile.data };
    }
    const parsed = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
    const normalized = normalize(parsed);
    cachedFile = { mtimeMs: stat.mtimeMs, size: stat.size, data: normalized };
    return { ok: true, data: normalized };
  } catch (err) {
    return { ok: false, error: `Corrupt or unreadable data file: ${err.message}` };
  }
}

export function writeStore(nextData) {
  if (hasPostgresConfig()) {
    return { ok: false, error: 'Use async writeStorePg() when DATABASE_URL is configured.' };
  }
  const clean = normalize(nextData);
  clean.updatedAt = new Date().toISOString();
  if (STORE_MODE === 'memory') {
    memoryState = structuredClone(clean);
    return { ok: true, data: clean };
  }
  const tmpFile = `${DATA_FILE}.tmp`;
  try {
    fs.writeFileSync(tmpFile, JSON.stringify(clean, null, 2), 'utf8');
    fs.renameSync(tmpFile, DATA_FILE);
    const stat = fs.statSync(DATA_FILE);
    cachedFile = { mtimeMs: stat.mtimeMs, size: stat.size, data: clean };
    return { ok: true, data: clean };
  } catch (err) {
    return { ok: false, error: `Atomic write failed: ${err.message}` };
  }
}

export async function readStoreAsync() {
  if (hasPostgresConfig()) return readStorePg();
  return readStore();
}

export async function writeStoreAsync(nextData) {
  if (hasPostgresConfig()) return writeStorePg(nextData);
  return writeStore(nextData);
}

export function getStorageMode() {
  if (hasPostgresConfig()) return 'postgresql';
  return STORE_MODE;
}
