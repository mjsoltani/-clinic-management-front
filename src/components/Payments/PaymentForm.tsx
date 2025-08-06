import React, { useState, useEffect } from 'react';
import { getAllCustomers, getPaymentTypes, createPayment, updatePayment, deletePayment, getPaymentById } from '../../utils/api';
import Input from '../ui/Input';
import Select from '../ui/Select';
import DatePicker from '../ui/DatePicker';
import { getTodayJalali } from '../../utils/dateUtils';

interface PaymentFormProps {
  paymentId?: string | null;
  onSuccess: () => void;
  onCancel: () => void;
}

const PaymentForm: React.FC<PaymentFormProps> = ({ paymentId, onSuccess, onCancel }) => {
  const [customers, setCustomers] = useState<{ value: string; label: string }[]>([]);
  const [paymentTypes, setPaymentTypes] = useState<{ value: string; label: string }[]>([]);
  const [form, setForm] = useState({
    patient_id: '',
    payment_type_id: '',
    amount: '',
    payment_date: getTodayJalali(),
    description: '',
    file_path: '',
  });
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [deleteLoading, setDeleteLoading] = useState(false);

  // Load customers and payment types
  useEffect(() => {
    getAllCustomers().then(data => {
      console.log('PaymentForm: getAllCustomers data:', data);
      setCustomers(Array.isArray(data) ? data.map((c: any) => ({ value: String(c.id), label: c.name })) : []);
    });
    getPaymentTypes().then(data => {
      console.log('PaymentForm: received payment types:', data);
      // Map all payment types regardless of type field
      setPaymentTypes(Array.isArray(data) ? data.map((t: any) => ({ value: String(t.id), label: t.name })) : []);
    });
  }, []);

  // Load payment for edit
  useEffect(() => {
    if (paymentId) {
      setLoading(true);
      getPaymentById(paymentId)
        .then((data: any) => {
          const item = Array.isArray(data) ? data[0] : data;
          setForm({
            patient_id: String(item.patient_id || ''),
            payment_type_id: String(item.payment_type_id || ''),
            amount: String(item.amount || ''),
            payment_date: String(item.payment_date || ''),
            description: String(item.description || ''),
            file_path: String(item.file_path || ''),
          });
        })
        .catch(() => setError('خطا در دریافت اطلاعات پرداخت'))
        .finally(() => setLoading(false));
    }
  }, [paymentId]);

  const validate = () => {
    if (!form.patient_id) return 'انتخاب بیمار الزامی است';
    if (!form.payment_type_id) return 'انتخاب نوع پرداخت الزامی است';
    if (!form.amount || isNaN(Number(form.amount)) || Number(form.amount) <= 0) return 'مبلغ معتبر وارد کنید';
    if (!form.payment_date) return 'تاریخ پرداخت الزامی است';
    return '';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    const err = validate();
    if (err) return setError(err);
    setLoading(true);
    try {
      if (paymentId) {
        await updatePayment({
          id: paymentId,
          patient_id: form.patient_id,
          payment_type_id: form.payment_type_id,
          amount: form.amount,
          payment_date: form.payment_date,
          description: form.description,
          file_path: form.file_path,
        });
        setSuccess('پرداخت با موفقیت ویرایش شد.');
      } else {
        await createPayment({
          patient_id: form.patient_id,
          payment_type_id: form.payment_type_id,
          amount: form.amount,
          payment_date: form.payment_date,
          description: form.description,
          file_path: form.file_path,
        });
        setSuccess('پرداخت با موفقیت ثبت شد.');
        setForm({ patient_id: '', payment_type_id: '', amount: '', payment_date: getTodayJalali(), description: '', file_path: '' });
        setSelectedFile(null);
      }
      onSuccess();
    } catch (err) {
      setError('خطا در ثبت پرداخت.');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!paymentId) return;
    if (!window.confirm('آیا از حذف این پرداخت اطمینان دارید؟')) return;
    setDeleteLoading(true);
    setError('');
    try {
      await deletePayment(paymentId);
      setSuccess('پرداخت با موفقیت حذف شد.');
      onSuccess();
    } catch (err) {
      setError('خطا در حذف پرداخت.');
    } finally {
      setDeleteLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6 p-6 bg-white rounded-lg shadow max-w-lg mx-auto" dir="rtl">
      <h2 className="text-xl font-bold mb-4">{paymentId ? 'ویرایش پرداخت' : 'ایجاد پرداخت جدید'}</h2>
      {error && <div className="text-red-600 text-sm mb-2">{error}</div>}
      {success && <div className="text-green-600 text-sm mb-2">{success}</div>}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">بیمار *</label>
        <Select
          value={form.patient_id}
          onChange={e => setForm(f => ({ ...f, patient_id: e.target.value }))}
          options={customers}
        />
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">نوع پرداخت *</label>
        <Select
          value={form.payment_type_id}
          onChange={e => setForm(f => ({ ...f, payment_type_id: e.target.value }))}
          options={paymentTypes}
        />
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">مبلغ (تومان) *</label>
        <Input
          type="number"
          value={form.amount}
          onChange={e => setForm(f => ({ ...f, amount: e.target.value }))}
          placeholder="مثال: 1500000"
        />
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">تاریخ پرداخت *</label>
        <DatePicker
          value={form.payment_date}
          onChange={val => setForm(f => ({ ...f, payment_date: val }))}
        />
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">توضیحات</label>
        <textarea
          className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          value={form.description}
          onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
          rows={3}
        />
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">فایل (اختیاری)</label>
        <input
          type="file"
          onChange={e => {
            const file = e.target.files?.[0];
            if (file) {
              setSelectedFile(file);
              setForm(f => ({ ...f, file_path: file.name }));
            }
          }}
          className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
        />
        {selectedFile && (
          <div className="mt-2 p-2 bg-gray-50 rounded border">
            <p className="text-sm text-gray-700">فایل انتخاب شده: {selectedFile.name}</p>
            <p className="text-xs text-gray-500">حجم: {(selectedFile.size / 1024).toFixed(1)} KB</p>
          </div>
        )}
      </div>
      <div className="flex gap-2 mt-4">
        <button
          type="submit"
          className="flex-1 bg-blue-600 text-white py-2 rounded hover:bg-blue-700 disabled:opacity-50"
          disabled={loading}
        >
          {paymentId ? 'ذخیره تغییرات' : 'ذخیره'}
        </button>
        <button
          type="button"
          className="flex-1 bg-gray-200 text-gray-700 py-2 rounded hover:bg-gray-300"
          onClick={onCancel}
          disabled={loading}
        >
          لغو
        </button>
        {paymentId && (
          <button
            type="button"
            className="flex-1 bg-red-600 text-white py-2 rounded hover:bg-red-700 disabled:opacity-50"
            onClick={handleDelete}
            disabled={deleteLoading}
          >
            حذف
          </button>
        )}
      </div>
    </form>
  );
};

export default PaymentForm;