import { Link } from 'react-router-dom';

interface WorshipStatCardProps {
  iconSrc: string;
  title: string;
  to: string;
  metric: string;
  subtitle: string;
  secondaryNote?: string;
  ctaLabel: string;
  ctaVariant?: 'amber' | 'outline';
  progress?: number;
  eyebrow?: string;
  compactMobile?: boolean;
  insetTone?: 'warm' | 'olive' | 'none';
  iconBoxTone?: 'amber' | 'olive' | 'none';
  cardTone?: 'default' | 'amberBorder';
}

/**
 * Reusable worship shortcut card matching the NOOR Overview card anatomy
 * (inset metric container, icon pill badge, progress bar, and diagonal corner link).
 */
export function WorshipStatCard({
  iconSrc,
  title,
  to,
  metric,
  subtitle,
  secondaryNote,
  ctaLabel,
  ctaVariant = 'outline',
  progress,
  eyebrow,
  compactMobile = false,
  insetTone = 'warm',
  iconBoxTone = 'amber',
  cardTone = 'default',
}: WorshipStatCardProps) {
  const clampedProgress =
    typeof progress === 'number' ? Math.max(0, Math.min(100, Math.round(progress * 100))) : null;

  const borderClass =
    cardTone === 'amberBorder' ? 'border-[#FDA769]' : 'border-[#FDA769]/75';

  const iconBoxClass =
    iconBoxTone === 'olive'
      ? 'flex h-[28px] w-[28px] shrink-0 items-center justify-center rounded-[10px] bg-[#ECF0DB]'
      : iconBoxTone === 'amber'
        ? 'flex h-[28px] w-[28px] shrink-0 items-center justify-center rounded-[10px] bg-[#F5E7CC]/75'
        : 'flex shrink-0 items-center justify-center';

  const insetClass =
    insetTone === 'olive'
      ? 'lg:rounded-[14px] lg:bg-[#ECF0DB] lg:px-[14px] lg:py-[12px]'
      : insetTone === 'warm'
        ? 'lg:rounded-[14px] lg:bg-[#F5F1E8] lg:px-[14px] lg:py-[12px]'
        : '';

  return (
    <div
      className={`group flex h-full flex-col justify-between border ${borderClass} bg-[#FFFDFA] shadow-[0_4px_14px_rgba(71,60,51,0.06)] transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1 hover:border-[#FDA769] hover:bg-[#FCF8EE] hover:shadow-[0_14px_30px_rgba(71,60,51,0.11)] hover:ring-1 hover:ring-[#FDA769]/35 ${
        compactMobile
          ? 'gap-[6px] rounded-[16px] p-[12px] lg:min-h-[195px] lg:gap-[12px] lg:rounded-[22px] lg:px-[18px] lg:py-[16px]'
          : 'min-h-[195px] gap-[12px] rounded-[22px] px-[18px] py-[16px]'
      }`}
    >
      <div className="flex flex-col gap-[6px] lg:gap-[10px]">
        <div className="flex items-center gap-[8px]">
          <span
            className={`${compactMobile ? 'hidden lg:flex' : 'flex'} ${iconBoxClass} transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-105`}
          >
            <img
              src={iconSrc}
              alt=""
              width={16}
              height={16}
              className={iconBoxTone === 'none' ? 'h-[18px] w-[18px]' : 'h-[15px] w-[15px]'}
            />
          </span>
          <span className="flex-1 truncate text-[12px] font-semibold text-[#473C33] lg:text-[13px]">
            {title}
          </span>
          <Link
            to={to}
            aria-label={`Open ${title}`}
            className="shrink-0 opacity-85 transition-opacity duration-150 hover:opacity-100"
          >
            {compactMobile ? (
              <>
                <img
                  src="/assets/icons/mobile-open.svg"
                  alt=""
                  width={12}
                  height={12}
                  className="h-[12px] w-[12px] lg:hidden"
                />
                <img
                  src="/assets/icons/up-arrow.svg"
                  alt=""
                  width={13}
                  height={13}
                  className="hidden h-[13px] w-[13px] lg:block"
                />
              </>
            ) : (
              <img
                src="/assets/icons/up-arrow.svg"
                alt=""
                width={13}
                height={13}
                className="h-[13px] w-[13px]"
              />
            )}
          </Link>
        </div>

        <div className={`flex flex-col gap-[4px] ${insetClass}`}>
          {eyebrow && (
            <p className="text-[10px] font-semibold uppercase tracking-[1.6px] text-[#473C33]">
              {eyebrow}
            </p>
          )}

          <p
            className={`font-fraunces font-normal text-[#473C33] ${
              compactMobile
                ? 'text-[24px] leading-[28px] tracking-[-0.5px] lg:text-[28px] lg:leading-[32px] lg:tracking-[-0.6px]'
                : 'text-[27px] leading-[31px] tracking-[-0.5px]'
            }`}
          >
            {metric}
          </p>

          <p
            className={`${
              compactMobile ? 'text-[10px] lg:text-[12px]' : 'text-[12px]'
            } font-normal text-[#635447]`}
          >
            {subtitle}
          </p>

          {secondaryNote && (
            <p className={`${compactMobile ? 'hidden lg:block' : 'block'} text-[11px] text-[#635447]`}>
              {secondaryNote}
            </p>
          )}

          {clampedProgress !== null && (
            <div
              className={`${
                compactMobile ? 'hidden lg:block' : 'block'
              } mt-1.5 h-[5px] w-full overflow-hidden rounded-[3px] bg-[#DED7C5]`}
            >
              <div
                className="h-full rounded-[3px] bg-[#506428] transition-[width] duration-300"
                style={{ width: `${clampedProgress}%` }}
              />
            </div>
          )}
        </div>
      </div>

      <Link
        to={to}
        className={`group/btn ${
          compactMobile ? 'hidden lg:inline-flex' : 'inline-flex'
        } w-fit items-center gap-[9px] rounded-[10px] px-[12px] py-[9px] text-[11px] font-semibold transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.97] ${
          ctaVariant === 'amber'
            ? 'bg-[#FEC868] text-[#473C33] hover:bg-[#473C33] hover:text-[#FEC868] hover:shadow-[0_6px_14px_rgba(71,60,51,0.18)]'
            : 'border border-[#CBB99E] bg-[#FFFDFA] text-[#473C33] hover:border-[#8AA44C] hover:bg-[#ECF0DB] hover:text-[#473C33]'
        }`}
      >
        <span>{ctaLabel}</span>
        <img
          src="/assets/icons/arrow-right.svg"
          alt=""
          width={14}
          height={14}
          className={`h-[14px] w-[14px] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/btn:translate-x-1 ${
            ctaVariant === 'amber' ? 'group-hover/btn:brightness-0 group-hover/btn:invert' : ''
          }`}
        />
      </Link>
    </div>
  );
}
