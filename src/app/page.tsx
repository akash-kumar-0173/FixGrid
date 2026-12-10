'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  ImagePlus,
  Lock,
  MapPin,
  MessageSquare,
  PlusCircle,
  Send,
  ShieldCheck,
  Sparkles,
  Star,
  Wrench,
} from 'lucide-react';
import { USER_DEFAULT_LOCATION } from '@/lib/technicians';
import {
  ChatMessage,
  DiagnosisResult,
  EscrowStatus,
  Technician,
} from '@/lib/types';

const TechnicianMap = dynamic(() => import('@/components/TechnicianMap'), {
  ssr: false,
  loading: () => (
    <div className="h-[340px] w-full rounded-xl border border-slate-200 bg-slate-100 animate-pulse flex items-center justify-center text-sm text-slate-500">
      Loading interactive map...
    </div>
  ),
});

const SAMPLE_PROMPTS = [
  'My LG front load washing machine is showing OE error and not draining water',
  'Daikin split AC showing U4 error and blowing warm air',
  'Bosch dishwasher E15 watertap error with base leak',
  'Honda Activa 6G self start clicking, headlight is dim',
];

export default function Home() {
  const [bookingId, setBookingId] = useState<string>('');
  const [query, setQuery] = useState(SAMPLE_PROMPTS[0]);
  const [diagnosing, setDiagnosing] = useState(false);
  const [diagnosis, setDiagnosis] = useState<DiagnosisResult | null>(null);

  const [radiusKm, setRadiusKm] = useState(8);
  const [userLocation, setUserLocation] = useState(USER_DEFAULT_LOCATION);
  const [locating, setLocating] = useState(false);
  const [technicians, setTechnicians] = useState<Technician[]>([]);
  const [selectedTech, setSelectedTech] = useState<Technician | null>(null);

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState('');

  const [escrowStatus, setEscrowStatus] = useState<EscrowStatus>('NONE');
  const [quotedAmountInr, setQuotedAmountInr] = useState<number>(0);
  const [jobOtp, setJobOtp] = useState<string>('');
  const [otpInput, setOtpInput] = useState<string>('');
  const [escrowMessage, setEscrowMessage] = useState<string>('');
  const [reviewRating, setReviewRating] = useState<number>(5);
  const [reviewComment, setReviewComment] = useState<string>('');
  const [reviewSubmitted, setReviewSubmitted] = useState<boolean>(false);

  useEffect(() => {
    fetch('/api/bookings')
      .then((res) => res.json())
      .then((data) => {
        if (data.booking) {
          setBookingId(data.booking.id);
          setQuery(data.booking.query);
          setDiagnosis(data.booking.diagnosis);
          setSelectedTech(data.booking.technician);
          setEscrowStatus(data.booking.escrowStatus);
          setQuotedAmountInr(data.booking.quotedAmountInr);
          setJobOtp(data.booking.jobOtp);
          setMessages(data.messages ?? []);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!bookingId) return;
    const interval = setInterval(() => {
      fetch(`/api/bookings?id=${encodeURIComponent(bookingId)}`)
        .then((res) => res.json())
        .then((data) => {
          if (data.messages) setMessages(data.messages);
          if (data.booking?.quotedAmountInr) {
            setQuotedAmountInr(data.booking.quotedAmountInr);
          }
          if (data.booking?.escrowStatus) {
            setEscrowStatus(data.booking.escrowStatus);
          }
        })
        .catch(() => {});
    }, 2500);
    return () => clearInterval(interval);
  }, [bookingId]);

  useEffect(() => {
    const params = new URLSearchParams({
      lat: String(userLocation.lat),
      lng: String(userLocation.lng),
      radiusKm: String(radiusKm),
    });
    if (diagnosis?.issueCategory) {
      params.set('category', diagnosis.issueCategory);
    }

    fetch(`/api/technicians?${params.toString()}`)
      .then((res) => res.json())
      .then((data) => setTechnicians(data.technicians ?? []))
      .catch(() => setTechnicians([]));
  }, [radiusKm, userLocation.lat, userLocation.lng, diagnosis?.issueCategory]);

  async function handleDiagnose(e?: React.FormEvent) {
    e?.preventDefault();
    if (!query.trim()) return;
    setDiagnosing(true);
    try {
      const res = await fetch('/api/diagnose', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query }),
      });
      const data = await res.json();
      if (data.diagnosis) {
        const newId = `bk_${Date.now()}`;
        setBookingId(newId);
        setDiagnosis(data.diagnosis);
        setSelectedTech(null);
        setMessages([]);
        setEscrowStatus('NONE');
        setJobOtp('');
        setOtpInput('');
        setEscrowMessage('');
        await fetch('/api/bookings', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: newId, query, diagnosis: data.diagnosis }),
        });
      }
    } finally {
      setDiagnosing(false);
    }
  }

  function handleSelectTech(tech: Technician) {
    setSelectedTech(tech);
    const estMid = diagnosis
      ? Math.round(
          (diagnosis.estimatedCostRange.minInr +
            diagnosis.estimatedCostRange.maxInr) /
            2
        )
      : 950;
    const total = tech.visitFeeInr + estMid;
    setQuotedAmountInr(total);
    setEscrowStatus('QUOTED');
    setJobOtp('');
    setOtpInput('');
    setEscrowMessage('');

    const initialMessages: ChatMessage[] = [
      {
        id: `sys-${Date.now()}`,
        sender: 'system',
        text: `AI Diagnostic Summary pinned for ${tech.name}.`,
        timestamp: new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        }),
      },
      {
        id: `tech-${Date.now() + 1}`,
        sender: 'technician',
        text: `Hi! I'm ${tech.name} (${tech.area}, ~${tech.etaMinutes ?? 15} mins away). I reviewed your ${
          diagnosis?.issueCategory ?? 'service'
        } diagnosis and can bring ${
          diagnosis?.partsNeeded[0] ?? 'the required spare part'
        }. Here is my structured quote:`,
        timestamp: new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        }),
        quote: {
          visitFeeInr: tech.visitFeeInr,
          partsAndLaborInr: estMid,
          totalInr: total,
          note: 'Includes inspection, part replacement & 30-day warranty',
        },
      },
    ];
    setMessages(initialMessages);

    if (bookingId) {
      fetch('/api/bookings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bookingId,
          technicianId: tech.id,
          escrowStatus: 'QUOTED',
          quotedAmountInr: total,
          message: initialMessages[0],
        }),
      }).then(() =>
        fetch('/api/bookings', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ bookingId, message: initialMessages[1] }),
        })
      );
    }
  }

  function handlePhotoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !selectedTech) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl) return;
      const imgMsg: ChatMessage = {
        id: `cust-img-${Date.now()}`,
        sender: 'customer',
        text: `Uploaded photo: ${file.name}`,
        imageUrl: dataUrl,
        timestamp: new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        }),
      };
      setMessages((prev) => [...prev, imgMsg]);
      if (bookingId) {
        fetch('/api/bookings', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ bookingId, message: imgMsg }),
        });
      }
    };
    reader.readAsDataURL(file);
  }

  function handleUseMyLocation() {
    if (!navigator.geolocation) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserLocation({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          label: `Your GPS (${pos.coords.latitude.toFixed(3)}, ${pos.coords.longitude.toFixed(3)})`,
        });
        setLocating(false);
      },
      () => {
        setLocating(false);
      }
    );
  }

  function handleResetTicket() {
    setBookingId('');
    setDiagnosis(null);
    setSelectedTech(null);
    setMessages([]);
    setEscrowStatus('NONE');
    setQuotedAmountInr(0);
    setJobOtp('');
    setOtpInput('');
    setEscrowMessage('');
  }

  function handleSendChat(e: React.FormEvent) {
    e.preventDefault();
    if (!chatInput.trim() || !selectedTech) return;
    const userMsg: ChatMessage = {
      id: `cust-${Date.now()}`,
      sender: 'customer',
      text: chatInput.trim(),
      timestamp: new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      }),
    };
    setMessages((prev) => [...prev, userMsg]);
    setChatInput('');
    if (bookingId) {
      fetch('/api/bookings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bookingId, message: userMsg }),
      });
    }

    setTimeout(() => {
      const replyMsg: ChatMessage = {
        id: `tech-${Date.now()}`,
        sender: 'technician',
        text: 'Got it! Once you lock the booking in escrow, I will head over immediately.',
        timestamp: new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        }),
      };
      setMessages((prev) => [...prev, replyMsg]);
      if (bookingId) {
        fetch('/api/bookings', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ bookingId, message: replyMsg }),
        });
      }
    }, 600);
  }

  async function handleLockEscrow() {
    if (!quotedAmountInr) return;
    const idempotencyKey = `${selectedTech?.id ?? 'tech'}-${Date.now()}`;
    const res = await fetch('/api/escrow', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'lock_escrow',
        bookingId,
        amountInr: quotedAmountInr,
        idempotencyKey,
      }),
    });
    const data = await res.json();
    if (data.status === 'ESCROW_LOCKED') {
      setEscrowStatus('ESCROW_LOCKED');
      setJobOtp(data.jobOtp);
      setEscrowMessage(
        `₹${quotedAmountInr} locked in escrow (${data.paymentId}). Share OTP ${data.jobOtp} with ${selectedTech?.name} only after repair is complete.`
      );
    }
  }

  async function handleReleaseEscrow(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch('/api/escrow', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'release_escrow',
        bookingId,
        otp: otpInput.trim(),
        expectedOtp: jobOtp,
      }),
    });
    const data = await res.json();
    if (res.ok && data.status === 'OTP_VERIFIED_RELEASED') {
      setEscrowStatus('OTP_VERIFIED_RELEASED');
      setEscrowMessage(
        `OTP verified! ₹${quotedAmountInr} released from escrow to ${selectedTech?.name}.`
      );
    } else {
      setEscrowMessage(data.error ?? 'OTP verification failed.');
    }
  }

  const currentStep =
    escrowStatus === 'OTP_VERIFIED_RELEASED'
      ? 4
      : selectedTech
      ? 3
      : diagnosis
      ? 2
      : 1;

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 via-white to-slate-100 text-slate-900">
      {/* Header */}
      <header className="border-b border-slate-200/80 bg-white/80 backdrop-blur-md sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white flex items-center justify-center shadow-md shadow-blue-600/20">
              <Wrench className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight">FixGrid</h1>
              <p className="text-xs text-slate-500">
                RAG Diagnosis · Geospatial Dispatch · Escrow Protection
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleResetTicket}
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 px-3 py-1.5 rounded-full cursor-pointer"
            >
              <PlusCircle className="h-3.5 w-3.5" />
              New Ticket
            </button>
            <Link
              href="/technician"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 px-3 py-1.5 rounded-full"
            >
              Technician Console
            </Link>
            <button
              type="button"
              onClick={handleUseMyLocation}
              disabled={locating}
              className="hidden md:inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 px-3 py-1.5 rounded-full cursor-pointer"
            >
              <MapPin className="h-3.5 w-3.5 text-blue-600" />
              {locating ? 'Locating...' : userLocation.label}
            </button>
          </div>
        </div>
      </header>

      {/* Step Progress Bar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-5">
        <div className="bg-white rounded-2xl border border-slate-200/80 px-4 py-3 shadow-sm flex flex-wrap items-center justify-between gap-2 text-xs font-medium">
          {[
            { step: 1, label: '1. AI Diagnosis' },
            { step: 2, label: '2. Map & Match' },
            { step: 3, label: '3. Chat & Escrow' },
            { step: 4, label: '4. OTP Released' },
          ].map((item) => (
            <div
              key={item.step}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-full transition ${
                currentStep >= item.step
                  ? 'bg-blue-50 text-blue-700 font-semibold'
                  : 'text-slate-400'
              }`}
            >
              <span
                className={`h-5 w-5 rounded-full flex items-center justify-center text-[11px] font-bold ${
                  currentStep >= item.step
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-200 text-slate-500'
                }`}
              >
                {item.step}
              </span>
              {item.label}
            </div>
          ))}
        </div>
      </div>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-5 grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Column 1: AI RAG Diagnosis */}
        <section className="lg:col-span-4 space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
            <div className="flex items-center gap-2 mb-3">
              <Sparkles className="h-5 w-5 text-blue-600" />
              <h2 className="font-semibold text-base">1. AI Manual Diagnosis</h2>
            </div>

            <form onSubmit={handleDiagnose} className="space-y-3">
              <textarea
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                rows={3}
                placeholder="Describe the appliance/vehicle issue or error code..."
                className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <button
                type="submit"
                disabled={diagnosing}
                className="w-full rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-medium text-sm py-2.5 transition disabled:opacity-50 cursor-pointer"
              >
                {diagnosing ? 'Searching Manuals...' : 'Diagnose Issue'}
              </button>
            </form>

            <div className="mt-3 flex flex-wrap gap-1.5">
              {SAMPLE_PROMPTS.map((sample, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setQuery(sample)}
                  className="text-[11px] bg-slate-100 hover:bg-slate-200 text-slate-700 px-2.5 py-1 rounded-full transition cursor-pointer text-left"
                >
                  {sample.slice(0, 34)}...
                </button>
              ))}
            </div>
          </div>

          {diagnosis && (
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-blue-600">
                  Structured Output
                </span>
                <span
                  className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${
                    diagnosis.urgency === 'HIGH' ||
                    diagnosis.urgency === 'CRITICAL'
                      ? 'bg-red-100 text-red-700'
                      : 'bg-amber-100 text-amber-700'
                  }`}
                >
                  {diagnosis.urgency} URGENCY
                </span>
              </div>

              <p className="text-sm text-slate-700 leading-relaxed">
                {diagnosis.summary}
              </p>

              {diagnosis.safetyNote && (
                <div className="flex items-start gap-2 rounded-xl bg-red-50 border border-red-200 p-3 text-xs text-red-800">
                  <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{diagnosis.safetyNote}</span>
                </div>
              )}

              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="rounded-xl bg-slate-50 p-2.5 border border-slate-200">
                  <div className="text-slate-500">Category</div>
                  <div className="font-semibold mt-0.5">
                    {diagnosis.issueCategory}
                  </div>
                </div>
                <div className="rounded-xl bg-slate-50 p-2.5 border border-slate-200">
                  <div className="text-slate-500">Est. Cost</div>
                  <div className="font-semibold mt-0.5">
                    ₹{diagnosis.estimatedCostRange.minInr} – ₹
                    {diagnosis.estimatedCostRange.maxInr}
                  </div>
                </div>
              </div>

              <div>
                <div className="text-xs font-semibold text-slate-500 mb-1.5 flex items-center gap-1.5">
                  <BookOpen className="h-3.5 w-3.5" />
                  Cited Manual Sections
                </div>
                <div className="space-y-2">
                  {diagnosis.citations.map((c) => (
                    <div
                      key={c.id}
                      className="rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-xs"
                    >
                      <div className="font-semibold text-slate-800">
                        {c.brand} {c.model} · {c.section}
                      </div>
                      <div className="text-slate-600 mt-1 line-clamp-2">
                        {c.snippet}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </section>

        {/* Column 2: Geospatial Map & Technician Matching */}
        <section className="lg:col-span-4 space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <MapPin className="h-5 w-5 text-blue-600" />
                <h2 className="font-semibold text-base">
                  2. Nearby Technicians
                </h2>
              </div>
              <span className="text-xs font-medium text-slate-500">
                {technicians.length} found
              </span>
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-xs text-slate-600">
                <span>Search Radius</span>
                <span className="font-semibold">{radiusKm} km</span>
              </div>
              <input
                type="range"
                min={2}
                max={15}
                value={radiusKm}
                onChange={(e) => setRadiusKm(Number(e.target.value))}
                className="w-full accent-blue-600"
              />
            </div>

            <TechnicianMap
              center={userLocation}
              radiusKm={radiusKm}
              technicians={technicians}
              selectedTechId={selectedTech?.id ?? null}
              onSelectTech={handleSelectTech}
            />

            <div className="space-y-2.5 max-h-[280px] overflow-y-auto pr-1">
              {technicians.map((tech) => (
                <div
                  key={tech.id}
                  onClick={() => handleSelectTech(tech)}
                  className={`rounded-xl border p-3 cursor-pointer transition ${
                    selectedTech?.id === tech.id
                      ? 'border-emerald-500 bg-emerald-50/50'
                      : 'border-slate-200 hover:border-blue-300 bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className="h-9 w-9 rounded-full bg-slate-900 text-white text-xs font-bold flex items-center justify-center">
                        {tech.avatar}
                      </div>
                      <div>
                        <div className="font-semibold text-sm flex items-center gap-1">
                          {tech.name}
                          {tech.verified && (
                            <ShieldCheck className="h-3.5 w-3.5 text-blue-600" />
                          )}
                        </div>
                        <div className="text-xs text-slate-500">
                          {tech.area} · {tech.distanceKm} km · ~
                          {tech.etaMinutes} min ETA
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="flex items-center gap-0.5 text-xs font-semibold text-amber-600">
                        <Star className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
                        {tech.rating}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        ₹{tech.visitFeeInr} visit
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Column 3: 1:1 Live Chat Handoff & Escrow */}
        <section className="lg:col-span-4 space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col h-full min-h-[540px]">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <div className="flex items-center gap-2">
                <MessageSquare className="h-5 w-5 text-blue-600" />
                <h2 className="font-semibold text-base">
                  3. Live Chat & Escrow
                </h2>
              </div>
              {selectedTech && (
                <span className="text-xs font-medium text-emerald-700 bg-emerald-100 px-2.5 py-0.5 rounded-full">
                  {selectedTech.name}
                </span>
              )}
            </div>

            {!selectedTech ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center text-slate-400 px-6">
                <MessageSquare className="h-10 w-10 mb-2 opacity-40" />
                <p className="text-sm">
                  Select a technician from the map or list to hand off your AI
                  diagnosis into a 1:1 chat room.
                </p>
              </div>
            ) : (
              <>
                <div className="flex-1 overflow-y-auto py-3 space-y-3 max-h-[340px]">
                  {messages.map((msg) => (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${
                        msg.sender === 'customer'
                          ? 'items-end'
                          : msg.sender === 'system'
                          ? 'items-center'
                          : 'items-start'
                      }`}
                    >
                      {msg.sender === 'system' ? (
                        <div className="text-[11px] bg-blue-50 text-blue-700 border border-blue-200 px-3 py-1 rounded-full">
                          {msg.text}
                        </div>
                      ) : (
                        <div
                          className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm ${
                            msg.sender === 'customer'
                              ? 'bg-blue-600 text-white'
                              : 'bg-slate-100 text-slate-800'
                          }`}
                        >
                          <p>{msg.text}</p>
                          {msg.imageUrl && (
                            <img
                              src={msg.imageUrl}
                              alt="Uploaded issue"
                              className="mt-2 rounded-lg max-h-40 object-cover border border-white/20"
                            />
                          )}
                          {msg.quote && (
                            <div className="mt-2.5 rounded-xl bg-white border border-slate-200 p-3 text-slate-900 space-y-1.5">
                              <div className="text-xs font-semibold text-slate-500 uppercase">
                                Structured Quote
                              </div>
                              <div className="flex justify-between text-xs">
                                <span>Visit Fee</span>
                                <span>₹{msg.quote.visitFeeInr}</span>
                              </div>
                              <div className="flex justify-between text-xs">
                                <span>Parts & Labor</span>
                                <span>₹{msg.quote.partsAndLaborInr}</span>
                              </div>
                              <div className="flex justify-between text-sm font-bold border-t border-slate-200 pt-1.5">
                                <span>Total Escrow</span>
                                <span>₹{msg.quote.totalInr}</span>
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                {/* Escrow Action Box */}
                <div className="border-t border-slate-200 pt-3 space-y-2.5">
                  {escrowStatus === 'QUOTED' && (
                    <button
                      type="button"
                      onClick={handleLockEscrow}
                      className="w-full rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-medium text-sm py-2.5 flex items-center justify-center gap-2 cursor-pointer transition"
                    >
                      <Lock className="h-4 w-4" />
                      Pay & Lock ₹{quotedAmountInr} in Escrow
                    </button>
                  )}

                  {escrowStatus === 'ESCROW_LOCKED' && (
                    <form
                      onSubmit={handleReleaseEscrow}
                      className="flex gap-2 items-center"
                    >
                      <input
                        type="text"
                        maxLength={4}
                        value={otpInput}
                        onChange={(e) => setOtpInput(e.target.value)}
                        placeholder={`Enter OTP (${jobOtp})`}
                        className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                      <button
                        type="submit"
                        className="rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-medium px-4 py-2 cursor-pointer"
                      >
                        Verify & Release
                      </button>
                    </form>
                  )}

                  {escrowStatus === 'OTP_VERIFIED_RELEASED' && (
                    <div className="space-y-2">
                      <div className="flex items-center gap-2 text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl p-2.5">
                        <CheckCircle2 className="h-4 w-4 shrink-0" />
                        Job completed & escrow released!
                      </div>
                      {!reviewSubmitted ? (
                        <form
                          onSubmit={async (e) => {
                            e.preventDefault();
                            if (!bookingId || !selectedTech) return;
                            const res = await fetch('/api/reviews', {
                              method: 'POST',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify({
                                bookingId,
                                technicianId: selectedTech.id,
                                rating: reviewRating,
                                comment: reviewComment,
                              }),
                            });
                            if (res.ok) setReviewSubmitted(true);
                          }}
                          className="rounded-xl border border-slate-200 p-2.5 space-y-2 bg-slate-50"
                        >
                          <div className="flex items-center justify-between text-xs font-medium">
                            <span>Rate {selectedTech.name}</span>
                            <div className="flex gap-1">
                              {[1, 2, 3, 4, 5].map((star) => (
                                <button
                                  key={star}
                                  type="button"
                                  onClick={() => setReviewRating(star)}
                                  className="cursor-pointer"
                                >
                                  <Star
                                    className={`h-4 w-4 ${
                                      star <= reviewRating
                                        ? 'fill-amber-400 text-amber-400'
                                        : 'text-slate-300'
                                    }`}
                                  />
                                </button>
                              ))}
                            </div>
                          </div>
                          <div className="flex gap-2">
                            <input
                              type="text"
                              value={reviewComment}
                              onChange={(e) => setReviewComment(e.target.value)}
                              placeholder="Optional feedback..."
                              className="flex-1 rounded-lg border border-slate-300 px-2.5 py-1 text-xs bg-white"
                            />
                            <button
                              type="submit"
                              className="rounded-lg bg-slate-900 text-white text-xs px-3 py-1 cursor-pointer"
                            >
                              Submit
                            </button>
                          </div>
                        </form>
                      ) : (
                        <div className="text-xs text-slate-600 bg-slate-100 rounded-lg p-2">
                          Thanks for your {reviewRating}-star review!
                        </div>
                      )}
                    </div>
                  )}

                  {escrowMessage && (
                    <p className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg p-2">
                      {escrowMessage}
                    </p>
                  )}

                  <form onSubmit={handleSendChat} className="flex gap-2 items-center">
                    <label className="rounded-xl border border-slate-300 hover:bg-slate-100 p-2 cursor-pointer text-slate-600">
                      <ImagePlus className="h-4 w-4" />
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handlePhotoUpload}
                        className="hidden"
                      />
                    </label>
                    <input
                      type="text"
                      value={chatInput}
                      onChange={(e) => setChatInput(e.target.value)}
                      placeholder="Message technician..."
                      className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                    <button
                      type="submit"
                      className="rounded-xl bg-blue-600 hover:bg-blue-700 text-white px-3.5 py-2 cursor-pointer"
                    >
                      <Send className="h-4 w-4" />
                    </button>
                  </form>
                </div>
              </>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
