import React from 'react';
import { ArrowUp, Lock } from 'lucide-react';
import { Language } from '../types/index.ts';

interface FooterProps {
  lang: Language;
  onOpenAdmin?: () => void;
}

export const Footer: React.FC<FooterProps> = ({ lang, onOpenAdmin }) => {
  const isEn = lang === 'en';

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="py-8 sm:py-12 border-t border-neutral-200 dark:border-neutral-800 bg-white/92 dark:bg-[#0b0d12]/92 text-xs text-neutral-500">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 sm:gap-6">
        
        {/* Brand & Copyright */}
        <div className="flex flex-wrap items-center justify-center sm:justify-start gap-x-2.5 gap-y-1 text-center sm:text-left">
          <span className="w-2 h-2 rounded-xs bg-blue-600 inline-block shrink-0"></span>
          <span className="font-semibold text-neutral-800 dark:text-neutral-200">
            Isaac Adebayo
          </span>
          <span>·</span>
          <span>© {new Date().getFullYear()}</span>
          <span>·</span>
          <span>{isEn ? 'Jira Expert · Alluvium Engineering' : 'Jira Expert · Інженерна команда Alluvium'}</span>
        </div>

        {/* Links & Back to Top */}
        <div className="flex items-center gap-6">
          <a
            href="https://alluvium.net/"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-neutral-900 dark:hover:text-white transition-colors"
          >
            Alluvium
          </a>
          <a
            href="https://www.linkedin.com/in/isaac-adebayo-66304223a"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-neutral-900 dark:hover:text-white transition-colors"
          >
            LinkedIn
          </a>
          {onOpenAdmin && (
            <button
              onClick={onOpenAdmin}
              type="button"
              className="inline-flex items-center gap-1 hover:text-neutral-900 dark:hover:text-white transition-colors cursor-pointer font-mono"
            >
              <Lock className="w-3 h-3" />
              <span>Admin</span>
            </button>
          )}
          <button
            onClick={scrollToTop}
            type="button"
            className="inline-flex items-center gap-1.5 hover:text-neutral-900 dark:hover:text-white transition-colors cursor-pointer"
          >
            <span>{isEn ? 'Back to top' : 'Догори'}</span>
            <ArrowUp className="w-3.5 h-3.5" />
          </button>
        </div>

      </div>
    </footer>
  );
};
