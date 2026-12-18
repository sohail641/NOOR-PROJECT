import { type ReactNode } from 'react';

interface ButtonProps {
  children: ReactNode;
  onClick?: () => void;
  variant?: 'gold' | 'outline' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  disabled?: boolean;
  type?: 'button' | 'submit';
  className?: string;
  fullWidth?: boolean;
}

export function Button({
  children,
  onClick,
  variant = 'gold',
  size = 'md',
  disabled,
  type = 'button',
  className = '',
  fullWidth,
}: ButtonProps) {
  const base =
    'inline-flex items-center justify-center gap-2 rounded-[7px] font-semibold transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-noor-olive/70 disabled:opacity-45 disabled:cursor-not-allowed active:scale-[0.98]';
  const variants = {
    gold: 'bg-noor-amber border border-noor-amber text-noor-ink-primary shadow-sm hover:bg-[#473C33] hover:border-[#473C33] hover:text-[#FEC868]',
    outline:
      'border border-noor-border bg-noor-card text-noor-ink-primary hover:bg-[#ECF0DB] hover:border-[#8AA44C]',
    ghost: 'text-noor-ink-secondary hover:text-noor-ink-primary hover:bg-noor-ink-primary/8',
    danger: 'bg-noor-error/10 text-noor-error border border-noor-error/30 hover:bg-noor-error hover:text-white',
  };
  const sizes = {
    sm: 'px-3 py-1.5 text-xs',
    md: 'px-4 py-2.5 text-sm',
    lg: 'px-6 py-3 text-base',
  };
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`${base} ${variants[variant]} ${sizes[size]} ${fullWidth ? 'w-full' : ''} ${className}`}
    >
      {children}
    </button>
  );
}

interface CardProps {
  children: ReactNode;
  className?: string;
  onClick?: () => void;
}

export function Card({ children, className = '', onClick }: CardProps) {
  return (
    <div
      onClick={onClick}
      className={`rounded-[20px] border border-[#FDA769]/70 bg-noor-card p-5 shadow-[0_4px_14px_rgba(71,60,51,0.06)] transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:border-[#FDA769] hover:shadow-[0_10px_24px_rgba(71,60,51,0.10)] ${
        onClick ? 'group cursor-pointer hover:bg-noor-card-hover' : ''
      } ${className}`}
    >
      {children}
    </div>
  );
}

export function SectionTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-4 flex items-center justify-between gap-3">
      <h2 className="font-fraunces text-lg font-bold tracking-tight text-noor-ink-primary">{children}</h2>
      {action}
    </div>
  );
}

export function PageHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="font-fraunces text-2xl font-bold tracking-tight text-noor-ink-primary sm:text-[28px]">
          {title}
        </h1>
        {subtitle && <p className="mt-1 text-sm text-noor-ink-secondary">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export function ProgressRing({
  progress,
  size = 120,
  stroke = 8,
  label,
}: {
  progress: number;
  size?: number;
  stroke?: number;
  label?: ReactNode;
}) {
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - Math.min(1, Math.max(0, progress)));
  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#E9E0CE"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="url(#oliveGradient)"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="transition-all duration-500 ease-out"
        />
        <defs>
          <linearGradient id="oliveGradient" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#ABC270" />
            <stop offset="100%" stopColor="#8AA44C" />
          </linearGradient>
        </defs>
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">{label}</div>
    </div>
  );
}

export function EmptyState({ icon, title, subtitle }: { icon?: ReactNode; title: string; subtitle?: string }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-[14px] border border-dashed border-noor-border bg-noor-card/60 py-12 text-center">
      {icon && <div className="mb-3 text-noor-olive-dark">{icon}</div>}
      <p className="font-semibold text-noor-ink-primary">{title}</p>
      {subtitle && <p className="mt-1 max-w-xs text-sm text-noor-ink-secondary">{subtitle}</p>}
    </div>
  );
}

export function LoadingState({ label = 'Loading' }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-16">
      <div className="h-10 w-10 animate-spin rounded-full border-2 border-noor-border border-t-noor-olive-dark" />
      <p className="mt-4 text-sm text-noor-ink-secondary">{label}</p>
    </div>
  );
}

export function Modal({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-noor-sidebar/45 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-md rounded-[16px] border border-noor-border bg-noor-card p-6 shadow-card-hover">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="font-fraunces text-lg font-bold text-noor-ink-primary">{title}</h3>
          <button
            onClick={onClose}
            className="rounded-lg p-1 text-noor-ink-secondary transition-colors hover:bg-noor-ink-primary/5 hover:text-noor-ink-primary"
            aria-label="Close"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Input({
  value,
  onChange,
  placeholder,
  type = 'text',
  label,
  min,
  max,
}: {
  value: string | number;
  onChange: (v: string) => void;
  placeholder?: string;
  type?: string;
  label?: string;
  min?: number;
  max?: number;
}) {
  return (
    <label className="block">
      {label && <span className="mb-1.5 block text-xs font-medium text-noor-ink-primary">{label}</span>}
      <input
        type={type}
        value={value}
        min={min}
        max={max}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-[6px] border border-noor-border bg-noor-input px-3.5 py-2.5 text-sm text-noor-ink-primary placeholder:text-noor-ink-secondary/70 focus:border-noor-olive-dark focus:outline-none focus:ring-2 focus:ring-noor-olive/35"
      />
    </label>
  );
}

export function Badge({
  children,
  tone = 'neutral',
}: {
  children: ReactNode;
  tone?: 'neutral' | 'gold' | 'success' | 'error' | 'warning';
}) {
  const tones = {
    neutral: 'bg-noor-card-hover text-noor-ink-secondary border-noor-border',
    gold: 'bg-noor-amber/25 text-noor-ink-primary border-noor-amber/60',
    success: 'bg-noor-olive-soft text-noor-ink-primary border-noor-olive/60',
    error: 'bg-noor-error/10 text-noor-error border-noor-error/30',
    warning: 'bg-noor-warning/15 text-noor-ink-primary border-noor-warning/40',
  };
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${tones[tone]}`}>
      {children}
    </span>
  );
}
