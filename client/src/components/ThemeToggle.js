'use client';

import React, { useEffect, useState } from 'react';
import { Sun, Moon, Laptop } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

function applyTheme(t) {
  let targetTheme = t;
  if (t === 'system') {
    const mql = window.matchMedia('(prefers-color-scheme: dark)');
    targetTheme = mql.matches ? 'dark' : 'light';
  }

  document.documentElement.setAttribute('data-theme', targetTheme);
  if (targetTheme === 'dark') {
    document.documentElement.classList.add('dark');
    document.documentElement.classList.remove('light');
  } else {
    document.documentElement.classList.remove('dark');
    document.documentElement.classList.add('light');
  }
}

export default function ThemeToggle() {
  const [theme, setTheme] = useState('light');
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const savedTheme = localStorage.getItem('theme') || 'light';
      setTheme(savedTheme);
      applyTheme(savedTheme);
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  const selectTheme = (newTheme) => {
    setTheme(newTheme);
    localStorage.setItem('theme', newTheme);
    applyTheme(newTheme);
    setIsOpen(false);
  };

  return (
    <div className="relative">
      <motion.button
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
        onClick={() => setIsOpen(!isOpen)}
        className="p-2 rounded-lg border border-bone-dark bg-white hover:bg-surface-3 transition-all duration-200 cursor-pointer text-steel hover:text-navy flex items-center justify-center"
        aria-label="Toggle visual theme"
      >
        {theme === 'dark' && <Moon className="h-4 w-4 text-cobalt" />}
        {theme === 'light' && <Sun className="h-4 w-4 text-cobalt" />}
        {theme === 'system' && <Laptop className="h-4 w-4 text-steel" />}
      </motion.button>

      <AnimatePresence>
        {isOpen && (
          <>
            <div className="fixed inset-0 z-40" onClick={() => setIsOpen(false)} />

            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
              className="absolute right-0 mt-3 w-36 rounded-xl border border-bone bg-white p-1.5 z-50 flex flex-col gap-0.5 shadow-lg"
            >
              {[
                { name: 'light', icon: Sun, label: 'Light', color: 'text-cobalt' },
                { name: 'dark', icon: Moon, label: 'Dark', color: 'text-cobalt' },
                { name: 'system', icon: Laptop, label: 'System', color: 'text-steel' }
              ].map((opt) => {
                const Icon = opt.icon;
                const active = theme === opt.name;
                return (
                  <button
                    key={opt.name}
                    onClick={() => selectTheme(opt.name)}
                    className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer text-left ${
                      active
                        ? 'bg-cobalt-light text-cobalt'
                        : 'text-steel hover:bg-surface-3 hover:text-navy'
                    }`}
                  >
                    <Icon className={`h-3.5 w-3.5 ${opt.color}`} />
                    {opt.label}
                  </button>
                );
              })}
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
