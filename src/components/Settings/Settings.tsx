import React, { useState, useEffect } from 'react';
import { Settings as SettingsIcon, Save, Trash2 } from 'lucide-react';
import { Settings as SettingsType, CostType } from '../../types';
import Button from '../ui/Button';
import Input from '../ui/Input';
import Select from '../ui/Select';
import { getSessionTypes, addOrUpdateSessionType, deleteSessionType, getCostTypes, addOrUpdateCostType, deleteCostType, getPaymentTypes, addOrUpdatePaymentType, deletePaymentType } from '../../utils/api';

const SETTINGS_ID = 1;

const Settings: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'session' | 'cost' | 'payment'>('session');
  const [settings, setSettings] = useState({
    ID: '',
    Name: '',
    basePrice: ''
  });
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');
  // state جدید برای لیست‌ها
  const [sessionTypes, setSessionTypes] = useState<any[]>([]);
  const [costTypes, setCostTypes] = useState<any[]>([]);
  const [costType, setCostType] = useState({ ID: '', name: '' });
  const [costTypeSuccess, setCostTypeSuccess] = useState('');
  const [costTypeError, setCostTypeError] = useState('');
  const [paymentTypes, setPaymentTypes] = useState<any[]>([]);
  const [paymentType, setPaymentType] = useState({ id: '', name: '' });
  const [paymentTypeSuccess, setPaymentTypeSuccess] = useState('');
  const [paymentTypeError, setPaymentTypeError] = useState('');

  useEffect(() => {
    fetchSessionTypes();
    fetchCostTypesList();
    fetchPaymentTypesList();
  }, []);

  const fetchSessionTypes = async () => {
    try {
      const data = await getSessionTypes();
      setSessionTypes(data);
    } catch {}
  };
  const fetchCostTypesList = async () => {
    try {
      const data = await getCostTypes();
      setCostTypes(data);
    } catch {}
  };

  const fetchPaymentTypesList = async () => {
    try {
      const data = await getPaymentTypes();
      // Show all payment types regardless of type field
      setPaymentTypes(Array.isArray(data) ? data.map((item: any) => ({ id: item.id, name: item.name })) : []);
    } catch {}
  };

  // گرفتن آخرین ID از API و مقداردهی اولیه
  const fetchLastIdAndLoad = async () => {
    setLoading(true);
    setError('');
    setSuccess('');
    try {
      // گرفتن همه تنظیمات برای پیدا کردن آخرین ID
      const response = await fetch('https://n8n.monises.com/webhook/Settings');
      if (!response.ok) throw new Error('هیچ جلسه ای ثبت نشده است');
      const data = await response.text();
      let lastId = 1;
      let parsed: any[] = [];
      try {
        parsed = JSON.parse(data);
        if (!Array.isArray(parsed)) parsed = [];
      } catch {
        parsed = [];
      }
      if (parsed.length > 0) {
        const ids = parsed.map((item: any) => Number(item.ID)).filter((id: number) => !isNaN(id));
        if (ids.length > 0) lastId = Math.max(...ids) + 1;
      }
      // اگر هیچ جلسه‌ای وجود نداشت، lastId باید 1 باشد
      setSettings((prev) => ({ ...prev, ID: String(lastId) }));
    } catch (err) {
      // اگر خطا به معنی نبودن جلسه است، ID را 1 بگذار
      setSettings((prev) => ({ ...prev, ID: '1' }));
      setError('هیچ جلسه ای ثبت نشده است');
    } finally {
      setLoading(false);
    }
  };

  // گرفتن لیست کل تنظیمات
  const fetchAllSettings = async () => {
    try {
      const response = await fetch('https://n8n.monises.com/webhook/Settings');
      if (!response.ok) throw new Error('هیچ جلسه ای ثبت نشده است');
      const data = await response.text();
      let parsed: any[] = [];
      try {
        parsed = JSON.parse(data);
        if (!Array.isArray(parsed)) parsed = [];
      } catch {
        parsed = [];
      }
      // setAllSettings(parsed); // This state is no longer used
      // Do not set error if empty, only if fetch fails
    } catch (err) {
      // Only show error if fetch fails (not for empty data)
      // setAllSettings([]); // This state is no longer used
      setError('هیچ جلسه ای ثبت نشده است');
    }
  };

  // بعد از ذخیره موفق، لیست را دوباره بخوان
  const handleSave = async () => {
    setLoading(true);
    setSuccess('');
    setError('');
    try {
      if (!settings.Name.trim()) {
        setError('عنوان تنظیمات (Name) الزامی است.');
        setLoading(false);
        return;
      }
      const formData = new FormData();
      formData.append('ID', settings.ID);
      formData.append('SessionType', settings.Name); // Name -> SessionType
      if (settings.basePrice) formData.append('SessionPrice', settings.basePrice); // basePrice -> SessionPrice
      const response = await fetch('https://n8n.monises.com/webhook/Settings', {
        method: 'POST',
        body: formData,
      });
      if (!response.ok) throw new Error('خطا در ذخیره تنظیمات');
      setSuccess('تنظیمات با موفقیت ذخیره شد.');
      setTimeout(() => setSuccess(''), 3000);
      fetchAllSettings(); // لیست را به‌روزرسانی کن
    } catch (err) {
      setError('خطا در ذخیره تنظیمات.');
    } finally {
      setLoading(false);
    }
  };

  // تابع حذف تنظیمات
  const handleDelete = async (id: number) => {
    if (!window.confirm('آیا از حذف این تنظیمات مطمئن هستید؟')) return;
    setLoading(true);
    try {
      const formData = new FormData();
      formData.append('ID', String(id));
      const response = await fetch('https://n8n.monises.com/webhook/Setting', {
        method: 'DELETE',
        body: formData,
      });
      if (!response.ok) throw new Error('خطا در حذف تنظیمات');
      fetchAllSettings();
    } catch (err) {
      setError('خطا در حذف تنظیمات.');
    } finally {
      setLoading(false);
    }
  };

  // گرفتن آخرین ID نوع هزینه
  const fetchLastCostTypeId = async () => {
    try {
      const response = await fetch('https://n8n.monises.com/webhook/Costs');
      if (!response.ok) throw new Error('خطا در دریافت لیست نوع هزینه‌ها');
      const data = await response.json();
      let lastId = 1;
      if (Array.isArray(data) && data.length > 0) {
        // برخی APIها CostName دارند، برخی name
        const ids = data.map((item: any) => Number(item.ID)).filter((id: number) => !isNaN(id));
        if (ids.length > 0) lastId = Math.max(...ids) + 1;
      }
      setCostType((prev) => ({ ...prev, ID: String(lastId) }));
    } catch {}
  };

  // گرفتن لیست نوع هزینه‌ها
  const fetchCostTypes = async () => {
    try {
      const response = await fetch('https://n8n.monises.com/webhook/Costs');
      if (!response.ok) throw new Error('خطا در دریافت لیست نوع هزینه‌ها');
      const data = await response.json();
      // نرمال‌سازی داده‌ها: CostName یا name
      const normalized = Array.isArray(data)
        ? data.map((item: any) => ({
            ID: item.ID,
            name: item.CostName || item.name || '',
          }))
        : [];
      // setAllCostTypes(normalized); // This state is no longer used
      fetchLastCostTypeId();
    } catch {}
  };

  // افزودن نوع هزینه جدید
  const handleSaveCostType = async () => {
    setCostTypeSuccess('');
    setCostTypeError('');
    if (!costType.name.trim()) {
      setCostTypeError('عنوان نوع هزینه الزامی است.');
      return;
    }
    try {
      await addOrUpdateCostType({
        name: costType.name,
        id: costType.ID || undefined,
      });
      setCostTypeSuccess('نوع هزینه با موفقیت ذخیره شد.');
      setTimeout(() => setCostTypeSuccess(''), 3000);
      setCostType({ ID: '', name: '' });
      fetchCostTypesList();
    } catch {
      setCostTypeError('خطا در ذخیره نوع هزینه.');
    }
  };

  // حذف نوع هزینه
  const handleDeleteCostType = async (id: string) => {
    if (!window.confirm('آیا از حذف این نوع هزینه مطمئن هستید؟')) return;
    try {
      await deleteCostType(id);
      fetchCostTypesList();
    } catch {
      setCostTypeError('خطا در حذف نوع هزینه.');
    }
  };

  // ذخیره نوع جلسه
  const handleSaveSessionType = async () => {
    setLoading(true);
    setSuccess('');
    setError('');
    try {
      if (!settings.Name.trim()) {
        setError('عنوان نوع جلسه الزامی است.');
        setLoading(false);
        return;
      }
      await addOrUpdateSessionType({
        name: settings.Name,
        default_price: settings.basePrice,
        id: settings.ID || undefined,
      });
      setSuccess('نوع جلسه با موفقیت ذخیره شد.');
      setTimeout(() => setSuccess(''), 3000);
      fetchSessionTypes();
    } catch (err) {
      setError('خطا در ذخیره نوع جلسه.');
    } finally {
      setLoading(false);
    }
  };
  // حذف نوع جلسه
  const handleDeleteSessionType = async (id: string) => {
    if (!window.confirm('آیا از حذف این نوع جلسه مطمئن هستید؟')) return;
    setLoading(true);
    try {
      await deleteSessionType(id);
      fetchSessionTypes();
    } catch (err) {
      setError('خطا در حذف نوع جلسه.');
    } finally {
      setLoading(false);
    }
  };

  const handleSavePaymentType = async () => {
    setPaymentTypeSuccess('');
    setPaymentTypeError('');
    if (!paymentType.name.trim()) {
      setPaymentTypeError('عنوان نوع پرداخت الزامی است.');
      return;
    }
    try {
      await addOrUpdatePaymentType({
        name: paymentType.name,
        id: paymentType.id || undefined,
      });
      setPaymentTypeSuccess('نوع پرداخت با موفقیت ذخیره شد.');
      setTimeout(() => setPaymentTypeSuccess(''), 3000);
      setPaymentType({ id: '', name: '' });
      fetchPaymentTypesList();
    } catch {
      setPaymentTypeError('خطا در ذخیره نوع پرداخت.');
    }
  };

  const handleDeletePaymentType = async (id: string) => {
    if (!window.confirm('آیا از حذف این نوع پرداخت مطمئن هستید؟')) return;
    try {
      await deletePaymentType(id);
      fetchPaymentTypesList();
    } catch {
      setPaymentTypeError('خطا در حذف نوع پرداخت.');
    }
  };

  const sessionTypeOptions = [
    { value: 'PrivateSession', label: 'جلسه خصوصی' },
    { value: 'PublicSession', label: 'جلسه عمومی' }
  ];

  return (
    <div className="space-y-6" dir="rtl">
      {/* Header */}
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-900">تنظیمات سیستم</h2>
        <div className="flex items-center space-x-2 space-x-reverse">
          <SettingsIcon className="w-6 h-6 text-gray-600" />
          <span className="text-sm text-gray-600">مدیریت تنظیمات کلینیک</span>
        </div>
      </div>
      {/* Tabs */}
      <div className="flex border-b mb-6">
        <button
          className={`px-4 py-2 -mb-px font-semibold border-b-2 transition-colors duration-200 focus:outline-none ${activeTab === 'session' ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-500'}`}
          onClick={() => setActiveTab('session')}
        >
          تنظیمات جلسات
        </button>
        <button
          className={`px-4 py-2 -mb-px font-semibold border-b-2 transition-colors duration-200 focus:outline-none ${activeTab === 'cost' ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-500'}`}
          onClick={() => setActiveTab('cost')}
        >
          انواع هزینه‌ها
        </button>
        <button
          className={`px-4 py-2 -mb-px font-semibold border-b-2 transition-colors duration-200 focus:outline-none ${activeTab === 'payment' ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-500'}`}
          onClick={() => setActiveTab('payment')}
        >
          انواع پرداخت
        </button>
      </div>
      {/* Tab Content */}
      {activeTab === 'session' && (
        <div className="bg-white rounded-lg shadow p-6">
          <div className="space-y-6">
            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-4">تنظیمات جلسات</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Input
                  label="عنوان نوع جلسه *"
                  value={settings.Name}
                  onChange={(e) => setSettings({ ...settings, Name: e.target.value })}
                  placeholder="مثال: جلسات حضوری"
                />
                <Input
                  label="هزینه پیش‌فرض (اختیاری)"
                  type="number"
                  value={settings.basePrice}
                  onChange={(e) => setSettings({ ...settings, basePrice: e.target.value })}
                  placeholder="مثال: 130000"
                />
              </div>
            </div>
            {success && <div className="bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded">{success}</div>}
            {error && <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">{error}</div>}
            <div className="flex justify-end pt-6 border-t">
              <Button onClick={handleSaveSessionType} disabled={loading} className="flex items-center space-x-2 space-x-reverse">
                <Save className="w-4 h-4" />
                <span>{loading ? 'در حال ذخیره...' : 'ذخیره نوع جلسه'}</span>
              </Button>
            </div>
          </div>
          {/* لیست انواع جلسات */}
          <div className="bg-white rounded-lg shadow p-6 mt-8">
            <h3 className="text-lg font-semibold mb-4">لیست انواع جلسات</h3>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase">شناسه</th>
                    <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase">عنوان</th>
                    <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase">هزینه پیش‌فرض</th>
                    <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase">حذف</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {sessionTypes.length === 0 ? (
                    <tr><td colSpan={4} className="text-center py-4 text-gray-400">هیچ نوع جلسه‌ای ثبت نشده است.</td></tr>
                  ) : (
                    sessionTypes.map((item) => (
                      <tr key={item.id}>
                        <td className="px-4 py-2 text-sm">{item.id}</td>
                        <td className="px-4 py-2 text-sm">{item.name}</td>
                        <td className="px-4 py-2 text-sm">{item.default_price || '-'}</td>
                        <td className="px-4 py-2 text-sm text-center">
                          <button onClick={() => handleDeleteSessionType(item.id)} className="text-red-600 hover:text-red-900 p-1" title="حذف">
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
        </div>
      )}
      {activeTab === 'cost' && (
        <div className="bg-white rounded-lg shadow p-6">
          <div className="space-y-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">انواع هزینه‌ها</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Input
                label="عنوان نوع هزینه *"
                value={costType.name}
                onChange={e => setCostType({ ...costType, name: e.target.value })}
                placeholder="مثال: هزینه‌های داخلی"
              />
              <div className="flex items-end">
                <Button onClick={handleSaveCostType} className="w-full">افزودن نوع هزینه</Button>
              </div>
            </div>
            {costTypeSuccess && <div className="bg-green-100 border border-green-400 text-green-700 px-4 py-2 rounded mt-2">{costTypeSuccess}</div>}
            {costTypeError && <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-2 rounded mt-2">{costTypeError}</div>}
            <div className="overflow-x-auto mt-6">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase">شناسه</th>
                    <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase">عنوان</th>
                    <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase">حذف</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {costTypes.length === 0 ? (
                    <tr><td colSpan={3} className="text-center py-4 text-gray-400">هیچ نوع هزینه‌ای ثبت نشده است.</td></tr>
                  ) : (
                    costTypes.map((item) => (
                      <tr key={item.id}>
                        <td className="px-4 py-2 text-sm">{item.id}</td>
                        <td className="px-4 py-2 text-sm">{item.name}</td>
                        <td className="px-4 py-2 text-sm text-center">
                          <button onClick={() => handleDeleteCostType(item.id)} className="text-red-600 hover:text-red-900 p-1" title="حذف">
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
        </div>
      )}
      {activeTab === 'payment' && (
        <div className="bg-white rounded-lg shadow p-6">
          <div className="space-y-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">انواع پرداخت</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Input
                label="عنوان نوع پرداخت *"
                value={paymentType.name}
                onChange={e => setPaymentType({ ...paymentType, name: e.target.value })}
                placeholder="مثال: کارتخوان"
              />
              <div className="flex items-end">
                <Button onClick={handleSavePaymentType} className="w-full">افزودن نوع پرداخت</Button>
              </div>
            </div>
            {paymentTypeSuccess && <div className="bg-green-100 border border-green-400 text-green-700 px-4 py-2 rounded mt-2">{paymentTypeSuccess}</div>}
            {paymentTypeError && <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-2 rounded mt-2">{paymentTypeError}</div>}
            <div className="overflow-x-auto mt-6">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase">شناسه</th>
                    <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase">عنوان</th>
                    <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase">حذف</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {paymentTypes.length === 0 ? (
                    <tr><td colSpan={3} className="text-center py-4 text-gray-400">هیچ نوع پرداختی ثبت نشده است.</td></tr>
                  ) : (
                    paymentTypes.map((item) => (
                      <tr key={item.id}>
                        <td className="px-4 py-2 text-sm">{item.id}</td>
                        <td className="px-4 py-2 text-sm">{item.name}</td>
                        <td className="px-4 py-2 text-sm text-center">
                          <button onClick={() => handleDeletePaymentType(item.id)} className="text-red-600 hover:text-red-900 p-1" title="حذف">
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
        </div>
      )}
    </div>
  );
};
export default Settings;