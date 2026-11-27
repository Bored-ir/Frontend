import {
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type RefObject,
} from 'react';
import type { UiSurface } from '../../../../shared/ui/glass';
import { Button } from '../../../../shared/ui/primitives/Button';
import {
  ChecklistIcon,
  InfoIcon,
  PaperclipIcon,
  PlusIcon,
  UploadIcon,
} from '../../../../shared/ui/primitives/icons';
import {
  applyHeading,
  clearInlineFormatting,
  htmlToMarkdown,
  indentLines,
  insertAtCursor,
  prefixLines,
  wrapSelection,
} from '../../lib/markdown';
import { MarkdownView } from './MarkdownView';
import './markdown-editor.css';

export type EditorMode = 'markdown' | 'rich';
export type ToolbarPreset = 'full' | 'comment' | 'minimal';

type HistoryEntry = { value: string; start: number; end: number };

export type MarkdownRichEditorProps = {
  value: string;
  onChange: (value: string) => void;
  mode?: EditorMode;
  onModeChange?: (mode: EditorMode) => void;
  toolbar?: ToolbarPreset;
  surface?: UiSurface;
  locale?: 'en' | 'fa';
  placeholder?: string;
  readOnly?: boolean;
  disabled?: boolean;
  showActions?: boolean;
  onSave?: () => void;
  onCancel?: () => void;
  saveDisabled?: boolean;
  saveLabel?: string;
  cancelLabel?: string;
  ariaLabel?: string;
  onInsertImage?: (file: File) => string | Promise<string>;
  onInsertFile?: (file: File) => void;
  className?: string;
};

function applyTextareaEdit(
  ref: RefObject<HTMLTextAreaElement | null>,
  value: string,
  onChange: (value: string) => void,
  edit: (value: string, start: number, end: number) => {
    value: string;
    selectionStart: number;
    selectionEnd: number;
  },
  pushHistory: (entry: HistoryEntry) => void,
  savedSelection?: { start: number; end: number },
) {
  const el = ref.current;
  if (!el) return;
  const start = savedSelection?.start ?? el.selectionStart;
  const end = savedSelection?.end ?? el.selectionEnd;
  pushHistory({ value, start, end });
  const next = edit(value, start, end);
  onChange(next.value);
  requestAnimationFrame(() => {
    el.focus();
    el.setSelectionRange(next.selectionStart, next.selectionEnd);
  });
}

export function MarkdownRichEditor({
  value,
  onChange,
  mode: controlledMode,
  onModeChange,
  toolbar = 'full',
  surface = 'solid',
  locale = 'en',
  placeholder,
  readOnly = false,
  disabled = false,
  showActions = false,
  onSave,
  onCancel,
  saveDisabled,
  saveLabel,
  cancelLabel,
  ariaLabel,
  onInsertImage,
  onInsertFile,
  className,
}: MarkdownRichEditorProps) {
  const fa = locale === 'fa';
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const richRef = useRef<HTMLDivElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const selectionRef = useRef({ start: 0, end: 0 });
  const helpId = useId();
  const [internalMode, setInternalMode] = useState<EditorMode>('markdown');
  const mode = controlledMode ?? internalMode;
  const setMode = (next: EditorMode) => {
    onModeChange?.(next);
    if (controlledMode === undefined) setInternalMode(next);
  };
  const [helpOpen, setHelpOpen] = useState(false);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [future, setFuture] = useState<HistoryEntry[]>([]);

  function rememberSelection() {
    const el = textareaRef.current;
    if (!el) return;
    selectionRef.current = { start: el.selectionStart, end: el.selectionEnd };
  }

  function preserveToolbarFocus(event: { preventDefault: () => void }) {
    // Keep textarea selection when clicking toolbar controls.
    event.preventDefault();
  }

  useEffect(() => {
    if (mode !== 'rich' || !richRef.current) return;
    // Seed rich surface from markdown only when entering empty or mismatched content.
    if (richRef.current.dataset.seeded === '1' && richRef.current.dataset.source === value) return;
    richRef.current.innerHTML = '';
    value.split(/\n{2,}/).forEach((paragraph) => {
      const p = document.createElement('p');
      p.textContent = paragraph;
      richRef.current?.appendChild(p);
    });
    if (!value.trim()) richRef.current.innerHTML = '';
    richRef.current.dataset.seeded = '1';
    richRef.current.dataset.source = value;
  }, [mode, value]);

  function pushHistory(entry: HistoryEntry) {
    setHistory((current) => [...current.slice(-49), entry]);
    setFuture([]);
  }

  function undo() {
    const previous = history.at(-1);
    if (!previous) return;
    setHistory((current) => current.slice(0, -1));
    setFuture((current) => [
      ...current,
      {
        value,
        start: textareaRef.current?.selectionStart ?? value.length,
        end: textareaRef.current?.selectionEnd ?? value.length,
      },
    ]);
    onChange(previous.value);
    requestAnimationFrame(() => {
      const el = textareaRef.current;
      if (!el) return;
      el.focus();
      el.setSelectionRange(previous.start, previous.end);
    });
  }

  function redo() {
    const next = future.at(-1);
    if (!next) return;
    setFuture((current) => current.slice(0, -1));
    pushHistory({
      value,
      start: textareaRef.current?.selectionStart ?? value.length,
      end: textareaRef.current?.selectionEnd ?? value.length,
    });
    onChange(next.value);
    requestAnimationFrame(() => {
      const el = textareaRef.current;
      if (!el) return;
      el.focus();
      el.setSelectionRange(next.start, next.end);
    });
  }

  function edit(
    mapper: (
      value: string,
      start: number,
      end: number,
    ) => { value: string; selectionStart: number; selectionEnd: number },
  ) {
    if (readOnly || disabled) return;
    if (mode === 'rich') {
      document.execCommand('styleWithCSS', false, 'false');
      return;
    }
    applyTextareaEdit(
      textareaRef,
      value,
      onChange,
      mapper,
      pushHistory,
      selectionRef.current,
    );
  }

  function runHeading(level: 1 | 2 | 3) {
    if (readOnly || disabled) return;
    if (mode === 'rich') {
      const selection = window.getSelection();
      if (selection && !selection.isCollapsed && richRef.current?.contains(selection.anchorNode)) {
        const text = selection.toString();
        if (text && !text.includes('\n')) {
          const range = selection.getRangeAt(0);
          range.deleteContents();
          const heading = document.createElement(`h${level}`);
          heading.textContent = text.trim();
          range.insertNode(heading);
          if (richRef.current) {
            const markdown = htmlToMarkdown(richRef.current);
            richRef.current.dataset.source = markdown;
            onChange(markdown);
          }
          return;
        }
      }
      runRich('formatBlock', `h${level}`);
      return;
    }
    edit((v, s, e) => applyHeading(v, s, e, level));
  }

  function runRich(command: string, commandValue?: string) {
    if (readOnly || disabled) return;
    richRef.current?.focus();
    document.execCommand(command, false, commandValue);
    if (richRef.current) {
      const markdown = htmlToMarkdown(richRef.current);
      richRef.current.dataset.source = markdown;
      onChange(markdown);
    }
  }

  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement | HTMLDivElement>) {
    const meta = event.metaKey || event.ctrlKey;
    if (!meta) return;
    const key = event.key.toLowerCase();
    if (key === 'z' && !event.shiftKey) {
      event.preventDefault();
      if (mode === 'markdown') undo();
      else document.execCommand('undo');
      return;
    }
    if (key === 'y' || (key === 'z' && event.shiftKey)) {
      event.preventDefault();
      if (mode === 'markdown') redo();
      else document.execCommand('redo');
      return;
    }
    if (key === 'b') {
      event.preventDefault();
      if (mode === 'rich') runRich('bold');
      else edit((v, s, e) => wrapSelection(v, s, e, '**'));
    } else if (key === 'i') {
      event.preventDefault();
      if (mode === 'rich') runRich('italic');
      else edit((v, s, e) => wrapSelection(v, s, e, '*'));
    } else if (key === 'u') {
      event.preventDefault();
      if (mode === 'rich') runRich('underline');
      else edit((v, s, e) => wrapSelection(v, s, e, '__'));
    } else if (key === 's' && showActions && onSave && !(saveDisabled ?? !value.trim())) {
      event.preventDefault();
      onSave();
    }
  }

  async function handleImage(files: FileList | null) {
    const file = files?.[0];
    if (!file || !onInsertImage) return;
    const url = await onInsertImage(file);
    if (mode === 'rich') runRich('insertImage', url);
    else
      edit((v, s, e) =>
        insertAtCursor(v, s, e, `\n![${file.name}](${url})\n`),
      );
  }

  async function handleFile(files: FileList | null) {
    const file = files?.[0];
    if (!file) return;
    onInsertFile?.(file);
    if (mode === 'markdown')
      edit((v, s, e) => insertAtCursor(v, s, e, `\n📎 ${file.name}\n`));
  }

  const showFull = toolbar === 'full';
  const showComment = toolbar === 'comment' || showFull;
  const canSave = !(saveDisabled ?? false);

  return (
    <div
      className={['card-md-editor', className].filter(Boolean).join(' ')}
      data-surface={surface}
      lang={fa ? 'fa' : 'en'}
      dir={fa ? 'rtl' : 'ltr'}
    >
      {!readOnly && (
        <div
          className="card-md-toolbar"
          role="toolbar"
          aria-label={fa ? 'نوار قالب‌بندی' : 'Formatting toolbar'}
          onMouseDown={preserveToolbarFocus}
        >
          {showFull && (
            <div className="card-md-toolbar-group">
              <Button
                variant="ghost"
                size="icon"
                aria-label="Heading 1"
                disabled={disabled}
                onClick={() => runHeading(1)}
              >
                H1
              </Button>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Heading 2"
                disabled={disabled}
                onClick={() => runHeading(2)}
              >
                H2
              </Button>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Heading 3"
                disabled={disabled}
                onClick={() => runHeading(3)}
              >
                H3
              </Button>
            </div>
          )}
          {showComment && (
            <>
              <span className="card-md-toolbar-sep" aria-hidden="true" />
              <div className="card-md-toolbar-group">
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={fa ? 'پررنگ' : 'Bold'}
                  disabled={disabled}
                  onClick={() =>
                    mode === 'rich' ? runRich('bold') : edit((v, s, e) => wrapSelection(v, s, e, '**'))
                  }
                >
                  <strong>B</strong>
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={fa ? 'کج' : 'Italic'}
                  disabled={disabled}
                  onClick={() =>
                    mode === 'rich'
                      ? runRich('italic')
                      : edit((v, s, e) => wrapSelection(v, s, e, '*'))
                  }
                >
                  <em>I</em>
                </Button>
                {showFull && (
                  <>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={fa ? 'زیرخط' : 'Underline'}
                      disabled={disabled}
                      onClick={() =>
                        mode === 'rich'
                          ? runRich('underline')
                          : edit((v, s, e) => wrapSelection(v, s, e, '__'))
                      }
                    >
                      <u>U</u>
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={fa ? 'خط‌خورده' : 'Strikethrough'}
                      disabled={disabled}
                      onClick={() =>
                        mode === 'rich'
                          ? runRich('strikeThrough')
                          : edit((v, s, e) => wrapSelection(v, s, e, '~~'))
                      }
                    >
                      <s>S</s>
                    </Button>
                  </>
                )}
              </div>
            </>
          )}
          {showFull && (
            <>
              <span className="card-md-toolbar-sep" aria-hidden="true" />
              <div className="card-md-toolbar-group">
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={fa ? 'فهرست نقطه‌ای' : 'Bullet list'}
                  disabled={disabled}
                  onClick={() =>
                    mode === 'rich'
                      ? runRich('insertUnorderedList')
                      : edit((v, s, e) => prefixLines(v, s, e, '- '))
                  }
                >
                  <ChecklistIcon />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={fa ? 'فهرست شماره‌دار' : 'Numbered list'}
                  disabled={disabled}
                  onClick={() =>
                    mode === 'rich'
                      ? runRich('insertOrderedList')
                      : edit((v, s, e) => prefixLines(v, s, e, '1. '))
                  }
                >
                  1.
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={fa ? 'تورفتگی بیشتر' : 'Indent'}
                  disabled={disabled}
                  onClick={() =>
                    mode === 'rich'
                      ? runRich('indent')
                      : edit((v, s, e) => indentLines(v, s, e, false))
                  }
                >
                  »
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={fa ? 'تورفتگی کمتر' : 'Outdent'}
                  disabled={disabled}
                  onClick={() =>
                    mode === 'rich'
                      ? runRich('outdent')
                      : edit((v, s, e) => indentLines(v, s, e, true))
                  }
                >
                  «
                </Button>
              </div>
              <span className="card-md-toolbar-sep" aria-hidden="true" />
              <div className="card-md-toolbar-group">
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={fa ? 'نقل‌قول' : 'Blockquote'}
                  disabled={disabled}
                  onClick={() =>
                    mode === 'rich'
                      ? runRich('formatBlock', 'blockquote')
                      : edit((v, s, e) => prefixLines(v, s, e, '> '))
                  }
                >
                  “
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={fa ? 'کد درون‌خطی' : 'Inline code'}
                  disabled={disabled}
                  onClick={() => edit((v, s, e) => wrapSelection(v, s, e, '`'))}
                >
                  {'</>'}
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={fa ? 'بلوک کد' : 'Code block'}
                  disabled={disabled}
                  onClick={() =>
                    edit((v, s, e) =>
                      insertAtCursor(v, s, e, `\n\`\`\`\n${v.slice(s, e) || 'code'}\n\`\`\`\n`),
                    )
                  }
                >
                  {'{ }'}
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={fa ? 'جدول' : 'Table'}
                  disabled={disabled}
                  onClick={() =>
                    edit((v, s, e) =>
                      insertAtCursor(
                        v,
                        s,
                        e,
                        '\n| Column | Column |\n| --- | --- |\n| Cell | Cell |\n',
                      ),
                    )
                  }
                >
                  ⊞
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={fa ? 'جداکننده' : 'Divider'}
                  disabled={disabled}
                  onClick={() => edit((v, s, e) => insertAtCursor(v, s, e, '\n---\n'))}
                >
                  ―
                </Button>
              </div>
              <span className="card-md-toolbar-sep" aria-hidden="true" />
              <div className="card-md-toolbar-group">
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={fa ? 'درج تصویر' : 'Insert image'}
                  disabled={disabled || !onInsertImage}
                  onClick={() => imageInputRef.current?.click()}
                >
                  <UploadIcon />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={fa ? 'درج پرونده' : 'Insert file'}
                  disabled={disabled || !onInsertFile}
                  onClick={() => fileInputRef.current?.click()}
                >
                  <PaperclipIcon />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={fa ? 'پاک کردن قالب' : 'Clear formatting'}
                  disabled={disabled}
                  onClick={() =>
                    mode === 'rich'
                      ? runRich('removeFormat')
                      : edit((v, s, e) => clearInlineFormatting(v, s, e))
                  }
                >
                  Tx
                </Button>
              </div>
            </>
          )}
          <span className="card-md-toolbar-sep" aria-hidden="true" />
          <div className="card-md-toolbar-group">
            <Button
              variant="ghost"
              size="icon"
              aria-pressed={mode === 'markdown'}
              aria-label={fa ? 'حالت مارک‌داون' : 'Markdown mode'}
              disabled={disabled}
              onClick={() => {
                if (mode === 'rich' && richRef.current) onChange(htmlToMarkdown(richRef.current));
                setMode('markdown');
              }}
            >
              M↓
            </Button>
            <Button
              variant="ghost"
              size="icon"
              aria-pressed={mode === 'rich'}
              aria-label={fa ? 'حالت متن غنی' : 'Rich text mode'}
              disabled={disabled}
              onClick={() => setMode('rich')}
            >
              Aa
            </Button>
            <Button
              variant="ghost"
              size="icon"
              aria-pressed={helpOpen}
              aria-controls={helpId}
              aria-label={fa ? 'راهنمای قالب‌بندی' : 'Formatting help'}
              onClick={() => setHelpOpen((open) => !open)}
            >
              <InfoIcon />
            </Button>
            {showFull && (
              <Button variant="ghost" size="icon" aria-label={fa ? 'بازگردانی' : 'Undo'} disabled={disabled} onClick={undo}>
                ↶
              </Button>
            )}
            {showFull && (
              <Button variant="ghost" size="icon" aria-label={fa ? 'انجام دوباره' : 'Redo'} disabled={disabled} onClick={redo}>
                ↷
              </Button>
            )}
          </div>
          <input
            ref={imageInputRef}
            type="file"
            accept="image/*"
            className="card-md-hidden-file"
            tabIndex={-1}
            onChange={(event) => {
              void handleImage(event.target.files);
              event.target.value = '';
            }}
          />
          <input
            ref={fileInputRef}
            type="file"
            className="card-md-hidden-file"
            tabIndex={-1}
            onChange={(event) => {
              void handleFile(event.target.files);
              event.target.value = '';
            }}
          />
        </div>
      )}
      <div className="card-md-body">
        {readOnly ? (
          value.trim() ? (
            <MarkdownView value={value} />
          ) : (
            <p className="text-sm text-text-muted">
              {placeholder ?? (fa ? 'توضیحی ثبت نشده است.' : 'No content yet.')}
            </p>
          )
        ) : mode === 'markdown' ? (
          <textarea
            ref={textareaRef}
            className="card-md-textarea"
            value={value}
            disabled={disabled}
            placeholder={placeholder}
            aria-label={ariaLabel ?? (fa ? 'ویرایشگر مارک‌داون' : 'Markdown editor')}
            onChange={(event) => {
              rememberSelection();
              onChange(event.target.value);
            }}
            onSelect={rememberSelection}
            onKeyUp={rememberSelection}
            onMouseUp={rememberSelection}
            onKeyDown={onKeyDown}
          />
        ) : (
          <div
            ref={richRef}
            className="card-md-rich"
            contentEditable={!disabled}
            role="textbox"
            aria-multiline="true"
            aria-label={ariaLabel ?? (fa ? 'ویرایشگر متن غنی' : 'Rich text editor')}
            data-placeholder={placeholder ?? (fa ? 'بنویسید…' : 'Write…')}
            suppressContentEditableWarning
            onInput={() => {
              if (!richRef.current) return;
              const markdown = htmlToMarkdown(richRef.current);
              richRef.current.dataset.source = markdown;
              onChange(markdown);
            }}
            onKeyDown={onKeyDown}
          />
        )}
      </div>
      {helpOpen && (
        <div id={helpId} className="card-md-help" role="region" aria-label={fa ? 'راهنما' : 'Help'}>
          <p>
            {fa
              ? 'میانبرها: Ctrl/Cmd+B پررنگ، Ctrl/Cmd+I کج، Ctrl/Cmd+U زیرخط، Ctrl/Cmd+Z بازگردانی.'
              : 'Shortcuts: Ctrl/Cmd+B bold, Ctrl/Cmd+I italic, Ctrl/Cmd+U underline, Ctrl/Cmd+Z undo.'}
          </p>
          <p>
            {fa
              ? 'حالت مارک‌داون منبع را ویرایش می‌کند؛ حالت متن غنی قالب‌بندی دیداری می‌دهد.'
              : 'Markdown mode edits the source; Rich Text applies visual formatting.'}
          </p>
        </div>
      )}
      {showActions && (
        <div className="card-md-actions">
          <Button type="button" size="sm" disabled={disabled || !canSave} onClick={onSave}>
            {saveLabel ?? (fa ? 'ذخیره' : 'Save')}
          </Button>
          <Button type="button" size="sm" variant="outline" surface={surface} disabled={disabled} onClick={onCancel}>
            {cancelLabel ?? (fa ? 'انصراف' : 'Cancel')}
          </Button>
          {!value.trim() && toolbar === 'comment' && (
            <span className="text-xs text-text-muted">
              {fa ? 'برای ذخیره، متن نظر لازم است.' : 'Comment text is required to save.'}
            </span>
          )}
          {toolbar === 'full' && (
            <span className="ms-auto inline-flex items-center gap-1 text-xs text-text-muted">
              <PlusIcon className="size-3" />
              {fa ? 'پیش‌نویس تا ذخیره یا انصراف نگه داشته می‌شود.' : 'Draft kept until save or cancel.'}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
