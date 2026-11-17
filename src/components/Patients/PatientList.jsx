import React, { useState } from 'react';
import { useApp } from '../../App';
import { Plus, Search, User, MapPin, Calendar, CheckCircle2, Clock, ClipboardList } from 'lucide-react';

export default function PatientList() {
  const { patients, reports, navigate } = useApp();
  const now = new Date();
  const cy = now.getFullYear();
  const cm = now.getMonth() + 1;
  const [tab, setTab] = useState('fullTime');
  const [query, setQuery] = useState('');
  const [showTerminated, setShowTerminated] = useState(false);

  const activePatients = patients.filter(p => !p.terminated);
  const terminatedPatients = patients.filter(p => p.terminated);

  const filtered = activePatients.filter(p =>
    p.type === tab &&
    (!query || p.name?.includes(query) || p.address?.includes(query))
  );
  const terminatedFiltered = terminatedPatients.filter(p =>
    p.type === tab &&
    (!query || p.name?.includes(query) || p.address?.includes(query))
  );
  const ftCount = activePatients.filter(p => p.type === 'fullTime').length;
  const ptCount = activePatients.filter(p => p.type === 'partTime').length;
  const todayStr = now.toISOString().split('T')[0];

  return (
    <div>
      <div className="flex items-center justify-between mb-5">
        <h2 className="text-xl font-bold text-gray-800">患者一覧</h2>
        <button
          onClick={() => navigate('patient-form', { editingPatient: null })}
          className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2.5 rounded-xl hover:bg-blue-700 transition-colors text-sm font-medium">
          <Plus size={18} /><span>患者登録</span>
        </button>
      </div>

      <div className="flex border-b border-gray-200 mb-4">
        {[['fullTime', '正社員先', ftCount], ['partTime', '副業先', ptCount]].map(([val, label, count]) => (
          <button key={val} onClick={() => setTab(val)}
            className={`flex-1 py-3 text-sm font-medium transition-colors ${
              tab === val ? 'border-b-2 border-blue-600 text-blue-600' : 'text-gray-500 hover:text-gray-700'}`}>
            {label}
            <span className="ml-2 bg-gray-100 text-gray-600 text-xs px-2 py-0.5 rounded-full">{count}</span>
          </button>
        ))}
      </div>

      <div className="relative mb-4">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
        <input type="text" placeholder="患者名・住所で検索..." value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="w-full pl-9 pr-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-400" />
      </div>

      {/* 確認チェックリスト印刷ボタン（正社員先のみ） */}
      {tab === 'fullTime' && (
        <button
          onClick={() => navigate('check-list')}
          className="w-full flex items-center justify-center gap-2 bg-gray-100 text-gray-600 py-2.5 rounded-xl text-sm font-medium hover:bg-gray-200 transition-colors mb-1">
          <ClipboardList size={16} />確認チェックリストを印刷
        </button>
      )}

      {/* 月次報告書ステータスサマリー（正社員先のみ） */}
      {tab === 'fullTime' && filtered.length > 0 && (() => {
        const eligible = filtered.filter(p => !p.isTrial);
        const isNoVisit = (p) => {
          const effResume = p.hospitalResumeDate || p.hospitalizedUntil;
          return (p.hospitalized && p.hospitalizedFrom && p.hospitalizedFrom <= todayStr && !(effResume && todayStr >= effResume)) ||
            (p.paused && p.pausedFrom && p.pausedFrom <= todayStr && !p.pausedUntil) ||
            reports.some(r => r.patientId === p.id && r.type === 'ft-monthly' && r.year === cy && r.month === cm && r.noVisit);
        };
        const noVisitIds = new Set(eligible.filter(isNoVisit).map(p => p.id));
        const total = eligible.filter(p => !noVisitIds.has(p.id)).length;
        const done = eligible.filter(p => !noVisitIds.has(p.id) && reports.some(r =>
          r.patientId === p.id && r.type === 'ft-monthly' && r.year === cy && r.month === cm && !r.noVisit
        )).length;
        return (
          <div className={`flex items-center justify-between px-4 py-2.5 rounded-xl text-sm font-medium mb-3 ${
            done === total ? 'bg-green-50 text-green-700 border border-green-200' : 'bg-orange-50 text-orange-700 border border-orange-200'}`}>
            <span>{cy}年{cm}月の月次報告書</span>
            <span className="font-bold">{done} / {total} 完了</span>
          </div>
        );
      })()}

      {filtered.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <User size={48} className="mx-auto mb-3 opacity-25" />
          <p className="text-sm">患者が登録されていません</p>
          <p className="text-xs mt-1">「患者登録」から追加してください</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map(p => {
            const monthReport = reports.find(r =>
              r.patientId === p.id && r.type === 'ft-monthly' && r.year === cy && r.month === cm
            );
            const pauseStarted = p.paused && p.pausedFrom && p.pausedFrom <= todayStr && !p.pausedUntil;
            const pauseScheduled = p.paused && p.pausedFrom && p.pausedFrom > todayStr;
            const effectiveResume = p.hospitalResumeDate || p.hospitalizedUntil;
            const hospitalActive = p.hospitalized && p.hospitalizedFrom && p.hospitalizedFrom <= todayStr && !(effectiveResume && todayStr >= effectiveResume);
            const hospitalScheduled = p.hospitalized && p.hospitalizedFrom && p.hospitalizedFrom > todayStr;
            const isNoVisitMonth =
              hospitalActive ||
              pauseStarted ||
              !!monthReport?.noVisit;
            const hasMonthlyReport = !isNoVisitMonth && !!monthReport;
            return (
              <PatientCard key={p.id} patient={p}
                hasMonthlyReport={hasMonthlyReport}
                isNoVisitMonth={isNoVisitMonth}
                pauseScheduled={pauseScheduled ? p.pausedFrom : null}
                hospitalScheduled={hospitalScheduled ? p.hospitalizedFrom : null}
                hospitalActive={hospitalActive}
                onClick={() => navigate('patient-detail', { patient: p })} />
            );
          })}
        </div>
      )}

      {terminatedFiltered.length > 0 && (
        <div className="mt-4">
          <button onClick={() => setShowTerminated(!showTerminated)}
            className="text-xs text-gray-400 hover:text-gray-600 flex items-center gap-1 py-2">
            {showTerminated ? '▲' : '▼'} 終了した患者（{terminatedFiltered.length}名）
          </button>
          {showTerminated && (
            <div className="space-y-3 mt-2">
              {terminatedFiltered.map(p => (
                <PatientCard key={p.id} patient={p} terminated
                  onClick={() => navigate('patient-detail', { patient: p })} />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function PatientCard({ patient, onClick, terminated, hasMonthlyReport, isNoVisitMonth, pauseScheduled, hospitalScheduled, hospitalActive }) {
  const days = Array.isArray(patient.visitDays)
    ? patient.visitDays.join('・')
    : (patient.visitDays || '');
  return (
    <button onClick={onClick}
      className={`w-full rounded-2xl shadow-sm border p-4 text-left transition-all ${
        terminated
          ? 'bg-gray-50 border-gray-200 opacity-70 hover:opacity-90'
          : 'bg-white border-gray-100 hover:shadow-md hover:border-blue-100'}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-baseline gap-2 mb-1 flex-wrap">
            <span className={`font-semibold text-lg ${terminated ? 'text-gray-500' : 'text-gray-900'}`}>{patient.name}</span>
            <span className="text-gray-400 text-sm">{patient.age}歳 / {patient.gender}</span>
            {terminated && (
              <span className="text-xs px-2 py-0.5 rounded-full bg-gray-200 text-gray-500 font-medium">
                終了：{patient.terminatedReason}
              </span>
            )}
          </div>
          {patient.address && (
            <div className="flex items-center gap-1.5 text-gray-500 text-sm mb-1">
              <MapPin size={13} /><span className="truncate">{patient.address}</span>
            </div>
          )}
          {!terminated && days && (
            <div className="flex items-center gap-1.5 text-gray-500 text-sm">
              <Calendar size={13} /><span>{days}曜日 {patient.visitTime}</span>
            </div>
          )}
          {terminated && patient.terminatedDate && (
            <p className="text-xs text-gray-400 mt-0.5">終了日：{patient.terminatedDate.replace(/-/g, '/')}</p>
          )}
          {patient.diagnosis && (
            <p className="text-xs text-gray-400 mt-1 truncate">{patient.diagnosis}</p>
          )}
        </div>
        <div className="flex flex-col items-end gap-1.5 shrink-0">
          <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${
            patient.type === 'fullTime' ? 'bg-blue-100 text-blue-700' : 'bg-emerald-100 text-emerald-700'}`}>
            {patient.type === 'fullTime' ? '正社員先' : '副業先'}
          </span>
          {!terminated && hospitalActive && (
            <span className="text-xs text-red-600 font-medium">入院中</span>
          )}
          {!terminated && hospitalScheduled && (
            <span className="text-xs text-orange-500 font-medium">{hospitalScheduled.replace(/-/g, '/').slice(5)}〜入院予定</span>
          )}
          {patient.paused && !patient.pausedUntil && !terminated && (
            pauseScheduled
              ? <span className="text-xs text-yellow-600 font-medium">{pauseScheduled.replace(/-/g, '/').slice(5)}〜休止予定</span>
              : <span className="text-xs text-yellow-600 font-medium">休止中{patient.pausedReason ? `・${patient.pausedReason}` : ''}</span>
          )}
          {patient.type === 'fullTime' && !patient.isTrial && !terminated && (
            isNoVisitMonth
              ? <span className="text-xs text-gray-400 font-medium">今月なし</span>
              : hasMonthlyReport
                ? <span className="flex items-center gap-1 text-xs text-green-600 font-medium"><CheckCircle2 size={12} />月報済</span>
                : <span className="flex items-center gap-1 text-xs text-orange-500 font-medium"><Clock size={12} />月報未</span>
          )}
        </div>
      </div>
    </button>
  );
}
