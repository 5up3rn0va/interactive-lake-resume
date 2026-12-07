import React from 'react';
import {
  ArrowRight,
  Compass,
  ExternalLink,
  Mail,
  MapPin,
  Phone,
  X,
} from 'lucide-react';
import {
  EDUCATION_ENTRIES,
  EXPERIENCE_ENTRIES,
  LandmarkId,
  PROJECT_ENTRIES,
  RESUME_PROFILE,
  SKILLS_DATA,
} from '../data/resumeData';
import { LANDMARKS } from '../game/worldConfig';

interface LandmarkCardProps {
  landmarkId: LandmarkId;
  onClose: () => void;
  onNavigateNext: (nextId: LandmarkId) => void;
}

const ORDERED_IDS: LandmarkId[] = [
  'about',
  'education',
  'experience',
  'projects',
  'skills',
  'contact',
];

export const LandmarkCard: React.FC<LandmarkCardProps> = ({
  landmarkId,
  onClose,
  onNavigateNext,
}) => {
  const landmark = LANDMARKS.find((l) => l.id === landmarkId);
  if (!landmark) return null;

  const currentIndex = ORDERED_IDS.indexOf(landmarkId);
  const nextId = ORDERED_IDS[(currentIndex + 1) % ORDERED_IDS.length];
  const nextLandmark = LANDMARKS.find((l) => l.id === nextId);

  return (
    <aside
      aria-label={`${landmark.title} resume section`}
      className="fixed z-30 bottom-0 left-0 right-0 md:bottom-5 md:top-20 md:left-auto md:right-5 md:w-[460px] max-h-[70dvh] md:max-h-none flex flex-col rounded-t-2xl md:rounded-2xl bg-[#F9F6F0] text-[#132429] border border-[#DDD5C4] shadow-[0_24px_64px_rgba(4,14,18,0.48)] overflow-hidden transition-transform duration-200"
    >
      {/* Card Header */}
      <div className="flex items-start justify-between gap-4 px-6 pt-5 pb-4 border-b border-[#132429]/12 bg-[#F4EFE4]">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-xs text-[#445E62] font-semibold mb-1">
            <span>{landmark.landmarkName}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              0{currentIndex + 1} / 0{ORDERED_IDS.length}
            </span>
          </div>
          <h2 className="font-serif text-[26px] font-semibold tracking-tight text-[#132429] leading-tight">
            {landmark.title}
          </h2>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="shrink-0 inline-flex items-center justify-center w-10 h-10 rounded-xl text-[#314A4E] hover:text-[#132429] hover:bg-[#132429]/10 transition-colors focus-visible:outline-2 focus-visible:outline-[#1A4B47] cursor-pointer"
          aria-label="Close section card"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Scrollable Content */}
      <div className="flex-1 overflow-y-auto lake-scroll px-6 py-6 space-y-6 text-[15px] leading-[1.65] text-[#21383D]">
        {landmarkId === 'about' && <AboutSection />}
        {landmarkId === 'education' && <EducationSection />}
        {landmarkId === 'experience' && <ExperienceSection />}
        {landmarkId === 'projects' && <ProjectsSection />}
        {landmarkId === 'skills' && <SkillsSection />}
        {landmarkId === 'contact' && <ContactSection />}
      </div>

      {/* Card Footer Navigation */}
      {nextLandmark && (
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-t border-[#132429]/12 bg-[#F2EDE1]">
          <span className="text-xs font-medium text-[#445E62] truncate">
            Next: {nextLandmark.landmarkName}
          </span>
          <button
            type="button"
            onClick={() => onNavigateNext(nextLandmark.id)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#143D39] hover:bg-[#0E2F2C] text-[#FAF8F2] text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#143D39]"
          >
            <Compass className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Sail to {nextLandmark.title}</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      )}
    </aside>
  );
};

const AboutSection: React.FC = () => (
  <div className="space-y-5">
    <p className="text-[#23383A] leading-relaxed">{RESUME_PROFILE.summary}</p>

    <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-[#4B6668] pt-3 border-t border-[#142628]/10">
      <span className="inline-flex items-center gap-1">
        <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
        {RESUME_PROFILE.location}
      </span>
      <span aria-hidden="true">·</span>
      <a
        href={RESUME_PROFILE.githubUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1 font-medium text-[#1A4B47] hover:underline"
      >
        <span>{RESUME_PROFILE.githubHandle}</span>
        <ExternalLink className="w-3 h-3" aria-hidden="true" />
      </a>
    </div>
  </div>
);

const EducationSection: React.FC = () => (
  <div className="space-y-6">
    {EDUCATION_ENTRIES.map((edu, index) => (
      <article
        key={`${edu.institution}-${index}`}
        className={index > 0 ? 'pt-5 border-t border-[#142628]/10' : ''}
      >
        <div className="flex items-baseline justify-between gap-3">
          <h3 className="font-serif text-lg font-semibold text-[#142628]">
            {edu.institution}
          </h3>
          <span className="text-xs font-mono tabular-nums text-[#4B6668] shrink-0">
            {edu.period}
          </span>
        </div>

        <p className="text-sm font-medium text-[#213B3D] mt-0.5">{edu.degree}</p>

        {edu.specialisation && (
          <p className="text-xs text-[#4B6668] mt-0.5">
            Specialisation: {edu.specialisation}
          </p>
        )}
        {edu.subtitle && (
          <p className="text-xs text-[#4B6668] mt-0.5">{edu.subtitle}</p>
        )}

        {(edu.location || edu.grade) && (
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#4B6668] mt-1.5">
            {edu.location && <span>{edu.location}</span>}
            {edu.location && edu.grade && <span aria-hidden="true">·</span>}
            {edu.grade && (
              <span className="font-mono tabular-nums">Grade: {edu.grade}</span>
            )}
          </div>
        )}

        <p className="text-sm text-[#2A4547] mt-2.5">
          <span className="font-semibold">Thesis:</span>{' '}
          {edu.thesisUrl ? (
            <a
              href={edu.thesisUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#1A4B47] font-medium hover:underline inline-flex items-center gap-1"
            >
              <span>{edu.thesis}</span>
              <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            </a>
          ) : (
            edu.thesis
          )}
          {edu.thesisNote && (
            <span className="text-xs text-[#4B6668]"> — {edu.thesisNote}</span>
          )}
        </p>

        {edu.highlights && edu.highlights.length > 0 && (
          <ul className="mt-2.5 space-y-1.5 text-sm text-[#3A5355] list-disc pl-4">
            {edu.highlights.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        )}
      </article>
    ))}
  </div>
);

const ExperienceSection: React.FC = () => (
  <div className="space-y-6">
    {EXPERIENCE_ENTRIES.map((exp, index) => (
      <article
        key={`${exp.company}-${index}`}
        className={index > 0 ? 'pt-5 border-t border-[#142628]/10' : ''}
      >
        <div className="flex items-baseline justify-between gap-3">
          <h3 className="font-serif text-lg font-semibold text-[#142628]">
            {exp.company}
          </h3>
          <span className="text-xs font-mono tabular-nums text-[#4B6668] shrink-0">
            {exp.period}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-x-2 text-xs text-[#4B6668] mt-0.5">
          <span className="font-semibold text-[#1F4A46]">{exp.role}</span>
          <span aria-hidden="true">·</span>
          <span>{exp.location}</span>
        </div>

        {exp.bullets && exp.bullets.length > 0 && (
          <ul className="mt-3 space-y-2 text-sm text-[#2E484A] list-disc pl-4">
            {exp.bullets.map((bullet) => (
              <li key={bullet}>{bullet}</li>
            ))}
          </ul>
        )}
      </article>
    ))}
  </div>
);

const ProjectsSection: React.FC = () => (
  <div className="space-y-5">
    {PROJECT_ENTRIES.map((proj, index) => (
      <article
        key={proj.title}
        className={index > 0 ? 'pt-4 border-t border-[#142628]/10' : ''}
      >
        <div className="flex items-baseline justify-between gap-3">
          <h3 className="font-serif text-base font-semibold text-[#142628]">
            {proj.title}
          </h3>
          <span className="text-xs font-mono tabular-nums text-[#4B6668] shrink-0">
            {proj.period}
          </span>
        </div>

        {(proj.stack || proj.liveUrl) && (
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#4B6668] mt-1">
            {proj.stack && <span>{proj.stack}</span>}
            {proj.stack && proj.liveUrl && <span aria-hidden="true">·</span>}
            {proj.liveUrl && (
              <a
                href={proj.liveUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-medium text-[#1A4B47] hover:underline"
              >
                <span>Live Demo</span>
                <ExternalLink className="w-3 h-3" aria-hidden="true" />
              </a>
            )}
          </div>
        )}

        <p className="text-sm text-[#304A4C] mt-2">{proj.description}</p>
      </article>
    ))}
  </div>
);

const SkillsSection: React.FC = () => (
  <div className="space-y-6">
    <div>
      <h3 className="font-serif text-base font-semibold text-[#142628] mb-2">
        Skills
      </h3>
      <p className="text-sm text-[#284244] leading-relaxed">
        {SKILLS_DATA.technical.join(', ')}
      </p>
    </div>

    <div className="pt-4 border-t border-[#142628]/10">
      <h3 className="font-serif text-base font-semibold text-[#142628] mb-3">
        Languages
      </h3>
      <div className="grid grid-cols-2 gap-x-4 gap-y-2.5">
        {SKILLS_DATA.languages.map((lang) => (
          <div key={lang.language} className="flex items-baseline justify-between text-sm">
            <span className="font-medium text-[#142628]">{lang.language}</span>
            <span className="font-mono tabular-nums text-xs text-[#4B6668]">
              {lang.level}
            </span>
          </div>
        ))}
      </div>
    </div>

    <div className="pt-4 border-t border-[#142628]/10">
      <h3 className="font-serif text-base font-semibold text-[#142628] mb-2">
        Interests
      </h3>
      <p className="text-sm text-[#284244] leading-relaxed">
        {SKILLS_DATA.interests.join(' · ')}
      </p>
    </div>
  </div>
);

const ContactSection: React.FC = () => (
  <div className="space-y-5">
    <p className="text-sm text-[#2A4446]">
      Thank you for sailing across the lake. Feel free to reach out for software
      engineering, or cybersecurity opportunities.
    </p>

    <div className="space-y-3 pt-2 border-t border-[#142628]/10">
      <a
        href={`mailto:${RESUME_PROFILE.email}`}
        className="flex items-center justify-between gap-3 p-3 rounded-xl bg-white/65 hover:bg-white/95 border border-[#142628]/10 transition-colors"
      >
        <div className="flex items-center gap-3 min-w-0">
          <Mail className="w-4 h-4 text-[#1A4B47] shrink-0" aria-hidden="true" />
          <div className="min-w-0">
            <div className="text-xs text-[#4B6668]">Email</div>
            <div className="text-sm font-medium text-[#142628] truncate">
              {RESUME_PROFILE.email}
            </div>
          </div>
        </div>
        <ExternalLink className="w-4 h-4 text-[#4B6668] shrink-0" aria-hidden="true" />
      </a>

      <a
        href={`tel:${RESUME_PROFILE.phone.replace(/\s+/g, '')}`}
        className="flex items-center justify-between gap-3 p-3 rounded-xl bg-white/65 hover:bg-white/95 border border-[#142628]/10 transition-colors"
      >
        <div className="flex items-center gap-3 min-w-0">
          <Phone className="w-4 h-4 text-[#1A4B47] shrink-0" aria-hidden="true" />
          <div className="min-w-0">
            <div className="text-xs text-[#4B6668]">Phone</div>
            <div className="text-sm font-medium font-mono tabular-nums text-[#142628]">
              {RESUME_PROFILE.phone}
            </div>
          </div>
        </div>
      </a>

      <a
        href={RESUME_PROFILE.githubUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="flex items-center justify-between gap-3 p-3 rounded-xl bg-white/65 hover:bg-white/95 border border-[#142628]/10 transition-colors"
      >
        <div className="min-w-0">
          <div className="text-xs text-[#4B6668]">GitHub</div>
          <div className="text-sm font-medium text-[#142628]">
            {RESUME_PROFILE.githubHandle}
          </div>
        </div>
        <ExternalLink className="w-4 h-4 text-[#4B6668] shrink-0" aria-hidden="true" />
      </a>

      <a
        href={RESUME_PROFILE.linkedinUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="flex items-center justify-between gap-3 p-3 rounded-xl bg-white/65 hover:bg-white/95 border border-[#142628]/10 transition-colors"
      >
        <div className="min-w-0">
          <div className="text-xs text-[#4B6668]">LinkedIn</div>
          <div className="text-sm font-medium text-[#142628] truncate">
            {RESUME_PROFILE.linkedinHandle}
          </div>
        </div>
        <ExternalLink className="w-4 h-4 text-[#4B6668] shrink-0" aria-hidden="true" />
      </a>
    </div>
  </div>
);
