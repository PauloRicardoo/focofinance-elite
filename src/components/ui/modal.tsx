// FocoFinance - Modal Component
import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
  className?: string;
}

export function Modal({ isOpen, onClose, title, children, className }: ModalProps) {
  const modalRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      modalRef.current?.focus();
    } else {
      document.body.style.overflow = '';
    }

    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };

    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby={title ? 'modal-title' : undefined}
    >
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-background/80 backdrop-blur-sm animate-fade-in"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Modal content - with safe area padding for mobile navigation */}
      <div
        ref={modalRef}
        tabIndex={-1}
        className={cn(
          'relative w-full sm:max-w-lg max-h-[85vh] sm:max-h-[90vh] overflow-hidden flex flex-col',
          'bg-card rounded-t-2xl sm:rounded-2xl border border-border',
          'animate-slide-up sm:animate-scale-in',
          'shadow-card focus:outline-none',
          'mb-16 sm:mb-0', // Extra margin bottom for mobile nav
          className
        )}
      >
        {/* Header */}
        {title && (
          <div className="sticky top-0 bg-card/95 backdrop-blur-sm border-b border-border px-4 py-3 flex items-center justify-between shrink-0 z-10">
            <h2 id="modal-title" className="font-display font-semibold text-lg">
              {title}
            </h2>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-muted transition-colors"
              aria-label="Fechar"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        )}

        {/* Body - scrollable with safe bottom padding */}
        <div className="p-4 pb-8 overflow-y-auto flex-1">{children}</div>
      </div>
    </div>
  );
}
