import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";

export default function Modal({ isOpen, onClose, title, icon: Icon, children, size = "md" }) {
  const maxWidths = {
    sm: "max-w-sm",
    compact: "max-w-[31rem]",
    md: "max-w-2xl",
    lg: "max-w-4xl",
  };

  const [mounted, setMounted] = useState(isOpen);
  const [active, setActive] = useState(false);

  useEffect(() => {
    let timer;
    let raf1;
    let raf2;

    if (isOpen) {
      setMounted(true);
      document.body.style.overflow = "hidden";

      raf1 = requestAnimationFrame(() => {
        raf2 = requestAnimationFrame(() => {
          setActive(true);
        });
      });
    } else {
      setActive(false);

      timer = setTimeout(() => {
        setMounted(false);
        document.body.style.overflow = "unset";
      }, 240);
    }

    return () => {
      cancelAnimationFrame(raf1);
      cancelAnimationFrame(raf2);
      clearTimeout(timer);
      document.body.style.overflow = "unset";
    };
  }, [isOpen]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape" && isOpen) {
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!mounted) return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      className={`
        fixed inset-0 z-[60]
        flex items-center justify-center
        p-4 overflow-y-auto
        bg-slate-900/55 backdrop-blur-xs
        transition-opacity duration-200 ease-out
        ${active ? "opacity-100" : "opacity-0 pointer-events-none"}
      `}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`
          bg-white
          rounded
          shadow-2xl
          w-full
          ${maxWidths[size]}
          max-h-[88vh]
          overflow-hidden
          flex flex-col
          will-change-[transform,opacity]
          transition-[transform,opacity]
          duration-250
          ease-[cubic-bezier(0.22,1,0.36,1)]
          ${
            active
              ? "opacity-100 translate-y-0 scale-100"
              : "opacity-0 translate-y-3 scale-95"
          }
        `}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-white sticky top-0 z-10">
          <div className="flex items-center gap-2.5 min-w-0">
            {Icon && (
              <div className="w-8 h-8 rounded bg-[#870d4c]/10 flex items-center justify-center shrink-0">
                <Icon size={16} className="text-[#870d4c]" aria-hidden="true" />
              </div>
            )}
            <h3 className="font-bold text-slate-800 text-lg truncate">
              {title}
            </h3>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="
              text-slate-400
              hover:text-slate-700
              hover:bg-slate-100
              transition-all
              duration-200
              p-2
              rounded
            "
          >
            <X size={20} />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto">
          {children}
        </div>
      </div>
    </div>,
    document.body
  );
}