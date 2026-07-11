/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { MenuItem, Table, Order, Transaction } from './types';

export const INITIAL_MENU: MenuItem[] = [
  // Starters (مقبلات)
  {
    id: 'm1',
    name: 'بطاطس مقلية بالبارميزان والكمأة',
    price: 9.50,
    category: 'starter',
    inStock: true,
    isGlutenFree: true,
    description: 'بطاطس مقلية مقرمشة ومقطعة رفيعاً ممزوجة بزيت الكمأة البيضاء، جبن البارميزان المبشور، والبقدونس الطازج، تقدم مع أيولي الثوم.',
    popular: false,
    image: 'https://images.unsplash.com/photo-1573080496219-bb080dd4f877?w=400&auto=format&fit=crop&q=80'
  },
  {
    id: 'm2',
    name: 'كالاماري مقرمش بالفلفل',
    price: 14.00,
    category: 'starter',
    inStock: true,
    isSpicy: true,
    description: 'حلقات كالاماري مغطاة بخفة بالبقسماط مع فلفل أسود مطحون وملح بحري، تقدم مع صلصة الفلفل الحلو.',
    popular: true,
    image: 'https://images.unsplash.com/photo-1599487488170-d11ec9c172f0?w=400&auto=format&fit=crop&q=80'
  },
  {
    id: 'm3',
    name: 'سلطة كابريزي الطماطم الفاخرة',
    price: 11.50,
    category: 'starter',
    inStock: true,
    isVegan: true,
    isGlutenFree: true,
    description: 'موزاريلا طازجة، طماطم موروثة، وريحان عضوي طازج مع رذاذ من صلصة البلسميك المعتقة وزيت الزيتون البكر الممتاز.',
    popular: false,
    image: 'https://images.unsplash.com/photo-1592417817098-8f3d6eb19675?w=400&auto=format&fit=crop&q=80'
  },
  {
    id: 'm4',
    name: 'روبيان بزبدة الثوم',
    price: 15.00,
    category: 'starter',
    inStock: true,
    isSpicy: true,
    description: 'روبيان تايجر مطهو بصلصة غنية بزبدة الثوم والليمون، يقدم مع شرائح خبز العجين المخمر المحمص.',
    popular: true,
    image: 'https://images.unsplash.com/photo-1625938146369-adc83368bda7?w=400&auto=format&fit=crop&q=80'
  },

  // Mains (الأطباق الرئيسية)
  {
    id: 'm5',
    name: 'ستيك ريب آي بريميوم 12 أونصة',
    price: 34.00,
    category: 'main',
    inStock: true,
    isGlutenFree: true,
    description: 'لحم ريب آي معتق وجاف مشوي على الفحم بامتياز، يقدم مع بطاطس مهروسة بالثوم وصلصة الروزماري الشهية.',
    popular: true,
    image: 'https://images.unsplash.com/photo-1544025162-d76694265947?w=400&auto=format&fit=crop&q=80'
  },
  {
    id: 'm6',
    name: 'ريزوتو الفطر البري',
    price: 22.00,
    category: 'main',
    inStock: true,
    isVegan: true,
    isGlutenFree: true,
    description: 'أرز أربوريو كريمي مطبوخ ببطء مع فطر الشانتريل البري، فطر البورتشيني، زبدة الكمأة، والزعتر الطازج.',
    popular: false,
    image: 'https://images.unsplash.com/photo-1476124369491-e7addf5db371?w=400&auto=format&fit=crop&q=80'
  },
  {
    id: 'm7',
    name: 'معكرونة فواكه البحر الحارة (أرابيياتا)',
    price: 26.00,
    category: 'main',
    inStock: true,
    isSpicy: true,
    description: 'معكرونة فيتوتشيني بصلصة طماطم سان مارزانو الحارة، محملة بالروبيان، بلح البحر، والحبار.',
    popular: false,
    image: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=400&auto=format&fit=crop&q=80'
  },
  {
    id: 'm8',
    name: 'سلمون الأطلسي المشوح بالمقلاة',
    price: 28.50,
    category: 'main',
    inStock: true,
    isGlutenFree: true,
    description: 'فيليه سلمون بجلد مقرمش يقدم على طبقة من الهليون المشوح، الجزر الصغير، وصلصة الهولنديز بالحمضيات والشبت.',
    popular: true,
    image: 'https://images.unsplash.com/photo-1485962398705-ef6a13c41e8f?w=400&auto=format&fit=crop&q=80'
  },
  {
    id: 'm9',
    name: 'برجر واغيو بيسترو',
    price: 19.50,
    category: 'main',
    inStock: true,
    description: 'قطعة لحم بقر واغيو بريميوم 8 أونصة، جبن غرويير ذائب، بصل مكرمل، خس، وصلصة البيسترو السرية في خبز البريوش الساخن.',
    popular: true,
    image: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=400&auto=format&fit=crop&q=80'
  },

  // Desserts (الحلويات)
  {
    id: 'm10',
    name: 'كعكة الشوكولاتة الذائبة الدافئة',
    price: 8.50,
    category: 'dessert',
    inStock: true,
    description: 'كعكة شوكولاتة داكنة غنية بمركز سائل ذائب، تقدم مع مغرفة من جيلاتو فانيليا مدغشقر.',
    popular: true,
    image: 'https://images.unsplash.com/photo-1606313564200-e75d5e30476c?w=400&auto=format&fit=crop&q=80'
  },
  {
    id: 'm11',
    name: 'كريم بروليه كلاسيكي',
    price: 9.00,
    category: 'dessert',
    inStock: true,
    isGlutenFree: true,
    description: 'قاعدة كاسترد فانيليا حريرية وغنية مغطاة بطبقة مقرمشة من السكر البني المكرمل.',
    popular: false,
    image: 'https://images.unsplash.com/photo-1516685018646-549198525c1b?w=400&auto=format&fit=crop&q=80'
  },
  {
    id: 'm12',
    name: 'بانا كوتا التوت النباتية',
    price: 8.00,
    category: 'dessert',
    inStock: true,
    isVegan: true,
    isGlutenFree: true,
    description: 'بانا كوتا بكريمة جوز الهند الحريرية خالية من البيض والألبان، مغطاة بصلصة التوت الطازج وأوراق النعناع.',
    popular: false,
    image: 'https://images.unsplash.com/photo-1488477181946-6428a0291777?w=400&auto=format&fit=crop&q=80'
  },

  // Drinks (المشروبات)
  {
    id: 'm13',
    name: 'مشروب الشعير بالحمضيات',
    price: 7.50,
    category: 'drink',
    inStock: true,
    description: 'مشروب منعش ونقي بنكهات الجريب فروت والصنوبر واللمسات الاستوائية اللذيذة.',
    popular: false,
    image: 'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?w=400&auto=format&fit=crop&q=80'
  },
  {
    id: 'm14',
    name: 'عصير العنب الأحمر الفاخر',
    price: 11.00,
    category: 'drink',
    inStock: true,
    description: 'عصير عنب أحمر كلاسيكي بنكهات الفواكه الداكنة الجريئة، التوابل، ولمسات البلوط الناعمة.',
    popular: true,
    image: 'https://images.unsplash.com/photo-1510812431401-41d2bd2722f3?w=400&auto=format&fit=crop&q=80'
  },
  {
    id: 'm15',
    name: 'موخيتو بشن فروت المنعش',
    price: 6.50,
    category: 'drink',
    inStock: true,
    isVegan: true,
    description: 'موخيتو فوار ومنعش مع نكتار البشن فروت، عصير الليمون الطازج، النعناع المسحوق، وسكر القصب العضوي.',
    popular: false,
    image: 'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?w=400&auto=format&fit=crop&q=80'
  },
  {
    id: 'm16',
    name: 'دبل إسبريسو ماكياتو',
    price: 4.00,
    category: 'drink',
    inStock: true,
    description: 'جرعة مزدوجة من إسبريسو التحميص الداكن الحرفي مع رغوة حليب مخملية.',
    popular: false,
    image: 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?w=400&auto=format&fit=crop&q=80'
  }
];

export const INITIAL_TABLES: Table[] = [
  { id: 't1', number: 1, seats: 2, status: 'billed', currentOrderId: 'o_init_t1', shape: 'square' },
  { id: 't2', number: 2, seats: 4, status: 'occupied', currentOrderId: 'o_init_t2', shape: 'square' },
  { id: 't3', number: 3, seats: 2, status: 'available', currentOrderId: null, shape: 'round' },
  { id: 't4', number: 4, seats: 6, status: 'occupied', currentOrderId: 'o_init_t4', shape: 'rectangle' },
  { id: 't5', number: 5, seats: 4, status: 'available', currentOrderId: null, shape: 'square' },
  { id: 't6', number: 6, seats: 8, status: 'reserved', currentOrderId: null, shape: 'rectangle' },
  { id: 't7', number: 7, seats: 2, status: 'available', currentOrderId: null, shape: 'round' },
  { id: 't8', number: 8, seats: 4, status: 'available', currentOrderId: null, shape: 'round' }
];

export const INITIAL_ORDERS: Order[] = [
  {
    id: 'o_init_t1',
    tableId: 't1',
    status: 'active',
    items: [
      {
        id: 'oi1',
        menuItemId: 'm3',
        name: 'سلطة كابريزي الطماطم الفاخرة',
        price: 11.50,
        quantity: 1,
        status: 'served',
        timestamp: '13:10'
      },
      {
        id: 'oi2',
        menuItemId: 'm6',
        name: 'ريزوتو الفطر البري',
        price: 22.00,
        quantity: 1,
        status: 'served',
        timestamp: '13:15'
      },
      {
        id: 'oi3',
        menuItemId: 'm15',
        name: 'موخيتو بشن فروت المنعش',
        price: 6.50,
        quantity: 2,
        status: 'served',
        timestamp: '13:10'
      }
    ],
    subtotal: 46.50,
    tax: 3.72,
    tip: 7.00,
    total: 57.22,
    createdAt: '13:05'
  },
  {
    id: 'o_init_t2',
    tableId: 't2',
    status: 'active',
    items: [
      {
        id: 'oi4',
        menuItemId: 'm1',
        name: 'بطاطس مقلية بالبارميزان والكمأة',
        price: 9.50,
        quantity: 1,
        status: 'cooking',
        timestamp: '13:42'
      },
      {
        id: 'oi5',
        menuItemId: 'm9',
        name: 'برجر واغيو بيسترو',
        price: 19.50,
        quantity: 2,
        status: 'cooking',
        timestamp: '13:42',
        notes: 'طهي متوسط إلى ناضج.'
      },
      {
        id: 'oi6',
        menuItemId: 'm13',
        name: 'مشروب الشعير بالحمضيات',
        price: 7.50,
        quantity: 2,
        status: 'served',
        timestamp: '13:38'
      }
    ],
    subtotal: 56.00,
    tax: 4.48,
    tip: 0,
    total: 60.48,
    createdAt: '13:35'
  },
  {
    id: 'o_init_t4',
    tableId: 't4',
    status: 'active',
    items: [
      {
        id: 'oi7',
        menuItemId: 'm5',
        name: 'ستيك ريب آي بريميوم 12 أونصة',
        price: 34.00,
        quantity: 2,
        status: 'served',
        timestamp: '13:20',
        notes: 'واحد نصف ناضج، وواحد متوسط الاستواء'
      },
      {
        id: 'oi8',
        menuItemId: 'm8',
        name: 'سلمون الأطلسي المشوح بالمقلاة',
        price: 28.50,
        quantity: 1,
        status: 'served',
        timestamp: '13:20'
      },
      {
        id: 'oi9',
        menuItemId: 'm14',
        name: 'عصير العنب الأحمر الفاخر',
        price: 11.00,
        quantity: 3,
        status: 'served',
        timestamp: '13:08'
      },
      {
        id: 'oi10',
        menuItemId: 'm11',
        name: 'كريم بروليه كلاسيكي',
        price: 9.00,
        quantity: 2,
        status: 'cooking',
        timestamp: '13:50'
      }
    ],
    subtotal: 147.50,
    tax: 11.80,
    tip: 25.00,
    total: 184.30,
    createdAt: '13:05'
  }
];

export const INITIAL_TRANSACTIONS: Transaction[] = [
  {
    id: 'tx1',
    tableNumber: 3,
    subtotal: 44.00,
    tax: 3.52,
    tip: 8.00,
    total: 55.52,
    paymentMethod: 'card',
    timestamp: '2026-07-11 11:30',
    itemsSummary: '1x كالاماري مقرمش بالفلفل، 1x سلمون الأطلسي، 1x دبل إسبريسو ماكياتو'
  },
  {
    id: 'tx2',
    tableNumber: 5,
    subtotal: 73.00,
    tax: 5.84,
    tip: 12.00,
    total: 90.84,
    paymentMethod: 'mobile',
    timestamp: '2026-07-11 12:15',
    itemsSummary: '2x برجر واغيو بيسترو، 2x مشروب الشعير، 1x كعكة الشوكولاتة الذائبة'
  },
  {
    id: 'tx3',
    tableNumber: 8,
    subtotal: 26.00,
    tax: 2.08,
    tip: 5.00,
    total: 33.08,
    paymentMethod: 'cash',
    timestamp: '2026-07-11 12:45',
    itemsSummary: '1x سلطة كابريزي الطماطم الفاخرة، 1x موخيتو بشن فروت، 1x بانا كوتا التوت'
  }
];
