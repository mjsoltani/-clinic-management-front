import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Edit, Trash2, Plus, Search, CreditCard } from 'lucide-react';
import { Customer } from '../../types';
import { calculateAge } from '../../utils/dateUtils';
import Button from '../ui/Button';
import Input from '../ui/Input';
import { getAllCustomers, deleteCustomer, getAllSessions, getSessionsByPatientId, testAPI } from '../../utils/api';
import Modal from '../ui/Modal';
import PaymentList from '../Payments/PaymentList';
import { timestampToJalaliDateTime } from '../../utils/dateUtils';

interface CustomerListProps {
  onAddCustomer: () => void;
  onEditCustomer: (customer: Customer) => void;
  refresh?: number;
  onGoToSessionsTab?: (customerId?: string) => void; // اضافه شد customerId
}

interface SessionDetail {
  id: string;
  sessionNumber: string;
  sessionDate: string;
  sessionTime: string;
  sessionType: string;
  sessionPrice: number;
  description: string;
  settingName?: string;
}

// Cache for session settings
const sessionSettingsCache = new Map<string, any[]>();

const CustomerList: React.FC<CustomerListProps> = ({ onAddCustomer, onEditCustomer, refresh, onGoToSessionsTab }) => {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [showPaymentsModal, setShowPaymentsModal] = useState(false);
  const [showSessionsModal, setShowSessionsModal] = useState(false);
  const [selectedCustomerSessions, setSelectedCustomerSessions] = useState<SessionDetail[]>([]);
  const [loadingSessions, setLoadingSessions] = useState(false);
  const [sessionSettings, setSessionSettings] = useState<Array<{ID: number, SessionType: string, SessionPrice: string}>>([]);
  const [error, setError] = useState('');
  const [deleteLoading, setDeleteLoading] = useState<string | null>(null);

  // Debounce search term
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchTerm(searchTerm);
    }, 300);

    return () => clearTimeout(timer);
  }, [searchTerm]);

  // تابع برای دریافت جزئیات جلسات یک بیمار
  const fetchCustomerSessions = useCallback(async (fileNumber: string) => {
    setLoadingSessions(true);
    try {
      // Try the patient-specific API first
      let sessions;
      try {
        sessions = await getSessionsByPatientId(fileNumber);
        
        // Handle different response formats
        if (sessions && typeof sessions === 'object' && !Array.isArray(sessions)) {
          // If response is an object, it might be wrapped
          sessions = sessions.data || sessions.sessions || sessions.results || [sessions];
        }
        
        if (!Array.isArray(sessions)) {
          throw new Error('Invalid response format');
        }
      } catch (error) {
        // Fallback to getAllSessions if the patient-specific API doesn't work
        const allSessions = await getAllSessions();
        
        // Filter sessions for this patient
        sessions = Array.isArray(allSessions) ? allSessions.filter((s: any) => {
          // Check multiple possible field names for patient ID
          const possiblePatientIdFields = [
            'user_id',
            'patient_id',
            'customer_id',
            'شماره پرونده مشتری',
            'شماره بیمار',
            'customer_no',
            'patient_no',
            'UserID',
            'UserNO'
          ];
          
          for (const field of possiblePatientIdFields) {
            if (s[field] !== undefined) {
              const match = String(s[field]) === String(fileNumber);
              if (match) {
                return true;
              }
            }
          }
          
          return false;
        }) : [];
      }
      
      if (Array.isArray(sessions) && sessions.length > 0) {
        const detailedSessions: SessionDetail[] = sessions.map((session: any, index: number) => {
          const sessionTimeRaw = session["SessionTime"] || session["sessionTime"] || session["ساعت جلسه "] || session["start_time"] || undefined;
          const sessionTime = sessionTimeRaw ? Number(sessionTimeRaw) : undefined;
          
          let jalaliDateTime = { date: '-', time: '-' };
          if (sessionTime && !isNaN(sessionTime)) {
            jalaliDateTime = timestampToJalaliDateTime(sessionTime);
          }

          // پیدا کردن نام نوع جلسه از تنظیمات
          const settingId = session["نوع جلسه "] || session["SettingID"] || session["settingID"] || session["session_type_id"] || '';
          const setting = sessionSettings.find(s => String(s.ID) === String(settingId));
          const settingName = setting ? setting.SessionType : '';

          return {
            id: session.row_number || session.id || `session-${index}`,
            sessionNumber: String(session["شماره جلسه "] || session.id || ''),
            sessionDate: jalaliDateTime.date,
            sessionTime: jalaliDateTime.time,
            sessionType: settingName || session["نوع جلسه "] || session["session_type_name"] || 'نامشخص',
            sessionPrice: Number(session["هزینه جلسه "] || session["cost"] || 0),
            description: String(session["توضیحات "] || session["description"] || ''),
            settingName: settingName
          };
        });
        setSelectedCustomerSessions(detailedSessions);
      } else {
        setSelectedCustomerSessions([]);
      }
    } catch (error) {
      console.error('Error fetching customer sessions:', error);
      setSelectedCustomerSessions([]);
    } finally {
      setLoadingSessions(false);
    }
  }, [sessionSettings]);

  // تابع برای باز کردن Modal جلسات
  const handleShowSessions = useCallback(async (customer: Customer) => {
    setSelectedCustomer(customer);
    setShowSessionsModal(true);
    await fetchCustomerSessions(customer.fileNumber);
  }, [fetchCustomerSessions]);

  // دریافت تنظیمات جلسات با کش
  const fetchSessionSettings = useCallback(async () => {
    const cacheKey = 'sessionSettings';
    if (sessionSettingsCache.has(cacheKey)) {
      setSessionSettings(sessionSettingsCache.get(cacheKey)!);
      return;
    }

    try {
      const response = await fetch('https://n8n.monises.com/webhook/Settings');
      if (!response.ok) throw new Error('خطا در دریافت لیست تنظیمات جلسات');
      const data = await response.json();
      const settings = Array.isArray(data) ? data : [];
      
      // ذخیره در کش
      sessionSettingsCache.set(cacheKey, settings);
      setSessionSettings(settings);
    } catch (err) {
      console.error('Error fetching session settings:', err);
      setSessionSettings([]);
    }
  }, []);

  // دریافت لیست بیماران
  const fetchCustomers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await getAllCustomers();
      console.log('CustomerList: received customers:', data);
      // Map API response to expected structure (MySQL format)
      const mapped = data.map((item: any, index: number) => {
        let birthDate = String(item.birth_date ?? '');
        // Validate Persian date format (YYYY/MM/DD)
        if (!/^\d{4}\/\d{2}\/\d{2}$/.test(birthDate)) {
          birthDate = '';
        }
        let age = Number(item.age ?? '');
        if (isNaN(age) && /^\d{4}\/\d{2}\/\d{2}$/.test(birthDate)) {
          // If age is not valid, but birthDate is valid, calculate age
          age = calculateAge(birthDate);
        }
        // نمایش جنسیت
        let gender = 'نامشخص';
        if (item.gender === 'Male' || item.gender === 'مرد') {
          gender = 'مرد';
        } else if (item.gender === 'Female' || item.gender === 'زن') {
          gender = 'زن';
        }
        return {
          id: String(item.id ?? `customer-${index}`),
          fileNumber: String(item.id ?? ''),
          fullName: (item.name ?? '').trim(),
          gender,
          maritalStatus: item.marital_status === 'متاهل' ? 'متاهل' : 'مجرد',
          birthDate,
          age,
          description: item.description ?? '',
          phoneNumber: item.phone_number ?? '',
          province: item.province ?? '',
          city: item.city ?? '',
          address: item.address ?? '',
          national_code: item.national_code ?? '',
          sessionCount: Number(item.session_count ?? 0), // تعداد جلسات
          account_balance: typeof item.account_balance === 'number' ? item.account_balance : Number(item.account_balance ?? 0),
        };
      });
      setCustomers(mapped);
    } catch (error) {
      console.error('Error fetching customers:', error);
      setError('خطا در دریافت لیست بیماران');
      setCustomers([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCustomers();
    fetchSessionSettings();
  }, [fetchCustomers, fetchSessionSettings]);

  // Refresh when refresh prop changes
  useEffect(() => {
    if (refresh) {
      fetchCustomers();
    }
  }, [refresh, fetchCustomers]);

  const handleDeleteCustomer = useCallback(async (fileNumber: string) => {
    if (!window.confirm('آیا از حذف این بیمار اطمینان دارید؟')) {
      return;
    }

    setDeleteLoading(fileNumber);
    try {
      await deleteCustomer(Number(fileNumber));
      // Remove from local state immediately
      setCustomers((prev) => prev.filter((customer) => customer.fileNumber !== fileNumber));
      // Show success message
      alert('بیمار با موفقیت حذف شد.');
    } catch (error) {
      console.error('Error deleting customer:', error);
      alert('خطا در حذف بیمار. لطفاً دوباره تلاش کنید.');
    } finally {
      setDeleteLoading(null);
    }
  }, []);

  // فیلتر کردن بیماران با استفاده از debounced search term
  const filteredCustomers = useMemo(() => {
    return customers.filter(customer =>
      (customer.fullName && customer.fullName.includes(debouncedSearchTerm)) ||
      (customer.fileNumber && customer.fileNumber.includes(debouncedSearchTerm)) ||
      (typeof customer.phoneNumber === 'string' && customer.phoneNumber.includes(debouncedSearchTerm))
  );
  }, [customers, debouncedSearchTerm]);

  // Sort by fileNumber descending (convert to number for correct sort)
  const sortedCustomers = useMemo(() => {
    return [...filteredCustomers].sort((a, b) => Number(b.fileNumber) - Number(a.fileNumber));
  }, [filteredCustomers]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">در حال بارگذاری...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6" dir="rtl">
      {/* Header */}
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-900">مدیریت بیماران</h2>
        <div className="flex space-x-2 space-x-reverse">
          <Button 
            onClick={async () => {
              const result = await testAPI();
              console.log('API Test Result:', result);
              alert(`API Test: ${result.success ? 'Success' : 'Failed'}\n${result.error || JSON.stringify(result.data)}`);
            }}
            variant="secondary"
            className="text-xs"
          >
            تست API
          </Button>
          <Button onClick={onAddCustomer} className="flex items-center space-x-2 space-x-reverse">
            <Plus className="w-4 h-4" />
            <span>افزودن بیمار جدید</span>
          </Button>
        </div>
      </div>

      {/* Error Display */}
      {error && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
          {error}
        </div>
      )}

      {/* Search */}
      <div className="relative max-w-md">
        <Input
          type="text"
          placeholder="جستجو بر اساس نام یا شماره پرونده..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="pr-10"
        />
        <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
      </div>

      {/* Table */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                شماره پرونده
              </th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                نام
              </th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                شماره تماس
              </th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                جنسیت
              </th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                سن
              </th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                استان
              </th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                شهر
              </th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                آدرس
              </th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                تعداد جلسات
              </th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                مانده حساب (تومان)
              </th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                عملیات
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {sortedCustomers.map((customer) => (
              <tr key={customer.id} className="hover:bg-gray-50">
                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                  {customer.fileNumber}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                  {customer.fullName}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                  {customer.phoneNumber || '-'}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                  <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                    customer.gender === 'مرد' 
                      ? 'bg-blue-100 text-blue-800' 
                      : 'bg-pink-100 text-pink-800'
                  }`}>
                    {customer.gender}
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                  {customer.age} سال
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                  {customer.province || '-'}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                  {customer.city || '-'}
                </td>
                <td className="px-6 py-4 text-sm text-gray-900 max-w-xs truncate">
                  {customer.address || '-'}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                  <button
                    onClick={() => handleShowSessions(customer)}
                    className="font-medium text-blue-600 hover:text-blue-800 cursor-pointer underline"
                    title="مشاهده جزئیات جلسات"
                  >
                    {customer.sessionCount || 0} جلسه
                  </button>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm font-bold">
                  <span className={(customer.account_balance || 0) < 0 ? 'text-green-600' : (customer.account_balance || 0) > 0 ? 'text-red-600' : 'text-gray-700'}>
                    {(customer.account_balance || 0).toLocaleString('fa-IR')} تومان
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                  <div className="flex space-x-2 space-x-reverse">
                    <button
                      onClick={() => onEditCustomer(customer)}
                      className="text-blue-600 hover:text-blue-900 p-1 rounded"
                      title="ویرایش"
                      disabled={deleteLoading === customer.fileNumber}
                    >
                      <Edit className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDeleteCustomer(customer.fileNumber)}
                      className="text-red-600 hover:text-red-900 p-1 rounded disabled:opacity-50"
                      title="حذف"
                      disabled={deleteLoading === customer.fileNumber}
                    >
                      {deleteLoading === customer.fileNumber ? (
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-red-600"></div>
                      ) : (
                        <Trash2 className="w-4 h-4" />
                      )}
                    </button>
                    <button
                      onClick={() => {
                        if (typeof onGoToSessionsTab === 'function') {
                          onGoToSessionsTab(customer.fileNumber);
                        }
                      }}
                      className="text-green-600 hover:text-green-900 p-1 rounded"
                      title="افزودن جلسه جدید"
                      disabled={deleteLoading === customer.fileNumber}
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        
        {filteredCustomers.length === 0 && (
          <div className="text-center py-12">
            <p className="text-gray-500">هیچ بیماری یافت نشد</p>
          </div>
        )}
      </div>

      {/* Modal for payments only */}
      <Modal
        isOpen={showPaymentsModal}
        onClose={() => setShowPaymentsModal(false)}
        title={`پرداختی‌های ${selectedCustomer?.fullName || ''}`}
        size="xl"
      >
        {selectedCustomer && (
          <div className="p-4">
            <p className="text-gray-600 text-center">این بخش در حال توسعه است.</p>
          </div>
        )}
      </Modal>

      {/* Modal for detailed sessions */}
      <Modal
        isOpen={showSessionsModal}
        onClose={() => setShowSessionsModal(false)}
        title={`جلسات ${selectedCustomer?.fullName || ''}`}
        size="xl"
      >
        {selectedCustomer && (
          <div className="space-y-4">
            {/* خلاصه کلی */}
            {!loadingSessions && selectedCustomerSessions.length > 0 && (
              <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                <h4 className="font-semibold text-blue-800 mb-2">خلاصه جلسات:</h4>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                  <div>
                    <span className="text-gray-600">تعداد کل جلسات:</span>
                    <span className="font-bold text-blue-600 mr-2"> {selectedCustomerSessions.length}</span>
                  </div>
                  <div>
                    <span className="text-gray-600">مجموع هزینه‌ها:</span>
                    <span className="font-bold text-green-600 mr-2">
                      {selectedCustomerSessions.reduce((sum, session) => sum + session.sessionPrice, 0).toLocaleString('fa-IR')} تومان
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-600">میانگین هزینه:</span>
                    <span className="font-bold text-orange-600 mr-2">
                      {Math.round(selectedCustomerSessions.reduce((sum, session) => sum + session.sessionPrice, 0) / selectedCustomerSessions.length).toLocaleString('fa-IR')} تومان
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-600">آخرین جلسه:</span>
                    <span className="font-bold text-purple-600 mr-2">
                      {selectedCustomerSessions[selectedCustomerSessions.length - 1]?.sessionDate || '-'}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* جدول جلسات */}
            <div className="overflow-y-auto max-h-96">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      شماره جلسه
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      تاریخ
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      ساعت
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      نوع جلسه
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      هزینه (تومان)
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      توضیحات
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {loadingSessions ? (
                    <tr>
                      <td colSpan={6} className="px-6 py-4 text-center text-gray-500">در حال بارگذاری جلسات...</td>
                    </tr>
                  ) : selectedCustomerSessions.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-6 py-4 text-center text-gray-500">هیچ جلسه‌ای برای این بیمار یافت نشد.</td>
                    </tr>
                  ) : (
                    selectedCustomerSessions.map((session) => (
                      <tr key={session.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {session.sessionNumber}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {session.sessionDate}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {session.sessionTime}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {session.sessionType}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {session.sessionPrice.toLocaleString('fa-IR')} تومان
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-900 max-w-xs truncate">
                          {session.description || '-'}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default CustomerList;