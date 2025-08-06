import React, { useEffect, useState } from 'react';
import { Trash2, Plus } from 'lucide-react';
import { getAllCosts, addCost, updateCost, getCostById, deleteActualCost, getCostTypes } from '../../utils/api';
import { Cost, CostType } from '../../types';
import { gregorianToJalali, getTodayJalali, formatCurrency, formatInputAmount } from '../../utils/dateUtils';
import Input from '../ui/Input';
import Select from '../ui/Select';

const CostsList: React.FC = () => {
  const [costs, setCosts] = useState<Cost[]>([]);
  const [costTypes, setCostTypes] = useState<CostType[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);
  const [form, setForm] = useState({
    CostDate: getTodayJalali(),
    CostType: '',
    Price: '',
    Description: '',
    Attachment: null as File | null,
  });
  const [formError, setFormError] = useState('');
  const [formLoading, setFormLoading] = useState(false);

  useEffect(() => {
    fetchAllCostTypes();
    fetchAllCosts();
  }, []);

  const fetchAllCosts = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await getAllCosts();
      setCosts(Array.isArray(data) ? data : []);
    } catch (err) {
      setError('خطا در دریافت لیست هزینه‌ها');
      setCosts([]);
    } finally {
      setLoading(false);
    }
  };
  const fetchAllCostTypes = async () => {
    try {
      const data = await getCostTypes();
      setCostTypes(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error('CostsList: error fetching cost types:', error);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('آیا از حذف این هزینه مطمئن هستید؟')) return;
    try {
      await deleteActualCost(id);
      fetchAllCosts();
    } catch {
      setError('خطا در حذف هزینه.');
    }
  };
  const handleAddCost = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (!form.CostType || !form.Price) {
      setFormError('نوع هزینه و مبلغ الزامی است.');
      return;
    }
    setFormLoading(true);
    try {
      await addCost({
        service_type_id: Number(form.CostType),
        amount: Number(form.Price.replace(/,/g, '')),
        description: form.Description,
        file: form.Attachment,
      });
      setShowAddForm(false);
      setForm({ CostDate: getTodayJalali(), CostType: '', Price: '', Description: '', Attachment: null });
      fetchAllCosts();
    } catch {
      setFormError('خطا در ثبت هزینه.');
    } finally {
      setFormLoading(false);
    }
  };
  const getCostTypeName = (id: string | number) => {
    const found = costTypes.find((t) => String(t.ID || t.id) === String(id));
    return found ? (found.name || found.Name || found.CostName || '-') : '-';
  };
  // نمایش تاریخ شمسی
  const toJalali = (gregorian: string) => {
    try {
      const [date, time] = gregorian.split(' ');
      const [gy, gm, gd] = date.split('-').map(Number);
      const jalali = gregorianToJalali(new Date(`${gy}-${gm}-${gd}`));
      return `${jalali}${time ? ' ' + time : ''}`;
    } catch {
      return gregorian;
    }
  };

  // Costs sorted by date descending (newest first)
  const sortedCosts = [...costs].sort((a, b) => {
    // Try to compare as Jalali date string (YYYY/MM/DD)
    if (a.cost_date && b.cost_date) {
      return b.cost_date.localeCompare(a.cost_date, 'fa');
    }
    return 0;
  });

  return (
    <div className="space-y-6" dir="rtl">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-gray-900">مدیریت هزینه‌ها</h2>
        <button
          className="flex items-center bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700"
          onClick={() => setShowAddForm(true)}
        >
          <Plus className="w-4 h-4 ml-2" />
          افزودن هزینه جدید
        </button>
      </div>
      {/* Add Cost Modal */}
      {showAddForm && (
        <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold">افزودن هزینه جدید</h3>
              <button onClick={() => setShowAddForm(false)} className="text-gray-500 hover:text-gray-700">✕</button>
            </div>
            <form onSubmit={handleAddCost} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">تاریخ هزینه *</label>
                <Input
                  type="text"
                  value={form.CostDate}
                  onChange={e => setForm(f => ({ ...f, CostDate: e.target.value }))}
                  placeholder="مثال: 1404/05/01"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">نوع هزینه *</label>
                <select
                  value={form.CostType}
                  onChange={e => setForm(f => ({ ...f, CostType: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                >
                  <option value="">انتخاب کنید...</option>
                  {costTypes.map((t) => (
                    <option key={t.ID || t.id} value={t.ID || t.id}>
                      {t.name || t.Name || t.CostName || 'نامشخص'}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">مبلغ (تومان) *</label>
                <Input
                  type="text"
                  value={form.Price}
                  onChange={e => {
                    // Add thousand separator
                    let val = e.target.value.replace(/,/g, '');
                    if (!/^[0-9]*$/.test(val)) return;
                    setForm(f => ({ ...f, Price: val.replace(/\B(?=(\d{3})+(?!\d))/g, ",") }));
                  }}
                  placeholder="مثال: 1300000"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">توضیحات</label>
                <textarea
                  value={form.Description}
                  onChange={e => setForm(f => ({ ...f, Description: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  rows={2}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">فایل ضمیمه</label>
                <input
                  type="file"
                  onChange={e => setForm(f => ({ ...f, Attachment: e.target.files && e.target.files[0] ? e.target.files[0] : null }))}
                  className="w-full"
                />
              </div>
              {formError && <div className="bg-red-100 text-red-700 p-2 rounded">{formError}</div>}
              <div className="flex justify-end space-x-2 space-x-reverse mt-4">
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="bg-gray-500 text-white px-4 py-2 rounded hover:bg-gray-600"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700"
                  disabled={formLoading}
                >
                  {formLoading ? 'در حال ثبت...' : 'افزودن هزینه'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      <div className="bg-white rounded-lg shadow overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase">شناسه</th>
              <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase">تاریخ</th>
              <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase">نوع هزینه</th>
              <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase">مبلغ (تومان)</th>
              <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase">توضیحات</th>
              <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase">فایل</th>
              <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase">حذف</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {sortedCosts.length === 0 ? (
              <tr><td colSpan={7} className="text-center py-6 text-gray-400">هیچ هزینه‌ای ثبت نشده است.</td></tr>
            ) : (
              sortedCosts.map((cost) => (
                <tr key={cost.id} className="hover:bg-gray-50">
                  <td className="px-4 py-2 text-sm">{cost.id}</td>
                  <td className="px-4 py-2 text-sm">{toJalali(cost.cost_date)}</td>
                  <td className="px-4 py-2 text-sm">{getCostTypeName(cost.service_type_id)}</td>
                  <td className="px-4 py-2 text-sm font-semibold text-blue-700">{cost.amount.toLocaleString('fa-IR')}</td>
                  <td className="px-4 py-2 text-sm">{cost.description || '-'}</td>
                  <td className="px-4 py-2 text-sm">
                    {cost.file_path ? (
                      <a href={cost.file_path} target="_blank" rel="noopener noreferrer" className="text-blue-600 underline">دانلود</a>
                    ) : '-'}
                  </td>
                  <td className="px-4 py-2 text-center">
                    <button onClick={() => handleDelete(cost.id)} className="text-red-600 hover:text-red-900 p-1" title="حذف">
                      <Trash2 className="w-5 h-5" />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default CostsList; 