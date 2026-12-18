import React, { useRef, useState } from 'react';
import { Plus, Copy, Trash2, Upload, Download, ArrowUpRight, Search } from 'lucide-react';
import { GameProfile, Orientation } from '../types/keymap';
import { BACKDROPS } from '../data/presets';

interface ProfilesViewProps {
  profiles: GameProfile[];
  activeProfileId: string;
  onOpenProfile: (id: string) => void;
  onCreateProfile: (profile: GameProfile) => void;
  onDuplicateProfile: (id: string) => void;
  onDeleteProfile: (id: string) => void;
  onExportProfile: (profile: GameProfile) => void;
  onImportProfile: (profile: GameProfile) => void;
}

export function ProfilesView({
  profiles,
  activeProfileId,
  onOpenProfile,
  onCreateProfile,
  onDuplicateProfile,
  onDeleteProfile,
  onExportProfile,
  onImportProfile,
}: ProfilesViewProps) {
  const [query, setQuery] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [name, setName] = useState('');
  const [pkg, setPkg] = useState('');
  const [genre, setGenre] = useState('Action');
  const [orientation, setOrientation] = useState<Orientation>('landscape');
  const [importError, setImportError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const filtered = profiles.filter((p) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      p.name.toLowerCase().includes(q) ||
      p.packageName.toLowerCase().includes(q) ||
      p.genre.toLowerCase().includes(q)
    );
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const cleanPkg =
      pkg.trim() ||
      `com.game.${name
        .toLowerCase()
        .replace(/[^a-z0-9]/g, '')
        .slice(0, 18)}`;

    const created: GameProfile = {
      id: `prof_${Date.now().toString(36)}`,
      name: name.trim(),
      packageName: cleanPkg,
      genre: genre.trim() || 'Game',
      preferredOrientation: orientation,
      backdropLandscape: BACKDROPS.shooter,
      backdropPortrait: BACKDROPS.portrait,
      updatedAt: Date.now(),
      layouts: {
        landscape: [],
        portrait: [],
      },
    };
    onCreateProfile(created);
    setName('');
    setPkg('');
    setIsCreating(false);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportError(null);
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as GameProfile;
        if (!parsed.name || !parsed.layouts) {
          throw new Error('Invalid profile JSON structure');
        }
        onImportProfile({
          ...parsed,
          id: `prof_${Date.now().toString(36)}`,
          updatedAt: Date.now(),
        });
      } catch {
        setImportError('Could not import file. Select a valid KeyPulse JSON profile.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="max-w-6xl mx-auto px-5 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#262c36] pb-5">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-[#edf0f5]">
            Game Profiles
          </h1>
          <p className="mt-1 text-sm text-[#98a2b3]">
            Save independent portrait and landscape mappings for each Android game package.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={handleFileChange}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-[#1b1f26] hover:bg-[#242a34] border border-[#262c36] text-xs font-medium text-[#edf0f5] transition-colors whitespace-nowrap"
          >
            <Upload className="w-3.5 h-3.5" />
            Import JSON
          </button>
          <button
            type="button"
            onClick={() => setIsCreating((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-amber-500 hover:bg-amber-400 text-[#0c0e11] text-xs font-semibold transition-colors whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            New Profile
          </button>
        </div>
      </div>

      {importError && (
        <div className="px-4 py-2.5 rounded-md bg-rose-500/10 border border-rose-500/35 text-xs text-rose-300">
          {importError}
        </div>
      )}

      {isCreating && (
        <form
          onSubmit={handleSubmit}
          className="p-5 rounded-xl bg-[#14171c] border border-[#262c36] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 items-end"
        >
          <label className="space-y-1.5 lg:col-span-2">
            <span className="text-xs font-medium text-[#98a2b3]">Game Title</span>
            <input
              type="text"
              required
              placeholder="e.g. Call of Duty Mobile"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2 rounded-md bg-[#0c0e11] border border-[#262c36] text-sm text-[#edf0f5] focus:outline-none focus:border-amber-500"
            />
          </label>
          <label className="space-y-1.5">
            <span className="text-xs font-medium text-[#98a2b3]">Android Package</span>
            <input
              type="text"
              placeholder="com.activision.codm"
              value={pkg}
              onChange={(e) => setPkg(e.target.value)}
              className="w-full px-3 py-2 rounded-md bg-[#0c0e11] border border-[#262c36] font-mono text-xs text-[#edf0f5] focus:outline-none focus:border-amber-500"
            />
          </label>
          <label className="space-y-1.5">
            <span className="text-xs font-medium text-[#98a2b3]">Default Orientation</span>
            <select
              value={orientation}
              onChange={(e) => setOrientation(e.target.value as Orientation)}
              className="w-full px-3 py-2 rounded-md bg-[#0c0e11] border border-[#262c36] text-sm text-[#edf0f5] focus:outline-none focus:border-amber-500"
            >
              <option value="landscape">Landscape</option>
              <option value="portrait">Portrait</option>
            </select>
          </label>
          <div className="flex items-center gap-2">
            <button
              type="submit"
              className="flex-1 py-2 px-3 rounded-md bg-amber-500 hover:bg-amber-400 text-[#0c0e11] text-xs font-semibold transition-colors"
            >
              Create
            </button>
            <button
              type="button"
              onClick={() => setIsCreating(false)}
              className="py-2 px-3 rounded-md bg-[#1b1f26] border border-[#262c36] text-xs text-[#98a2b3] hover:text-[#edf0f5]"
            >
              Cancel
            </button>
          </div>
          <label className="space-y-1.5 sm:col-span-2 lg:col-span-2">
            <span className="text-xs font-medium text-[#98a2b3]">Genre</span>
            <input
              type="text"
              value={genre}
              onChange={(e) => setGenre(e.target.value)}
              placeholder="FPS, MOBA, RPG"
              className="w-full px-3 py-2 rounded-md bg-[#0c0e11] border border-[#262c36] text-sm text-[#edf0f5] focus:outline-none focus:border-amber-500"
            />
          </label>
        </form>
      )}

      {/* Search bar */}
      <div className="relative max-w-sm">
        <Search className="w-4 h-4 text-[#6b7688] absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search profiles or package name..."
          className="w-full pl-9 pr-3 py-2 rounded-md bg-[#14171c] border border-[#262c36] text-sm text-[#edf0f5] placeholder:text-[#6b7688] focus:outline-none focus:border-amber-500"
        />
      </div>

      {/* Profiles Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filtered.map((profile) => {
          const isCurrent = profile.id === activeProfileId;
          const previewSrc =
            profile.preferredOrientation === 'portrait'
              ? profile.backdropPortrait
              : profile.backdropLandscape;
          return (
            <article
              key={profile.id}
              className={`rounded-xl bg-[#14171c] border overflow-hidden flex flex-col transition-colors ${
                isCurrent ? 'border-amber-500/70' : 'border-[#262c36] hover:border-[#37404f]'
              }`}
            >
              <div className="relative h-36 bg-[#0c0e11] overflow-hidden">
                <img
                  src={previewSrc}
                  alt={`${profile.name} backdrop`}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover opacity-85"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#14171c] via-[#14171c]/20 to-transparent" />
              </div>

              <div className="p-4 flex-1 flex flex-col gap-3">
                <div>
                  <h2 className="font-display text-base font-semibold text-[#edf0f5] truncate">
                    {profile.name}
                  </h2>
                  <div className="mt-0.5 text-xs text-[#98a2b3] flex items-center gap-2 flex-wrap">
                    <span>{profile.genre}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono text-[#6b7688] truncate">{profile.packageName}</span>
                  </div>
                </div>

                <div className="text-xs text-[#98a2b3] font-mono tabular-nums flex items-center gap-2 border-t border-[#262c36] pt-3">
                  <span>Land: {profile.layouts.landscape.length} keys</span>
                  <span aria-hidden="true">·</span>
                  <span>Port: {profile.layouts.portrait.length} keys</span>
                  <span aria-hidden="true">·</span>
                  <span className="capitalize text-[#c7cfdb]">{profile.preferredOrientation}</span>
                </div>

                <div className="mt-auto pt-2 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onOpenProfile(profile.id)}
                    className={`flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-md text-xs font-semibold transition-colors ${
                      isCurrent
                        ? 'bg-amber-500 text-[#0c0e11] hover:bg-amber-400'
                        : 'bg-[#1b1f26] text-[#edf0f5] hover:bg-[#242a34] border border-[#262c36]'
                    }`}
                  >
                    {isCurrent ? 'Active in Mapper' : 'Load Profile'}
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    title="Export JSON"
                    onClick={() => onExportProfile(profile)}
                    className="p-2 rounded-md bg-[#1b1f26] hover:bg-[#242a34] border border-[#262c36] text-[#c7cfdb]"
                  >
                    <Download className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    title="Duplicate profile"
                    onClick={() => onDuplicateProfile(profile.id)}
                    className="p-2 rounded-md bg-[#1b1f26] hover:bg-[#242a34] border border-[#262c36] text-[#c7cfdb]"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                  {profiles.length > 1 && (
                    <button
                      type="button"
                      title="Delete profile"
                      onClick={() => onDeleteProfile(profile.id)}
                      className="p-2 rounded-md bg-[#1b1f26] hover:bg-rose-500/20 border border-[#262c36] hover:border-rose-500/40 text-[#98a2b3] hover:text-rose-300"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
