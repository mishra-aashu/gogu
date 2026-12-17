import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Check, ChevronDown, Globe2, MapPin, Orbit, Search, UserPen, X } from 'lucide-react';
import { CountryFlag } from './CountryFlag';
import {
  COUNTRIES,
  detectDefaultCountryCode,
  type CountryOption,
} from '../data/countries';
import type { GenderOption, ProfileRow } from '../types/matchmaking';

const GENDER_CHOICES: {
  value: GenderOption;
  label: string;
  renderIcon: () => React.JSX.Element;
}[] = [
  {
    value: 'male',
    label: 'Male',
    renderIcon: () => (
      <svg viewBox="0 0 16 16" fill="none" className="h-3.5 w-3.5">
        <circle cx="6.5" cy="9.5" r="3.8" stroke="currentColor" strokeWidth="1.6" />
        <path d="M9.4 6.6L13.2 2.8M10.2 2.8H13.2V5.8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    value: 'female',
    label: 'Female',
    renderIcon: () => (
      <svg viewBox="0 0 16 16" fill="none" className="h-3.5 w-3.5">
        <circle cx="8" cy="5.8" r="3.6" stroke="currentColor" strokeWidth="1.6" />
        <path d="M8 9.4V14M5.8 11.8H10.2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    value: 'non_binary',
    label: 'Non-binary',
    renderIcon: () => (
      <svg viewBox="0 0 16 16" fill="none" className="h-3.5 w-3.5">
        <circle cx="8" cy="9.8" r="3.3" stroke="currentColor" strokeWidth="1.6" />
        <path d="M8 6.5V2.2M5.7 4.2L10.3 2.5M10.3 4.2L5.7 2.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    value: 'prefer_not_to_say',
    label: 'Hide',
    renderIcon: () => (
      <svg viewBox="0 0 16 16" fill="none" className="h-3.5 w-3.5">
        <circle cx="8" cy="8" r="5.5" stroke="currentColor" strokeWidth="1.5" />
        <path d="M4.2 11.8L11.8 4.2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    ),
  },
];

interface OnboardingModalProps {
  open: boolean;
  existingProfile: ProfileRow | null;
  canDismiss: boolean;
  onClose: () => void;
  onSave: (
    displayName: string,
    countryCode: string,
    countryName: string,
    gender: GenderOption
  ) => Promise<string | null>;
}

export function OnboardingModal({
  open,
  existingProfile,
  canDismiss,
  onClose,
  onSave,
}: OnboardingModalProps) {
  const [name, setName] = useState('');
  const [selectedCode, setSelectedCode] = useState(() =>
    detectDefaultCountryCode()
  );
  const [gender, setGender] = useState<GenderOption | null>(null);
  const [countryQuery, setCountryQuery] = useState('');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const nameInputRef = useRef<HTMLInputElement | null>(null);
  const dropdownRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    setName(existingProfile?.display_name ?? '');
    setSelectedCode(
      existingProfile?.country_code ?? detectDefaultCountryCode()
    );
    setGender(existingProfile?.gender ?? null);
    setCountryQuery('');
    setDropdownOpen(false);
    setError(null);

    const timer = window.setTimeout(() => {
      nameInputRef.current?.focus();
    }, 50);
    return () => window.clearTimeout(timer);
  }, [existingProfile, open]);

  useEffect(() => {
    if (!dropdownOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node)
      ) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [dropdownOpen]);

  const selectedCountry: CountryOption = useMemo(() => {
    return (
      COUNTRIES.find((c) => c.code === selectedCode) ??
      COUNTRIES.find((c) => c.code === 'IN') ??
      COUNTRIES[0]
    );
  }, [selectedCode]);

  const filteredCountries = useMemo(() => {
    const q = countryQuery.trim().toLowerCase();
    if (!q) return COUNTRIES;
    return COUNTRIES.filter(
      (c) =>
        c.name.toLowerCase().includes(q) || c.code.toLowerCase().includes(q)
    );
  }, [countryQuery]);

  if (!open) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const cleaned = name.trim().replace(/\s+/g, ' ');
    if (cleaned.length < 2 || cleaned.length > 32) {
      setError('Please enter a name between 2 and 32 characters.');
      return;
    }
    if (!gender) {
      setError('Please choose your gender.');
      return;
    }

    setSubmitting(true);
    setError(null);
    const errMsg = await onSave(
      cleaned,
      selectedCountry.code,
      selectedCountry.name,
      gender
    );
    setSubmitting(false);

    if (errMsg) {
      setError(errMsg);
      return;
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/70 p-4 backdrop-blur-md">
      <div className="relative my-auto w-full max-w-md overflow-visible rounded-3xl border border-slate-900/10 bg-white/95 p-6 shadow-2xl shadow-cyan-950/25 backdrop-blur-2xl dark:border-white/15 dark:bg-slate-900/95 dark:shadow-black/70">
        {/* Top Gradient Strip */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-6 overflow-hidden rounded-t-3xl">
          <div className="bg-prism-gradient h-1.5 w-full" />
        </div>

        {canDismiss && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close profile dialog"
            className="absolute top-4 right-4 inline-flex h-8 w-8 items-center justify-center rounded-full border border-slate-900/10 bg-slate-100/80 text-slate-600 transition hover:bg-slate-200 dark:border-white/10 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        )}

        <div className="mb-5 flex items-center gap-3">
          <div className="bg-prism-gradient flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-white shadow-lg shadow-cyan-500/20">
            <Orbit className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-display text-xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              {existingProfile ? 'Update your profile' : 'Welcome to gogu'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {existingProfile
                ? 'Shown to your match during live calls.'
                : 'Quick setup — strangers will see your name and country when matched.'}
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Name Input */}
          <div>
            <label
              htmlFor="profile-display-name"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300"
            >
              Your Name
            </label>
            <div className="flex items-center gap-2 rounded-2xl border border-slate-900/12 bg-slate-100/75 px-3.5 py-2.5 focus-within:border-cyan-500/60 dark:border-white/10 dark:bg-slate-950/70">
              <UserPen className="h-4 w-4 shrink-0 text-slate-400" />
              <input
                ref={nameInputRef}
                id="profile-display-name"
                type="text"
                maxLength={32}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Aashutosh"
                className="w-full bg-transparent text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none dark:text-white"
              />
            </div>
          </div>

          {/* Gender Picker */}
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
              Your Gender
            </label>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {GENDER_CHOICES.map((option) => {
                const active = gender === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => setGender(option.value)}
                    className={`flex items-center justify-center gap-1.5 rounded-xl border px-2.5 py-2 text-xs font-semibold transition active:scale-95 ${
                      active
                        ? 'border-cyan-500/60 bg-cyan-500/15 text-cyan-700 ring-1 ring-cyan-500/30 dark:text-cyan-200'
                        : 'border-slate-900/10 bg-slate-100/75 text-slate-700 hover:bg-slate-200/70 dark:border-white/10 dark:bg-slate-950/70 dark:text-slate-300 dark:hover:bg-slate-800'
                    }`}
                  >
                    {option.renderIcon()}
                    <span>{option.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Searchable Country Picker */}
          <div ref={dropdownRef} className="relative">
            <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
              <MapPin className="h-3.5 w-3.5 text-cyan-500" />
              <span>Your Country</span>
            </label>
            <button
              type="button"
              onClick={() => setDropdownOpen((o) => !o)}
              className="flex w-full items-center justify-between rounded-2xl border border-slate-900/12 bg-slate-100/75 px-3.5 py-2.5 text-left text-sm font-medium text-slate-900 transition hover:border-cyan-500/40 dark:border-white/10 dark:bg-slate-950/70 dark:text-white"
            >
              <span className="flex items-center gap-2.5">
                <CountryFlag code={selectedCountry.code} />
                <span>{selectedCountry.name}</span>
                <span className="font-mono-tech rounded bg-slate-900/8 px-1.5 py-0.5 text-[10px] font-semibold text-slate-500 dark:bg-white/10 dark:text-slate-300">
                  {selectedCountry.code}
                </span>
              </span>
              <ChevronDown
                className={`h-4 w-4 text-slate-400 transition-transform ${
                  dropdownOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {dropdownOpen && (
              <div className="absolute right-0 left-0 z-50 mt-2 overflow-hidden rounded-2xl border border-slate-900/15 bg-white shadow-2xl shadow-slate-950/20 ring-1 ring-black/5 dark:border-white/15 dark:bg-[#0d1322] dark:shadow-black/80 dark:ring-white/10">
                <div className="flex items-center gap-2 border-b border-slate-900/8 px-3 py-2.5 dark:border-white/10">
                  <Search className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                  <input
                    type="text"
                    autoFocus
                    value={countryQuery}
                    onChange={(e) => setCountryQuery(e.target.value)}
                    placeholder="Search country (India, US, Japan...)"
                    className="w-full bg-transparent text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none dark:text-white"
                  />
                </div>
                <div className="custom-scroll max-h-56 overflow-y-auto p-1.5">
                  {filteredCountries.length === 0 ? (
                    <div className="flex items-center justify-center gap-1.5 py-4 text-xs text-slate-500">
                      <Globe2 className="h-3.5 w-3.5" /> No country found
                    </div>
                  ) : (
                    filteredCountries.map((country) => {
                      const active = country.code === selectedCountry.code;
                      return (
                        <button
                          key={country.code}
                          type="button"
                          onClick={() => {
                            setSelectedCode(country.code);
                            setDropdownOpen(false);
                            setCountryQuery('');
                          }}
                          className={`flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-left text-xs font-medium transition ${
                            active
                              ? 'bg-cyan-500/15 text-cyan-700 dark:text-cyan-200'
                              : 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800'
                          }`}
                        >
                          <span className="flex items-center gap-2.5">
                            <CountryFlag code={country.code} />
                            <span>{country.name}</span>
                          </span>
                          <span className="flex items-center gap-1.5">
                            <span className="font-mono-tech text-[10px] text-slate-400">
                              {country.code}
                            </span>
                            {active && <Check className="h-3.5 w-3.5" />}
                          </span>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            )}
          </div>

          {error && (
            <p className="rounded-xl border border-rose-500/25 bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-700 dark:text-rose-200">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="bg-prism-gradient bg-prism-gradient-hover w-full rounded-2xl py-3 text-sm font-bold text-white shadow-lg shadow-cyan-500/25 transition active:scale-[0.99] disabled:opacity-55"
          >
            {submitting
              ? 'Saving...'
              : existingProfile
                ? 'Save Changes'
                : 'Save & Continue'}
          </button>
        </form>
      </div>
    </div>
  );
}
