import { useState } from 'react';
import { useStore } from '../store';
import { Actions, Card, RequestTable } from '../ui';
import { Download, FileSearch, Search } from '../icons';
import { ChangeLog } from './Rules';

function csvCell(v: string) {
  return /[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;
}

export default function Records() {
  const { requests } = useStore();
  const [q, setQ] = useState('');
  const term = q.trim().toLowerCase();
  const list = term
    ? requests.filter((r) => [r.id, r.unit, r.testType, r.status, r.outcome ?? ''].some((v) => v.toLowerCase().includes(term)))
    : requests;

  function download() {
    const rows = [['Reference', 'Unit', 'Test', 'Time', 'Who', 'What happened', 'Needed attention']];
    for (const r of list)
      for (const e of r.history) rows.push([r.id, r.unit, r.testType, new Date(e.at).toISOString(), e.actor, e.text, e.flag ? 'yes' : '']);
    const blob = new Blob([rows.map((row) => row.map(csvCell).join(',')).join('\n')], { type: 'text/csv' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'integrity-testing-records.csv';
    a.click();
    URL.revokeObjectURL(a.href);
  }

  return (
    <>
      <Card icon={FileSearch} title="All records" sub="Every request, open or closed. Open one to see its full activity record. You can view but not change anything.">
        <div className="searchbar">
          <Search className="search-icon" />
          <input placeholder="Search by reference, unit, test or outcome" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <RequestTable list={list} empty={requests.length ? 'No matches.' : 'No requests yet.'} />
        <Actions>
          <button className="alt" disabled={!list.length} onClick={download}>
            <Download /> Download these records (spreadsheet)
          </button>
        </Actions>
      </Card>
      <ChangeLog />
    </>
  );
}
