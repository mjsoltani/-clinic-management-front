import React, { useState, useEffect } from 'react';
import { Session } from '../../types';
import { timestampToJalaliDateTime, jalaliDateTimeToTimestamp } from '../../utils/dateUtils';
import Button from '../ui/Button';
import Input from '../ui/Input';
import Select from '../ui/Select';
import DatePicker from '../ui/DatePicker';
import { getSessionTypes, updateSession, getAllCustomers, deleteSession } from '../../utils/api';

interface SessionDetailsEditFormProps {
  session: Session;
  onSave: (session: Session) => void;
  onCancel: () => void;
  onDeleteSuccess?: () => void;
}

const SessionDetailsEditForm: React.FC<SessionDetailsEditFormProps> = ({ session, onSave, onCancel, onDeleteSuccess }) => {
  const [formData, setFormData] = useState({
    session_type_id: session.session_type_id || 0,
    cost: session.cost || 0,
    description: session.description || '',
    start_time: session.start_time || '',
    end_time: session.end_time || '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [sessionDate, setSessionDate] = useState<string>('');
  const [startTime, setStartTime] = useState<string>('');
  const [endTime, setEndTime] = useState<string>('');
  const [sessionTypes, setSessionTypes] = useState<{ value: string; label: string; price?: string }[]>([]);
  const [sessionTypesLoading, setSessionTypesLoading] = useState(false);
  const [sessionTypesError, setSessionTypesError] = useState('');
  const [patientInfo, setPatientInfo] = useState<{
    name: string;
    phone_number: string;
    gender: string;
  } | null>(null);
  const [patientInfoLoading, setPatientInfoLoading] = useState(false);

  // Initialize form data from session
  useEffect(() => {
    if (session) {
      // Convert timestamp to date and time
      const startDateTime = timestampToJalaliDateTime(Number(session.start_time));
      const endDateTime = timestampToJalaliDateTime(Number(session.end_time));
      
      console.log('Session timestamps:', {
        start_time: session.start_time,
        end_time: session.end_time,
        startDateTime,
        endDateTime
      });
      
      setSessionDate(startDateTime.date);
      setStartTime(startDateTime.time);
      setEndTime(endDateTime.time);
      
      setFormData({
        session_type_id: session.session_type_id || 0,
        cost: session.cost || 0,
        description: session.description || '',
        start_time: session.start_time || '',
        end_time: session.end_time || '',
      });

      // دریافت اطلاعات بیمار
      if (session.user_id) {
        setPatientInfoLoading(true);
        getAllCustomers()
          .then(customers => {
            const customer = customers.find((c: any) => c.id.toString() === session.user_id);
            if (customer) {
              setPatientInfo({
                name: customer.Name || '',
                phone_number: customer.phone_number || '',
                gender: customer.Sex === 'Male' ? 'Male' : customer.Sex === 'Female' ? 'Female' : 'Unknown'
              });
            }
          })
          .catch(() => {
            console.error('خطا در دریافت اطلاعات بیمار');
          })
          .finally(() => {
            setPatientInfoLoading(false);
          });
      }
    }
  }, [session]);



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
    if (!formData.session_type_id) newErrors.session_type_id = 'نوع جلسه الزامی است';
    if (!formData.cost || formData.cost <= 0) newErrors.cost = 'هزینه جلسه باید عدد مثبت باشد';
    if (!startTime) newErrors.start_time = 'زمان شروع الزامی است';
    if (!endTime) newErrors.end_time = 'زمان پایان الزامی است';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    // Convert date and time to timestamps
    const startTimestamp = jalaliDateTimeToTimestamp(sessionDate, startTime);
    
    // محاسبه endTime بر اساس startTime + 1 ساعت (اگر endTime خالی باشد)
    let finalEndTime = endTime;
    if (!finalEndTime && startTime) {
      const [hour, minute] = startTime.split(':').map(Number);
      const endHour = hour + 1;
      finalEndTime = `${endHour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;
    }
    
    // اطمینان از اینکه endTime حداقل 1 ساعت بعد از startTime باشد
    if (finalEndTime && startTime) {
      const [startHour, startMinute] = startTime.split(':').map(Number);
      const [endHour, endMinute] = finalEndTime.split(':').map(Number);
      
      const startMinutes = startHour * 60 + startMinute;
      const endMinutes = endHour * 60 + endMinute;
      
      if (endMinutes <= startMinutes) {
        // اگر endTime کمتر یا مساوی startTime باشد، 1 ساعت اضافه کن
        const newEndHour = startHour + 1;
        finalEndTime = `${newEndHour.toString().padStart(2, '0')}:${startMinute.toString().padStart(2, '0')}`;
      }
    }
    
    const endTimestamp = jalaliDateTimeToTimestamp(sessionDate, finalEndTime);
    
    console.log('Original session timestamps:', {
      original_start: session.start_time,
      original_end: session.end_time
    });
    console.log('New timestamps:', {
      sessionDate,
      startTime,
      endTime,
      finalEndTime,
      startTimestamp,
      endTimestamp
    });

    try {
      // بررسی وجود user_id
      console.log('session object:', session);
      console.log('session.user_id:', session.user_id);
      console.log('session keys:', Object.keys(session));
      
      // بررسی فیلدهای مختلف که ممکن است کد بیمار باشند
      const possibleUserIdFields = ['user_id', 'UserID', 'userID', 'patient_id', 'PatientID', 'patientID'];
      let actualUserId = session.user_id;
      
      for (const field of possibleUserIdFields) {
        if (session[field as keyof Session]) {
          console.log(`Found user ID in field ${field}:`, session[field as keyof Session]);
          actualUserId = session[field as keyof Session] as string;
          break;
        }
      }
      
      if (!actualUserId) {
        console.error('user_id در جلسه موجود نیست');
        alert('خطا: کد بیمار در جلسه موجود نیست');
        return;
      }

      // دریافت اطلاعات نوع جلسه برای default_price
      const selectedSessionType = sessionTypes.find(s => s.value === formData.session_type_id.toString());
      const sessionTypeDefaultPrice = selectedSessionType?.price ? Number(selectedSessionType.price) : undefined;

      const updateData = {
        user_id: actualUserId, // استفاده از کد بیمار اصلی جلسه
        session_type_id: formData.session_type_id,
        cost: formData.cost,
        description: formData.description,
        start_time: startTimestamp.toString(),
        end_time: endTimestamp.toString(),
        patient_name: patientInfo?.name,
        patient_phone_number: patientInfo?.phone_number,
        patient_gender: patientInfo?.gender,
        session_type_default_price: sessionTypeDefaultPrice,
      };
      
      console.log('Update session data:', updateData);
      console.log('Session ID:', session.id);
      
      await updateSession(session.id, updateData);

      const updatedSession: Session = {
        ...session,
        user_id: actualUserId, // استفاده از کد بیمار اصلی جلسه
        session_type_id: formData.session_type_id,
        cost: formData.cost,
        description: formData.description,
        start_time: startTimestamp.toString(),
        end_time: endTimestamp.toString(),
      };

      onSave(updatedSession);
    } catch (error) {
      console.error('خطا در به‌روزرسانی جلسه:', error);
      // می‌توانید پیام خطا به کاربر نمایش دهید
    }
  };

  // Generate time options from 7:00 to 23:30
  const timeOptions = [];
  for (let hour = 7; hour <= 23; hour++) {
    timeOptions.push(`${hour.toString().padStart(2, '0')}:00`);
    if (hour < 23) {
      timeOptions.push(`${hour.toString().padStart(2, '0')}:30`);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6" dir="rtl">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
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
        
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">تاریخ جلسه *</label>
          <DatePicker
            value={sessionDate}
            onChange={setSessionDate}
          />
        </div>
        
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">زمان شروع *</label>
          <select
            value={startTime}
            onChange={(e) => setStartTime(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">انتخاب کنید...</option>
            {timeOptions.map(time => (
              <option key={time} value={time}>{time}</option>
            ))}
          </select>
          {errors.start_time && <div className="text-xs text-red-500 mt-1">{errors.start_time}</div>}
        </div>
        
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">زمان پایان *</label>
          <select
            value={endTime}
            onChange={(e) => setEndTime(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">انتخاب کنید...</option>
            {timeOptions.map(time => (
              <option key={time} value={time}>{time}</option>
            ))}
          </select>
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
        <Button type="button" variant="secondary" onClick={onCancel}>
          لغو
        </Button>
        <Button type="button" variant="danger" onClick={async () => {
  if (!session.id) return;
  if (!window.confirm('آیا از حذف این جلسه اطمینان دارید؟')) return;
  try {
    const result = await deleteSession(session.id);
    console.log('Delete session result:', result);
    alert('جلسه با موفقیت حذف شد');
    onCancel();
    // Call onDeleteSuccess to refresh the list
    if (onDeleteSuccess) {
      onDeleteSuccess();
    }
  } catch (err) {
    console.error('Error deleting session:', err);
    alert('خطا در حذف جلسه: ' + (err instanceof Error ? err.message : 'خطای نامشخص'));
  }
}} style={{marginLeft: 8}}>حذف جلسه</Button>
        <Button type="submit">
          ذخیره تغییرات
        </Button>
      </div>
    </form>
  );
};

export default SessionDetailsEditForm; 