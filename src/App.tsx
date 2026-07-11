/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Utensils, LayoutGrid, ChefHat, ClipboardList, BarChart3, 
  Clock, CheckCircle, TrendingUp, DollarSign, Calendar
} from 'lucide-react';

import { Table, MenuItem, Order, OrderItem, Transaction, OrderItemStatus, formatPrice } from './types';
import { INITIAL_MENU, INITIAL_TABLES, INITIAL_ORDERS, INITIAL_TRANSACTIONS } from './initialData';

// Import subcomponents
import TableFloorPlan from './components/TableFloorPlan';
import OrderTerminal from './components/OrderTerminal';
import MenuCatalog from './components/MenuCatalog';
import KitchenQueue from './components/KitchenQueue';
import AnalyticsPanel from './components/AnalyticsPanel';

export default function App() {
  // --- STATE DECLARATIONS ---
  const [tables, setTables] = useState<Table[]>([]);
  const [menu, setMenu] = useState<MenuItem[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [selectedTableId, setSelectedTableId] = useState<string | null>(null);
  
  // Dashboard view selection: 'floor' | 'kitchen' | 'menu' | 'analytics'
  const [activeTab, setActiveTab] = useState<'floor' | 'kitchen' | 'menu' | 'analytics'>('floor');
  
  // System Currency State
  const [currency, setCurrency] = useState<string>(() => {
    return localStorage.getItem('bistro_currency') || 'ر.ي';
  });
  
  // Time and status ticking
  const [currentTime, setCurrentTime] = useState('');

  // --- INITIALIZATION ---
  useEffect(() => {
    // Sync time
    const updateClock = () => {
      const now = new Date();
      setCurrentTime(now.toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }));
    };
    updateClock();
    const timer = setInterval(updateClock, 1000);

    // Load states from LocalStorage or seed defaults
    const storedTables = localStorage.getItem('bistro_tables');
    const storedMenu = localStorage.getItem('bistro_menu');
    const storedOrders = localStorage.getItem('bistro_orders');
    const storedTransactions = localStorage.getItem('bistro_transactions');

    if (storedTables) setTables(JSON.parse(storedTables));
    else setTables(INITIAL_TABLES);

    if (storedMenu) setMenu(JSON.parse(storedMenu));
    else setMenu(INITIAL_MENU);

    if (storedOrders) setOrders(JSON.parse(storedOrders));
    else setOrders(INITIAL_ORDERS);

    if (storedTransactions) setTransactions(JSON.parse(storedTransactions));
    else setTransactions(INITIAL_TRANSACTIONS);

    return () => clearInterval(timer);
  }, []);

  // --- SYNC TO STORAGE ---
  useEffect(() => {
    if (tables.length > 0) localStorage.setItem('bistro_tables', JSON.stringify(tables));
  }, [tables]);

  useEffect(() => {
    localStorage.setItem('bistro_currency', currency);
  }, [currency]);

  useEffect(() => {
    if (menu.length > 0) localStorage.setItem('bistro_menu', JSON.stringify(menu));
  }, [menu]);

  useEffect(() => {
    localStorage.setItem('bistro_orders', JSON.stringify(orders));
  }, [orders]);

  useEffect(() => {
    localStorage.setItem('bistro_transactions', JSON.stringify(transactions));
  }, [transactions]);

  // --- HELPER TIME RETRIEVAL ---
  const getTimestamp = () => {
    const d = new Date();
    return d.toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit', hour12: false });
  };

  // --- CORE CORE BUSINESS OPERATIONS ---

  // 1. Select Table
  const handleSelectTable = (tableId: string) => {
    setSelectedTableId(tableId);
  };

  // 2. Seat Table (Check-in walk-in or reservation)
  const handleSeatTable = (tableId: string) => {
    const newOrderId = `order_${Date.now()}`;
    
    // Create new active order
    const newOrder: Order = {
      id: newOrderId,
      tableId,
      items: [],
      subtotal: 0,
      tax: 0,
      tip: 0,
      total: 0,
      status: 'active',
      createdAt: getTimestamp()
    };

    setOrders((prev) => [...prev, newOrder]);
    setTables((prev) => 
      prev.map((t) => 
        t.id === tableId 
          ? { ...t, status: 'occupied', currentOrderId: newOrderId } 
          : t
      )
    );
  };

  // 3. Mark table as reserved
  const handleReserveTable = (tableId: string) => {
    setTables((prev) =>
      prev.map((t) => (t.id === tableId ? { ...t, status: 'reserved' } : t))
    );
  };

  // 4. Cancel table reservation
  const handleCancelReservation = (tableId: string) => {
    setTables((prev) =>
      prev.map((t) => (t.id === tableId ? { ...t, status: 'available' } : t))
    );
  };

  // 5. Add item to order
  const handleAddOrderItem = (tableId: string, menuItem: MenuItem, quantity: number, notes?: string) => {
    setOrders((prev) => {
      return prev.map((ord) => {
        const targetTable = tables.find((t) => t.id === tableId);
        if (ord.id !== targetTable?.currentOrderId) return ord;

        let updatedItems = [...ord.items];
        
        if (quantity === 0 && notes) {
          // Special Case: Update notes on the last added item of this menu type
          const lastIndex = [...updatedItems].reverse().findIndex(i => i.menuItemId === menuItem.id);
          if (lastIndex !== -1) {
            const index = updatedItems.length - 1 - lastIndex;
            updatedItems[index] = { ...updatedItems[index], notes };
          }
          return { ...ord, items: updatedItems };
        }

        // Standard Add
        const existingItemIndex = updatedItems.findIndex(
          (i) => i.menuItemId === menuItem.id && i.status === 'cooking' && (i.notes === notes || (!i.notes && !notes))
        );

        if (existingItemIndex !== -1) {
          // Increment quantity of existing cooking item with same notes
          updatedItems[existingItemIndex] = {
            ...updatedItems[existingItemIndex],
            quantity: updatedItems[existingItemIndex].quantity + quantity
          };
        } else {
          // Append as new order item line
          const newItem: OrderItem = {
            id: `oi_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
            menuItemId: menuItem.id,
            name: menuItem.name,
            price: menuItem.price,
            quantity,
            status: 'cooking',
            timestamp: getTimestamp(),
            notes: notes?.trim() || undefined
          };
          updatedItems.push(newItem);
        }

        // Recalculate financial sums
        const subtotal = updatedItems.reduce((sum, i) => sum + i.price * i.quantity, 0);
        const tax = subtotal * 0.08;
        const total = subtotal + tax + ord.tip;

        return { ...ord, items: updatedItems, subtotal, tax, total };
      });
    });
  };

  // 6. Complete cooking item status to served
  const handleUpdateOrderItemStatus = (tableId: string, itemId: string, status: OrderItemStatus) => {
    setOrders((prev) => {
      return prev.map((ord) => {
        const targetTable = tables.find((t) => t.id === tableId);
        if (ord.id !== targetTable?.currentOrderId) return ord;

        const updatedItems = ord.items.map((item) => 
          item.id === itemId ? { ...item, status } : item
        );

        return { ...ord, items: updatedItems };
      });
    });
  };

  // 7. Increase / Decrease item quantity on terminal
  const handleUpdateItemQuantity = (tableId: string, itemId: string, delta: number) => {
    setOrders((prev) => {
      return prev.map((ord) => {
        const targetTable = tables.find((t) => t.id === tableId);
        if (ord.id !== targetTable?.currentOrderId) return ord;

        let updatedItems = ord.items.map((item) => {
          if (item.id === itemId) {
            const nextQty = item.quantity + delta;
            return nextQty > 0 ? { ...item, quantity: nextQty } : null;
          }
          return item;
        }).filter(Boolean) as OrderItem[];

        // Re-sum
        const subtotal = updatedItems.reduce((sum, i) => sum + i.price * i.quantity, 0);
        const tax = subtotal * 0.08;
        const total = subtotal + tax + ord.tip;

        return { ...ord, items: updatedItems, subtotal, tax, total };
      });
    });
  };

  // 8. Delete item entirely
  const handleRemoveOrderItem = (tableId: string, itemId: string) => {
    setOrders((prev) => {
      return prev.map((ord) => {
        const targetTable = tables.find((t) => t.id === tableId);
        if (ord.id !== targetTable?.currentOrderId) return ord;

        const updatedItems = ord.items.filter((item) => item.id !== itemId);
        
        // Re-sum
        const subtotal = updatedItems.reduce((sum, i) => sum + i.price * i.quantity, 0);
        const tax = subtotal * 0.08;
        const total = subtotal + tax + ord.tip;

        return { ...ord, items: updatedItems, subtotal, tax, total };
      });
    });
  };

  // 8b. Update notes on an existing item
  const handleUpdateOrderItemNotes = (tableId: string, itemId: string, notes: string) => {
    setOrders((prev) => {
      return prev.map((ord) => {
        const targetTable = tables.find((t) => t.id === tableId);
        if (ord.id !== targetTable?.currentOrderId) return ord;

        const updatedItems = ord.items.map((item) => 
          item.id === itemId ? { ...item, notes: notes.trim() || undefined } : item
        );

        return { ...ord, items: updatedItems };
      });
    });
  };

  // 9. Put table in 'billed' status (pre-pay confirmation stage)
  const handleBilledTable = (tableId: string, tip: number) => {
    setOrders((prev) => {
      return prev.map((ord) => {
        const targetTable = tables.find((t) => t.id === tableId);
        if (ord.id !== targetTable?.currentOrderId) return ord;

        const total = ord.subtotal + ord.tax + tip;
        return { ...ord, tip, total };
      });
    });

    setTables((prev) => 
      prev.map((t) => t.id === tableId ? { ...t, status: 'billed' } : t)
    );
  };

  // 10. Complete payment settle and checkout
  const handleSettlePayment = (tableId: string, paymentMethod: 'cash' | 'card' | 'mobile', tip: number) => {
    const targetTable = tables.find((t) => t.id === tableId);
    if (!targetTable) return;

    const activeOrder = orders.find((o) => o.id === targetTable.currentOrderId);
    if (!activeOrder) return;

    // Generate transaction record
    const summaryItems = activeOrder.items
      .map((item) => `${item.quantity}x ${item.name}`)
      .join(', ');

    const newTransaction: Transaction = {
      id: `tx_${Date.now()}`,
      tableNumber: targetTable.number,
      subtotal: activeOrder.subtotal,
      tax: activeOrder.tax,
      tip: tip,
      total: activeOrder.subtotal + activeOrder.tax + tip,
      paymentMethod,
      timestamp: new Date().toISOString().replace('T', ' ').substring(0, 16),
      itemsSummary: summaryItems || 'مشروبات أو بنود سداد سريعة'
    };

    // Append to transactions, remove active order from active list, and reset table state
    setTransactions((prev) => [newTransaction, ...prev]);
    setOrders((prev) => prev.filter((o) => o.id !== activeOrder.id));
    
    setTables((prev) => 
      prev.map((t) => 
        t.id === tableId 
          ? { ...t, status: 'available', currentOrderId: null } 
          : t
      )
    );

    // Auto-deselect or keep selection focused
    setSelectedTableId(null);
  };

  // --- MENU CATALOG CONTROLS ---

  // 11. Toggle In-stock status
  const handleToggleStock = (itemId: string) => {
    setMenu((prev) => 
      prev.map((m) => m.id === itemId ? { ...m, inStock: !m.inStock } : m)
    );
  };

  // 12. Add new custom item
  const handleAddMenuItem = (newItem: Omit<MenuItem, 'id'>) => {
    const createdItem: MenuItem = {
      ...newItem,
      id: `m_${Date.now()}`
    };
    setMenu((prev) => [...prev, createdItem]);
  };

  // 13. Update item price
  const handleUpdateItemPrice = (itemId: string, newPrice: number) => {
    setMenu((prev) => 
      prev.map((m) => m.id === itemId ? { ...m, price: newPrice } : m)
    );
  };

  // 14. Delete menu item
  const handleRemoveMenuItem = (itemId: string) => {
    setMenu((prev) => prev.filter((m) => m.id !== itemId));
  };

  // --- DYNAMIC TABLE HALL MANAGEMENT ---
  // 15. Add table
  const handleAddTable = (tableNumber: number, seats: number, shape: 'round' | 'square' | 'rectangle') => {
    const newTable: Table = {
      id: `table_${Date.now()}`,
      number: tableNumber,
      seats,
      status: 'available',
      currentOrderId: null,
      shape
    };
    setTables((prev) => [...prev, newTable]);
  };

  // 16. Delete table
  const handleDeleteTable = (tableId: string) => {
    setTables((prev) => prev.filter((t) => t.id !== tableId));
    if (selectedTableId === tableId) {
      setSelectedTableId(null);
    }
  };

  // 17. Update table seats/shape
  const handleUpdateTable = (tableId: string, seats: number, shape: 'round' | 'square' | 'rectangle') => {
    setTables((prev) =>
      prev.map((t) => (t.id === tableId ? { ...t, seats, shape } : t))
    );
  };

  // --- ANALYTICS LEDGERS ADMINS ---
  const handleClearTransactions = () => {
    setTransactions([]);
  };

  const handleResetTransactions = () => {
    setTransactions(INITIAL_TRANSACTIONS);
  };

  // --- STAT CALCULATORS FOR TOP BAR ---
  const grossSalesToday = transactions.reduce((sum, tx) => sum + tx.total, 0);
  const totalTablesCount = tables.length;
  const activeTablesCount = tables.filter((t) => t.status === 'occupied' || t.status === 'billed').length;
  const occupancyRate = totalTablesCount > 0 ? (activeTablesCount / totalTablesCount) * 100 : 0;
  
  const totalCookingItems = orders
    .filter((o) => o.status === 'active')
    .reduce((sum, o) => sum + o.items.filter((i) => i.status === 'cooking').length, 0);

  // Grab active order for the selected table to feed into the terminal
  const selectedTable = tables.find((t) => t.id === selectedTableId) || null;
  const selectedTableOrder = selectedTable && selectedTable.currentOrderId 
    ? orders.find((o) => o.id === selectedTable.currentOrderId) || null
    : null;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 font-sans antialiased text-slate-900 pb-8 selection:bg-slate-900 selection:text-white text-right" dir="rtl">
      
      {/* 1. Header & Live Clock Banner */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30 shadow-2xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-col sm:flex-row items-center justify-between gap-4">
          
          {/* Brand Logo */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-slate-950 flex items-center justify-center text-white shadow-md">
              <Utensils className="w-5.5 h-5.5" />
            </div>
            <div>
              <h1 className="text-base font-extrabold text-slate-950 tracking-tight leading-none flex items-center gap-2">
                مطعم أركان للمأكولات الشهية
              </h1>
              <span className="text-[10px] uppercase font-bold tracking-widest text-slate-400 mt-1 block">
                نظام تخطيط الطاولات، الطلبات، والتحصيل الحسابي
              </span>
            </div>
          </div>

          {/* Operational Quick stats */}
          <div className="flex items-center gap-3 text-xs">
            {/* Currency Selector */}
            <div className="flex items-center gap-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 px-2.5 py-1.5 rounded-lg border border-slate-200 transition">
              <span className="text-[10px] font-bold text-slate-500">العملة:</span>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                className="bg-transparent text-[11px] font-extrabold focus:outline-none cursor-pointer text-slate-900"
              >
                <option value="ر.ي">ريال يمني (ر.ي)</option>
                <option value="د.ع">دينار عراقي (د.ع)</option>
                <option value="$">دولار أمريكي ($)</option>
                <option value="ر.س">ريال سعودي (ر.س)</option>
                <option value="د.أ">دينار أردني (د.أ)</option>
              </select>
            </div>

            {/* Live Clock */}
            <div className="bg-slate-950 text-white font-mono px-3 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1.5 shadow-sm" dir="ltr">
              <Clock className="w-3.5 h-3.5 text-amber-500 animate-pulse" />
              <span>{currentTime || '00:00:00'}</span>
            </div>

            <div className="hidden md:flex items-center gap-4 border-r border-slate-200 pr-4 text-slate-500 font-medium">
              <span className="flex items-center gap-1">
                <CheckCircle className="w-4 h-4 text-emerald-500" />
                النظام متصل وقيد التشغيل
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* 2. Top-level KPI Indicators Row */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-5 w-full">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          
          {/* KPI 1 */}
          <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-3xs flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center flex-shrink-0 border border-emerald-100">
              <TrendingUp className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] uppercase tracking-wider text-slate-400 font-bold block">إجمالي المبيعات</span>
              <span className="text-sm font-black text-slate-900 font-mono" dir="ltr">{formatPrice(grossSalesToday, currency)}</span>
            </div>
          </div>

          {/* KPI 2 */}
          <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-3xs flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center flex-shrink-0 border border-indigo-100">
              <LayoutGrid className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] uppercase tracking-wider text-slate-400 font-bold block">نسبة الإشغال</span>
              <span className="text-sm font-black text-slate-900 font-mono">
                {occupancyRate.toFixed(0)}% <span className="text-[10px] text-slate-400 font-medium">({activeTablesCount}/{totalTablesCount})</span>
              </span>
            </div>
          </div>

          {/* KPI 3 */}
          <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-3xs flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center flex-shrink-0 border border-amber-100">
              <ChefHat className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] uppercase tracking-wider text-slate-400 font-bold block">ضغط المطبخ</span>
              <span className="text-sm font-black text-slate-900 font-semibold">{totalCookingItems} أطباق نشطة</span>
            </div>
          </div>

          {/* KPI 4 */}
          <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-3xs flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-sky-50 text-sky-600 flex items-center justify-center flex-shrink-0 border border-sky-100">
              <Calendar className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] uppercase tracking-wider text-slate-400 font-bold block">حجوزات الصالة</span>
              <span className="text-sm font-black text-slate-900 font-semibold">
                {tables.filter((t) => t.status === 'reserved').length} طاولات محجوزة
              </span>
            </div>
          </div>

        </div>
      </section>

      {/* 3. Navigation Controls Segment */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-5 w-full">
        <div className="bg-white p-1.5 rounded-xl border border-slate-200 shadow-3xs flex flex-wrap gap-1">
          <button
            id="tab-floor"
            onClick={() => setActiveTab('floor')}
            className={`flex-1 inline-flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs font-bold transition whitespace-nowrap ${
              activeTab === 'floor'
                ? 'bg-slate-950 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            <LayoutGrid className="w-4 h-4" /> توزيع الطاولات والتحصيل المباشر
          </button>
          
          <button
            id="tab-kitchen"
            onClick={() => setActiveTab('kitchen')}
            className={`flex-1 inline-flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs font-bold transition whitespace-nowrap relative ${
              activeTab === 'kitchen'
                ? 'bg-slate-950 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            <ChefHat className="w-4 h-4" /> طابور المطبخ والشاشات الداخلية
            {totalCookingItems > 0 && (
              <span className="absolute top-1.5 left-1.5 w-2 h-2 rounded-full bg-rose-500" />
            )}
          </button>

          <button
            id="tab-menu"
            onClick={() => setActiveTab('menu')}
            className={`flex-1 inline-flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs font-bold transition whitespace-nowrap ${
              activeTab === 'menu'
                ? 'bg-slate-950 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            <ClipboardList className="w-4 h-4" /> كتالوج المأكولات وإدارة الأصناف
          </button>

          <button
            id="tab-analytics"
            onClick={() => setActiveTab('analytics')}
            className={`flex-1 inline-flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs font-bold transition whitespace-nowrap ${
              activeTab === 'analytics'
                ? 'bg-slate-950 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            <BarChart3 className="w-4 h-4" /> التقارير والإحصائيات الإدارية
          </button>
        </div>
      </section>

      {/* 4. Dynamic Workspaces Display (Primary Viewport) */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-5 flex-1 w-full">
        <AnimatePresence mode="wait">
          
          {/* VIEWPORT 1: Seating Floor Plan or Live Terminal */}
          {activeTab === 'floor' && (
            <div className="w-full">
              <AnimatePresence mode="wait">
                {!selectedTableId ? (
                  <motion.div
                    key="floor-plan-view"
                    initial={{ opacity: 0, x: 15 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -15 }}
                    transition={{ duration: 0.15 }}
                    className="w-full flex flex-col"
                  >
                    <TableFloorPlan
                      tables={tables}
                      orders={orders}
                      selectedTableId={selectedTableId}
                      currency={currency}
                      onSelectTable={handleSelectTable}
                      onUpdateTableStatus={handleReserveTable}
                      onAddTable={handleAddTable}
                      onDeleteTable={handleDeleteTable}
                      onUpdateTable={handleUpdateTable}
                    />
                  </motion.div>
                ) : (
                  <motion.div
                    key="terminal-view"
                    initial={{ opacity: 0, x: -15 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 15 }}
                    transition={{ duration: 0.15 }}
                    className="w-full flex flex-col max-w-5xl mx-auto"
                  >
                    <OrderTerminal
                      table={selectedTable}
                      order={selectedTableOrder}
                      menu={menu}
                      currency={currency}
                      onSeatTable={handleSeatTable}
                      onReserveTable={handleReserveTable}
                      onCancelReservation={handleCancelReservation}
                      onAddOrderItem={handleAddOrderItem}
                      onUpdateOrderItemStatus={handleUpdateOrderItemStatus}
                      onUpdateItemQuantity={handleUpdateItemQuantity}
                      onRemoveOrderItem={handleRemoveOrderItem}
                      onBilledTable={handleBilledTable}
                      onSettlePayment={handleSettlePayment}
                      onUpdateOrderItemNotes={handleUpdateOrderItemNotes}
                      onClose={() => setSelectedTableId(null)}
                    />
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}

          {/* VIEWPORT 2: Kitchen Queue Display */}
          {activeTab === 'kitchen' && (
            <motion.div
              key="kitchen-view"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.15 }}
              className="w-full h-full"
            >
              <KitchenQueue
                tables={tables}
                orders={orders}
                menu={menu}
                onUpdateOrderItemStatus={handleUpdateOrderItemStatus}
              />
            </motion.div>
          )}

          {/* VIEWPORT 3: Menu catalog management */}
          {activeTab === 'menu' && (
            <motion.div
              key="menu-view"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.15 }}
              className="w-full h-full"
            >
              <MenuCatalog
                menu={menu}
                currency={currency}
                onToggleStock={handleToggleStock}
                onAddMenuItem={handleAddMenuItem}
                onUpdateItemPrice={handleUpdateItemPrice}
                onRemoveMenuItem={handleRemoveMenuItem}
              />
            </motion.div>
          )}

          {/* VIEWPORT 4: Analytics and Reports Dashboard */}
          {activeTab === 'analytics' && (
            <motion.div
              key="analytics-view"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.15 }}
              className="w-full h-full"
            >
              <AnalyticsPanel
                tables={tables}
                transactions={transactions}
                currency={currency}
                onClearTransactions={handleClearTransactions}
                onResetTransactions={handleResetTransactions}
              />
            </motion.div>
          )}

        </AnimatePresence>
      </main>

    </div>
  );
}
