import React, { useState } from 'react';
import { useApp } from '../../App';
import { Edit, FileText, Clock, ChevronRight, ChevronDown, ChevronUp, MapPin, Calendar, AlertCircle, User, NotebookPen, BedDouble, Plus, Trash2, XCircle, AlertTriangle, ClipboardList, CheckSquare, Square, ClipboardPen, PauseCircle, Send } from 'lucide-react';
import { formatDate, REPORT_LABELS, generateId } from '../../utils/helpers';

const ADL_LABELS = [
  ['turning', '寝返り'], ['sittingUp', '起き上り'], ['standingUp', '立ち上り'],
  ['transfer', '移乗'], ['standing', '立位'], ['walking', '歩行'],
];

const STATUS_OPTIONS = [
  { value: 'hospitalized', label: '入院中', color: 'red' },
  { value: 'other', label: 'その他', color: 'gray' },
];

export default function PatientDetail() {
  const { selectedPatient, patients, reports, patientDailyReports, navigate, savePatients, saveReports } = useApp();
  const [reportHistoryOpen, setReportHistoryOpen] = useState(false);
  const [dailyHistoryOpen, setDailyHistoryOpen] = useState(false);
  const [statusNote, setStatusNote] = useState('');
  const [treatmentTemplate, setTreatmentTemplate] = useState(null); // nullは未編集を示す
  const [newSpotDate, setNewSpotDate] = useState('');
  const [newSpotTime, setNewSpotTime] = useState('');
  const [newAbsentDate, setNewAbsentDate] = useState('');
  const [newEmergencyDate, setNewEmergencyDate] = useState('');
  const [newEmergencyNote, setNewEmergencyNote] = useState('');
  const [showOldAbsent, setShowOldAbsent] = useState(false);
  const [showOldSpot, setShowOldSpot] = useState(false);
  const [newFurikaeDate, setNewFurikaeDate] = useState('');
  const [newFurikaeTime, setNewFurikaeTime] = useState('');
  const [newFurikaeFrom, setNewFurikaeFrom] = useState('');
  const [showOldFurikae, setShowOldFurikae] = useState(false);
  const [newConfirmText, setNewConfirmText] = useState('');
  const [showTerminateForm, setShowTerminateForm] = useState(false);
  const [terminateReason, setTerminateReason] = useState('');
  const [terminateReasonNote, setTerminateReasonNote] = useState('');
  const [terminateDate, setTerminateDate] = useState(new Date().toISOString().split('T')[0]);

  const patient = patients.find(p => p.id === selectedPatient?.id) || selectedPatient;
  if (!patient) return null;

  const setPatientStatus = (status, note = '') => {
    const updated = patients.map(p =>
      p.id === patient.id ? { ...p, status, statusNote: note } : p
    );
    savePatients(updated);
  };

  const addSpotDate = () => {
    if (!newSpotDate) return;
    const current = patient.spotDates || [];
    if (current.some(s => (s.date || s) === newSpotDate)) return;
    const entry = { date: newSpotDate, time: newSpotTime };
    const sorted = [...current, entry].sort((a, b) => (a.date || a).localeCompare(b.date || b));
    const updated = patients.map(p => p.id === patient.id ? { ...p, spotDates: sorted } : p);
    savePatients(updated);
    setNewSpotDate('');
    setNewSpotTime('');
  };

  const removeSpotDate = (date) => {
    const updated = patients.map(p =>
      p.id === patient.id ? { ...p, spotDates: (p.spotDates || []).filter(s => (s.date || s) !== date) } : p
    );
    savePatients(updated);
  };

  const addAbsentDate = () => {
    if (!newAbsentDate) return;
    const current = patient.absentDates || [];
    if (current.includes(newAbsentDate)) return;
    const updated = patients.map(p =>
      p.id === patient.id ? { ...p, absentDates: [...current, newAbsentDate].sort() } : p
    );
    savePatients(updated);
    setNewAbsentDate('');
  };

  const removeAbsentDate = (date) => {
    const updated = patients.map(p =>
      p.id === patient.id ? { ...p, absentDates: (p.absentDates || []).filter(d => d !== date) } : p
    );
    savePatients(updated);
  };

  const addFurikae = () => {
    if (!newFurikaeDate) return;
    const entry = { date: newFurikaeDate, time: newFurikaeTime, type: 'furikae', fromDate: newFurikaeFrom };
    const spotSorted = [...(patient.spotDates || []), entry].sort((a, b) => (a.date || a).localeCompare(b.date || b));
    let newAbsentDates = patient.absentDates || [];
    if (newFurikaeFrom && !newAbsentDates.includes(newFurikaeFrom)) {
      newAbsentDates = [...newAbsentDates, newFurikaeFrom].sort();
    }
    const updated = patients.map(p =>
      p.id === patient.id ? { ...p, spotDates: spotSorted, absentDates: newAbsentDates } : p
    );
    savePatients(updated);
    setNewFurikaeDate(''); setNewFurikaeTime(''); setNewFurikaeFrom('');
  };

  const removeFurikae = (date) => {
    const entry = (patient.spotDates || []).find(s => (s.date || s) === date && s.type === 'furikae');
    let newAbsentDates = patient.absentDates || [];
    if (entry?.fromDate) {
      newAbsentDates = newAbsentDates.filter(d => d !== entry.fromDate);
    }
    const updated = patients.map(p =>
      p.id === patient.id
        ? { ...p, spotDates: (p.spotDates || []).filter(s => !((s.date || s) === date && s.type === 'furikae')), absentDates: newAbsentDates }
        : p
    );
    savePatients(updated);
  };

  const addEmergency = () => {
    if (!newEmergencyDate) return;
    const current = patient.emergencyTransports || [];
    const entry = { date: newEmergencyDate, note: newEmergencyNote.trim() };
    const sorted = [...current, entry].sort((a, b) => a.date.localeCompare(b.date));
    const updated = patients.map(p => p.id === patient.id ? { ...p, emergencyTransports: sorted } : p);
    savePatients(updated);
    setNewEmergencyDate('');
    setNewEmergencyNote('');
  };

  const removeEmergency = (date) => {
    const updated = patients.map(p =>
      p.id === patient.id ? { ...p, emergencyTransports: (p.emergencyTransports || []).filter(e => e.date !== date) } : p
    );
    savePatients(updated);
  };

  const handleTerminate = () => {
    if (!terminateReason) return;
    const reason = terminateReason === 'その他' && terminateReasonNote
      ? `その他（${terminateReasonNote}）`
      : terminateReason;
    const updated = patients.map(p =>
      p.id === patient.id
        ? { ...p, terminated: true, terminatedReason: reason, terminatedDate: terminateDate, status: '', statusNote: '' }
        : p
    );
    savePatients(updated);
    setShowTerminateForm(false);
  };

  const addConfirmItem = () => {
    if (!newConfirmText.trim()) return;
    const item = { id: generateId(), text: newConfirmText.trim(), done: false, createdAt: new Date().toISOString().split('T')[0] };
    const updated = patients.map(p =>
      p.id === patient.id ? { ...p, confirmItems: [...(p.confirmItems || []), item] } : p
    );
    savePatients(updated);
    setNewConfirmText('');
  };

  const toggleConfirmItem = (itemId) => {
    const updated = patients.map(p => {
      if (p.id !== patient.id) return p;
      return { ...p, confirmItems: (p.confirmItems || []).map(item =>
        item.id === itemId ? { ...item, done: !item.done } : item
      )};
    });
    savePatients(updated);
  };

  const deleteConfirmItem = (itemId) => {
    const updated = patients.map(p =>
      p.id !== patient.id ? p : { ...p, confirmItems: (p.confirmItems || []).filter(item => item.id !== itemId) }
    );
    savePatients(updated);
  };

  const handleReactivate = () => {
    const updated = patients.map(p =>
      p.id === patient.id
        ? { ...p, terminated: false, terminatedReason: '', terminatedDate: '' }
        : p
    );
    savePatients(updated);
  };

  const days = Array.isArray(patient.visitDays) ? patient.visitDays.join('・') : (patient.visitDays || '');
  const patientReports = reports
    .filter(r => r.patientId === patient.id)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  const dailyReports = (patientDailyReports || [])
    .filter(r => r.patientId === patient.id)
    .sort((a, b) => b.date.localeCompare(a.date));

  const todayStr = new Date().toISOString().split('T')[0];
  const hasTodayReport = dailyReports.some(r => r.date === todayStr);

  // 副業先：施術報告書リマインダー計算
  const lastSixMonthReport = patientReports
    .filter(r => r.type === 'pt-sixmonth')[0];
  const lastReportDate = lastSixMonthReport?.createdAt?.split('T')[0] || null;
  // 手動設定 or 自動計算（前回+6ヶ月）
  const nextDueDate = (() => {
    if (patient.nextReportDueDate) return new Date(patient.nextReportDueDate);
    if (lastReportDate) {
      const d = new Date(lastReportDate);
      d.setMonth(d.getMonth() + 6);
      return d;
    }
    return null;
  })();
  const daysUntilDue = nextDueDate
    ? Math.round((nextDueDate.getTime() - new Date().setHours(0,0,0,0)) / (1000 * 60 * 60 * 24))
    : null;

  const reportButtons = patient.type === 'fullTime'
    ? [
        { view: 'report-ft-experience', label: '体験報告書', sub: '初回・LINE出力', color: 'blue' },
        { view: 'report-ft-monthly', label: '月次報告書', sub: '毎月・LINE出力', color: 'blue' },
      ]
    : [
        { view: 'report-pt-experience', label: '体験報告書', sub: '初回・Excel出力', color: 'emerald' },
        { view: 'report-pt-sixmonth', label: '施術報告書', sub: '半年毎・Excel出力', color: 'emerald' },
      ];

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 mb-1 flex-wrap">
            <h2 className="text-2xl font-bold text-gray-900">{patient.name}</h2>
            <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${
              patient.type === 'fullTime' ? 'bg-blue-100 text-blue-700' : 'bg-emerald-100 text-emerald-700'}`}>
              {patient.type === 'fullTime' ? '正社員先' : '副業先'}
            </span>
            {patient.isTrial && (
              <span className="text-xs px-2.5 py-1 rounded-full font-medium bg-amber-100 text-amber-700">体験</span>
            )}
            {patient.visitSchedule === 'spot' && !patient.isTrial && (
              <span className="text-xs px-2.5 py-1 rounded-full font-medium bg-purple-100 text-purple-700">スポット</span>
            )}
            {patient.status && (() => {
              const opt = STATUS_OPTIONS.find(o => o.value === patient.status);
              const colors = { yellow: 'bg-yellow-100 text-yellow-700', red: 'bg-red-100 text-red-700', gray: 'bg-gray-200 text-gray-600' };
              return (
                <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${colors[opt?.color || 'gray']}`}>
                  {opt?.label || patient.status}{patient.statusNote ? `：${patient.statusNote}` : ''}
                </span>
              );
            })()}
          </div>
          <p className="text-gray-500 text-sm">{patient.age}歳 / {patient.gender}</p>
        </div>
        <button onClick={() => navigate('patient-form', { editingPatient: patient })}
          className="flex items-center gap-1.5 px-3 py-2 bg-gray-100 text-gray-700 rounded-xl text-sm hover:bg-gray-200 transition-colors">
          <Edit size={15} /><span>編集</span>
        </button>
      </div>

      {/* 体験終了→定期訪問に変更 */}
      {patient.isTrial && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4">
          <p className="text-sm font-semibold text-amber-800 mb-1">体験患者として登録されています</p>
          <p className="text-xs text-amber-600 mb-3">体験が終了して定期訪問になった場合は、下のボタンで切り替えてください。</p>
          <div className="flex flex-col gap-2">
            <button
              onClick={() => {
                if (!confirm(`「${patient.name}」を体験から定期訪問に変更しますか？`)) return;
                const trialDate = (patient.spotDates?.[0]?.date || patient.spotDates?.[0]) || new Date().toISOString().split('T')[0];
                const updated = patients.map(p =>
                  p.id === patient.id
                    ? { ...p, isTrial: false, visitSchedule: 'regular', trialDates: p.spotDates || [], startDate: trialDate }
                    : p
                );
                savePatients(updated);
              }}
              className="w-full py-2.5 bg-amber-500 text-white rounded-xl text-sm font-semibold hover:bg-amber-600 transition-colors"
            >
              体験終了 → 定期訪問に変更する
            </button>
            <button
              onClick={() => {
                if (!confirm(`「${patient.name}」を定期訪問に変更します。同意書取得まで施術を保留しますか？`)) return;
                const trialDate = (patient.spotDates?.[0]?.date || patient.spotDates?.[0]) || new Date().toISOString().split('T')[0];
                const updated = patients.map(p =>
                  p.id === patient.id
                    ? { ...p, isTrial: false, visitSchedule: 'regular', trialDates: p.spotDates || [], consentObtained: false, startDate: trialDate }
                    : p
                );
                savePatients(updated);
              }}
              className="w-full py-2.5 bg-gray-200 text-gray-700 rounded-xl text-sm font-semibold hover:bg-gray-300 transition-colors"
            >
              体験終了 → 同意書取得後に開始（保留）
            </button>
          </div>
        </div>
      )}

      {/* 同意書未取得バナー */}
      {!patient.isTrial && patient.consentObtained === false && (
        <div className="bg-gray-50 border border-gray-300 rounded-2xl p-4">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs bg-gray-400 text-white px-2 py-0.5 rounded-full font-bold">同意書待ち</span>
            <p className="text-sm font-semibold text-gray-700">同意書が未取得です</p>
          </div>
          <p className="text-xs text-gray-500 mb-3">同意書が取得されるまでスケジュールに「同意書待ち」と表示されます。</p>
          <button
            onClick={() => {
              const updated = patients.map(p =>
                p.id === patient.id ? { ...p, consentObtained: true } : p
              );
              savePatients(updated);
            }}
            className="w-full py-2.5 bg-green-600 text-white rounded-xl text-sm font-semibold hover:bg-green-700 transition-colors"
          >
            ✓ 同意書取得済みにする
          </button>
        </div>
      )}

      {/* 一時休止管理 */}
      <PausePanel patient={patient} patients={patients} savePatients={savePatients} />

      {/* 入院管理 */}
      <HospitalizationPanel patient={patient} patients={patients} savePatients={savePatients} />

      {/* 確認事項チェックリスト */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4">
        <div className="flex items-center gap-2 text-sm font-semibold text-gray-600 mb-3">
          <ClipboardList size={16} className="text-blue-500" />確認事項
        </div>
        <div className="flex gap-2 mb-3">
          <input
            value={newConfirmText}
            onChange={e => setNewConfirmText(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && addConfirmItem()}
            placeholder="例：保険証を確認、次回同意書を持参"
            className="flex-1 px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
          />
          <button onClick={addConfirmItem}
            className="flex items-center gap-1 px-3 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors">
            <Plus size={15} />追加
          </button>
        </div>
        {(patient.confirmItems || []).length === 0 ? (
          <p className="text-xs text-gray-400 text-center py-1">確認事項はありません</p>
        ) : (
          <div className="space-y-1.5">
            {(patient.confirmItems || []).map(item => (
              <div key={item.id} className={`flex items-center gap-2 px-3 py-2.5 rounded-xl transition-colors ${item.done ? 'bg-gray-50' : 'bg-blue-50'}`}>
                <button onClick={() => toggleConfirmItem(item.id)} className="shrink-0">
                  {item.done
                    ? <CheckSquare size={18} className="text-gray-400" />
                    : <Square size={18} className="text-blue-500" />}
                </button>
                <span className={`flex-1 text-sm ${item.done ? 'line-through text-gray-400' : 'text-gray-800'}`}>
                  {item.text}
                </span>
                <button onClick={() => deleteConfirmItem(item.id)}
                  className="shrink-0 text-gray-300 hover:text-red-500 transition-colors">
                  <Trash2 size={15} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 振替記録 */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4">
        <div className="flex items-center gap-2 text-sm font-semibold text-gray-600 mb-3">
          <Calendar size={16} className="text-blue-500" />振替
        </div>
        <div className="space-y-2 mb-3">
          <div className="flex gap-2 flex-wrap">
            <input type="date" value={newFurikaeDate} onChange={e => setNewFurikaeDate(e.target.value)}
              className="flex-1 min-w-0 px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-400" placeholder="振替日" />
            <input type="time" value={newFurikaeTime} onChange={e => setNewFurikaeTime(e.target.value)}
              className="w-28 px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-400" />
            <button onClick={addFurikae}
              className="flex items-center gap-1 px-3 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors">
              <Plus size={15} />追加
            </button>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-gray-500 shrink-0">元の訪問日（キャンセル）</span>
            <input type="date" value={newFurikaeFrom} onChange={e => setNewFurikaeFrom(e.target.value)}
              className="flex-1 px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-400" />
          </div>
        </div>
        {(() => {
          const now = new Date();
          const thisMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
          const nextMonth = `${now.getFullYear()}-${String(now.getMonth() + 2).padStart(2, '0')}`.replace(/-13$/, `${now.getFullYear() + 1}-01`);
          const all = (patient.spotDates || []).filter(s => s.type === 'furikae');
          const visible = all.filter(s => s.date.slice(0, 7) === thisMonth || s.date.slice(0, 7) === nextMonth);
          const old = all.filter(s => s.date.slice(0, 7) !== thisMonth && s.date.slice(0, 7) !== nextMonth);
          if (all.length === 0) return <p className="text-xs text-gray-400 text-center py-1">登録されていません</p>;
          return (
            <div className="space-y-1.5">
              {visible.map(s => (
                <div key={s.date} className="flex items-center justify-between px-3 py-2 bg-blue-50 rounded-xl">
                  <div>
                    <span className="text-sm font-medium text-blue-700">振替　{s.date.replace(/-/g, '/')}{s.time ? `　${s.time}` : ''}</span>
                    {s.fromDate && <span className="text-xs text-gray-400 ml-2">← {s.fromDate.replace(/-/g, '/')}から</span>}
                  </div>
                  <button onClick={() => removeFurikae(s.date)} className="text-gray-300 hover:text-red-500 transition-colors"><Trash2 size={15} /></button>
                </div>
              ))}
              {old.length > 0 && (
                <>
                  <button onClick={() => setShowOldFurikae(v => !v)} className="text-xs text-gray-400 hover:text-gray-600 flex items-center gap-1 py-1">
                    {showOldFurikae ? '▲' : '▼'} それ以外（{old.length}件）
                  </button>
                  {showOldFurikae && old.map(s => (
                    <div key={s.date} className="flex items-center justify-between px-3 py-2 bg-blue-50 rounded-xl opacity-60">
                      <div>
                        <span className="text-sm font-medium text-blue-700">振替　{s.date.replace(/-/g, '/')}{s.time ? `　${s.time}` : ''}</span>
                        {s.fromDate && <span className="text-xs text-gray-400 ml-2">← {s.fromDate.replace(/-/g, '/')}から</span>}
                      </div>
                      <button onClick={() => removeFurikae(s.date)} className="text-gray-300 hover:text-red-500 transition-colors"><Trash2 size={15} /></button>
                    </div>
                  ))}
                </>
              )}
            </div>
          );
        })()}
      </div>

      {/* 救急搬送記録 */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4">
        <div className="flex items-center gap-2 text-sm font-semibold text-gray-600 mb-3">
          <AlertCircle size={16} className="text-red-500" />救急搬送記録
        </div>
        <div className="space-y-2 mb-3">
          <div className="flex gap-2">
            <input type="date" value={newEmergencyDate} onChange={e => setNewEmergencyDate(e.target.value)}
              className="flex-1 px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-red-400" />
            <button onClick={addEmergency}
              className="flex items-center gap-1 px-3 py-2 bg-red-500 text-white rounded-lg text-sm font-medium hover:bg-red-600 transition-colors">
              <Plus size={15} />追加
            </button>
          </div>
          <input type="text" value={newEmergencyNote} onChange={e => setNewEmergencyNote(e.target.value)}
            placeholder="状況メモ（例：転倒による骨折、意識障害など）"
            className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-red-400" />
        </div>
        {(patient.emergencyTransports || []).length === 0 ? (
          <p className="text-xs text-gray-400 text-center py-1">登録されていません</p>
        ) : (
          <div className="space-y-1.5">
            {(patient.emergencyTransports || []).map(e => (
              <div key={e.date} className="flex items-center justify-between px-3 py-2 bg-red-50 rounded-xl">
                <div>
                  <span className="text-sm font-medium text-gray-700">{e.date.replace(/-/g, '/')}</span>
                  {e.note && <span className="text-xs text-gray-500 ml-2">{e.note}</span>}
                </div>
                <button onClick={() => removeEmergency(e.date)} className="text-gray-300 hover:text-red-500 transition-colors">
                  <Trash2 size={15} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* お休み予定日 */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4">
        <div className="flex items-center gap-2 text-sm font-semibold text-gray-600 mb-3">
          <Calendar size={16} className="text-orange-400" />お休み予定日
        </div>
        <div className="flex gap-2 mb-3">
          <input type="date" value={newAbsentDate} onChange={e => setNewAbsentDate(e.target.value)}
            className="flex-1 px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-400" />
          <button onClick={addAbsentDate}
            className="flex items-center gap-1 px-3 py-2 bg-orange-500 text-white rounded-lg text-sm font-medium hover:bg-orange-600 transition-colors">
            <Plus size={15} />追加
          </button>
        </div>
        {(() => {
          const now = new Date();
          const thisMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
          const nextMonth = `${now.getFullYear()}-${String(now.getMonth() + 2).padStart(2, '0')}`.replace(/-13$/, `${now.getFullYear() + 1}-01`);
          const all = patient.absentDates || [];
          const visible = all.filter(d => d.slice(0, 7) === thisMonth || d.slice(0, 7) === nextMonth);
          const old = all.filter(d => d.slice(0, 7) !== thisMonth && d.slice(0, 7) !== nextMonth);
          if (all.length === 0) return <p className="text-xs text-gray-400 text-center py-1">登録されていません</p>;
          return (
            <div className="space-y-1.5">
              {visible.map(d => (
                <div key={d} className="flex items-center justify-between px-3 py-2 bg-orange-50 rounded-xl">
                  <span className="text-sm text-gray-700">{d.replace(/-/g, '/')}</span>
                  <button onClick={() => removeAbsentDate(d)} className="text-gray-300 hover:text-red-500 transition-colors"><Trash2 size={15} /></button>
                </div>
              ))}
              {old.length > 0 && (
                <>
                  <button onClick={() => setShowOldAbsent(v => !v)}
                    className="text-xs text-gray-400 hover:text-gray-600 flex items-center gap-1 py-1">
                    {showOldAbsent ? '▲' : '▼'} それ以外（{old.length}件）
                  </button>
                  {showOldAbsent && old.map(d => (
                    <div key={d} className="flex items-center justify-between px-3 py-2 bg-orange-50 rounded-xl opacity-60">
                      <span className="text-sm text-gray-700">{d.replace(/-/g, '/')}</span>
                      <button onClick={() => removeAbsentDate(d)} className="text-gray-300 hover:text-red-500 transition-colors"><Trash2 size={15} /></button>
                    </div>
                  ))}
                </>
              )}
            </div>
          );
        })()}
      </div>

      {/* スポット患者の訪問予定日 */}
      {patient.visitSchedule === 'spot' && (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-gray-600 mb-3">
            <Calendar size={16} className="text-purple-500" />訪問予定日
          </div>
          <div className="flex gap-2 mb-3 flex-wrap">
            <input type="date" value={newSpotDate} onChange={e => setNewSpotDate(e.target.value)}
              className="flex-1 min-w-0 px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-purple-400" />
            <input type="time" value={newSpotTime} onChange={e => setNewSpotTime(e.target.value)}
              className="w-28 px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-purple-400" />
            <button onClick={addSpotDate}
              className="flex items-center gap-1 px-3 py-2 bg-purple-600 text-white rounded-lg text-sm font-medium hover:bg-purple-700 transition-colors">
              <Plus size={15} />追加
            </button>
          </div>
          {(() => {
            const now = new Date();
            const thisMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
            const nextMonth = `${now.getFullYear()}-${String(now.getMonth() + 2).padStart(2, '0')}`.replace(/-13$/, `${now.getFullYear() + 1}-01`);
            const all = patient.spotDates || [];
            const visible = all.filter(s => { const d = s.date || s; return d.slice(0, 7) === thisMonth || d.slice(0, 7) === nextMonth; });
            const old = all.filter(s => { const d = s.date || s; return d.slice(0, 7) !== thisMonth && d.slice(0, 7) !== nextMonth; });
            if (all.length === 0) return <p className="text-xs text-gray-400 text-center py-2">予定日が登録されていません</p>;
            return (
              <div className="space-y-1.5">
                {visible.map(s => {
                  const d = s.date || s; const t = s.time || '';
                  return (
                    <div key={d} className="flex items-center justify-between px-3 py-2 bg-purple-50 rounded-xl">
                      <span className="text-sm text-gray-700">{d.replace(/-/g, '/')}{t ? `　${t}` : ''}</span>
                      <button onClick={() => removeSpotDate(d)} className="text-gray-300 hover:text-red-500 transition-colors"><Trash2 size={15} /></button>
                    </div>
                  );
                })}
                {old.length > 0 && (
                  <>
                    <button onClick={() => setShowOldSpot(v => !v)}
                      className="text-xs text-gray-400 hover:text-gray-600 flex items-center gap-1 py-1">
                      {showOldSpot ? '▲' : '▼'} それ以外（{old.length}件）
                    </button>
                    {showOldSpot && old.map(s => {
                      const d = s.date || s; const t = s.time || '';
                      return (
                        <div key={d} className="flex items-center justify-between px-3 py-2 bg-purple-50 rounded-xl opacity-60">
                          <span className="text-sm text-gray-700">{d.replace(/-/g, '/')}{t ? `　${t}` : ''}</span>
                          <button onClick={() => removeSpotDate(d)} className="text-gray-300 hover:text-red-500 transition-colors"><Trash2 size={15} /></button>
                        </div>
                      );
                    })}
                  </>
                )}
              </div>
            );
          })()}
        </div>
      )}

      <InfoCard>
        <InfoRow icon={<MapPin size={15} />} label="住所" value={patient.address} />
        <InfoRow icon={<Calendar size={15} />} label="訪問日" value={
          Array.isArray(patient.visitDays) && patient.visitDays.length > 0
            ? patient.visitDays.map(d => {
                const t = patient.visitTimes?.[d] || patient.visitTime || '';
                return t ? `${d}曜 ${t}` : `${d}曜`;
              }).join('　')
            : (days ? `${days}曜日` : '')
        } />
        <InfoRow icon={<Clock size={15} />} label="開始日" value={formatDate(patient.startDate)} />
        {patient.diagnosis && <InfoRow icon={<User size={15} />} label="傷病名" value={patient.diagnosis} />}
        {patient.medicalHistory && <InfoRow icon={<User size={15} />} label="既往歴" value={patient.medicalHistory} />}
      </InfoCard>

      {Object.values(patient.adl || {}).some(Boolean) && (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4">
          <h3 className="text-sm font-semibold text-gray-600 mb-3">ADL状況</h3>
          <div className="grid grid-cols-3 gap-2">
            {ADL_LABELS.map(([key, label]) => patient.adl?.[key] ? (
              <div key={key} className="text-center bg-gray-50 rounded-lg p-2">
                <div className="text-xs text-gray-500 mb-0.5">{label}</div>
                <div className="text-sm font-medium text-gray-800">{patient.adl[key]}</div>
              </div>
            ) : null)}
          </div>
        </div>
      )}

      {patient.cautions && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4">
          <div className="flex items-center gap-2 text-amber-700 font-semibold text-sm mb-2">
            <AlertCircle size={16} />注意事項
          </div>
          <p className="text-amber-800 text-sm whitespace-pre-wrap">{patient.cautions}</p>
        </div>
      )}

      {(patient.consentDoctor || patient.consentHospital || patient.careManager) && (
        <InfoCard title="関連情報">
          {patient.consentDoctor && <InfoRow label="同意医師" value={patient.consentDoctor} />}
          {patient.consentHospital && <InfoRow label="同意病院" value={patient.consentHospital} />}
          {patient.careManager && <InfoRow label="ケアマネージャー" value={patient.careManager} />}
        </InfoCard>
      )}

      {/* 副業先：日報セクション */}

      {/* 申し送り作成 */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4">
        <h3 className="text-sm font-semibold text-gray-600 mb-3">申し送り・報告書</h3>
        <button
          onClick={() => navigate('handover-report', { patient })}
          className="w-full flex items-center justify-between p-4 rounded-xl border bg-indigo-50 border-indigo-200 hover:bg-indigo-100 transition-all mb-2"
        >
          <div className="flex items-center gap-3">
            <Send size={20} className="text-indigo-600" />
            <div className="text-left">
              <div className="font-semibold text-sm text-indigo-800">申し送り作成</div>
              <div className="text-xs text-gray-500">日報・月次報告書をまとめてテキストで共有</div>
            </div>
          </div>
          <ChevronRight size={18} className="text-gray-400" />
        </button>
      </div>

      {/* 報告書作成 */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4">
        <h3 className="text-sm font-semibold text-gray-600 mb-3">報告書作成</h3>

        {/* 正社員先：施術内容テンプレート */}
        {patient.type === 'fullTime' && (
          <div className="mb-3 space-y-2">
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">施術内容テンプレート（月次報告書に自動入力）</label>
              <textarea
                value={treatmentTemplate !== null ? treatmentTemplate : (patient.treatmentTemplate || '')}
                onChange={e => setTreatmentTemplate(e.target.value)}
                rows={4}
                placeholder="例：頸肩部・下肢のマッサージを行い筋緊張や疼痛の緩和、血流循環の改善を図っています。マッサージ後、ストレッチや関節可動域訓練を行い柔軟性の改善と関節拘縮の予防・可動域の改善に取り組んでいます。"
                className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-400 resize-none text-gray-800"
              />
            </div>
            <button
              onClick={() => {
                const val = treatmentTemplate !== null ? treatmentTemplate : (patient.treatmentTemplate || '');
                const updated = patients.map(p =>
                  p.id === patient.id ? { ...p, treatmentTemplate: val } : p
                );
                savePatients(updated);
                setTreatmentTemplate(null);
              }}
              className="w-full py-2 bg-blue-600 text-white rounded-xl text-sm font-semibold hover:bg-blue-700 transition-colors">
              テンプレートを保存
            </button>
          </div>
        )}

        {/* 副業先：施術報告書の要否設定＋リマインダー */}
        {patient.type === 'partTime' && (
          <div className="space-y-2 mb-3">
            {/* 要否トグル */}
            <div className="flex items-center justify-between bg-gray-50 rounded-xl px-3 py-2.5">
              <div>
                <p className="text-sm font-medium text-gray-700">施術報告書（半年毎）が必要</p>
                <p className="text-xs text-gray-400 mt-0.5">
                  {patient.requiresSixMonthReport === false ? '不要（複数名担当など）' : '必要（担当者として作成）'}
                </p>
              </div>
              <button
                onClick={() => {
                  const current = patient.requiresSixMonthReport !== false;
                  const updated = patients.map(p =>
                    p.id === patient.id ? { ...p, requiresSixMonthReport: !current } : p
                  );
                  savePatients(updated);
                }}
                className={`relative w-12 h-6 rounded-full transition-colors shrink-0 ${
                  patient.requiresSixMonthReport !== false ? 'bg-emerald-500' : 'bg-gray-300'}`}>
                <span className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${
                  patient.requiresSixMonthReport !== false ? 'translate-x-6' : 'translate-x-0.5'}`} />
              </button>
            </div>

            {/* リマインダー（要フラグONの場合のみ） */}
            {patient.requiresSixMonthReport !== false && (
              <div className="space-y-2">
                {/* 次回作成日の手動入力 */}
                <div className="flex items-center gap-2 bg-gray-50 rounded-xl px-3 py-2">
                  <label className="text-xs text-gray-500 shrink-0">次回作成日</label>
                  <input
                    type="date"
                    value={patient.nextReportDueDate || ''}
                    onChange={e => {
                      const updated = patients.map(p =>
                        p.id === patient.id ? { ...p, nextReportDueDate: e.target.value || undefined } : p
                      );
                      savePatients(updated);
                    }}
                    className="flex-1 px-2 py-1 border border-gray-200 rounded-lg text-xs bg-white focus:outline-none focus:ring-2 focus:ring-emerald-400"
                  />
                  {patient.nextReportDueDate && (
                    <button
                      onClick={() => {
                        const updated = patients.map(p =>
                          p.id === patient.id ? { ...p, nextReportDueDate: undefined } : p
                        );
                        savePatients(updated);
                      }}
                      className="text-gray-300 hover:text-red-400 transition-colors">
                      <XCircle size={15} />
                    </button>
                  )}
                </div>

                {/* 状態バッジ */}
                {(() => {
                  if (!nextDueDate && !lastReportDate) return (
                    <div className="flex items-center gap-2 bg-yellow-50 border border-yellow-200 rounded-xl px-3 py-2">
                      <AlertTriangle size={14} className="text-yellow-600 shrink-0" />
                      <p className="text-xs font-semibold text-yellow-800">次回作成日を入力してください</p>
                    </div>
                  );
                  if (!nextDueDate) return null;
                  const nextStr = `${nextDueDate.getFullYear()}/${nextDueDate.getMonth()+1}/${nextDueDate.getDate()}`;
                  const lastStr = lastReportDate?.replace(/-/g, '/');
                  if (daysUntilDue < 0) return (
                    <div className="flex items-center gap-2 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
                      <AlertTriangle size={14} className="text-red-600 shrink-0" />
                      <div>
                        <p className="text-xs font-semibold text-red-700">{Math.abs(daysUntilDue)}日超過　期限：{nextStr}</p>
                        {lastStr && <p className="text-xs text-red-400">前回：{lastStr}</p>}
                      </div>
                    </div>
                  );
                  if (daysUntilDue <= 30) return (
                    <div className="flex items-center gap-2 bg-orange-50 border border-orange-200 rounded-xl px-3 py-2">
                      <Clock size={14} className="text-orange-600 shrink-0" />
                      <div>
                        <p className="text-xs font-semibold text-orange-700">あと{daysUntilDue}日　期限：{nextStr}</p>
                        {lastStr && <p className="text-xs text-orange-400">前回：{lastStr}</p>}
                      </div>
                    </div>
                  );
                  return (
                    <div className="flex items-center gap-2 bg-green-50 border border-green-100 rounded-xl px-3 py-2">
                      <Clock size={14} className="text-green-600 shrink-0" />
                      <div>
                        <p className="text-xs font-semibold text-green-700">次回：{nextStr}（あと{daysUntilDue}日）</p>
                        {lastStr && <p className="text-xs text-green-400">前回：{lastStr}</p>}
                      </div>
                    </div>
                  );
                })()}
              </div>
            )}
          </div>
        )}

        {/* 体験問診シート */}
        <div className="mb-2">
          <button
            onClick={() => navigate('trial-consultation', { patient })}
            className="w-full flex items-center justify-between p-4 rounded-xl border bg-amber-50 border-amber-200 hover:bg-amber-100 transition-all"
          >
            <div className="flex items-center gap-3">
              <ClipboardPen size={20} className="text-amber-600" />
              <div className="text-left">
                <div className="font-semibold text-sm text-amber-800">
                  体験問診シート
                  {patient.trialConsultation && <span className="ml-2 text-xs font-normal text-amber-600">入力済み</span>}
                </div>
                <div className="text-xs text-gray-500">初回体験時の問診・施術メモ・書類確認</div>
              </div>
            </div>
            <ChevronRight size={18} className="text-gray-400" />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-2">
          {reportButtons.map(({ view, label, sub, color }) => (
            <button key={view} onClick={() => navigate(view, { patient })}
              className={`flex items-center justify-between p-4 rounded-xl border transition-all ${
                color === 'blue'
                  ? 'bg-blue-50 border-blue-100 hover:bg-blue-100'
                  : 'bg-emerald-50 border-emerald-100 hover:bg-emerald-100'}`}>
              <div className="flex items-center gap-3">
                <FileText size={20} className={color === 'blue' ? 'text-blue-600' : 'text-emerald-600'} />
                <div className="text-left">
                  <div className={`font-semibold text-sm ${color === 'blue' ? 'text-blue-800' : 'text-emerald-800'}`}>
                    {label}
                    {view === 'report-pt-sixmonth' && dailyReports.length > 0 && (
                      <span className="ml-2 text-xs font-normal text-emerald-600">日報{dailyReports.length}件あり</span>
                    )}
                  </div>
                  <div className="text-xs text-gray-500">{sub}</div>
                </div>
              </div>
              <ChevronRight size={18} className="text-gray-400" />
            </button>
          ))}
        </div>
      </div>

      {/* 報告書履歴（常時表示） */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="px-4 py-3 border-b border-gray-100">
          <h3 className="text-sm font-semibold text-gray-600">
            報告書履歴 <span className="text-gray-400 font-normal">({patientReports.length}件)</span>
          </h3>
        </div>
        {patientReports.length === 0 ? (
          <p className="text-xs text-gray-400 text-center py-4">保存された報告書はありません</p>
        ) : (
          <div className="divide-y divide-gray-50">
            {patientReports.map(r => {
              const viewMap = {
                'pt-experience': 'report-pt-experience',
                'pt-sixmonth': 'report-pt-sixmonth',
                'ft-experience': 'report-ft-experience',
                'ft-monthly': 'report-ft-monthly',
              };
              const view = viewMap[r.type];
              return (
                <div key={r.id} className="flex items-center px-4 py-3 hover:bg-gray-50 transition-colors">
                  <button
                    onClick={() => view && navigate(view, { patient })}
                    className="flex-1 flex items-center justify-between text-left min-w-0">
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-gray-800">{REPORT_LABELS[r.type] || r.type}</div>
                      <div className="text-xs text-gray-500">
                        {r.year && r.month ? `${r.year}年${r.month}月` : formatDate(r.createdAt)}
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0 mx-2">
                      <span className="text-xs text-gray-400">{new Date(r.createdAt).toLocaleDateString('ja-JP')}</span>
                      {view && <ChevronRight size={15} className="text-gray-300" />}
                    </div>
                  </button>
                  <button
                    onClick={() => {
                      if (window.confirm(`「${REPORT_LABELS[r.type] || r.type}」を削除しますか？`)) {
                        saveReports(reports.filter(rep => rep.id !== r.id));
                      }
                    }}
                    className="p-2 text-gray-300 hover:text-red-500 active:text-red-600 transition-colors shrink-0">
                    <Trash2 size={16} />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 施術終了 */}
      {patient.terminated ? (
        <div className="bg-gray-100 border border-gray-200 rounded-2xl p-4 space-y-3">
          <div className="flex items-center gap-2 text-gray-600 font-semibold text-sm">
            <XCircle size={16} className="text-gray-500" />施術終了済み
          </div>
          <div className="text-sm text-gray-700 space-y-1">
            <p>終了日：<span className="font-medium">{patient.terminatedDate?.replace(/-/g, '/') || '不明'}</span></p>
            <p>理由：<span className="font-medium">{patient.terminatedReason || '不明'}</span></p>
          </div>
          <button onClick={handleReactivate}
            className="text-xs text-blue-600 hover:text-blue-800 font-medium">
            終了を取り消して再開する
          </button>
        </div>
      ) : (
        <div className="border border-gray-200 rounded-2xl overflow-hidden">
          <button
            onClick={() => setShowTerminateForm(!showTerminateForm)}
            className="w-full flex items-center justify-between px-4 py-3 text-sm text-gray-500 hover:bg-gray-50 transition-colors">
            <div className="flex items-center gap-2">
              <XCircle size={16} className="text-gray-400" />
              施術終了を記録する
            </div>
            {showTerminateForm ? <ChevronUp size={16} className="text-gray-400" /> : <ChevronDown size={16} className="text-gray-400" />}
          </button>
          {showTerminateForm && (
            <div className="px-4 pb-4 space-y-3 border-t border-gray-100 pt-3 bg-white">
              <div>
                <p className="text-xs text-gray-500 mb-2 font-medium">終了理由</p>
                <div className="flex gap-2 flex-wrap">
                  {['お亡くなり', '転居', '卒業', 'その他'].map(r => (
                    <button key={r} onClick={() => setTerminateReason(r)}
                      className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors border ${
                        terminateReason === r
                          ? 'bg-gray-700 text-white border-gray-700'
                          : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'}`}>
                      {r}
                    </button>
                  ))}
                </div>
                {terminateReason === 'その他' && (
                  <input value={terminateReasonNote} onChange={e => setTerminateReasonNote(e.target.value)}
                    placeholder="理由を入力..."
                    className="mt-2 w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-gray-400" />
                )}
              </div>
              <div>
                <p className="text-xs text-gray-500 mb-1 font-medium">終了日</p>
                <input type="date" value={terminateDate} onChange={e => setTerminateDate(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-gray-400" />
              </div>
              <button onClick={handleTerminate} disabled={!terminateReason}
                className="w-full py-2.5 bg-gray-700 text-white rounded-xl text-sm font-semibold hover:bg-gray-800 disabled:opacity-40 transition-colors">
                施術終了として記録する
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function HospitalizationPanel({ patient, patients, savePatients }) {
  const [fromDate, setFromDate] = useState(patient.hospitalizedFrom || '');
  const [dischargeDate, setDischargeDate] = useState(patient.hospitalizedUntil || '');
  const [resumeDate, setResumeDate] = useState(patient.hospitalResumeDate || '');

  const todayStr = new Date().toISOString().split('T')[0];

  const save = (hospitalized, from, discharge, resume) => {
    const updated = patients.map(p =>
      p.id !== patient.id ? p : {
        ...p,
        hospitalized,
        hospitalizedFrom: from || undefined,
        hospitalizedUntil: discharge || undefined,
        hospitalResumeDate: resume || undefined,
      }
    );
    savePatients(updated);
  };

  const isHospitalized = !!patient.hospitalized;
  const effectiveResume = patient.hospitalResumeDate || patient.hospitalizedUntil;
  const isScheduled = isHospitalized && patient.hospitalizedFrom && patient.hospitalizedFrom > todayStr;
  const isActive = isHospitalized && patient.hospitalizedFrom && patient.hospitalizedFrom <= todayStr
    && !(effectiveResume && todayStr >= effectiveResume);

  const borderCls = isActive ? 'bg-red-50 border-red-200' : isScheduled ? 'bg-orange-50 border-orange-200' : 'bg-white border-gray-100';
  const inputCls = isActive ? 'border-red-200 focus:ring-red-300' : 'border-gray-200 focus:ring-orange-300';

  return (
    <div className={`rounded-2xl shadow-sm border p-4 ${borderCls}`}>
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-gray-600">
          <BedDouble size={16} className={isActive ? 'text-red-500' : isScheduled ? 'text-orange-500' : 'text-gray-400'} />
          入院管理
          {isActive && <span className="text-xs bg-red-500 text-white px-2 py-0.5 rounded-full font-bold">入院中</span>}
          {isScheduled && <span className="text-xs bg-orange-400 text-white px-2 py-0.5 rounded-full font-bold">入院予定</span>}
        </div>
        {isHospitalized && (
          <button
            onClick={() => { save(false, '', '', ''); setFromDate(''); setDischargeDate(''); setResumeDate(''); }}
            className="text-xs text-gray-400 hover:text-red-500 transition-colors">解除</button>
        )}
      </div>
      <div className="space-y-2">
        <div className="flex items-center gap-3">
          <span className="text-xs text-gray-500 w-20 shrink-0">入院日</span>
          <input type="date" value={fromDate}
            onChange={e => { setFromDate(e.target.value); if (isHospitalized) save(true, e.target.value, dischargeDate, resumeDate); }}
            className={`flex-1 px-3 py-2 border rounded-lg text-sm bg-white focus:outline-none focus:ring-2 ${inputCls}`} />
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs text-gray-500 w-20 shrink-0">退院日</span>
          <input type="date" value={dischargeDate}
            onChange={e => { setDischargeDate(e.target.value); if (isHospitalized) save(true, fromDate, e.target.value, resumeDate); }}
            className={`flex-1 px-3 py-2 border rounded-lg text-sm bg-white focus:outline-none focus:ring-2 ${inputCls}`} />
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs text-gray-500 w-20 shrink-0">施術再開日</span>
          <input type="date" value={resumeDate}
            onChange={e => { setResumeDate(e.target.value); if (isHospitalized) save(true, fromDate, dischargeDate, e.target.value); }}
            className={`flex-1 px-3 py-2 border rounded-lg text-sm bg-white focus:outline-none focus:ring-2 ${inputCls}`} />
        </div>
        {isHospitalized && (resumeDate || dischargeDate) && (
          <p className="text-xs text-green-600 font-medium pt-1">
            {(resumeDate || dischargeDate).replace(/-/g, '/')}より施術再開
          </p>
        )}
        {!isHospitalized && (
          <button
            onClick={() => {
              const from = fromDate || todayStr;
              save(true, from, dischargeDate, resumeDate);
              if (!fromDate) setFromDate(from);
            }}
            className="w-full mt-1 py-2 bg-red-100 text-red-600 rounded-xl text-sm font-semibold hover:bg-red-200 transition-colors">
            {fromDate && fromDate > todayStr ? '入院予定を記録する' : '入院を記録する'}
          </button>
        )}
      </div>
    </div>
  );
}

function PausePanel({ patient, patients, savePatients }) {
  const [fromDate, setFromDate] = useState(patient.pausedFrom || '');
  const [untilDate, setUntilDate] = useState(patient.pausedUntil || '');
  const [reason, setReason] = useState(patient.pausedReason || '');

  const save = (paused, from, until, rsn) => {
    const updated = patients.map(p =>
      p.id !== patient.id ? p : {
        ...p,
        paused,
        pausedFrom: from || undefined,
        pausedUntil: until || undefined,
        pausedReason: rsn || undefined,
      }
    );
    savePatients(updated);
  };

  const isPaused = !!patient.paused;

  return (
    <div className={`rounded-2xl shadow-sm border p-4 ${isPaused ? 'bg-yellow-50 border-yellow-200' : 'bg-white border-gray-100'}`}>
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-gray-600">
          <PauseCircle size={16} className={isPaused ? 'text-yellow-500' : 'text-gray-400'} />
          一時休止管理
          {isPaused && <span className="text-xs bg-yellow-500 text-white px-2 py-0.5 rounded-full font-bold">休止中</span>}
        </div>
        {isPaused ? (
          <button
            onClick={() => { save(false, '', '', ''); setFromDate(''); setUntilDate(''); setReason(''); }}
            className="text-xs text-gray-400 hover:text-yellow-600 transition-colors">解除</button>
        ) : (
          <button
            onClick={() => { const today = new Date().toISOString().split('T')[0]; save(true, today, '', reason); setFromDate(today); }}
            className="text-xs bg-yellow-100 text-yellow-700 px-3 py-1.5 rounded-lg font-medium hover:bg-yellow-200 transition-colors">
            一時休止を記録する
          </button>
        )}
      </div>
      {isPaused && (
        <div className="space-y-2">
          <div className="flex items-center gap-3">
            <span className="text-xs text-gray-500 w-20 shrink-0">休止開始日</span>
            <input type="date" value={fromDate}
              onChange={e => { setFromDate(e.target.value); save(true, e.target.value, untilDate, reason); }}
              className="flex-1 px-3 py-2 border border-yellow-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-yellow-300" />
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs text-gray-500 w-20 shrink-0">施術再開日</span>
            <input type="date" value={untilDate}
              onChange={e => { setUntilDate(e.target.value); save(true, fromDate, e.target.value, reason); }}
              placeholder="未定の場合は空欄"
              className="flex-1 px-3 py-2 border border-yellow-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-yellow-300" />
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs text-gray-500 w-20 shrink-0">休止理由</span>
            <input type="text" value={reason}
              onChange={e => { setReason(e.target.value); save(true, fromDate, untilDate, e.target.value); }}
              placeholder="例：病院リハビリ通院のため"
              className="flex-1 px-3 py-2 border border-yellow-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-yellow-300" />
          </div>
          {untilDate && (
            <p className="text-xs text-green-600 font-medium pt-1">{untilDate.replace(/-/g, '/')}より施術再開</p>
          )}
          {!untilDate && patient.pausedReason && (
            <p className="text-xs text-yellow-700 pt-1">{patient.pausedReason}</p>
          )}
        </div>
      )}
    </div>
  );
}

function InfoCard({ title, children }) {
  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4 space-y-2">
      {title && <h3 className="text-sm font-semibold text-gray-600 mb-1">{title}</h3>}
      {children}
    </div>
  );
}

function InfoRow({ icon, label, value }) {
  if (!value) return null;
  return (
    <div className="flex items-start gap-2 text-sm">
      {icon && <span className="text-gray-400 mt-0.5 shrink-0">{icon}</span>}
      <span className="text-gray-500 shrink-0 w-24">{label}</span>
      <span className="text-gray-800">{value}</span>
    </div>
  );
}
