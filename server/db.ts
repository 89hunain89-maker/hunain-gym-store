import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import type {
  CartItem,
  Coupon,
  DeliveryZoneRule,
  Order,
  Product,
  SiteContent,
  SupportTicket,
  User,
} from '../src/types.ts';

export interface StoredUser extends User {
  passwordHash: string;
}

export interface StoreDatabase {
  products: Product[];
  users: StoredUser[];
  carts: Record<string, CartItem[]>;
  orders: Order[];
  coupons: Coupon[];
  deliveryRules: DeliveryZoneRule[];
  siteContent: SiteContent;
  supportTickets: SupportTicket[];
  orderSequence: number;
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_PATH = path.resolve(DATA_DIR, 'store.json');

const IMG_HERO = '/src/assets/images/hero_neonfit_gym_1796560308017.jpg';
const IMG_DUMBBELLS = '/src/assets/images/product_dumbbells_hex_1796560308114.jpg';
const IMG_BARBELL = '/src/assets/images/product_barbell_plates_1796560308111.jpg';
const IMG_BENCH = '/src/assets/images/product_bench_rack_1796560308286.jpg';
const IMG_CARDIO = '/src/assets/images/product_cardio_treadmill_1796560309205.jpg';
const IMG_HOMEGYM = '/src/assets/images/product_homegym_kettlebell_1796560308980.jpg';

function buildInitialData(): StoreDatabase {
  const now = new Date().toISOString();
  const nextYear = new Date(Date.now() + 1000 * 60 * 60 * 24 * 180).toISOString().slice(0, 10);

  const products: Product[] = [
    {
      id: 'prod-hex-dumbbell-10',
      name: 'IronCore Hex Rubber Dumbbell Pair (10 kg x 2)',
      sku: 'NF-DB-HEX10',
      category: 'Dumbbells',
      brand: 'IronCore PK',
      productType: 'Fixed Dumbbells',
      description:
        'Commercial-grade virgin rubber hex dumbbells with contoured chrome knurled handles. Anti-roll hexagonal heads protect residential tile and rubber gym flooring.',
      specifications: {
        Weight: '10 kg per dumbbell (20 kg total pair)',
        Coating: 'Low-odor virgin vulcanized rubber',
        Handle: '28 mm ergonomic chrome knurled steel',
        Finish: 'Matte black head / satin steel grip',
      },
      images: [IMG_DUMBBELLS, IMG_HERO],
      pricePkr: 13500,
      compareAtPricePkr: 15500,
      stock: 28,
      weightKg: 20,
      dimensions: '31 cm x 14 cm x 13 cm (each)',
      parcelSize: 'medium',
      warranty: '2-year structural & weld warranty',
      deliveryRestrictions: 'Eligible for Cash on Delivery across major cities',
      isActive: true,
      isFeatured: true,
      isBestSeller: true,
      isNewArrival: false,
      createdAt: now,
    },
    {
      id: 'prod-adj-dumbbell-24',
      name: 'VoltGear Quick-Dial Adjustable Dumbbell (2.5–24 kg)',
      sku: 'NF-DB-ADJ24',
      category: 'Dumbbells',
      brand: 'VoltGear',
      productType: 'Adjustable Dumbbell Sets',
      description:
        'Space-saving 15-in-1 dial-select dumbbell replacing an entire rack from 2.5 kg up to 24 kg in seconds. Ideal for apartment home workouts in Lahore, Karachi, and Islamabad.',
      specifications: {
        'Weight Range': '2.5 kg to 24 kg (15 increments)',
        Mechanism: 'Dual-lock steel selector dial with dock tray',
        Dimensions: '42 cm x 21 cm x 23 cm',
        'Included Tray': 'Reinforced polypropylene storage base',
      },
      images: [IMG_DUMBBELLS],
      pricePkr: 29500,
      compareAtPricePkr: 34000,
      stock: 14,
      weightKg: 25,
      dimensions: '42 cm x 21 cm x 23 cm',
      parcelSize: 'medium',
      warranty: '1-year dial mechanism replacement warranty',
      deliveryRestrictions: 'COD available nationwide up to PKR 50,000',
      isActive: true,
      isFeatured: true,
      isBestSeller: true,
      isNewArrival: true,
      createdAt: now,
    },
    {
      id: 'prod-cast-dumbbell-set',
      name: 'TitanFit Spinlock Cast-Iron Dumbbell Set (20 kg)',
      sku: 'NF-DB-SL20',
      category: 'Dumbbells',
      brand: 'TitanFit',
      productType: 'Dumbbell Pairs',
      description:
        'Classic powder-coated cast-iron plates with two solid chrome handles and threaded star-lock collars. Expandable with standard 25 mm plates.',
      specifications: {
        'Total Weight': '20 kg (2 x 10 kg configurable)',
        'Bore Size': '25 mm standard bar',
        Plates: '4 x 2.5 kg, 4 x 1.25 kg, 4 x 0.5 kg',
        Case: 'Heavy-duty carry case included',
      },
      images: [IMG_DUMBBELLS],
      pricePkr: 8900,
      stock: 35,
      weightKg: 20,
      dimensions: '38 cm x 26 cm x 16 cm',
      parcelSize: 'medium',
      warranty: '1-year manufacturer warranty',
      deliveryRestrictions: 'COD available nationwide',
      isActive: true,
      isFeatured: false,
      isBestSeller: false,
      isNewArrival: false,
      createdAt: now,
    },
    {
      id: 'prod-olympic-bar-20kg',
      name: 'Apex Pro 20 kg Olympic Barbell (28 mm / 700 lb Rated)',
      sku: 'NF-BB-OLY20',
      category: 'Barbells & Plates',
      brand: 'Apex Athletics',
      productType: 'Olympic Bar',
      description:
        'Precision-machined 2.2 m Olympic barbell with 8 needle bearings, dual IPF/IWF volcano knurl markings, and black zinc shaft finish built for squats, deadlifts, and bench press.',
      specifications: {
        Length: '2200 mm (7.2 ft)',
        'Shaft Diameter': '28 mm',
        'Sleeve Diameter': '50 mm Olympic standard',
        'Load Capacity': '320 kg (700 lb) static rating',
        Bearings: '4 needle bearings per sleeve',
      },
      images: [IMG_BARBELL, IMG_HERO],
      pricePkr: 28500,
      compareAtPricePkr: 32500,
      stock: 11,
      weightKg: 20,
      dimensions: '220 cm x 8 cm x 8 cm',
      parcelSize: 'heavy',
      warranty: '3-year bend warranty',
      deliveryRestrictions: 'Oversized parcel — courier freight delivery (3-6 days)',
      isActive: true,
      isFeatured: true,
      isBestSeller: true,
      isNewArrival: false,
      createdAt: now,
    },
    {
      id: 'prod-bumper-plates-pair',
      name: 'TitanFit Olympic Rubber Bumper Plates (20 kg Pair)',
      sku: 'NF-BP-20PR',
      category: 'Barbells & Plates',
      brand: 'TitanFit',
      productType: 'Weight Plates',
      description:
        'High-density dead-bounce crumb & virgin rubber bumper plates with stainless steel 50 mm center hubs. Engineered for noise reduction in home and garage gyms.',
      specifications: {
        Weight: '2 x 10 kg (20 kg total)',
        Diameter: '450 mm IWF standard',
        'Center Hub': '50.4 mm stainless steel insert',
        Durometer: '88 Shore A low-bounce rubber',
      },
      images: [IMG_BARBELL],
      pricePkr: 15800,
      stock: 22,
      weightKg: 20,
      dimensions: '45 cm x 45 cm x 10 cm',
      parcelSize: 'medium',
      warranty: '2-year crack & hub warranty',
      deliveryRestrictions: 'COD available in Metro & Tier-2 cities',
      isActive: true,
      isFeatured: false,
      isBestSeller: true,
      isNewArrival: false,
      createdAt: now,
    },
    {
      id: 'prod-olympic-collars',
      name: 'Kinetix Pro Quick-Lock Aluminum Barbell Collars (Pair)',
      sku: 'NF-CL-50AL',
      category: 'Barbells & Plates',
      brand: 'Kinetix Pro',
      productType: 'Collars',
      description:
        'CNC-anodized aluminum 50 mm quick-release collars with internal vulcanized rubber pads to lock bumper plates securely without scratching bar sleeves.',
      specifications: {
        Compatibility: 'All 50 mm Olympic sleeves',
        Material: '6061 billet aluminum + elastomer grip',
        Weight: '380 g per pair',
      },
      images: [IMG_BARBELL],
      pricePkr: 3400,
      stock: 46,
      weightKg: 0.5,
      dimensions: '14 cm x 10 cm x 5 cm',
      parcelSize: 'small',
      warranty: '1-year latch warranty',
      deliveryRestrictions: 'Fast courier nationwide',
      isActive: true,
      isFeatured: false,
      isBestSeller: false,
      isNewArrival: true,
      createdAt: now,
    },
    {
      id: 'prod-fid-bench-pro',
      name: 'IronCore Heavy-Duty FID Adjustable Bench',
      sku: 'NF-BN-FID01',
      category: 'Benches & Racks',
      brand: 'IronCore PK',
      productType: 'Adjustable Bench',
      description:
        '11-gauge steel ladder-style Flat/Incline/Decline bench rated to 400 kg. Features 7 backrest angles (-15° to 85°), 3 seat positions, textured anti-slip vinyl, and rear transport wheels.',
      specifications: {
        Frame: '50 x 75 mm 11-gauge powder-coated steel',
        'Weight Rating': '400 kg (user + barbell)',
        'Backrest Angles': '-15°, 0°, 15°, 30°, 45°, 60°, 85°',
        Pad: '65 mm high-density dual-layer foam',
      },
      images: [IMG_BENCH, IMG_HERO],
      pricePkr: 34500,
      compareAtPricePkr: 39000,
      stock: 9,
      weightKg: 28,
      dimensions: '132 cm x 60 cm x 45 cm',
      parcelSize: 'heavy',
      warranty: '3-year frame warranty',
      deliveryRestrictions: 'Delivered flat-packed with assembly hardware',
      isActive: true,
      isFeatured: true,
      isBestSeller: true,
      isNewArrival: false,
      createdAt: now,
    },
    {
      id: 'prod-power-rack-r3',
      name: 'Apex Athletics R3 Modular Power Rack & Pull-Up Cage',
      sku: 'NF-RK-PWR3',
      category: 'Benches & Racks',
      brand: 'Apex Athletics',
      productType: 'Power Rack',
      description:
        'Full commercial-grade 75x75 mm steel power cage with laser-cut 25 mm hole spacing, UHMW-lined J-cups, pin-pipe safety bars, multi-grip pull-up bar, and rear plate storage pegs.',
      specifications: {
        Uprights: '75 x 75 mm, 3 mm wall thickness steel',
        Height: '215 cm',
        Footprint: '122 cm x 135 cm',
        Capacity: '500 kg rack load',
      },
      images: [IMG_HERO, IMG_BENCH],
      pricePkr: 112000,
      compareAtPricePkr: 124000,
      stock: 4,
      weightKg: 92,
      dimensions: '215 cm x 135 cm x 122 cm',
      parcelSize: 'heavy',
      warranty: '5-year structural steel warranty',
      deliveryRestrictions: 'Heavy freight item — card payment or bank-verified advance required outside Lahore/Islamabad/Karachi',
      isActive: true,
      isFeatured: true,
      isBestSeller: false,
      isNewArrival: true,
      createdAt: now,
    },
    {
      id: 'prod-resistance-band-set',
      name: 'VoltGear 5-Level Fabric & Latex Resistance Band Kit',
      sku: 'NF-RS-BND5',
      category: 'Resistance',
      brand: 'VoltGear',
      productType: 'Resistance Bands',
      description:
        'Complete stackable resistance tube and power loop system from 5 kg to 45 kg equivalent tension with steel carabiners, padded handles, ankle straps, and heavy-duty door anchor.',
      specifications: {
        Levels: '5 color-coded bands (5–45 kg)',
        Material: 'Double-dipped natural Malaysian latex',
        Accessories: '2 handles, 2 ankle cuffs, door anchor, carry bag',
      },
      images: [IMG_HOMEGYM],
      pricePkr: 3800,
      compareAtPricePkr: 4600,
      stock: 54,
      weightKg: 1.4,
      dimensions: '28 cm x 22 cm x 10 cm',
      parcelSize: 'small',
      warranty: '6-month snap replacement warranty',
      deliveryRestrictions: 'COD available nationwide',
      isActive: true,
      isFeatured: false,
      isBestSeller: true,
      isNewArrival: false,
      createdAt: now,
    },
    {
      id: 'prod-treadmill-omni',
      name: 'Kinetix Pro T800 3.5HP AC Motorized Treadmill',
      sku: 'NF-CD-TM800',
      category: 'Cardio',
      brand: 'Kinetix Pro',
      productType: 'Treadmill',
      description:
        'Whisper-quiet 3.5 HP continuous-duty treadmill with 15% motorized incline, shock-absorbing 6-layer running deck, Bluetooth telemetry, and hydraulic soft-drop folding.',
      specifications: {
        Motor: '3.5 HP Peak / 2.25 HP Continuous AC',
        'Speed Range': '1.0 – 18.0 km/h',
        Incline: '0 – 15% automatic motorized',
        'Running Belt': '135 cm x 48 cm diamond-grip belt',
        'Max User Weight': '140 kg',
      },
      images: [IMG_CARDIO],
      pricePkr: 185000,
      compareAtPricePkr: 210000,
      stock: 5,
      weightKg: 78,
      dimensions: '176 cm x 82 cm x 138 cm',
      parcelSize: 'heavy',
      warranty: '2-year motor & 1-year parts warranty across major cities',
      deliveryRestrictions: 'Heavy freight — requires online card payment for nationwide dispatch',
      isActive: true,
      isFeatured: true,
      isBestSeller: false,
      isNewArrival: true,
      createdAt: now,
    },
    {
      id: 'prod-speed-rope',
      name: 'VoltGear Bearing Aluminum Speed Skipping Rope',
      sku: 'NF-CD-ROPE1',
      category: 'Cardio',
      brand: 'VoltGear',
      productType: 'Skipping Rope',
      description:
        'Dual-ball-bearing knurled aluminum handles paired with a 3 m coated steel cable for fast double-unders and high-intensity conditioning.',
      specifications: {
        Cable: '3.0 m PVC-coated braided steel (tool-free length adjust)',
        Handles: '16 cm anodized aluminum with dual bearings',
        Weight: '185 g',
      },
      images: [IMG_HOMEGYM],
      pricePkr: 1850,
      stock: 60,
      weightKg: 0.3,
      dimensions: '20 cm x 14 cm x 4 cm',
      parcelSize: 'small',
      warranty: '6-month bearing warranty',
      deliveryRestrictions: 'COD available nationwide',
      isActive: true,
      isFeatured: false,
      isBestSeller: false,
      isNewArrival: false,
      createdAt: now,
    },
    {
      id: 'prod-leather-belt',
      name: 'Apex Athletics 10 mm Lever & Prong Leather Lifting Belt',
      sku: 'NF-AC-BLT10',
      category: 'Accessories',
      brand: 'Apex Athletics',
      productType: 'Belt',
      description:
        'Full-grain vegetable-tanned 10 mm saddle leather powerlifting belt with reinforced double stitching and heavy stainless dual-prong buckle for maximal intra-abdominal bracing.',
      specifications: {
        Thickness: '10 mm solid full-grain leather',
        Width: '10 cm (4 inch) uniform competition profile',
        Sizing: 'Adjustable 28"–42" waist (M / L / XL)',
      },
      images: [IMG_HOMEGYM],
      pricePkr: 6800,
      compareAtPricePkr: 7900,
      stock: 19,
      weightKg: 1.2,
      dimensions: '35 cm x 14 cm x 12 cm',
      parcelSize: 'small',
      warranty: '3-year leather & buckle warranty',
      deliveryRestrictions: 'COD available nationwide',
      isActive: true,
      isFeatured: false,
      isBestSeller: true,
      isNewArrival: false,
      createdAt: now,
    },
    {
      id: 'prod-lifting-straps-gloves',
      name: 'IronCore Padded Lifting Straps & Wrist Wrap Bundle',
      sku: 'NF-AC-STRP2',
      category: 'Accessories',
      brand: 'IronCore PK',
      productType: 'Lifting Straps',
      description:
        'Heavy cotton figure-6 deadlift straps paired with 45 cm elastic-weave wrist wraps featuring reinforced thumb loops and industrial hook-and-loop closures.',
      specifications: {
        Material: 'Heavy-duty woven cotton + neoprene wrist cushion',
        'Strap Length': '60 cm extended wrap',
        'Wrist Support': '45 cm high-tension compression wrap',
      },
      images: [IMG_HOMEGYM],
      pricePkr: 2400,
      stock: 42,
      weightKg: 0.4,
      dimensions: '20 cm x 12 cm x 5 cm',
      parcelSize: 'small',
      warranty: '6-month stitching warranty',
      deliveryRestrictions: 'COD available nationwide',
      isActive: true,
      isFeatured: false,
      isBestSeller: false,
      isNewArrival: true,
      createdAt: now,
    },
    {
      id: 'prod-recovery-foam-mat',
      name: 'Kinetix Pro High-Density Foam Roller & 8 mm TPE Mat',
      sku: 'NF-RC-FRMAT',
      category: 'Recovery & Mobility',
      brand: 'Kinetix Pro',
      productType: 'Foam Roller & Yoga Mat',
      description:
        'Trigger-point EVA hollow-core foam roller paired with an 8 mm closed-cell anti-slip mobility mat for post-session myofascial release and core work.',
      specifications: {
        'Mat Size': '183 cm x 61 cm x 8 mm eco-TPE',
        'Roller Size': '33 cm x 14 cm EVA grid shell',
        'Carry Strap': 'Included',
      },
      images: [IMG_HOMEGYM],
      pricePkr: 5400,
      stock: 27,
      weightKg: 1.9,
      dimensions: '62 cm x 18 cm x 18 cm',
      parcelSize: 'small',
      warranty: '1-year compression warranty',
      deliveryRestrictions: 'COD available nationwide',
      isActive: true,
      isFeatured: false,
      isBestSeller: false,
      isNewArrival: false,
      createdAt: now,
    },
    {
      id: 'prod-kettlebell-16kg',
      name: 'IronCore Powder-Coated Cast Iron Kettlebell (16 kg)',
      sku: 'NF-HG-KB16',
      category: 'Home Gym',
      brand: 'IronCore PK',
      productType: 'Kettlebells',
      description:
        'Single-pour gravity-cast kettlebell with flat machined base and matte textured powder coat for chalk retention during swings, snatches, and Turkish get-ups.',
      specifications: {
        Weight: '16 kg (35 lb)',
        Finish: 'Matte black e-coat / powder texture',
        'Handle Diameter': '35 mm smooth grip',
      },
      images: [IMG_HOMEGYM],
      pricePkr: 8200,
      compareAtPricePkr: 9500,
      stock: 20,
      weightKg: 16,
      dimensions: '24 cm x 19 cm x 16 cm',
      parcelSize: 'medium',
      warranty: 'Lifetime cast-iron structural warranty',
      deliveryRestrictions: 'COD available nationwide',
      isActive: true,
      isFeatured: true,
      isBestSeller: true,
      isNewArrival: false,
      createdAt: now,
    },
    {
      id: 'prod-door-pullup-bar',
      name: 'TitanFit Heavy Steel Doorway Pull-Up & Dip Station',
      sku: 'NF-HG-PU01',
      category: 'Home Gym',
      brand: 'TitanFit',
      productType: 'Pull-up Bar',
      description:
        'No-drill leverage doorway pull-up bar with multi-grip foam handles and silicone wall protectors, doubling as a floor push-up and core-dip station.',
      specifications: {
        'Door Width': 'Fits 65 cm – 92 cm frames',
        'Load Capacity': '135 kg',
        Material: '1.8 mm thickened cold-rolled steel tube',
      },
      images: [IMG_BENCH],
      pricePkr: 4500,
      stock: 33,
      weightKg: 3.8,
      dimensions: '96 cm x 28 cm x 14 cm',
      parcelSize: 'small',
      warranty: '1-year structural warranty',
      deliveryRestrictions: 'COD available nationwide',
      isActive: true,
      isFeatured: false,
      isBestSeller: false,
      isNewArrival: true,
      createdAt: now,
    },
  ];

  const coupons: Coupon[] = [
    {
      id: 'coup-neon10',
      code: 'NEON10',
      type: 'percent',
      value: 10,
      minOrderPkr: 5000,
      maxDiscountPkr: 5000,
      expiresAt: nextYear,
      usageLimit: 500,
      usedCount: 0,
      isActive: true,
    },
    {
      id: 'coup-homegym2000',
      code: 'HOMEGYM2000',
      type: 'flat',
      value: 2000,
      minOrderPkr: 20000,
      expiresAt: nextYear,
      usageLimit: 250,
      usedCount: 0,
      isActive: true,
    },
  ];

  const deliveryRules: DeliveryZoneRule[] = [
    {
      id: 'zone-metro',
      zoneName: 'Major Metro Hubs',
      cities: ['Lahore', 'Islamabad', 'Rawalpindi', 'Karachi'],
      baseFeePkr: 350,
      perKgOver10FeePkr: 45,
      heavyFreightSurchargePkr: 1500,
      freeDeliveryMinPkr: 25000,
      estimatedDays: '2–4 business days',
      codSupported: true,
      codMaxOrderPkr: 60000,
      codAllowedForHeavy: true,
    },
    {
      id: 'zone-tier2',
      zoneName: 'Major Regional Cities',
      cities: [
        'Faisalabad',
        'Multan',
        'Peshawar',
        'Sialkot',
        'Gujranwala',
        'Hyderabad',
        'Quetta',
        'Abbottabad',
        'Bahawalpur',
        'Sargodha',
      ],
      baseFeePkr: 550,
      perKgOver10FeePkr: 60,
      heavyFreightSurchargePkr: 2800,
      freeDeliveryMinPkr: 40000,
      estimatedDays: '3–6 business days',
      codSupported: true,
      codMaxOrderPkr: 45000,
      codAllowedForHeavy: false,
    },
    {
      id: 'zone-nationwide',
      zoneName: 'Nationwide Standard Zones',
      cities: ['Other City'],
      baseFeePkr: 750,
      perKgOver10FeePkr: 75,
      heavyFreightSurchargePkr: 3800,
      freeDeliveryMinPkr: 60000,
      estimatedDays: '5–8 business days',
      codSupported: true,
      codMaxOrderPkr: 30000,
      codAllowedForHeavy: false,
    },
  ];

  const siteContent: SiteContent = {
    storeName: 'NeonFit Store',
    heroEyebrow: 'Pakistan Nationwide Delivery · Pricing in PKR',
    heroHeadline: 'Commercial-grade iron built for Pakistani home gyms.',
    heroSubheadline:
      'Shop calibrated dumbbells, Olympic barbells, power racks, and cardio hardware with transparent PKR pricing, Cash on Delivery, and verified courier tracking.',
    heroImage: IMG_HERO,
    promoBannerText: 'Use code NEON10 for 10% off orders above PKR 5,000 · Free metro shipping over PKR 25,000',
    promoBannerActive: true,
    supportPhone: '+92 300 0458210',
    supportEmail: 'support@neonfit.pk',
    warehouseAddress: 'Plot 14-B, Industrial Sector, Kot Lakhpat, Lahore, Pakistan',
    supportHours: 'Monday – Saturday, 10:00 AM – 7:00 PM PKT',
    shippingPolicySummary:
      'Orders placed before 2:00 PM PKT dispatch the same business day via TCS, Leopards, or dedicated freight partners. Delivery takes 2–4 business days in Lahore, Islamabad, Rawalpindi, and Karachi, and 3–8 business days nationwide. Heavy racks and treadmills ship flat-packed with freight tracking.',
    returnPolicySummary:
      'Unused items in original packaging can be returned or exchanged within 7 days of delivery. Defective or transit-damaged hardware is replaced free of charge upon photo/video inspection within 48 hours of arrival.',
    warrantyPolicySummary:
      'Structural steel frames carry a 3–5 year warranty; dumbbell welds and bumper hubs carry 2 years; treadmill motors carry 2 years against manufacturing defects. Normal wear on rubber coatings and foam pads is excluded.',
    privacyPolicySummary:
      'NeonFit Store collects only the name, phone number, delivery address, and optional email needed to fulfil and track orders. Card payments run strictly through tokenized gateway sessions—we never store raw card numbers, CVVs, or PINs.',
  };

  return {
    products,
    users: [],
    carts: {},
    orders: [],
    coupons,
    deliveryRules,
    siteContent,
    supportTickets: [],
    orderSequence: 1001,
  };
}

let cachedDb: StoreDatabase | null = null;
let writeQueue: Promise<void> = Promise.resolve();

export async function getDb(): Promise<StoreDatabase> {
  if (cachedDb) return cachedDb;
  await fs.mkdir(DATA_DIR, { recursive: true });
  try {
    const raw = await fs.readFile(DB_PATH, 'utf8');
    cachedDb = JSON.parse(raw) as StoreDatabase;
    return cachedDb;
  } catch {
    const initial = buildInitialData();
    cachedDb = initial;
    await persistDb(initial);
    return cachedDb;
  }
}

export async function persistDb(db: StoreDatabase): Promise<void> {
  cachedDb = db;
  writeQueue = writeQueue.then(async () => {
    await fs.mkdir(DATA_DIR, { recursive: true });
    const tmpPath = path.resolve(DATA_DIR, `store.${crypto.randomUUID()}.tmp`);
    await fs.writeFile(tmpPath, JSON.stringify(db, null, 2), 'utf8');
    await fs.rename(tmpPath, DB_PATH);
  });
  await writeQueue;
}
