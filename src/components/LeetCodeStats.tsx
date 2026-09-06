import React, { useEffect, useState } from 'react';

interface ProgressProps {
  value: number;
  max: number;
  label: string;
  color: 'cyan' | 'purple' | 'green';
  labelColor: string;
}

const CircularProgress = ({ value, max, label, color, labelColor }: ProgressProps) => {
  const [progress, setProgress] = useState(0);
  const percentage = (progress / max) * 100;
  
  const strokeColor = color === 'cyan' 
    ? '#00f3ff' 
    : color === 'purple' 
      ? '#b500ff' 
      : '#00ff66';

  // Animate on load
  useEffect(() => {
    const timer = setTimeout(() => {
      setProgress(value);
    }, 300);
    return () => clearTimeout(timer);
  }, [value]);
  
  return (
    <div className="flex flex-col items-center justify-center relative" role="figure" aria-label={`${label}: ${progress} of ${max}`}>
      <svg className="w-32 h-32" viewBox="0 0 128 128" aria-hidden="true">
        <circle cx="64" cy="64" r="54" stroke="rgba(255,255,255,0.05)" strokeWidth="8" fill="transparent" />
        <g style={{ transformBox: 'fill-box' as any, transformOrigin: 'center' }}>
          <circle 
            cx="64" cy="64" r="54" 
            stroke={strokeColor} 
            strokeWidth="8" 
            fill="transparent" 
            strokeDasharray="339.29" 
            strokeDashoffset={339.29 - (339.29 * percentage) / 100}
            strokeLinecap="round"
            className="transition-[stroke-dashoffset] duration-1000 ease-out"
            style={{ filter: `drop-shadow(0 0 6px ${strokeColor}40)`, transform: 'rotate(-90deg)' }}
          />
        </g>
      </svg>
      <div className="absolute flex flex-col items-center justify-center">
        <span className="text-2xl font-bold tabular-nums">{progress}</span>
      </div>
      <span className={`mt-4 font-mono text-sm font-semibold uppercase tracking-wider ${labelColor}`}>
        {label}
      </span>
    </div>
  );
};

export default function LeetCodeStats() {
  return (
    <div className="flex flex-col sm:flex-row gap-8 justify-around items-center w-full py-8">
      <CircularProgress value={124} max={200} label="Easy" color="cyan" labelColor="text-[#00f3ff]" />
      <CircularProgress value={85} max={150} label="Medium" color="purple" labelColor="text-[#b500ff]" />
      <CircularProgress value={15} max={50} label="Hard" color="green" labelColor="text-[#00ff66]" />
    </div>
  );
}
