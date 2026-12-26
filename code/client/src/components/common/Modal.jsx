import { useEffect, useId, useRef } from 'react';
import { X } from 'lucide-react';

const SIZE_CLASSES = {
  sm: 'max-w-md',
  md: 'max-w-xl',
  lg: 'max-w-2xl',
  xl: 'max-w-4xl',
  full: 'max-w-6xl'
};

export const Modal = ({
  isOpen,
  onClose,
  title,
  subtitle,
  size = 'lg',
  theme = 'dark',
  closeOnBackdrop = true,
  footer,
  children,
  className = ''
}) => {
  const dialogRef = useRef(null);
  const titleId = useId();
  const isDark = theme === 'dark';

  useEffect(() => {
    const node = dialogRef.current;
    if (!node) return;
    if (isOpen) {
      if (!node.open) node.showModal();
    } else if (node.open) {
      node.close();
    }
  }, [isOpen]);

  useEffect(() => {
    const node = dialogRef.current;
    if (!node || !closeOnBackdrop) return undefined;

    let pressedOutside = false;
    const isOutside = (e) => {
      const r = node.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    const onDown = (e) => {
      pressedOutside = isOutside(e);
    };
    const onUp = (e) => {
      if (pressedOutside && isOutside(e)) {
        onClose?.();
      }
      pressedOutside = false;
    };

    node.addEventListener('pointerdown', onDown);
    node.addEventListener('pointerup', onUp);
    return () => {
      node.removeEventListener('pointerdown', onDown);
      node.removeEventListener('pointerup', onUp);
    };
  }, [closeOnBackdrop, onClose]);

  if (!isOpen) return null;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={title ? titleId : undefined}
      onCancel={(e) => {
        e.preventDefault();
        onClose?.();
      }}
      className={`m-auto w-[calc(100vw-2rem)] ${SIZE_CLASSES[size] || SIZE_CLASSES.lg} rounded-2xl border p-0 shadow-2xl backdrop:bg-slate-950/75 backdrop:backdrop-blur-xs overflow-hidden ${
        isDark
          ? 'bg-slate-900 border-slate-800 text-slate-100'
          : 'bg-white border-slate-200 text-slate-900'
      } ${className}`}
    >
      <div className="flex flex-col max-h-[88vh]">
        {(title || onClose) && (
          <div
            className={`px-5 py-4 border-b flex items-start justify-between gap-4 shrink-0 ${
              isDark ? 'border-slate-800 bg-slate-900/95' : 'border-slate-200 bg-slate-50/70'
            }`}
          >
            <div className="min-w-0">
              {title && (
                <h1
                  id={titleId}
                  className={`text-base font-bold truncate ${
                    isDark ? 'text-white' : 'text-slate-900'
                  }`}
                >
                  {title}
                </h1>
              )}
              {subtitle && (
                <p className={`text-xs mt-0.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                  {subtitle}
                </p>
              )}
            </div>
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Đóng hộp thoại"
                className={`p-1.5 rounded-xl transition-colors cursor-pointer shrink-0 ${
                  isDark
                    ? 'text-slate-400 hover:text-white hover:bg-slate-800'
                    : 'text-slate-500 hover:text-slate-900 hover:bg-slate-200/70'
                }`}
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
          </div>
        )}

        <div className="p-5 overflow-y-auto scrollbar-thin flex-1">{children}</div>

        {footer && (
          <div
            className={`px-5 py-3.5 border-t flex flex-wrap items-center justify-end gap-2.5 shrink-0 ${
              isDark ? 'border-slate-800 bg-slate-950/60' : 'border-slate-200 bg-slate-50'
            }`}
          >
            {footer}
          </div>
        )}
      </div>
    </dialog>
  );
};

export default Modal;
