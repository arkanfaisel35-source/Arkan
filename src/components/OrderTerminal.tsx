/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Plus, Minus, ShoppingBag, Trash2, Check, CreditCard, DollarSign, 
  UserPlus, CalendarRange, Clock, Receipt, Printer, X, ClipboardList, UtensilsCrossed, ArrowRight
} from 'lucide-react';
import { Table, MenuItem, Order, OrderItem, OrderItemStatus, formatPrice } from '../types';

interface OrderTerminalProps {
  table: Table | null;
  order: Order | null;
  menu: MenuItem[];
  currency?: string;
  onSeatTable: (tableId: string) => void;
  onReserveTable: (tableId: string) => void;
  onCancelReservation: (tableId: string) => void;
  onAddOrderItem: (tableId: string, menuItem: MenuItem, quantity: number, notes?: string) => void;
  onUpdateOrderItemStatus: (tableId: string, itemId: string, status: OrderItemStatus) => void;
  onUpdateItemQuantity: (tableId: string, itemId: string, delta: number) => void;
  onRemoveOrderItem: (tableId: string, itemId: string) => void;
  onBilledTable: (tableId: string, tip: number) => void;
  onSettlePayment: (tableId: string, paymentMethod: 'cash' | 'card' | 'mobile', tip: number) => void;
  onUpdateOrderItemNotes?: (tableId: string, itemId: string, notes: string) => void;
  onClose?: () => void;
}

export default function OrderTerminal({
  table,
  order,
  menu,
  currency = '$',
  onSeatTable,
  onReserveTable,
  onCancelReservation,
  onAddOrderItem,
  onUpdateOrderItemStatus,
  onUpdateItemQuantity,
  onRemoveOrderItem,
  onBilledTable,
  onSettlePayment,
  onUpdateOrderItemNotes,
  onClose,
}: OrderTerminalProps) {
  const [showAddMenu, setShowAddMenu] = useState(false);
  const [menuSearch, setMenuSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'all' | 'starter' | 'main' | 'dessert' | 'drink'>('all');
  const [itemNotes, setItemNotes] = useState('');
  const [activeNoteItemId, setActiveNoteItemId] = useState<string | null>(null);
  const [tipPercent, setTipPercent] = useState<number>(15);
  const [customTip, setCustomTip] = useState<string>('');
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'card' | 'mobile'>('card');
  const [showReceiptModal, setShowReceiptModal] = useState(false);
  const [printSuccess, setPrintSuccess] = useState(false);

  if (!table) {
    return (
      <div className="bg-white p-8 rounded-2xl border border-slate-200 shadow-xs flex flex-col items-center justify-center text-center h-full min-h-[400px]">
        <div className="w-16 h-16 rounded-full bg-slate-50 border border-slate-100 flex items-center justify-center text-slate-400 mb-4 shadow-inner">
          <UtensilsCrossed className="w-8 h-8" />
        </div>
        <h3 className="text-base font-bold text-slate-900">لم يتم تحديد طاولة</h3>
        <p className="text-xs text-slate-400 max-w-xs mt-1.5 leading-relaxed">
          اختر أي طاولة من مخطط الصالة لتسجيل جلوس الزوار، وإدخال طلبات الأطعمة، وإدارة الفواتير والمدفوعات.
        </p>
      </div>
    );
  }

  // Calculate tip dollar value
  const subtotal = order ? order.items.reduce((sum, item) => sum + (item.price * item.quantity), 0) : 0;
  const tax = subtotal * 0.08; // 8% sales tax
  const calculatedTip = customTip !== '' ? (parseFloat(customTip) || 0) : (subtotal * (tipPercent / 100));
  const total = subtotal + tax + calculatedTip;

  const handleApplyTipPreset = (percent: number) => {
    setTipPercent(percent);
    setCustomTip('');
  };

  const handleCustomTipChange = (val: string) => {
    setCustomTip(val);
    setTipPercent(0);
  };

  const filteredMenuItems = menu.filter((item) => {
    const matchesSearch = item.name.toLowerCase().includes(menuSearch.toLowerCase()) || 
                          (item.description && item.description.toLowerCase().includes(menuSearch.toLowerCase()));
    const matchesCat = selectedCategory === 'all' || item.category === selectedCategory;
    return matchesSearch && matchesCat && item.inStock;
  });

  const handleAddItemClick = (item: MenuItem) => {
    onAddOrderItem(table.id, item, 1, itemNotes);
    setItemNotes('');
    setActiveNoteItemId(null);
  };

  const handleSettleSubmit = () => {
    onSettlePayment(table.id, paymentMethod, calculatedTip);
    setShowReceiptModal(false);
    setCustomTip('');
    setTipPercent(15);
    setPrintSuccess(false);
  };

  const handleRequestBillClick = () => {
    onBilledTable(table.id, calculatedTip);
    setShowReceiptModal(true);
    setPrintSuccess(false);
  };

  const triggerThermalPrint = () => {
    setPrintSuccess(true);
    setTimeout(() => setPrintSuccess(false), 3000);
  };

  const handlePrintInvoice = () => {
    if (!order) return;

    // Determine values based on whether the table is already billed or in occupied state
    const currentTip = table.status === 'billed' ? (order.tip || 0) : calculatedTip;
    const currentTotal = table.status === 'billed' ? (order.total || total) : total;
    const currentTax = table.status === 'billed' ? (order.tax || tax) : tax;

    // Create a temporary hidden iframe to hold receipt
    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    document.body.appendChild(iframe);

    const doc = iframe.contentWindow?.document;
    if (!doc) return;

    const itemsHtml = order.items.map(item => `
      <tr style="border-bottom: 1px dashed #ddd;">
        <td style="padding: 6px 0; font-weight: bold; text-align: right;">${item.name}</td>
        <td style="padding: 6px 0; text-align: center; font-family: monospace;">${item.quantity}x</td>
        <td style="padding: 6px 0; text-align: left; font-family: monospace;">${formatPrice(item.price * item.quantity, currency)}</td>
      </tr>
    `).join('');

    const receiptHtml = `
      <!DOCTYPE html>
      <html lang="ar" dir="rtl">
      <head>
        <meta charset="utf-8">
        <title>فاتورة طاولة ${table.number}</title>
        <style>
          body {
            font-family: Arial, sans-serif;
            font-size: 12px;
            color: #000;
            margin: 0;
            padding: 20px;
            direction: rtl;
            text-align: right;
          }
          .text-center { text-align: center; }
          .text-left { text-align: left; }
          .text-right { text-align: right; }
          .bold { font-weight: bold; }
          .divider { border-top: 1px dashed #000; margin: 10px 0; }
          table { width: 100%; border-collapse: collapse; margin: 10px 0; }
          .total-row { font-size: 14px; font-weight: bold; }
          .barcode {
            font-family: monospace;
            letter-spacing: 4px;
            margin-top: 15px;
            text-align: center;
            font-size: 10px;
          }
          @media print {
            @page { margin: 0; }
            body { margin: 1.5cm; }
          }
        </style>
      </head>
      <body>
        <div class="text-center">
          <h2 style="margin: 0 0 5px 0;">مطعم أركان للمأكولات الشهية</h2>
          <p style="margin: 3px 0; font-size: 10px;">شارع المأكولات، المجمع أ</p>
          <p style="margin: 3px 0; font-size: 10px;">هاتف: (555) 019-2831</p>
          <div class="divider"></div>
          <p style="margin: 5px 0; font-size: 11px;">
            التاريخ: ${new Date().toLocaleDateString()} &nbsp;&bull;&nbsp; الوقت: ${order.createdAt || '13:00'}
          </p>
          <p style="margin: 5px 0; font-size: 12px; font-weight: bold;">
            طاولة رقم ${table.number} &nbsp;&bull;&nbsp; رقم الطلب: ${order.id.substring(0, 8).toUpperCase()}
          </p>
        </div>
        
        <div class="divider"></div>
        
        <table>
          <thead>
            <tr style="border-bottom: 1px dashed #000;">
              <th style="text-align: right; padding-bottom: 5px;">الصنف</th>
              <th style="text-align: center; padding-bottom: 5px;">الكمية</th>
              <th style="text-align: left; padding-bottom: 5px;">المجموع</th>
            </tr>
          </thead>
          <tbody>
            ${itemsHtml}
          </tbody>
        </table>
        
        <div class="divider"></div>
        
        <table style="margin-top: 5px;">
          <tr>
            <td style="padding: 3px 0;">المجموع الفرعي:</td>
            <td class="text-left" style="font-family: monospace;">${formatPrice(subtotal, currency)}</td>
          </tr>
          <tr>
            <td style="padding: 3px 0;">الضريبة (8.0%):</td>
            <td class="text-left" style="font-family: monospace;">${formatPrice(currentTax, currency)}</td>
          </tr>
          <tr>
            <td style="padding: 3px 0;">الإكرامية والخدمات:</td>
            <td class="text-left" style="font-family: monospace;">${formatPrice(currentTip, currency)}</td>
          </tr>
          <tr class="total-row" style="border-top: 1px dashed #000;">
            <td style="padding: 6px 0;">المجموع النهائي:</td>
            <td class="text-left" style="padding: 6px 0; font-family: monospace;">${formatPrice(currentTotal, currency)}</td>
          </tr>
        </table>
        
        <div class="divider"></div>
        
        <div class="text-center" style="margin-top: 15px; font-size: 10px;">
          <p style="margin: 3px 0; font-weight: bold;">نشكركم على زيارتكم لنا!</p>
          <p style="margin: 3px 0;">تم الدفع بواسطة: ${
            paymentMethod === 'card' ? 'بطاقة ائتمان' : paymentMethod === 'cash' ? 'نقداً' : 'هاتف ذكي'
          }</p>
          <div class="barcode">|||||||||||||||||||||||||||||||</div>
          <p style="margin: 2px 0; color: #555;">ARKAN-${order.id.substring(0, 8).toUpperCase()}</p>
        </div>
      </body>
      </html>
    `;

    doc.open();
    doc.write(receiptHtml);
    doc.close();

    setTimeout(() => {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
      setTimeout(() => {
        document.body.removeChild(iframe);
      }, 1000);
    }, 250);
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-xs flex flex-col h-full overflow-hidden relative">
      {/* Terminal Header */}
      <div className="bg-slate-900 text-white px-5 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          {onClose && (
            <button
              onClick={onClose}
              className="p-2 -mr-1.5 text-slate-400 hover:text-white hover:bg-white/10 rounded-xl transition cursor-pointer flex items-center gap-1.5 font-bold text-xs border border-slate-700/50"
              title="العودة للخريطة"
            >
              <ArrowRight className="w-4 h-4" />
              <span>رجوع للمخطط</span>
            </button>
          )}
          <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center font-bold text-lg font-mono">
            T{table.number}
          </div>
          <div>
            <h3 className="font-bold text-sm leading-none">طاولة {table.number}</h3>
            <span className="text-[11px] text-slate-300 mt-1 inline-block">
              {table.seats} مقاعد &bull; {table.shape === 'round' ? 'دائرية' : table.shape === 'square' ? 'مربعة' : 'مستطيلة'}
            </span>
          </div>
        </div>

        <div>
          {table.status === 'available' && (
            <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
              متاحة
            </span>
          )}
          {table.status === 'occupied' && (
            <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">
              مشغولة
            </span>
          )}
          {table.status === 'reserved' && (
            <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
              محجوزة
            </span>
          )}
          {table.status === 'billed' && (
            <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-rose-500/20 text-rose-300 border border-rose-500/30 font-semibold">
              انتظار الدفع
            </span>
          )}
        </div>
      </div>

      {/* Terminal Body */}
      <div className="flex-1 overflow-y-auto p-5 flex flex-col">
        {/* State: Available / Empty */}
        {table.status === 'available' && (
          <div className="flex-1 flex flex-col items-center justify-center py-8 text-center">
            <UserPlus className="w-12 h-12 text-slate-300 mb-3" />
            <h4 className="text-sm font-bold text-slate-700">عمليات الطاولة</h4>
            <p className="text-xs text-slate-400 max-w-[240px] mt-1.5 leading-relaxed">
              قم بإجلاس الزبائن فوراً، أو سجل الطاولة كـمحجوزة لوقت لاحق بناءً على طلب مسبق.
            </p>
            <div className="flex gap-2 mt-5 w-full max-w-xs">
              <button
                id="btn-seat-table"
                onClick={() => onSeatTable(table.id)}
                className="flex-1 inline-flex items-center justify-center gap-1.5 bg-slate-900 hover:bg-slate-800 text-white font-medium text-xs px-4 py-2.5 rounded-xl transition"
              >
                <UserPlus className="w-4 h-4" /> إجلاس الزبائن
              </button>
              <button
                id="btn-reserve-table"
                onClick={() => onReserveTable(table.id)}
                className="flex-1 inline-flex items-center justify-center gap-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium text-xs px-4 py-2.5 rounded-xl transition border border-slate-200"
              >
                <CalendarRange className="w-4 h-4" /> حجز الطاولة
              </button>
            </div>
          </div>
        )}

        {/* State: Reserved */}
        {table.status === 'reserved' && (
          <div className="flex-1 flex flex-col items-center justify-center py-8 text-center">
            <Clock className="w-12 h-12 text-indigo-300 mb-3" />
            <h4 className="text-sm font-bold text-indigo-950">الطاولة محجوزة مسبقاً</h4>
            <p className="text-xs text-slate-400 max-w-[240px] mt-1.5 leading-relaxed">
              هذه الطاولة مؤمنة لحجز قادم. قم بتسجيل حضور الضيوف وإجلاسهم، أو قم بإلغاء الحجز لتفريغ الطاولة.
            </p>
            <div className="flex flex-col gap-2 mt-5 w-full max-w-xs">
              <button
                id="btn-checkin-reserve"
                onClick={() => onSeatTable(table.id)}
                className="w-full inline-flex items-center justify-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-medium text-xs px-4 py-2.5 rounded-xl transition shadow-xs"
              >
                <UserPlus className="w-4 h-4" /> تسجيل دخول وإجلاس
              </button>
              <button
                id="btn-cancel-reserve"
                onClick={() => onCancelReservation(table.id)}
                className="w-full inline-flex items-center justify-center gap-1.5 bg-white hover:bg-slate-50 text-slate-500 font-medium text-xs px-4 py-2.5 rounded-xl transition border border-slate-200"
              >
                إلغاء الحجز
              </button>
            </div>
          </div>
        )}

        {/* State: Active order taking (Occupied or Billed) */}
        {(table.status === 'occupied' || table.status === 'billed') && (
          <div className="flex-1 flex flex-col h-full">
            
            {/* Header control for Seating */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
              <div className="flex items-center gap-2">
                <ShoppingBag className="w-4 h-4 text-slate-600" />
                <span className="text-xs font-semibold text-slate-700">الطلب الحالي</span>
              </div>
              
              {table.status === 'occupied' && (
                <button
                  id="btn-add-item-trigger"
                  onClick={() => setShowAddMenu(true)}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-900 bg-slate-100 hover:bg-slate-200 px-3 py-1.5 rounded-lg transition"
                >
                  <Plus className="w-3.5 h-3.5" /> إضافة أطباق/مشروبات
                </button>
              )}
            </div>

            {/* List of ordered items */}
            <div className="flex-1 overflow-y-auto max-h-[220px] mb-4 space-y-2 pl-1">
              {!order || order.items.length === 0 ? (
                <div className="text-center py-8 text-slate-400">
                  <ClipboardList className="w-10 h-10 mx-auto stroke-1 mb-2 text-slate-300" />
                  <p className="text-xs">قائمة الطلبات فارغة</p>
                  <button
                    onClick={() => setShowAddMenu(true)}
                    className="text-xs text-slate-900 font-bold underline mt-1 block mx-auto"
                  >
                    انقر هنا لإضافة وجبات
                  </button>
                </div>
              ) : (
                order.items.map((item) => (
                  <div 
                    key={item.id} 
                    className="group bg-slate-50 p-2.5 rounded-xl border border-slate-100 flex items-start justify-between gap-3"
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex items-baseline justify-between gap-2">
                        <h4 className="text-xs font-bold text-slate-800 truncate">
                          {item.name}
                        </h4>
                        <span className="text-xs font-bold text-slate-900 font-mono flex-shrink-0">
                          {formatPrice(item.price * item.quantity, currency)}
                        </span>
                      </div>
                      
                      {/* Sub-info */}
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-[10px] text-slate-500 font-mono">
                          {formatPrice(item.price, currency)} للواحدة
                        </span>
                        <span>&bull;</span>
                        {item.status === 'cooking' ? (
                          <span className="text-[9px] font-bold uppercase tracking-wider text-amber-600 bg-amber-50 px-1.5 py-0.5 rounded-sm border border-amber-200/50">
                            قيد الطهي
                          </span>
                        ) : (
                          <span className="text-[9px] font-bold uppercase tracking-wider text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded-sm border border-emerald-200/50">
                            تم التقديم
                          </span>
                        )}
                      </div>

                      {/* Display notes if any */}
                      {item.notes ? (
                        <div className="bg-slate-100 p-2 rounded-lg mt-1.5 flex flex-col gap-1 text-[11px] border border-slate-200">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[10px] font-bold text-slate-500">تعليمات المطبخ:</span>
                            {table.status === 'occupied' && activeNoteItemId !== item.id && (
                              <div className="flex gap-1.5">
                                <button
                                  onClick={() => {
                                    setActiveNoteItemId(item.id);
                                    setItemNotes(item.notes || '');
                                  }}
                                  className="text-[9px] text-amber-600 hover:text-amber-700 font-bold hover:underline cursor-pointer"
                                >
                                  تعديل
                                </button>
                                <button
                                  onClick={() => {
                                    onUpdateOrderItemNotes?.(table.id, item.id, '');
                                  }}
                                  className="text-[9px] text-rose-500 hover:text-rose-600 font-bold hover:underline cursor-pointer"
                                >
                                  حذف
                                </button>
                              </div>
                            )}
                          </div>
                          <p className="text-slate-700 italic font-medium leading-relaxed">
                            " {item.notes} "
                          </p>
                        </div>
                      ) : (
                        table.status === 'occupied' && activeNoteItemId !== item.id && (
                          <button
                            onClick={() => {
                              setActiveNoteItemId(item.id);
                              setItemNotes('');
                            }}
                            className="text-[10px] text-slate-500 hover:text-slate-900 font-bold bg-slate-100 hover:bg-slate-200 px-2.5 py-1.5 rounded-lg border border-slate-200 mt-2 transition inline-flex items-center gap-1 cursor-pointer"
                          >
                            + إضافة ملاحظة للمطبخ (بدون بصل، شطة...)
                          </button>
                        )
                      )}

                      {/* Inline note editor */}
                      {activeNoteItemId === item.id && (
                        <div className="mt-2 bg-slate-50 border border-slate-200 p-2 rounded-lg space-y-2">
                          <label className="block text-[9px] font-bold text-slate-600 uppercase">
                            تحديث ملاحظات المطبخ:
                          </label>
                          <div className="flex gap-1.5">
                            <input
                              type="text"
                              value={itemNotes}
                              onChange={(e) => setItemNotes(e.target.value)}
                              placeholder="مثال: زيادة صلصة، بدون بصل، فلفل إضافي..."
                              className="text-[11px] px-2.5 py-1.5 border border-slate-200 rounded-lg bg-white flex-1 focus:outline-none focus:ring-1 focus:ring-slate-900"
                              autoFocus
                            />
                            <button
                              onClick={() => {
                                onUpdateOrderItemNotes?.(table.id, item.id, itemNotes.trim());
                                setActiveNoteItemId(null);
                                setItemNotes('');
                              }}
                              className="bg-slate-900 hover:bg-slate-800 text-white px-3 py-1.5 rounded-lg text-[10px] font-bold cursor-pointer transition shadow-xs"
                            >
                              حفظ
                            </button>
                            <button
                              onClick={() => {
                                setActiveNoteItemId(null);
                                setItemNotes('');
                              }}
                              className="bg-slate-200 hover:bg-slate-300 text-slate-600 px-3 py-1.5 rounded-lg text-[10px] cursor-pointer transition"
                            >
                              إلغاء
                            </button>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Quantity Adjustment Controls (Only if occupied) */}
                    {table.status === 'occupied' && (
                      <div className="flex flex-col items-center gap-1.5 justify-center">
                        <div className="flex items-center gap-1 bg-white border border-slate-200 rounded-lg p-0.5 shadow-2xs">
                          <button
                            onClick={() => onUpdateItemQuantity(table.id, item.id, -1)}
                            className="w-5 h-5 rounded-md hover:bg-slate-100 flex items-center justify-center text-slate-500"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="w-5 text-center text-xs font-bold text-slate-800 font-mono">
                            {item.quantity}
                          </span>
                          <button
                            onClick={() => onUpdateItemQuantity(table.id, item.id, 1)}
                            className="w-5 h-5 rounded-md hover:bg-slate-100 flex items-center justify-center text-slate-500"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                        
                        {/* Kitchen State check */}
                        {item.status === 'cooking' && (
                          <button
                            onClick={() => onUpdateOrderItemStatus(table.id, item.id, 'served')}
                            className="text-[9px] font-bold text-emerald-600 bg-emerald-50 hover:bg-emerald-100 px-1.5 py-0.5 rounded-md border border-emerald-200 whitespace-nowrap"
                            title="تقديم الطبق"
                          >
                            تقديم الصنف
                          </button>
                        )}

                        <button
                          onClick={() => onRemoveOrderItem(table.id, item.id)}
                          className="text-slate-400 hover:text-rose-500 p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>

            {/* Bill summary section */}
            <div className="border-t border-slate-100 pt-3 mt-auto space-y-1.5 bg-slate-50/50 -mx-5 px-5 py-4">
              <div className="flex justify-between text-xs text-slate-500">
                <span>المجموع الفرعي</span>
                <span className="font-mono">{formatPrice(subtotal, currency)}</span>
              </div>
              <div className="flex justify-between text-xs text-slate-500">
                <span>الضريبة (8%)</span>
                <span className="font-mono">{formatPrice(tax, currency)}</span>
              </div>
              
              {/* Interactive Tip setup */}
              {table.status === 'occupied' && (
                <div className="py-1">
                  <div className="flex items-center justify-between text-xs text-slate-500 mb-1.5">
                    <span>قيمة الإكرامية</span>
                    <span className="font-mono font-semibold text-slate-800">{formatPrice(calculatedTip, currency)}</span>
                  </div>
                  
                  {/* Presets and Custom Inputs */}
                  <div className="flex gap-1.5 items-center">
                    {[10, 15, 18, 20].map((percent) => (
                      <button
                        key={percent}
                        onClick={() => handleApplyTipPreset(percent)}
                        className={`text-[10px] font-bold px-2 py-1 rounded-md transition ${
                          tipPercent === percent
                            ? 'bg-slate-900 text-white'
                            : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        {percent}%
                      </button>
                    ))}
                    <div className="relative flex-1 min-w-[50px]" dir="ltr">
                      <span className="absolute left-1.5 top-1/2 -translate-y-1/2 text-[10px] text-slate-400 font-mono">{currency}</span>
                      <input
                        type="text"
                        value={customTip}
                        onChange={(e) => handleCustomTipChange(e.target.value)}
                        placeholder="مخصص"
                        className="w-full text-[10px] font-semibold pl-5 pr-1 py-1 border border-slate-200 rounded-md bg-white focus:outline-none focus:ring-1 focus:ring-slate-900 font-mono text-center"
                      />
                    </div>
                  </div>
                </div>
              )}

              {table.status === 'billed' && order && (
                <div className="flex justify-between text-xs text-slate-500">
                  <span>الإكرامية المحددة</span>
                  <span className="font-mono">{formatPrice(order.tip, currency)}</span>
                </div>
              )}

              <div className="flex justify-between text-sm font-bold text-slate-900 pt-1 border-t border-dashed border-slate-200">
                <span>المجموع الإجمالي</span>
                <span className="font-mono text-base text-slate-950">
                  {formatPrice(table.status === 'billed' && order ? order.total : total, currency)}
                </span>
              </div>

              {/* Action Trigger Buttons */}
              <div className="pt-3 flex flex-col gap-2">
                {table.status === 'occupied' ? (
                  <div className="flex gap-2">
                    <button
                      id="btn-request-bill"
                      onClick={handleRequestBillClick}
                      disabled={!order || order.items.length === 0}
                      className="flex-1 bg-slate-900 hover:bg-slate-800 disabled:opacity-50 disabled:hover:bg-slate-900 text-white font-bold text-xs px-3 py-2.5 rounded-xl transition flex items-center justify-center gap-1.5 shadow-sm"
                    >
                      <Receipt className="w-4 h-4" /> إصدار الفاتورة وتصفية الحساب
                    </button>
                    <button
                      id="btn-print-invoice-occupied"
                      onClick={() => {
                        setShowReceiptModal(true);
                        setPrintSuccess(false);
                      }}
                      disabled={!order || order.items.length === 0}
                      className="flex-1 border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs px-3 py-2.5 rounded-xl transition flex items-center justify-center gap-1.5 shadow-sm"
                    >
                      <Printer className="w-4 h-4 text-slate-500" /> طباعة ومعاينة الفاتورة
                    </button>
                  </div>
                ) : (
                  <div className="w-full flex flex-col gap-2">
                    <div className="bg-slate-100 p-2 rounded-xl flex items-center justify-between border border-slate-200">
                      <span className="text-[11px] font-bold text-slate-600">طريقة السداد:</span>
                      <div className="flex gap-1">
                        {([
                          { key: 'card', label: 'بطاقة' },
                          { key: 'cash', label: 'نقداً' },
                          { key: 'mobile', label: 'هاتف' }
                        ] as const).map((method) => (
                          <button
                            key={method.key}
                            onClick={() => setPaymentMethod(method.key)}
                            className={`text-[10px] font-extrabold px-2 py-1 rounded-md transition ${
                              paymentMethod === method.key
                                ? 'bg-white text-slate-900 shadow-xs border border-slate-200'
                                : 'text-slate-500 hover:text-slate-800'
                            }`}
                          >
                            {method.label}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button
                        id="btn-settle-order"
                        onClick={handleSettleSubmit}
                        className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs px-4 py-3 rounded-xl transition flex items-center justify-center gap-1.5 shadow-sm"
                      >
                        <CreditCard className="w-4 h-4" /> استلام السداد وتحرير الطاولة
                      </button>
                      <button
                        id="btn-print-invoice-billed"
                        onClick={handlePrintInvoice}
                        className="border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs px-4 py-3 rounded-xl transition flex items-center justify-center gap-1.5 shadow-sm"
                        title="طباعة الفاتورة مباشرة عبر المتصفح"
                      >
                        <Printer className="w-4 h-4 text-emerald-600" /> طباعة الفاتورة
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Slide-over Add Menu panel inside the terminal */}
      <AnimatePresence>
        {showAddMenu && (
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="absolute inset-0 bg-white z-20 flex flex-col"
          >
            {/* Slideover Header */}
            <div className="bg-slate-100 px-4 py-3 flex items-center justify-between border-b border-slate-200">
              <div className="flex items-center gap-2">
                <ShoppingBag className="w-4 h-4 text-slate-700" />
                <span className="text-xs font-bold text-slate-800">إضافة لطاولة {table.number}</span>
              </div>
              <button
                onClick={() => setShowAddMenu(false)}
                className="p-1 text-slate-500 hover:text-slate-800 hover:bg-slate-200 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Slideover Controls */}
            <div className="p-3 bg-slate-50 border-b border-slate-200 space-y-2">
              <input
                type="text"
                value={menuSearch}
                onChange={(e) => setMenuSearch(e.target.value)}
                placeholder="البحث عن مأكولات ومشروبات..."
                className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-1 focus:ring-slate-900"
              />
              
              <div className="flex gap-1 overflow-x-auto pb-1 scrollbar-none">
                {([
                  { key: 'all', label: 'الكل' },
                  { key: 'starter', label: 'المقبلات' },
                  { key: 'main', label: 'الرئيسية' },
                  { key: 'dessert', label: 'الحلويات' },
                  { key: 'drink', label: 'المشروبات' }
                ] as const).map((cat) => (
                  <button
                    key={cat.key}
                    onClick={() => setSelectedCategory(cat.key)}
                    className={`text-[10px] font-bold px-3 py-1 rounded-full whitespace-nowrap transition ${
                      selectedCategory === cat.key
                        ? 'bg-slate-900 text-white'
                        : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Item List */}
            <div className="flex-1 overflow-y-auto p-3 space-y-2 max-h-[340px]">
              {filteredMenuItems.length === 0 ? (
                <div className="text-center py-8 text-slate-400 text-xs">لا توجد أطباق مطابقة متوفرة</div>
              ) : (
                filteredMenuItems.map((item) => (
                  <div
                    key={item.id}
                    className="p-2 border border-slate-100 hover:border-slate-300 rounded-xl bg-white flex items-center justify-between gap-3 transition shadow-2xs"
                  >
                    {/* Food Image Thumbnail */}
                    <div className="w-12 h-12 rounded-lg bg-slate-50 border border-slate-100 overflow-hidden flex-shrink-0 flex items-center justify-center">
                      {item.image ? (
                        <img 
                          src={item.image} 
                          alt={item.name} 
                          className="w-full h-full object-cover" 
                          referrerPolicy="no-referrer"
                        />
                      ) : (
                        <span className="text-lg">
                          {item.category === 'starter' ? '🥗' : item.category === 'main' ? '🥩' : item.category === 'dessert' ? '🍰' : '🍹'}
                        </span>
                      )}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5">
                        <h5 className="text-xs font-bold text-slate-800 truncate">{item.name}</h5>
                        {item.popular && (
                          <span className="text-[8px] bg-amber-100 text-amber-800 font-extrabold px-1 rounded-sm">شائع</span>
                        )}
                      </div>
                      <p className="text-[10px] text-slate-400 truncate mt-0.5">{item.description}</p>
                      <span className="text-xs font-extrabold text-slate-900 font-mono mt-1 block">{formatPrice(item.price, currency)}</span>
                    </div>

                    <button
                      onClick={() => handleAddItemClick(item)}
                      className="bg-slate-900 hover:bg-slate-800 text-white p-1.5 rounded-lg flex items-center justify-center transition shadow-xs"
                      title="إضافة للطلب"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                ))
              )}
            </div>

            {/* Prep Note entry at bottom of selection */}
            <div className="p-3 border-t border-slate-200 bg-slate-50">
              <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                تعليمات تحضير المطبخ (اختياري):
              </label>
              <input
                type="text"
                value={itemNotes}
                onChange={(e) => setItemNotes(e.target.value)}
                placeholder="مثال: طهي متوسط الاستواء، الصلصات جانباً، بدون ملح..."
                className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-1 focus:ring-slate-900"
              />
              <p className="text-[10px] text-slate-400 mt-1">
                تلميح: اكتب التعليمات الخاصة أولاً، ثم انقر على زر '+' بجوار الصنف لإضافته فوراً.
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bill Receipt Modal (Check-out preview) */}
      <AnimatePresence>
        {showReceiptModal && (
          <div className="fixed inset-0 bg-slate-950/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-2xl max-w-sm w-full border border-slate-200 shadow-xl overflow-hidden flex flex-col text-right"
            >
              {/* Receipt Header */}
              <div className="bg-slate-100 px-5 py-4 flex items-center justify-between border-b border-slate-200" dir="rtl">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700 uppercase tracking-wider">
                  <Receipt className="w-4 h-4 text-slate-500" /> الفاتورة المطبوعة للعميل
                </span>
                <button
                  onClick={() => setShowReceiptModal(false)}
                  className="p-1 rounded-lg hover:bg-slate-200 text-slate-400 hover:text-slate-800"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Receipt Body */}
              <div className="p-6 bg-amber-50/20 font-mono text-xs text-slate-800 leading-relaxed overflow-y-auto max-h-[380px] space-y-4" dir="rtl">
                <div className="text-center border-b border-dashed border-slate-300 pb-3 space-y-1">
                  <h4 className="text-sm font-extrabold uppercase tracking-widest text-slate-950">مطعم أركان للمأكولات الشهية</h4>
                  <p className="text-[10px] text-slate-500">شارع المأكولات، المجمع أ</p>
                  <p className="text-[10px] text-slate-500">هاتف: (555) 019-2831</p>
                  <p className="text-[10px] text-slate-500 mt-2">التاريخ: {new Date().toLocaleDateString()} &bull; الوقت: {order?.createdAt || '13:00'}</p>
                  <p className="text-[10px] font-bold text-slate-900">طاولة رقم {table.number} &bull; رقم الطلب: {order?.id.substring(0, 8).toUpperCase()}</p>
                </div>

                {/* Items */}
                <div className="space-y-2 border-b border-dashed border-slate-300 pb-3">
                  {order?.items.map((item) => (
                    <div key={item.id} className="flex justify-between items-start gap-2 text-[11px]">
                      <div className="flex-1 min-w-0 text-right">
                        <p className="font-bold text-slate-950">{item.name}</p>
                        <p className="text-[10px] text-slate-400">{item.quantity}x @ {formatPrice(item.price, currency)}</p>
                      </div>
                      <span className="font-bold text-slate-950">{formatPrice(item.price * item.quantity, currency)}</span>
                    </div>
                  ))}
                </div>

                {/* Financial Summary */}
                <div className="space-y-1.5 border-b border-dashed border-slate-300 pb-3">
                  <div className="flex justify-between">
                    <span>المجموع الفرعي:</span>
                    <span>{formatPrice(subtotal, currency)}</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>الضريبة (8.0%):</span>
                    <span>{formatPrice(tax, currency)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>الإكرامية والخدمات:</span>
                    <span>{formatPrice(calculatedTip, currency)}</span>
                  </div>
                </div>

                <div className="flex justify-between text-sm font-extrabold text-slate-950 border-b border-dashed border-slate-300 pb-3">
                  <span>المجموع النهائي:</span>
                  <span>{formatPrice(total, currency)}</span>
                </div>

                {/* Payment Method Details */}
                <div className="flex justify-between items-center text-[10px] text-slate-600 pt-1">
                  <span>طريقة الدفع المحددة:</span>
                  <span className="font-extrabold text-slate-900 bg-white border border-slate-200 px-2 py-0.5 rounded-md shadow-3xs">
                    {paymentMethod === 'card' ? '💳 بطاقة ائتمان' : paymentMethod === 'cash' ? '💵 نقداً' : '📱 هاتف ذكي'}
                  </span>
                </div>

                {/* Simulated Barcode */}
                <div className="flex flex-col items-center justify-center pt-2 space-y-1">
                  <div className="flex items-center gap-[1px] h-8 bg-white px-2 py-1 border border-slate-200 rounded">
                    {[1,2,4,1,3,1,2,4,2,1,3,1,4,1,2,3,1,2,4,1,3,2,1,4].map((width, idx) => (
                      <div 
                        key={idx} 
                        className="bg-slate-950" 
                        style={{ width: `${width}px`, height: '100%' }} 
                      />
                    ))}
                  </div>
                  <span className="text-[9px] tracking-widest text-slate-400">ARKAN-{order?.id.substring(0, 8).toUpperCase() || 'POS-RECEIPT'}</span>
                </div>

                <div className="text-center text-[10px] text-slate-400 pt-2">
                  <p className="uppercase tracking-widest">نشكركم على زيارتكم لنا!</p>
                  <p className="mt-1">يرجى تسديد الحساب عند كابينة الدفع والتحصيل</p>
                </div>
              </div>

              {/* Print status alert */}
              {printSuccess && (
                <div className="mx-4 mb-2 p-2 bg-emerald-50 text-emerald-800 text-center rounded-lg border border-emerald-200 text-xs font-semibold">
                  تم إرسال الفاتورة بنجاح إلى الطابعة الحرارية في الكاونتر!
                </div>
              )}

              {/* Receipt Footer Controls */}
              <div className="bg-slate-50 p-4 border-t border-slate-200 flex flex-col gap-2" dir="rtl">
                <div className="flex gap-2">
                  <button
                    onClick={handlePrintInvoice}
                    className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs py-2.5 px-3 rounded-lg flex items-center justify-center gap-1.5 transition shadow-xs"
                  >
                    <Printer className="w-3.5 h-3.5" /> طباعة الفاتورة (المتصفح)
                  </button>
                  <button
                    onClick={triggerThermalPrint}
                    className="flex-1 border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 font-bold text-xs py-2.5 px-3 rounded-lg flex items-center justify-center gap-1.5 transition"
                  >
                    <Printer className="w-3.5 h-3.5 text-slate-500" /> إيصال الكاونتر الحراري
                  </button>
                </div>
                <button
                  onClick={() => {
                    onBilledTable(table.id, calculatedTip);
                    setShowReceiptModal(false);
                  }}
                  className="w-full bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs py-2.5 px-3 rounded-lg flex items-center justify-center gap-1.5 transition"
                >
                  تأكيد الفاتورة وتجهيز الدفع
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
