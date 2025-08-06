import React, { useState, useEffect, useCallback } from 'react';
import { Session } from '../../types';
import { getAllSessions, deleteSession, updateSession, getAllCustomers, getSessionTypes } from '../../utils/api';
import { Calendar as BigCalendar, dateFnsLocalizer } from 'react-big-calendar';
import 'react-big-calendar/lib/css/react-big-calendar.css';
import { format, parse, startOfWeek, getDay } from 'date-fns';
import { enUS } from 'date-fns/locale';
import { Plus } from 'lucide-react';
import Button from '../ui/Button';
import Input from '../ui/Input';
import Select from '../ui/Select';
import { jalaliDateTimeToTimestamp, timestampToJalaliDateTime, gregorianToJalali, parseAnyJalaliDateTime, calculateAge } from '../../utils/dateUtils';
import jalaali from 'jalaali-js';
import Modal from '../ui/Modal';
import JalaliMonthCalendar from './JalaliMonthCalendar';
import DayView from './DayView';
import SessionDetailsEditForm from './SessionDetailsEditForm';

interface SessionListProps {
  userId?: string;
  readOnly?: boolean;
  hideHeader?: boolean;
  hideAddButton?: boolean;
  onGoToSessionsTab?: () => void; // اضافه شد
  selectedCustomerId?: string; // اضافه شد
  onCustomerSelected?: () => void; // اضافه شد
}

// Persian locale configuration
const persianLocale = {
  ...enUS,
  format: (date: Date, formatStr: string) => {
    // Custom Persian formatting
    if (formatStr === 'MMMM yyyy') {
      const persianMonths = [
        'فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور',
        'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند'
      ];
      const month = persianMonths[date.getMonth()];
      const year = date.getFullYear() - 621; // Convert to Persian year
      return `${month} ${year}`;
    }
    return format(date, formatStr, { locale: enUS });
  },
  dayNames: ['یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنج‌شنبه', 'جمعه', 'شنبه'],
  dayNamesShort: ['ی', 'د', 'س', 'چ', 'پ', 'ج', 'ش'],
};

const locales = {
  'fa-IR': persianLocale,
};
const localizer = dateFnsLocalizer({
  format,
  parse,
  startOfWeek: () => startOfWeek(new Date(), { weekStartsOn: 6 }), // Saturday as first day
  getDay,
  locales,
});

// Function to convert Persian date to Gregorian (more accurate)
const persianToGregorian = (persianDate: string): Date => {
  // Parse Persian date format: "1404-04-22"
  const [year, month, day] = persianDate.split('-').map(Number);
  
  // More accurate Persian to Gregorian conversion
  // Persian year 1404 corresponds to Gregorian year 2025
  const gregorianYear = year + 621;
  
  // Persian months start from Farvardin (March 21st)
  // This is a simplified conversion - for exact conversion you'd need a Persian calendar library
  const gregorianMonth = month - 1; // JavaScript months are 0-indexed
  
  // Create date and adjust for Persian calendar offset
  const date = new Date(gregorianYear, gregorianMonth, day);
  
  // Add offset for Persian calendar (approximately 3 months)
  date.setMonth(date.getMonth() + 3);
  
  return date;
};

// Function to convert Gregorian date to Persian
const gregorianToPersian = (date: Date): string => {
  const year = date.getFullYear() - 621;
  const month = String(date.getMonth() - 2).padStart(2, '0'); // Adjust for Persian calendar
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

// Function to format Persian date for display
const formatPersianDate = (persianDate: string): string => {
  const [year, month, day] = persianDate.split('-');
  return `${year}/${month}/${day}`;
};

const SessionList: React.FC<SessionListProps> = ({ 
  userId, 
  readOnly = false, 
  hideHeader = false, 
  hideAddButton = false, 
  onGoToSessionsTab,
  selectedCustomerId,
  onCustomerSelected
}) => {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [selectedDateSessions, setSelectedDateSessions] = useState<Session[]>([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newSession, setNewSession] = useState({
    sessionType: 'PrivateSession' as 'PrivateSession' | 'PublicSession',
    sessionPrice: '',
    description: '',
    userId: '',
  });
  const [patients, setPatients] = useState<{ value: string; label: string }[]>([]);
  const [selectedTime, setSelectedTime] = useState<string>('');
  const [calendarView, setCalendarView] = useState<'month' | 'day'>('month');
  const [showDayModal, setShowDayModal] = useState(false);
  const [sessionSettings, setSessionSettings] = useState<Array<{ID: number, SessionType: string, SessionPrice: string}>>([]);
  const [showAddPatientModal, setShowAddPatientModal] = useState(false);
  const [addPatientForm, setAddPatientForm] = useState({
    fullName: '',
    gender: '',
    maritalStatus: '',
    birthDate: '',
    phoneNumber: '',
    national_code: '',
    description: '',
    province: '',
    city: '',
    address: '',
  });
  const [addPatientError, setAddPatientError] = useState('');
  const [addPatientLoading, setAddPatientLoading] = useState(false);
  const [searchPatient, setSearchPatient] = useState('');
  const [currentJalaliYear, setCurrentJalaliYear] = useState(() => jalaali.toJalaali(new Date()).jy);
  const [currentJalaliMonth, setCurrentJalaliMonth] = useState(() => jalaali.toJalaali(new Date()).jm);
  const [view, setView] = useState<'month' | 'day'>('month');
  const [selectedDay, setSelectedDay] = useState<number | null>(null);
  const months = ['فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور', 'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند'];
  const [error, setError] = useState('');

  // گرفتن لیست تنظیمات جلسات
  const fetchSessionSettings = useCallback(async () => {
    try {
      const response = await fetch('https://n8n.monises.com/webhook/Settings');
      if (!response.ok) throw new Error('خطا در دریافت لیست تنظیمات جلسات');
      const data = await response.json();
      setSessionSettings(Array.isArray(data) ? data : []);
    } catch (err) {
      // نمایش خطا لازم نیست
    }
  }, []);

  useEffect(() => {
    // Fetch patients for dropdown
    import('../../utils/api').then(api => api.getAllCustomers()).then((data) => {
      const mapped = data.map((item: any) => ({
        value: String(item["شماره پرونده"] ?? item.id ?? ''),
        label: (item["نام "] ?? item.fullName ?? '').trim() || 'بدون نام',
      }));
      setPatients(mapped);
    });
    fetchSessionSettings();
  }, [fetchSessionSettings]); // Add fetchSessionSettings to dependencies

  useEffect(() => {
    loadSessions();
  }, []);

  const loadSessions = async () => {
    try {
      setLoading(true);
      setError('');
      const data = await getAllSessions();
      console.log('Sessions from API:', data);
      setSessions(Array.isArray(data) ? data : []);
      // بعد از setSessions، state را لاگ کن (در useEffect بعدی)
    } catch (error) {
      setError('خطا در دریافت لیست جلسات');
      setSessions([]);
    } finally {
      setLoading(false);
    }
  };

  // لاگ state sessions بعد از هر تغییر
  React.useEffect(() => {
    // console.log('Component sessions state after update:', sessions);
  }, [sessions]);

  const handleDeleteSession = async (id: string) => {
    if (!window.confirm('آیا از حذف این جلسه مطمئن هستید؟')) return;
    try {
      await deleteSession(id);
      loadSessions();
    } catch {
      setError('خطا در حذف جلسه');
    }
  };

  // state جدید برای انتخاب نوع جلسه هنگام افزودن
  const [selectedSettingId, setSelectedSettingId] = useState<string>('');

  // تبدیل جلسات به رویدادهای تقویم شمسی
  const jalaliEvents = sessions.map(session => {
    try {
      const timestamp = Number(session.start_time);
      if (!timestamp || isNaN(timestamp)) return undefined;
      const date = new Date(timestamp * 1000);
      const { jy, jm, jd } = jalaali.toJalaali(date);
      // فقط جلسات همین سال و ماه شمسی را نگه دار
      if (jy !== currentJalaliYear || jm !== currentJalaliMonth) return undefined;
      const patientName = session.patient_name || session.user_id;
      const sessionTypeName = session.session_type_name || session.session_type_id;
      return {
        id: session.id, // Include session id for unique keys
        day: jd,
        title: (sessionTypeName ? sessionTypeName : 'بدون نوع') + (patientName ? ` - ${patientName}` : ''),
        color: '#2563eb',
      };
    } catch {
      return undefined;
    }
  }).filter((e): e is { id: string; day: number; title: string; color: string } => e !== undefined);

  const handleNavigate = (newDate: Date) => {
    setCurrentDate(newDate);
  };

  // Remove old daySessions filter logic using sessionDate
  const handleSelectSlot = (slotInfo: any) => {
    // This function is not used in the new UI, but if needed, update to use start_time
    setSelectedDate(slotInfo.start);
    setSelectedDateSessions([]); // No longer filtering by sessionDate
  };

  const handleEventClick = (event: any) => {
    setSelectedDate(event.start);
    setSelectedDateSessions(event.sessions);
    setShowDayModal(true);
    // Ensure showAddModal is false to prevent create new session modal from showing
    setShowAddModal(false);
  };

  const handleAddSession = (date: Date) => {
    setSelectedDate(date);
    setShowAddModal(true);
  };

  // در فرم افزودن جلسه (درون modal)، یک Select برای انتخاب نوع جلسه از sessionSettings اضافه کن:
  const handleSubmitNewSession = async () => {
    if (!selectedDate || !newSession.sessionPrice || !newSession.userId || !selectedTime || !selectedSettingId) {
      alert('لطفاً تمام فیلدهای ضروری را پر کنید');
      return;
    }

    try {
      // Prepare Jalali date string (YYYY/MM/DD)
      const jalaliDate = (() => {
        // Use gregorianToJalali from dateUtils
        const year = selectedDate.getFullYear();
        const month = selectedDate.getMonth() + 1;
        const day = selectedDate.getDate();
        return `${year - 621}/${month.toString().padStart(2, '0')}/${day.toString().padStart(2, '0')}`;
      })();
      // SessionDate for API (YYYYMMDD)
      const [jy, jm, jd] = jalaliDate.split('/');
      const sessionDateStr = `${jy}${jm}${jd}`;
      // SessionTime as Jalali timestamp
      const sessionTimeUnix = jalaliDateTimeToTimestamp(jalaliDate, selectedTime);

      // Prepare FormData
      const formData = new FormData();
      formData.append('SessionType', newSession.sessionType);
      formData.append('SessionPrice', String(newSession.sessionPrice));
      formData.append('Desc', newSession.description);
      formData.append('UserID', newSession.userId);
      formData.append('SessionTime', String(sessionTimeUnix));
      formData.append('SettingID', selectedSettingId);

      // Call the backend API
      const response = await fetch('https://n8n.monises.com/webhook/Create', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        throw new Error('Failed to add session');
      }

      // Optionally, you can get the new session from the response
      // const createdSession = await response.json();

      // Reset form and close modal
      setNewSession({
        sessionType: 'PrivateSession',
        sessionPrice: '',
        description: '',
        userId: '',
      });
      setSelectedTime('');
      setShowAddModal(false);

      // Reload sessions to get updated data
      loadSessions();
    } catch (error) {
      // console.error('Error adding session:', error);
      alert('خطا در افزودن جلسه');
    }
  };

  // افزودن بیمار جدید
  const handleAddPatient = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddPatientError('');
    if (!addPatientForm.fullName.trim() || !addPatientForm.phoneNumber.trim()) {
      setAddPatientError('نام و شماره تماس الزامی است.');
      return;
    }
    setAddPatientLoading(true);
    try {
      // گرفتن آخرین شماره پرونده موجود و +1
      // دیگر نیازی به ارسال id نیست، MySQL خودش تولید می‌کند
      const customerData = {
        Name: addPatientForm.fullName,
        phone_number: addPatientForm.phoneNumber,
        Sex: addPatientForm.gender === 'مرد' ? 'Male' : addPatientForm.gender === 'زن' ? 'Female' : 'Unknown',
        age: addPatientForm.birthDate ? calculateAge(addPatientForm.birthDate) : 0,
        national_code: addPatientForm.national_code || '',
        Desc: addPatientForm.description || '',
        Marriage: addPatientForm.maritalStatus === 'متاهل' ? 'متاهل' : 'مجرد',
        birthdate: addPatientForm.birthDate || '',
        province: addPatientForm.province || '',
        city: addPatientForm.city || '',
        address: addPatientForm.address || '',
      };
      const res = await fetch('https://n8n.monises.com/webhook/add-customer', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(customerData),
      });
      if (!res.ok) throw new Error('خطا در افزودن بیمار');
      setShowAddPatientModal(false);
      setAddPatientForm({ fullName: '', gender: 'نامشخص', maritalStatus: 'مجرد', birthDate: '', phoneNumber: '', national_code: '', description: '', province: '', city: '', address: '' });
      // بروزرسانی لیست بیماران و انتخاب بیمار جدید
      import('../../utils/api').then(api => api.getAllCustomers()).then((data) => {
        const mapped = data.map((item: any) => ({
          value: String(item.id ?? ''),
          label: (item.name ?? '').trim() || 'بدون نام',
        }));
        setPatients(mapped);
        // انتخاب آخرین بیمار افزوده شده
        if (data.length > 0) {
          const last = data[data.length - 1];
          setNewSession(prev => ({ ...prev, userId: String(last.id) }));
        }
      });
    } catch {
      setAddPatientError('خطا در افزودن بیمار.');
    } finally {
      setAddPatientLoading(false);
    }
  };

  const handleUpdateSession = async (updatedSession: Session) => {
    try {
      const sessionId = updatedSession.id;
      if (!sessionId) {
        alert('جلسه مورد نظر پیدا نشد.');
        return;
      }

      // دریافت اطلاعات بیمار
      let patientInfo = null;
      try {
        const customers = await getAllCustomers();
        const customer = customers.find((c: any) => c.id.toString() === updatedSession.user_id);
        if (customer) {
          patientInfo = {
            name: customer.Name || '',
            phone_number: customer.phone_number || '',
            gender: customer.Sex === 'Male' ? 'Male' : customer.Sex === 'Female' ? 'Female' : 'Unknown'
          };
        }
      } catch (error) {
        console.error('خطا در دریافت اطلاعات بیمار:', error);
      }

      // دریافت اطلاعات نوع جلسه برای default_price
      let sessionTypeDefaultPrice = undefined;
      try {
        const sessionTypes = await getSessionTypes();
        const selectedSessionType = sessionTypes.find((s: any) => s.id === updatedSession.session_type_id);
        if (selectedSessionType && selectedSessionType.default_price) {
          sessionTypeDefaultPrice = Number(selectedSessionType.default_price);
        }
      } catch (error) {
        console.error('خطا در دریافت اطلاعات نوع جلسه:', error);
      }

      await updateSession(sessionId, {
        user_id: updatedSession.user_id,
        session_type_id: updatedSession.session_type_id,
        cost: updatedSession.cost,
        description: updatedSession.description,
        start_time: updatedSession.start_time,
        end_time: updatedSession.end_time,
        patient_name: patientInfo?.name,
        patient_phone_number: patientInfo?.phone_number,
        patient_gender: patientInfo?.gender,
        session_type_default_price: sessionTypeDefaultPrice,
      });

      // Refresh sessions list
      await loadSessions();
      
      // Close modal
      setSelectedDate(null);
      setSelectedDateSessions([]);
      setShowDayModal(false);
      
      alert('جلسه با موفقیت بروزرسانی شد.');
    } catch (error) {
      alert('خطا در بروزرسانی جلسه');
      console.error('Error updating session:', error);
    }
  };

  // Debug useEffect to track state changes
  useEffect(() => {
    console.log('State changed:', { selectedDate, showDayModal, showAddModal, selectedDateSessions: selectedDateSessions.length });
  }, [selectedDate, showDayModal, showAddModal, selectedDateSessions]);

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

  if (!loading && userId && sessions.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-64 space-y-4" dir="rtl">
        <p className="text-gray-600 text-lg">برای این بیمار جلسه‌ای تعریف نشده است.</p>
        <button
          className="bg-blue-600 text-white px-6 py-2 rounded hover:bg-blue-700 transition"
          onClick={() => {
            if (typeof onGoToSessionsTab === 'function') {
              onGoToSessionsTab();
            }
          }}
        >
          افزودن جلسه
        </button>
      </div>
    );
  }

  const persianWeekdays = ['شنبه','یکشنبه','دوشنبه','سه‌شنبه','چهارشنبه','پنج‌شنبه','جمعه'];

  // در نمای روزانه، فقط جلسات همان روز را به DayView بده
  const getSessionsForSelectedDay = () => {
    console.log('getSessionsForSelectedDay called with:', { view, selectedDay, currentJalaliYear, currentJalaliMonth });
    if (view !== 'day' || !selectedDay) {
      console.log('getSessionsForSelectedDay: returning empty array due to conditions');
      return [];
    }
    // محاسبه تاریخ میلادی شروع و پایان روز جلالی انتخاب‌شده
    const { gy, gm, gd } = jalaali.toGregorian(currentJalaliYear, currentJalaliMonth, selectedDay);
    const startOfDay = new Date(gy, gm - 1, gd, 0, 0, 0, 0);
    const endOfDay = new Date(gy, gm - 1, gd, 23, 59, 59, 999);
    const startTimestamp = Math.floor(startOfDay.getTime() / 1000);
    const endTimestamp = Math.floor(endOfDay.getTime() / 1000);
    console.log('getSessionsForSelectedDay: timestamp range:', { startTimestamp, endTimestamp });
    console.log('getSessionsForSelectedDay: all sessions:', sessions);
    const filteredSessions = sessions.filter(session => {
      const sessionStart = Number(session.start_time);
      return sessionStart >= startTimestamp && sessionStart <= endTimestamp;
    });
    console.log('getSessionsForSelectedDay: filtered sessions:', filteredSessions);
    return filteredSessions;
  };

  return (
    <div className="space-y-6" dir="rtl">
      {/* Header */}
      {!hideHeader && (
        <div className="flex justify-between items-center">
          <h2 className="text-2xl font-bold text-gray-900">
            {userId ? `جلسات بیمار ${userId}` : 'مدیریت جلسات'}
          </h2>
        </div>
      )}
      {/* Toolbar */}
      <div className="flex items-center justify-between mb-4 p-2 bg-white rounded-lg shadow-sm border max-w-4xl mx-auto">
        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              let newMonth = currentJalaliMonth - 1;
              let newYear = currentJalaliYear;
              if (newMonth < 1) {
                newMonth = 12;
                newYear--;
              }
              setCurrentJalaliMonth(newMonth);
              setCurrentJalaliYear(newYear);
            }}
                    className="px-3 py-1 bg-blue-500 text-white rounded hover:bg-blue-600"
                  >
            ماه قبل
          </button>
          <button
            onClick={() => {
              let newYear = currentJalaliYear - 1;
              setCurrentJalaliYear(newYear);
            }}
            className="px-2 py-1 bg-gray-500 text-white rounded hover:bg-gray-600 text-sm"
          >
            سال قبل
                  </button>
        </div>
        <span className="text-lg font-bold text-blue-700">{months[currentJalaliMonth - 1]} {currentJalaliYear}</span>
        <div className="flex items-center gap-2">
                  <button
            onClick={() => {
              let newYear = currentJalaliYear + 1;
              setCurrentJalaliYear(newYear);
            }}
            className="px-2 py-1 bg-gray-500 text-white rounded hover:bg-gray-600 text-sm"
                  >
            سال بعد
                  </button>
                    <button
                      onClick={() => {
              let newMonth = currentJalaliMonth + 1;
              let newYear = currentJalaliYear;
              if (newMonth > 12) {
                newMonth = 1;
                newYear++;
              }
              setCurrentJalaliMonth(newMonth);
              setCurrentJalaliYear(newYear);
                      }}
            className="px-3 py-1 bg-blue-500 text-white rounded hover:bg-blue-600"
                    >
            ماه بعد
                    </button>
        </div>
                </div>
      {/* Jalali Month Calendar or Day View */}
      {view === 'month' && (
        <JalaliMonthCalendar
          year={currentJalaliYear}
          month={currentJalaliMonth}
          events={jalaliEvents}
          onDayClick={(day) => {
            console.log('Day clicked:', day);
            setSelectedDay(day);
            setView('day');
            console.log('Day view should be set now');
          }}
        />
      )}
            {view === 'day' && selectedDay && (
  <DayView
    date={{ year: currentJalaliYear, month: currentJalaliMonth, day: selectedDay }}
    events={getSessionsForSelectedDay()
      .map(session => {
        try {
          const start = timestampToJalaliDateTime(Number(session.start_time));
          const end = timestampToJalaliDateTime(Number(session.end_time));
          if (!start.time) return undefined;
          const [hour, minute] = start.time.split(':').map(Number);
          const patientName = session.patient_name || session.user_id;
          const sessionTypeName = session.session_type_name || session.session_type_id;
          const patientPhone = session.patient_phone_number && String(session.patient_phone_number).trim() !== '' ? session.patient_phone_number : 'نامشخص';
          return {
            id: session.id, // Include session id for unique keys
            hour: hour ?? 0,
            minute: minute ?? 0,
            title: (sessionTypeName ? sessionTypeName : 'بدون نوع') + (patientName ? ` - ${patientName}` : ''),
            color: '#2563eb',
            description: session.description || '-',
            type: sessionTypeName || '-',
            patientPhone,
          };
        } catch {
          return undefined;
        }
      })
      .filter((e): e is { id: string; hour: number; minute: number; title: string; color: string; description: string; type: string; patientPhone: string } => e !== undefined)
    }
    onEventClick={(event) => {
      console.log('Event clicked:', event);
      // For debugging, just get all sessions for the day
      const allSessionsForDay = getSessionsForSelectedDay();
      console.log('All sessions for day:', allSessionsForDay);
      
      if (allSessionsForDay.length > 0) {
        // Create a proper date for the selected day
        const { gy, gm, gd } = jalaali.toGregorian(currentJalaliYear, currentJalaliMonth, selectedDay);
        const selectedDateObj = new Date(gy, gm - 1, gd);
        setSelectedDate(selectedDateObj);
        setSelectedDateSessions(allSessionsForDay);
        setShowDayModal(true);
        // Ensure showAddModal is false to prevent create new session modal from showing
        setShowAddModal(false);
        console.log('Modal should open now with sessions:', allSessionsForDay);
        console.log('showDayModal set to true');
        console.log('selectedDateSessions set to:', allSessionsForDay);
        console.log('selectedDate set to:', selectedDateObj);
      } else {
        console.log('No sessions found for this day');
      }
    }}
    onBackToMonth={() => setView('month')}
    selectedCustomerId={selectedCustomerId}
    onCustomerSelected={onCustomerSelected}
    onNavigateDay={(direction) => {
      let newDay = selectedDay;
      let newMonth = currentJalaliMonth;
      let newYear = currentJalaliYear;
      if (direction === 'prev') {
        newDay--;
        if (newDay < 1) {
          newMonth--;
          if (newMonth < 1) {
            newMonth = 12;
            newYear--;
          }
          const daysInPrevMonth = (jalaali as any).jalaaliMonthLength(newYear, newMonth);
          newDay = daysInPrevMonth;
        }
      } else {
        newDay++;
        const daysInMonth = (jalaali as any).jalaaliMonthLength(newYear, newMonth);
        if (newDay > daysInMonth) {
          newDay = 1;
          newMonth++;
          if (newMonth > 12) {
            newMonth = 1;
            newYear++;
          }
        }
      }
      setSelectedDay(newDay);
      setCurrentJalaliMonth(newMonth);
      setCurrentJalaliYear(newYear);
    }}
    onCreateEvent={async (startHour, endHour, data) => {
      // ساخت دقیق timestamp بر اساس تاریخ شمسی انتخاب‌شده و ساعت شروع و پایان
      const jy = currentJalaliYear;
      const jm = currentJalaliMonth;
      const jd = selectedDay;
      const { gy, gm, gd } = jalaali.toGregorian(jy, jm, jd);
      const startDateObj = new Date(gy, gm - 1, gd, startHour, 0, 0, 0);
      const sessionTimeUnix = Math.floor(startDateObj.getTime() / 1000);
      const endDateObj = new Date(gy, gm - 1, gd, endHour, 0, 0, 0);
      const sessionEndTimeUnix = Math.floor(endDateObj.getTime() / 1000);
      const formData = new FormData();
      formData.append('SessionType', data.sessionTypeId);
      formData.append('SessionPrice', String(data.sessionPrice));
      formData.append('Desc', data.description);
      formData.append('UserID', data.patientId);
      formData.append('SessionTime', String(sessionTimeUnix));
      formData.append('SessionEndTime', String(sessionEndTimeUnix));
      formData.append('SettingID', data.sessionTypeId);
      const response = await fetch('https://n8n.monises.com/webhook/Create', {
        method: 'POST',
        body: formData,
      });
      if (!response.ok) {
        alert('خطا در افزودن جلسه');
        return;
      }
      loadSessions();
    }}
  />
)}
      {/* Table View for Sessions */}
      {/* جدول لیست جلسات حذف شد */}

      {/* Day Sessions Modal - Editable Form */}
      {(() => {
        console.log('Modal condition check:', { selectedDate, showDayModal, showAddModal, sessionsLength: selectedDateSessions.length });
        console.log('showAddModal value:', showAddModal);
        console.log('selectedDate value:', selectedDate);
        console.log('showDayModal value:', showDayModal);
        return selectedDate && showDayModal && !showAddModal && selectedDateSessions.length > 0;
      })() && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-lg p-6 w-full max-w-4xl mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-bold text-blue-700">ویرایش جلسه</h3>
              <button 
                className="text-gray-400 hover:text-gray-600 text-2xl" 
                onClick={() => { 
                  setSelectedDate(null); 
                  setSelectedDateSessions([]); 
                  setShowDayModal(false); 
                }}
              >
                ✕
              </button>
            </div>
            
            <SessionDetailsEditForm 
              session={selectedDateSessions[0]}
              onSave={handleUpdateSession}
              onCancel={() => { 
                setSelectedDate(null); 
                setSelectedDateSessions([]); 
                setShowDayModal(false); 
              }}
              onDeleteSuccess={() => {
                // Refresh sessions list
                loadSessions();
                // Close modal
                setSelectedDate(null);
                setSelectedDateSessions([]);
                setShowDayModal(false);
              }}
            />
          </div>
        </div>
      )}



      {/* Add Patient Modal */}
      {showAddPatientModal && (
        <Modal isOpen={showAddPatientModal} onClose={() => setShowAddPatientModal(false)} title="افزودن بیمار جدید" size="md">
          <form onSubmit={handleAddPatient} className="space-y-4" dir="rtl">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">نام و نام خانوادگی *</label>
              <input
                type="text"
                value={addPatientForm.fullName}
                onChange={e => setAddPatientForm(f => ({ ...f, fullName: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">شماره تماس *</label>
              <input
                type="text"
                value={addPatientForm.phoneNumber}
                onChange={e => setAddPatientForm(f => ({ ...f, phoneNumber: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="مثال: 09121234567"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">کد ملی</label>
              <input
                type="text"
                value={addPatientForm.national_code}
                onChange={e => setAddPatientForm(f => ({ ...f, national_code: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="مثال: 1234567890"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">جنسیت</label>
              <select
                value={addPatientForm.gender}
                onChange={e => setAddPatientForm(f => ({ ...f, gender: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">انتخاب کنید...</option>
                <option value="مرد">مرد</option>
                <option value="زن">زن</option>
                <option value="نامشخص">نامشخص</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">وضعیت تاهل</label>
              <select
                value={addPatientForm.maritalStatus}
                onChange={e => setAddPatientForm(f => ({ ...f, maritalStatus: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">انتخاب کنید...</option>
                <option value="مجرد">مجرد</option>
                <option value="متاهل">متاهل</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">تاریخ تولد</label>
              <input
                type="text"
                value={addPatientForm.birthDate}
                onChange={e => setAddPatientForm(f => ({ ...f, birthDate: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="مثال: 1381/10/05"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">استان</label>
              <input
                type="text"
                value={addPatientForm.province}
                onChange={e => setAddPatientForm(f => ({ ...f, province: e.target.value, city: '' }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="مثال: تهران"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">شهر</label>
              <input
                type="text"
                value={addPatientForm.city}
                onChange={e => setAddPatientForm(f => ({ ...f, city: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="مثال: تهران"
                disabled={!addPatientForm.province}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">آدرس</label>
              <textarea
                value={addPatientForm.address}
                onChange={e => setAddPatientForm(f => ({ ...f, address: e.target.value }))}
                rows={2}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                placeholder="آدرس کامل..."
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">توضیحات</label>
              <textarea
                value={addPatientForm.description}
                onChange={e => setAddPatientForm(f => ({ ...f, description: e.target.value }))}
                rows={2}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                placeholder="توضیحات اضافی..."
              />
            </div>
            {addPatientError && <div className="bg-red-100 text-red-700 p-2 rounded">{addPatientError}</div>}
            <div className="flex justify-end space-x-2 space-x-reverse mt-4">
              <button
                type="button"
                onClick={() => setShowAddPatientModal(false)}
                className="bg-gray-500 text-white px-4 py-2 rounded hover:bg-gray-600"
              >
                انصراف
              </button>
              <button
                type="submit"
                className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700"
                disabled={addPatientLoading}
              >
                {addPatientLoading ? 'در حال ثبت...' : 'افزودن بیمار'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};

export default SessionList;
