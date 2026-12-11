import React from 'react';
import { ToastMessage } from '../types/chess';
import { CheckCircle2, Info, AlertTriangle, XCircle } from 'lucide-react';

interface ToastContainerProps {
  toasts: ToastMessage[];
}

export const ToastContainer: React.FC<ToastContainerProps> = ({ toasts }) => {
  if (toasts.length === 0) return null;

  return (
    <div className="fixed top-14 left-1/2 -translate-x-1/2 lg:top-auto lg:left-auto lg:translate-x-0 lg:bottom-5 lg:right-5 z-50 flex flex-col gap-2 w-[90vw] max-w-xs pointer-events-none">
      {toasts.map((t) => {
        const icon =
          t.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-[#81B64C] shrink-0" />
          ) : t.type === 'warning' ? (
            <AlertTriangle className="w-4 h-4 text-[#F7C631] shrink-0" />
          ) : t.type === 'error' ? (
            <XCircle className="w-4 h-4 text-[#CA3431] shrink-0" />
          ) : (
            <Info className="w-4 h-4 text-[#1BADA6] shrink-0" />
          );

        return (
          <div
            key={t.id}
            className="bg-[#262421] border border-white/15 text-white px-4 py-2.5 rounded-xl shadow-2xl flex items-center gap-2.5 text-sm font-medium pointer-events-auto"
          >
            {icon}
            <span className="truncate">{t.text}</span>
          </div>
        );
      })}
    </div>
  );
};
