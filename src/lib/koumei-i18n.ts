import { useMemo } from "react";
import { useTranslation } from "react-i18next";

export interface KoumeiTexts {
  fleetOverview: string;
  allOnline: string;
  offlineNodesCount: (n: number) => string;
  expiringSoon: string;
  regionDistribution: string;
  liveDown: string;
  liveUp: string;
  totalTraffic: string;
  memoryUsage: string;
  diskUsage: string;
  monthlyCost: string;
  yearlyCost: string;
  remainingValue: string;
  offline: string;
  highLoad: string;
  topTraffic: string;
  peak: string;
  viewCard: string;
  viewTable: string;
  unlimited: string;
  traffic: string;
  offlineLastSeen: (duration: string) => string;
  searchShortcutHint: string;
  searchModalPlaceholder: string;
  searchModalEmpty: string;
  searchModalHint: string;
  perfSection: string;
  pingSection: string;
  detailsSection: string;
  copyLink: string;
  linkCopied: string;
  copied: string;
  prevNode: string;
  nextNode: string;
  switchNode: string;
  switchNodePlaceholder: string;
  smoothPeaks: string;
  selectAll: string;
  deselectAll: string;
  billing: string;
  nodePrice: string;
  monthlyAvg: string;
  remainingTime: string;
  cumulative: string;
  hardware: string;
  systemNetwork: string;
  cpuScore: string;
  vendor: string;
  virtualization: string;
  arch: string;
  kernel: string;
  ipAddress: string;
  connections: string;
  processes: string;
  noPingData: string;
  latencyAvg: string;
  latencyJitter: string;
  latencyLoss: string;
  latencyLatest: string;
  apply: string;
  cancel: string;
  customRange: string;
  uptimeDays: (days: number) => string;
  daysShort: (days: number) => string;
  expiresOn: string;
  forever: string;
  menu: string;
  noData: string;
  nodeCountLabel: (count: number) => string;
  bucketLatency: string;
  bucketLoss: string;
  previewTitle: string;
  delayLossTitle: string;
  packetLossFilter: string;
  bucketHasLoss: string;
  bucketNoLoss: string;
  baselineRatio: string;
  noPingConfigured: string;
  targetHeader: string;
  latencyMin: string;
  latencyMax: string;
  lossDistribution: string;
  recentRangeLabel: (hours?: number) => string;
  toggleTheme: string;
  sortDesc: string;
  sortAsc: string;
  ipStack: string;
  backToTop: string;
}

const ZH_TEXTS: KoumeiTexts = {
  fleetOverview: "节点总览",
  allOnline: "全部在线",
  offlineNodesCount: (n) => `${n} 台离线`,
  expiringSoon: "即将到期",
  regionDistribution: "区域分布",
  liveDown: "实时下行",
  liveUp: "实时上行",
  totalTraffic: "总流量",
  memoryUsage: "内存用量",
  diskUsage: "硬盘用量",
  monthlyCost: "月支出",
  yearlyCost: "年支出",
  remainingValue: "剩余价值",
  offline: "离线",
  highLoad: "高负载",
  topTraffic: "总流量排行",
  peak: "峰值",
  viewCard: "卡片",
  viewTable: "表格",
  unlimited: "无限制",
  traffic: "流量",
  offlineLastSeen: (duration) => duration,
  searchShortcutHint: "搜索节点...",
  searchModalPlaceholder: "按名称、地区、分组或 IP 搜索节点...",
  searchModalEmpty: "没有匹配的节点",
  searchModalHint: "↑↓ 选择 · Enter 跳转 · Esc 关闭",
  perfSection: "性能",
  pingSection: "延迟",
  detailsSection: "详情",
  copyLink: "复制链接",
  linkCopied: "已复制链接",
  copied: "已复制",
  prevNode: "上一个节点",
  nextNode: "下一个节点",
  switchNode: "切换节点",
  switchNodePlaceholder: "筛选节点...",
  smoothPeaks: "平滑峰值",
  selectAll: "全选",
  deselectAll: "全不选",
  billing: "账单",
  nodePrice: "节点价格",
  monthlyAvg: "月均支出",
  remainingTime: "剩余时间",
  cumulative: "累计",
  hardware: "硬件",
  systemNetwork: "系统与网络",
  cpuScore: "CPU 评分",
  vendor: "厂商 / 分组",
  virtualization: "虚拟化",
  arch: "架构",
  kernel: "内核",
  ipAddress: "IP 地址",
  connections: "连接数",
  processes: "进程数",
  noPingData: "当前时间范围暂无延迟数据",
  latencyAvg: "平均",
  latencyJitter: "抖动",
  latencyLoss: "丢包",
  latencyLatest: "最新",
  apply: "应用",
  cancel: "取消",
  customRange: "自定义",
  uptimeDays: (days) => `在线 ${days} 天`,
  daysShort: (days) => `剩余 ${days} 天`,
  expiresOn: "到期日",
  forever: "长期",
  menu: "菜单",
  noData: "暂无数据",
  nodeCountLabel: (count) => `${count} 台`,
  bucketLatency: "延迟",
  bucketLoss: "丢包",
  previewTitle: "komari-theme-nova 公共组件预览",
  delayLossTitle: "延迟 / 丢包",
  packetLossFilter: "丢包",
  bucketHasLoss: "有丢包",
  bucketNoLoss: "无丢包",
  baselineRatio: "基线倍数",
  noPingConfigured: "未配置延迟监测",
  targetHeader: "监测点",
  latencyMin: "最小",
  latencyMax: "最大",
  lossDistribution: "丢包分布",
  recentRangeLabel: (hours) => {
    if (!hours || hours <= 0) return "自定义范围";
    if (hours < 24) return `近 ${Math.max(1, Math.round(hours))} 小时`;
    return `近 ${Math.max(1, Math.round(hours / 24))} 天`;
  },
  toggleTheme: "切换深浅模式",
  sortDesc: "降序",
  sortAsc: "升序",
  ipStack: "IP 协议栈",
  backToTop: "回到顶部",
};

const EN_TEXTS: KoumeiTexts = {
  fleetOverview: "Node Overview",
  allOnline: "All Online",
  offlineNodesCount: (n) => `${n} Offline`,
  expiringSoon: "Expiring Soon",
  regionDistribution: "Region Distribution",
  liveDown: "Live Download",
  liveUp: "Live Upload",
  totalTraffic: "Total Traffic",
  memoryUsage: "Memory Usage",
  diskUsage: "Disk Usage",
  monthlyCost: "Monthly Cost",
  yearlyCost: "Yearly",
  remainingValue: "Remaining",
  offline: "Offline",
  highLoad: "High Load",
  topTraffic: "Top Traffic",
  peak: "Peak",
  viewCard: "Card",
  viewTable: "Table",
  unlimited: "Unlimited",
  traffic: "Traffic",
  offlineLastSeen: (duration) => duration,
  searchShortcutHint: "Search nodes...",
  searchModalPlaceholder: "Search by name, region, group, or IP...",
  searchModalEmpty: "No matching nodes",
  searchModalHint: "↑↓ Navigate · Enter Open · Esc Close",
  perfSection: "Performance",
  pingSection: "Latency",
  detailsSection: "Details",
  copyLink: "Copy Link",
  linkCopied: "Link Copied",
  copied: "Copied",
  prevNode: "Previous Node",
  nextNode: "Next Node",
  switchNode: "Switch Node",
  switchNodePlaceholder: "Filter nodes...",
  smoothPeaks: "Smooth Peaks",
  selectAll: "Select All",
  deselectAll: "Deselect All",
  billing: "Billing",
  nodePrice: "Node Price",
  monthlyAvg: "Monthly Avg",
  remainingTime: "Remaining Time",
  cumulative: "Cumulative",
  hardware: "Hardware",
  systemNetwork: "System & Network",
  cpuScore: "CPU Score",
  vendor: "Group / Vendor",
  virtualization: "Virtualization",
  arch: "Architecture",
  kernel: "Kernel",
  ipAddress: "IP Address",
  connections: "Connections",
  processes: "Processes",
  noPingData: "No latency data for this range",
  latencyAvg: "Avg",
  latencyJitter: "Jitter",
  latencyLoss: "Loss",
  latencyLatest: "Latest",
  apply: "Apply",
  cancel: "Cancel",
  customRange: "Custom",
  uptimeDays: (days) => `Up ${days}d`,
  daysShort: (days) => `${days}d left`,
  expiresOn: "Expires",
  forever: "Permanent",
  menu: "Menu",
  noData: "No data",
  nodeCountLabel: (count) => `${count}`,
  bucketLatency: "Latency",
  bucketLoss: "Loss",
  previewTitle: "komari-theme-nova Component Preview",
  delayLossTitle: "Latency / Loss",
  packetLossFilter: "Packet Loss",
  bucketHasLoss: "Loss",
  bucketNoLoss: "No Loss",
  baselineRatio: "vs p50",
  noPingConfigured: "No latency monitor",
  targetHeader: "Target",
  latencyMin: "Min",
  latencyMax: "Max",
  lossDistribution: "Loss Distribution",
  recentRangeLabel: (hours) => {
    if (!hours || hours <= 0) return "Custom";
    if (hours < 24) return `Last ${Math.max(1, Math.round(hours))}h`;
    return `Last ${Math.max(1, Math.round(hours / 24))}d`;
  },
  toggleTheme: "Toggle theme",
  sortDesc: "Descending",
  sortAsc: "Ascending",
  ipStack: "IP Stack",
  backToTop: "Back to top",
};

export function useKoumeiText(): KoumeiTexts {
  const { i18n } = useTranslation();
  const isZh = (i18n.language || "").toLowerCase().startsWith("zh");
  return useMemo(() => (isZh ? ZH_TEXTS : EN_TEXTS), [isZh]);
}
