import type { Category, Listing } from './domain';
import { dateAfter } from './domain';

export const SEED_OWNER_EMAIL = 'vinaybhadane06@gmail.com';

export interface StarterEquipmentTemplate {
  slug: string;
  title: string;
  category: Category;
  price: number;
  location: string;
  latitude: number;
  longitude: number;
  radius: number;
  condition: Listing['condition'];
  specification: string;
  description: string;
  imagePath: string;
  operator: boolean;
  delivery: boolean;
}

export const STARTER_CATALOG: StarterEquipmentTemplate[] = [
  {
    slug: 'john-deere-5310',
    title: 'John Deere 5310',
    category: 'Tractors',
    price: 1800,
    location: 'Wagholi, Pune',
    latitude: 18.5793,
    longitude: 73.9787,
    radius: 30,
    condition: 'Excellent',
    specification: '55 HP · 2WD · Diesel',
    description:
      'Well-maintained 55 HP tractor ready for ploughing, rotavation, and haulage. Regular servicing and a walk-through before pickup help you get straight to work. Fuel is arranged separately.',
    imagePath: '/images/tractor.webp',
    operator: true,
    delivery: true,
  },
  {
    slug: 'claas-crop-tiger-30',
    title: 'Claas Crop Tiger 30',
    category: 'Harvesters',
    price: 4500,
    location: 'Shirur, Pune',
    latitude: 18.8258,
    longitude: 74.3747,
    radius: 35,
    condition: 'Excellent',
    specification: '76 HP · Multi-crop',
    description:
      'Multi-crop harvester suited for soybean, wheat, gram, and paddy fields with minimal grain loss. Trained operator can be arranged on request. Fuel is arranged separately.',
    imagePath: '/images/harvester.webp',
    operator: true,
    delivery: true,
  },
  {
    slug: '9-tine-seed-drill',
    title: '9-Tine Seed Drill',
    category: 'Seed drills',
    price: 650,
    location: 'Kesnand, Pune',
    latitude: 18.5634,
    longitude: 74.021,
    radius: 25,
    condition: 'Excellent',
    specification: '9 tines · Tractor mounted',
    description:
      'Precision 9-tine seed drill for uniform row spacing and depth control across pulses, soybean, and wheat. Compatible with 35+ HP tractors. Return clean after use.',
    imagePath: '/images/seed-drill.webp',
    operator: false,
    delivery: false,
  },
  {
    slug: 'mahindra-arjun-555-di',
    title: 'Mahindra Arjun 555 DI',
    category: 'Tractors',
    price: 1500,
    location: 'Hadapsar, Pune',
    latitude: 18.5089,
    longitude: 73.926,
    radius: 30,
    condition: 'Good',
    specification: '50 HP · 2WD · Diesel',
    description:
      'Reliable 50 HP diesel tractor ideal for cultivating, harrowing, and seed-drill operations. Smooth PTO and hydraulic lift. Please return refuelled and clean.',
    imagePath: '/images/tractor-red.webp',
    operator: false,
    delivery: true,
  },
  {
    slug: 'kisan-5hp-water-pump',
    title: 'Kisan 5 HP Water Pump',
    category: 'Water pumps',
    price: 350,
    location: 'Loni Kalbhor, Pune',
    latitude: 18.487,
    longitude: 74.022,
    radius: 25,
    condition: 'Excellent',
    specification: '5 HP · Diesel · 3-inch outlet',
    description:
      'High-discharge 5 HP diesel irrigation water pump for borewell, canal, or pond water transfer. Easy start and low fuel consumption. Fuel arranged by renter.',
    imagePath: '/images/pump.webp',
    operator: false,
    delivery: false,
  },
  {
    slug: 'shaktiman-rotavator',
    title: 'Shaktiman Rotavator',
    category: 'Implements',
    price: 800,
    location: 'Wagholi, Pune',
    latitude: 18.579,
    longitude: 73.98,
    radius: 30,
    condition: 'Excellent',
    specification: '6 feet · 42 blades',
    description:
      'Heavy-duty 6-foot rotavator with sharp L-type blades for fine seedbed preparation and crop residue mixing. Suits 45–55 HP tractors.',
    imagePath: '/images/rotavator.webp',
    operator: false,
    delivery: true,
  },
];

export function buildStarterListing(
  template: StarterEquipmentTemplate,
  owner: { uid: string; name: string; photo: string },
  imageUrl: string,
  index: number,
): Listing {
  return {
    id: `${owner.uid.slice(0, 8)}-${template.slug}`,
    ownerId: owner.uid,
    ownerName: owner.name,
    ownerPhoto: owner.photo,
    title: template.title,
    category: template.category,
    description: template.description,
    images: [imageUrl],
    price: template.price,
    location: template.location,
    latitude: template.latitude,
    longitude: template.longitude,
    radius: template.radius,
    condition: template.condition,
    specification: template.specification,
    availableFrom: dateAfter(0),
    availableTo: dateAfter(180),
    delivery: template.delivery,
    operator: template.operator,
    active: true,
    createdAt: Date.now() - index * 1000,
  };
}
