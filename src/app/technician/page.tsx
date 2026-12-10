'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  IndianRupee,
  MessageSquare,
  Send,
  Wrench,
} from 'lucide-react';
import { ChatMessage, DiagnosisResult, Technician } from '@/lib/types';

interface BookingSummary {
  id: string;
  query: string;
  diagnosis: DiagnosisResult;
  technician: Technician | null;
  escrowStatus: string;
  quotedAmountInr: number;
  updatedAt: string;
}

export default function TechnicianDashboard() {
  const [bookings, setBookings] = useState<BookingSummary[]>([]);
  const [selectedId, setSelectedId] = useState<string>('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [replyText, setReplyText] = useState('');
  const [quoteAmount, setQuoteAmount] = useState('1200');
  const [regName, setRegName] = useState('');
  const [regArea, setRegArea] = useState('');
  const [regFee, setRegFee] = useState('249');
  const [regSkill, setRegSkill] = useState('Washing Machine');
  const [regStatus, setRegStatus] = useState('');

  async function loadBookings() {
    const res = await fetch('/api/bookings?all=true');
    const data = await res.json();
    const list: BookingSummary[] = data.bookings ?? [];
    setBookings(list);
    if (!selectedId && list.length > 0) {
      setSelectedId(list[0].id);
    }
  }

  async function loadMessages(id: string) {
    if (!id) return;
    const res = await fetch(`/api/bookings?id=${encodeURIComponent(id)}`);
    const data = await res.json();
    setMessages(data.messages ?? []);
  }

  useEffect(() => {
    loadBookings();
    const interval = setInterval(loadBookings, 3000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (!selectedId) return;
    loadMessages(selectedId);
    const interval = setInterval(() => loadMessages(selectedId), 2000);
    return () => clearInterval(interval);
  }, [selectedId]);

  const activeBooking = bookings.find((b) => b.id === selectedId) ?? null;

  async function sendTechnicianMessage(e: React.FormEvent) {
    e.preventDefault();
    if (!replyText.trim() || !selectedId) return;
    const msg: ChatMessage = {
      id: `tech-${Date.now()}`,
      sender: 'technician',
      text: replyText.trim(),
      timestamp: new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      }),
    };
    setReplyText('');
    setMessages((prev) => [...prev, msg]);
    await fetch('/api/bookings', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ bookingId: selectedId, message: msg }),
    });
  }

  async function sendCustomQuote() {
    if (!selectedId || !activeBooking) return;
    const total = Number(quoteAmount) || 1200;
    const visitFee = activeBooking.technician?.visitFeeInr ?? 249;
    const partsAndLabor = Math.max(0, total - visitFee);

    const msg: ChatMessage = {
      id: `tech-quote-${Date.now()}`,
      sender: 'technician',
      text: 'Updated structured quote sent:',
      timestamp: new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      }),
      quote: {
        visitFeeInr: visitFee,
        partsAndLaborInr: partsAndLabor,
        totalInr: total,
        note: 'Technician-verified quote',
      },
    };
    setMessages((prev) => [...prev, msg]);
    await fetch('/api/bookings', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        bookingId: selectedId,
        technicianId: activeBooking.technician?.id ?? 'tech-1',
        escrowStatus: 'QUOTED',
        quotedAmountInr: total,
        message: msg,
      }),
    });
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-lg bg-slate-900 text-white flex items-center justify-center">
              <Wrench className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold">Technician Dispatch Console</h1>
              <p className="text-xs text-slate-500">
                Live SQLite-synced jobs, chat & custom quotes
              </p>
            </div>
          </div>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium bg-slate-100 hover:bg-slate-200 px-3 py-1.5 rounded-full"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Customer View
          </Link>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6 grid grid-cols-1 md:grid-cols-12 gap-6">
        <aside className="md:col-span-4 space-y-4 h-fit">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2.5">
            <h2 className="font-semibold text-sm text-slate-700">
              Register Technician (Real GPS)
            </h2>
            <input
              type="text"
              value={regName}
              onChange={(e) => setRegName(e.target.value)}
              placeholder="Your Name"
              className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
            />
            <input
              type="text"
              value={regArea}
              onChange={(e) => setRegArea(e.target.value)}
              placeholder="Area (e.g. Sector 112)"
              className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
            />
            <div className="flex gap-2">
              <select
                value={regSkill}
                onChange={(e) => setRegSkill(e.target.value)}
                className="flex-1 rounded-lg border border-slate-300 px-2 py-1.5 text-xs bg-white"
              >
                <option value="Washing Machine">Washing Machine</option>
                <option value="Air Conditioner">Air Conditioner</option>
                <option value="Refrigerator">Refrigerator</option>
                <option value="Dishwasher">Dishwasher</option>
                <option value="Two-Wheeler">Two-Wheeler</option>
              </select>
              <input
                type="number"
                value={regFee}
                onChange={(e) => setRegFee(e.target.value)}
                placeholder="Fee"
                className="w-20 rounded-lg border border-slate-300 px-2 py-1.5 text-xs"
              />
            </div>
            <button
              type="button"
              onClick={() => {
                if (!navigator.geolocation || !regName.trim()) return;
                setRegStatus('Getting GPS...');
                navigator.geolocation.getCurrentPosition(async (pos) => {
                  const res = await fetch('/api/technicians', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                      name: regName.trim(),
                      area: regArea.trim() || 'Local Area',
                      lat: pos.coords.latitude,
                      lng: pos.coords.longitude,
                      visitFeeInr: Number(regFee) || 249,
                      skills: [regSkill],
                    }),
                  });
                  if (res.ok) {
                    setRegStatus('Registered at your GPS!');
                    setRegName('');
                  } else {
                    setRegStatus('Registration failed.');
                  }
                });
              }}
              className="w-full rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium py-2 cursor-pointer"
            >
              Register with My GPS
            </button>
            {regStatus && (
              <p className="text-[11px] text-emerald-700">{regStatus}</p>
            )}
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2.5">
          <h2 className="font-semibold text-sm text-slate-700">
            Active & Past Bookings ({bookings.length})
          </h2>
          {bookings.length === 0 ? (
            <p className="text-xs text-slate-400 py-4">
              No bookings yet. Create a diagnosis on the Customer View first.
            </p>
          ) : (
            bookings.map((b) => (
              <div
                key={b.id}
                onClick={() => setSelectedId(b.id)}
                className={`p-3 rounded-xl border cursor-pointer transition ${
                  b.id === selectedId
                    ? 'border-blue-500 bg-blue-50/50'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span>{b.diagnosis.issueCategory}</span>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-100">
                    {b.escrowStatus}
                  </span>
                </div>
                <p className="text-xs text-slate-600 mt-1 line-clamp-2">
                  {b.query}
                </p>
              </div>
            ))
          )}
          </div>
        </aside>

        <section className="md:col-span-8 bg-white rounded-2xl border border-slate-200 p-5 flex flex-col min-h-[520px]">
          {!activeBooking ? (
            <div className="flex-1 flex items-center justify-center text-sm text-slate-400">
              Select a booking to respond.
            </div>
          ) : (
            <>
              <div className="border-b border-slate-200 pb-3 mb-3 flex items-center justify-between">
                <div>
                  <div className="font-semibold text-sm flex items-center gap-2">
                    <MessageSquare className="h-4 w-4 text-blue-600" />
                    {activeBooking.diagnosis.issueCategory} ·{' '}
                    {activeBooking.diagnosis.urgency}
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {activeBooking.query}
                  </p>
                </div>
                {activeBooking.escrowStatus === 'OTP_VERIFIED_RELEASED' && (
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 bg-emerald-100 px-2.5 py-1 rounded-full">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Paid
                  </span>
                )}
              </div>

              <div className="flex-1 overflow-y-auto space-y-3 max-h-[320px] py-2">
                {messages.map((m) => (
                  <div
                    key={m.id}
                    className={`flex flex-col ${
                      m.sender === 'technician'
                        ? 'items-end'
                        : m.sender === 'system'
                        ? 'items-center'
                        : 'items-start'
                    }`}
                  >
                    {m.sender === 'system' ? (
                      <span className="text-[11px] bg-blue-50 text-blue-700 px-3 py-1 rounded-full">
                        {m.text}
                      </span>
                    ) : (
                      <div
                        className={`max-w-[80%] rounded-2xl px-3.5 py-2 text-sm ${
                          m.sender === 'technician'
                            ? 'bg-slate-900 text-white'
                            : 'bg-slate-100 text-slate-800'
                        }`}
                      >
                        <p>{m.text}</p>
                        {m.imageUrl && (
                          <img
                            src={m.imageUrl}
                            alt="Uploaded issue"
                            className="mt-2 rounded-lg max-h-40 object-cover border border-slate-200"
                          />
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>

              <div className="border-t border-slate-200 pt-3 space-y-2.5">
                <div className="flex items-center gap-2">
                  <div className="relative flex-1">
                    <IndianRupee className="h-3.5 w-3.5 absolute left-3 top-2.5 text-slate-400" />
                    <input
                      type="number"
                      value={quoteAmount}
                      onChange={(e) => setQuoteAmount(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 pl-8 pr-3 py-1.5 text-sm"
                      placeholder="Total quote INR"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={sendCustomQuote}
                    className="rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium px-3.5 py-2 cursor-pointer"
                  >
                    Send Quote
                  </button>
                </div>

                <form onSubmit={sendTechnicianMessage} className="flex gap-2">
                  <input
                    type="text"
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder="Reply to customer..."
                    className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                  <button
                    type="submit"
                    className="rounded-xl bg-slate-900 hover:bg-slate-800 text-white px-3.5 py-2 cursor-pointer"
                  >
                    <Send className="h-4 w-4" />
                  </button>
                </form>
              </div>
            </>
          )}
        </section>
      </main>
    </div>
  );
}
