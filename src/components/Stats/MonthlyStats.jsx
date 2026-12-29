import React, { useState } from 'react';
import { useApp } from '../../App';
import { ChevronLeft, ChevronRight, AlertTriangle, CheckCircle2, Gift } from 'lucide-react';
import { isJapaneseHoliday } from '../../utils/helpers';

const VISIT_LIMIT = 16;
const INCENTIVE_PER_DAY = 8;
const INCENTIVE_UNIT = 1000;

function getMonthDates(year, month) {
  const dates = [];
  const d = new Date(year, month - 1, 1);
  while (d.getMonth() === month - 1) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    dates.push(`${y}-${m}-${day}`);
    d.setDate(d.getDate() + 1);
  }
  return dates;
}

// 次回作成期限を計算（前回作成日 + 6ヶ月）
function calcNextDue(lastDateStr) {
  if (!lastDateStr) return null;
  const d = new Date(lastDateStr);
  d.setMonth(d.getMonth() + 6);
  return d;
}

// 今日からの日数差
function diffDays(date) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.round((date - today) / (1000 * 60 * 60 * 24));
}

function formatDate(dateStr) {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  return `${d.getFullYear()}/${d.getMonth() + 1}/${d.getDate()}`;
}

export default function MonthlyStats() {
  const { patients, dailyReports, reports, settings, saveSettings, scheduleOverrides } = useApp();
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [workdaysDraft, setWorkdaysDraft] = useState(null);

  const shiftMonth = (delta) => {
    setWorkdaysDraft(null);
    let m = month + delta;
    let y = year;
    if (m > 12) { m = 1; y++; }
    if (m < 1) { m = 12; y--; }
    setMonth(m);
    setYear(y);
  };

  const dates = getMonthDates(year, month);
  const monthReports = dailyReports.filter(r => dates.includes(r.date));

  // 患者ごとの訪問回数
  const visitCountMap = {};
  monthReports.forEach(r => {
    (r.visits || []).forEach(v => {
      if (v.visited) visitCountMap[v.patientId] = (visitCountMap[v.patientId] || 0) + 1;
    });
  });

  const fullTimePatients = patients.filter(p => p.type === 'fullTime');
  const partTimePatients = patients.filter(p => p.type === 'partTime');

  const totalFT = fullTimePatients.reduce((s, p) => s + (visitCountMap[p.id] || 0), 0);
  const totalPT = partTimePatients.reduce((s, p) => s + (visitCountMap[p.id] || 0), 0);

  // 16回以上の患者
  const overLimitPatients = patients.filter(p => (visitCountMap[p.id] || 0) >= VISIT_LIMIT);

  // インセンティブ集計：正社員先の月合計 −（1日8件 × 営業日数）、1件1,000円
  const monthKey = `${year}-${String(month).padStart(2, '0')}`;
  const autoWorkdays = dates.filter(ds => {
    const dow = new Date(ds + 'T00:00:00').getDay();
    const inCustomHoliday = (settings?.holidays || []).some(h => ds >= h.start && ds <= h.end);
    const fullPaidLeave = scheduleOverrides?.[ds]?.paidLeave?.type === 'full';
    return dow !== 0 && dow !== 6 && !isJapaneseHoliday(ds) && !inCustomHoliday && !fullPaidLeave;
  }).length;
  const savedWorkdays = settings?.incentiveWorkdays?.[monthKey];
  const workdays = Number.isInteger(savedWorkdays) ? savedWorkdays : autoWorkdays;
  const baseCount = INCENTIVE_PER_DAY * workdays;
  const incentiveTarget = Math.max(0, totalFT - baseCount);
  const incentiveAmount = incentiveTarget * INCENTIVE_UNIT;
  const remainingToBase = Math.max(0, baseCount - totalFT);

  const setWorkdays = (raw) => {
    const next = { ...(settings?.incentiveWorkdays || {}) };
    const n = parseInt(raw, 10);
    if (raw === '' || Number.isNaN(n) || n < 0) delete next[monthKey];
    else next[monthKey] = n;
    saveSettings({ ...settings, incentiveWorkdays: next });
  };

  // 副業先：施術報告書リマインダー（要フラグが立っている患者のみ）
  const ptReportReminders = partTimePatients
    .filter(p => p.requiresSixMonthReport !== false)
    .map(p => {
    const saved = (reports || [])
      .filter(r => r.patientId === p.id && r.type === 'pt-sixmonth')
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    const latest = saved[0];
    const lastDate = latest?.createdAt?.split('T')[0] || null;
    // 手動設定日を優先、なければ前回+6ヶ月
    const nextDue = p.nextReportDueDate
      ? new Date(p.nextReportDueDate)
      : calcNextDue(lastDate);
    const days = nextDue ? diffDays(nextDue) : null;
    return { patient: p, lastDate, nextDue, days };
  });


  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-gray-800">月次集計</h2>
      </div>

      {/* 16回以上アラート */}
      {overLimitPatients.length > 0 && (
        <div className="bg-orange-50 border border-orange-200 rounded-2xl p-4 space-y-2">
          <div className="flex items-center gap-2 text-orange-700 font-semibold text-sm">
            <AlertTriangle size={18} />16回以上の患者がいます
          </div>
          {overLimitPatients.map(p => (
            <div key={p.id} className="flex items-center justify-between bg-white rounded-xl px-3 py-2 border border-orange-100">
              <span className="text-sm font-medium text-gray-800">{p.name}</span>
              <span className="text-sm font-bold text-orange-600">{visitCountMap[p.id]}回</span>
            </div>
          ))}
        </div>
      )}

      {/* 月ナビゲーション */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-3">
        <div className="flex items-center justify-between">
          <button onClick={() => shiftMonth(-1)} className="p-2 rounded-xl hover:bg-gray-100">
            <ChevronLeft size={20} className="text-gray-600" />
          </button>
          <div className="text-center font-semibold text-gray-800">
            {year}年{month}月
          </div>
          <button onClick={() => shiftMonth(1)} className="p-2 rounded-xl hover:bg-gray-100"
            disabled={year === now.getFullYear() && month === now.getMonth() + 1}>
            <ChevronRight size={20} className="text-gray-600 disabled:opacity-30" />
          </button>
        </div>
      </div>

      {/* サマリー */}
      <div className="grid grid-cols-2 gap-3">
        <div className="bg-white rounded-2xl shadow-sm border border-blue-100 p-4">
          <div className="text-xs text-blue-600 font-medium mb-1">正社員先</div>
          <div className="text-3xl font-bold text-blue-700">{totalFT}<span className="text-base font-normal text-gray-400 ml-1">回</span></div>
          <div className="text-xs text-gray-400 mt-1">{fullTimePatients.length}名</div>
        </div>
        <div className="bg-white rounded-2xl shadow-sm border border-emerald-100 p-4">
          <div className="text-xs text-emerald-600 font-medium mb-1">副業先</div>
          <div className="text-3xl font-bold text-emerald-700">{totalPT}<span className="text-base font-normal text-gray-400 ml-1">回</span></div>
          <div className="text-xs text-gray-400 mt-1">{partTimePatients.length}名</div>
        </div>
      </div>

      {/* 合計 */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4 flex items-center justify-between">
        <span className="text-sm text-gray-600 font-medium">合計訪問回数</span>
        <span className="text-2xl font-bold text-gray-800">{totalFT + totalPT}<span className="text-sm font-normal text-gray-400 ml-1">回</span></span>
      </div>

      {/* インセンティブ集計 */}
      <div className={`rounded-2xl shadow-sm border p-4 space-y-3 ${incentiveTarget > 0 ? 'bg-purple-50 border-purple-200' : 'bg-white border-gray-100'}`}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Gift size={16} className={incentiveTarget > 0 ? 'text-purple-600' : 'text-gray-400'} />
            <span className={`text-sm font-semibold ${incentiveTarget > 0 ? 'text-purple-800' : 'text-gray-600'}`}>インセンティブ（正社員先のみ）</span>
          </div>
          <span className={`text-2xl font-bold ${incentiveTarget > 0 ? 'text-purple-700' : 'text-gray-400'}`}>
            {incentiveAmount.toLocaleString()}<span className="text-sm font-normal ml-1">円</span>
          </span>
        </div>
        <div className="bg-white rounded-xl border border-purple-100 divide-y divide-gray-50 text-sm">
          <div className="flex items-center justify-between px-3 py-2">
            <span className="text-gray-600">営業日数（土日祝・休業・終日有給を除く）</span>
            <div className="flex items-center gap-2">
              <input type="number" min="0" inputMode="numeric" value={workdaysDraft ?? workdays}
                onChange={e => { setWorkdaysDraft(e.target.value); if (e.target.value !== '') setWorkdays(e.target.value); }}
                onBlur={() => { if (workdaysDraft === '') setWorkdays(''); setWorkdaysDraft(null); }}
                className="w-16 px-2 py-1 border border-gray-200 rounded-lg text-sm text-right focus:outline-none focus:ring-2 focus:ring-purple-300" />
              <span className="text-gray-400">日</span>
              {Number.isInteger(savedWorkdays) && savedWorkdays !== autoWorkdays && (
                <button onClick={() => setWorkdays('')} className="text-xs text-purple-600 hover:underline">自動（{autoWorkdays}日）に戻す</button>
              )}
            </div>
          </div>
          <div className="flex items-center justify-between px-3 py-2">
            <span className="text-gray-600">基準回数（{INCENTIVE_PER_DAY}回 × {workdays}日）</span>
            <span className="font-semibold text-gray-800">{baseCount}回</span>
          </div>
          <div className="flex items-center justify-between px-3 py-2">
            <span className="text-gray-600">正社員先の訪問回数</span>
            <span className="font-semibold text-gray-800">{totalFT}回</span>
          </div>
          <div className="flex items-center justify-between px-3 py-2">
            <span className="text-gray-600">対象件数</span>
            <span className="font-semibold text-purple-700">{incentiveTarget}件</span>
          </div>
          <div className="flex items-center justify-between px-3 py-2">
            <span className="text-gray-600">基準まであと</span>
            <span className="font-semibold text-gray-800">{remainingToBase > 0 ? `${remainingToBase}回` : '基準超え'}</span>
          </div>
        </div>
      </div>

      {/* 患者ごと：正社員先 */}
      <Section title="正社員先" color="blue" patients={fullTimePatients} visitCountMap={visitCountMap} />

      {/* 患者ごと：副業先（全員の報告書状況も表示） */}
      <Section title="副業先" color="emerald" patients={partTimePatients} visitCountMap={visitCountMap}
        reportReminders={ptReportReminders} />
    </div>
  );
}

function Section({ title, color, patients, visitCountMap, reportReminders }) {
  const sorted = [...patients].sort((a, b) => (visitCountMap[b.id] || 0) - (visitCountMap[a.id] || 0));
  const total = sorted.reduce((s, p) => s + (visitCountMap[p.id] || 0), 0);
  const max = Math.max(...sorted.map(p => visitCountMap[p.id] || 0), 1);

  const colors = {
    blue: { header: 'text-blue-700', bar: 'bg-blue-400', badge: 'bg-blue-100 text-blue-700' },
    emerald: { header: 'text-emerald-700', bar: 'bg-emerald-400', badge: 'bg-emerald-100 text-emerald-700' },
  };
  const c = colors[color];

  if (patients.length === 0) return null;

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
      <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between">
        <h3 className={`text-sm font-semibold ${c.header}`}>{title}</h3>
        <span className="text-xs text-gray-400">計 {total}回</span>
      </div>
      <div className="divide-y divide-gray-50">
        {sorted.map(p => {
          const count = visitCountMap[p.id] || 0;
          const pct = Math.round((count / max) * 100);
          const isOver = count >= VISIT_LIMIT;
          const reminder = reportReminders?.find(r => r.patient.id === p.id);

          return (
            <div key={p.id} className={`px-4 py-3 ${isOver ? 'bg-orange-50/50' : ''}`}>
              <div className="flex items-center justify-between mb-1.5">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-sm font-medium text-gray-800">{p.name}</span>
                  {isOver && <AlertTriangle size={14} className="text-orange-500" />}
                  {/* 報告書バッジ */}
                  {reminder && (() => {
                    const { days } = reminder;
                    if (days === null) return null;
                    if (days < 0) return (
                      <span className="text-xs text-red-600 bg-red-100 px-1.5 py-0.5 rounded-full">{Math.abs(days)}日超過</span>
                    );
                    if (days <= 30) return (
                      <span className="text-xs text-orange-600 bg-orange-100 px-1.5 py-0.5 rounded-full">あと{days}日</span>
                    );
                    return (
                      <span className="text-xs text-green-600 bg-green-100 px-1.5 py-0.5 rounded-full flex items-center gap-1">
                        <CheckCircle2 size={10} />あと{days}日
                      </span>
                    );
                  })()}
                </div>
                <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                  isOver ? 'bg-orange-100 text-orange-700' : c.badge}`}>
                  {count}回{isOver ? '！' : ''}
                </span>
              </div>
              <div className="w-full bg-gray-100 rounded-full h-1.5">
                <div className={`${isOver ? 'bg-orange-400' : c.bar} h-1.5 rounded-full transition-all`}
                  style={{ width: `${pct}%` }} />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
