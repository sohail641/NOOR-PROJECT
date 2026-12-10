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
    'inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-noor-gold/60 disabled:opacity-40 disabled:cursor-not-allowed active:scale-[0.98]';
  const variants = {
    gold: 'bg-gradient-to-b from-noor-gold-light to-noor-gold text-noor-background shadow-gold-sm hover:shadow-gold hover:brightness-110',
    outline:
      'border border-noor-gold/40 text-noor-gold-light hover:bg-noor-gold/10 hover:border-noor-gold/70',
    ghost: 'text-noor-ink-secondary hover:text-noor-ink-primary hover:bg-white/5',
    danger: 'bg-noor-error/15 text-noor-error border border-noor-error/40 hover:bg-noor-error/25',
  };
  const sizes = {
    sm: 'px-3 py-1.5 text-sm',
    md: 'px-5 py-2.5 text-sm',
    lg: 'px-7 py-3.5 text-base',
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
      className={`rounded-2xl border border-noor-border/80 bg-noor-card/90 p-5 shadow-[0_12px_40px_rgba(0,0,0,0.12)] transition-all duration-300 ${
        onClick ? 'group cursor-pointer hover:-translate-y-0.5 hover:border-noor-gold/40 hover:bg-noor-card-hover hover:shadow-gold-sm' : ''
      } ${className}`}
    >
      {children}
    </div>
  );
}

export function SectionTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-4 flex items-center justify-between">
      <h2 className="text-lg font-bold tracking-wide text-noor-ink-primary">{children}</h2>
      {action}
    </div>
  );
}

export function PageHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-noor-ink-primary">{title}</h1>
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
          stroke="#2A2A2A"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="url(#goldGradient)"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="transition-all duration-500 ease-out"
        />
        <defs>
          <linearGradient id="goldGradient" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#E2C98E" />
            <stop offset="100%" stopColor="#C6A15B" />
          </linearGradient>
        </defs>
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">{label}</div>
    </div>
  );
}

export function EmptyState({ icon, title, subtitle }: { icon?: ReactNode; title: string; subtitle?: string }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-noor-border py-12 text-center">
      {icon && <div className="mb-3 text-noor-gold/60">{icon}</div>}
      <p className="font-semibold text-noor-ink-primary">{title}</p>
      {subtitle && <p className="mt-1 max-w-xs text-sm text-noor-ink-secondary">{subtitle}</p>}
    </div>
  );
}

export function LoadingState({ label = 'Loading' }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-16">
      <div className="h-10 w-10 animate-spin rounded-full border-2 border-noor-border border-t-noor-gold" />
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
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-md rounded-2xl border border-noor-border bg-noor-surface p-6 shadow-gold">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-lg font-bold text-noor-ink-primary">{title}</h3>
          <button
            onClick={onClose}
            className="rounded-lg p-1 text-noor-ink-secondary transition-colors hover:bg-white/5 hover:text-noor-ink-primary"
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
      {label && <span className="mb-1.5 block text-sm font-medium text-noor-ink-secondary">{label}</span>}
      <input
        type={type}
        value={value}
        min={min}
        max={max}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-xl border border-noor-border bg-noor-background px-4 py-2.5 text-noor-ink-primary placeholder:text-noor-ink-secondary/50 focus:border-noor-gold/60 focus:outline-none focus:ring-1 focus:ring-noor-gold/40"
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
    neutral: 'bg-white/5 text-noor-ink-secondary border-noor-border',
    gold: 'bg-noor-gold/10 text-noor-gold-light border-noor-gold/30',
    success: 'bg-noor-success/10 text-noor-success border-noor-success/30',
    error: 'bg-noor-error/10 text-noor-error border-noor-error/30',
    warning: 'bg-noor-warning/10 text-noor-warning border-noor-warning/30',
  };
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${tones[tone]}`}>
      {children}
    </span>
  );
}
