/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Search, SlidersHorizontal, Plus, EyeOff, Check, Edit2, 
  Trash2, Salad, Flame, ShieldAlert, Sparkles, AlertCircle, RefreshCw,
  Upload, Image, X
} from 'lucide-react';
import { MenuItem, MenuItemCategory, formatPrice } from '../types';

interface MenuCatalogProps {
  menu: MenuItem[];
  currency?: string;
  onToggleStock: (itemId: string) => void;
  onAddMenuItem: (item: Omit<MenuItem, 'id'>) => void;
  onUpdateItemPrice: (itemId: string, newPrice: number) => void;
  onRemoveMenuItem: (itemId: string) => void;
}

const CATEGORY_PRESETS: Record<MenuItemCategory, string> = {
  starter: 'https://images.unsplash.com/photo-1541532713592-79a0317b6b77?w=400&auto=format&fit=crop&q=80',
  main: 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=400&auto=format&fit=crop&q=80',
  dessert: 'https://images.unsplash.com/photo-1551024601-bec78aea704b?w=400&auto=format&fit=crop&q=80',
  drink: 'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?w=400&auto=format&fit=crop&q=80',
};

/**
 * Safely parses and cleans any manually typed price string.
 * Supports standard English numerals, Arabic numerals, thousands separators, spaces,
 * and handles commas appropriately depending on currency decimal rules.
 */
function cleanAndParsePriceString(val: string, curr: string): string {
  if (!val) return '';
  
  // 1. Convert Arabic/Persian digits to standard English digits
  let converted = val
    .replace(/[٠-٩]/g, (d) => (d.charCodeAt(0) - 1632).toString())
    .replace(/[۰-۹]/g, (d) => (d.charCodeAt(0) - 1776).toString());
  
  // 2. Convert Arabic comma "،" to standard comma ","
  converted = converted.replace(/،/g, ',');
  
  // 3. Remove spaces and currency symbols if typed
  converted = converted.replace(/\s+/g, '');
  
  // 4. Handle thousands separators vs decimal points
  // In IQD (د.ع) or SAR (ر.س), we do not have decimal parts.
  // Thus, any dots or commas can be safely removed.
  if (curr === 'د.ع' || curr === 'ر.س') {
    converted = converted.replace(/[.,]/g, '');
  } else {
    // For currencies like USD ($) or JOD (د.أ) that use decimal fractions:
    const hasComma = converted.includes(',');
    const hasDot = converted.includes('.');
    
    if (hasComma && hasDot) {
      const commaIndex = converted.indexOf(',');
      const dotIndex = converted.indexOf('.');
      if (commaIndex < dotIndex) {
        // Standard English: 1,234.56 -> remove commas
        converted = converted.replace(/,/g, '');
      } else {
        // European style: 1.234,56 -> remove dots, replace comma with dot
        converted = converted.replace(/\./g, '').replace(/,/g, '.');
      }
    } else if (hasComma) {
      // Check if comma is a thousands separator (e.g., followed by exactly 3 digits at the end like 15,000)
      const parts = converted.split(',');
      if (parts.length === 2 && parts[1].length === 3) {
        converted = converted.replace(/,/g, '');
      } else {
        // Decimal comma (e.g., 14,5) -> change to dot
        converted = converted.replace(/,/g, '.');
      }
    }
  }
  
  // 5. Keep only standard digits and at most one dot
  const cleanVal = converted.replace(/[^0-9.]/g, '');
  const parts = cleanVal.split('.');
  let finalVal = parts[0];
  if (parts.length > 1 && curr !== 'د.ع' && curr !== 'ر.س') {
    finalVal += '.' + parts[1];
  }
  
  return finalVal;
}

export default function MenuCatalog({
  menu,
  currency = '$',
  onToggleStock,
  onAddMenuItem,
  onUpdateItemPrice,
  onRemoveMenuItem,
}: MenuCatalogProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<'all' | MenuItemCategory>('all');
  const [filterVegan, setFilterVegan] = useState(false);
  const [filterGlutenFree, setFilterGlutenFree] = useState(false);
  const [filterSpicy, setFilterSpicy] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingPriceId, setEditingPriceId] = useState<string | null>(null);
  const [tempPrice, setTempPrice] = useState('');

  // Form State
  const [formName, setFormName] = useState('');
  const [formPrice, setFormPrice] = useState('');
  const [formCategory, setFormCategory] = useState<MenuItemCategory>('main');
  const [formDescription, setFormDescription] = useState('');
  const [formIsVegan, setFormIsVegan] = useState(false);
  const [formIsGlutenFree, setFormIsGlutenFree] = useState(false);
  const [formIsSpicy, setFormIsSpicy] = useState(false);
  const [formIsPopular, setFormIsPopular] = useState(false);
  const [formImage, setFormImage] = useState('');
  const [formImageUrl, setFormImageUrl] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [formError, setFormError] = useState('');
  const [formSuccess, setFormSuccess] = useState('');

  const handleFileChange = (file: File) => {
    if (!file.type.startsWith('image/')) {
      setFormError('يرجى تحميل ملف صورة صالح فقط.');
      return;
    }
    if (file.size > 2000000) { // Limit to 2MB
      setFormError('حجم الصورة كبير جداً. يرجى اختيار صورة أقل من 2 ميجابايت لضمان سرعة الحفظ.');
      return;
    }
    const reader = new FileReader();
    reader.onload = (e) => {
      if (e.target?.result) {
        setFormImage(e.target.result as string);
        setFormImageUrl(''); // clear URL input if file is chosen
        setFormError('');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFileChange(e.dataTransfer.files[0]);
    }
  };

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim()) {
      setFormError('يرجى إدخال اسم الطبق.');
      return;
    }
    const cleanedPrice = cleanAndParsePriceString(formPrice, currency);
    const priceVal = parseFloat(cleanedPrice);
    if (isNaN(priceVal) || priceVal <= 0) {
      setFormError('يرجى إدخال سعر صحيح أكبر من الصفر.');
      return;
    }

    const finalImage = formImage || formImageUrl || CATEGORY_PRESETS[formCategory];

    onAddMenuItem({
      name: formName.trim(),
      price: priceVal,
      category: formCategory,
      inStock: true,
      description: formDescription.trim(),
      isVegan: formIsVegan,
      isGlutenFree: formIsGlutenFree,
      isSpicy: formIsSpicy,
      popular: formIsPopular,
      image: finalImage,
    });

    // Reset Form
    const addedName = formName.trim();
    setFormName('');
    setFormPrice('');
    setFormCategory('main');
    setFormDescription('');
    setFormIsVegan(false);
    setFormIsGlutenFree(false);
    setFormIsSpicy(false);
    setFormIsPopular(false);
    setFormImage('');
    setFormImageUrl('');
    setFormError('');
    setFormSuccess(`تمت إضافة الوجبة "${addedName}" بنجاح وتفعيلها في القائمة!`);
    setShowAddForm(false);

    // Clear success message after 4 seconds
    setTimeout(() => {
      setFormSuccess('');
    }, 4000);
  };

  const handleStartPriceEdit = (item: MenuItem) => {
    setEditingPriceId(item.id);
    setTempPrice(item.price.toString());
  };

  const handleSavePriceEdit = (itemId: string) => {
    const cleanedPrice = cleanAndParsePriceString(tempPrice, currency);
    const priceVal = parseFloat(cleanedPrice);
    if (!isNaN(priceVal) && priceVal > 0) {
      onUpdateItemPrice(itemId, priceVal);
    }
    setEditingPriceId(null);
  };

  // Filter menu items
  const filteredItems = menu.filter((item) => {
    const matchesSearch = item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          (item.description && item.description.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesCategory = activeCategory === 'all' || item.category === activeCategory;
    const matchesVegan = !filterVegan || item.isVegan;
    const matchesGF = !filterGlutenFree || item.isGlutenFree;
    const matchesSpicy = !filterSpicy || item.isSpicy;

    return matchesSearch && matchesCategory && matchesVegan && matchesGF && matchesSpicy;
  });

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start" dir="rtl">
      
      {/* Right Column: Permanent, Beautiful Form for Inputting New Foods & Prices */}
      <div className="lg:col-span-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col">
        <div className="border-b border-slate-100 pb-3.5 mb-4">
          <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-amber-500" /> إضافة مأكولات جديدة للقائمة
          </h3>
          <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">
            أدخل اسم الطبق، الفئة، السعر والمواصفات ليتم إدراج الوجبة مباشرة في نظام الحجوزات والطلب الفوري.
          </p>
        </div>

        {formError && (
          <div className="mb-4 bg-rose-50 border border-rose-200 text-rose-700 text-xs px-3 py-2 rounded-lg flex items-center gap-1.5 animate-pulse">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{formError}</span>
          </div>
        )}

        {formSuccess && (
          <div className="mb-4 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs px-3 py-2 rounded-lg flex items-center gap-1.5 font-bold animate-bounce shadow-xs">
            <Check className="w-4 h-4 flex-shrink-0 text-emerald-600" />
            <span>{formSuccess}</span>
          </div>
        )}

        <form onSubmit={handleAddSubmit} className="space-y-4">
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">اسم الصنف أو الوجبة *</label>
            <input
              type="text"
              required
              value={formName}
              onChange={(e) => setFormName(e.target.value)}
              placeholder="مثال: لحم ريش مشوي، عصير ليمون..."
              className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-1 focus:ring-slate-900 focus:border-slate-900"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1 flex items-center justify-between">
              <span>سعر الوجبة أو الصنف *</span>
              <span className="text-[9px] text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded-md font-bold">
                العملة المعتمدة: {currency === 'د.ع' ? 'دينار عراقي' : currency === 'ر.س' ? 'ريال سعودي' : currency === 'د.أ' ? 'دينار أردني' : 'دولار'}
              </span>
            </label>
            <div className="relative flex items-center">
              <input
                type="text"
                inputMode="decimal"
                required
                value={formPrice}
                onChange={(e) => setFormPrice(e.target.value)}
                onBlur={() => {
                  if (formPrice) {
                    setFormPrice(cleanAndParsePriceString(formPrice, currency));
                  }
                }}
                placeholder={currency === 'د.ع' ? 'مثال: 15000 أو أي سعر مخصص...' : currency === 'ر.س' ? 'مثال: 45 أو أي سعر مخصص...' : currency === 'د.أ' ? 'مثال: 8.5' : 'مثال: 14.5'}
                className="w-full text-xs pl-14 pr-3 py-2 border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-1 focus:ring-slate-900 focus:border-slate-900 font-bold text-slate-800 text-right"
                dir="rtl"
              />
              <div className="absolute left-2.5 top-1/2 -translate-y-1/2 flex items-center pointer-events-none bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                <span className="text-[10px] font-bold text-slate-500 font-mono">
                  {currency}
                </span>
              </div>
            </div>

            {/* Quick Price Selection Helper */}
            <div className="flex flex-wrap gap-1 mt-2 items-center">
              <span className="text-[9px] text-slate-400 font-medium ml-1">إضافة سعر سريع:</span>
              {(currency === 'د.ع' 
                ? [2500, 5000, 7500, 10000, 15000, 20000, 25000]
                : currency === 'ر.س'
                  ? [10, 15, 25, 35, 45, 55, 75]
                  : currency === 'د.أ'
                    ? [2, 3.5, 5, 7.5, 10, 12.5, 15]
                    : [4.99, 7.99, 9.99, 12.99, 14.99, 19.99, 24.99]
              ).map((suggestedPrice) => (
                <button
                  key={suggestedPrice}
                  type="button"
                  onClick={() => setFormPrice(suggestedPrice.toString())}
                  className={`text-[9px] font-bold px-1.5 py-0.5 rounded transition border cursor-pointer ${
                    formPrice === suggestedPrice.toString()
                      ? 'bg-slate-900 border-slate-900 text-white shadow-2xs'
                      : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {suggestedPrice.toLocaleString()} {currency}
                </button>
              ))}
            </div>
            <p className="text-[9px] text-amber-600 mt-1 font-medium">💡 يمكنك الكتابة اليدوية لأي سعر مخصص مباشرة في حقل السعر أعلاه.</p>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">فئة المأكولات والمشروبات</label>
            <select
              value={formCategory}
              onChange={(e) => setFormCategory(e.target.value as MenuItemCategory)}
              className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-1 focus:ring-slate-900 focus:border-slate-900"
            >
              <option value="starter">مقبلات / فواتح شهية</option>
              <option value="main">وجبة رئيسية / طبق رئيسي</option>
              <option value="dessert">حلويات ومحليات</option>
              <option value="drink">مشروبات باردة وساخنة</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">الخصائص والميزات (اختياري)</label>
            <div className="grid grid-cols-2 gap-2 bg-slate-50 p-2.5 rounded-lg border border-slate-100">
              <label className="inline-flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formIsVegan}
                  onChange={(e) => setFormIsVegan(e.target.checked)}
                  className="rounded text-slate-950 focus:ring-slate-950 w-3.5 h-3.5"
                />
                <span>نباتي 🌱</span>
              </label>
              <label className="inline-flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formIsGlutenFree}
                  onChange={(e) => setFormIsGlutenFree(e.target.checked)}
                  className="rounded text-slate-950 focus:ring-slate-950 w-3.5 h-3.5"
                />
                <span>خالي غلوتين 🌾</span>
              </label>
              <label className="inline-flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formIsSpicy}
                  onChange={(e) => setFormIsSpicy(e.target.checked)}
                  className="rounded text-slate-950 focus:ring-slate-950 w-3.5 h-3.5"
                />
                <span>طعام حار 🌶️</span>
              </label>
              <label className="inline-flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formIsPopular}
                  onChange={(e) => setFormIsPopular(e.target.checked)}
                  className="rounded text-slate-950 focus:ring-slate-950 w-3.5 h-3.5"
                />
                <span className="text-amber-700 font-bold">شائع 🔥</span>
              </label>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">وصف المكونات والتحضير</label>
            <textarea
              value={formDescription}
              onChange={(e) => setFormDescription(e.target.value)}
              placeholder="اكتب هنا تفاصيل المكونات، السعرات، أو تحذيرات الحساسية..."
              rows={2}
              className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-1 focus:ring-slate-900 focus:border-slate-900"
            />
          </div>

          {/* Food Image Upload & URL Selection */}
          <div className="space-y-2">
            <label className="block text-[11px] font-bold text-slate-600">صورة الوجبة أو الطبق</label>
            
            {/* Drag & Drop Zone */}
            <div
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              className={`border-2 border-dashed rounded-xl p-3 text-center transition cursor-pointer relative ${
                isDragging 
                  ? 'border-amber-500 bg-amber-50/30' 
                  : formImage 
                    ? 'border-emerald-500 bg-emerald-50/10' 
                    : 'border-slate-200 hover:border-slate-300 bg-slate-50/50'
              }`}
            >
              <input
                type="file"
                accept="image/*"
                onChange={(e) => {
                  if (e.target.files && e.target.files.length > 0) {
                    handleFileChange(e.target.files[0]);
                  }
                }}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                title=""
              />
              {formImage ? (
                <div className="flex flex-col items-center justify-center">
                  <div className="w-20 h-16 rounded-lg overflow-hidden border border-emerald-200 mb-2 shadow-2xs relative">
                    <img src={formImage} alt="Uploaded preview" className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        e.preventDefault();
                        setFormImage('');
                      }}
                      className="absolute top-1 right-1 bg-rose-500 hover:bg-rose-600 text-white p-0.5 rounded-full shadow-xs"
                      title="حذف الصورة"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                  <span className="text-[10px] font-bold text-emerald-700">تم اختيار الصورة بنجاح!</span>
                  <span className="text-[9px] text-slate-400 mt-0.5">اسحب وأفلت لتغيير الصورة</span>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center space-y-1">
                  <Upload className="w-5 h-5 text-slate-400" />
                  <span className="text-[11px] text-slate-600 font-medium">اسحب صورة الطبق وأفلتها هنا، أو انقر للتصفح</span>
                  <span className="text-[9px] text-slate-400">يدعم PNG, JPG حتى 2 ميجابايت</span>
                </div>
              )}
            </div>

            {/* Direct URL input */}
            <div className="relative">
              <input
                type="text"
                value={formImageUrl}
                onChange={(e) => {
                  setFormImageUrl(e.target.value);
                  if (e.target.value) {
                    setFormImage(''); // Clear uploaded file if URL is typed
                  }
                }}
                placeholder="أو ضع رابط صورة مباشر من الإنترنت..."
                className="w-full text-[10px] px-3 py-2 border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-1 focus:ring-slate-900"
              />
              {formImageUrl && (
                <button
                  type="button"
                  onClick={() => setFormImageUrl('')}
                  className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Quick Preview of the resolved image */}
            <div className="bg-slate-50 p-2 rounded-xl border border-slate-100 flex items-center justify-between text-[10px]">
              <span className="text-slate-500">الصورة المستخدمة حالياً:</span>
              <div className="flex items-center gap-1.5">
                <span className="text-slate-700 font-bold">
                  {formImage ? '📸 صورة محملة' : formImageUrl ? '🔗 رابط مباشر' : '✨ صورة افتراضية للفئة'}
                </span>
                <div className="w-8 h-8 rounded border border-slate-200 overflow-hidden bg-white">
                  <img
                    src={formImage || formImageUrl || CATEGORY_PRESETS[formCategory]}
                    alt="Active Preview"
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                </div>
              </div>
            </div>
          </div>

          <button
            type="submit"
            className="w-full bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold py-2.5 px-4 rounded-xl transition shadow-sm flex items-center justify-center gap-2 mt-2"
          >
            <Plus className="w-4 h-4" /> إضافة الطبق الجديد للقائمة
          </button>
        </form>
      </div>

      {/* Left Column: Interactive Catalog and Management Panel */}
      <div className="lg:col-span-8 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col">
        
        {/* Title */}
        <div className="border-b border-slate-100 pb-3 mb-4">
          <h2 id="menu-catalog-title" className="text-base font-bold text-slate-900 tracking-tight">
            جدول وقائمة الأصناف والمأكولات الحالية
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            استعرض جميع الأطباق المتوفرة، ابحث وسهل التحكم في توفر الوجبات بالمطبخ والصالة وتعديل الأسعار.
          </p>
        </div>

        {/* Filters bar */}
        <div className="space-y-3 mb-4 bg-slate-50/50 p-3 rounded-xl border border-slate-100">
          <div className="flex flex-col sm:flex-row gap-2.5">
            {/* Text Search */}
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="البحث عن وجبات، أطباق، أو مكونات..."
                className="w-full text-xs pr-9 pl-3 py-2 border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-1 focus:ring-slate-900"
              />
            </div>

            {/* Tab Selection */}
            <div className="flex gap-1 overflow-x-auto pb-1 scrollbar-none sm:pb-0">
              {([
                { key: 'all', label: 'الجميع' },
                { key: 'starter', label: 'المقبلات' },
                { key: 'main', label: 'الأطباق الرئيسية' },
                { key: 'dessert', label: 'الحلويات' },
                { key: 'drink', label: 'المشروبات' }
              ] as const).map((cat) => (
                <button
                  key={cat.key}
                  onClick={() => setActiveCategory(cat.key)}
                  className={`text-[11px] font-bold px-3 py-1.5 rounded-lg whitespace-nowrap transition ${
                    activeCategory === cat.key
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>
          </div>

          {/* Dietary toggles */}
          <div className="flex items-center gap-4 flex-wrap text-xs pt-1 border-t border-slate-100/50 mt-1">
            <span className="text-slate-400 text-[10px] uppercase font-bold tracking-wider flex items-center gap-1">
              <SlidersHorizontal className="w-3 h-3" /> فلاتر تصفية سريعة:
            </span>

            <label className="inline-flex items-center gap-1.5 cursor-pointer text-slate-700 font-medium">
              <input
                type="checkbox"
                checked={filterVegan}
                onChange={(e) => setFilterVegan(e.target.checked)}
                className="rounded text-slate-950 focus:ring-slate-950 w-3.5 h-3.5"
              />
              <span className="flex items-center gap-1 text-[11px]">
                <Salad className="w-3.5 h-3.5 text-emerald-500" /> نباتي 🌱
              </span>
            </label>

            <label className="inline-flex items-center gap-1.5 cursor-pointer text-slate-700 font-medium">
              <input
                type="checkbox"
                checked={filterGlutenFree}
                onChange={(e) => setFilterGlutenFree(e.target.checked)}
                className="rounded text-slate-950 focus:ring-slate-950 w-3.5 h-3.5"
              />
              <span className="flex items-center gap-1 text-[11px]">
                <ShieldAlert className="w-3.5 h-3.5 text-sky-500" /> خالي غلوتين 🌾
              </span>
            </label>

            <label className="inline-flex items-center gap-1.5 cursor-pointer text-slate-700 font-medium">
              <input
                type="checkbox"
                checked={filterSpicy}
                onChange={(e) => setFilterSpicy(e.target.checked)}
                className="rounded text-slate-950 focus:ring-slate-950 w-3.5 h-3.5"
              />
              <span className="flex items-center gap-1 text-[11px]">
                <Flame className="w-3.5 h-3.5 text-rose-500" /> حار 🌶️
              </span>
            </label>
          </div>
        </div>

        {/* Menu Cards List */}
        <div className="flex-1 overflow-y-auto max-h-[460px] pl-1 space-y-2">
          {filteredItems.length === 0 ? (
            <div className="text-center py-12 text-slate-400 text-xs">
              لا توجد أطباق تطابق خيارات التصفية أو البحث الحالي. حاول إعادة تعيين الفلاتر.
            </div>
          ) : (
            filteredItems.map((item) => (
              <div
                key={item.id}
                className={`p-3 border rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition ${
                  item.inStock 
                    ? 'bg-white border-slate-200 hover:border-slate-300 shadow-2xs' 
                    : 'bg-slate-50/70 border-slate-100 text-slate-400 opacity-75'
                }`}
              >
                {/* Food Image Thumbnail */}
                <div className="w-14 h-14 rounded-lg bg-slate-100 border border-slate-200 overflow-hidden flex-shrink-0 flex items-center justify-center self-start sm:self-center">
                  {item.image ? (
                    <img 
                      src={item.image} 
                      alt={item.name} 
                      className="w-full h-full object-cover" 
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <span className="text-xl">
                      {item.category === 'starter' ? '🥗' : item.category === 'main' ? '🥩' : item.category === 'dessert' ? '🍰' : '🍹'}
                    </span>
                  )}
                </div>

                {/* Details */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h4 className={`text-sm font-bold ${item.inStock ? 'text-slate-900' : 'text-slate-400'}`}>
                      {item.name}
                    </h4>
                    
                    {/* Category badge */}
                    <span className="text-[9px] bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded-sm uppercase tracking-wider">
                      {item.category === 'starter' ? 'مقبلات' : item.category === 'main' ? 'طبق رئيسي' : item.category === 'dessert' ? 'حلويات' : 'مشروبات'}
                    </span>

                    {item.popular && (
                      <span className="text-[9px] bg-amber-100 text-amber-800 font-extrabold px-1.5 py-0.5 rounded-sm uppercase tracking-wider">
                        شائع 🔥
                      </span>
                    )}

                    <div className="flex items-center gap-1">
                      {item.isVegan && <Salad className="w-3.5 h-3.5 text-emerald-500" title="نباتي" />}
                      {item.isGlutenFree && <ShieldAlert className="w-3.5 h-3.5 text-sky-500" title="خالي من الغلوتين" />}
                      {item.isSpicy && <Flame className="w-3.5 h-3.5 text-rose-500" title="حار" />}
                    </div>
                  </div>

                  {item.description && (
                    <p className="text-xs text-slate-500 mt-1 max-w-xl truncate sm:whitespace-normal">
                      {item.description}
                    </p>
                  )}
                </div>

                {/* Pricing & Availability Adjustments */}
                <div className="flex items-center justify-between sm:justify-end gap-4 border-t sm:border-t-0 pt-2 sm:pt-0 border-slate-100">
                  
                  {/* Price Display / Inline Editor */}
                  <div className="flex items-center gap-1.5">
                    {editingPriceId === item.id ? (
                      <div className="flex items-center gap-1 bg-white border border-slate-200 rounded-lg p-0.5" dir="ltr">
                        <span className="text-xs text-slate-400 pr-1 font-mono">{currency}</span>
                        <input
                          type="text"
                          value={tempPrice}
                          onChange={(e) => setTempPrice(e.target.value)}
                          onBlur={() => {
                            if (tempPrice) {
                              setTempPrice(cleanAndParsePriceString(tempPrice, currency));
                            }
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              handleSavePriceEdit(item.id);
                            }
                          }}
                          className="w-12 text-xs font-bold text-slate-950 font-mono focus:outline-none p-0.5 text-center"
                        />
                        <button
                          onClick={() => handleSavePriceEdit(item.id)}
                          className="p-1 hover:bg-slate-100 text-emerald-600 rounded"
                        >
                          <Check className="w-3 h-3" />
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-1">
                        <span className="text-sm font-bold text-slate-900 font-mono">
                          {formatPrice(item.price, currency)}
                        </span>
                        <button
                          onClick={() => handleStartPriceEdit(item)}
                          className="text-slate-400 hover:text-slate-800 p-0.5 transition"
                          title="تعديل السعر"
                        >
                          <Edit2 className="w-3 h-3" />
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Stock Controls */}
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => onToggleStock(item.id)}
                      className={`inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1.5 rounded-lg transition ${
                        item.inStock
                          ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200'
                          : 'bg-slate-100 text-slate-500 hover:bg-slate-200 border border-slate-200'
                      }`}
                    >
                      {item.inStock ? 'متوفر' : 'غير متوفر'}
                    </button>

                    <button
                      onClick={() => onRemoveMenuItem(item.id)}
                      className="p-1.5 rounded-lg text-slate-300 hover:text-rose-500 hover:bg-rose-50 transition"
                      title="حذف الصنف"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                </div>
              </div>
            ))
          )}
        </div>

        <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
          <span>حجم القائمة الإجمالي: {menu.length} أصناف</span>
          <span className="flex items-center gap-1 text-slate-500">
            <RefreshCw className="w-3 h-3" /> تحقق من مخزون المطبخ يومياً
          </span>
        </div>
      </div>

    </div>
  );
}
