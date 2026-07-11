/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Flame, Clock, CheckCircle2, ListFilter, AlertTriangle, 
  ChefHat, Coffee, RefreshCw, Layers, Search, X
} from 'lucide-react';
import { Table, Order, OrderItem, OrderItemStatus, MenuItem } from '../types';

interface KitchenQueueProps {
  tables: Table[];
  orders: Order[];
  onUpdateOrderItemStatus: (tableId: string, itemId: string, status: OrderItemStatus) => void;
  menu?: MenuItem[];
}

interface KitchenTicketItem {
  tableNumber: number;
  tableId: string;
  orderId: string;
  item: OrderItem;
  minutesAgo: number; // calculated simulated minutes
}

export default function KitchenQueue({
  tables,
  orders,
  onUpdateOrderItemStatus,
  menu = [],
}: KitchenQueueProps) {
  const [kitchenFilter, setKitchenFilter] = useState<'all' | 'starter' | 'main' | 'dessert' | 'drink'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [ticketTimers, setTicketTimers] = useState<Record<string, number>>({});

  // Simulate ticket time ticking
  useEffect(() => {
    // Initialize random base offsets for mock orders
    const initialTimers: Record<string, number> = {};
    orders.forEach(o => {
      o.items.forEach(item => {
        if (item.status === 'cooking') {
          // generate random minutes between 1 and 12
          initialTimers[item.id] = Math.floor(Math.random() * 8) + 2;
        }
      });
    });
    setTicketTimers(initialTimers);

    // Increment every 15 seconds to simulate passage of restaurant time
    const interval = setInterval(() => {
      setTicketTimers((prev) => {
         const next = { ...prev };
         Object.keys(next).forEach((key) => {
           next[key] = next[key] + 1;
         });
         return next;
      });
    }, 15000);

    return () => clearInterval(interval);
  }, [orders.length]);

  // Extract all cooking items from all active orders
  const getCookingItems = (): KitchenTicketItem[] => {
    const list: KitchenTicketItem[] = [];
    
    orders.forEach((order) => {
      if (order.status !== 'active') return;
      const associatedTable = tables.find((t) => t.id === order.tableId);
      if (!associatedTable) return;

      order.items.forEach((item) => {
        if (item.status === 'cooking') {
          // lookup simulated timer, fallback to default
          const minutesAgo = ticketTimers[item.id] || 4;
          list.push({
            tableNumber: associatedTable.number,
            tableId: associatedTable.id,
            orderId: order.id,
            item,
            minutesAgo,
          });
        }
      });
    });

    // Sort by oldest first (FIFO - First In First Out)
    return list.sort((a, b) => b.minutesAgo - a.minutesAgo);
  };

  const cookingList = getCookingItems();

  // Helper function to count items for each category
  const getCategoryCount = (category: 'all' | 'starter' | 'main' | 'dessert' | 'drink') => {
    return cookingList.filter((ticket) => {
      if (category === 'all') return true;
      
      const menuItem = menu.find((m) => m.id === ticket.item.menuItemId);
      const itemCategory = menuItem?.category;
      
      if (itemCategory) {
        return itemCategory === category;
      }
      
      // Fallback name-based matching
      const nameLower = ticket.item.name.toLowerCase();
      if (category === 'starter') {
        return nameLower.includes('fries') || nameLower.includes('calamari') || nameLower.includes('salad') || nameLower.includes('shrimp') || ticket.item.name.includes('بطاطس') || ticket.item.name.includes('كالاماري') || ticket.item.name.includes('سلطة') || ticket.item.name.includes('روبيان') || ticket.item.name.includes('مقبلات');
      }
      if (category === 'main') {
        return nameLower.includes('steak') || nameLower.includes('risotto') || nameLower.includes('pasta') || nameLower.includes('arrabbiata') || nameLower.includes('salmon') || nameLower.includes('burger') || ticket.item.name.includes('ستيك') || ticket.item.name.includes('ريزوتو') || ticket.item.name.includes('معكرونة') || ticket.item.name.includes('سلمون') || ticket.item.name.includes('برجر') || ticket.item.name.includes('رئيسي');
      }
      if (category === 'dessert') {
        return nameLower.includes('cake') || nameLower.includes('brûlée') || nameLower.includes('panna cotta') || nameLower.includes('lava') || ticket.item.name.includes('كعكة') || ticket.item.name.includes('كريم') || ticket.item.name.includes('بانا') || ticket.item.name.includes('حلو');
      }
      if (category === 'drink') {
        return nameLower.includes('beer') || nameLower.includes('wine') || nameLower.includes('mojito') || nameLower.includes('espresso') || nameLower.includes('ipa') || nameLower.includes('glass') || ticket.item.name.includes('مشروب') || ticket.item.name.includes('عصير') || ticket.item.name.includes('موخيتو') || ticket.item.name.includes('إسبريسو');
      }
      return true;
    }).length;
  };

  const filteredCookingList = cookingList.filter((ticket) => {
    // 1. Apply category filter
    let matchesCat = false;
    const menuItem = menu.find((m) => m.id === ticket.item.menuItemId);
    const itemCategory = menuItem?.category;

    if (kitchenFilter === 'all') {
      matchesCat = true;
    } else if (itemCategory) {
      matchesCat = itemCategory === kitchenFilter;
    } else {
      // Fallback name-based matching
      const nameLower = ticket.item.name.toLowerCase();
      if (kitchenFilter === 'starter') {
        matchesCat = nameLower.includes('fries') || nameLower.includes('calamari') || nameLower.includes('salad') || nameLower.includes('shrimp') || ticket.item.name.includes('بطاطس') || ticket.item.name.includes('كالاماري') || ticket.item.name.includes('سلطة') || ticket.item.name.includes('روبيان') || ticket.item.name.includes('مقبلات');
      } else if (kitchenFilter === 'main') {
        matchesCat = nameLower.includes('steak') || nameLower.includes('risotto') || nameLower.includes('pasta') || nameLower.includes('arrabbiata') || nameLower.includes('salmon') || nameLower.includes('burger') || ticket.item.name.includes('ستيك') || ticket.item.name.includes('ريزوتو') || ticket.item.name.includes('معكرونة') || ticket.item.name.includes('سلمون') || ticket.item.name.includes('برجر') || ticket.item.name.includes('رئيسي');
      } else if (kitchenFilter === 'dessert') {
        matchesCat = nameLower.includes('cake') || nameLower.includes('brûlée') || nameLower.includes('panna cotta') || nameLower.includes('lava') || ticket.item.name.includes('كعكة') || ticket.item.name.includes('كريم') || ticket.item.name.includes('بانا') || ticket.item.name.includes('حلو');
      } else if (kitchenFilter === 'drink') {
        matchesCat = nameLower.includes('beer') || nameLower.includes('wine') || nameLower.includes('mojito') || nameLower.includes('espresso') || nameLower.includes('ipa') || nameLower.includes('glass') || ticket.item.name.includes('مشروب') || ticket.item.name.includes('عصير') || ticket.item.name.includes('موخيتو') || ticket.item.name.includes('إسبريسو');
      }
    }

    if (!matchesCat) return false;

    // 2. Apply search query filter
    if (!searchQuery.trim()) return true;
    const term = searchQuery.toLowerCase().trim();
    const nameMatches = ticket.item.name.toLowerCase().includes(term);
    const notesMatches = ticket.item.notes?.toLowerCase().includes(term) || false;
    const tableMatches = ticket.tableNumber.toString() === term || `طاولة ${ticket.tableNumber}`.includes(term) || `table ${ticket.tableNumber}`.toLowerCase().includes(term);
    
    return nameMatches || notesMatches || tableMatches;
  });

  return (
    <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col h-full text-right" dir="rtl">
      {/* Header section */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 pb-4 border-b border-slate-100 mb-4">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-600">
            <ChefHat className="w-5 h-5" />
          </div>
          <div>
            <h2 id="kitchen-queue-title" className="text-lg font-bold text-slate-900 tracking-tight">
              طابور طلبات المطبخ
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              تذاكر الطهي المباشرة مرتبة حسب الأولوية وزمن الانتظار
            </p>
          </div>
        </div>

        {/* Search & Station filters */}
        <div className="flex flex-col md:flex-row items-stretch md:items-center gap-3 xl:w-auto w-full">
          {/* Search bar */}
          <div className="relative flex-1 md:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ابحث بالوجبة، رقم الطاولة أو الملاحظة..."
              className="w-full text-xs pr-9 pl-8 py-2 border border-slate-200 rounded-xl bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-1 focus:ring-amber-500 transition text-right font-medium"
              dir="rtl"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Station filter tabs */}
          <div className="flex gap-1 overflow-x-auto pb-1 md:pb-0 scrollbar-none">
            {([
              { key: 'all', label: 'جميع الأقسام' },
              { key: 'starter', label: 'المقبلات' },
              { key: 'main', label: 'الرئيسية' },
              { key: 'dessert', label: 'الحلويات' },
              { key: 'drink', label: 'المشروبات' }
            ] as const).map((station) => {
              const count = getCategoryCount(station.key);
              const isActive = kitchenFilter === station.key;
              return (
                <button
                  key={station.key}
                  onClick={() => setKitchenFilter(station.key)}
                  className={`text-[10px] font-bold px-2.5 py-1.5 rounded-lg whitespace-nowrap uppercase tracking-wider transition flex items-center gap-1.5 cursor-pointer ${
                    isActive
                      ? 'bg-amber-600 text-white shadow-xs'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  <span>{station.label}</span>
                  <span className={`text-[9px] px-1.5 py-0.5 rounded-full font-mono ${
                    isActive 
                      ? 'bg-white/20 text-white' 
                      : count > 0 
                        ? 'bg-amber-100 text-amber-800' 
                        : 'bg-slate-200 text-slate-500'
                  }`}>
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Grid of Kitchen Tickets */}
      <div className="flex-1 overflow-y-auto max-h-[380px] pl-1">
        {filteredCookingList.length === 0 ? (
          <div className="text-center py-14 bg-slate-50 border border-slate-100 rounded-xl">
            <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center mx-auto text-slate-400 mb-3 shadow-inner">
              <CheckCircle2 className="w-6 h-6 text-emerald-500" />
            </div>
            {searchQuery || kitchenFilter !== 'all' ? (
              <>
                <p className="text-xs font-bold text-slate-700">لا توجد نتائج مطابقة لبحثك</p>
                <p className="text-[11px] text-slate-400 mt-1">جرّب كتابة كلمة أخرى أو تغيير قسم التصفية.</p>
                <button
                  onClick={() => { setSearchQuery(''); setKitchenFilter('all'); }}
                  className="mt-3 text-[10px] font-bold text-amber-600 hover:text-amber-700 underline cursor-pointer"
                >
                  إعادة تعيين الفلاتر والبحث
                </button>
              </>
            ) : (
              <>
                <p className="text-xs font-bold text-slate-700">المطبخ نظيف وخالٍ!</p>
                <p className="text-[11px] text-slate-400 mt-1">لا توجد طلبات معلقة قيد التحضير حالياً.</p>
              </>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3 gap-3">
            <AnimatePresence>
              {filteredCookingList.map((ticket) => {
                const isOverdue = ticket.minutesAgo >= 10;

                return (
                  <motion.div
                    key={`${ticket.orderId}-${ticket.item.id}`}
                    layout
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    className={`border rounded-xl p-3.5 flex flex-col justify-between transition-all ${
                      isOverdue 
                        ? 'border-rose-300 bg-rose-50/20 shadow-xs animate-pulse' 
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    {/* Ticket Header: Table No & Elapsed time */}
                    <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                      <span className="text-xs font-black text-slate-900 bg-slate-100 border border-slate-200 px-2 py-1 rounded-md">
                        طاولة {ticket.tableNumber}
                      </span>
                      
                      <div className="flex items-center gap-1">
                        <Clock className={`w-3.5 h-3.5 ${isOverdue ? 'text-rose-600 animate-pulse' : 'text-slate-400'}`} />
                        <span className={`text-[11px] font-mono font-bold ${isOverdue ? 'text-rose-600 font-extrabold' : 'text-slate-500'}`}>
                          منذ {ticket.minutesAgo} د
                        </span>
                      </div>
                    </div>

                    {/* Ticket Content: Item details & notes */}
                    <div className="py-3 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-xs font-bold text-slate-900 leading-snug">
                          {ticket.item.quantity}x {ticket.item.name}
                        </p>
                        
                        {isOverdue && (
                          <span className="text-[9px] font-bold bg-rose-100 text-rose-800 px-1 rounded-sm uppercase tracking-wider flex items-center gap-0.5 shrink-0">
                            <AlertTriangle className="w-2.5 h-2.5" /> مستعجل ⚡
                          </span>
                        )}
                      </div>

                      {ticket.item.notes && (
                        <div className="mt-2 text-[11px] bg-amber-50 text-amber-800 px-2 py-1.5 rounded border border-amber-100 leading-normal font-medium">
                          <span className="font-bold block text-[9px] uppercase tracking-wider text-amber-600 mb-0.5">ملاحظة:</span>
                          "{ticket.item.notes}"
                        </div>
                      )}
                    </div>

                    {/* Ticket Actions: Complete Checkmark */}
                    <button
                      onClick={() => onUpdateOrderItemStatus(ticket.tableId, ticket.item.id, 'served')}
                      className={`w-full py-2 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1.5 ${
                        isOverdue 
                          ? 'bg-rose-600 hover:bg-rose-700 text-white' 
                          : 'bg-slate-900 hover:bg-slate-800 text-white'
                      }`}
                    >
                      <CheckCircle2 className="w-4 h-4" /> تقديم الوجبة &bull; جاهز
                    </button>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        )}
      </div>

      <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
        <span>تذاكر الطهي النشطة: {cookingList.length} أصناف</span>
        <span className="text-slate-500 font-medium">نظام الوارد أولاً يصرف أولاً (FIFO) نشط</span>
      </div>
    </div>
  );
}
