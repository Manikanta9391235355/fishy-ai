import React from 'react';

interface FishyLogoProps {
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  withText?: boolean;
  className?: string;
}

export const FishyLogo: React.FC<FishyLogoProps> = ({
  size = 'md',
  withText = false,
  className = '',
}) => {
  const sizeMap = {
    xs: { box: 20, icon: 16, font: 'text-xs' },
    sm: { box: 28, icon: 20, font: 'text-sm' },
    md: { box: 32, icon: 22, font: 'text-base' },
    lg: { box: 40, icon: 28, font: 'text-lg' },
    xl: { box: 52, icon: 36, font: 'text-2xl' },
  };

  const { box, font } = sizeMap[size];

  return (
    <div className={`inline-flex items-center gap-2 select-none ${className}`}>
      {/* Abstract, minimal geometric fish icon */}
      <svg
        width={box}
        height={box}
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="flex-shrink-0 transition-transform duration-200 hover:scale-105"
      >
        <rect
          width="32"
          height="32"
          rx="9"
          className="fill-ocean-600 dark:fill-ocean-500"
        />
        {/* Streamlined geometric fish curve */}
        <path
          d="M7.5 16C11.5 11 18.5 11 23.5 16C18.5 21 11.5 21 7.5 16Z"
          fill="white"
          fillOpacity="0.96"
        />
        {/* Sleek fin */}
        <path d="M22.5 16L27 12.5V19.5L22.5 16Z" fill="white" fillOpacity="0.96" />
        {/* Geometric eye */}
        <circle cx="12" cy="16" r="1.5" className="fill-ocean-700 dark:fill-ocean-600" />
      </svg>

      {withText && (
        <span
          className={`font-semibold tracking-tight text-[#202123] dark:text-[#ECECEC] ${font}`}
        >
          Fishy AI
        </span>
      )}
    </div>
  );
};
