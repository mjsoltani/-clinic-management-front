import React, { useState, useEffect } from 'react';
import { Customer, Session, Payment, SessionFormData, PaymentFormData } from '../../types';
import Header from '../Layout/Header';
import Sidebar from '../Layout/Sidebar';
import CustomerList from '../Customers/CustomerList';
import CustomerForm from '../Customers/CustomerForm';
import SessionList from '../Sessions/SessionList';
import SessionForm from '../Sessions/SessionForm';
import PaymentList from '../Payments/PaymentList';
import PaymentForm from '../Payments/PaymentForm';
import Settings from '../Settings/Settings';
import CostsList from '../Costs/CostsList';
import { getAllCustomers, createSession, createPayment, updatePayment, updateSession } from '../../utils/api';

const Dashboard: React.FC = () => {
  const [activeTab, setActiveTab] = useState('customers');
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | undefined>();

  // گوش دادن به تغییرات hash
  useEffect(() => {
    const handleHashChange = () => {
      const hash = window.location.hash.replace('#', '');
      if (hash && ['customers', 'sessions', 'payments', 'costs', 'settings'].includes(hash)) {
        setActiveTab(hash);
      }
    };

    // بررسی hash اولیه
    handleHashChange();

    // گوش دادن به تغییرات hash
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const [isCustomerFormOpen, setIsCustomerFormOpen] = useState(false);
  const [isSessionFormOpen, setIsSessionFormOpen] = useState(false);
  const [isPaymentFormOpen, setIsPaymentFormOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [editingSession, setEditingSession] = useState<Session | null>(null);
  const [editingPayment, setEditingPayment] = useState<Payment | null>(null);
  const [refreshCustomers, setRefreshCustomers] = useState<number>(0);
  const [refreshSessions, setRefreshSessions] = useState<number>(0);

  const handleAddCustomer = () => {
    setEditingCustomer(null);
    setIsCustomerFormOpen(true);
  };

  const handleEditCustomer = (customer: Customer) => {
    setEditingCustomer(customer);
    setIsCustomerFormOpen(true);
  };

  const handleSaveCustomer = async (customerData: Omit<Customer, 'id' | 'createdAt'>) => {
    try {
      if (editingCustomer) {
        // ویرایش بیمار
        await import('../../utils/api').then(api => api.editCustomer({
          id: Number(customerData.fileNumber),
          Name: customerData.fullName,
          Desc: customerData.description,
          Sex: customerData.gender === 'مرد' ? 'Male' : customerData.gender === 'زن' ? 'Female' : 'Unknown',
          Marriage: customerData.maritalStatus === 'متاهل' ? 'متاهل' : 'مجرد',
          birthdate: customerData.birthDate,
          age: customerData.age,
          phone_number: customerData.phoneNumber,
          province: customerData.province,
          city: customerData.city,
          address: customerData.address,
          ...(customerData.national_code ? { national_code: customerData.national_code } : {}),
        }));
      } else {
        // افزودن بیمار جدید
        await import('../../utils/api').then(api => api.addCustomer({
          Name: customerData.fullName,
          Desc: customerData.description,
          Sex: customerData.gender === 'مرد' ? 'Male' : customerData.gender === 'زن' ? 'Female' : 'Unknown',
          Marriage: customerData.maritalStatus === 'متاهل' ? 'متاهل' : 'مجرد',
          birthdate: customerData.birthDate,
          age: customerData.age,
          phone_number: customerData.phoneNumber,
          province: customerData.province,
          city: customerData.city,
          address: customerData.address,
          ...(customerData.national_code ? { national_code: customerData.national_code } : {}),
        }));
      }
      // Trigger refresh
      setRefreshCustomers(Date.now());
    } catch (error) {
      console.error('Error saving customer:', error);
      // Don't close the modal on error, let the form handle the error display
      throw error; // Re-throw to let the form handle it
    }
  };



  const handleAddSession = () => {
    setEditingSession(null);
    setIsSessionFormOpen(true);
  };

  const handleEditSession = (session: Session) => {
    setEditingSession(session);
    setIsSessionFormOpen(true);
  };

  const handleSaveSession = async (sessionData: SessionFormData & { id?: string }) => {
    try {
      if (editingSession && editingSession.id) {
        await updateSession(editingSession.id, sessionData);
      } else {
        await createSession(sessionData);
      }
      // Use a more stable approach for refresh
      setRefreshSessions(Date.now());
      setIsSessionFormOpen(false);
    } catch (error) {
      console.error('Error saving session:', error);
      alert('خطا در ذخیره جلسه');
    }
  };

  const handleAddPayment = () => {
    setEditingPayment(null);
    setIsPaymentFormOpen(true);
  };

  const handleEditPayment = (payment: Payment) => {
    setEditingPayment(payment);
    setIsPaymentFormOpen(true);
  };

  const handleSavePayment = async (paymentData: PaymentFormData) => {
    try {
      if (editingPayment) {
        // Update existing payment
        await updatePayment({
          id: editingPayment.id,
          patient_id: paymentData.customerNO,
          payment_type_id: '1', // Default payment type
          amount: paymentData.amount.toString(),
          payment_date: paymentData.paymentDate,
          description: paymentData.description
        });
      } else {
        // Create new payment
        await createPayment({
          patient_id: paymentData.customerNO,
          payment_type_id: '1', // Default payment type
          amount: paymentData.amount.toString(),
          payment_date: paymentData.paymentDate,
          description: paymentData.description
        });
      }
      
      setIsPaymentFormOpen(false);
      // You might want to refresh the payment list here
    } catch (error) {
      console.error('Error saving payment:', error);
      alert('خطا در ذخیره پرداخت');
    }
  };

  // تابع برای رفتن به تب جلسات با انتخاب بیمار
  const handleGoToSessionsTab = (customerId?: string) => {
    setSelectedCustomerId(customerId);
    setActiveTab('sessions');
  };

  const renderContent = () => {
    switch (activeTab) {
      case 'customers':
        return (
          <CustomerList
            onAddCustomer={handleAddCustomer}
            onEditCustomer={handleEditCustomer}
            refresh={refreshCustomers}
            onGoToSessionsTab={handleGoToSessionsTab}
          />
        );
      case 'sessions':
        return <SessionList 
          onGoToSessionsTab={() => setActiveTab('sessions')} 
          selectedCustomerId={selectedCustomerId}
          onCustomerSelected={() => setSelectedCustomerId(undefined)}
        />;
      case 'payments':
        return <PaymentList />;
      case 'costs':
        return <CostsList />;
      case 'settings':
        return <Settings />;
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      
      <div className="flex">
        <Sidebar activeTab={activeTab} onTabChange={setActiveTab} />
        
        <main className="flex-1 p-8">
          {renderContent()}
        </main>
      </div>

      {/* Customer Form Modal */}
      <CustomerForm
        isOpen={isCustomerFormOpen}
        onClose={() => setIsCustomerFormOpen(false)}
        customer={editingCustomer}
        onSave={handleSaveCustomer}
      />

      <footer className="w-full text-center py-3 bg-gray-100 border-t text-gray-600 text-sm mt-8">
        تهیه شده توسط شرکت ارمغان گستر نسخه v 0.1
      </footer>
    </div>
  );
};

export default Dashboard;