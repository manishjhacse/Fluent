'use client';

import { scheduleLoad } from '@/services/scheduleLoad';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '../../../context/AuthContext.js';
import CommandRail from '../../../components/CommandRail.js';
import api from '../../../services/api.js';
import toast from '../../../components/Toaster.js';

export default function NotificationsPage() {
  const { isAuthenticated, loading: authLoading, setNotifCount } = useAuth();
  const router = useRouter();

  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchNotifications = async () => {
    try {
      const res = await api.get('/analytics/notifications');
      if (res.data?.data?.notifications) {
        const list = res.data.data.notifications;
        setNotifications(list);
      }
    } catch (error) {
      console.error('Failed to load notifications:', error);
      toast.error('Failed to load notifications', 'Could not retrieve inbox items.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push('/login');
    } else if (isAuthenticated) {
      return scheduleLoad(fetchNotifications);
    }
  }, [isAuthenticated, authLoading, router]);

  const handleMarkAsRead = async (id) => {
    try {
      await api.patch(`/analytics/notifications/${id}/read`);
      setNotifications(prev => prev.map(n => n._id === id ? { ...n, read: true, isRead: true } : n));
    } catch {
      toast.error('Could not mark this notification as read.');
    }
  };

  useEffect(() => {
    if (!loading) setNotifCount(notifications.filter(n => !n.read && !n.isRead).length);
  }, [notifications, loading, setNotifCount]);

  const handleMarkAllRead = async () => {
    const unread = notifications.filter((n) => !n.read);
    if (unread.length === 0) return;

    setNotifications((prev) => prev.map((n) => ({ ...n, read: true, isRead: true })));

    try {
      await Promise.all(unread.map((n) => api.patch(`/analytics/notifications/${n._id}/read`)));
      toast.success('All marked as read');
    } catch (error) {
      console.error('Failed to mark all read:', error);
      toast.error('Failed to mark all read');
      fetchNotifications();
    }
  };

  if (authLoading || loading) {
    return (
      <div className="workspace">
        <CommandRail />
        <div className="workspace-body">
          <div className="skeleton-shimmer h-[120px] rounded-3xl mb-6" />
          <div className="skeleton-shimmer h-[240px] rounded-3xl" />
        </div>
      </div>
    );
  }

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <div className="workspace">
      <CommandRail />

      <div className="workspace-body reading page-enter">
        {/* Header */}
        <div className="flex items-center justify-between mb-8 flex-wrap gap-4">
          <div>
            <p className="text-[12px] font-semibold text-steel tracking-[0.06em] uppercase mb-1.5">
              Inbox
            </p>
            <h1 className="font-display text-[40px] font-normal text-navy tracking-[-0.02em] leading-[1.1] flex items-center gap-3">
              Notifications
              {unreadCount > 0 && (
                <span className="inline-flex items-center px-2.5 py-0.5 text-xs font-sans font-semibold rounded-full bg-cobalt-light text-cobalt border border-cobalt-pale">
                  {unreadCount} New
                </span>
              )}
            </h1>
          </div>

          {unreadCount > 0 && (
            <button
              onClick={handleMarkAllRead}
              id="notif-mark-all-read"
              className="px-3.5 py-1.5 text-[12px] font-semibold rounded-lg bg-white text-navy border border-bone-dark cursor-pointer hover:bg-alabaster transition-colors"
            >
              Mark all as read
            </button>
          )}
        </div>

        {/* Notifications list */}
        <div className="flex flex-col gap-3">
          {notifications.map((notif) => (
            <div
              key={notif._id}
              onClick={() => !notif.read && handleMarkAsRead(notif._id)}
              className={`notice rounded-3xl p-5 border shadow-sm border-l-4 flex items-start gap-4 transition-all duration-150 ${
                notif.read
                  ? 'border-bone border-l-transparent bg-white cursor-default'
                  : 'border-bone border-l-cobalt bg-cobalt-light cursor-pointer'
              }`}
            >
              <div
                className={`w-9 h-9 rounded-xl border border-bone flex items-center justify-center shrink-0 ${
                  notif.read ? 'bg-surface-3 text-steel' : 'bg-white text-cobalt'
                }`}
              >
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                  <path d="M8 2C5.24 2 3 4.24 3 7V10L1.5 11.5H14.5L13 10V7C13 4.24 10.76 2 8 2Z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round"/>
                  <path d="M6.5 13.5C6.5 14.33 7.17 15 8 15C8.83 15 9.5 14.33 9.5 13.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/>
                </svg>
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-1 sm:gap-3 mb-2">
                  <h4 className="text-[14px] font-semibold text-navy">{notif.title}</h4>
                  <span className="text-[12px] text-steel">
                    {new Date(notif.createdAt).toLocaleDateString()}
                  </span>
                </div>
                <p className="text-[14px] text-steel leading-relaxed">
                  {notif.message}
                </p>
              </div>

              {!notif.read && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleMarkAsRead(notif._id);
                  }}
                  className="bg-transparent border-none text-cobalt text-[12px] font-semibold cursor-pointer p-1 shrink-0 hover:underline"
                >
                  Mark read
                </button>
              )}
            </div>
          ))}

          {notifications.length === 0 && (
            <div className="bg-white border border-bone rounded-3xl shadow-sm text-center py-16 px-8">
              <div className="w-12 h-12 rounded-2xl bg-surface-3 flex items-center justify-center mx-auto mb-4 text-steel">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                  <path d="M18 8C18 4.69 15.31 2 12 2C8.69 2 6 4.69 6 8V13L4 15H20L18 13V8Z" stroke="currentColor" strokeWidth="1.5"/>
                  <path d="M13.73 21C13.55 21.3 13.3 21.55 12.99 21.73C12.69 21.9 12.35 22 12 22C11.65 22 11.31 21.9 11.01 21.73C10.7 21.55 10.45 21.3 10.27 21" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                </svg>
              </div>
              <p className="text-[14px] font-semibold text-navy mb-1.5">
                Inbox is clear
              </p>
              <p className="text-[12px] text-steel">
                You have no notifications at this time.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
