import React, { useState } from 'react';
import { Calendar } from 'lucide-react';
import { getTodayJalali } from '../../utils/dateUtils';

interface DatePickerProps {
  label?: string;
  value: string;
  onChange: (date: string) => void;
  error?: string;
}

const months = [
  'فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور',
  'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند'
];

const currentYear = 1404; // سال جاری شمسی
const years = Array.from({ length: 100 }, (_, i) => currentYear - i);

  const generateCalendarDays = () => {
    const days = [];
    for (let i = 1; i <= 31; i++) {
      days.push(i);
    }
    return days;
  };

// Helper to convert English digits to Persian
const toPersianDigits = (num: number | string) => String(num).replace(/\d/g, d => '۰۱۲۳۴۵۶۷۸۹'[parseInt(d)]);

const DatePicker: React.FC<DatePickerProps> = ({ label, value, onChange, error }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [tempDate, setTempDate] = useState(value);

  // Parse tempDate
  const [selectedYear, selectedMonth, selectedDay] = tempDate.split('/').map(Number);

  const handleYearChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const year = Number(e.target.value);
    setTempDate(`${year}/${selectedMonth ? selectedMonth.toString().padStart(2, '0') : '01'}/${selectedDay ? selectedDay.toString().padStart(2, '0') : '01'}`);
  };
  const handleMonthChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const month = Number(e.target.value);
    setTempDate(`${selectedYear ? selectedYear.toString() : currentYear}/${month.toString().padStart(2, '0')}/${selectedDay ? selectedDay.toString().padStart(2, '0') : '01'}`);
  };
  const handleDayChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const day = Number(e.target.value);
    setTempDate(`${selectedYear ? selectedYear.toString() : currentYear}/${selectedMonth ? selectedMonth.toString().padStart(2, '0') : '01'}/${day.toString().padStart(2, '0')}`);
  };

  const handleOpen = () => {
    setTempDate(value);
    setIsOpen(true);
  };

  const handleConfirm = () => {
    onChange(tempDate);
    setIsOpen(false);
  };

  return (
    <div className="w-full relative">
      {label && (
        <label className="block text-sm font-medium text-gray-700 mb-1">
          {label}
        </label>
      )}
      <div className="relative">
        <input
          type="text"
          value={value}
          readOnly
          onClick={handleOpen}
          className={`w-full px-3 py-2 pr-10 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 cursor-pointer transition-all duration-150 ${
            error ? 'border-red-500' : ''
          }`}
          placeholder="انتخاب تاریخ..."
        />
        <Calendar 
          className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5 transition-colors duration-150 cursor-pointer hover:text-blue-500" 
          onClick={handleOpen}
        />
      </div>
      {isOpen && (
        <div className="absolute z-20 mt-1 bg-white border border-gray-200 rounded-xl shadow-2xl p-6 w-80 animate-fade-in">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
            <div>
              <label className="block text-xs text-gray-500 mb-1">سال</label>
            <select 
                className="border rounded-lg px-2 py-1 text-sm w-full focus:ring-2 focus:ring-blue-400 focus:border-blue-400"
              value={selectedYear || ''}
              onChange={handleYearChange}
            >
              <option value="">سال</option>
              {years.map(year => (
                <option key={year} value={year}>{year}</option>
              ))}
            </select>
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1">ماه</label>
            <select 
                className="border rounded-lg px-2 py-1 text-sm w-full focus:ring-2 focus:ring-blue-400 focus:border-blue-400"
              value={selectedMonth || ''}
              onChange={handleMonthChange}
            >
              <option value="">ماه</option>
              {months.map((month, index) => (
                <option key={index + 1} value={index + 1}>{month}</option>
              ))}
            </select>
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1">روز</label>
            <select 
                className="border rounded-lg px-2 py-1 text-sm w-full focus:ring-2 focus:ring-blue-400 focus:border-blue-400"
              value={selectedDay || ''}
              onChange={handleDayChange}
            >
              <option value="">روز</option>
              {generateCalendarDays().map(day => (
                  <option key={day} value={day}>{toPersianDigits(day)}</option>
              ))}
            </select>
            </div>
          </div>
          <div className="flex justify-between mt-4 gap-2">
            <button
              onClick={handleConfirm}
              className="flex-1 bg-blue-600 text-white py-2 rounded-lg font-bold hover:bg-blue-700 transition-colors disabled:opacity-50"
              disabled={!(selectedYear && selectedMonth && selectedDay)}
            >
              تأیید
            </button>
            <button
              onClick={() => setIsOpen(false)}
              className="flex-1 bg-gray-200 text-gray-700 py-2 rounded-lg font-bold hover:bg-gray-300 transition-colors"
            >
              بستن
            </button>
          </div>
        </div>
      )}
      {error && (
        <p className="mt-1 text-sm text-red-600 font-bold">{error}</p>
      )}
    </div>
  );
};

export default DatePicker;