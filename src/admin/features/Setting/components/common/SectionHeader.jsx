import React from "react";

const SectionHeader = ({
  icon: Icon,
  title,
  description,
  badge = null,
  action = null,
  className = "mb-5",
}) => {
  return (
    <div
      className={`flex flex-wrap items-start justify-between gap-3${
        className ? ` ${className}` : ""
      }`}
    >
      <div className="flex items-start gap-3 min-w-0 flex-1">
        {Icon && (
          <div className="w-10 h-10 rounded bg-[#870d4c]/10 flex items-center justify-center shrink-0">
            <Icon size={19} className="text-[#870d4c]" aria-hidden="true" />
          </div>
        )}

        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm font-bold text-slate-900">{title}</h3>
            {badge}
          </div>

          {description && (
            <p className="text-xs text-slate-500 mt-1 leading-5">
              {description}
            </p>
          )}
        </div>
      </div>

      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
};

export default SectionHeader;
