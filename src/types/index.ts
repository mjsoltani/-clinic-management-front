export interface Customer {
  id: string;
  fileNumber: string;
  fullName: string;
  gender: 'مرد' | 'زن' | 'نامشخص';
  maritalStatus: 'مجرد' | 'متاهل';
  birthDate: string;
  age: number;
  description: string;
  province: string;
  city: string;
  address: string;
  phoneNumber: string;
  national_code?: string;
  createdAt?: string;
  sessionCount?: number; // تعداد جلسات از API
  account_balance?: number; // مانده حساب
}

export interface Session {
  id: string;
  user_id: string; // ID بیمار مرتبط
  session_type_id: number; // ID عددی نوع جلسه
  cost: number;
  description: string;
  start_time: string; // Unix timestamp string
  end_time: string;   // Unix timestamp string
  patient_name?: string;
  patient_phone_number?: string;
  patient_gender?: string;
  session_type_name?: string;
  session_type_default_price?: number;
}

export interface SessionFormData {
  user_id: string;
  session_type_id: number;
  cost: number;
  description: string;
  start_time: string; // Unix timestamp string
  end_time: string;   // Unix timestamp string
}

export interface SessionFilter {
  codeNO?: string;
  sessionDate?: string;
  price?: number;
  userNO?: string;
  sessionType?: 'PrivateSession' | 'PublicSession';
}

export interface Payment {
  id: string;
  customerNO: string;
  paymentDate: string;
  amount: number;
  description: string;
  createdAt: string;
}

export interface PaymentFormData {
  customerNO: string;
  paymentDate: string;
  amount: number;
  description: string;
}

export interface User {
  id: string;
  username: string;
  name: string;
  role: string;
}

export interface AuthContextType {
  user: User | null;
  login: (username: string, password: string) => Promise<boolean>;
  logout: () => void;
  isLoading: boolean;
}

export interface Settings {
  sessionType: 'PrivateSession' | 'PublicSession';
  basePrice: number;
}

export interface CostType {
  ID: string;
  name: string;
}

export interface Cost {
  id: string;
  cost_date: string; // میلادی (YYYY-MM-DD HH:MM:SS)
  service_type_id: number; // CostType ID
  amount: number;
  description: string;
  file_path?: string | null;
}