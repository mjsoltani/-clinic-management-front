import React from 'react';
import { Users, Calendar, CreditCard, Settings, DollarSign } from 'lucide-react';

interface SidebarProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
}

const Sidebar: React.FC<SidebarProps> = ({ activeTab, onTabChange }) => {
  const menuItems = [
    { id: 'customers', label: 'مدیریت بیماران', icon: Users },
    { id: 'sessions', label: 'مدیریت جلسات', icon: Calendar },
    { id: 'payments', label: 'مدیریت پرداخت‌ها', icon: CreditCard },
    { id: 'costs', label: 'مدیریت هزینه‌ها', icon: DollarSign },
    { id: 'settings', label: 'تنظیمات', icon: Settings },
  ];

  return (
    <aside className="w-64 bg-gray-50 border-l border-gray-200 min-h-screen" dir="rtl">
      <nav className="mt-8">
        <div className="px-4">
          <ul className="space-y-2">
            {menuItems.map((item) => {
              const Icon = item.icon;
              return (
                <li key={item.id}>
                  <button
                    onClick={() => onTabChange(item.id)}
                    className={`w-full flex items-center px-4 py-3 text-sm font-medium rounded-lg transition-colors ${
                      activeTab === item.id
                        ? 'bg-blue-100 text-blue-700 border-l-4 border-blue-700'
                        : 'text-gray-700 hover:bg-gray-100'
                    }`}
                  >
                    <Icon className="ml-3 w-5 h-5" />
                    {item.label}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </nav>
    </aside>
  );
};

export default Sidebar;