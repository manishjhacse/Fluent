'use client';

import React, { createContext, useContext, useState, useCallback, useRef } from 'react';

/* ─── Context ────────────────────────────────────────────────────────────── */

const ToastContext = createContext(null);

/* ─── Icons ──────────────────────────────────────────────────────────────── */

function CheckIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
      <path d="M2.5 7L5.5 10.5L11.5 3.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  );
}

function XCircleIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
      <path d="M4.5 4.5L9.5 9.5M9.5 4.5L4.5 9.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
    </svg>
  );
}

function AlertIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
      <path d="M7 2L13 12H1L7 2Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round"/>
      <path d="M7 5.5V8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
      <circle cx="7" cy="10" r="0.75" fill="currentColor"/>
    </svg>
  );
}

function InfoIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
      <circle cx="7" cy="7" r="5.5" stroke="currentColor" strokeWidth="1.5"/>
      <path d="M7 6.5V10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
      <circle cx="7" cy="4.5" r="0.75" fill="currentColor"/>
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
      <path d="M1 1L9 9M9 1L1 9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
    </svg>
  );
}

/* ─── Config ─────────────────────────────────────────────────────────────── */

const TYPE_CONFIG = {
  success: { iconClass: 'bg-success-light text-success', progressClass: 'bg-success', Icon: CheckIcon, duration: 4000 },
  error:   { iconClass: 'bg-error-light text-error',     progressClass: 'bg-error',   Icon: XCircleIcon, duration: 5000 },
  warning: { iconClass: 'bg-warning-light text-warning', progressClass: 'bg-warning', Icon: AlertIcon, duration: 4500 },
  info:    { iconClass: 'bg-info-light text-info',       progressClass: 'bg-info',    Icon: InfoIcon, duration: 4000 },
};

/* ─── Individual Notification ─────────────────────────────────────────────── */

function NotifItem({ id, type, title, desc, onRemove }) {
  const config = TYPE_CONFIG[type] || TYPE_CONFIG.info;
  const { Icon } = config;
  const [exiting, setExiting] = React.useState(false);

  const handleRemove = useCallback(() => {
    setExiting(true);
    setTimeout(() => onRemove(id), 200);
  }, [id, onRemove]);

  React.useEffect(() => {
    const timer = setTimeout(handleRemove, config.duration);
    return () => clearTimeout(timer);
  }, [handleRemove, config.duration]);

  return (
    <div
      className={`bg-white border border-bone rounded-2xl shadow-xl overflow-hidden pointer-events-auto transition-all duration-200 animate-[slide-in-right_0.25s_cubic-bezier(0.34,1.56,0.64,1)_both] ${
        exiting ? 'opacity-0 translate-x-5' : ''
      }`}
      role="alert"
      aria-live="polite"
    >
      <div className="flex items-start gap-3 px-4 py-3.5">
        <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${config.iconClass}`}>
          <Icon />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-[14px] font-semibold text-navy leading-tight">{title}</p>
          {desc && <p className="text-[12px] text-steel mt-0.5 leading-relaxed">{desc}</p>}
        </div>
        <button
          className="bg-transparent border-none cursor-pointer text-steel-light p-1 rounded flex items-center justify-center shrink-0 transition-colors hover:text-navy hover:bg-surface-3"
          onClick={handleRemove}
          aria-label="Dismiss"
        >
          <CloseIcon />
        </button>
      </div>
      <div className="h-0.5 bg-bone">
        <div
          className={`h-full rounded-sm origin-left animate-[progress-drain_linear_forwards] ${config.progressClass}`}
          style={{ animationDuration: `${config.duration}ms` }}
        />
      </div>
    </div>
  );
}

/* ─── Toast Portal ───────────────────────────────────────────────────────── */

export function Toaster() {
  const ctx = useContext(ToastContext);
  if (!ctx) return null;
  const { toasts, removeToast } = ctx;

  return (
    <div
      className="fixed top-4 right-4 z-[9999] flex flex-col gap-2.5 max-w-[360px] w-[calc(100%_-_2rem)] pointer-events-none"
      aria-label="Notifications"
    >
      {toasts.map((t) => (
        <NotifItem key={t.id} {...t} onRemove={removeToast} />
      ))}
    </div>
  );
}

/* ─── Provider ───────────────────────────────────────────────────────────── */

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const idRef = useRef(0);

  const addToast = useCallback((type, title, desc) => {
    const id = ++idRef.current;
    setToasts((prev) => [...prev, { id, type, title, desc }]);
    return id;
  }, []);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  return (
    <ToastContext.Provider value={{ toasts, addToast, removeToast }}>
      {children}
    </ToastContext.Provider>
  );
}

/* ─── Hook ───────────────────────────────────────────────────────────────── */

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
}

/* ─── Default export (imperative API) ───────────────────────────────────── */

let _addToast = null;

export function _setToastFn(fn) { _addToast = fn; }

const toast = {
  success: (title, desc) => _addToast?.('success', title, desc),
  error:   (title, desc) => _addToast?.('error',   title, desc),
  warning: (title, desc) => _addToast?.('warning', title, desc),
  info:    (title, desc) => _addToast?.('info',    title, desc),
};

function ToastBridge() {
  const { addToast } = useToast();
  React.useEffect(() => { _setToastFn(addToast); return () => _setToastFn(null); }, [addToast]);
  return null;
}

export function ToasterWithBridge() {
  return (
    <>
      <ToastBridge />
      <Toaster />
    </>
  );
}

export default toast;
