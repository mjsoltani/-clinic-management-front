import React from 'react';
import jalaali from 'jalaali-js';

const persianWeekdays = ['شنبه','یکشنبه','دوشنبه','سه‌شنبه','چهارشنبه','پنج‌شنبه','جمعه'];

interface JalaliEvent {
  id?: string; // Add id field for unique keys
  day: number;
  title: string;
  color?: string | undefined;
}

interface JalaliMonthCalendarProps {
  year: number;
  month: number; // 1-12
  events?: JalaliEvent[];
  onDayClick?: (day: number) => void;
}

const JalaliMonthCalendar: React.FC<JalaliMonthCalendarProps> = ({ year, month, events = [], onDayClick }) => {
  // تعداد روزهای ماه
  const daysInMonth = (jalaali as any).jalaaliMonthLength(year, month);
  // روز هفته شروع ماه (0: شنبه ... 6: جمعه)
  const firstDayWeekday = new Date(jalaali.toGregorian(year, month, 1).gy, jalaali.toGregorian(year, month, 1).gm - 1, jalaali.toGregorian(year, month, 1).gd).getDay();
  // تبدیل به هفته شمسی (شنبه اول)
  const startOffset = (firstDayWeekday + 1) % 7;

  // ساخت آرایه روزها با سلول‌های خالی قبل از ۱ ماه
  const days: Array<{ day: number | null; events: JalaliEvent[] }> = [];
  for (let i = 0; i < startOffset; i++) {
    days.push({ day: null, events: [] });
  }
  for (let d = 1; d <= daysInMonth; d++) {
    const dayEvents = events.filter(e => e.day === d);
    days.push({ day: d, events: dayEvents });
  }
  // تکمیل هفته آخر با سلول خالی
  while (days.length % 7 !== 0) {
    days.push({ day: null, events: [] });
  }
  // تقسیم به هفته‌ها
  const weeks = [];
  for (let i = 0; i < days.length; i += 7) {
    weeks.push(days.slice(i, i + 7));
  }

  return (
    <div className="w-full max-w-4xl mx-auto bg-white rounded-xl shadow p-4" dir="rtl">
      <div className="grid grid-cols-7 gap-2 mb-2">
        {persianWeekdays.map((wd) => (
          <div key={wd} className="text-center text-xs font-bold text-gray-500">{wd}</div>
        ))}
      </div>
      <div className="space-y-2">
        {weeks.map((week, wi) => (
          <div key={wi} className="grid grid-cols-7 gap-2">
            {week.map((cell, di) => (
              <div
                key={di}
                className={`relative min-h-[90px] bg-white rounded-lg border border-gray-200 shadow-sm flex flex-col items-end p-2 transition hover:shadow-md ${cell.day ? 'cursor-pointer' : 'bg-gray-50'}`}
                onClick={() => cell.day && onDayClick?.(cell.day)}
              >
                {cell.day && (
                  <span className="absolute top-2 right-2 inline-flex items-center justify-center w-7 h-7 rounded-full bg-blue-100 text-blue-700 text-sm font-bold shadow-sm select-none">
                    {cell.day}
                  </span>
                )}
                <div className="flex flex-col w-full mt-8 gap-1">
                  {cell.events.map((ev, ei) => (
                    <div
                      key={ev.id || ei}
                      className="flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-blue-50 border border-blue-100 text-[10px] text-blue-800 font-semibold shadow-sm min-w-0 max-w-full"
                      style={ev.color ? { background: ev.color, color: '#fff', border: 'none' } : {}}
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-pink-500 inline-block"></span>
                      <span className="truncate">{ev.title}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
};

export default JalaliMonthCalendar; 