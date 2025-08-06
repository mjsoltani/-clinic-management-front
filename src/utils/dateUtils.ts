import jalaali from 'jalaali-js';

// تبدیل تاریخ میلادی به شمسی با استفاده از jalaali-js
export const gregorianToJalali = (date: Date): string => {
  const { jy, jm, jd } = jalaali.toJalaali(date);
  return `${jy}/${jm.toString().padStart(2, '0')}/${jd.toString().padStart(2, '0')}`;
};

// تبدیل تاریخ شمسی به میلادی
export const jalaliToGregorian = (jalaliDate: string): Date => {
  const [year, month, day] = jalaliDate.split('/').map(Number);
  // محاسبه ساده (برای نمونه)
  return new Date(year + 621, month - 1, day);
};

// محاسبه سن بر اساس تاریخ تولد
export const calculateAge = (birthDate: string): number => {
  const birth = jalaliToGregorian(birthDate);
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const monthDiff = today.getMonth() - birth.getMonth();
  
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
    age--;
  }
  
  return age;
};

// فرمت کردن مبلغ با جداکننده هزارگان
export const formatCurrency = (amount: number | undefined | null): string => {
  if (amount === undefined || amount === null || isNaN(amount)) {
    return '0 تومان';
  }
  return amount.toLocaleString('fa-IR') + ' تومان';
};

// فرمت کردن مبلغ برای نمایش (فقط عدد)
export const formatAmount = (amount: number | undefined | null): string => {
  if (amount === undefined || amount === null || isNaN(amount)) {
    return '0';
  }
  return amount.toLocaleString('fa-IR');
};

// فرمت کردن مبلغ برای ورودی (حفظ اعداد)
export const formatInputAmount = (value: string): string => {
  // حذف همه کاراکترهای غیر عددی
  const numericValue = value.replace(/[^\d]/g, '');
  
  // اگر خالی بود، خالی برگردان
  if (!numericValue) return '';
  
  // تبدیل به عدد و فرمت کردن
  const number = parseInt(numericValue, 10);
  return number.toLocaleString('fa-IR');
};

// تاریخ امروز به شمسی
export const getTodayJalali = (): string => {
  return gregorianToJalali(new Date());
};

// تبدیل تاریخ و ساعت شمسی به timestamp (ثانیه)
// ورودی: jalaliDate = '1402/12/15', time = '14:30'
// خروجی: timestamp (ثانیه)
export const jalaliDateTimeToTimestamp = (jalaliDate: string, time: string): number => {
  // استفاده از jalaali-js برای تبدیل دقیق
  const [jy, jm, jd] = jalaliDate.split('/').map(Number);
  const [hour, minute] = time.split(':').map(Number);
  
  // تبدیل شمسی به میلادی با استفاده از jalaali-js
  const { gy, gm, gd } = jalaali.toGregorian(jy, jm, jd);
  
  // ایجاد تاریخ میلادی
  const date = new Date(gy, gm - 1, gd, hour, minute, 0, 0);
  return Math.floor(date.getTime() / 1000);
};

// تبدیل timestamp به تاریخ و ساعت شمسی (دقیق با jalaali-js)
export const timestampToJalaliDateTime = (timestamp: number): { date: string, time: string } => {
  console.log('timestampToJalaliDateTime input:', timestamp);
  const date = new Date(timestamp * 1000);
  const { jy, jm, jd } = jalaali.toJalaali(date);
  const hour = date.getHours().toString().padStart(2, '0');
  const minute = date.getMinutes().toString().padStart(2, '0');
  const result = { date: `${jy}/${jm.toString().padStart(2, '0')}/${jd.toString().padStart(2, '0')}`, time: `${hour}:${minute}` };
  console.log('timestampToJalaliDateTime output:', result);
  return result;
};

// تبدیل ورودی‌های مختلف تاریخ و ساعت جلسه به خروجی شمسی استاندارد
// ورودی‌ها می‌تواند یکی از حالت‌های زیر باشد:
// 1. تاریخ شمسی رشته‌ای (مثلاً '1404-04-22' یا '1404/04/22')
// 2. عددی که تاریخ شمسی است (مثلاً 23071404 یعنی 1404/07/23)
// 3. timestamp (مثلاً 1753248600)
// خروجی: { date: 'YYYY/MM/DD', time: 'HH:mm' }
export function parseAnyJalaliDateTime(dateInput: string | number, timeInput?: string | number): { date: string, time: string } {
  // اگر ورودی timestamp باشد (عدد بزرگ)
  if (typeof dateInput === 'number' && dateInput > 1000000000) {
    // اگر timeInput هم وجود دارد و معتبر است، از آن برای ساعت استفاده کن
    const dateObj = new Date(Number(dateInput) * 1000);
    const jalali = gregorianToJalali(dateObj);
    let hour = dateObj.getHours().toString().padStart(2, '0');
    let minute = dateObj.getMinutes().toString().padStart(2, '0');
    // اگر timeInput هم timestamp باشد، ساعت را از آن بگیر
    if (typeof timeInput === 'number' && timeInput > 1000000000) {
      const tObj = new Date(Number(timeInput) * 1000);
      hour = tObj.getHours().toString().padStart(2, '0');
      minute = tObj.getMinutes().toString().padStart(2, '0');
    }
    return { date: jalali, time: `${hour}:${minute}` };
  }
  // اگر ورودی رشته‌ای باشد و فرمت شمسی داشته باشد
  if (typeof dateInput === 'string') {
    // اگر فرمت YYYY-MM-DD یا YYYY/MM/DD باشد
    const match = dateInput.match(/^(\d{4})[-\/](\d{2})[-\/](\d{2})$/);
    if (match) {
      const [_, y, m, d] = match;
      let time = '00:00';
      if (typeof timeInput === 'string' && /^\d{2}:\d{2}$/.test(timeInput)) {
        time = timeInput;
      }
      return { date: `${y}/${m}/${d}`, time };
    }
    // اگر رشته عددی باشد (مثلاً '23071404')
    if (/^\d{8}$/.test(dateInput)) {
      // تبدیل به YYYY/MM/DD
      const y = dateInput.slice(4, 8);
      const m = dateInput.slice(2, 4);
      const d = dateInput.slice(0, 2);
      let time = '00:00';
      if (typeof timeInput === 'string' && /^\d{2}:\d{2}$/.test(timeInput)) {
        time = timeInput;
      }
      return { date: `${y}/${m}/${d}`, time };
    }
    // اگر رشته عددی بزرگ باشد (timestamp به صورت رشته)
    if (/^\d{10,}$/.test(dateInput)) {
      const dateObj = new Date(Number(dateInput) * 1000);
      const jalali = gregorianToJalali(dateObj);
      let hour = dateObj.getHours().toString().padStart(2, '0');
      let minute = dateObj.getMinutes().toString().padStart(2, '0');
      if (typeof timeInput === 'string' && /^\d{10,}$/.test(timeInput)) {
        const tObj = new Date(Number(timeInput) * 1000);
        hour = tObj.getHours().toString().padStart(2, '0');
        minute = tObj.getMinutes().toString().padStart(2, '0');
      }
      return { date: jalali, time: `${hour}:${minute}` };
    }
  }
  // اگر ورودی عددی باشد و 8 رقمی (مثلاً 23071404)
  if (typeof dateInput === 'number' && dateInput < 1000000000 && dateInput > 10000000) {
    const str = dateInput.toString();
    const y = str.slice(4, 8);
    const m = str.slice(2, 4);
    const d = str.slice(0, 2);
    let time = '00:00';
    if (typeof timeInput === 'string' && /^\d{2}:\d{2}$/.test(timeInput)) {
      time = timeInput;
    }
    return { date: `${y}/${m}/${d}`, time };
  }
  // حالت پیش‌فرض: خروجی خالی
  return { date: '', time: '' };
}

// TypeScript declaration for jalaali-js
declare module 'jalaali-js';