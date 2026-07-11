/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { 
  TrendingUp, TableProperties, CircleDollarSign, History, 
  Trash2, CreditCard, Landmark, RefreshCw, BarChart3, Search,
  Download
} from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend
} from 'recharts';
import { Table, Transaction, formatPrice } from '../types';

interface AnalyticsPanelProps {
  tables: Table[];
  transactions: Transaction[];
  currency?: string;
  onClearTransactions: () => void;
  onResetTransactions: () => void;
}

export default function AnalyticsPanel({
  tables,
  transactions,
  currency = '$',
  onClearTransactions,
  onResetTransactions,
}: AnalyticsPanelProps) {
  const [txSearch, setTxSearch] = useState('');

  // Export transactions list to CSV format with BOM for Excel compatibility
  const exportToCSV = () => {
    if (transactions.length === 0) return;

    // Define CSV Headers in both Arabic and English
    const headers = [
      'رقم العملية (ID)',
      'رقم الطاولة (Table)',
      'التاريخ والوقت (Date & Time)',
      'ملخص الطلب (Items Summary)',
      'طريقة الدفع (Payment Method)',
      `المجموع الفرعي (${currency})`,
      `الضريبة (${currency})`,
      `الإكرامية (${currency})`,
      `المجموع النهائي (${currency})`
    ];

    // Map each transaction into a CSV line
    const rows = transactions.map(tx => {
      let paymentText: string = tx.paymentMethod;
      if (tx.paymentMethod === 'cash') paymentText = 'نقدي';
      else if (tx.paymentMethod === 'card') paymentText = 'بطاقة بنكية';
      else if (tx.paymentMethod === 'mobile') paymentText = 'دفع هاتف محمول';

      // Clean special characters and wrap text in double quotes to prevent CSV breakage
      const escapedSummary = `"${tx.itemsSummary.replace(/"/g, '""')}"`;

      return [
        tx.id,
        `طاولة ${tx.tableNumber}`,
        tx.timestamp,
        escapedSummary,
        paymentText,
        tx.subtotal,
        tx.tax,
        tx.tip,
        tx.total
      ];
    });

    // Join rows
    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.join(','))
    ].join('\n');

    // Add UTF-8 BOM so Excel displays Arabic characters properly
    const blob = new Blob(['\ufeff' + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    
    const now = new Date();
    const dateString = now.toISOString().split('T')[0];
    link.setAttribute('download', `تقرير_المبيعات_اليومي_${dateString}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // 1. Calculations
  const totalRevenue = transactions.reduce((sum, tx) => sum + tx.total, 0);
  const totalTips = transactions.reduce((sum, tx) => sum + tx.tip, 0);
  const averageOrderValue = transactions.length > 0 ? totalRevenue / transactions.length : 0;
  
  const occupiedTables = tables.filter((t) => t.status === 'occupied' || t.status === 'billed').length;
  const occupancyPercentage = tables.length > 0 ? (occupiedTables / tables.length) * 100 : 0;

  // 2. Compute category counts or payment splits for visual charts
  const paymentSplits = transactions.reduce((acc, tx) => {
    acc[tx.paymentMethod] = (acc[tx.paymentMethod] || 0) + tx.total;
    return acc;
  }, { cash: 0, card: 0, mobile: 0 } as Record<'cash' | 'card' | 'mobile', number>);

  const totalSplitsValue = Object.values(paymentSplits).reduce((a, b) => a + b, 0);

  // Filter transactions
  const filteredTx = transactions.filter((tx) => {
    const term = txSearch.toLowerCase();
    const isMethodMatch = tx.paymentMethod === 'card' ? 'بطاقة'.includes(term) : tx.paymentMethod === 'cash' ? 'نقدي'.includes(term) : 'هاتف'.includes(term);
    return tx.itemsSummary.toLowerCase().includes(term) || 
           tx.id.toLowerCase().includes(term) ||
           tx.tableNumber.toString().includes(term) ||
           isMethodMatch ||
           tx.paymentMethod.toLowerCase().includes(term);
  });

  // 3. Group transactions for the trend line chart
  const getChartData = () => {
    if (transactions.length === 0) {
      return [];
    }

    // Extract all unique dates
    const uniqueDates = Array.from(
      new Set(
        transactions
          .map((tx) => tx.timestamp.split(' ')[0])
          .filter(Boolean)
      )
    ).sort();

    if (uniqueDates.length <= 1) {
      // Group by hour for a single day
      const hourlyMap: Record<string, { sales: number; count: number; tips: number }> = {};
      
      // Populate standard business hours (09:00 to 23:00) to ensure a complete visual timeline
      const startHour = 9;
      const endHour = 23;
      for (let h = startHour; h <= endHour; h++) {
        const hourStr = `${h.toString().padStart(2, '0')}:00`;
        hourlyMap[hourStr] = { sales: 0, count: 0, tips: 0 };
      }

      transactions.forEach((tx) => {
        const timePart = tx.timestamp.split(' ')[1]; // "11:30"
        if (timePart) {
          const hour = parseInt(timePart.split(':')[0], 10);
          if (!isNaN(hour)) {
            const hourStr = `${hour.toString().padStart(2, '0')}:00`;
            if (!hourlyMap[hourStr]) {
              hourlyMap[hourStr] = { sales: 0, count: 0, tips: 0 };
            }
            hourlyMap[hourStr].sales += tx.total;
            hourlyMap[hourStr].tips += tx.tip;
            hourlyMap[hourStr].count += 1;
          }
        }
      });

      return Object.entries(hourlyMap)
        .map(([hour, data]) => ({
          name: hour,
          المبيعات: parseFloat(data.sales.toFixed(2)),
          الإكراميات: parseFloat(data.tips.toFixed(2)),
          الطلبات: data.count,
        }))
        .sort((a, b) => a.name.localeCompare(b.name));
    } else {
      // Group by date
      const dailyMap: Record<string, { sales: number; count: number; tips: number }> = {};
      
      transactions.forEach((tx) => {
        const dateStr = tx.timestamp.split(' ')[0];
        if (dateStr) {
          if (!dailyMap[dateStr]) {
            dailyMap[dateStr] = { sales: 0, count: 0, tips: 0 };
          }
          dailyMap[dateStr].sales += tx.total;
          dailyMap[dateStr].tips += tx.tip;
          dailyMap[dateStr].count += 1;
        }
      });

      return Object.entries(dailyMap)
        .map(([date, data]) => {
          const parts = date.split('-');
          const cleanName = parts.length >= 3 ? `${parts[1]}-${parts[2]}` : date;
          return {
            name: cleanName,
            fullDate: date,
            المبيعات: parseFloat(data.sales.toFixed(2)),
            الإكراميات: parseFloat(data.tips.toFixed(2)),
            الطلبات: data.count,
          };
        })
        .sort((a, b) => a.fullDate.localeCompare(b.fullDate));
    }
  };

  const chartData = getChartData();
  const isHourly = Array.from(new Set(transactions.map((tx) => tx.timestamp.split(' ')[0]).filter(Boolean))).length <= 1;

  // Custom tooltips for Recharts
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-slate-900 text-white p-3 rounded-xl border border-slate-800 shadow-xl text-xs space-y-1.5 text-right font-sans">
          <p className="font-black text-slate-300 mb-1 border-b border-slate-800 pb-1">
            {isHourly ? `الساعة: ${label}` : `التاريخ: ${label}`}
          </p>
          {payload.map((pld: any, index: number) => {
            const isCount = pld.dataKey === 'الطلبات';
            return (
              <p key={index} className="flex items-center justify-between gap-6">
                <span className="font-bold text-slate-400 font-sans">● {pld.name}:</span>
                <span className="font-mono font-extrabold text-white">
                  {isCount ? pld.value : formatPrice(pld.value, currency)}
                </span>
              </p>
            );
          })}
        </div>
      );
    }
    return null;
  };

  return (
    <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col h-full text-right" dir="rtl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100 mb-5">
        <div>
          <h2 id="analytics-board-title" className="text-lg font-bold text-slate-900 tracking-tight">
            لوحة التحليلات والمبيعات الإدارية
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            المؤشرات المالية الرئيسية، توزيع المبيعات، وسجلات المعاملات التاريخية المباشرة
          </p>
        </div>
        
        {/* Reset/Clear logs button */}
        <div className="flex items-center gap-1.5 self-start sm:self-auto flex-wrap">
          <button
            onClick={exportToCSV}
            disabled={transactions.length === 0}
            className={`inline-flex items-center gap-1.5 text-[11px] font-bold px-3 py-1.5 rounded-lg border transition ${
              transactions.length === 0
                ? 'bg-slate-50 border-slate-200 text-slate-400 cursor-not-allowed'
                : 'bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-600 shadow-2xs cursor-pointer'
            }`}
            title="تصدير جميع المعاملات الحالية إلى ملف Excel/CSV للمحاسبة"
          >
            <Download className="w-3.5 h-3.5" /> تصدير كـ CSV
          </button>
          <button
            onClick={onResetTransactions}
            className="inline-flex items-center gap-1 text-[11px] font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 px-3 py-1.5 rounded-lg border border-slate-200 transition cursor-pointer"
            title="إعادة تحميل المعاملات التجريبية الافتراضية"
          >
            <RefreshCw className="w-3.5 h-3.5" /> تحميل السجل التجريبي
          </button>
          <button
            onClick={onClearTransactions}
            className="inline-flex items-center gap-1 text-[11px] font-bold bg-rose-50 hover:bg-rose-100 text-rose-700 px-3 py-1.5 rounded-lg border border-rose-200 transition cursor-pointer"
            title="مسح جميع السجلات"
          >
            <Trash2 className="w-3.5 h-3.5" /> تصفير دفتر السجلات
          </button>
        </div>
      </div>

      {/* KPI Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 mb-5">
        {/* Stat 1 */}
        <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
          <div className="flex items-center justify-between">
            <span className="text-[10px] uppercase tracking-wider text-slate-400 font-bold">إجمالي إيرادات المبيعات</span>
            <TrendingUp className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-xl font-black text-slate-950 mt-1 font-mono text-left" dir="ltr">
            {formatPrice(totalRevenue, currency)}
          </p>
          <span className="text-[10px] text-slate-400 mt-0.5 block font-semibold">
            شامل الإكراميات: {formatPrice(totalTips, currency)}
          </span>
        </div>

        {/* Stat 2 */}
        <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
          <div className="flex items-center justify-between">
            <span className="text-[10px] uppercase tracking-wider text-slate-400 font-bold">متوسط قيمة الفاتورة</span>
            <CircleDollarSign className="w-4 h-4 text-amber-600" />
          </div>
          <p className="text-xl font-black text-slate-950 mt-1 font-mono text-left" dir="ltr">
            {formatPrice(averageOrderValue, currency)}
          </p>
          <span className="text-[10px] text-slate-400 mt-0.5 block font-semibold">
            عبر {transactions.length} إيصالات سداد
          </span>
        </div>

        {/* Stat 3 */}
        <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
          <div className="flex items-center justify-between">
            <span className="text-[10px] uppercase tracking-wider text-slate-400 font-bold">نسبة إشغال الصالة</span>
            <TableProperties className="w-4 h-4 text-indigo-600" />
          </div>
          <p className="text-xl font-black text-slate-950 mt-1 font-mono text-left" dir="ltr">
            {occupancyPercentage.toFixed(0)}%
          </p>
          <span className="text-[10px] text-slate-400 mt-0.5 block font-semibold">
            نشاط {occupiedTables} من أصل {tables.length} طاولات
          </span>
        </div>

        {/* Stat 4 */}
        <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
          <div className="flex items-center justify-between">
            <span className="text-[10px] uppercase tracking-wider text-slate-400 font-bold">إجمالي العمليات الموثقة</span>
            <History className="w-4 h-4 text-sky-600" />
          </div>
          <p className="text-xl font-black text-slate-950 mt-1 font-mono text-left" dir="ltr">
            {transactions.length}
          </p>
          <span className="text-[10px] text-slate-400 mt-0.5 block font-semibold">
            صفقات السجلات المحفوظة
          </span>
        </div>
      </div>

      {/* Charts & Splits Section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 mb-5">
        {/* Right Card: Recharts Line Chart (8 columns) */}
        <div className="lg:col-span-8 bg-slate-50/50 border border-slate-100 rounded-xl p-4 flex flex-col justify-between text-right h-[320px]">
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <h3 className="text-xs font-black uppercase tracking-wider text-slate-700 flex items-center gap-1">
                <TrendingUp className="w-3.5 h-3.5 text-slate-600" /> اتجاهات حركة المبيعات اليومية
              </h3>
              <span className="text-[9px] bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded-full font-bold font-sans">
                {isHourly ? 'تحليل حركة المبيعات بالساعة' : 'تحليل مبيعات يومي تراكمي'}
              </span>
            </div>
            <p className="text-[11px] text-slate-400 leading-normal mb-3">
              مخطط بياني تفاعلي يحلل حجم التحصيل الإجمالي وتلقي الإكراميات بمرور الوقت
            </p>
          </div>

          <div className="flex-1 w-full relative" dir="ltr">
            {chartData.length === 0 ? (
              <div className="flex items-center justify-center h-full text-xs text-slate-400">
                لا توجد معاملات مسجلة بعد لرسم اتجاهات المبيعات.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis 
                    dataKey="name" 
                    stroke="#94a3b8" 
                    fontSize={10} 
                    tickLine={false} 
                    axisLine={false}
                    dy={5}
                  />
                  <YAxis 
                    stroke="#94a3b8" 
                    fontSize={10} 
                    tickLine={false} 
                    axisLine={false}
                    dx={-5}
                  />
                  <Tooltip content={<CustomTooltip />} />
                  <Legend 
                    verticalAlign="top" 
                    height={28} 
                    iconType="circle"
                    iconSize={6}
                    wrapperStyle={{ fontSize: '10px', fontFamily: 'sans-serif' }}
                  />
                  <Line 
                    type="monotone" 
                    dataKey="المبيعات" 
                    name="إجمالي المبيعات" 
                    stroke="#0f172a" 
                    strokeWidth={2} 
                    activeDot={{ r: 5 }} 
                    dot={{ r: 2 }}
                  />
                  <Line 
                    type="monotone" 
                    dataKey="الإكراميات" 
                    name="الإكراميات المكتسبة" 
                    stroke="#f59e0b" 
                    strokeWidth={1.5} 
                    dot={{ r: 1.5 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Left Card: SVG Chart of Payment Splits (4 columns) */}
        <div className="lg:col-span-4 bg-slate-50/50 border border-slate-100 rounded-xl p-4 flex flex-col justify-between text-right h-[320px]">
          <div>
            <h3 className="text-xs font-black uppercase tracking-wider text-slate-700 flex items-center gap-1 mb-1.5">
              <BarChart3 className="w-3.5 h-3.5" /> طرق السداد والتحصيل
            </h3>
            <p className="text-[11px] text-slate-400 leading-normal">
              توزيع نسب مبيعات الصندوق بناءً على طريقة التحصيل
            </p>
          </div>

          <div className="my-auto space-y-4">
            {/* Card Split */}
            <div>
              <div className="flex items-center justify-between text-xs text-slate-600 mb-1">
                <span className="flex items-center gap-1 font-bold"><CreditCard className="w-3.5 h-3.5 text-slate-600" /> بطاقة بنكية</span>
                <span className="font-mono font-semibold">{formatPrice(paymentSplits.card, currency)}</span>
              </div>
              <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                <div 
                  className="h-full bg-slate-900 rounded-full transition-all duration-500"
                  style={{ width: `${totalSplitsValue > 0 ? (paymentSplits.card / totalSplitsValue) * 100 : 0}%` }}
                />
              </div>
            </div>

            {/* Mobile Split */}
            <div>
              <div className="flex items-center justify-between text-xs text-slate-600 mb-1">
                <span className="flex items-center gap-1 font-bold"><Landmark className="w-3.5 h-3.5 text-indigo-500" /> هاتف محمول</span>
                <span className="font-mono font-semibold">{formatPrice(paymentSplits.mobile, currency)}</span>
              </div>
              <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                <div 
                  className="h-full bg-indigo-600 rounded-full transition-all duration-500"
                  style={{ width: `${totalSplitsValue > 0 ? (paymentSplits.mobile / totalSplitsValue) * 100 : 0}%` }}
                />
              </div>
            </div>

            {/* Cash Split */}
            <div>
              <div className="flex items-center justify-between text-xs text-slate-600 mb-1">
                <span className="flex items-center gap-1 font-bold"><CircleDollarSign className="w-3.5 h-3.5 text-emerald-500" /> الدفع نقداً</span>
                <span className="font-mono font-semibold">{formatPrice(paymentSplits.cash, currency)}</span>
              </div>
              <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                <div 
                  className="h-full bg-emerald-600 rounded-full transition-all duration-500"
                  style={{ width: `${totalSplitsValue > 0 ? (paymentSplits.cash / totalSplitsValue) * 100 : 0}%` }}
                />
              </div>
            </div>
          </div>

          <div className="text-[10px] text-slate-400 italic">
            محسوبة على المعاملات النشطة حالياً
          </div>
        </div>
      </div>

      {/* Row 3: Transaction Ledger Table (Full 12-column width) */}
      <div className="bg-slate-50/50 border border-slate-100 rounded-xl p-4 flex flex-col flex-1 min-h-[260px]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
          <h3 className="text-xs font-black uppercase tracking-wider text-slate-700 flex items-center gap-1">
            <History className="w-3.5 h-3.5 font-bold" /> دفتر العمليات الحسابية التاريخي الشامل
          </h3>
          
          <div className="flex items-center gap-2">
            <button
              onClick={exportToCSV}
              disabled={transactions.length === 0}
              className={`inline-flex items-center gap-1 text-[10.5px] font-bold px-2.5 py-1.5 rounded-lg border transition ${
                transactions.length === 0
                  ? 'bg-slate-50 border-slate-200 text-slate-400 cursor-not-allowed'
                  : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border-emerald-200 cursor-pointer'
              }`}
              title="تصدير السجل المفلتر والكامل إلى CSV"
            >
              <Download className="w-3.5 h-3.5" /> تصدير CSV
            </button>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={txSearch}
                onChange={(e) => setTxSearch(e.target.value)}
                placeholder="البحث برقم الطاولة أو الوجبة..."
                className="text-xs pr-8 pl-3 py-1.5 w-full sm:w-52 border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-1 focus:ring-slate-900 transition"
              />
            </div>
          </div>
        </div>

        {/* Table list */}
        <div className="flex-1 overflow-y-auto max-h-[240px] border border-slate-200 rounded-lg bg-white">
          {filteredTx.length === 0 ? (
            <div className="text-center py-12 text-slate-400 text-xs font-medium">لا توجد أي سجلات معاملات سابقة تطابق البحث حالياً.</div>
          ) : (
            <table className="w-full text-right text-[11px] border-collapse">
              <thead>
                <tr className="bg-slate-50 text-slate-500 uppercase tracking-wider border-b border-slate-200 text-[10px] font-bold">
                  <th className="py-2.5 px-4">الطاولة</th>
                  <th className="py-2.5 px-4">الوقت / التاريخ</th>
                  <th className="py-2.5 px-4">ملخص الطلب بالتفصيل</th>
                  <th className="py-2.5 px-4">طريقة التحصيل</th>
                  <th className="py-2.5 px-4 text-left">المجموع النهائي</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredTx.map((tx) => (
                  <tr key={tx.id} className="hover:bg-slate-50/80 transition">
                    <td className="py-2.5 px-4 font-bold text-slate-950">طاولة {tx.tableNumber}</td>
                    <td className="py-2.5 px-4 text-slate-500 whitespace-nowrap">{tx.timestamp.split(' ')[1] || tx.timestamp}</td>
                    <td className="py-2.5 px-4 text-slate-600 truncate max-w-[280px]" title={tx.itemsSummary}>
                      {tx.itemsSummary}
                    </td>
                    <td className="py-2.5 px-4">
                      <span className="uppercase text-[9px] font-extrabold bg-slate-100 text-slate-700 px-2 py-0.5 rounded-md">
                        {tx.paymentMethod === 'card' ? 'بطاقة' : tx.paymentMethod === 'cash' ? 'نقدي' : 'هاتف'}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 text-left font-black text-slate-900 font-mono" dir="ltr">{formatPrice(tx.total, currency)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
