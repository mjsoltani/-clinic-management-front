import React, { useState, useEffect } from 'react';
import { Search, TrendingUp, Users, Calendar, DollarSign, Plus } from 'lucide-react';
import { getPayments } from '../../utils/api';
import Input from '../ui/Input';
import PaymentForm from './PaymentForm';

interface Payment {
  id: string;
  patient_id: string;
  patient_name: string;
  payment_type_id: string;
  payment_type_name: string;
  amount: number;
  payment_date: string;
  description: string;
}

const PaymentList: React.FC = () => {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);

  useEffect(() => {
    loadPayments();
  }, []);

  const loadPayments = async () => {
    try {
      setLoading(true);
      const data = await getPayments();
      console.log('PaymentList: received payments:', data);
      console.log('PaymentList: data type:', typeof data);
      console.log('PaymentList: is array:', Array.isArray(data));
      let paymentsArray = Array.isArray(data) ? data : [data];
      console.log('PaymentList: paymentsArray:', paymentsArray);
      const mappedPayments = paymentsArray.map((item: any) => {
        console.log('PaymentList: mapping item:', item);
        return {
          id: String(item.id),
          patient_id: String(item.patient_id || item.CustomerNO || ''),
          patient_name: String(item.patient_name || item.customer_name || ''),
          payment_type_id: String(item.payment_type_id || item.service_type_id || ''),
          payment_type_name: String(item.payment_type_name || item.service_type_name || ''),
          amount: Number(item.amount || item.Price || 0),
          payment_date: String(item.payment_date || item.Date || ''),
          description: String(item.description || item.Description || ''),
        };
      });
      setPayments(mappedPayments);
    } catch (error) {
      console.error('Error loading payments:', error);
      setPayments([]);
    } finally {
      setLoading(false);
    }
  };

  const handleAdd = () => {
    setEditId(null);
    setShowForm(true);
  };

  const handleEdit = (id: string) => {
    setEditId(id);
    setShowForm(true);
  };

  const handleFormSuccess = () => {
    setShowForm(false);
    setEditId(null);
    loadPayments();
  };

  const handleFormCancel = () => {
    setShowForm(false);
    setEditId(null);
  };

  const filteredPayments = payments.filter(payment =>
    payment.patient_name.includes(searchTerm) ||
    payment.patient_id.includes(searchTerm) ||
    payment.payment_type_name.includes(searchTerm) ||
    payment.description.includes(searchTerm)
  );

  const totalAmount = filteredPayments.reduce((sum, payment) => sum + payment.amount, 0);
  const averageAmount = filteredPayments.length > 0 ? totalAmount / filteredPayments.length : 0;
  const uniqueCustomers = new Set(filteredPayments.map(p => p.patient_id)).size;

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
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-900">گزارش پرداخت‌ها</h2>
        <button
          className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
          onClick={handleAdd}
        >
          <Plus className="w-5 h-5" />
          افزودن پرداخت جدید
        </button>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-gradient-to-r from-green-50 to-green-100 rounded-lg p-6 border border-green-200">
          <div className="flex items-center">
            <div className="p-2 bg-green-500 rounded-lg">
              <DollarSign className="w-6 h-6 text-white" />
            </div>
            <div className="mr-4">
              <p className="text-sm text-gray-600">مجموع پرداخت‌ها</p>
              <p className="text-2xl font-bold text-green-600">{totalAmount.toLocaleString('fa-IR')}</p>
            </div>
          </div>
        </div>
        <div className="bg-gradient-to-r from-blue-50 to-blue-100 rounded-lg p-6 border border-blue-200">
          <div className="flex items-center">
            <div className="p-2 bg-blue-500 rounded-lg">
              <Calendar className="w-6 h-6 text-white" />
            </div>
            <div className="mr-4">
              <p className="text-sm text-gray-600">تعداد پرداخت‌ها</p>
              <p className="text-2xl font-bold text-blue-600">{filteredPayments.length}</p>
            </div>
          </div>
        </div>
        <div className="bg-gradient-to-r from-purple-50 to-purple-100 rounded-lg p-6 border border-purple-200">
          <div className="flex items-center">
            <div className="p-2 bg-purple-500 rounded-lg">
              <TrendingUp className="w-6 h-6 text-white" />
            </div>
            <div className="mr-4">
              <p className="text-sm text-gray-600">میانگین پرداخت</p>
              <p className="text-2xl font-bold text-purple-600">{averageAmount.toLocaleString('fa-IR')}</p>
            </div>
          </div>
        </div>
        <div className="bg-gradient-to-r from-orange-50 to-orange-100 rounded-lg p-6 border border-orange-200">
          <div className="flex items-center">
            <div className="p-2 bg-orange-500 rounded-lg">
              <Users className="w-6 h-6 text-white" />
            </div>
            <div className="mr-4">
              <p className="text-sm text-gray-600">تعداد بیماران</p>
              <p className="text-2xl font-bold text-orange-600">{uniqueCustomers}</p>
            </div>
          </div>
        </div>
      </div>
      <div className="relative max-w-md">
        <Input
          type="text"
          placeholder="جستجو بر اساس نام بیمار، شماره، نوع پرداخت یا توضیحات..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="pr-10"
        />
        <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
      </div>
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">نام بیمار</th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">نوع پرداخت</th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">تاریخ پرداخت</th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">مبلغ (تومان)</th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">توضیحات</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {filteredPayments.map((payment) => (
              <tr key={payment.id} className="hover:bg-gray-50 cursor-pointer" onClick={() => handleEdit(payment.id)}>
                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{payment.patient_name}</td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{payment.payment_type_name}</td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{payment.payment_date}</td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-green-700 font-bold">{payment.amount.toLocaleString('fa-IR')}</td>
                <td className="px-6 py-4 text-sm text-gray-900 max-w-xs truncate">{payment.description || '-'}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {filteredPayments.length === 0 && (
          <div className="text-center py-12">
            <p className="text-gray-500 mb-4">
              {payments.length === 0 
                ? 'هیچ پرداختی یافت نشد.' 
                : 'هیچ پرداختی با فیلترهای اعمال شده یافت نشد.'
              }
            </p>
          </div>
        )}
      </div>
      {/* Modal for PaymentForm */}
      {showForm && (
        <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-lg p-0 w-full max-w-xl mx-4 max-h-[90vh] overflow-y-auto">
            <PaymentForm
              paymentId={editId}
              onSuccess={handleFormSuccess}
              onCancel={handleFormCancel}
            />
          </div>
        </div>
      )}
    </div>
  );
};

export default PaymentList;