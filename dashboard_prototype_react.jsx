import React, { useEffect, useRef, useState } from "react";
import { format } from "date-fns";
import { ru } from "date-fns/locale";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

type PeriodKey = "today" | "7d" | "30d" | "90d" | "custom";
type PageKey = "summary" | "funnel" | "revenue" | "retention";
type ChannelKey = "Все" | "ВКонтакте" | "Инстаграм" | "YouTube" | "Рутуб" | "Телеграм" | "Тикток";
type RetentionWindowKey = "30d" | "90d";
type FunnelSurfaceKey = "miniapp" | "webapp";

type MetricValue = {
  value: string;
  delta: string;
};

type SplitMetricValue = MetricValue & {
  count: string;
};

type PurchaseSegment = SplitMetricValue & {
  conversion: string;
};

type AudienceMetrics = MetricValue & {
  clients: MetricValue;
  nonClients: MetricValue;
};

type SummaryMetrics = {
  registrations: MetricValue;
  purchases: SplitMetricValue;
  purchaseConversion: MetricValue;
  purchaseSegments: {
    clients: PurchaseSegment;
    nonClients: PurchaseSegment;
  };
};

type ProductMixItem = {
  name: string;
  revenue: number;
  purchases: number;
  delta: string;
};

type RevenueMetrics = {
  transactions: SplitMetricValue;
  abandonedOrders: SplitMetricValue;
  paymentErrors: SplitMetricValue;
  refunds: SplitMetricValue;
  avgCheck: MetricValue;
  ltv: MetricValue;
  products: ProductMixItem[];
};

type RetentionPoint = {
  label: string;
  value: number;
  delta?: string;
};

type PeriodPreset = {
  key: Exclude<PeriodKey, "custom">;
  label: string;
  startDate: string;
  endDate: string;
};

type FilterChipProps = {
  label: string;
  active?: boolean;
  onClick: () => void;
};

type MetricCardProps = {
  label: string;
  metric: MetricValue;
  className?: string;
  valueClassName?: string;
};

type SplitMetricCardProps = {
  label: string;
  metric: SplitMetricValue;
  className?: string;
  deltaToneMode?: "default" | "inverse";
};

type ProductBreakdownProps = {
  label: string;
  items: ProductMixItem[];
};

type DateRangeSelectorProps = {
  activePage: PageKey;
  setActivePage: React.Dispatch<React.SetStateAction<PageKey>>;
  datePreset: PeriodKey;
  startDate: string;
  endDate: string;
  channel: ChannelKey;
  setDatePreset: React.Dispatch<React.SetStateAction<PeriodKey>>;
  setStartDate: React.Dispatch<React.SetStateAction<string>>;
  setEndDate: React.Dispatch<React.SetStateAction<string>>;
  setChannel: React.Dispatch<React.SetStateAction<ChannelKey>>;
};

type DateFieldProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
};

type TopNavigationProps = {
  activePage: PageKey;
  setActivePage: React.Dispatch<React.SetStateAction<PageKey>>;
};

type AudienceSummaryBlockProps = {
  audience: AudienceMetrics;
  registrations: MetricValue;
};

type SummaryPageProps = {
  audience: AudienceMetrics;
  summary: SummaryMetrics;
};

type RevenueTransactionsBlockProps = {
  metrics: RevenueMetrics;
};

type RevenuePageProps = {
  metrics: RevenueMetrics;
};

type RetentionChartProps = {
  points: RetentionPoint[];
};

type RetentionPageProps = {
  windowKey: RetentionWindowKey;
  setWindowKey: React.Dispatch<React.SetStateAction<RetentionWindowKey>>;
};

type FunnelStep = {
  label: string;
  users: string;
  usersDelta: string;
  conversion: string;
  conversionDelta: string;
  dropoff: string;
  dropoffDelta: string;
};

type FunnelMetrics = {
  steps: FunnelStep[];
};

type FunnelPageProps = {
  surface: FunnelSurfaceKey;
  setSurface: React.Dispatch<React.SetStateAction<FunnelSurfaceKey>>;
};

const UI = {
  page: "w-full rounded-3xl bg-transparent",
  card: "rounded-2xl bg-white",
  metricCard: "rounded-2xl bg-white p-5",
  flatCard: "rounded-2xl bg-[#f7f7f8] p-4",
  title: "text-sm font-medium text-zinc-500",
  value: "mt-2 text-[44px] leading-none font-semibold text-zinc-900",
  delta: "inline-flex items-center gap-0.5 text-[13px] font-semibold",
};

const CHANNEL_OPTIONS: ChannelKey[] = ["Все", "ВКонтакте", "Инстаграм", "YouTube", "Рутуб", "Телеграм", "Тикток"];

const PAGE_LABELS: Record<PageKey, string> = {
  summary: "Сводка",
  funnel: "Воронка",
  revenue: "Выручка",
  retention: "Удержание",
};

const PERIOD_PRESETS: PeriodPreset[] = [
  { key: "today", label: "Сегодня", startDate: "2026-03-19", endDate: "2026-03-19" },
  { key: "7d", label: "7 дн.", startDate: "2026-03-13", endDate: "2026-03-19" },
  { key: "30d", label: "30 дн.", startDate: "2026-02-18", endDate: "2026-03-19" },
  { key: "90d", label: "90 дн.", startDate: "2025-12-20", endDate: "2026-03-19" },
];

const RETENTION_WINDOW_OPTIONS: Array<{ key: RetentionWindowKey; label: string }> = [
  { key: "30d", label: "30 дней" },
  { key: "90d", label: "90 дней" },
];

const FUNNEL_SURFACE_OPTIONS: Array<{ key: FunnelSurfaceKey; label: string }> = [
  { key: "miniapp", label: "Telegram" },
  { key: "webapp", label: "Сайт" },
];

const PROGRAM_PRODUCT_NAMES = new Set<string>([
  "Full Body для новичков",
  "Верх / Низ 3 тренировки",
  "Антагонисты",
  "Full Body без осевой нагрузки",
  "Домашние тренировки с гантелями",
  "Всё тело на 2 дня в неделю",
]);

const STATIC_AUDIENCE: AudienceMetrics = {
  value: "12 300",
  delta: "+7.1%",
  clients: { value: "3 980", delta: "+6.4%" },
  nonClients: { value: "8 320", delta: "+7.5%" },
};

const STATIC_SUMMARY: SummaryMetrics = {
  registrations: { value: "2 640", delta: "+8.4%" },
  purchases: { value: "₽ 184K", count: "486", delta: "+4.1%" },
  purchaseConversion: { value: "18.4%", delta: "+1.1%" },
  purchaseSegments: {
    clients: { value: "₽ 112K", count: "296", delta: "+4.9%", conversion: "23%" },
    nonClients: { value: "₽ 72K", count: "190", delta: "+2.6%", conversion: "12%" },
  },
};

const STATIC_REVENUE: RevenueMetrics = {
  transactions: { value: "₽ 184K", count: "486", delta: "+4.1%" },
  abandonedOrders: { value: "₽ 19.6K", count: "51", delta: "+7.4%" },
  paymentErrors: { value: "₽ 9.1K", count: "22", delta: "+3.8%" },
  refunds: { value: "₽ 18.4K", count: "21", delta: "+2.0%" },
  avgCheck: { value: "₽ 1 240", delta: "+2.8%" },
  ltv: { value: "₽ 3 980", delta: "+6.1%" },
  products: [
    { name: "Гайд по питанию", revenue: 42, purchases: 126, delta: "+6.1%" },
    { name: "Подарочные сертификаты", revenue: 13, purchases: 54, delta: "+3.4%" },
    { name: "Full Body для новичков", revenue: 58, purchases: 172, delta: "+5.8%" },
    { name: "Верх / Низ 3 тренировки", revenue: 46, purchases: 141, delta: "+4.7%" },
    { name: "Антагонисты", revenue: 34, purchases: 103, delta: "+2.9%" },
    { name: "Full Body без осевой нагрузки", revenue: 29, purchases: 88, delta: "+3.1%" },
    { name: "Домашние тренировки с гантелями", revenue: 21, purchases: 67, delta: "+2.4%" },
    { name: "Всё тело на 2 дня в неделю", revenue: 18, purchases: 59, delta: "+1.9%" },
  ],
};

const RETENTION_POINTS: Record<RetentionWindowKey, RetentionPoint[]> = {
  "30d": [
    { label: "Начали 1-ю", value: 72, delta: "+3%" },
    { label: "Прошли 1-ю", value: 58, delta: "+3%" },
    { label: "Прошли 2-ю", value: 34, delta: "+3%" },
    { label: "Прошли 3-ю", value: 21, delta: "+2%" },
  ],
  "90d": [
    { label: "Начали 1-ю", value: 69, delta: "+2%" },
    { label: "Прошли 1-ю", value: 55, delta: "+2%" },
    { label: "Прошли 2-ю", value: 36, delta: "+4%" },
    { label: "Прошли 3-ю", value: 24, delta: "+3%" },
  ],
};

const FUNNEL_DATA: Record<FunnelSurfaceKey, FunnelMetrics> = {
  miniapp: {
    steps: [
      { label: "Открыли бота", users: "8 420", usersDelta: "+6.3%", conversion: "100%", conversionDelta: "+0.0%", dropoff: "—", dropoffDelta: "0.0%" },
      { label: "Попали в базу приложения", users: "6 120", usersDelta: "+5.1%", conversion: "72.7%", conversionDelta: "+1.8%", dropoff: "27.3%", dropoffDelta: "↓1.8%" },
      { label: "Завершили регистрацию", users: "3 260", usersDelta: "+4.4%", conversion: "53.3%", conversionDelta: "+2.2%", dropoff: "46.7%", dropoffDelta: "↓2.2%" },
      { label: "Открыли страницу продукта", users: "1 860", usersDelta: "+3.7%", conversion: "57.1%", conversionDelta: "+1.1%", dropoff: "42.9%", dropoffDelta: "↓1.1%" },
      { label: 'Нажали “Перейти к оформлению”', users: "1 340", usersDelta: "+3.1%", conversion: "72.0%", conversionDelta: "+0.9%", dropoff: "28.0%", dropoffDelta: "↓0.9%" },
      { label: "Открыли платёжный модуль", users: "1 140", usersDelta: "+2.6%", conversion: "85.1%", conversionDelta: "+1.4%", dropoff: "14.9%", dropoffDelta: "↓1.4%" },
      { label: "Оплатили", users: "486", usersDelta: "+4.1%", conversion: "42.6%", conversionDelta: "+1.7%", dropoff: "57.4%", dropoffDelta: "↓1.7%" },
    ],
  },
  webapp: {
    steps: [
      { label: "Зашли на сайт", users: "5 160", usersDelta: "+5.4%", conversion: "100%", conversionDelta: "+0.0%", dropoff: "—", dropoffDelta: "0.0%" },
      { label: "Открыли страницу продукта", users: "1 480", usersDelta: "+3.9%", conversion: "28.7%", conversionDelta: "+0.8%", dropoff: "71.3%", dropoffDelta: "↓0.8%" },
      { label: 'Нажали “Перейти к оформлению”', users: "920", usersDelta: "+3.3%", conversion: "62.2%", conversionDelta: "+1.3%", dropoff: "37.8%", dropoffDelta: "↓1.3%" },
      { label: "Открыли платежный модуль", users: "540", usersDelta: "+2.8%", conversion: "58.7%", conversionDelta: "+0.9%", dropoff: "41.3%", dropoffDelta: "↓0.9%" },
      { label: "Оплатили", users: "214", usersDelta: "+2.9%", conversion: "39.6%", conversionDelta: "+1.1%", dropoff: "60.4%", dropoffDelta: "↓1.1%" },
    ],
  },
};

function parseIsoDate(value: string): Date | undefined {
  if (!value) return undefined;
  const [year, month, day] = value.split("-").map(Number);
  if (!year || !month || !day) return undefined;
  return new Date(year, month - 1, day);
}

function toIsoDate(date: Date): string {
  return format(date, "yyyy-MM-dd");
}

function formatDisplayDate(value: string): string {
  const parsed = parseIsoDate(value);
  if (!parsed) return "Выбрать дату";
  return format(parsed, "d MMM yyyy", { locale: ru });
}

function formatDeltaText(value: string): string {
  return value.replaceAll("+", "↑").replaceAll("-", "↓");
}

function getDeltaToneStyle(value: string, mode: "default" | "inverse" = "default"): React.CSSProperties {
  const trimmed = formatDeltaText(value).trim();
  const positiveColor = mode === "inverse" ? "#b91c1c" : "#047857";
  const negativeColor = mode === "inverse" ? "#047857" : "#b91c1c";

  if (trimmed.startsWith("↑")) return { color: positiveColor };
  if (trimmed.startsWith("↓")) return { color: negativeColor };

  return { color: "#52525b" };
}

function renderDeltaContent(value: string): React.ReactNode {
  const formatted = formatDeltaText(value);
  const parts = formatted.split(/(↑|↓)/).filter(Boolean);

  return parts.map((part, index) => {
    if (part === "↑" || part === "↓") {
      return (
        <span key={`${part}-${index}`} className="text-[14px] font-black leading-none">
          {part}
        </span>
      );
    }

    return <span key={`${part}-${index}`}>{part}</span>;
  });
}

function useClickOutside<T extends HTMLElement>(onOutsideClick: () => void) {
  const ref = useRef<T | null>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) {
        onOutsideClick();
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [onOutsideClick]);

  return ref;
}

function FilterChip({ label, active = false, onClick }: FilterChipProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex h-[40px] items-center rounded-[14px] px-3 text-xs font-medium transition-all ${
        active ? "bg-zinc-900 text-white" : "border border-zinc-200 bg-white text-zinc-600 hover:border-zinc-300"
      }`}
    >
      {label}
    </button>
  );
}

function DeltaBadge({
  children,
  toneMode = "default",
}: {
  children: React.ReactNode;
  toneMode?: "default" | "inverse";
}) {
  if (typeof children !== "string") {
    return <span className={UI.delta}>{children}</span>;
  }

  return (
    <span className={UI.delta} style={getDeltaToneStyle(children, toneMode)}>
      {renderDeltaContent(children)}
    </span>
  );
}

function SplitValue({
  value,
  count,
  valueClassName = "text-2xl",
  countClassName = "text-sm",
}: {
  value: string;
  count: string;
  valueClassName?: string;
  countClassName?: string;
}) {
  return (
    <div className="mt-2 flex items-end gap-2">
      <div className={`${valueClassName} font-semibold text-zinc-900`}>{value}</div>
      <div className="pb-1 text-sm font-medium text-zinc-400">/</div>
      <div className={`pb-0.5 font-medium text-zinc-500 ${countClassName}`}>{count}</div>
    </div>
  );
}

function MetricCard({
  label,
  metric,
  className = UI.flatCard,
  valueClassName = "text-2xl",
}: MetricCardProps) {
  return (
    <div className={className}>
      <div className="text-xs font-medium text-zinc-500">{label}</div>
      <div className={`mt-2 font-semibold text-zinc-900 ${valueClassName}`}>{metric.value}</div>
      <div className="mt-2">
        <DeltaBadge>{metric.delta}</DeltaBadge>
      </div>
    </div>
  );
}

function SplitMetricCard({
  label,
  metric,
  className = UI.flatCard,
  deltaToneMode = "default",
}: SplitMetricCardProps) {
  return (
    <div className={className}>
      <div className="text-xs font-medium text-zinc-500">{label}</div>
      <SplitValue value={metric.value} count={metric.count} />
      <div className="mt-2">
        <DeltaBadge toneMode={deltaToneMode}>{metric.delta}</DeltaBadge>
      </div>
    </div>
  );
}

function getProductInitials(name: string): string {
  const normalized = name.replaceAll("/", " ");
  const words = normalized.split(" ").filter(Boolean);
  if (words.length === 0) return "PR";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return ((words[0]?.[0] ?? "") + (words[1]?.[0] ?? "")).toUpperCase();
}

function getProductThumbnailClass(name: string): string {
  return PROGRAM_PRODUCT_NAMES.has(name) ? "bg-zinc-200 text-zinc-700" : "bg-zinc-900 text-white";
}

function ProductBreakdown({ label, items }: ProductBreakdownProps) {
  const nonProgramItems = items.filter((item) => !PROGRAM_PRODUCT_NAMES.has(item.name));
  const programItems = items.filter((item) => PROGRAM_PRODUCT_NAMES.has(item.name));

  const renderItem = (item: ProductMixItem) => (
    <div key={item.name} className={UI.flatCard}>
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <div className={"flex h-12 w-12 shrink-0 items-center justify-center rounded-xl " + getProductThumbnailClass(item.name)}>
            <span className="text-xs font-semibold tracking-wide">{getProductInitials(item.name)}</span>
          </div>
          <div className="min-w-0 flex-1 truncate text-sm font-medium text-zinc-800">{item.name}</div>
        </div>
        <div className="shrink-0 text-right sm:pl-4">
          <SplitValue value={"₽ " + item.revenue + "K"} count={String(item.purchases)} valueClassName="text-lg" countClassName="text-sm" />
          <div className="mt-1 flex justify-end">
            <DeltaBadge>{item.delta}</DeltaBadge>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className={`${UI.card} p-4`}>
      <div className="mb-2 text-sm font-medium text-zinc-700">{label}</div>
      <div className="max-h-[440px] space-y-3 overflow-y-auto pr-1">
        {nonProgramItems.map(renderItem)}
        {nonProgramItems.length > 0 && programItems.length > 0 && <div className="my-2 border-t border-zinc-200" />}
        {programItems.map(renderItem)}
      </div>
    </div>
  );
}

function PageSection({ children }: { children: React.ReactNode }) {
  return <section className={UI.page}>{children}</section>;
}

function DateField({ label, value, onChange }: DateFieldProps) {
  const [isOpen, setIsOpen] = useState(false);
  const selectedDate = parseIsoDate(value);

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          className="h-[40px] w-full justify-between rounded-[14px] border-zinc-200 bg-transparent px-4 py-2.5 text-left text-xs font-medium text-zinc-700 shadow-none hover:border-zinc-300 hover:bg-transparent"
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="shrink-0 text-zinc-700">
              <svg viewBox="0 0 20 20" aria-hidden="true" className="h-4 w-4 fill-current">
                <path d="M6 1.75a.75.75 0 0 1 .75.75V3h6.5v-.5a.75.75 0 0 1 1.5 0V3h.75A2.5 2.5 0 0 1 18 5.5v9A2.5 2.5 0 0 1 15.5 17h-11A2.5 2.5 0 0 1 2 14.5v-9A2.5 2.5 0 0 1 4.5 3h.75v-.5A.75.75 0 0 1 6 1.75ZM3.5 7v7.5c0 .552.448 1 1 1h11a1 1 0 0 0 1-1V7h-13Z" />
              </svg>
            </div>
            <div className="flex min-w-0 items-center gap-2 text-xs">
              <span className="shrink-0 text-zinc-400">{label}</span>
              <span className="truncate text-zinc-800">{formatDisplayDate(value)}</span>
            </div>
          </div>
          <span className={`ml-3 shrink-0 text-[10px] text-zinc-400 transition-transform ${isOpen ? "rotate-180" : ""}`}>▾</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-auto rounded-2xl border border-zinc-200 bg-white p-0 shadow-none">
        <Calendar
          mode="single"
          selected={selectedDate}
          onSelect={(date) => {
            if (!date) return;
            onChange(toIsoDate(date));
            setIsOpen(false);
          }}
          locale={ru}
          initialFocus
          className="rounded-2xl bg-white"
        />
      </PopoverContent>
    </Popover>
  );
}

function ChannelDropdown({ value, onChange }: { value: ChannelKey; onChange: (value: ChannelKey) => void }) {
  const [isOpen, setIsOpen] = useState(false);
  const wrapperRef = useClickOutside<HTMLDivElement>(() => setIsOpen(false));

  return (
    <div ref={wrapperRef} className="relative min-w-[190px]">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className="flex h-[40px] w-full items-center justify-between rounded-[14px] border border-zinc-200 bg-transparent px-4 text-xs font-medium text-zinc-700 transition-all hover:border-zinc-300 hover:bg-transparent"
      >
        <span>{value}</span>
        <span className={`text-[10px] text-zinc-400 transition-transform ${isOpen ? "rotate-180" : ""}`}>▾</span>
      </button>

      {isOpen && (
        <div className="absolute left-0 top-[calc(100%+8px)] z-20 w-full overflow-hidden rounded-2xl border border-zinc-200 bg-white p-1.5">
          {CHANNEL_OPTIONS.map((option) => {
            const isActive = option === value;
            return (
              <button
                key={option}
                type="button"
                onClick={() => {
                  onChange(option);
                  setIsOpen(false);
                }}
                className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm transition-all ${
                  isActive ? "bg-zinc-900 text-white" : "text-zinc-700 hover:bg-zinc-100"
                }`}
              >
                <span>{option}</span>
                {isActive && <span className="text-[11px]">✓</span>}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

function TopNavigation({ activePage, setActivePage }: TopNavigationProps) {
  return (
    <div className="flex flex-wrap items-center gap-2.5">
      {(Object.keys(PAGE_LABELS) as PageKey[]).map((page) => (
        <FilterChip key={page} label={PAGE_LABELS[page]} active={activePage === page} onClick={() => setActivePage(page)} />
      ))}
    </div>
  );
}

function DateRangeSelector({
  activePage,
  setActivePage,
  datePreset,
  startDate,
  endDate,
  channel,
  setDatePreset,
  setStartDate,
  setEndDate,
  setChannel,
}: DateRangeSelectorProps) {
  const applyPreset = (preset: PeriodPreset) => {
    setDatePreset(preset.key);
    setStartDate(preset.startDate);
    setEndDate(preset.endDate);
  };

  return (
    <div className="w-full rounded-2xl bg-white p-4">
      <div className="flex flex-col gap-4">
        <TopNavigation activePage={activePage} setActivePage={setActivePage} />
        <div className="border-t border-zinc-200" />

        <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
          <div className="flex flex-wrap items-center gap-2.5">
            <ChannelDropdown value={channel} onChange={setChannel} />
          </div>

          <div className="flex flex-wrap items-center gap-5 xl:justify-end">
            <div className="flex flex-wrap items-center gap-2.5">
              {PERIOD_PRESETS.map((preset) => (
                <FilterChip
                  key={preset.key}
                  label={preset.label}
                  active={datePreset === preset.key}
                  onClick={() => applyPreset(preset)}
                />
              ))}
            </div>

            <div className="grid gap-3 sm:grid-cols-2 xl:min-w-[400px]">
              <DateField
                label="От"
                value={startDate}
                onChange={(nextValue) => {
                  setDatePreset("custom");
                  setStartDate(nextValue);
                }}
              />
              <DateField
                label="До"
                value={endDate}
                onChange={(nextValue) => {
                  setDatePreset("custom");
                  setEndDate(nextValue);
                }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function AudienceSummaryBlock({ audience, registrations }: AudienceSummaryBlockProps) {
  return (
    <div className={UI.metricCard}>
      <div className={UI.title}>Пользователи</div>
      <div className={UI.value}>{audience.value}</div>
      <div className="mt-3">
        <DeltaBadge>{audience.delta}</DeltaBadge>
      </div>

      <div className="mt-7 grid gap-3 md:grid-cols-2">
        <MetricCard label="Клиенты" metric={audience.clients} className={UI.flatCard} />
        <div className={UI.flatCard}>
          <div>
            <div className="text-xs font-medium text-zinc-500">Неклиенты</div>
            <div className="mt-2 text-2xl font-semibold text-zinc-900">{audience.nonClients.value}</div>
            <div className="mt-2">
              <DeltaBadge>{audience.nonClients.delta}</DeltaBadge>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function RevenueTransactionsBlock({ metrics }: RevenueTransactionsBlockProps) {
  return (
    <div className={`${UI.metricCard} w-full md:col-span-2 xl:col-span-4`}>
      <div className={UI.title}>Транзакции</div>
      <SplitValue value={metrics.transactions.value} count={metrics.transactions.count} valueClassName="text-[44px] leading-none" countClassName="text-base" />
      <div className="mt-3">
        <DeltaBadge>{metrics.transactions.delta}</DeltaBadge>
      </div>

      <div className="mt-7 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <SplitMetricCard label="Брошенные заказы" metric={metrics.abandonedOrders} className={UI.flatCard} deltaToneMode="inverse" />
        <SplitMetricCard label="Ошибка оплаты" metric={metrics.paymentErrors} className={UI.flatCard} deltaToneMode="inverse" />
        <SplitMetricCard label="Возвраты" metric={metrics.refunds} className={UI.flatCard} deltaToneMode="inverse" />
      </div>
    </div>
  );
}

function SummaryPage({ audience, summary }: SummaryPageProps) {
  const purchaseDeltaLabel = `${summary.purchases.delta} • CR ${summary.purchaseConversion.delta}`;

  return (
    <PageSection>
      <div className="grid gap-4 xl:grid-cols-2">
        <AudienceSummaryBlock audience={audience} registrations={summary.registrations} />

        <div className={UI.metricCard}>
          <div>
            <div className="flex items-start justify-between gap-3">
              <div className={UI.title}>Покупки</div>
              <div className="text-xs font-medium text-zinc-500">CR: {summary.purchaseConversion.value}</div>
            </div>
            <SplitValue value={summary.purchases.value} count={summary.purchases.count} valueClassName="text-[44px] leading-none" countClassName="text-base" />
          </div>

          <div className="mt-3">
            <DeltaBadge>{purchaseDeltaLabel}</DeltaBadge>
          </div>

          <div className="mt-7 grid gap-3 md:grid-cols-2">
            <div className={UI.flatCard}>
              <div className="flex items-start justify-between gap-3">
                <div className="text-xs font-medium text-zinc-500">Клиенты</div>
                <div className="text-xs font-medium text-zinc-500">CR: {summary.purchaseSegments.clients.conversion}</div>
              </div>
              <SplitValue value={summary.purchaseSegments.clients.value} count={summary.purchaseSegments.clients.count} />
              <div className="mt-2">
                <DeltaBadge>{summary.purchaseSegments.clients.delta}</DeltaBadge>
              </div>
            </div>

            <div className={UI.flatCard}>
              <div className="flex items-start justify-between gap-3">
                <div className="text-xs font-medium text-zinc-500">Неклиенты</div>
                <div className="text-xs font-medium text-zinc-500">CR: {summary.purchaseSegments.nonClients.conversion}</div>
              </div>
              <SplitValue value={summary.purchaseSegments.nonClients.value} count={summary.purchaseSegments.nonClients.count} />
              <div className="mt-2">
                <DeltaBadge>{summary.purchaseSegments.nonClients.delta}</DeltaBadge>
              </div>
            </div>
          </div>
        </div>
      </div>
    </PageSection>
  );
}

function RetentionChart({ points }: RetentionChartProps) {
  const chartHeight = 300;
  const chartWidth = 1040;
  const padding = { top: 28, right: 44, bottom: 70, left: 56 };
  const innerWidth = chartWidth - padding.left - padding.right;
  const innerHeight = chartHeight - padding.top - padding.bottom;
  const xStep = innerWidth / Math.max(points.length - 1, 1);
  const yTicks = [0, 25, 50, 75, 100];

  const getX = (index: number) => padding.left + index * xStep;
  const getY = (value: number) => padding.top + innerHeight - (value / 100) * innerHeight;

  const buildSmoothPath = (values: RetentionPoint[]) => {
    if (values.length === 0) return "";
    if (values.length === 1) return `M ${getX(0)} ${getY(values[0].value)}`;

    let path = `M ${getX(0)} ${getY(values[0].value)}`;

    for (let index = 0; index < values.length - 1; index += 1) {
      const currentX = getX(index);
      const currentY = getY(values[index].value);
      const nextX = getX(index + 1);
      const nextY = getY(values[index + 1].value);
      const controlX = currentX + (nextX - currentX) / 2;
      path += ` C ${controlX} ${currentY}, ${controlX} ${nextY}, ${nextX} ${nextY}`;
    }

    return path;
  };

  const linePath = buildSmoothPath(points);
  const areaPath = `${linePath} L ${getX(points.length - 1)} ${padding.top + innerHeight} L ${getX(0)} ${padding.top + innerHeight} Z`;

  return (
    <div className="w-full overflow-x-auto">
      <svg viewBox={`0 0 ${chartWidth} ${chartHeight}`} className="h-[380px] w-full min-w-[980px]">
        <defs>
          <linearGradient id="retentionArea" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#18181b" stopOpacity="0.1" />
            <stop offset="100%" stopColor="#18181b" stopOpacity="0.01" />
          </linearGradient>
        </defs>

        <rect x={padding.left} y={padding.top} width={innerWidth} height={innerHeight} rx={22} fill="#fafafa" />

        {yTicks.map((tick) => {
          const y = getY(tick);
          return (
            <g key={tick}>
              <line
                x1={padding.left}
                y1={y}
                x2={padding.left + innerWidth}
                y2={y}
                stroke="#e4e4e7"
                strokeWidth="1"
                strokeDasharray={tick === 0 ? "0" : "4 5"}
              />
              <text x={padding.left - 12} y={y + 4} textAnchor="end" fontSize="12" fill="#71717a">
                {tick}%
              </text>
            </g>
          );
        })}

        <line x1={padding.left} y1={padding.top} x2={padding.left} y2={padding.top + innerHeight} stroke="#a1a1aa" strokeWidth="1.5" />
        <line x1={padding.left} y1={padding.top + innerHeight} x2={padding.left + innerWidth} y2={padding.top + innerHeight} stroke="#a1a1aa" strokeWidth="1.5" />
        <path d={areaPath} fill="url(#retentionArea)" />
        <path d={linePath} fill="none" stroke="#18181b" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />

        {points.map((point, index) => {
          const x = getX(index);
          const y = getY(point.value);
          return (
            <g key={point.label}>
              <line x1={x} y1={y} x2={x} y2={padding.top + innerHeight} stroke="#d4d4d8" strokeWidth="1" />
              <circle cx={x} cy={y} r="4" fill="#18181b" />
              <circle cx={x} cy={y} r="8" fill="#18181b" fillOpacity="0.06" />
              <text x={x} y={y - 28} textAnchor="middle" fontSize="13" fontWeight="700" fill="#18181b">
                {point.value}%
              </text>
              {point.delta && (
                <text x={x} y={y - 14} textAnchor="middle" fontSize="11" fontWeight="600" fill="#71717a">
                  {formatDeltaText(point.delta)}
                </text>
              )}
              <text x={x} y={padding.top + innerHeight + 28} textAnchor="middle" fontSize="12" fill="#52525b">
                {point.label}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

function FunnelPage({ surface, setSurface }: FunnelPageProps) {
  const funnel = FUNNEL_DATA[surface];

  return (
    <PageSection>
      <div className={UI.card + " p-4"}>
        <div className="mb-3 text-sm font-medium text-zinc-700">Шаги воронки</div>
        <div className="mb-8 flex flex-wrap items-center gap-2.5">
          {FUNNEL_SURFACE_OPTIONS.map((option) => (
            <FilterChip key={option.key} label={option.label} active={surface === option.key} onClick={() => setSurface(option.key)} />
          ))}
        </div>

        <div className="max-h-[440px] overflow-y-auto pr-1">
          <div className="sticky top-0 z-10 hidden bg-white px-4 pb-3 lg:flex lg:items-center lg:justify-between">
            <div className="min-w-0 flex-1 text-[11px] font-medium uppercase tracking-[0.08em] text-zinc-400">Название</div>
            <div className="grid min-w-[340px] gap-2 sm:grid-cols-3">
              <div className="text-left text-[11px] font-medium uppercase tracking-[0.08em] text-zinc-400">Пользователи</div>
              <div className="text-left text-[11px] font-medium uppercase tracking-[0.08em] text-zinc-400">CR</div>
              <div className="text-left text-[11px] font-medium uppercase tracking-[0.08em] text-zinc-400">Потеря</div>
            </div>
          </div>

          <div className="space-y-3">
            {funnel.steps.map((step, index) => (
              <div key={step.label} className={UI.flatCard}>
                <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[14px] bg-white text-xs font-semibold text-zinc-700">
                      {index + 1}
                    </div>
                    <div className="min-w-0">
                      <div className="truncate text-sm font-medium text-zinc-800">{step.label}</div>
                    </div>
                  </div>

                  <div className="grid gap-2 sm:grid-cols-3 lg:min-w-[340px]">
                    <div>
                      <div className="text-sm font-semibold text-zinc-800">{step.users}</div>
                      <div className="mt-1"><DeltaBadge>{step.usersDelta}</DeltaBadge></div>
                    </div>
                    <div>
                      <div className="text-sm font-semibold text-zinc-800">{step.conversion}</div>
                      <div className="mt-1"><DeltaBadge>{step.conversionDelta}</DeltaBadge></div>
                    </div>
                    <div>
                      <div className="text-sm font-semibold text-zinc-800">{step.dropoff}</div>
                      <div className="mt-1"><DeltaBadge>{step.dropoffDelta}</DeltaBadge></div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </PageSection>
  );
}

function RetentionPage({ windowKey, setWindowKey }: RetentionPageProps) {
  return (
    <PageSection>
      <div className={`${UI.card} p-5`}>
        <div className="mb-4 text-sm font-medium text-zinc-800">Путь по первым тренировкам</div>
        <div className="mb-4 flex flex-wrap items-center gap-2.5">
          {RETENTION_WINDOW_OPTIONS.map((option) => (
            <FilterChip key={option.key} label={option.label} active={windowKey === option.key} onClick={() => setWindowKey(option.key)} />
          ))}
        </div>
        <RetentionChart points={RETENTION_POINTS[windowKey]} />
      </div>
    </PageSection>
  );
}

function RevenuePage({ metrics }: RevenuePageProps) {
  return (
    <PageSection>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <RevenueTransactionsBlock metrics={metrics} />
        <div className="md:col-span-2 xl:col-span-4">
          <div className="grid gap-4 lg:grid-cols-2">
            <MetricCard label="Средний чек" metric={metrics.avgCheck} className={UI.metricCard} valueClassName="text-[36px] leading-none" />
            <MetricCard label="LTV" metric={metrics.ltv} className={UI.metricCard} valueClassName="text-[36px] leading-none" />
          </div>
        </div>
      </div>

      <div className="mt-6">
        <ProductBreakdown label="Структура покупок по товарам" items={metrics.products} />
      </div>
    </PageSection>
  );
}

export default function DashboardPrototype() {
  const [activePage, setActivePage] = useState<PageKey>("summary");
  const [datePreset, setDatePreset] = useState<PeriodKey>("30d");
  const [startDate, setStartDate] = useState("2026-02-18");
  const [endDate, setEndDate] = useState("2026-03-19");
  const [channel, setChannel] = useState<ChannelKey>("Все");
  const [retentionWindow, setRetentionWindow] = useState<RetentionWindowKey>("30d");
  const [funnelSurface, setFunnelSurface] = useState<FunnelSurfaceKey>("miniapp");

  return (
    <div className="min-h-screen overflow-x-hidden overflow-y-scroll bg-[#f0f0f2] p-6 md:p-8" style={{ scrollbarGutter: "stable" }}>
      <div className="mx-auto w-full max-w-7xl space-y-3">
        <DateRangeSelector
          activePage={activePage}
          setActivePage={setActivePage}
          datePreset={datePreset}
          startDate={startDate}
          endDate={endDate}
          channel={channel}
          setDatePreset={setDatePreset}
          setStartDate={setStartDate}
          setEndDate={setEndDate}
          setChannel={setChannel}
        />

        {activePage === "summary" && <SummaryPage audience={STATIC_AUDIENCE} summary={STATIC_SUMMARY} />}
        {activePage === "funnel" && <FunnelPage surface={funnelSurface} setSurface={setFunnelSurface} />}
        {activePage === "revenue" && <RevenuePage metrics={STATIC_REVENUE} />}
        {activePage === "retention" && <RetentionPage windowKey={retentionWindow} setWindowKey={setRetentionWindow} />}
      </div>
    </div>
  );
}

/*
Manual test cases:
1. После «Сводки» в верхней навигации должен быть раздел «Воронка».
2. В разделе «Воронка» должны быть только два переключателя: «Telegram» и «Сайт», и между этими табами и строкой заголовков таблицы должен быть увеличенный отступ, при этом отступ от заголовков таблицы до шагов должен оставаться компактным.
3. В разделе «Воронка» не должно быть верхних KPI-карточек.
4. В разделе «Воронка» не должно быть карточек «Самый слабый шаг» и «Максимальная потеря».
5. Для Telegram шаги должны идти так: «Открыли бота» → «Попали в базу приложения» → «Завершили регистрацию» → «Открыли страницу продукта» → «Нажали “Перейти к оформлению”» → «Открыли платёжный модуль» → «Оплатили».
6. Для сайта шаги должны идти так: «Зашли на сайт» → «Открыли страницу продукта» → «Нажали “Перейти к оформлению”» → «Открыли платежный модуль» → «Оплатили».
7. Остальные вкладки должны продолжать открываться без ошибок.
8. В разделе «Воронка» строка заголовков колонок должна находиться в той же скроллируемой области, что и шаги, и иметь такой же внутренний горизонтальный отступ, как строки шагов, чтобы заголовки «Пользователи», «CR» и «Потеря» были выровнены по левому краю своих столбцов; внутри карточек шагов подзаголовки этих колонок не должны повторяться.
9. В каждой строке шага воронки под значениями «Пользователи», «CR» и «Потеря» должна отображаться только дельта без подписи «к прошлому периоду».
10. Кнопка выбора источника, пресеты периода и поля дат должны иметь одинаковую высоту 40px и скругление 14px, а между группой пресетов периода и группой полей дат должен быть небольшой увеличенный горизонтальный отступ.
11. В карточке «Пользователи» в подкарточке справа должна отображаться только колонка «Неклиенты» без отдельной колонки «Из них регистрации».
12. В основных карточках основной показатель должен быть увеличен примерно в полтора раза, при этом второстепенные карточки не должны менять размер значения.
13. В разделе «Воронка» блок «Шаги воронки» должен иметь ограниченную высоту и внутренний вертикальный скролл по аналогии с блоком «Структура покупок по товарам».
14. У дельт не должно быть бордера, внутренних отступов и шейпа — только текст.
15. Стрелки у дельт должны быть визуально жирнее и чуть крупнее обычного текста, а сами дельты должны быть заметно зелёными для роста и заметно красными для снижения.
16. В разделе «Выручка» вместо подкарточки «Неоплаченные» должны быть две отдельные подкарточки: «Брошенные заказы» и «Ошибка оплаты», при этом карточка «Возвраты» должна остаться.
17. В подкарточках «Брошенные заказы», «Ошибка оплаты» и «Возвраты» рост метрики должен быть красным, а снижение — зелёным.
18. В карточке «Структура покупок по товарам» под парой «цена / количество» у каждой позиции должна отображаться дельта.
19. Файл должен собираться без ошибок TypeScript/JSX.
*/
