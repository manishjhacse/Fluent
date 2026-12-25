'use client';

import React from 'react';

export default function LoadingSkeleton({ type = 'card', count = 1 }) {
  const renderSkeleton = () => {
    switch (type) {
      case 'table-row':
        return (
          <div className="flex items-center justify-between py-4 border-b border-bone animate-pulse w-full">
            <div className="space-y-2 flex-1">
              <div className="h-4 bg-surface-3 rounded w-1/3 border border-bone" />
              <div className="h-3 bg-surface-3/60 rounded w-1/4" />
            </div>
            <div className="h-9 bg-surface-3 rounded-xl w-24 border border-bone" />
          </div>
        );
      case 'list-item':
        return (
          <div className="flex items-center gap-3.5 py-3.5 animate-pulse w-full">
            <div className="h-11 w-11 bg-surface-3 rounded-xl border border-bone" />
            <div className="space-y-2 flex-1">
              <div className="h-4 bg-surface-3 rounded w-1/2 border border-bone" />
              <div className="h-3 bg-surface-3/60 rounded w-1/3" />
            </div>
          </div>
        );
      case 'chart':
        return (
          <div className="w-full h-64 bg-white border border-bone rounded-3xl p-6 flex flex-col justify-between animate-pulse">
            <div className="h-4 bg-surface-3 rounded w-1/4 border border-bone" />
            <div className="flex items-end gap-1 sm:gap-3 h-40">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="flex-1 bg-surface-3 border border-bone rounded-t-xl" style={{ height: `${20 + i * 15}%` }} />
              ))}
            </div>
          </div>
        );
      case 'card':
      default:
        return (
          <div className="bg-white rounded-3xl p-6 border border-bone space-y-5 animate-pulse w-full relative shadow-sm">
            <div className="flex justify-between items-center">
              <div className="h-4 bg-surface-3 rounded w-1/3 border border-bone" />
              <div className="h-3 bg-surface-3/60 rounded w-12" />
            </div>
            <div className="space-y-2.5">
              <div className="h-4 bg-surface-3 rounded w-full border border-bone" />
              <div className="h-4 bg-surface-3 rounded w-5/6 border border-bone" />
              <div className="h-4 bg-surface-3/60 rounded w-2/3" />
            </div>
            <div className="pt-2 flex gap-3">
              <div className="h-10 bg-surface-3 rounded-xl w-28 border border-bone" />
              <div className="h-10 bg-surface-3/60 rounded-xl w-20" />
            </div>
          </div>
        );
    }
  };

  return (
    <div className="w-full space-y-4">
      {[...Array(count)].map((_, index) => (
        <React.Fragment key={index}>
          {renderSkeleton()}
        </React.Fragment>
      ))}
    </div>
  );
}
