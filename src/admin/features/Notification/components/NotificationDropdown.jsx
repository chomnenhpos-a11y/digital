import React from 'react';
import { IoNotifications } from "react-icons/io5";
import { Filter, ShoppingBag, AlertTriangle, AlertCircle } from 'lucide-react';
import { useNotifications } from '../hooks/useNotification';
import { useTranslation } from "react-i18next";

export default function NotificationDropdown() {
  const { t } = useTranslation();
  const {
    isOpen,
    dropdownRef,
    activeTab,
    setActiveTab,
    typeFilter,
    setTypeFilter,
    filteredNotifications,
    unreadCount,
    markAllAsRead,
    toggleDropdown,
    handleNotificationClick
  } = useNotifications();

  // Helper for relative time (frontend-only fallback)
  const getRelativeTime = (dateString) => {
    if (!dateString) return '';
    const diffInSeconds = Math.floor((new Date() - new Date(dateString)) / 1000);
    
    if (diffInSeconds < 60) return t('notifications.justNow');
    const diffInMinutes = Math.floor(diffInSeconds / 60);
    if (diffInMinutes < 60) return `${diffInMinutes} ${t('notifications.minutesAgo')}`;
    const diffInHours = Math.floor(diffInMinutes / 60);
    if (diffInHours < 24) return `${diffInHours} ${t('notifications.hoursAgo')}`;
    const diffInDays = Math.floor(diffInHours / 24);
    if (diffInDays === 1) return t('notifications.yesterday');
    return `${diffInDays} ${t('notifications.daysAgo')}`;
  };

  const renderIcon = (type) => {
    switch(type) {
      case 'order': return <ShoppingBag className="text-[#870d4c] dark:!text-white" size={20} />;
      case 'low_stock': return <AlertTriangle className="text-amber-600" size={20} />;
      case 'out_of_stock': return <AlertCircle className="text-red-700" size={20} />;
      default: return <IoNotifications className="text-slate-500 dark:!text-white" size={20} />;
    }
  };

  const getIconBg = (type) => {
    switch (type) {
      case 'order':
        return 'bg-[#f9acd960] dark:bg-[#5092D5]';
      case 'low_stock':
        return 'bg-amber-100';
      case 'out_of_stock':
        return 'bg-red-100';
      default:
        return 'bg-slate-100 dark:bg-slate-600';
    }
  };

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Bell Trigger Button using IoNotifications */}
      <button
        type="button"
        onClick={toggleDropdown}
        className="relative inline-flex items-center justify-center w-9 h-9 rounded border border-slate-200 bg-white text-slate-600 hover:bg-[#870d4c]/10 hover:text-[#9d1159] hover:border-[#870d4c]/30 transition-colors cursor-pointer shrink-0"
        aria-label="Notifications"
      >
        <IoNotifications size={18} />
        {unreadCount > 0 && (
          <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-[#9d1159] dark:bg-[#5092D5] rounded ring-2 ring-white dark:ring-[#122842]"></span>
        )}
      </button>

      {/* Pop-up Card */}
      {isOpen && (
        <div className="absolute right-0 mt-3 w-80 md:w-96 bg-white border border-slate-200 dark:border-[#3A6899] rounded shadow-xl z-50 overflow-hidden flex flex-col">
          
          {/* Header */}
          <div className="flex items-center justify-between px-5 pt-5 pb-3">
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">{t('notifications.title')}</h3>
            <button
              onClick={markAllAsRead}
              className="text-xs font-semibold text-[#870d4c] hover:text-[#9d1159] dark:text-[#6fb0f0] dark:hover:text-[#9ac9f7] transition-colors cursor-pointer"
            >
              {t('notifications.markAllAsRead')}
            </button>
          </div>

          {/* Status Tabs */}
          <div className="flex items-center justify-between px-5 border-b border-slate-100 dark:border-[#224368]">
            <div className="flex gap-6 text-sm font-medium">
              <button
                onClick={() => setActiveTab('all')}
                className={`pb-3 border-b-2 transition-colors cursor-pointer ${
                  activeTab === 'all'
                    ? 'border-slate-900 text-slate-900 dark:border-[#5092D5] dark:text-white font-semibold'
                    : 'border-transparent text-slate-400 hover:text-slate-600 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                {t('notifications.all')}
              </button>
              <button
                onClick={() => setActiveTab('unread')}
                className={`pb-3 border-b-2 transition-colors flex items-center gap-1.5 cursor-pointer ${
                  activeTab === 'unread'
                    ? 'border-slate-900 text-slate-900 dark:border-[#5092D5] dark:text-white font-semibold'
                    : 'border-transparent text-slate-400 hover:text-slate-600 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                {t('notifications.unread')}
                {unreadCount > 0 && (
                  <span className="bg-[#fcfafb] text-slate-600 dark:bg-[#5092D5] dark:text-white px-1.5 py-0.5 rounded text-xs font-semibold">
                    {unreadCount}
                  </span>
                )}
              </button>
              <button
                onClick={() => setActiveTab('read')}
                className={`pb-3 border-b-2 transition-colors flex items-center gap-1.5 cursor-pointer ${
                  activeTab === 'read'
                    ? 'border-slate-900 text-slate-900 dark:border-[#5092D5] dark:text-white font-semibold'
                    : 'border-transparent text-slate-400 hover:text-slate-600 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                {t('notifications.read')}
              </button>
            </div>
            <div className="text-slate-400 pb-3 flex items-center gap-1">
              <Filter size={16} />
            </div>
          </div>

          {/* Type Filters */}
          <div className="px-5 py-3 flex gap-2 overflow-x-auto whitespace-nowrap border-b border-slate-100 dark:border-[#224368]">
            {[
              { id: 'all', label: t('notifications.all') },
              { id: 'order', label: t('notifications.orders') },
              { id: 'low_stock', label: t('notifications.lowStock') },
              { id: 'out_of_stock', label: t('notifications.outOfStock') }
            ].map(filter => (
              <button
                key={filter.id}
                onClick={() => setTypeFilter(filter.id)}
                className={`px-3 py-1 text-xs font-medium rounded transition-colors shrink-0 cursor-pointer ${
                  typeFilter === filter.id 
                    ? 'bg-slate-800 text-white dark:bg-[#5092D5] dark:text-white' 
                    : 'bg-[#fcfafb] text-slate-600 hover:bg-slate-200 dark:bg-[#193554] dark:text-slate-200 dark:hover:bg-[#234870]'
                }`}
              >
                {filter.label}
              </button>
            ))}
          </div>

          {/* List */}
          <div className="max-h-[350px] overflow-y-auto divide-y divide-slate-100 dark:divide-[#224368]">
            {filteredNotifications.length > 0 ? (
              filteredNotifications.map((item) => (
                <div
                  key={item.id}
                  onClick={() => handleNotificationClick(item)}
                  className={`flex items-start gap-3 px-4 py-2.5 hover:bg-pink-400/20 dark:hover:bg-[#1E3F66] transition-colors cursor-pointer ${
                    !item.read ? 'bg-[#fcfafb]/60 dark:bg-[#163150]' : 'dark:bg-[#122842]'
                  }`}
                >
                  <div className={`w-10 h-10 rounded shrink-0 flex items-center justify-center ${getIconBg(item.type)}`}>
                    {renderIcon(item.type)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-slate-900 dark:text-white font-semibold">
                      {item.type === 'order' && t('notifications.newOrder')}
                      {item.type === 'low_stock' && t('notifications.lowStock')}
                      {item.type === 'out_of_stock' && t('notifications.outOfStock')}
                    </p>
                    <p className="text-xs text-slate-600 mt-0.5 truncate">
                      {item.type === 'order' && `${item.orderNo} - $${item.totalAmount}`}
                      {item.type === 'low_stock' && `${item.name} (${t('notifications.onlyItemsLeft').replace('{{count}}', item.stockQuantity)})`}
                      {item.type === 'out_of_stock' && `${item.name} - ${t('notifications.outOfStockMessage')}`}
                    </p>
                    <span className="text-[11px] text-slate-400 dark:text-slate-300/80 mt-1 block">
                      {getRelativeTime(item.createdAt)}
                    </span>
                  </div>
                  {!item.read && (
                    <span className="w-2.5 h-2.5 bg-[#9d1159] dark:bg-[#5092D5] rounded shrink-0 self-center mt-1"></span>
                  )}
                </div>
              ))
            ) : (
              <div className="py-12 text-center text-slate-400 text-sm">
                {t('notifications.empty')}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}