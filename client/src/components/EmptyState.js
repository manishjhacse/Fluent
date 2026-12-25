'use client';

import React from 'react';
import { HelpCircle } from 'lucide-react';
import { motion } from 'framer-motion';

export default function EmptyState({
  icon: Icon = HelpCircle,
  title = "No Records Available",
  description = "No entries match your search criteria. Begin a new mock interview session to add records.",
  actionText,
  onActionClick
}) {
  return (
    <div className="bg-white rounded-3xl p-8 md:p-12 border border-bone text-center flex flex-col items-center justify-center space-y-5 max-w-lg mx-auto w-full relative overflow-hidden shadow-sm">

      <motion.div
        animate={{ y: [0, -4, 0] }}
        transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
        className="w-16 h-16 rounded-2xl bg-cobalt-light border border-cobalt-pale flex items-center justify-center shadow-sm"
      >
        <Icon className="h-8 w-8 text-cobalt" />
      </motion.div>

      <div className="space-y-2">
        <h4 className="text-xl font-semibold tracking-tight text-navy">{title}</h4>
        <p className="text-sm text-steel max-w-sm mx-auto leading-relaxed font-medium">{description}</p>
      </div>

      {actionText && onActionClick && (
        <button
          onClick={onActionClick}
          className="px-6 py-3 rounded-xl text-sm font-semibold text-white bg-cobalt hover:bg-cobalt-hover transition-all cursor-pointer shadow-sm"
        >
          {actionText}
        </button>
      )}
    </div>
  );
}
