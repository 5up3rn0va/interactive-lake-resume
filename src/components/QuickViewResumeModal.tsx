import React, { useEffect, useState } from 'react';
import { Check, Download, ExternalLink, X } from 'lucide-react';
import {
  EDUCATION_ENTRIES,
  EXPERIENCE_ENTRIES,
  PROJECT_ENTRIES,
  RESUME_PROFILE,
  SKILLS_DATA,
} from '../data/resumeData';

// Local PDF path served from /public/assets/aistudio/
const RESUME_PDF_URL = '/assets/aistudio/Sivakami_Praveen_Resume1_ec47f38f.pdf';
const RESUME_DOWNLOAD_FILENAME = 'Sivakami_Praveen_Resume.pdf';

interface QuickViewResumeModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const QuickViewResumeModal: React.FC<QuickViewResumeModalProps> = ({
  isOpen,
  onClose,
}) => {
  const [downloadState, setDownloadState] = useState<'idle' | 'downloading' | 'done'>('idle');

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const handleDownloadPdf = async () => {
    if (downloadState === 'downloading') return;
    setDownloadState('downloading');

    try {
      const response = await fetch(RESUME_PDF_URL);
      if (!response.ok) throw new Error('Failed to fetch PDF');
      const blob = await response.blob();
      const objectUrl = URL.createObjectURL(blob);

      const link = document.createElement('a');
      link.href = objectUrl;
      link.download = RESUME_DOWNLOAD_FILENAME;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(objectUrl);

      setDownloadState('done');
      window.setTimeout(() => setDownloadState('idle'), 2200);
    } catch {
      // Fallback anchor download if fetch blob fails
      const link = document.createElement('a');
      link.href = RESUME_PDF_URL;
      link.download = RESUME_DOWNLOAD_FILENAME;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setDownloadState('idle');
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-[#061A1E]/72 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-resume-title"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-3xl max-h-[90dvh] flex flex-col rounded-2xl bg-[#FAF9F5] text-[#142628] border border-[#142628]/12 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top utility bar */}
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-[#142628]/10 bg-[#F2F1EA]">
          <span className="text-xs font-medium text-[#4B6668]">
            Traditional Resume View
          </span>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={downloadState === 'downloading'}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[36px] rounded-lg bg-[#1A4B47] hover:bg-[#143C39] disabled:opacity-70 text-[#F7F6F0] text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1A4B47]"
            >
              {downloadState === 'done' ? (
                <Check className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span>
                {downloadState === 'downloading'
                  ? 'Preparing PDF...'
                  : downloadState === 'done'
                    ? 'PDF Downloaded'
                    : 'Download PDF'}
              </span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-[#3D5759] hover:text-[#142628] hover:bg-[#142628]/8 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#1A4B47]"
              aria-label="Close traditional resume"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Resume Sheet */}
        <div className="flex-1 overflow-y-auto lake-scroll px-6 sm:px-10 py-8 space-y-8 text-[15px] leading-relaxed">
          {/* Header */}
          <header className="border-b border-[#142628]/15 pb-5">
            <h1
              id="quick-resume-title"
              className="font-serif text-3xl font-semibold tracking-tight text-[#142628]"
            >
              {RESUME_PROFILE.name}
            </h1>
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm text-[#395456] mt-2">
              <a
                href={`mailto:${RESUME_PROFILE.email}`}
                className="hover:text-[#1A4B47] hover:underline"
              >
                {RESUME_PROFILE.email}
              </a>
              <span aria-hidden="true">·</span>
              <a
                href={`tel:${RESUME_PROFILE.phone.replace(/\s+/g, '')}`}
                className="font-mono tabular-nums hover:text-[#1A4B47] hover:underline"
              >
                {RESUME_PROFILE.phone}
              </a>
              <span aria-hidden="true">·</span>
              <span>{RESUME_PROFILE.location}</span>
              <span aria-hidden="true">·</span>
              <a
                href={RESUME_PROFILE.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-medium text-[#1A4B47] hover:underline"
              >
                <span>GitHub</span>
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
              <span aria-hidden="true">·</span>
              <a
                href={RESUME_PROFILE.linkedinUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-medium text-[#1A4B47] hover:underline"
              >
                <span>LinkedIn</span>
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
            </div>
          </header>

          {/* Education */}
          <section className="space-y-4">
            <h2 className="font-serif text-lg font-semibold text-[#142628] border-b border-[#142628]/12 pb-1.5">
              Education
            </h2>
            <div className="space-y-5">
              {EDUCATION_ENTRIES.map((edu, idx) => (
                <div key={`${edu.institution}-${idx}`}>
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="font-semibold text-[#142628]">{edu.institution}</h3>
                    <span className="text-xs font-mono tabular-nums text-[#4B6668]">
                      {edu.period}
                      {edu.location ? ` · ${edu.location}` : ''}
                    </span>
                  </div>
                  <p className="text-sm text-[#284244] mt-0.5">
                    {edu.degree}
                    {edu.specialisation ? ` — Specialisation: ${edu.specialisation}` : ''}
                    {edu.grade ? ` · Grade: ${edu.grade}` : ''}
                  </p>
                  <p className="text-sm text-[#2E484A] mt-1">
                    <span className="font-medium">Thesis:</span>{' '}
                    {edu.thesisUrl ? (
                      <a
                        href={edu.thesisUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[#1A4B47] hover:underline"
                      >
                        {edu.thesis}
                      </a>
                    ) : (
                      edu.thesis
                    )}
                    {edu.thesisNote ? ` — ${edu.thesisNote}` : ''}
                  </p>
                  {edu.highlights && edu.highlights.length > 0 && (
                    <ul className="mt-1.5 space-y-1 text-sm text-[#395456] list-disc pl-5">
                      {edu.highlights.map((h) => (
                        <li key={h}>{h}</li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
            </div>
          </section>

          {/* Work Experience */}
          <section className="space-y-4">
            <h2 className="font-serif text-lg font-semibold text-[#142628] border-b border-[#142628]/12 pb-1.5">
              Work Experience
            </h2>
            <div className="space-y-5">
              {EXPERIENCE_ENTRIES.map((exp, idx) => (
                <div key={`${exp.company}-${idx}`}>
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="font-semibold text-[#142628]">
                      {exp.company} — <span className="font-normal text-[#2D4749]">{exp.role}</span>
                    </h3>
                    <span className="text-xs font-mono tabular-nums text-[#4B6668]">
                      {exp.period} · {exp.location}
                    </span>
                  </div>
                  {exp.bullets && exp.bullets.length > 0 && (
                    <ul className="mt-1.5 space-y-1.5 text-sm text-[#395456] list-disc pl-5">
                      {exp.bullets.map((b) => (
                        <li key={b}>{b}</li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
            </div>
          </section>

          {/* Projects */}
          <section className="space-y-4">
            <h2 className="font-serif text-lg font-semibold text-[#142628] border-b border-[#142628]/12 pb-1.5">
              Projects
            </h2>
            <div className="space-y-4">
              {PROJECT_ENTRIES.map((proj) => (
                <div key={proj.title}>
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="font-semibold text-[#142628]">
                      {proj.title}
                      {proj.liveUrl && (
                        <a
                          href={proj.liveUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="ml-2 text-xs font-medium text-[#1A4B47] hover:underline inline-flex items-center gap-0.5"
                        >
                          <span>Live Demo</span>
                          <ExternalLink className="w-3 h-3" aria-hidden="true" />
                        </a>
                      )}
                    </h3>
                    <span className="text-xs font-mono tabular-nums text-[#4B6668]">
                      {proj.period}
                    </span>
                  </div>
                  {proj.stack && (
                    <p className="text-xs text-[#4B6668] mt-0.5">{proj.stack}</p>
                  )}
                  <p className="text-sm text-[#395456] mt-1">{proj.description}</p>
                </div>
              ))}
            </div>
          </section>

          {/* Skills & Interests */}
          <section className="space-y-3">
            <h2 className="font-serif text-lg font-semibold text-[#142628] border-b border-[#142628]/12 pb-1.5">
              Skills & Interests
            </h2>
            <div className="space-y-2 text-sm text-[#284244]">
              <p>
                <span className="font-semibold text-[#142628]">Skills:</span>{' '}
                {SKILLS_DATA.technical.join(', ')}
              </p>
              <p>
                <span className="font-semibold text-[#142628]">Languages:</span>{' '}
                {SKILLS_DATA.languages.map((l) => `${l.language} ${l.level}`).join(', ')}
              </p>
              <p>
                <span className="font-semibold text-[#142628]">Interests:</span>{' '}
                {SKILLS_DATA.interests.join(', ')}
              </p>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
