import React, { useState, useRef } from 'react';
import { useApp } from '../../App';
import { ChevronLeft, Copy, Check, FileText } from 'lucide-react';

const ADL_LABELS = [
  ['turning', '寝返り'], ['sittingUp', '起き上り'], ['standingUp', '立ち上り'],
  ['transfer', '移乗'], ['standing', '立位'], ['walking', '歩行'],
];

function Section({ title, children }) {
  return (
    <div className="mb-4">
      <div className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-1.5 border-b border-gray-100 pb-1">{title}</div>
      {children}
    </div>
  );
}

function Row({ label, value }) {
  if (!value) return null;
  return (
    <div className="flex gap-2 text-sm mb-0.5">
      <span className="text-gray-400 shrink-0 w-20">{label}</span>
      <span className="text-gray-800 flex-1">{value}</span>
    </div>
  );
}

export default function HandoverReport() {
  const { selectedPatient, patients, reports, patientDailyReports, navigate } = useApp();
  const patient = patients.find(p => p.id === selectedPatient?.id) || selectedPatient;
  const [copied, setCopied] = useState(false);
  const [reportCount, setReportCount] = useState(3);
  const [dailyCount, setDailyCount] = useState(5);

  if (!patient) return null;

  const days = Array.isArray(patient.visitDays) ? patient.visitDays.join('・') : (patient.visitDays || '');

  const adlItems = ADL_LABELS.filter(([key]) => patient.adl?.[key]);

  const monthlyReports = reports
    .filter(r => r.patientId === patient.id && r.type === 'ft-monthly' && !r.noVisit)
    .sort((a, b) => b.year !== a.year ? b.year - a.year : b.month - a.month)
    .slice(0, reportCount);

  const dailyReportsList = patientDailyReports
    .filter(r => r.patientId === patient.id)
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, dailyCount);

  const ptReports = reports
    .filter(r => r.patientId === patient.id && (r.type === 'pt-sixmonth' || r.type === 'pt-experience'))
    .sort((a, b) => b.createdAt?.localeCompare(a.createdAt || '') || 0)
    .slice(0, reportCount);

  const buildText = () => {
    const lines = [];

    lines.push(`【申し送り】${patient.name} 様`);
    lines.push(`作成日：${new Date().toLocaleDateString('ja-JP')}`);
    lines.push('');

    lines.push('■ 基本情報');
    if (patient.age || patient.gender) lines.push(`年齢・性別：${patient.age ? patient.age + '歳' : ''}${patient.gender ? ' / ' + patient.gender : ''}`);
    if (patient.address) lines.push(`住所：${patient.address}`);
    if (patient.diagnosis) lines.push(`傷病名：${patient.diagnosis}`);
    if (patient.medicalHistory) lines.push(`既往歴：${patient.medicalHistory}`);
    if (patient.startDate) lines.push(`開始日：${patient.startDate.replace(/-/g, '/')}`);
    const visitInfo = days ? `${days}曜日${patient.visitTime ? ' ' + patient.visitTime : ''}` : '';
    if (visitInfo) lines.push(`訪問日時：${visitInfo}`);
    lines.push('');

    if (adlItems.length > 0) {
      lines.push('■ ADL状況');
      adlItems.forEach(([key, label]) => {
        lines.push(`${label}：${patient.adl[key]}`);
      });
      lines.push('');
    }

    if (patient.cautions) {
      lines.push('■ 注意事項');
      lines.push(patient.cautions);
      lines.push('');
    }

    if (patient.treatmentTemplate) {
      lines.push('■ 施術内容');
      lines.push(patient.treatmentTemplate);
      lines.push('');
    }

    if (patient.consentDoctor || patient.consentHospital || patient.careManager) {
      lines.push('■ 関連情報');
      if (patient.consentDoctor) lines.push(`同意医師：${patient.consentDoctor}`);
      if (patient.consentHospital) lines.push(`同意病院：${patient.consentHospital}`);
      if (patient.careManager) lines.push(`ケアマネ：${patient.careManager}`);
      lines.push('');
    }

    if (patient.terminated) {
      lines.push('■ 施術終了');
      if (patient.terminatedDate) lines.push(`終了日：${patient.terminatedDate.replace(/-/g, '/')}`);
      if (patient.terminatedReason) lines.push(`理由：${patient.terminatedReason}`);
      lines.push('');
    }

    if (patient.paused && patient.pausedFrom) {
      lines.push('■ 一時休止');
      const from = patient.pausedFrom.replace(/-/g, '/');
      const until = patient.pausedUntil ? patient.pausedUntil.replace(/-/g, '/') : '未定';
      lines.push(`期間：${from} 〜 ${until}`);
      if (patient.pausedReason) lines.push(`理由：${patient.pausedReason}`);
      lines.push('');
    }

    if (patient.hospitalized && patient.hospitalizedFrom) {
      lines.push('■ 入院情報');
      lines.push(`入院日：${patient.hospitalizedFrom.replace(/-/g, '/')}`);
      if (patient.hospitalNote) lines.push(`備考：${patient.hospitalNote}`);
      lines.push('');
    }

    if ((patient.emergencyTransports || []).length > 0) {
      lines.push('■ 救急搬送歴');
      patient.emergencyTransports.forEach(e => {
        lines.push(`${e.date.replace(/-/g, '/')}${e.note ? '：' + e.note : ''}`);
      });
      lines.push('');
    }

    if (monthlyReports.length > 0) {
      lines.push('■ 月次報告書（最近）');
      monthlyReports.forEach(r => {
        lines.push(`\n▶ ${r.year}年${r.month}月`);
        const s = r.sections || {};
        if (s.healthCondition) lines.push(`体調：${s.healthCondition}`);
        if (s.physicalCondition) lines.push(`身体：${s.physicalCondition}`);
        if (s.treatmentContent) lines.push(`施術：${s.treatmentContent}`);
        if (s.lifeObservations) lines.push(`生活：${s.lifeObservations}`);
      });
      lines.push('');
    }

    if (ptReports.length > 0) {
      lines.push('■ 施術報告書（副業先）');
      ptReports.forEach(r => {
        const label = r.type === 'pt-sixmonth' ? '半年毎報告書' : '初回体験報告書';
        lines.push(`\n▶ ${label}（${new Date(r.createdAt).toLocaleDateString('ja-JP')}）`);
        const s = r.sections || {};
        Object.entries(s).forEach(([, v]) => { if (typeof v === 'string' && v) lines.push(v); });
      });
      lines.push('');
    }

    if (dailyReportsList.length > 0) {
      lines.push('■ 日報（最近）');
      dailyReportsList.forEach(r => {
        lines.push(`\n▶ ${r.date.replace(/-/g, '/')}`);
        if (r.condition) lines.push(`体調：${r.condition}`);
        if (r.treatment) lines.push(`施術：${r.treatment}`);
        if (r.reaction) lines.push(`反応：${r.reaction}`);
        if (r.adlNotes) lines.push(`ADL：${r.adlNotes}`);
        if (r.specialNotes) lines.push(`特記：${r.specialNotes}`);
      });
      lines.push('');
    }

    return lines.join('\n');
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(buildText());
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // fallback
      const ta = document.createElement('textarea');
      ta.value = buildText();
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div>
      <div className="flex items-center gap-3 mb-5">
        <button onClick={() => navigate('patient-detail', { patient })}
          className="p-2 rounded-xl hover:bg-gray-100 transition-colors text-gray-500">
          <ChevronLeft size={20} />
        </button>
        <div className="flex-1">
          <h2 className="text-xl font-bold text-gray-800">申し送り</h2>
          <p className="text-xs text-gray-400">{patient.name} 様</p>
        </div>
        <button onClick={handleCopy}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-semibold text-sm transition-all ${
            copied ? 'bg-green-500 text-white' : 'bg-blue-600 text-white hover:bg-blue-700'}`}>
          {copied ? <Check size={16} /> : <Copy size={16} />}
          {copied ? 'コピー済み' : 'テキストをコピー'}
        </button>
      </div>

      {/* 表示件数設定 */}
      <div className="flex gap-3 mb-4">
        <div className="flex-1 bg-white rounded-xl border border-gray-100 px-3 py-2">
          <label className="text-xs text-gray-500 block mb-1">月次報告書</label>
          <select value={reportCount} onChange={e => setReportCount(Number(e.target.value))}
            className="w-full text-sm text-gray-700 bg-transparent focus:outline-none">
            {[1, 2, 3, 6, 12].map(n => <option key={n} value={n}>{n}ヶ月分</option>)}
          </select>
        </div>
        <div className="flex-1 bg-white rounded-xl border border-gray-100 px-3 py-2">
          <label className="text-xs text-gray-500 block mb-1">日報</label>
          <select value={dailyCount} onChange={e => setDailyCount(Number(e.target.value))}
            className="w-full text-sm text-gray-700 bg-transparent focus:outline-none">
            {[3, 5, 10, 20].map(n => <option key={n} value={n}>直近{n}件</option>)}
          </select>
        </div>
      </div>

      {/* プレビュー */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4 space-y-1">
        <Section title="基本情報">
          <Row label="氏名" value={patient.name} />
          <Row label="年齢・性別" value={[patient.age ? patient.age + '歳' : '', patient.gender].filter(Boolean).join(' / ')} />
          <Row label="住所" value={patient.address} />
          <Row label="傷病名" value={patient.diagnosis} />
          <Row label="既往歴" value={patient.medicalHistory} />
          <Row label="開始日" value={patient.startDate?.replace(/-/g, '/')} />
          <Row label="訪問日時" value={days ? `${days}曜日${patient.visitTime ? ' ' + patient.visitTime : ''}` : ''} />
        </Section>

        {adlItems.length > 0 && (
          <Section title="ADL状況">
            <div className="grid grid-cols-2 gap-x-4 gap-y-0.5">
              {adlItems.map(([key, label]) => (
                <Row key={key} label={label} value={patient.adl[key]} />
              ))}
            </div>
          </Section>
        )}

        {patient.cautions && (
          <Section title="注意事項">
            <p className="text-sm text-amber-800 bg-amber-50 rounded-lg px-3 py-2 whitespace-pre-wrap">{patient.cautions}</p>
          </Section>
        )}

        {patient.treatmentTemplate && (
          <Section title="施術内容">
            <p className="text-sm text-gray-800 whitespace-pre-wrap">{patient.treatmentTemplate}</p>
          </Section>
        )}

        {(patient.consentDoctor || patient.consentHospital || patient.careManager) && (
          <Section title="関連情報">
            <Row label="同意医師" value={patient.consentDoctor} />
            <Row label="同意病院" value={patient.consentHospital} />
            <Row label="ケアマネ" value={patient.careManager} />
          </Section>
        )}

        {patient.terminated && (
          <Section title="施術終了">
            <Row label="終了日" value={patient.terminatedDate?.replace(/-/g, '/')} />
            <Row label="理由" value={patient.terminatedReason} />
          </Section>
        )}

        {patient.paused && patient.pausedFrom && (
          <Section title="一時休止">
            <Row label="期間" value={`${patient.pausedFrom.replace(/-/g, '/')} 〜 ${patient.pausedUntil?.replace(/-/g, '/') || '未定'}`} />
            <Row label="理由" value={patient.pausedReason} />
          </Section>
        )}

        {patient.hospitalized && patient.hospitalizedFrom && (
          <Section title="入院情報">
            <Row label="入院日" value={patient.hospitalizedFrom.replace(/-/g, '/')} />
            <Row label="備考" value={patient.hospitalNote} />
          </Section>
        )}

        {(patient.emergencyTransports || []).length > 0 && (
          <Section title="救急搬送歴">
            {patient.emergencyTransports.map(e => (
              <div key={e.date} className="flex gap-2 text-sm mb-0.5">
                <span className="text-gray-400 shrink-0 w-20">{e.date.replace(/-/g, '/')}</span>
                <span className="text-gray-800">{e.note || '—'}</span>
              </div>
            ))}
          </Section>
        )}

        {monthlyReports.length > 0 && (
          <Section title="月次報告書（最近）">
            {monthlyReports.map(r => (
              <div key={r.id} className="mb-3 pb-3 border-b border-gray-50 last:border-0 last:mb-0 last:pb-0">
                <p className="text-xs font-semibold text-blue-600 mb-1">{r.year}年{r.month}月</p>
                {r.sections?.healthCondition && <Row label="体調" value={r.sections.healthCondition} />}
                {r.sections?.physicalCondition && <Row label="身体" value={r.sections.physicalCondition} />}
                {r.sections?.treatmentContent && <Row label="施術" value={r.sections.treatmentContent} />}
                {r.sections?.lifeObservations && <Row label="生活" value={r.sections.lifeObservations} />}
              </div>
            ))}
          </Section>
        )}

        {ptReports.length > 0 && (
          <Section title="施術報告書（副業先）">
            {ptReports.map(r => (
              <div key={r.id} className="mb-3 pb-3 border-b border-gray-50 last:border-0">
                <p className="text-xs font-semibold text-emerald-600 mb-1">
                  {r.type === 'pt-sixmonth' ? '半年毎報告書' : '初回体験報告書'}
                  （{new Date(r.createdAt).toLocaleDateString('ja-JP')}）
                </p>
                {r.sections && Object.entries(r.sections).map(([key, val]) =>
                  typeof val === 'string' && val ? (
                    <p key={key} className="text-sm text-gray-700 mb-0.5 whitespace-pre-wrap">{val}</p>
                  ) : null
                )}
              </div>
            ))}
          </Section>
        )}

        {dailyReportsList.length > 0 && (
          <Section title="日報（最近）">
            {dailyReportsList.map(r => (
              <div key={r.id} className="mb-3 pb-3 border-b border-gray-50 last:border-0 last:mb-0 last:pb-0">
                <p className="text-xs font-semibold text-gray-500 mb-1">{r.date.replace(/-/g, '/')}</p>
                {r.condition && <Row label="体調" value={r.condition} />}
                {r.treatment && <Row label="施術" value={r.treatment} />}
                {r.reaction && <Row label="反応" value={r.reaction} />}
                {r.adlNotes && <Row label="ADL" value={r.adlNotes} />}
                {r.specialNotes && <Row label="特記" value={r.specialNotes} />}
              </div>
            ))}
          </Section>
        )}

        {monthlyReports.length === 0 && ptReports.length === 0 && dailyReportsList.length === 0 && (
          <div className="flex items-center gap-2 py-6 text-gray-400 justify-center">
            <FileText size={20} />
            <p className="text-sm">日報・報告書がまだ登録されていません</p>
          </div>
        )}
      </div>

      <div className="mt-4">
        <button onClick={handleCopy}
          className={`w-full flex items-center justify-center gap-2 py-3 rounded-xl font-semibold text-sm transition-all ${
            copied ? 'bg-green-500 text-white' : 'bg-blue-600 text-white hover:bg-blue-700'}`}>
          {copied ? <Check size={18} /> : <Copy size={18} />}
          {copied ? 'コピーしました！' : 'テキストをコピーしてLINEなどに貼り付け'}
        </button>
      </div>
    </div>
  );
}
