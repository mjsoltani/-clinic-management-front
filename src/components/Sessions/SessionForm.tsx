import React, { useState, useEffect } from 'react';
import { Session, SessionFormData } from '../../types';
import { getTodayJalali } from '../../utils/dateUtils';
import Modal from '../ui/Modal';
import Button from '../ui/Button';
import Input from '../ui/Input';
import Select from '../ui/Select';
import DatePicker from '../ui/DatePicker';
import { getSessionTypes } from '../../utils/api';

interface SessionFormProps {
  isOpen: boolean;
  onClose: () => void;
  session?: Session | null;
  onSave: (session: SessionFormData) => void;
}

const SessionForm: React.FC<SessionFormProps> = ({ isOpen, onClose, session, onSave }) => {
  const [formData, setFormData] = useState<SessionFormData>({
    user_id: '',
    session_type_id: 0,
    cost: 0,
    description: '',
    start_time: '',
    end_time: '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  // Store sessionDate as a string (YYYY/MM/DD) for DatePicker compatibility
  const [sessionDate, setSessionDate] = useState<string>('');
  const [sessionTypes, setSessionTypes] = useState<{ value: string; label: string; price?: string }[]>([]);
  const [sessionTypesLoading, setSessionTypesLoading] = useState(false);
  const [sessionTypesError, setSessionTypesError] = useState('');

  // Update sessionDate when editing an existing session
  useEffect(() => {
    if (session && session.start_time) {
      const d = new Date(Number(session.start_time) * 1000);
      // Convert to YYYY/MM/DD string
      const y = d.getFullYear();
      const m = (d.getMonth() + 1).toString().padStart(2, '0');
      const day = d.getDate().toString().padStart(2, '0');
      setSessionDate(`${y}/${m}/${day}`);
    } else {
      const d = new Date();
      const y = d.getFullYear();
      const m = (d.getMonth() + 1).toString().padStart(2, '0');
      const day = d.getDate().toString().padStart(2, '0');
      setSessionDate(`${y}/${m}/${day}`);
    }
  }, [session, isOpen]);

  // Helper to get the selected date as a Date object
  const getSelectedDate = () => {
    if (!sessionDate) return new Date();
    const [y, m, d] = sessionDate.split('/').map(Number);
    return new Date(y, m - 1, d);
  };

  const getUnixTimestamp = (timeStr: string) => {
    // timeStr: 'HH:mm'
    const [h, m] = timeStr.split(':').map(Number);
    const d = getSelectedDate();
    const date = new Date(d.getFullYear(), d.getMonth(), d.getDate(), h, m, 0, 0);
    return Math.floor(date.getTime() / 1000).toString();
  };

  useEffect(() => {
    if (session) {
      setFormData({
        user_id: session.user_id,
        session_type_id: session.session_type_id,
        cost: session.cost,
        description: session.description,
        start_time: session.start_time,
        end_time: session.end_time,
      });
    } else {
      setFormData({
        user_id: '',
        session_type_id: 0,
        cost: 0,
        description: '',
        start_time: '',
        end_time: '',
      });
    }
    setErrors({});
  }, [session, isOpen]);

  useEffect(() => {
    setSessionTypesLoading(true);
    setSessionTypesError('');
    getSessionTypes()
      .then(data => {
        const mapped = Array.isArray(data)
          ? data.map((item: any) => ({ 
              value: String(item.id), 
              label: item.name,
              price: item.default_price ? String(item.default_price) : undefined
            }))
          : [];
        setSessionTypes(mapped);
      })
      .catch(() => setSessionTypesError('خطا در دریافت انواع جلسه'))
      .finally(() => setSessionTypesLoading(false));
  }, []);

  // Update formData when sessionTypes are loaded and we have a session
  useEffect(() => {
    if (sessionTypes.length > 0 && session && session.session_type_id) {
      setFormData(prev => ({
        ...prev,
        session_type_id: session.session_type_id
      }));
    }
  }, [sessionTypes, session]);

  // Auto-populate cost when session type changes
  useEffect(() => {
    if (formData.session_type_id) {
      const selectedSessionType = sessionTypes.find(s => s.value === formData.session_type_id.toString());
      if (selectedSessionType && selectedSessionType.price && selectedSessionType.price !== '0') {
        setFormData(prev => ({
          ...prev,
          cost: Number(selectedSessionType.price)
        }));
      }
    }
  }, [formData.session_type_id, sessionTypes]);

  const validateForm = () => {
    const newErrors: Record<string, string> = {};
    if (!formData.user_id) newErrors.user_id = 'بیمار الزامی است';
    if (!formData.session_type_id) newErrors.session_type_id = 'نوع جلسه الزامی است';
    if (!formData.cost || formData.cost <= 0) newErrors.cost = 'هزینه جلسه باید عدد مثبت باشد';
    if (!formData.start_time) newErrors.start_time = 'زمان شروع الزامی است';
    if (!formData.end_time) newErrors.end_time = 'زمان پایان الزامی است';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;
    onSave(formData);
    onClose();
  };

  // Utility to generate hour options for radio grid
  const hourOptions = Array.from({ length: 17 }, (_, i) => i + 7);

  const getUnixTimestampForHalf = (hour: number, half: 0 | 1) => {
    const d = getSelectedDate();
    const date = new Date(d.getFullYear(), d.getMonth(), d.getDate(), hour, half === 0 ? 0 : 30, 0, 0);
    return Math.floor(date.getTime() / 1000).toString();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={session ? 'ویرایش جلسه' : 'افزودن جلسه جدید'}
      size="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-6" dir="rtl">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Input
            label="کد بیمار *"
            value={formData.user_id}
            onChange={(e) => setFormData({ ...formData, user_id: e.target.value })}
            error={errors.user_id}
            placeholder="مثال: 123"
          />
          <Select
            label="نوع جلسه *"
            value={formData.session_type_id ? formData.session_type_id.toString() : ''}
            onChange={e => setFormData({ ...formData, session_type_id: Number(e.target.value) })}
            options={sessionTypes}
            error={errors.session_type_id}
            disabled={sessionTypesLoading}
          />
          {sessionTypesError && <div className="text-xs text-red-500 mt-1">{sessionTypesError}</div>}
          <Input
            label="هزینه جلسه (ریال) *"
            type="number"
            value={formData.cost ? formData.cost.toString() : ''}
            onChange={(e) => setFormData({ ...formData, cost: Number(e.target.value) })}
            error={errors.cost}
            placeholder="مثال: 130000"
          />
          {/* انتخاب تاریخ جلسه */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">تاریخ جلسه *</label>
            <DatePicker
              value={sessionDate}
              onChange={setSessionDate}
            />
          </div>
          {/* زمان شروع با انتخاب نیم‌ساعت */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">زمان شروع *</label>
            <div className="grid grid-cols-4 gap-2">
              {hourOptions.map(h => (
                <div key={h} className="flex flex-col items-center border rounded p-2">
                  <span className="font-bold">{h.toString().padStart(2, '0')}</span>
                  <label className="flex items-center mt-1">
                    <input
                      type="radio"
                      name="start_time"
                      checked={formData.start_time === getUnixTimestampForHalf(h, 0)}
                      onChange={() => setFormData({ ...formData, start_time: getUnixTimestampForHalf(h, 0) })}
                    />
                    <span className="ml-1 text-xs">نیم‌ساعت اول<br/>({h.toString().padStart(2, '0')}:00 - {h.toString().padStart(2, '0')}:30)</span>
                  </label>
                  <label className="flex items-center mt-1">
                    <input
                      type="radio"
                      name="start_time"
                      checked={formData.start_time === getUnixTimestampForHalf(h, 1)}
                      onChange={() => setFormData({ ...formData, start_time: getUnixTimestampForHalf(h, 1) })}
                    />
                    <span className="ml-1 text-xs">نیم‌ساعت دوم<br/>({h.toString().padStart(2, '0')}:30 - {(h+1).toString().padStart(2, '0')}:00)</span>
                  </label>
                </div>
              ))}
            </div>
            {errors.start_time && <div className="text-xs text-red-500 mt-1">{errors.start_time}</div>}
          </div>
          {/* زمان پایان با انتخاب نیم‌ساعت */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">زمان پایان *</label>
            <div className="grid grid-cols-4 gap-2">
              {hourOptions.map(h => (
                <div key={h} className="flex flex-col items-center border rounded p-2">
                  <span className="font-bold">{h.toString().padStart(2, '0')}</span>
                  <label className="flex items-center mt-1">
                    <input
                      type="radio"
                      name="end_time"
                      checked={formData.end_time === getUnixTimestampForHalf(h, 0)}
                      onChange={() => setFormData({ ...formData, end_time: getUnixTimestampForHalf(h, 0) })}
                    />
                    <span className="ml-1 text-xs">نیم‌ساعت اول<br/>({h.toString().padStart(2, '0')}:00 - {h.toString().padStart(2, '0')}:30)</span>
                  </label>
                  <label className="flex items-center mt-1">
                    <input
                      type="radio"
                      name="end_time"
                      checked={formData.end_time === getUnixTimestampForHalf(h, 1)}
                      onChange={() => setFormData({ ...formData, end_time: getUnixTimestampForHalf(h, 1) })}
                    />
                    <span className="ml-1 text-xs">نیم‌ساعت دوم<br/>({h.toString().padStart(2, '0')}:30 - {(h+1).toString().padStart(2, '0')}:00)</span>
                  </label>
                </div>
              ))}
            </div>
            {errors.end_time && <div className="text-xs text-red-500 mt-1">{errors.end_time}</div>}
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            توضیحات
          </label>
          <textarea
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            rows={4}
            className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            placeholder="توضیحات اضافی در مورد جلسه..."
          />
        </div>
        <div className="flex justify-end space-x-4 space-x-reverse pt-6 border-t">
          <Button type="button" variant="secondary" onClick={onClose}>
            لغو
          </Button>
          <Button type="submit">
            {session ? 'به‌روزرسانی' : 'ذخیره'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default SessionForm;