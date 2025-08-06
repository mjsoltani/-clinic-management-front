// Helper function to get API URL
function getApiUrl(path: string): string {
  // In development, use proxy
  if (import.meta.env.DEV) {
    return `/api${path}`;
  }
  // In production, use direct URL
  return `https://n8n.monises.com${path}`;
}

// Helper function to get default headers
function getDefaultHeaders(): HeadersInit {
  return {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  };
}

// Helper function for CORS requests
async function fetchWithCors(url: string, options: RequestInit = {}) {
  const defaultOptions: RequestInit = {
    mode: 'cors',
    credentials: 'omit',
    headers: getDefaultHeaders(),
    ...options,
  };
  
  return fetch(url, defaultOptions);
}

export async function addCustomer(data: {
  Name: string;
  phone_number: string;
  Sex: string;
  age: number;
  national_code?: string;
  Desc?: string;
  Marriage: string;
  birthdate: string; // Jalali date string like '1377/10/16'
  province?: string;
  city?: string;
  address?: string;
}) {
  const response = await fetch(getApiUrl('/webhook/add-customer'), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    const errorText = await response.text();
    console.error('Add customer error response:', errorText);
    throw new Error(`Failed to add customer: ${response.status} ${response.statusText}`);
  }

  // Check if response has content
  const contentType = response.headers.get('content-type');
  if (contentType && contentType.includes('application/json')) {
    try {
      return await response.json();
    } catch (error) {
      console.error('Failed to parse JSON response:', error);
      // Return a success object if the operation was successful but response is not JSON
      return { success: true, message: 'Customer added successfully' };
    }
  } else {
    // If response is not JSON, check if it's successful
    const text = await response.text();
    console.log('Add customer response (non-JSON):', text);
    return { success: true, message: text || 'Customer added successfully' };
  }
}

export async function getAllCustomers() {
  const response = await fetch('https://n8n.monises.com/webhook/listOfAllCustomers');
  if (!response.ok) {
    const errorText = await response.text();
    console.error('Get customers error response:', errorText);
    throw new Error(`Failed to fetch customers: ${response.status} ${response.statusText}`);
  }

  try {
    return await response.json();
  } catch (error) {
    console.error('Failed to parse customers JSON response:', error);
    throw new Error('Failed to parse customers data');
  }
}

export async function editCustomer(data: {
  id: number; // Required for MySQL UPDATE
  Name: string;
  phone_number: string;
  Sex: string;
  age: number;
  national_code?: string;
  Desc?: string;
  Marriage: string;
  birthdate: string; // Jalali date string like '1377/10/16'
  province?: string;
  city?: string;
  address?: string;
}) {
  const response = await fetch('https://n8n.monises.com/webhook/edit-customer', {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    const errorText = await response.text();
    console.error('Edit customer error response:', errorText);
    throw new Error(`Failed to edit customer: ${response.status} ${response.statusText}`);
  }

  // Check if response has content
  const contentType = response.headers.get('content-type');
  if (contentType && contentType.includes('application/json')) {
    try {
      return await response.json();
    } catch (error) {
      console.error('Failed to parse JSON response:', error);
      // Return a success object if the operation was successful but response is not JSON
      return { success: true, message: 'Customer updated successfully' };
    }
  } else {
    // If response is not JSON, check if it's successful
    const text = await response.text();
    console.log('Edit customer response (non-JSON):', text);
    return { success: true, message: text || 'Customer updated successfully' };
  }
}

export async function deleteCustomer(id: number) {
  const response = await fetch(`https://n8n.monises.com/webhook/delete-customer/?id=${id}`, {
    method: 'DELETE',
  });

  if (!response.ok) {
    const errorText = await response.text();
    console.error('Delete customer error response:', errorText);
    throw new Error(`Failed to delete customer: ${response.status} ${response.statusText}`);
  }

  // Check if response has content
  const contentType = response.headers.get('content-type');
  if (contentType && contentType.includes('application/json')) {
    try {
      return await response.json();
    } catch (error) {
      console.error('Failed to parse JSON response:', error);
      // Return a success object if the operation was successful but response is not JSON
      return { success: true, message: 'Customer deleted successfully' };
    }
  } else {
    // If response is not JSON, check if it's successful
    const text = await response.text();
    console.log('Delete customer response (non-JSON):', text);
    return { success: true, message: text || 'Customer deleted successfully' };
  }
}

export async function getOneCustomer(id: number) {
  const response = await fetch(`https://n8n.monises.com/webhook-test/GetOneUser/${id}`);
  if (!response.ok) {
    const errorText = await response.text();
    console.error('Get one customer error response:', errorText);
    throw new Error(`Failed to fetch customer: ${response.status} ${response.statusText}`);
  }

  try {
    return await response.json();
  } catch (error) {
    console.error('Failed to parse customer JSON response:', error);
    throw new Error('Failed to parse customer data');
  }
}

// تابع کمکی برای تست API
export async function testAPI() {
  try {
    console.log('Testing API connectivity...');
    
    // Test basic connectivity first
    const response = await fetch('https://n8n.monises.com/webhook/listOfAllCustomers', {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json',
      },
    });
    
    console.log('API Test - Status:', response.status);
    console.log('API Test - Status Text:', response.statusText);
    console.log('API Test - Headers:', Object.fromEntries(response.headers.entries()));
    
    if (!response.ok) {
      const errorText = await response.text();
      console.error('API Test - Error Response:', errorText);
      return { 
        success: false, 
        error: `HTTP ${response.status}: ${response.statusText}`,
        details: errorText 
      };
    }
    
    const text = await response.text();
    console.log('API Test - Raw Response:', text);
    
    if (!text.trim()) {
      return { 
        success: true, 
        data: 'Empty response (but successful)',
        message: 'API responded with empty content'
      };
    }
    
    try {
      const json = JSON.parse(text);
      return { success: true, data: json };
    } catch (e) {
      console.log('API Test - Non-JSON response:', text);
      return { 
        success: true, 
        data: text,
        message: 'Response is not JSON but successful'
      };
    }
  } catch (error) {
    console.error('API Test - Network Exception:', error);
    return { 
      success: false, 
      error: error instanceof Error ? error.message : String(error),
      type: 'network_error'
    };
  }
}


// SESSION APIs (NEW, MySQL/n8n)

export async function getAllSessions() {
  const response = await fetch('https://n8n.monises.com/webhook/GetAllSessions');
  if (!response.ok) {
    throw new Error('Failed to fetch sessions');
  }
  return response.json();
}

export async function getSessionsByPatientId(patientId: string) {
  const response = await fetch(`https://n8n.monises.com/webhook/GetTheSessions?UserNO=${patientId}`);
  if (!response.ok) {
    throw new Error('Failed to fetch patient sessions');
  }
  return response.json();
}

export async function getOneSession(id: string) {
  const response = await fetch(`https://n8n.monises.com/webhook/GetTheSessions?id=${id}`);
  if (!response.ok) {
    throw new Error('Failed to fetch session');
  }
  return response.json();
}

export async function createSession(data: {
  user_id: string;
  session_type_id: number;
  cost: number;
  description: string;
  start_time: string;
  end_time: string;
}) {
  const response = await fetch('https://n8n.monises.com/webhook/Create', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(data),
  });
  if (!response.ok) {
    throw new Error('Failed to create session');
  }
  return response.json();
}

export async function updateSession(id: string, data: {
  user_id: string;
  session_type_id: number;
  cost: number;
  description: string;
  start_time: string;
  end_time: string;
  patient_name?: string;
  patient_phone_number?: string;
  patient_gender?: string;
  session_type_default_price?: number;
}) {
  // ساخت URL با query parameters
  const url = new URL('https://n8n.monises.com/webhook/Session');
  url.searchParams.append('id', id);
  url.searchParams.append('SessionTime', data.start_time);
  url.searchParams.append('SessionEndTime', data.end_time);
  url.searchParams.append('cost', data.cost.toString());
  url.searchParams.append('description', data.description || 'null');
  url.searchParams.append('patient_id', data.user_id);
  
  if (data.patient_name) {
    url.searchParams.append('patient_name', data.patient_name);
  }
  if (data.patient_phone_number) {
    url.searchParams.append('patient_phone_number', data.patient_phone_number);
  }
  if (data.patient_gender) {
    url.searchParams.append('patient_gender', data.patient_gender);
  }
  if (data.session_type_default_price) {
    url.searchParams.append('session_type_default_price', data.session_type_default_price.toString());
  }
  url.searchParams.append('session_type', data.session_type_id.toString());

  console.log('Update session URL:', url.toString());
  
  const response = await fetch(url.toString(), {
    method: 'PATCH',
  });
  
  if (!response.ok) {
    throw new Error('Failed to update session');
  }
  
  // بررسی اینکه آیا پاسخ JSON است یا نه
  const contentType = response.headers.get('content-type');
  if (contentType && contentType.includes('application/json')) {
    return response.json();
  } else {
    // اگر JSON نیست، متن پاسخ را برگردان
    const text = await response.text();
    console.log('Update session response:', text);
    return { success: true, message: text };
  }
}

export async function deleteSession(id: string) {
  const response = await fetch(`https://n8n.monises.com/webhook/session`, {
    method: 'DELETE',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ id }),
  });
  if (!response.ok) {
    throw new Error('Failed to delete session');
  }
  
  // بررسی اینکه آیا پاسخ JSON است یا نه
  const contentType = response.headers.get('content-type');
  if (contentType && contentType.includes('application/json')) {
    return response.json();
  } else {
    // اگر JSON نیست، متن پاسخ را برگردان
    const text = await response.text();
    console.log('Delete session response:', text);
    return { success: true, message: text };
  }
}

// Payment Types
export async function getPaymentTypes() {
  const response = await fetch('https://n8n.monises.com/webhook/PaymentTypes');
  if (!response.ok) throw new Error('Failed to fetch payment types');
  return response.json();
}

export async function addOrUpdatePaymentType(data: { name: string; id?: string }) {
  const response = await fetchWithCors(getApiUrl(`/webhook/PaymentTypes`), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      name: data.name,
      ...(data.id && { id: data.id }),
    }),
  });
  if (!response.ok) throw new Error('Failed to save payment type');
  return response.json();
}

export async function deletePaymentType(id: string) {
  const response = await fetchWithCors(getApiUrl(`/webhook/payment-setting`), {
    method: 'DELETE',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ id }),
  });
  if (!response.ok) throw new Error('Failed to delete payment type');
  return response.json();
}

// Payments CRUD
export async function getPayments() {
  const response = await fetch('https://n8n.monises.com/webhook/Read-payment');
  if (!response.ok) throw new Error('Failed to fetch payments');
  return response.json();
}

export async function getPaymentById(id: string) {
  const response = await fetch(`https://n8n.monises.com/webhook/Read-payment?id=${id}`);
  if (!response.ok) throw new Error('Failed to fetch payment');
  return response.json();
}

export async function createPayment(data: {
  patient_id: string;
  payment_type_id: string;
  amount: string;
  payment_date: string;
  description: string;
  file_path?: string;
}) {
  const response = await fetch('https://n8n.monises.com/webhook/Create-payment', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!response.ok) throw new Error('Failed to create payment');
  return response.json();
}

export async function updatePayment(data: {
  id: string;
  patient_id: string;
  payment_type_id: string;
  amount: string;
  payment_date: string;
  description: string;
  file_path?: string;
}) {
  const response = await fetch('https://n8n.monises.com/webhook/update_payment', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!response.ok) throw new Error('Failed to update payment');
  return response.json();
}

export async function deletePayment(id: string) {
  const response = await fetch(`https://n8n.monises.com/webhook/Delete-payment/${id}`, {
    method: 'DELETE',
  });
  if (!response.ok) throw new Error('Failed to delete payment');
  return response.json();
}

// SESSION TYPES (service_types, type='session')
export async function getSessionTypes() {
  const response = await fetch('https://n8n.monises.com/webhook/Settings');
  if (!response.ok) {
    throw new Error('Failed to fetch session types');
  }
  const data = await response.json();
  // Filter for session types if needed
  return Array.isArray(data) ? data : [];
}
export async function getSessionTypeById(id: string) {
  const response = await fetch(`https://n8n.monises.com/webhook/Settings/${id}`);
  if (!response.ok) throw new Error('Failed to fetch session type');
  return response.json();
}
export async function addOrUpdateSessionType(data: { name: string; default_price?: string; id?: string }) {
  const formData = new FormData();
  if (data.id) formData.append('id', data.id);
  formData.append('name', data.name);
  formData.append('type', 'session');
  formData.append('default_price', data.default_price ?? '');
  const response = await fetch('https://n8n.monises.com/webhook/Settings', {
    method: 'POST',
    body: formData,
  });
  if (!response.ok) throw new Error('Failed to save session type');
  return response.json();
}
export async function deleteSessionType(id: string) {
  const response = await fetchWithCors(getApiUrl(`/webhook/Setting/?id=${id}`), {
    method: 'DELETE',
  });
  if (!response.ok) throw new Error('Failed to delete session type');
  return response.json();
}
// COST TYPES (service_types, type='cost')
export async function getCostTypes() {
  const response = await fetch('https://n8n.monises.com/webhook/Costs');
  if (!response.ok) throw new Error('Failed to fetch cost types');
  const data = await response.json();
  
  if (Array.isArray(data)) {
    return data;
  }
  return [];
}
export async function getCostTypeById(id: string) {
  const response = await fetch(`https://n8n.monises.com/webhook/Costs/${id}`);
  if (!response.ok) throw new Error('Failed to fetch cost type');
  return response.json();
}
export async function addOrUpdateCostType(data: { name: string; id?: string }) {
  const formData = new FormData();
  if (data.id) formData.append('id', data.id);
  formData.append('name', data.name);
  formData.append('type', 'cost');
  // default_price ارسال نشود
  const response = await fetch('https://n8n.monises.com/webhook/Costs', {
    method: 'POST',
    body: formData,
  });
  if (!response.ok) throw new Error('Failed to save cost type');
  return response.json();
}
export async function deleteCostType(id: string) {
  const response = await fetchWithCors(getApiUrl(`/webhook/Cost/?id=${id}`), {
    method: 'DELETE',
  });
  if (!response.ok) throw new Error('Failed to delete cost type');
  return response.json();
}
// حذف هزینه واقعی (Actual Cost Entry)
export async function deleteActualCost(id: string) {
  const response = await fetchWithCors(getApiUrl(`/webhook/MainCosts/?id=${id}`), {
    method: 'DELETE',
  });
  if (!response.ok) throw new Error('Failed to delete actual cost');
  return response.json();
} 

// COST ENTRIES (actual costs)
export async function getAllCosts() {
  const response = await fetch('https://n8n.monises.com/webhook/MainCosts');
  if (!response.ok) throw new Error('Failed to fetch costs');
  return response.json();
}
export async function getCostById(id: string) {
  const response = await fetch(`https://n8n.monises.com/webhook/MainCosts/${id}`);
  if (!response.ok) throw new Error('Failed to fetch cost entry');
  return response.json();
}
export async function addCost(data: {
  service_type_id: number;
  amount: number;
  description: string;
  file?: File | null;
}) {
  const formData = new FormData();
  formData.append('CostType', String(data.service_type_id));
  formData.append('Price', String(data.amount));
  formData.append('Description', data.description);
  if (data.file) formData.append('File', data.file);
  // CostDate ارسال نشود
  const response = await fetch('https://n8n.monises.com/webhook/MainCosts', {
    method: 'POST',
    body: formData,
  });
  if (!response.ok) throw new Error('Failed to add cost entry');
  return response.json();
}
export async function updateCost(data: {
  id: string;
  service_type_id: number;
  amount: number;
  description: string;
  cost_date?: string;
  file?: File | null;
}) {
  const formData = new FormData();
  formData.append('id', data.id);
  formData.append('CostType', String(data.service_type_id));
  formData.append('Price', String(data.amount));
  formData.append('Description', data.description);
  if (data.cost_date) formData.append('CostDate', data.cost_date); // فقط هنگام ویرایش
  if (data.file) formData.append('File', data.file);
  const response = await fetch('https://n8n.monises.com/webhook/MainCosts', {
    method: 'PUT',
    body: formData,
  });
  if (!response.ok) throw new Error('Failed to update cost entry');
  return response.json();
} 

// تابع کمکی برای تست API add-customer
export async function testAddCustomerAPI() {
  try {
    console.log('Testing add-customer API...');
    
    const testData = {
      Name: 'تست بیمار',
      phone_number: '09123456789',
      Sex: 'Male',
      age: 25,
      Desc: 'تست API',
      Marriage: 'مجرد',
      birthdate: '1377/01/01',
      province: 'تهران',
      city: 'تهران',
      address: 'آدرس تست',
      national_code: '1234567890'
    };
    
    const response = await fetch('https://n8n.monises.com/webhook/add-customer', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(testData),
    });
    
    console.log('Add Customer API Test - Status:', response.status);
    console.log('Add Customer API Test - Status Text:', response.statusText);
    console.log('Add Customer API Test - Headers:', Object.fromEntries(response.headers.entries()));
    
    if (!response.ok) {
      const errorText = await response.text();
      console.error('Add Customer API Test - Error Response:', errorText);
      return { 
        success: false, 
        error: `HTTP ${response.status}: ${response.statusText}`,
        details: errorText 
      };
    }
    
    const text = await response.text();
    console.log('Add Customer API Test - Raw Response:', text);
    
    if (!text.trim()) {
      return { 
        success: true, 
        data: 'Empty response (but successful)',
        message: 'Add customer API responded with empty content'
      };
    }
    
    try {
      const json = JSON.parse(text);
      return { success: true, data: json };
    } catch (e) {
      console.log('Add Customer API Test - Non-JSON response:', text);
      return { 
        success: true, 
        data: text,
        message: 'Add customer response is not JSON but successful'
      };
    }
  } catch (error) {
    console.error('Add Customer API Test - Network Exception:', error);
    return { 
      success: false, 
      error: error instanceof Error ? error.message : String(error),
      type: 'network_error'
    };
  }
} 