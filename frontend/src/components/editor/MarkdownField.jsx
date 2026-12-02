import { useRef, useState } from 'react';
import { ImagePlus } from 'lucide-react';
import Markdown from '../Markdown';
import { Button } from '../ui/button';
import { Label } from '../ui/label';
import { Textarea } from '../ui/textarea';
import { cn } from '@/lib/utils';
import { api } from '../../api';

const MODES = [
  { id: 'write', label: 'Write' },
  { id: 'preview', label: 'Preview' },
];

export default function MarkdownField({ id, label, value, onChange, placeholder }) {
  const [mode, setMode] = useState('write');
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const textarea = useRef(null);
  const fileInput = useRef(null);

  async function addImage(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setUploading(true);
    setError('');
    try {
      const { url } = await api.uploadImage(file);
      const start = textarea.current?.selectionStart ?? value.length;
      const end = textarea.current?.selectionEnd ?? value.length;
      const alt = file.name.replace(/\.[^.]+$/, '');
      onChange(`${value.slice(0, start)}![${alt}](${url})${value.slice(end)}`);
      setMode('write');
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-col overflow-hidden rounded-card bg-surface ring-1 ring-line transition-shadow duration-150 focus-within:ring-2 focus-within:ring-focus">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-3 py-2">
          <Label htmlFor={id} className="pl-1.5 text-xs font-medium text-ink-2">{label}</Label>
          <div className="flex flex-wrap items-center gap-1.5">
            <fieldset aria-label={`${label} view`} className="inline-flex gap-0.5 rounded-pill bg-sunken p-0.5">
              {MODES.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  aria-pressed={mode === option.id}
                  onClick={() => setMode(option.id)}
                  className={cn(
                    'h-7 cursor-pointer rounded-pill px-3 text-xs font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-focus',
                    mode === option.id ? 'bg-surface text-ink shadow-e1' : 'text-ink-2 hover:text-ink',
                  )}
                >
                  {option.label}
                </button>
              ))}
            </fieldset>
            <Button type="button" size="xs" variant="ghost" disabled={uploading} onClick={() => fileInput.current?.click()}>
              <ImagePlus aria-hidden="true" />
              {uploading ? 'Uploading…' : 'Add an image'}
            </Button>
            <input ref={fileInput} type="file" accept="image/png,image/jpeg,image/webp,image/gif" className="hidden" onChange={addImage} />
          </div>
        </div>
        {mode === 'write' ? (
          <Textarea
            id={id}
            ref={textarea}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            rows={16}
            className="rounded-none bg-surface px-5 py-4 font-mono text-[13px] hover:bg-surface focus-visible:ring-0"
          />
        ) : (
          <div className="min-h-72 px-5 py-4">
            {value.trim() ? <Markdown>{value}</Markdown> : <p className="text-sm text-ink-3">Nothing to preview yet.</p>}
          </div>
        )}
      </div>
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
      <p className="text-xs text-ink-3">Markdown: **bold**, `code`, ``` code blocks ```, lists, tables, images.</p>
    </div>
  );
}
