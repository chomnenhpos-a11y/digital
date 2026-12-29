import React, { useEffect, useRef } from "react";

/**
 * FilterTabs / Category Filter Bar
 * Features:
 * - Clean rounded horizontal category filter buttons
 * - Automatic horizontal centering of the active tab
 * - Hidden scrollbars across all browsers
 * - Accessible ARIA tablist/tab semantics
 */
export default function FilterTabs({ tabs = [], activeTab, onChange }) {
  const scrollContainerRef = useRef(null);
  const tabButtonRefs = useRef({});

  useEffect(() => {
    if (!activeTab) return;
    const activeBtn = tabButtonRefs.current[activeTab];
    if (activeBtn && scrollContainerRef.current) {
      activeBtn.scrollIntoView({
        behavior: "smooth",
        inline: "center",
        block: "nearest",
      });
    }
  }, [activeTab]);

  const handleClick = (tabId) => {
    onChange?.(tabId);
  };

  return (
    <nav aria-label="Product categories" className="relative w-full">
      <div
        ref={scrollContainerRef}
        role="tablist"
        aria-orientation="horizontal"
        className="flex items-center gap-2 overflow-x-auto py-1 scroll-smooth no-scrollbar"
        style={{
          scrollbarWidth: "none",
          msOverflowStyle: "none",
          WebkitOverflowScrolling: "touch",
        }}
      >
        {tabs.map((tab, idx) => {
          const tabId =
            typeof tab === "object"
              ? tab.id !== undefined
                ? tab.id
                : tab.name
              : tab;
          const tabName = typeof tab === "object" ? tab.name : tab;
          const isActive = String(activeTab) === String(tabId);

          return (
            <button
              key={tabId || idx}
              ref={(el) => {
                if (el) tabButtonRefs.current[tabId] = el;
                else delete tabButtonRefs.current[tabId];
              }}
              role="tab"
              id={`category-tab-${tabId}`}
              aria-selected={isActive}
              tabIndex={isActive ? 0 : -1}
              type="button"
              onClick={() => handleClick(tabId)}
              className={`shrink-0 whitespace-nowrap rounded px-4 py-0.5 md:px-5 text-xs md:text-sm leading-khmer transition-all duration-200 select-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-700 dark:focus-visible:ring-[#5092D5] focus-visible:ring-offset-2 ${
                isActive
                  ? "bg-red-900 text-white border border-red-900 font-medium shadow-sm shadow-red-900/20 dark:bg-[#5092D5] dark:border-[#5092D5]"
                  : "bg-red-50/70 text-slate-700 border border-red-100 font-normal hover:bg-red-100 hover:text-red-950 hover:border-red-200 dark:bg-[#122842] dark:text-slate-100 dark:border-[#1F3D61] dark:hover:bg-[#1A3556] dark:hover:border-[#5092D5] dark:hover:text-white active:scale-[0.98]"
              }`}
            >
              <span className="truncate">{tabName}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
