import { useMemo, useState } from 'react';
import JSZip from 'jszip';
import { Check, Copy, Download, FileCode2, FolderArchive } from 'lucide-react';
import { GameProfile } from '../types/keymap';

interface AndroidCodeViewProps {
  activeProfile: GameProfile;
}

interface ProjectFile {
  path: string;
  filename: string;
  content: string;
}

// Import every real Android Studio project file from /android/ as raw text
const RAW_ANDROID_FILES = import.meta.glob('/android/**/*', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

export function AndroidCodeView({ activeProfile }: AndroidCodeViewProps) {
  const files = useMemo<ProjectFile[]>(() => {
    const realFiles: ProjectFile[] = Object.entries(RAW_ANDROID_FILES)
      .map(([fullPath, content]) => {
        const cleanPath = fullPath.replace(/^\/android\//, '');
        const parts = cleanPath.split('/');
        return {
          path: `android/${cleanPath}`,
          filename: parts[parts.length - 1],
          content,
        };
      })
      .sort((a, b) => a.path.localeCompare(b.path));

    // Also include the currently active profile JSON export for easy import
    const profileJsonName = `${activeProfile.name.toLowerCase().replace(/[^a-z0-9]+/g, '_')}_profile.json`;
    realFiles.push({
      path: `android/sample_profiles/${profileJsonName}`,
      filename: profileJsonName,
      content: JSON.stringify(activeProfile, null, 2),
    });

    return realFiles;
  }, [activeProfile]);

  const [selectedPath, setSelectedPath] = useState<string>(
    () =>
      files.find((f) => f.filename === 'OverlayBarService.kt')?.path ??
      files[0]?.path ??
      ''
  );
  const [copiedPath, setCopiedPath] = useState<string | null>(null);
  const [isZipping, setIsZipping] = useState(false);

  const selectedFile = files.find((f) => f.path === selectedPath) ?? files[0];

  const handleCopy = async () => {
    if (!selectedFile) return;
    await navigator.clipboard.writeText(selectedFile.content);
    setCopiedPath(selectedFile.path);
    window.setTimeout(() => setCopiedPath(null), 1600);
  };

  const handleDownloadFile = () => {
    if (!selectedFile) return;
    const blob = new Blob([selectedFile.content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = selectedFile.filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadZip = async () => {
    setIsZipping(true);
    try {
      const zip = new JSZip();
      files.forEach((file) => {
        const relative = file.path.replace(/^android\//, '');
        zip.file(`KeyPulse-Android/${relative}`, file.content);
      });
      const blob = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'KeyPulse-Android-Project.zip';
      a.click();
      URL.revokeObjectURL(url);
    } finally {
      setIsZipping(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-5 lg:px-8 py-8 space-y-6">
      <div className="border-b border-[#262c36] pb-5 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-[#edf0f5]">
            Android Studio Project (Kotlin, No Root)
          </h1>
          <p className="mt-1 text-sm text-[#98a2b3] max-w-2xl">
            Complete buildable Android app project with Gradle configs, Manifest, XML layouts,
            swipe-from-left overlay service, Edit Mode drag/resize canvas, and AccessibilityService
            input mapping. Open the extracted folder in Android Studio to build your APK.
          </p>
        </div>

        <button
          type="button"
          onClick={handleDownloadZip}
          disabled={isZipping}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md bg-amber-500 hover:bg-amber-400 text-[#0c0e11] text-xs font-semibold transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
        >
          <FolderArchive className="w-4 h-4" />
          {isZipping ? 'Packaging...' : 'Download Android Project (.zip)'}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-4 space-y-1 max-h-[620px] overflow-y-auto pr-1">
          {files.map((file) => {
            const active = file.path === selectedFile?.path;
            return (
              <button
                key={file.path}
                type="button"
                onClick={() => setSelectedPath(file.path)}
                className={`w-full text-left px-3 py-2.5 rounded-lg border transition-colors ${
                  active
                    ? 'bg-[#1b1f26] border-amber-500/60 text-[#edf0f5]'
                    : 'bg-[#14171c] border-[#262c36] text-[#c7cfdb] hover:border-[#37404f]'
                }`}
              >
                <div className="flex items-center gap-2 text-xs font-mono font-medium truncate">
                  <FileCode2
                    className={`w-3.5 h-3.5 shrink-0 ${active ? 'text-amber-400' : 'text-[#6b7688]'}`}
                  />
                  <span className="truncate">{file.filename}</span>
                </div>
                <p className="mt-0.5 text-[11px] font-mono text-[#6b7688] truncate">{file.path}</p>
              </button>
            );
          })}
        </div>

        {selectedFile && (
          <div className="lg:col-span-8 rounded-xl bg-[#111419] border border-[#262c36] overflow-hidden flex flex-col">
            <div className="px-4 py-3 border-b border-[#262c36] flex items-center justify-between gap-3 bg-[#14171c]">
              <span className="font-mono text-xs text-[#98a2b3] truncate">{selectedFile.path}</span>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#1b1f26] hover:bg-[#242a34] border border-[#262c36] text-xs font-medium text-[#edf0f5] transition-colors"
                >
                  {copiedPath === selectedFile.path ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-teal-400" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      Copy
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleDownloadFile}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#1b1f26] hover:bg-[#242a34] border border-[#262c36] text-xs font-medium text-[#edf0f5] transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  File
                </button>
              </div>
            </div>

            <pre className="p-4 text-xs font-mono leading-relaxed text-[#d7dee9] overflow-x-auto max-h-[600px] overflow-y-auto">
              <code>{selectedFile.content}</code>
            </pre>
          </div>
        )}
      </div>
    </div>
  );
}
