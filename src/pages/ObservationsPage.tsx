import React, { useMemo, useState } from 'react';
import { Download, Edit3, Plus, Search, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { estimateWaitTime } from '../lib/queueEngine';
import type { BreakSession, QueueObservation } from '../types/queuewise';
import {
  Button,
  Card,
  CategoryBadge,
  InputField,
  Modal,
  ProvenanceBadge,
  SelectField,
} from '../components/ui';

export const ObservationsPage: React.FC = () => {
  const {
    authorizedOutlets,
    authorizedObservations,
    activeOutlet,
    createObservation,
    updateObservation,
    deleteObservation,
  } = useApp();

  const [search, setSearch] = useState('');
  const [sessionFilter, setSessionFilter] = useState<'all' | BreakSession>('all');
  const [outletFilter, setOutletFilter] = useState<string>('all');
  const [sortOrder, setSortOrder] = useState<'newest' | 'highest_wait'>('newest');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<QueueObservation | null>(null);
  const [formErr, setFormErr] = useState('');

  // Form state
  const [outletId, setOutletId] = useState(activeOutlet?.id || authorizedOutlets[0]?.id || '');
  const [observedDate, setObservedDate] = useState(new Date().toISOString().slice(0, 10));
  const [observedTime, setObservedTime] = useState('10:35');
  const [breakSession, setBreakSession] = useState<BreakSession>('morning');
  const [breakDurationMinutes, setBreakDurationMinutes] = useState(15);
  const [studentsArriving, setStudentsArriving] = useState(20);
  const [studentsAhead, setStudentsAhead] = useState(6);
  const [orderingDurationMinutes, setOrderingDurationMinutes] = useState(0.7);
  const [paymentDurationMinutes, setPaymentDurationMinutes] = useState(0.5);
  const [avgServiceTimeMinutes, setAvgServiceTimeMinutes] = useState(1.8);
  const [activeCounters, setActiveCounters] = useState(2);
  const [ordersCompleted, setOrdersCompleted] = useState(15);
  const [notes, setNotes] = useState('');

  const filtered = useMemo(() => {
    return authorizedObservations
      .filter((o) => (sessionFilter === 'all' ? true : o.breakSession === sessionFilter))
      .filter((o) => (outletFilter === 'all' ? true : o.outletId === outletFilter))
      .filter((o) => {
        if (!search.trim()) return true;
        const outletName = authorizedOutlets.find((ot) => ot.id === o.outletId)?.name || '';
        return (
          outletName.toLowerCase().includes(search.toLowerCase()) ||
          o.recordedByName.toLowerCase().includes(search.toLowerCase()) ||
          (o.notes || '').toLowerCase().includes(search.toLowerCase())
        );
      })
      .sort((a, b) => {
        if (sortOrder === 'highest_wait') {
          const wa =
            estimateWaitTime(a.studentsAhead, a.avgServiceTimeMinutes, a.activeCounters)
              .estimatedWaitMinutes ?? 0;
          const wb =
            estimateWaitTime(b.studentsAhead, b.avgServiceTimeMinutes, b.activeCounters)
              .estimatedWaitMinutes ?? 0;
          return wb - wa;
        }
        return new Date(b.observedAt).getTime() - new Date(a.observedAt).getTime();
      });
  }, [authorizedObservations, sessionFilter, outletFilter, search, sortOrder, authorizedOutlets]);

  const openCreate = () => {
    setEditing(null);
    setFormErr('');
    setOutletId(activeOutlet?.id || authorizedOutlets[0]?.id || '');
    setModalOpen(true);
  };

  const openEdit = (obs: QueueObservation) => {
    setEditing(obs);
    setFormErr('');
    setOutletId(obs.outletId);
    const dt = new Date(obs.observedAt);
    setObservedDate(dt.toISOString().slice(0, 10));
    setObservedTime(dt.toTimeString().slice(0, 5));
    setBreakSession(obs.breakSession);
    setBreakDurationMinutes(obs.breakDurationMinutes);
    setStudentsArriving(obs.studentsArriving);
    setStudentsAhead(obs.studentsAhead);
    setOrderingDurationMinutes(obs.orderingDurationMinutes);
    setPaymentDurationMinutes(obs.paymentDurationMinutes);
    setAvgServiceTimeMinutes(obs.avgServiceTimeMinutes);
    setActiveCounters(obs.activeCounters);
    setOrdersCompleted(obs.ordersCompleted);
    setNotes(obs.notes || '');
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormErr('');
    const iso = new Date(`${observedDate}T${observedTime}:00`).toISOString();
    const payload = {
      outletId,
      observedAt: iso,
      breakSession,
      breakDurationMinutes,
      studentsArriving,
      studentsAhead,
      orderingDurationMinutes,
      paymentDurationMinutes,
      avgServiceTimeMinutes,
      activeCounters,
      ordersCompleted,
      notes: notes.trim() || undefined,
    };

    const res = editing
      ? updateObservation(editing.id, payload)
      : createObservation(payload);

    if (!res.ok) {
      setFormErr(res.error || 'Invalid observation inputs.');
      return;
    }
    setModalOpen(false);
  };

  const exportCsv = () => {
    const header =
      'Observed At,Outlet,Break Session,Students Arriving,Students Ahead,Ordering (min),Payment (min),Avg Service (min),Active Counters,Orders Completed,Est Wait (min),Category,Demo\n';
    const rows = filtered
      .map((o) => {
        const outletName = authorizedOutlets.find((ot) => ot.id === o.outletId)?.name || o.outletId;
        const est = estimateWaitTime(o.studentsAhead, o.avgServiceTimeMinutes, o.activeCounters);
        return `"${o.observedAt}","${outletName}",${o.breakSession},${o.studentsArriving},${o.studentsAhead},${o.orderingDurationMinutes},${o.paymentDurationMinutes},${o.avgServiceTimeMinutes},${o.activeCounters},${o.ordersCompleted},${est.estimatedWaitMinutes ?? ''},${est.category ?? ''},${Boolean(o.isDemo)}`;
      })
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'queuewise-observations.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="font-display text-2xl font-bold">Observation Management</h1>
            <ProvenanceBadge kind="observed" />
          </div>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            Create, edit, filter, and export break observations. Analytics update automatically.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" onClick={exportCsv}>
            <Download className="h-3.5 w-3.5" /> Export CSV
          </Button>
          <Button size="sm" onClick={openCreate}>
            <Plus className="h-3.5 w-3.5" /> New Observation
          </Button>
        </div>
      </div>

      {/* Filters */}
      <Card className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search observer, outlet, notes..."
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] py-2 pl-8 pr-3 text-xs text-[var(--text-primary)]"
          />
        </div>
        <select
          value={outletFilter}
          onChange={(e) => setOutletFilter(e.target.value)}
          className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs"
        >
          <option value="all">All Authorized Outlets</option>
          {authorizedOutlets.map((o) => (
            <option key={o.id} value={o.id}>
              {o.name}
            </option>
          ))}
        </select>
        <select
          value={sessionFilter}
          onChange={(e) => setSessionFilter(e.target.value as 'all' | BreakSession)}
          className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs"
        >
          <option value="all">All Break Sessions</option>
          <option value="morning">Morning Break</option>
          <option value="afternoon">Afternoon / Lunch</option>
          <option value="evening">Evening Break</option>
        </select>
        <select
          value={sortOrder}
          onChange={(e) => setSortOrder(e.target.value as 'newest' | 'highest_wait')}
          className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs"
        >
          <option value="newest">Sort: Newest First</option>
          <option value="highest_wait">Sort: Highest Wait</option>
        </select>
      </Card>

      {/* Table */}
      <Card className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[var(--border-subtle)] text-[var(--text-muted)]">
            <tr>
              <th className="py-2.5 pr-4">Date & Session</th>
              <th className="py-2.5 pr-4">Outlet</th>
              <th className="py-2.5 pr-4">Arrivals / Completed</th>
              <th className="py-2.5 pr-4">Ahead / Counters</th>
              <th className="py-2.5 pr-4">Order + Pay / Avg Svc</th>
              <th className="py-2.5 pr-4">Wait & Status</th>
              <th className="py-2.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-subtle)]">
            {filtered.map((obs) => {
              const outletName =
                authorizedOutlets.find((o) => o.id === obs.outletId)?.name || obs.outletId;
              const est = estimateWaitTime(
                obs.studentsAhead,
                obs.avgServiceTimeMinutes,
                obs.activeCounters
              );
              return (
                <tr key={obs.id} className="hover:bg-[var(--bg-elevated)]/35">
                  <td className="py-3 pr-4">
                    <p className="font-medium capitalize">
                      {obs.breakSession}{' '}
                      {obs.isDemo && (
                        <span className="ml-1 rounded bg-slate-500/20 px-1.5 py-0.5 text-[10px] text-slate-300">
                          Demo
                        </span>
                      )}
                    </p>
                    <p className="text-[11px] text-[var(--text-muted)]">
                      {new Date(obs.observedAt).toLocaleString()}
                    </p>
                  </td>
                  <td className="py-3 pr-4">
                    <p className="font-medium">{outletName}</p>
                    <p className="text-[11px] text-[var(--text-muted)]">By {obs.recordedByName}</p>
                  </td>
                  <td className="py-3 pr-4 font-mono-num">
                    {obs.studentsArriving} in / {obs.ordersCompleted} done
                  </td>
                  <td className="py-3 pr-4 font-mono-num">
                    {obs.studentsAhead} ahead / {obs.activeCounters} ctr
                  </td>
                  <td className="py-3 pr-4 font-mono-num">
                    {obs.orderingDurationMinutes}+{obs.paymentDurationMinutes}m /{' '}
                    {obs.avgServiceTimeMinutes}m
                  </td>
                  <td className="py-3 pr-4">
                    <div className="flex items-center gap-2">
                      <span className="font-mono-num font-bold text-cyan-400">
                        {est.estimatedWaitMinutes}m
                      </span>
                      <CategoryBadge category={est.category} />
                    </div>
                  </td>
                  <td className="py-3 text-right">
                    <div className="inline-flex gap-1">
                      <Button variant="ghost" size="sm" onClick={() => openEdit(obs)}>
                        <Edit3 className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => deleteObservation(obs.id)}
                        className="text-rose-400 hover:bg-rose-500/10"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Card>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Observation' : 'Record New Queue Observation'}
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {formErr && (
            <div className="rounded-xl border border-rose-500/35 bg-rose-500/10 p-3 text-xs text-rose-300">
              {formErr}
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <SelectField
              label="Outlet"
              value={outletId}
              onChange={(e) => setOutletId(e.target.value)}
            >
              {authorizedOutlets.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.name}
                </option>
              ))}
            </SelectField>
            <SelectField
              label="Break Session"
              value={breakSession}
              onChange={(e) => setBreakSession(e.target.value as BreakSession)}
            >
              <option value="morning">Morning Break</option>
              <option value="afternoon">Afternoon / Lunch</option>
              <option value="evening">Evening Break</option>
            </SelectField>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <InputField
              label="Date"
              type="date"
              value={observedDate}
              onChange={(e) => setObservedDate(e.target.value)}
            />
            <InputField
              label="Time"
              type="time"
              value={observedTime}
              onChange={(e) => setObservedTime(e.target.value)}
            />
            <InputField
              label="Break Duration (min)"
              type="number"
              min={1}
              value={breakDurationMinutes}
              onChange={(e) => setBreakDurationMinutes(Number(e.target.value))}
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <InputField
              label="Students Arriving"
              type="number"
              min={0}
              value={studentsArriving}
              onChange={(e) => setStudentsArriving(Number(e.target.value))}
            />
            <InputField
              label="Students Ahead"
              type="number"
              min={0}
              value={studentsAhead}
              onChange={(e) => setStudentsAhead(Number(e.target.value))}
            />
            <InputField
              label="Orders Completed"
              type="number"
              min={0}
              value={ordersCompleted}
              onChange={(e) => setOrdersCompleted(Number(e.target.value))}
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-4">
            <InputField
              label="Ordering (min)"
              type="number"
              step="0.05"
              min={0}
              value={orderingDurationMinutes}
              onChange={(e) => setOrderingDurationMinutes(Number(e.target.value))}
            />
            <InputField
              label="Payment (min)"
              type="number"
              step="0.05"
              min={0}
              value={paymentDurationMinutes}
              onChange={(e) => setPaymentDurationMinutes(Number(e.target.value))}
            />
            <InputField
              label="Avg Service (min)"
              type="number"
              step="0.1"
              min={0.1}
              value={avgServiceTimeMinutes}
              onChange={(e) => setAvgServiceTimeMinutes(Number(e.target.value))}
            />
            <InputField
              label="Active Counters"
              type="number"
              min={1}
              value={activeCounters}
              onChange={(e) => setActiveCounters(Number(e.target.value))}
            />
          </div>

          <InputField
            label="Notes"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Optional field notes..."
          />

          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">{editing ? 'Update Observation' : 'Save Observation'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
