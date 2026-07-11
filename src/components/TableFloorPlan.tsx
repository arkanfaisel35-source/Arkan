/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Users, CheckCircle, Flame, Calendar, DollarSign, Plus, Trash2, Edit2, X, Settings } from 'lucide-react';
import { Table, Order, formatPrice } from '../types';

interface TableFloorPlanProps {
  tables: Table[];
  orders: Order[];
  selectedTableId: string | null;
  currency: string;
  onSelectTable: (tableId: string) => void;
  onUpdateTableStatus: (tableId: string, status: Table['status']) => void;
  onAddTable?: (tableNumber: number, seats: number, shape: Table['shape']) => void;
  onDeleteTable?: (tableId: string) => void;
  onUpdateTable?: (tableId: string, seats: number, shape: Table['shape']) => void;
}

export default function TableFloorPlan({
  tables,
  orders,
  selectedTableId,
  currency,
  onSelectTable,
  onUpdateTableStatus,
  onAddTable,
  onDeleteTable,
  onUpdateTable,
}: TableFloorPlanProps) {
  // Hall configuration states
  const [editMode, setEditMode] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);
  
  // New Table inputs
  const [newNum, setNewNum] = useState<number | ''>('');
  const [newSeats, setNewSeats] = useState<number>(4);
  const [newShape, setNewShape] = useState<Table['shape']>('square');
  const [formError, setFormError] = useState('');

  // Editing Table inputs
  const [editingTableId, setEditingTableId] = useState<string | null>(null);
  const [editSeats, setEditSeats] = useState<number>(4);
  const [editShape, setEditShape] = useState<Table['shape']>('square');

  // Find current order amount for a table
  const getTableOrderTotal = (table: Table) => {
    if (!table.currentOrderId) return null;
    const order = orders.find((o) => o.id === table.currentOrderId);
    return order ? order.total : null;
  };

  const getStatusStyle = (status: Table['status'], isSelected: boolean) => {
    const base = "border-2 rounded-2xl p-4 transition-all duration-200 cursor-pointer flex flex-col justify-between h-36 relative overflow-hidden ";
    
    if (isSelected) {
      switch (status) {
        case 'available':
          return base + "border-emerald-600 bg-emerald-50 shadow-md ring-2 ring-emerald-500/20";
        case 'occupied':
          return base + "border-amber-500 bg-amber-50 shadow-md ring-2 ring-amber-500/20";
        case 'reserved':
          return base + "border-indigo-600 bg-indigo-50 shadow-md ring-2 ring-indigo-500/20";
        case 'billed':
          return base + "border-rose-600 bg-rose-50 shadow-md ring-2 ring-rose-500/20";
      }
    }

    switch (status) {
      case 'available':
        return base + "border-slate-200 bg-white hover:border-emerald-300 hover:bg-emerald-50/20";
      case 'occupied':
        return base + "border-amber-200 bg-white hover:border-amber-300 hover:bg-amber-50/20";
      case 'reserved':
        return base + "border-indigo-100 bg-indigo-50/30 hover:border-indigo-200 hover:bg-indigo-50/60";
      case 'billed':
        return base + "border-rose-200 bg-rose-50/10 hover:border-rose-300 hover:bg-rose-50/30 animate-pulse";
    }
  };

  const getStatusBadge = (status: Table['status']) => {
    switch (status) {
      case 'available':
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
            <CheckCircle className="w-3 h-3" /> متاح
          </span>
        );
      case 'occupied':
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
            <Flame className="w-3 h-3" /> مشغول
          </span>
        );
      case 'reserved':
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-800">
            <Calendar className="w-3 h-3" /> محجوز
          </span>
        );
      case 'billed':
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-rose-100 text-rose-800">
            <DollarSign className="w-3 h-3" /> انتظار الدفع
          </span>
        );
    }
  };

  const getShapeIcon = (shape: Table['shape']) => {
    switch (shape) {
      case 'round':
        return (
          <div className="w-10 h-10 rounded-full border-2 border-slate-300 bg-slate-100 flex items-center justify-center text-[10px] text-slate-500 font-semibold shadow-inner">
            دائرية
          </div>
        );
      case 'square':
        return (
          <div className="w-10 h-10 rounded-lg border-2 border-slate-300 bg-slate-100 flex items-center justify-center text-[10px] text-slate-500 font-semibold shadow-inner">
            مربعة
          </div>
        );
      case 'rectangle':
        return (
          <div className="w-14 h-10 rounded-md border-2 border-slate-300 bg-slate-100 flex items-center justify-center text-[10px] text-slate-500 font-semibold shadow-inner">
            مستطيلة
          </div>
        );
    }
  };

  // Submit new table form
  const handleAddNewTableSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (newNum === '' || newNum <= 0) {
      setFormError('الرجاء إدخال رقم طاولة صحيح أكبر من الصفر.');
      return;
    }

    const numberExists = tables.some((t) => t.number === newNum);
    if (numberExists) {
      setFormError(`الطاولة رقم ${newNum} موجودة بالفعل بالصالة.`);
      return;
    }

    if (onAddTable) {
      onAddTable(newNum, newSeats, newShape);
      // Reset inputs
      setNewNum('');
      setNewSeats(4);
      setNewShape('square');
      setShowAddForm(false);
    }
  };

  // Delete Table Wrapper
  const handleDeleteTableClick = (tableId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const table = tables.find((t) => t.id === tableId);
    if (!table) return;

    if (table.status === 'occupied' || table.status === 'billed') {
      alert('لا يمكن حذف طاولة مشغولة بطلبات نشطة أو بانتظار التحصيل!');
      return;
    }

    if (onDeleteTable) {
      if (confirm(`هل أنت متأكد من رغبتك بحذف طاولة رقم ${table.number}؟`)) {
        onDeleteTable(tableId);
        if (editingTableId === tableId) {
          setEditingTableId(null);
        }
      }
    }
  };

  // Edit Table Trigger
  const handleEditTableClick = (table: Table, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingTableId(table.id);
    setEditSeats(table.seats);
    setEditShape(table.shape);
  };

  // Save Editing Table
  const handleSaveEditTable = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingTableId && onUpdateTable) {
      onUpdateTable(editingTableId, editSeats, editShape);
      setEditingTableId(null);
    }
  };

  return (
    <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col h-full">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100 mb-5">
        <div>
          <h2 id="table-floorplan-title" className="text-lg font-bold text-slate-900 tracking-tight">
            مخطط صالة الطاولات
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            اختر طاولة لإدارة جلوس الزوار، والطلبات، والفوترة، أو عدّل الصالة
          </p>
        </div>
        
        {/* Actions & Legend */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <button
            onClick={() => {
              setEditMode(!editMode);
              setShowAddForm(false);
              setEditingTableId(null);
            }}
            className={`inline-flex items-center gap-1 text-[11px] font-bold px-3 py-1.5 rounded-lg border transition ${
              editMode 
                ? 'bg-rose-600 border-rose-600 text-white hover:bg-rose-700' 
                : 'bg-slate-100 border-slate-200 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <Settings className="w-3.5 h-3.5" />
            {editMode ? 'إغلاق وضع التعديل' : 'تعديل مخطط الطاولات'}
          </button>

          {!editMode && (
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 text-slate-600 bg-slate-50 px-2.5 py-1 rounded-md border border-slate-100">
                <span className="w-2 h-2 rounded-full bg-emerald-500"></span> متاح
              </span>
              <span className="inline-flex items-center gap-1.5 text-slate-600 bg-slate-50 px-2.5 py-1 rounded-md border border-slate-100">
                <span className="w-2 h-2 rounded-full bg-amber-500"></span> مشغول
              </span>
              <span className="inline-flex items-center gap-1.5 text-slate-600 bg-slate-50 px-2.5 py-1 rounded-md border border-slate-100">
                <span className="w-2 h-2 rounded-full bg-rose-500"></span> بانتظار الدفع
              </span>
              <span className="inline-flex items-center gap-1.5 text-slate-600 bg-slate-50 px-2.5 py-1 rounded-md border border-slate-100">
                <span className="w-2 h-2 rounded-full bg-indigo-500"></span> محجوز
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Toggled Admin Forms */}
      <AnimatePresence mode="wait">
        {editMode && (
          <motion.div 
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="mb-5 p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-4"
          >
            <div className="flex items-center justify-between pb-2 border-b border-slate-200">
              <h3 className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                لوحة تعديل وتخطيط الصالة
              </h3>
              {!showAddForm && !editingTableId && (
                <button
                  onClick={() => setShowAddForm(true)}
                  className="bg-slate-900 text-white font-bold text-[11px] px-3 py-1.5 rounded-lg flex items-center gap-1 hover:bg-slate-800 transition"
                >
                  <Plus className="w-3.5 h-3.5" /> إضافة طاولة جديدة
                </button>
              )}
            </div>

            {/* FORM 1: ADD NEW TABLE */}
            {showAddForm && (
              <form onSubmit={handleAddNewTableSubmit} className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-slate-700">إضافة طاولة جديدة للصالة</h4>
                  <button type="button" onClick={() => setShowAddForm(false)} className="text-slate-400 hover:text-slate-600">
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {formError && (
                  <p className="text-[11px] text-rose-600 bg-rose-50 border border-rose-100 p-2 rounded-lg font-bold">
                    {formError}
                  </p>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 mb-1">رقم الطاولة</label>
                    <input
                      type="number"
                      required
                      min="1"
                      value={newNum}
                      onChange={(e) => setNewNum(parseInt(e.target.value) || '')}
                      placeholder="مثال: 9"
                      className="w-full text-xs px-3 py-2 border border-slate-200 bg-white rounded-lg focus:outline-none focus:ring-1 focus:ring-slate-900"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 mb-1">عدد المقاعد (السعة)</label>
                    <input
                      type="number"
                      required
                      min="1"
                      max="20"
                      value={newSeats}
                      onChange={(e) => setNewSeats(parseInt(e.target.value) || 2)}
                      className="w-full text-xs px-3 py-2 border border-slate-200 bg-white rounded-lg focus:outline-none focus:ring-1 focus:ring-slate-900"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 mb-1">شكل الطاولة</label>
                    <select
                      value={newShape}
                      onChange={(e) => setNewShape(e.target.value as Table['shape'])}
                      className="w-full text-xs px-3 py-2 border border-slate-200 bg-white rounded-lg focus:outline-none focus:ring-1 focus:ring-slate-900"
                    >
                      <option value="square">مربعة</option>
                      <option value="round">دائرية</option>
                      <option value="rectangle">مستطيلة</option>
                    </select>
                  </div>
                </div>

                <div className="flex gap-2 justify-end pt-2">
                  <button
                    type="button"
                    onClick={() => setShowAddForm(false)}
                    className="bg-white border border-slate-200 text-slate-600 px-3 py-1.5 rounded-lg text-xs font-bold hover:bg-slate-100"
                  >
                    إلغاء
                  </button>
                  <button
                    type="submit"
                    className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-1.5 rounded-lg text-xs font-bold"
                  >
                    تأكيد وإضافة
                  </button>
                </div>
              </form>
            )}

            {/* FORM 2: EDIT TABLE SEATS/SHAPE */}
            {editingTableId && (
              <form onSubmit={handleSaveEditTable} className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-slate-700">
                    تعديل مواصفات الطاولة رقم {tables.find(t => t.id === editingTableId)?.number}
                  </h4>
                  <button type="button" onClick={() => setEditingTableId(null)} className="text-slate-400 hover:text-slate-600">
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 mb-1">عدد المقاعد</label>
                    <input
                      type="number"
                      required
                      min="1"
                      max="24"
                      value={editSeats}
                      onChange={(e) => setEditSeats(parseInt(e.target.value) || 4)}
                      className="w-full text-xs px-3 py-2 border border-slate-200 bg-white rounded-lg focus:outline-none focus:ring-1 focus:ring-slate-900"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 mb-1">شكل الطاولة</label>
                    <select
                      value={editShape}
                      onChange={(e) => setEditShape(e.target.value as Table['shape'])}
                      className="w-full text-xs px-3 py-2 border border-slate-200 bg-white rounded-lg focus:outline-none focus:ring-1 focus:ring-slate-900"
                    >
                      <option value="square">مربعة</option>
                      <option value="round">دائرية</option>
                      <option value="rectangle">مستطيلة</option>
                    </select>
                  </div>
                </div>

                <div className="flex gap-2 justify-end pt-2">
                  <button
                    type="button"
                    onClick={() => setEditingTableId(null)}
                    className="bg-white border border-slate-200 text-slate-600 px-3 py-1.5 rounded-lg text-xs font-bold hover:bg-slate-100"
                  >
                    إلغاء
                  </button>
                  <button
                    type="submit"
                    className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-1.5 rounded-lg text-xs font-bold"
                  >
                    حفظ التغييرات
                  </button>
                </div>
              </form>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      <div className="relative flex-1 min-h-0">
        <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 overflow-y-auto pr-1 h-full max-h-[480px] pb-16">
          {tables.map((table) => {
            const isSelected = selectedTableId === table.id;
            const orderTotal = getTableOrderTotal(table);

            return (
              <motion.div
                key={table.id}
                id={`table-card-${table.number}`}
                whileHover={{ y: -3, scale: 1.01 }}
                whileTap={{ scale: 0.99 }}
                onClick={() => !editMode && onSelectTable(table.id)}
                className={`${getStatusStyle(table.status, isSelected)} ${editMode ? 'border-dashed cursor-default hover:border-slate-300 hover:bg-white' : ''}`}
              >
                {/* Top Row: Table Number and Shape Icon */}
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="text-base font-bold text-slate-900">
                      طاولة {table.number}
                    </h3>
                    <div className="flex items-center gap-1 text-xs text-slate-500 mt-0.5">
                      <Users className="w-3.5 h-3.5" />
                      <span>{table.seats} مقاعد</span>
                    </div>
                  </div>
                  {getShapeIcon(table.shape)}
                </div>

                {/* Bottom Row: Status Badge and Order Total */}
                <div className="flex items-end justify-between mt-auto pt-2">
                  <div>
                    {getStatusBadge(table.status)}
                  </div>
                  
                  {orderTotal !== null && (
                    <div className="text-right">
                      <p className="text-[9px] uppercase font-semibold tracking-wider text-slate-400">الإجمالي</p>
                      <p className="text-xs font-bold text-slate-900 font-mono" dir="ltr">
                        {formatPrice(orderTotal, currency)}
                      </p>
                    </div>
                  )}
                </div>

                {/* Edit overlays when in editMode */}
                {editMode && (
                  <div className="absolute inset-0 bg-slate-950/80 flex items-center justify-center gap-2 p-2 opacity-0 hover:opacity-100 transition-opacity duration-150 rounded-xl">
                    <button
                      onClick={(e) => handleEditTableClick(table, e)}
                      className="bg-indigo-600 hover:bg-indigo-700 text-white p-2 rounded-lg transition"
                      title="تعديل المواصفات"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={(e) => handleDeleteTableClick(table.id, e)}
                      disabled={table.status === 'occupied' || table.status === 'billed'}
                      className={`p-2 rounded-lg transition ${
                        table.status === 'occupied' || table.status === 'billed'
                          ? 'bg-slate-700 text-slate-500 cursor-not-allowed'
                          : 'bg-rose-600 hover:bg-rose-700 text-white'
                      }`}
                      title="حذف الطاولة من الصالة"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                )}

                {/* Status Action bar for rapid hover actions */}
                {isSelected && !editMode && (
                  <div className="absolute top-0 right-0 w-1 h-full bg-slate-900" />
                )}
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* Dynamic interactive footer */}
      <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
        <span>
          {editMode 
            ? 'انقر على أزرار التعديل أو الحذف المتاحة فوق كل طاولة لتخصيص مخطط الصالة.'
            : 'انقر على أي طاولة لعرض أصنافها، أو إضافة طلبات، أو تصفية الحساب.'
          }
        </span>
        <span className="font-medium text-slate-500">تم إعداد {tables.length} طاولات</span>
      </div>
    </div>
  );
}
