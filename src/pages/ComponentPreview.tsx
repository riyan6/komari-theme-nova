import React, { useMemo } from "react";
import {
  Activity,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Cpu,
  HardDrive,
  MemoryStick,
  Wallet,
} from "lucide-react";
import {
  AreaMini,
  Chip,
  DualSparkline,
  GlassTooltipCard,
  IconChip,
  RingGauge,
  SignalStrip,
  StatusDot,
  type SignalBucket,
} from "@/components/koumei";
import { useKoumeiText } from "@/lib/koumei-i18n";
import { METRIC_COLOR_KEYS } from "@/lib/koumei-tokens";

const ComponentPreview: React.FC = () => {
  const text = useKoumeiText();

  const areaData = useMemo(
    () =>
      [18, 24, 21, 35, 42, 38, 49, 58, 52, 64, 61, 72].map((value, idx) => ({
        time: idx,
        value,
      })),
    [],
  );

  const buckets24 = useMemo<SignalBucket[]>(() => {
    const now = Date.now();
    return Array.from({ length: 24 }, (_, idx) => {
      const start = now - (24 - idx) * 150_000;
      const end = start + 150_000;
      if (idx === 4) {
        return { start, end, avgMs: null, lossPercent: null, hasData: false };
      }
      if (idx === 15) {
        return { start, end, avgMs: 185, lossPercent: 12, hasData: true };
      }
      const avgMs = 32 + ((idx * 37) % 240);
      return { start, end, avgMs, lossPercent: 0, hasData: true };
    });
  }, []);

  return (
    <div className="space-y-6">
      <div className="km-glass p-6">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <IconChip icon={<Activity size={16} />} color="cpu" />
            <h1 className="text-[18px] font-semibold text-[var(--fg)]">
              {text.previewTitle}
            </h1>
          </div>
          <div className="flex items-center gap-3 text-[12px] text-[var(--fg-muted)]">
            <span className="inline-flex items-center gap-1.5">
              <StatusDot status="online" /> Online
            </span>
            <span className="inline-flex items-center gap-1.5">
              <StatusDot status="offline" /> Offline
            </span>
            <span className="inline-flex items-center gap-1.5">
              <StatusDot status="accent" /> Live
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* RingGauge */}
        <section className="km-glass p-5 space-y-4">
          <h2 className="text-[15px] font-semibold text-[var(--fg)]">
            RingGauge
          </h2>
          <div className="flex flex-wrap items-center gap-5">
            <RingGauge value={36} size={64} color="cpu" />
            <RingGauge value={74} size={64} color="mem" />
            <RingGauge value={93} size={64} color="disk" />
            <RingGauge value={55} size={64} color="traffic" muted />
            <RingGauge
              value={100}
              size={112}
              stroke={8}
              color="ok"
              disableThresholds
              center={<span className="km-display-num text-[22px]">16/16</span>}
              sublabel={
                <span className="text-[11px] font-medium text-[var(--c-ok-600)]">
                  {text.allOnline}
                </span>
              }
            />
          </div>
        </section>

        {/* IconChip & Chip */}
        <section className="km-glass p-5 space-y-4">
          <h2 className="text-[15px] font-semibold text-[var(--fg)]">
            IconChip & Chip
          </h2>
          <div className="flex flex-wrap items-center gap-2.5">
            {METRIC_COLOR_KEYS.map((key) => (
              <IconChip key={key} color={key} icon={<Cpu size={15} />} />
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Chip color="price">$7.4 / yr</Chip>
            <Chip color="ok">{text.daysShort(142)}</Chip>
            <Chip color="warn">{text.daysShort(45)}</Chip>
            <Chip color="danger">{text.daysShort(5)}</Chip>
            <Chip color="mem">Flash Sale</Chip>
            <Chip color="down" icon={<ArrowDown size={12} />}>
              12.4 MB/s
            </Chip>
            <Chip color="up" icon={<ArrowUp size={12} />}>
              3.8 MB/s
            </Chip>
            <Chip color="disk" icon={<HardDrive size={12} />}>
              NVMe
            </Chip>
            <Chip color="traffic" icon={<ArrowUpDown size={12} />}>
              2.00 TB
            </Chip>
            <Chip color="cpu" icon={<MemoryStick size={12} />}>
              DDR5
            </Chip>
            <Chip color="price" icon={<Wallet size={12} />}>
              CNY
            </Chip>
          </div>
        </section>

        {/* Sparklines */}
        <section className="km-glass p-5 space-y-4">
          <h2 className="text-[15px] font-semibold text-[var(--fg)]">
            AreaMini & DualSparkline
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <AreaMini data={areaData} color="down" formatValue={(v) => `${v} MB/s`} />
            <AreaMini
              data={areaData.map((d) => ({ ...d, value: d.value * 0.65 }))}
              color="up"
              formatValue={(v) => `${v.toFixed(1)} MB/s`}
            />
          </div>
          <div className="flex items-center gap-4 pt-2">
            <DualSparkline
              down={[10, 22, 18, 34, 48, 39, 55, 42]}
              up={[4, 9, 12, 15, 22, 18, 25, 20]}
              formatValue={(v) => `${v} MB/s`}
            />
            <span className="text-[12px] text-[var(--fg-muted)]">
              Hover mini charts to preview crosshair
            </span>
          </div>
        </section>

        {/* SignalStrip & GlassTooltip */}
        <section className="km-glass p-5 space-y-4">
          <h2 className="text-[15px] font-semibold text-[var(--fg)]">
            SignalStrip & GlassTooltip
          </h2>
          <SignalStrip buckets={buckets24} height={16} />
          <div className="pt-2">
            <GlassTooltipCard
              title="14:32:10"
              rows={[
                { color: "#EF4444", label: "电信 CT", value: "28 ms" },
                { color: "#14B8A6", label: "联通 CU", value: "44 ms" },
                { color: "#8B5CF6", label: "移动 CM", value: "61 ms" },
              ]}
            />
          </div>
        </section>
      </div>
    </div>
  );
};

export default ComponentPreview;
