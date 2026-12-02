import React, { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Camera,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  CopyCheck,
  Crosshair,
  Loader2,
  MapPin,
  Mic,
  MicOff,
  Sparkles,
  Upload,
  Wand2,
} from 'lucide-react';
import { useGrievanceStore } from '../store/useGrievanceStore';
import { DEMO_IMAGES, DEPARTMENTS, LANDMARKS, WARDS } from '../data/seed';
import {
  classifyComplaint,
  mockReverseGeocode,
  simulateVoiceTranscription,
} from '../services/ai';
import { DuplicateMatch, findDuplicateTicket } from '../services/duplicates';
import { AIClassificationResult, Category } from '../types';
import { AIBadge, SeverityBadge } from '../components/Badges';
import { LeafletMap } from '../components/LeafletMap';

const ALL_CATEGORIES: Category[] = [
  'Pothole & Road Damage',
  'Garbage & Waste',
  'Streetlight Failure',
  'Water Leakage',
  'Drainage & Flooding',
  'Fallen Tree / Obstruction',
  'Sewage Overflow',
  'Public Safety Hazard',
];

const AI_STEPS = [
  'Image analysed — surface & defect cues extracted',
  'Text & voice transcript understood (EN + HI/KN NLP)',
  'Location pinned & ward boundary resolved',
  'Category detected with confidence scoring',
  'Severity & school/hospital safety risk estimated',
  'Department & ward officer identified',
];

export const CitizenReportPage: React.FC = () => {
  const { tickets, currentCitizenName, submitNewTicket, mergeIntoTicket } =
    useGrievanceStore();
  const navigate = useNavigate();

  const [description, setDescription] = useState('');
  const [photoUrl, setPhotoUrl] = useState<string | undefined>();
  const [photoName, setPhotoName] = useState<string | undefined>();
  const [lat, setLat] = useState<number>(12.97845);
  const [lng, setLng] = useState<number>(77.64085);
  const [address, setAddress] = useState<string>(
    '100 Feet Road, Near Govt Primary School, Indiranagar (Ward 12), Bengaluru'
  );
  const [locError, setLocError] = useState<string | null>(null);

  const [isRecording, setIsRecording] = useState(false);
  const [voiceUrl, setVoiceUrl] = useState<string | undefined>();
  const [voiceTranscript, setVoiceTranscript] = useState<string | undefined>();
  const [micError, setMicError] = useState<string | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const [phase, setPhase] = useState<'form' | 'analyzing' | 'result'>('form');
  const [revealedSteps, setRevealedSteps] = useState<number>(0);
  const [aiResult, setAiResult] = useState<AIClassificationResult | null>(null);
  const [editedCategory, setEditedCategory] = useState<Category>('Pothole & Road Damage');
  const [showReasoning, setShowReasoning] = useState(true);
  const [duplicateMatch, setDuplicateMatch] = useState<DuplicateMatch | null>(null);

  const handlePinChange = (newLat: number, newLng: number) => {
    setLat(newLat);
    setLng(newLng);
    setAddress(mockReverseGeocode(newLat, newLng, WARDS));
  };

  const handleUseMyLocation = () => {
    setLocError(null);
    if (!navigator.geolocation) {
      setLocError('Geolocation unsupported in this browser. Pinned to Indiranagar.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        handlePinChange(
          Number(pos.coords.latitude.toFixed(5)),
          Number(pos.coords.longitude.toFixed(5))
        );
      },
      () => {
        setLocError(
          'Location permission denied — defaulted to Indiranagar 100ft Road for demo.'
        );
        handlePinChange(12.97845, 77.64085);
      },
      { timeout: 5000 }
    );
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    setPhotoUrl(url);
    setPhotoName(file.name);
  };

  const handleToggleRecording = async () => {
    setMicError(null);
    if (isRecording && mediaRecorderRef.current) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        setVoiceUrl(URL.createObjectURL(blob));
        setVoiceTranscript(simulateVoiceTranscription(description));
        stream.getTracks().forEach((t) => t.stop());
      };
      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
    } catch {
      setMicError(
        'Microphone permission unavailable. Generated simulated voice transcript instead.'
      );
      setVoiceTranscript(simulateVoiceTranscription(description));
    }
  };

  const handleAutoFillHeroDemo = () => {
    setDescription(
      'Large deep gaddha (pothole) right outside Government Primary School gate on 100 Feet Road. Two-wheelers skidding and children at accident risk for weeks.'
    );
    setPhotoUrl('/demo-images/pothole_before.svg');
    setPhotoName('pothole_before.svg');
    setVoiceTranscript(simulateVoiceTranscription());
    handlePinChange(12.97845, 77.64085);
  };

  const handleAnalyzeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!description.trim() && !photoUrl && !voiceTranscript) return;

    setPhase('analyzing');
    setRevealedSteps(0);

    const classification = classifyComplaint({
      text: description,
      voiceTranscript,
      imageFilename: photoName,
      lat,
      lng,
      departments: DEPARTMENTS,
      landmarks: LANDMARKS,
    });

    AI_STEPS.forEach((_, idx) => {
      setTimeout(() => {
        setRevealedSteps(idx + 1);
      }, (idx + 1) * 520);
    });

    setTimeout(() => {
      setAiResult(classification);
      setEditedCategory(classification.category);
      const dup = findDuplicateTicket(
        {
          category: classification.category,
          lat,
          lng,
          description: `${description} ${voiceTranscript ?? ''}`,
        },
        tickets
      );
      setDuplicateMatch(dup);
      setPhase('result');
    }, 3400);
  };

  const handleCategoryOverride = (newCat: Category) => {
    setEditedCategory(newCat);
    if (aiResult) {
      setAiResult({ ...aiResult, category: newCat, userOverridden: true });
      const dup = findDuplicateTicket(
        {
          category: newCat,
          lat,
          lng,
          description: `${description} ${voiceTranscript ?? ''}`,
        },
        tickets
      );
      setDuplicateMatch(dup);
    }
  };

  const handleConfirmNewTicket = () => {
    if (!aiResult) return;
    const title =
      description.trim().slice(0, 68) || `${editedCategory} reported in Bengaluru`;
    const created = submitNewTicket({
      title,
      description:
        description.trim() ||
        voiceTranscript ||
        `${editedCategory} issue reported with photo evidence.`,
      category: editedCategory,
      severity: aiResult.severity,
      lat,
      lng,
      address,
      beforePhotoUrl: photoUrl,
      beforePhotoName: photoName,
      voiceAudioUrl: voiceUrl,
      voiceTranscript,
      aiClassification: { ...aiResult, category: editedCategory },
      citizenName: currentCitizenName,
      citizenPhone: '+91 98450 99887',
      notifySms: true,
      notifyWhatsapp: true,
    });
    navigate(`/ticket/${created.id}`);
  };

  const handleMergeReport = () => {
    if (!duplicateMatch) return;
    const merged = mergeIntoTicket(duplicateMatch.ticket.id, {
      name: currentCitizenName,
      phone: '+91 98450 99887',
      comment:
        description.trim() ||
        voiceTranscript ||
        'Facing this same issue at this location.',
      photoUrl,
      voiceTranscript,
      notifySms: true,
      notifyWhatsapp: true,
    });
    if (merged) {
      navigate(`/ticket/${merged.id}`);
    }
  };

  return (
    <div className="relative">
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-72 bg-cover bg-left-top opacity-80 pointer-events-none"
        style={{ backgroundImage: "url('/editorial/victory-plum.jpg')" }}
      />
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-72 bg-gradient-to-b from-[#FAF8F4]/25 via-[#FAF8F4]/70 to-[#FAF8F4] pointer-events-none"
      />
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-72 bg-gradient-to-r from-[#FAF8F4]/20 via-[#FAF8F4]/75 to-[#FAF8F4]/95 pointer-events-none"
      />
      <div className="relative max-w-3xl mx-auto px-5 py-10 sm:py-12">
      {/* Editorial Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 pb-8 border-b border-[#E7E2D8] mb-8">
        <div>
          <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#5C3473]">
            Citizen Intake · {currentCitizenName}
          </span>
          <h1 className="font-serif text-3xl sm:text-4xl font-medium text-[#162A2F] mt-1">
            Report a Civic <span className="italic text-[#14535E]">Grievance</span>
          </h1>
          <p className="text-sm text-[#596366] mt-1.5 max-w-lg">
            Combine photo, voice, or description. AI routes and checks for duplicates
            within 50 meters.
          </p>
        </div>

        {phase === 'form' && (
          <button
            type="button"
            onClick={handleAutoFillHeroDemo}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#5C3473]/10 hover:bg-[#5C3473] text-[#5C3473] hover:text-white border border-[#5C3473]/25 text-xs font-medium transition-all cursor-pointer"
          >
            <Wand2 className="w-3.5 h-3.5" />
            Auto-fill Hero Demo
          </button>
        )}
      </div>

      <AnimatePresence mode="wait">
        {phase === 'form' && (
          <motion.form
            key="form"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            onSubmit={handleAnalyzeSubmit}
            className="space-y-6"
          >
            {/* 01 / Photo */}
            <div className="bg-white rounded-2xl border border-[#E7E2D8] p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <span className="font-mono text-[10px] uppercase tracking-[0.15em] text-[#7D8587]">
                    01 · Visual Evidence
                  </span>
                  <h2 className="font-serif text-xl font-semibold text-[#162A2F] flex items-center gap-2 mt-0.5">
                    <Camera className="w-4 h-4 text-[#14535E]" />
                    Photograph (Optional)
                  </h2>
                </div>
                {photoUrl && (
                  <button
                    type="button"
                    onClick={() => {
                      setPhotoUrl(undefined);
                      setPhotoName(undefined);
                    }}
                    className="text-xs text-[#A63232] font-medium hover:underline cursor-pointer"
                  >
                    Remove
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <label className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#FAF8F4] hover:bg-[#EFEAE0] border border-[#D9D2C5] text-[#162A2F] text-xs font-medium cursor-pointer transition-colors">
                  <Upload className="w-3.5 h-3.5 text-[#14535E]" />
                  Upload / Capture
                  <input
                    type="file"
                    accept="image/*"
                    capture="environment"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </label>
                <span className="font-mono text-[11px] text-[#7D8587]">
                  or select a sample:
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {DEMO_IMAGES.filter((d) => d.kind === 'before').map((img) => {
                  const selected = photoName === img.filename;
                  return (
                    <button
                      key={img.id}
                      type="button"
                      onClick={() => {
                        setPhotoUrl(img.url);
                        setPhotoName(img.filename);
                      }}
                      className={`text-left rounded-xl border p-2 transition-all cursor-pointer ${
                        selected
                          ? 'border-[#14535E] ring-2 ring-[#14535E]/20 bg-[#EDF4F5]/40'
                          : 'border-[#E7E2D8] hover:border-[#C5BEB0]'
                      }`}
                    >
                      <img
                        src={img.url}
                        alt={img.label}
                        className="w-full h-16 object-cover rounded-lg"
                      />
                      <div className="mt-1.5 text-[11px] font-medium text-[#162A2F] truncate">
                        {img.label}
                      </div>
                    </button>
                  );
                })}
              </div>

              {photoUrl && (
                <div className="rounded-xl overflow-hidden border border-[#E7E2D8] bg-[#FAF8F4] p-2.5">
                  <img
                    src={photoUrl}
                    alt="Selected complaint preview"
                    className="w-full max-h-52 object-cover rounded-lg"
                  />
                  <p className="font-mono text-[11px] text-[#596366] mt-2 px-1">
                    Attached · {photoName}
                  </p>
                </div>
              )}
            </div>

            {/* 02 / Voice + Text */}
            <div className="bg-white rounded-2xl border border-[#E7E2D8] p-6 space-y-4">
              <div>
                <span className="font-mono text-[10px] uppercase tracking-[0.15em] text-[#7D8587]">
                  02 · Narrative &amp; Audio
                </span>
                <h2 className="font-serif text-xl font-semibold text-[#162A2F] flex items-center gap-2 mt-0.5">
                  <Mic className="w-4 h-4 text-[#14535E]" />
                  Voice Note &amp; Description
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleToggleRecording}
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                    isRecording
                      ? 'bg-[#A63232] text-white animate-pulse'
                      : 'bg-[#EDF4F5] text-[#14535E] hover:bg-[#DCEAEB] border border-[#14535E]/20'
                  }`}
                >
                  {isRecording ? (
                    <>
                      <MicOff className="w-3.5 h-3.5" />
                      Stop Recording
                    </>
                  ) : (
                    <>
                      <Mic className="w-3.5 h-3.5" />
                      Record Voice
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setVoiceTranscript(simulateVoiceTranscription(description))}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#FAF8F4] hover:bg-[#EFEAE0] border border-[#D9D2C5] text-[#596366] text-xs font-medium cursor-pointer"
                >
                  Simulate Transcript
                </button>
              </div>

              {micError && (
                <p className="text-xs text-[#9A5B1D] bg-[#FDF6EC] border border-[#B46927]/25 rounded-xl px-3.5 py-2.5">
                  {micError}
                </p>
              )}

              {voiceUrl && (
                <audio controls src={voiceUrl} className="w-full h-9" />
              )}

              {voiceTranscript && (
                <div className="p-3.5 rounded-xl bg-[#F6F0F8] border border-[#5C3473]/20 text-xs text-[#3C1E4E]">
                  <div className="font-mono text-[10px] uppercase tracking-wider font-semibold mb-1 flex items-center gap-1">
                    <Sparkles className="w-3 h-3 text-[#5C3473]" />
                    Simulated Voice Transcription
                  </div>
                  {voiceTranscript}
                </div>
              )}

              <div>
                <label
                  htmlFor="complaint-desc"
                  className="block text-xs font-medium text-[#596366] mb-1.5"
                >
                  Describe the issue (English, or terms like &quot;gaddha&quot;,
                  &quot;kachra&quot;, &quot;paani&quot;, &quot;batti&quot;)
                </label>
                <textarea
                  id="complaint-desc"
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="e.g., Deep pothole outside Government Primary School causing two-wheeler skids..."
                  className="w-full rounded-xl border border-[#D9D2C5] bg-[#FAF8F4]/50 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#14535E]/30 focus:border-[#14535E]"
                />
              </div>
            </div>

            {/* 03 / Location */}
            <div className="bg-white rounded-2xl border border-[#E7E2D8] p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-mono text-[10px] uppercase tracking-[0.15em] text-[#7D8587]">
                    03 · Geospatial Pin
                  </span>
                  <h2 className="font-serif text-xl font-semibold text-[#162A2F] flex items-center gap-2 mt-0.5">
                    <MapPin className="w-4 h-4 text-[#14535E]" />
                    Location (Click map to adjust)
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={handleUseMyLocation}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#FAF8F4] hover:bg-[#EFEAE0] border border-[#D9D2C5] text-[#162A2F] text-xs font-medium cursor-pointer"
                >
                  <Crosshair className="w-3.5 h-3.5 text-[#14535E]" />
                  Use current location
                </button>
              </div>

              {locError && (
                <p className="text-xs text-[#9A5B1D] bg-[#FDF6EC] border border-[#B46927]/25 rounded-xl px-3.5 py-2.5">
                  {locError}
                </p>
              )}

              <LeafletMap
                center={[lat, lng]}
                zoom={15}
                heightClass="h-56"
                pinPosition={[lat, lng]}
                onPinChange={handlePinChange}
                landmarks={LANDMARKS}
              />

              <div className="text-xs text-[#596366] bg-[#FAF8F4] rounded-xl px-4 py-3 border border-[#E7E2D8] flex flex-wrap items-center justify-between gap-2">
                <span>
                  <strong className="text-[#162A2F]">Address:</strong> {address}
                </span>
                <span className="font-mono text-[11px] text-[#7D8587]">
                  {lat}, {lng}
                </span>
              </div>
            </div>

            <button
              type="submit"
              disabled={!description.trim() && !photoUrl && !voiceTranscript}
              className="w-full py-4 rounded-full bg-[#162A2F] hover:bg-[#14535E] disabled:bg-[#D9D2C5] text-[#FAF8F4] font-medium text-sm transition-colors cursor-pointer"
            >
              Analyse &amp; Submit Complaint
            </button>
          </motion.form>
        )}

        {phase === 'analyzing' && (
          <motion.div
            key="analyzing"
            initial={{ opacity: 0, scale: 0.99 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            className="bg-white rounded-2xl border border-[#E7E2D8] p-8 sm:p-10 space-y-6"
          >
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-[#5C3473]/10 text-[#5C3473] flex items-center justify-center">
                <Loader2 className="w-6 h-6 animate-spin" />
              </div>
              <div>
                <h2 className="font-serif text-2xl font-semibold text-[#162A2F]">
                  AI is analysing your complaint…
                </h2>
                <p className="font-mono text-[11px] uppercase tracking-wider text-[#7D8587] mt-0.5">
                  Classification · Deduplication · SLA Routing
                </p>
              </div>
            </div>

            <div className="space-y-2.5 pt-2">
              {AI_STEPS.map((step, idx) => {
                const done = idx < revealedSteps;
                return (
                  <motion.div
                    key={step}
                    initial={{ opacity: 0.25, x: -6 }}
                    animate={{
                      opacity: done ? 1 : 0.35,
                      x: done ? 0 : -6,
                    }}
                    className={`flex items-center gap-3 p-3.5 rounded-xl border ${
                      done
                        ? 'bg-[#EEF7F3] border-[#1D6B52]/25 text-[#162A2F]'
                        : 'bg-[#FAF8F4] border-[#E7E2D8] text-[#8E9698]'
                    }`}
                  >
                    <CheckCircle2
                      className={`w-4 h-4 shrink-0 ${
                        done ? 'text-[#1D6B52]' : 'text-[#C5BEB0]'
                      }`}
                    />
                    <span className="text-sm font-medium">{step}</span>
                  </motion.div>
                );
              })}
            </div>
          </motion.div>
        )}

        {phase === 'result' && aiResult && (
          <motion.div
            key="result"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-6"
          >
            {/* Duplicate Merge Banner */}
            {duplicateMatch && (
              <div className="bg-[#FDF6EC] border border-[#B46927]/35 rounded-2xl p-6 space-y-4">
                <div className="flex items-start gap-3.5">
                  <div className="p-2.5 rounded-full bg-[#B46927] text-white shrink-0">
                    <CopyCheck className="w-4 h-4" />
                  </div>
                  <div className="flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-serif text-xl font-semibold text-[#162A2F]">
                        Similar issue reported by {duplicateMatch.ticket.reporters.length}{' '}
                        others nearby
                      </h3>
                      <span className="font-mono text-[11px] px-2.5 py-0.5 rounded-full bg-white text-[#9A5B1D] border border-[#B46927]/25">
                        {duplicateMatch.combinedScore}% match · {duplicateMatch.distanceMeters}m
                      </span>
                    </div>
                    <p className="text-sm text-[#596366] mt-1.5 leading-relaxed">
                      Ticket <strong className="font-mono text-[#162A2F]">#{duplicateMatch.ticket.code}</strong>{' '}
                      ({duplicateMatch.ticket.title}) is already assigned to{' '}
                      <strong className="text-[#162A2F]">{duplicateMatch.ticket.assignedOfficerName}</strong>.
                      Merging increases its priority score.
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    onClick={handleMergeReport}
                    className="px-6 py-2.5 rounded-full bg-[#162A2F] hover:bg-[#14535E] text-white text-xs font-medium cursor-pointer transition-colors"
                  >
                    Merge into #{duplicateMatch.ticket.code}
                  </button>
                  <button
                    onClick={handleConfirmNewTicket}
                    className="px-5 py-2.5 rounded-full bg-white hover:bg-[#FAF8F4] text-[#596366] border border-[#D9D2C5] text-xs font-medium cursor-pointer"
                  >
                    Add my report anyway as new
                  </button>
                </div>
              </div>
            )}

            {/* Classification Result Card */}
            <div className="bg-white rounded-2xl border border-[#E7E2D8] p-6 sm:p-7 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-serif text-2xl font-semibold text-[#162A2F]">
                    AI Classification Result
                  </h2>
                  <p className="text-xs text-[#596366]">
                    Edit category if needed before confirming
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <AIBadge />
                  <span className="font-mono text-[11px] px-2.5 py-0.5 rounded-full bg-[#EDF4F5] text-[#14535E] border border-[#14535E]/20">
                    {aiResult.confidence}% confidence
                  </span>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-mono text-[10px] uppercase tracking-wider text-[#7D8587] mb-1.5">
                    Category (Editable)
                  </label>
                  <select
                    value={editedCategory}
                    onChange={(e) => handleCategoryOverride(e.target.value as Category)}
                    className="w-full rounded-xl border border-[#D9D2C5] px-3.5 py-2.5 text-sm font-medium text-[#162A2F] bg-[#FAF8F4]"
                  >
                    {ALL_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center justify-between bg-[#FAF8F4] rounded-xl px-4 py-3 border border-[#E7E2D8]">
                  <div>
                    <div className="font-mono text-[10px] uppercase tracking-wider text-[#7D8587]">
                      Severity
                    </div>
                    <div className="mt-1">
                      <SeverityBadge severity={aiResult.severity} />
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-mono text-[10px] uppercase tracking-wider text-[#7D8587]">
                      Department
                    </div>
                    <div className="text-sm font-semibold text-[#162A2F] mt-0.5">
                      {aiResult.departmentName}
                    </div>
                  </div>
                </div>
              </div>

              <div className="text-xs text-[#596366] bg-[#FAF8F4] rounded-xl px-4 py-3 border border-[#E7E2D8] flex flex-wrap justify-between gap-2">
                <span>
                  <strong className="text-[#162A2F]">Location:</strong> {address}
                </span>
                <span className="font-mono text-[11px]">
                  {lat}, {lng}
                </span>
              </div>

              <div className="border border-[#5C3473]/20 rounded-xl overflow-hidden">
                <button
                  type="button"
                  onClick={() => setShowReasoning((s) => !s)}
                  className="w-full px-4 py-3 bg-[#F6F0F8]/70 flex items-center justify-between text-xs font-medium text-[#5C3473] cursor-pointer"
                >
                  <span className="flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5" />
                    Why did AI decide this?
                  </span>
                  {showReasoning ? (
                    <ChevronUp className="w-4 h-4" />
                  ) : (
                    <ChevronDown className="w-4 h-4" />
                  )}
                </button>
                {showReasoning && (
                  <ul className="p-4 space-y-1.5 bg-white text-xs text-[#596366] list-disc pl-8 leading-relaxed">
                    {aiResult.reasoning.map((r, i) => (
                      <li key={i}>{r}</li>
                    ))}
                  </ul>
                )}
              </div>

              {!duplicateMatch && (
                <div className="flex items-center justify-between gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setPhase('form')}
                    className="px-5 py-2.5 rounded-full border border-[#D9D2C5] text-[#596366] text-xs font-medium hover:bg-[#FAF8F4] cursor-pointer"
                  >
                    ← Edit Report
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmNewTicket}
                    className="px-7 py-3 rounded-full bg-[#162A2F] hover:bg-[#14535E] text-white text-xs font-medium cursor-pointer transition-colors"
                  >
                    Confirm &amp; Create Ticket
                  </button>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      </div>
    </div>
  );
};
