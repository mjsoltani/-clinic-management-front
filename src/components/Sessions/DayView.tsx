import React, { useState, useEffect } from 'react';
import { getAllCustomers, addCustomer, getSessionTypes } from '../../utils/api';

interface DayEvent {
  id?: string; // Add id field for unique keys
  hour: number; // 0-23
  minute?: number;
  title: string;
  color?: string | undefined;
  type?: string;
  description?: string;
  patientPhone?: string;
}

interface DayViewProps {
  events: DayEvent[];
  date: { year: number; month: number; day: number };
  onEventClick?: (event: DayEvent) => void;
  onCreateEvent?: (startHour: number, endHour: number, data: { title: string; type: string; description: string; patientId: string; sessionTypeId: string; sessionPrice: string }) => void;
  onBackToMonth?: () => void;
  onNavigateDay?: (direction: 'prev' | 'next') => void;
  selectedCustomerId?: string; // اضافه شد
  onCustomerSelected?: () => void; // اضافه شد
}

const hours = Array.from({ length: 17 }, (_, i) => i + 7); // 7 to 23

const toPersianDigits = (num: number | string) => String(num).replace(/\d/g, d => '۰۱۲۳۴۵۶۷۸۹'[parseInt(d)]);
const persianMonths = ['فروردین','اردیبهشت','خرداد','تیر','مرداد','شهریور','مهر','آبان','آذر','دی','بهمن','اسفند'];

const DayView: React.FC<DayViewProps> = ({ events, date, onEventClick, onCreateEvent, onBackToMonth, onNavigateDay, selectedCustomerId, onCustomerSelected }) => {
  const [showAddForm, setShowAddForm] = useState<{ start: number; end: number } | null>(null);
  const [newEvent, setNewEvent] = useState<{ title: string; type: string; description: string; patientId: string; sessionTypeId: string }>({ title: '', type: '', description: '', patientId: '', sessionTypeId: '' });
  const [dragStartIdx, setDragStartIdx] = useState<number | null>(null);
  const [dragEndIdx, setDragEndIdx] = useState<number | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  // Patients
  const [patients, setPatients] = useState<{ value: string; label: string; phone?: string }[]>([]);
  const [patientsLoading, setPatientsLoading] = useState(false);
  const [patientsError, setPatientsError] = useState('');
  const [searchPatient, setSearchPatient] = useState('');
  const [showPatientDropdown, setShowPatientDropdown] = useState(false);
  const [addingPatient, setAddingPatient] = useState(false);
  const [addPatientError, setAddPatientError] = useState('');
  const [showAddPatientForm, setShowAddPatientForm] = useState(false);
  const [newPatientPhone, setNewPatientPhone] = useState('');
  // Session types
  const [sessionTypes, setSessionTypes] = useState<{ value: string; label: string; price?: string }[]>([]);
  const [sessionTypesLoading, setSessionTypesLoading] = useState(false);
  const [sessionTypesError, setSessionTypesError] = useState('');
  // Price logic
  const [sessionPrice, setSessionPrice] = useState('');

  const phoneInputRef = React.useRef<HTMLInputElement>(null);

  // Fetch patients on form open
  useEffect(() => {
    if (showAddForm) {
      setPatientsLoading(true);
      setPatientsError('');
      getAllCustomers()
        .then(data => {
          const mapped = data.map((item: any) => ({
            value: String(item.id ?? ''),
            label: (item.name ?? '').trim() || 'بدون نام',
            phone: item.phone_number || '',
          }));
          setPatients(mapped);
          
          // اگر selectedCustomerId وجود دارد، آن را پیش‌انتخاب کن
          if (selectedCustomerId) {
            const selectedPatient = mapped.find((p: any) => p.value === selectedCustomerId);
            if (selectedPatient) {
              setNewEvent(prev => ({ ...prev, patientId: selectedCustomerId }));
              if (onCustomerSelected) {
                onCustomerSelected();
              }
            }
          }
        })
        .catch(() => setPatientsError('خطا در دریافت لیست بیماران'))
        .finally(() => setPatientsLoading(false));
    }
  }, [showAddForm, selectedCustomerId, onCustomerSelected]);

  // Fetch session types on form open
  useEffect(() => {
    if (showAddForm) {
      setSessionTypesLoading(true);
      setSessionTypesError('');
      getSessionTypes()
        .then(data => {
          const mapped = Array.isArray(data) ? data.map((item: any) => ({
            value: String(item.id),
            label: item.name || '-',
            price: item.default_price ? String(item.default_price) : undefined,
          })) : [];
          setSessionTypes(mapped);
        })
        .catch(() => setSessionTypesError('خطا در دریافت انواع جلسه'))
        .finally(() => setSessionTypesLoading(false));
    }
  }, [showAddForm]);

  // Update price field when session type changes
  useEffect(() => {
    const selected = sessionTypes.find(s => s.value === newEvent.sessionTypeId);
    if (selected && selected.price && selected.price !== '0') {
      setSessionPrice(selected.price);
      // Don't set readOnly - allow user to edit the pre-filled price
    } else {
      setSessionPrice('');
    }
  }, [newEvent.sessionTypeId, sessionTypes, showAddForm]);
  // Persian price formatting
  const formatPersianPrice = (price: string) => {
    if (!price) return '';
    const num = Number(price.replace(/[^\d]/g, ''));
    if (isNaN(num)) return '';
    return toPersianDigits(num.toLocaleString('fa-IR')) + ' ریال';
  };

  // Utility to generate half-hour slots from 7:00 to 23:30
  const halfHourSlots = Array.from({ length: 34 }, (_, i) => {
    const hour = 7 + Math.floor(i / 2);
    const minute = i % 2 === 0 ? 0 : 30;
    return { hour, minute, label: `${hour.toString().padStart(2, '0')}:${minute === 0 ? '00' : '30'}` };
  });

  // Update drag logic to work with half-hour slots
  const handleMouseDown = (idx: number) => {
    setDragStartIdx(idx);
    setDragEndIdx(idx);
    setIsDragging(true);
  };
  const handleMouseEnter = (idx: number) => {
    if (isDragging && dragStartIdx !== null) {
      setDragEndIdx(idx);
    }
  };
  const handleMouseUp = () => {
    if (isDragging && dragStartIdx !== null && dragEndIdx !== null) {
      const startIdx = Math.min(dragStartIdx, dragEndIdx);
      const endIdx = Math.max(dragStartIdx, dragEndIdx) + 1;
      setShowAddForm({ start: startIdx, end: endIdx });
      setNewEvent({ title: '', type: '', description: '', patientId: '', sessionTypeId: '' });
    }
    setIsDragging(false);
    setDragStartIdx(null);
    setDragEndIdx(null);
  };
  const isSlotSelected = (idx: number) => {
    if (!isDragging || dragStartIdx === null || dragEndIdx === null) return false;
    const min = Math.min(dragStartIdx, dragEndIdx);
    const max = Math.max(dragStartIdx, dragEndIdx);
    return idx >= min && idx <= max;
  };
  const isSlotForm = (idx: number) => {
    if (!showAddForm) return false;
    return idx >= showAddForm.start && idx < showAddForm.end;
  };

  // Persian date string for form
  const getPersianDateString = () => {
    const day = toPersianDigits(date.day);
    const month = persianMonths[date.month - 1];
    const start = showAddForm ? halfHourSlots[showAddForm.start].label : '';
    const end = showAddForm ? halfHourSlots[showAddForm.end - 1].label : '';
    return `روز ${day} ${month} از ساعت ${start} تا ساعت ${end}`;
  };

  // Form validation
  const [formError, setFormError] = useState('');
  const handleSaveEvent = () => {
    if (!newEvent.patientId) {
      setFormError('انتخاب بیمار الزامی است');
      return;
    }
    if (!newEvent.sessionTypeId) {
      setFormError('انتخاب نوع جلسه الزامی است');
      return;
    }
    if (!sessionPrice || isNaN(Number(sessionPrice))) {
      setFormError('هزینه جلسه الزامی و باید عدد باشد');
      return;
    }
    setFormError('');
    if (onCreateEvent && showAddForm) {
      const startSlot = halfHourSlots[showAddForm.start];
      const endSlot = halfHourSlots[showAddForm.end - 1];
      // اگر عنوان خالی باشد، "جلسه بدون عنوان" را تنظیم کن
      const finalTitle = newEvent.title.trim() || 'جلسه بدون عنوان';
      onCreateEvent(startSlot.hour, endSlot.hour, { 
        ...newEvent, 
        title: finalTitle,
        type: sessionTypes.find(s => s.value === newEvent.sessionTypeId)?.label || '', 
        patientId: newEvent.patientId, 
        sessionTypeId: newEvent.sessionTypeId, 
        sessionPrice 
      });
    }
    setShowAddForm(null);
  };

  // Focus phone input when form appears
  useEffect(() => {
    if (showAddPatientForm && phoneInputRef.current) {
      phoneInputRef.current.focus();
    }
  }, [showAddPatientForm]);

  return (
    <div className="w-full max-w-3xl mx-auto bg-white rounded-xl shadow p-4 relative" dir="rtl">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <button
            onClick={onBackToMonth}
            className="px-3 py-1 bg-gray-500 text-white rounded hover:bg-gray-600 text-sm"
          >
            بازگشت به ماه
          </button>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => onNavigateDay?.('prev')}
            className="px-2 py-1 bg-blue-500 text-white rounded hover:bg-blue-600 text-sm"
            disabled={!onNavigateDay}
          >
            روز قبل
          </button>
          <span className="text-lg font-bold text-blue-700 px-4">
            روز {toPersianDigits(date.day)} {persianMonths[date.month - 1]} {toPersianDigits(date.year)}
          </span>
          <button
            onClick={() => onNavigateDay?.('next')}
            className="px-2 py-1 bg-blue-500 text-white rounded hover:bg-blue-600 text-sm"
            disabled={!onNavigateDay}
          >
            روز بعد
          </button>
        </div>
      </div>
      {/* Overlay when form is open */}
      {showAddForm && <div className="absolute inset-0 bg-gray-200 bg-opacity-60 z-20 transition-all" style={{backdropFilter:'blur(2px)'}}></div>}
      <div
        className="grid grid-cols-12 gap-0 border rounded-lg overflow-hidden bg-gray-50 relative"
        onMouseUp={handleMouseUp}
        style={showAddForm ? { filter: 'blur(2px)', pointerEvents: 'none' } : {}}
      >
        {/* ساعت‌ها */}
        <div className="col-span-2 flex flex-col border-l bg-gray-100">
          {hours.map((h) => (
            <div key={h} className="h-12 flex items-start justify-center text-xs text-gray-500 border-b last:border-b-0 py-1">
              {toPersianDigits(h)}:۰۰
            </div>
          ))}
        </div>
        {/* رویدادها و Drag */}
        <div className="col-span-10 flex flex-col">
          {halfHourSlots.map((slot, idx) => (
            <div
              key={slot.label}
              className={`h-6 border-b last:border-b-0 relative flex items-center group cursor-pointer transition-all ${isSlotSelected(idx) ? 'bg-blue-100' : ''} ${isSlotForm(idx) ? 'bg-blue-200' : ''}`}
              onMouseDown={() => handleMouseDown(idx)}
              onMouseEnter={() => handleMouseEnter(idx)}
              onMouseUp={handleMouseUp}
            >
              <span className="w-16 text-xs text-gray-500 px-2">{slot.label}</span>
              {events.filter(ev => ev.hour === slot.hour && (ev.minute ?? 0) === slot.minute).map((ev, i) => (
                <div
                  key={ev.id || `${slot.hour}-${slot.minute}-${ev.title}`}
                  className="flex items-center gap-1 px-2 py-1 rounded-full bg-blue-50 border border-blue-100 text-xs text-blue-800 font-semibold shadow-sm hover:bg-blue-100 transition min-w-0 max-w-full cursor-pointer mr-2"
                  style={ev.color ? { background: ev.color, color: '#fff', border: 'none' } : {}}
                  onClick={e => { e.stopPropagation(); onEventClick?.(ev); }}
                >
                  <span className="w-2 h-2 rounded-full bg-pink-500 inline-block flex-shrink-0"></span>
                  <span className="truncate">{ev.title}</span>
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
      {/* فرم افزودن جلسه جدید */}
      {showAddForm && (
        <div className="fixed inset-0 flex items-center justify-center z-30">
          <div className="bg-white border border-blue-200 rounded-lg shadow p-6 w-full max-w-xs flex flex-col gap-2 relative">
            <div className="mb-2 text-blue-700 font-bold text-center">
              ایجاد جلسه جدید
              <div className="text-xs text-gray-500 mt-1">{getPersianDateString()}</div>
            </div>
            <input
              className="border rounded px-2 py-1 text-sm"
              placeholder="عنوان جلسه (اختیاری)"
              value={newEvent.title}
              onChange={e => setNewEvent({ ...newEvent, title: e.target.value })}
            />
            {/* بیمار - Combobox */}
            <div className="relative">
              <label className="block text-xs font-medium text-gray-700 mb-1">انتخاب بیمار *</label>
              <input
                type="text"
                className="border rounded px-2 py-1 text-sm w-full"
                placeholder="نام بیمار را جستجو کنید..."
                value={newEvent.patientId ? (() => {
                  const p = patients.find(p => p.value === newEvent.patientId);
                  return p ? (p.phone ? `${p.label} - ${p.phone}` : p.label) : '';
                })() : searchPatient}
                onChange={e => {
                  setSearchPatient(e.target.value);
                  setNewEvent({ ...newEvent, patientId: '' });
                  setShowPatientDropdown(true);
                  setShowAddPatientForm(false);
                }}
                onFocus={() => {
                  setShowPatientDropdown(true);
                  setShowAddPatientForm(false);
                }}
                autoComplete="off"
              />
              {showPatientDropdown && !patientsLoading && !patientsError && (
                <div className="absolute z-30 w-full bg-white border border-gray-200 rounded shadow max-h-40 overflow-y-auto mt-1">
                  {patients.filter(p => !searchPatient || p.label.includes(searchPatient)).length === 0 ? (
                    <>
                      <div className="px-3 py-2 text-xs text-gray-400">بیماری یافت نشد</div>
                      {searchPatient.trim() && !showAddPatientForm && (
                        <button
                          className="w-full text-right px-3 py-2 text-xs text-blue-700 hover:bg-blue-50 border-t border-gray-100"
                          disabled={addingPatient}
                          onMouseDown={() => {
                            setShowAddPatientForm(true);
                            setAddPatientError('');
                            setNewPatientPhone('');
                          }}
                        >
                          افزودن "{searchPatient}" به عنوان بیمار جدید
                        </button>
                      )}
                      {showAddPatientForm && (
                        <form
                          className="px-3 py-2 flex flex-col gap-2 border-t border-gray-100 bg-blue-50"
                          onSubmit={async (e) => {
                            e.preventDefault();
                            if (!newPatientPhone.trim()) {
                              setAddPatientError('شماره تماس الزامی است');
                              return;
                            }
                            setAddingPatient(true);
                            setAddPatientError('');
                            try {
                              // پیدا کردن بیشترین ID عددی موجود
                              let maxId = 0;
                              patients.forEach(p => {
                                const idNum = parseInt(p.value, 10);
                                if (!isNaN(idNum) && idNum > maxId) maxId = idNum;
                              });
                              const newId = String(maxId + 1);
                              const newName = searchPatient.trim();
                              // ارسال به API با ID جدید
                              const newPatient = await addCustomer({
                                Name: newName,
                                Desc: '',
                                Sex: 'Unknown',
                                Marriage: 'مجرد',
                                birthdate: '',
                                age: 0,
                                phone_number: newPatientPhone.trim(),
                              });
                              setPatients(prev => [...prev, { value: newId, label: newName, phone: newPatientPhone.trim() }]);
                              setNewEvent(ev => ({ ...ev, patientId: newId }));
                              setSearchPatient('');
                              setShowPatientDropdown(false);
                              setShowAddPatientForm(false);
                              setNewPatientPhone('');
                            } catch (err) {
                              setAddPatientError('خطا در افزودن بیمار جدید.');
                            } finally {
                              setAddingPatient(false);
                            }
                          }}
                        >
                          <div className="text-xs text-gray-700">نام: <span className="font-bold">{searchPatient}</span></div>
                          <input
                            ref={phoneInputRef}
                            className="border rounded px-2 py-1 text-xs w-full"
                            type="text"
                            placeholder="شماره تماس بیمار"
                            value={newPatientPhone}
                            onChange={e => setNewPatientPhone(e.target.value)}
                            required
                          />
                          <div className="flex gap-2 mt-1">
                            <button
                              type="submit"
                              className="bg-blue-600 text-white text-xs rounded px-3 py-1 hover:bg-blue-700 disabled:opacity-50"
                              disabled={addingPatient}
                            >
                              {addingPatient ? 'در حال ثبت...' : 'ثبت بیمار'}
                            </button>
                            <button
                              type="button"
                              className="bg-gray-200 text-gray-700 text-xs rounded px-3 py-1 hover:bg-gray-300"
                              onClick={() => {
                                setShowAddPatientForm(false);
                                setAddPatientError('');
                                setNewPatientPhone('');
                              }}
                            >
                              انصراف
                            </button>
                          </div>
                          {addPatientError && <div className="text-xs text-red-500 mt-1">{addPatientError}</div>}
                        </form>
                      )}
                    </>
                  ) : (
                    patients.filter(p => !searchPatient || p.label.includes(searchPatient)).map(p => (
                      <div
                        key={p.value}
                        className={`px-3 py-2 text-sm cursor-pointer hover:bg-blue-100 ${newEvent.patientId === p.value ? 'bg-blue-50 font-bold' : ''}`}
                        onMouseDown={() => {
                          setNewEvent({ ...newEvent, patientId: p.value });
                          setSearchPatient('');
                          setShowPatientDropdown(false);
                          setShowAddPatientForm(false);
                          setNewPatientPhone('');
                        }}
                      >
                        {p.label}{p.phone ? ` - ${p.phone}` : ''}
                      </div>
                    ))
                  )}
                </div>
              )}
              {patientsLoading && <div className="text-xs text-gray-400 mt-1">در حال بارگذاری...</div>}
              {patientsError && <div className="text-xs text-red-500 mt-1">{patientsError}</div>}
              {addPatientError && <div className="text-xs text-red-500 mt-1">{addPatientError}</div>}
            </div>
            {/* نوع جلسه */}
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">نوع جلسه *</label>
              {sessionTypesLoading ? (
                <div className="text-xs text-gray-400">در حال بارگذاری...</div>
              ) : sessionTypesError ? (
                <div className="text-xs text-red-500">{sessionTypesError}</div>
              ) : (
                <select
                  className="border rounded px-2 py-1 text-sm w-full"
                  value={newEvent.sessionTypeId}
                  onChange={e => setNewEvent({ ...newEvent, sessionTypeId: e.target.value })}
                >
                  <option value="">انتخاب کنید...</option>
                  {sessionTypes.map(s => (
                    <option key={s.value} value={s.value}>{s.label}</option>
                  ))}
                </select>
              )}
            </div>
            {/* هزینه جلسه */}
            <div className="mt-1">
              <label className="block text-xs font-medium text-gray-700 mb-1">هزینه جلسه *</label>
              <input
                className="border rounded px-2 py-1 text-sm w-full"
                type="text"
                inputMode="numeric"
                pattern="[0-9,]*"
                placeholder="مثال: ۱,۵۰۰,۰۰۰"
                value={sessionPrice}
                onChange={e => setSessionPrice(e.target.value.replace(/[^\d]/g, ''))}
              />
            </div>
            <textarea
              className="border rounded px-2 py-1 text-sm"
              placeholder="توضیحات"
              value={newEvent.description}
              onChange={e => setNewEvent({ ...newEvent, description: e.target.value })}
            />
            {formError && <div className="text-xs text-red-500 text-center mt-1">{formError}</div>}
            <div className="flex gap-2 mt-2">
              <button
                className="flex-1 bg-blue-600 text-white py-1 rounded hover:bg-blue-700"
                onClick={handleSaveEvent}
              >
                ذخیره
              </button>
              <button
                className="flex-1 bg-gray-200 text-gray-700 py-1 rounded hover:bg-gray-300"
                onClick={() => setShowAddForm(null)}
              >
                لغو
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DayView; 