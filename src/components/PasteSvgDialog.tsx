import { useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import { svgMarkupToDataUrl } from '../lib/specs';

type PasteSvgDialogProps = {
  open: boolean;
  onClose: () => void;
  onSubmitSvg: (dataUrl: string, name: string) => void;
};

export function PasteSvgDialog({ open, onClose, onSubmitSvg }: PasteSvgDialogProps) {
  const [markup, setMarkup] = useState('');
  const [name, setName] = useState('custom-mark.svg');
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const parsed = svgMarkupToDataUrl(markup);
    if (!parsed.ok) {
      setError(parsed.error);
      return;
    }
    const cleanName = name.trim() || 'custom-mark.svg';
    onSubmitSvg(parsed.dataUrl, cleanName.endsWith('.svg') ? cleanName : `${cleanName}.svg`);
    setMarkup('');
    setError(null);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 px-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="paste-svg-title"
    >
      <div className="w-full max-w-lg rounded-xl border border-white/15 bg-zinc-950 p-5 shadow-2xl">
        <div className="flex items-center justify-between gap-3 pb-3 border-b border-white/10">
          <h2 id="paste-svg-title" className="text-sm font-semibold text-white">
            Paste SVG Markup
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-zinc-400 hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-white"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 flex flex-col gap-3">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="paste-svg-name" className="text-xs font-medium text-zinc-300">
              Asset Name
            </label>
            <input
              id="paste-svg-name"
              type="text"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="brand-mark.svg"
              className="h-9 rounded-lg border border-white/15 bg-black px-3 text-xs text-white placeholder:text-zinc-600 focus:border-white/40 focus:outline-none"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="paste-svg-code" className="text-xs font-medium text-zinc-300">
              SVG Code
            </label>
            <textarea
              id="paste-svg-code"
              rows={7}
              value={markup}
              onChange={(event) => {
                setMarkup(event.target.value);
                if (error) setError(null);
              }}
              placeholder='<svg viewBox="0 0 120 120">...</svg>'
              className="rounded-lg border border-white/15 bg-black p-3 font-mono text-xs text-zinc-200 placeholder:text-zinc-600 focus:border-white/40 focus:outline-none"
            />
          </div>

          {error && (
            <p role="alert" className="text-xs text-red-400">
              {error}
            </p>
          )}

          <div className="mt-1 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="h-9 rounded-lg border border-white/15 bg-white/5 px-3.5 text-xs font-medium text-zinc-300 hover:bg-white/10 hover:text-white whitespace-nowrap"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="h-9 rounded-lg bg-white px-4 text-xs font-semibold text-black hover:bg-zinc-200 whitespace-nowrap"
            >
              Load into Stage
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
