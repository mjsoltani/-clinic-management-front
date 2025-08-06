import React, { useState, useEffect } from 'react';
import { Customer } from '../../types';
import { calculateAge, getTodayJalali, jalaliDateTimeToTimestamp, timestampToJalaliDateTime } from '../../utils/dateUtils';
import Modal from '../ui/Modal';
import Button from '../ui/Button';
import Input from '../ui/Input';
import Select from '../ui/Select';
import DatePicker from '../ui/DatePicker';
import { addCustomer, getAllCustomers, editCustomer, testAPI, testAddCustomerAPI } from '../../utils/api';

interface CustomerFormProps {
  isOpen: boolean;
  onClose: () => void;
  customer?: Customer | null;
  onSave: (customerData: Omit<Customer, 'id' | 'createdAt'>) => void;
}

const CustomerForm: React.FC<CustomerFormProps> = ({ isOpen, onClose, customer, onSave }) => {
  const [formData, setFormData] = useState({
    fileNumber: '',
    fullName: '',
    gender: '' as 'مرد' | 'زن' | 'نامشخص' | '',
    maritalStatus: '' as 'مجرد' | 'متاهل' | '',
    birthDate: '',
    description: '',
    province: '',
    city: '',
    address: '',
    phoneNumber: '',
    national_code: ''
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');
  const [allFileNumbers, setAllFileNumbers] = useState<string[]>([]);

  useEffect(() => {
    if (customer) {
      setFormData({
        fileNumber: customer.fileNumber,
        fullName: customer.fullName,
        gender: customer.gender,
        maritalStatus: customer.maritalStatus,
        birthDate: customer.birthDate || getTodayJalali(),
        description: customer.description,
        province: customer.province,
        city: customer.city,
        address: customer.address,
        phoneNumber: customer.phoneNumber,
        national_code: customer.national_code || ''
      });
    } else {
      getAllCustomers().then((data) => {
        const numbers = data.map((item: any) => String(item.id))
          .filter((n: string): n is string => !!n && /^\d+$/.test(n));
        setAllFileNumbers(numbers);
        const numList = numbers.map((n: string) => parseInt(n, 10)).filter((n: number) => !isNaN(n));
        let nextNumber = numList.length > 0 ? Math.max(...numList) + 1 : 17;
        // Ensure nextNumber is unique (skip any that exist)
        const numSet = new Set(numList);
        while (numSet.has(nextNumber)) {
          nextNumber++;
        }
        setFormData({
          fileNumber: String(nextNumber),
          fullName: '',
          gender: 'نامشخص',
          maritalStatus: 'مجرد',
          birthDate: '',
          description: '',
          province: '',
          city: '',
          address: '',
          phoneNumber: '',
          national_code: ''
        });
      });
    }
    setErrors({});
  }, [customer, isOpen]);

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.fullName.trim()) {
      newErrors.fullName = 'نام و نام خانوادگی الزامی است';
    }
    if (!formData.phoneNumber.trim()) {
      newErrors.phoneNumber = 'شماره تماس الزامی است';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSuccess('');
    setError('');
    
    if (!validateForm()) return;

    // Check for duplicate fileNumber (only for new patient)
    if (!customer && allFileNumbers.includes(formData.fileNumber)) {
      setError('شماره پرونده تکراری است. لطفاً شماره دیگری انتخاب کنید.');
      return;
    }

    setSubmitting(true);

    // Log the data being sent for debugging
    console.log('Sending customer data:', {
      customer,
      formData,
      isEdit: !!customer
    });

    try {
      // فقط تاریخ شمسی را به صورت رشته ذخیره و ارسال کن
      const birthDateStr = formData.birthDate;
      const customerData = {
        Name: formData.fullName,
        Desc: formData.description || '',
        Sex: formData.gender === 'مرد' ? 'Male' : formData.gender === 'زن' ? 'Female' : 'Unknown',
        Marriage: formData.maritalStatus === 'متاهل' ? 'متاهل' : 'مجرد',
        birthdate: birthDateStr || '',
        age: formData.birthDate ? calculateAge(formData.birthDate) : 0,
        phone_number: formData.phoneNumber,
        province: formData.province || '',
        city: formData.city || '',
        address: formData.address || '',
        national_code: formData.national_code || '',
      };

      if (customer) {
        // ویرایش بیمار: id باید ارسال شود
        await editCustomer({
          id: Number(formData.fileNumber),
          ...customerData,
        });
        setSuccess('بیمار با موفقیت ویرایش شد.');
      } else {
        // افزودن بیمار جدید: id ارسال نشود
        await addCustomer(customerData);
        setSuccess('بیمار با موفقیت افزوده شد.');
      }
      
      // Call onSave callback to trigger refresh
      onSave({
        fileNumber: formData.fileNumber,
        fullName: formData.fullName,
        gender: formData.gender || 'نامشخص',
        maritalStatus: formData.maritalStatus || 'مجرد',
        birthDate: formData.birthDate,
        description: formData.description,
        province: formData.province,
        city: formData.city,
        address: formData.address,
        phoneNumber: formData.phoneNumber,
        national_code: formData.national_code,
        age: formData.birthDate ? calculateAge(formData.birthDate) : 0,
      });
      
      // Close modal after successful save
      setTimeout(() => {
        onClose();
      }, 1500);
      
    } catch (error) {
      console.error('Failed to add/edit patient:', error);
      const errorMessage = error instanceof Error ? error.message : String(error);
      setError(customer ? 
        `ویرایش بیمار با خطا مواجه شد: ${errorMessage}` : 
        `افزودن بیمار با خطا مواجه شد: ${errorMessage}`
      );
    } finally {
      setSubmitting(false);
    }
  };

  const genderOptions = [
    { value: 'مرد', label: 'مرد' },
    { value: 'زن', label: 'زن' },
    { value: 'نامشخص', label: 'نامشخص' }
  ];

  const maritalStatusOptions = [
    { value: 'مجرد', label: 'مجرد' },
    { value: 'متاهل', label: 'متاهل' }
  ];

  // Static list of all provinces and major cities in Iran
  const provincesWithCities = [
    { province: 'آذربایجان شرقی', cities: ['تبریز', 'مراغه', 'مرند', 'اهر', 'بناب', 'شبستر', 'میانه', 'سراب', 'هادی‌شهر', 'ملکان', 'بستان‌آباد', 'جلفا', 'هریس', 'عجب‌شیر', 'آذرشهر', 'اسکو', 'ورزقان', 'کلیبر', 'خدا آفرین'] },
    { province: 'آذربایجان غربی', cities: ['ارومیه', 'خوی', 'میاندوآب', 'مهاباد', 'بوکان', 'سلماس', 'پیرانشهر', 'نقده', 'شاهین‌دژ', 'تکاب', 'سردشت', 'اشنویه', 'چایپاره', 'شوط', 'چالدران', 'پلدشت', 'ماکو'] },
    { province: 'اردبیل', cities: ['اردبیل', 'پارس‌آباد', 'مشگین‌شهر', 'خلخال', 'گرمی', 'بیله‌سوار', 'نمین', 'نیر', 'سرعین', 'کوثر', 'اصلاندوز'] },
    { province: 'اصفهان', cities: ['اصفهان', 'کاشان', 'خمینی‌شهر', 'نجف‌آباد', 'شاهین‌شهر', 'فلاورجان', 'مبارکه', 'زرین‌شهر', 'شهرضا', 'دهاقان', 'فریدن', 'فریدون‌شهر', 'نائین', 'اردستان', 'سمیرم', 'آران و بیدگل', 'تیران و کرون', 'برخوار', 'خوانسار', 'گلپایگان', 'لنجان', 'چادگان', 'بوئین و میاندشت'] },
    { province: 'البرز', cities: ['کرج', 'نظرآباد', 'طالقان', 'اشتهارد', 'فردیس', 'ماهدشت', 'کمال‌شهر', 'محمدشهر', 'گرمدره'] },
    { province: 'ایلام', cities: ['ایلام', 'دهلران', 'آبدانان', 'دره‌شهر', 'مهران', 'ایوان', 'ملکشاهی', 'چرداول', 'بدره', 'سیروان'] },
    { province: 'بوشهر', cities: ['بوشهر', 'دشتستان', 'تنگستان', 'دشتی', 'کنگان', 'گناوه', 'دیر', 'جم', 'عسلویه', 'دیلم'] },
    { province: 'تهران', cities: ['تهران', 'شهریار', 'اسلامشهر', 'دماوند', 'ورامین', 'ملارد', 'پاکدشت', 'بهارستان', 'قرچک', 'پیشوا', 'ری', 'قدس', 'رباط‌کریم', 'فیروزکوه', 'شمیرانات', 'باقرشهر', 'چهاردانگه', 'بومهن', 'پردیس', 'رودهن', 'آبسرد', 'آبعلی'] },
    { province: 'چهارمحال و بختیاری', cities: ['شهرکرد', 'بروجن', 'فارسان', 'لردگان', 'کوهرنگ', 'اردل', 'سامان', 'بن', 'کیار', 'سودجان', 'هفشجان'] },
    { province: 'خراسان جنوبی', cities: ['بیرجند', 'قائن', 'فردوس', 'نهبندان', 'سربیشه', 'طبس', 'درمیان', 'بشرویه', 'خوسف', 'زیرکوه'] },
    { province: 'خراسان رضوی', cities: ['مشهد', 'نیشابور', 'سبزوار', 'تربت حیدریه', 'قوچان', 'تایباد', 'کاشمر', 'چناران', 'تربت جام', 'خواف', 'درگز', 'گناباد', 'بردسکن', 'سرخس', 'طرقبه', 'فریمان', 'رشتخوار', 'خلیل‌آباد', 'مه‌ولات', 'باخرز', 'زاوه', 'فیروزه', 'جوین', 'جغتای', 'کلات', 'داورزن', 'بینالود'] },
    { province: 'خراسان شمالی', cities: ['بجنورد', 'اسفراین', 'شیروان', 'جاجرم', 'گرمه', 'مانه و سملقان', 'فاروج', 'راز و جرگلان'] },
    { province: 'خوزستان', cities: ['اهواز', 'آبادان', 'دزفول', 'بهبهان', 'خرمشهر', 'شوشتر', 'اندیمشک', 'ماهشهر', 'شادگان', 'ایذه', 'شوش', 'رامهرمز', 'امیدیه', 'رامشیر', 'حمیدیه', 'باوی', 'کارون', 'هندیجان', 'لالی', 'گتوند', 'مسجدسلیمان', 'بندر امام خمینی', 'سوسنگرد', 'هفتکل', 'آغاجاری'] },
    { province: 'زنجان', cities: ['زنجان', 'ابهر', 'خرمدره', 'ماهنشان', 'ایجرود', 'سلطانیه', 'طارم', 'دندی'] },
    { province: 'سمنان', cities: ['سمنان', 'شاهرود', 'دامغان', 'گرمسار', 'مهدی‌شهر', 'آرادان', 'سرخه', 'میامی'] },
    { province: 'سیستان و بلوچستان', cities: ['زاهدان', 'چابهار', 'ایرانشهر', 'خاش', 'سراوان', 'کنارک', 'زهک', 'میرجاوه', 'نیک‌شهر', 'هیرمند', 'دلگان', 'فنوج', 'قصرقند', 'سیب و سوران', 'بمپور', 'محمدان'] },
    { province: 'فارس', cities: ['شیراز', 'مرودشت', 'کازرون', 'جهرم', 'لار', 'فسا', 'داراب', 'نی‌ریز', 'سپیدان', 'استهبان', 'اقلید', 'آباده', 'ممسنی', 'زرین‌دشت', 'خرامه', 'کوار', 'سروستان', 'پاسارگاد', 'رستم', 'مهر', 'گراش', 'فراشبند', 'بیضا', 'بوانات', 'خنج', 'ارسنجان'] },
    { province: 'قزوین', cities: ['قزوین', 'الوند', 'آبیک', 'تاکستان', 'بوئین‌زهرا', 'محمدیه', 'محمودآباد نمونه', 'شال', 'سیردان', 'خرمدشت', 'آوج', 'رازمیان', 'اقبالیه'] },
    { province: 'قم', cities: ['قم', 'جعفریه', 'کهک', 'سلفچگان', 'دستجرد', 'قنوات'] },
    { province: 'کردستان', cities: ['سنندج', 'سقز', 'بانه', 'قروه', 'بیجار', 'کامیاران', 'دیواندره', 'مریوان', 'دهگلان', 'سروآباد'] },
    { province: 'کرمان', cities: ['کرمان', 'رفسنجان', 'جیرفت', 'سیرجان', 'بم', 'زرند', 'کهنوج', 'بردسیر', 'راور', 'عنبرآباد', 'منوجان', 'ریگان', 'فهرج', 'قلعه گنج', 'انار', 'ارزوئیه'] },
    { province: 'کرمانشاه', cities: ['کرمانشاه', 'اسلام‌آباد غرب', 'هرسین', 'سنقر', 'کنگاور', 'سرپل ذهاب', 'قصر شیرین', 'پاوه', 'جوانرود', 'گیلانغرب', 'صحنه', 'روانسر', 'ثلاث باباجانی', 'دالاهو'] },
    { province: 'کهگیلویه و بویراحمد', cities: ['یاسوج', 'گچساران', 'دهدشت', 'دوگنبدان', 'سی‌سخت', 'باشت', 'چرام', 'لنده', 'لیکک'] },
    { province: 'گلستان', cities: ['گرگان', 'گنبد کاووس', 'علی‌آباد', 'آق‌قلا', 'کردکوی', 'بندر ترکمن', 'کلاله', 'مینودشت', 'آزادشهر', 'رامیان', 'گمیشان', 'مراوه‌تپه', 'گالیکش'] },
    { province: 'گیلان', cities: ['رشت', 'لاهیجان', 'انزلی', 'آستارا', 'رودسر', 'تالش', 'فومن', 'صومعه‌سرا', 'آستانه اشرفیه', 'رضوانشهر', 'شفت', 'ماسال', 'املش', 'سیاهکل', 'رودبار', 'بندر کیاشهر'] },
    { province: 'لرستان', cities: ['خرم‌آباد', 'بروجرد', 'دورود', 'الیگودرز', 'کوهدشت', 'نورآباد', 'ازنا', 'الشتر', 'پلدختر', 'سپیددشت', 'چغلوندی', 'زاغه'] },
    { province: 'مازندران', cities: ['ساری', 'بابل', 'آمل', 'قائم‌شهر', 'بهشهر', 'بابلسر', 'نکا', 'محمودآباد', 'نور', 'تنکابن', 'جویبار', 'رامسر', 'فریدونکنار', 'عباس‌آباد', 'کلاردشت', 'سوادکوه', 'گلوگاه', 'سیمرغ', 'میاندرود', 'سلمان‌شهر', 'پل سفید'] },
    { province: 'مرکزی', cities: ['اراک', 'ساوه', 'خمین', 'محلات', 'دلیجان', 'شازند', 'تفرش', 'آشتیان', 'زرندیه', 'کمیجان', 'خنداب', 'فرمهین'] },
    { province: 'هرمزگان', cities: ['بندرعباس', 'بندر لنگه', 'میناب', 'قشم', 'حاجی‌آباد', 'رودان', 'پارسیان', 'جاسک', 'سیریک', 'ابوموسی', 'بستک', 'بندر خمیر', 'بندر چارک', 'کیش'] },
    { province: 'همدان', cities: ['همدان', 'ملایر', 'نهاوند', 'کبودرآهنگ', 'تویسرکان', 'اسدآباد', 'رزن', 'فامنین', 'بهار', 'قروه درجزین', 'لالجین'] },
    { province: 'یزد', cities: ['یزد', 'میبد', 'اردکان', 'بافق', 'ابرکوه', 'مهریز', 'اشکذر', 'تفت', 'خضرآباد', 'هرات', 'زارچ', 'بهاباد'] },
  ];

  const provinceOptions = provincesWithCities.map(p => ({ value: p.province, label: p.province }));
  const getCityOptions = (province: string) => {
    const found = provincesWithCities.find(p => p.province === province);
    return found ? found.cities.map(city => ({ value: city, label: city })) : [];
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={customer ? 'ویرایش بیمار' : 'افزودن بیمار جدید'}
      size="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-6" dir="rtl">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 md:gap-6">
          <Input
            label="کد ملی"
            value={formData.national_code || ''}
            onChange={(e) => setFormData({ ...formData, national_code: e.target.value })}
            placeholder="کد ملی بیمار (اختیاری)"
          />
          <Input
            label="نام و نام خانوادگی بیمار *"
            value={formData.fullName}
            onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
            error={errors.fullName}
            placeholder="نام کامل بیمار را وارد کنید"
          />

          <Input
            label="شماره پرونده بیمار"
            value={formData.fileNumber}
            onChange={(e) => setFormData({ ...formData, fileNumber: e.target.value })}
            placeholder="در صورت خالی بودن خودکار تولید می‌شود"
            disabled={!!customer}
          />
          <Input
            label="شماره تماس بیمار *"
            value={formData.phoneNumber}
            onChange={(e) => setFormData({ ...formData, phoneNumber: e.target.value })}
            error={errors.phoneNumber}
          />

          <Select
            label="جنسیت"
            value={formData.gender}
            onChange={(e) => setFormData({ ...formData, gender: e.target.value as 'مرد' | 'زن' | 'نامشخص' })}
            options={genderOptions}
          />

          <Select
            label="وضعیت تاهل"
            value={formData.maritalStatus}
            onChange={(e) => setFormData({ ...formData, maritalStatus: e.target.value as 'مجرد' | 'متاهل' })}
            options={maritalStatusOptions}
          />

          <DatePicker
            label="تاریخ تولد"
            value={formData.birthDate}
            onChange={(date) => setFormData({ ...formData, birthDate: date })}
          />

          <div className="flex items-center mt-2 sm:mt-0">
            <Input
              label="سن"
              value={formData.birthDate ? `${calculateAge(formData.birthDate)} سال` : ''}
              readOnly
              className="bg-gray-50"
            />
          </div>

          <Select
            label="استان"
            value={formData.province}
            onChange={e => setFormData({ ...formData, province: e.target.value, city: '' })}
            options={provinceOptions}
          />
          <Select
            label="شهر"
            value={formData.city}
            onChange={e => setFormData({ ...formData, city: e.target.value })}
            options={getCityOptions(formData.province)}
            disabled={!formData.province}
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            آدرس
          </label>
          <textarea
            value={formData.address}
            onChange={(e) => setFormData({ ...formData, address: e.target.value })}
            rows={3}
            className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 resize-none"
            placeholder="آدرس کامل..."
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            توضیحات
          </label>
          <textarea
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            rows={4}
            className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 resize-none"
            placeholder="توضیحات اضافی در مورد بیمار..."
          />
        </div>

        {success && <div className="bg-green-100 text-green-700 p-2 rounded">{success}</div>}
        {error && <div className="bg-red-100 text-red-700 p-2 rounded">{error}</div>}
        
        {/* Debug section - only show in development */}
        {process.env.NODE_ENV === 'development' && (
          <div className="bg-gray-100 p-2 rounded text-xs space-y-2">
            <div>
              <button
                type="button"
                onClick={async () => {
                  const result = await testAPI();
                  console.log('API Test from form:', result);
                  alert(`API Test: ${result.success ? 'Success' : 'Failed'}\n${result.error || JSON.stringify(result.data)}`);
                }}
                className="text-blue-600 underline mr-4"
              >
                تست API عمومی
              </button>
              <button
                type="button"
                onClick={async () => {
                  const result = await testAddCustomerAPI();
                  console.log('Add Customer API Test from form:', result);
                  alert(`Add Customer API Test: ${result.success ? 'Success' : 'Failed'}\n${result.error || JSON.stringify(result.data)}`);
                }}
                className="text-green-600 underline"
              >
                تست API افزودن بیمار
              </button>
            </div>
          </div>
        )}

        <div className="flex flex-col-reverse sm:flex-row justify-end sm:space-x-4 sm:space-x-reverse pt-6 border-t gap-2 sm:gap-0">
          <Button type="button" variant="secondary" onClick={onClose} disabled={submitting}>
            لغو
          </Button>
          <Button type="submit" disabled={submitting}>
            {submitting ? (
              <div className="flex items-center space-x-2 space-x-reverse">
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                <span>{customer ? 'در حال به‌روزرسانی...' : 'در حال ذخیره...'}</span>
              </div>
            ) : (
              customer ? 'به‌روزرسانی' : 'ذخیره'
            )}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default CustomerForm;