'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';

import Link from '@tiptap/extension-link';
import { cn } from '@/lib/cn';
import { Color, TextStyle } from '@tiptap/extension-text-style';
import TextAlign from '@tiptap/extension-text-align';
import Underline from '@tiptap/extension-underline';
import { Placeholder } from '@tiptap/extensions';
import { EditorContent, useEditor, type Editor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';

import LinkIcon from '@/assets/icons/common/link.svg';
import {
  AlignCenterIcon,
  AlignJustifyIcon,
  AlignLeftIcon,
  AlignRightIcon,
  DropdownArrowIcon,
  TextBoldIcon,
  TextItalicIcon,
  TextStrikeIcon,
  TextUnderlineIcon,
} from '@/assets/icons/editor';

type MemoRichEditorProps = {
  value: string;
  disabled?: boolean;
  onChange: (value: string) => void;
  onDirtyChange?: (hasChanges: boolean) => void;
  children?: ReactNode;
};

type ToolbarButtonProps = {
  active?: boolean;
  disabled?: boolean;
  label: string;
  children: ReactNode;
  onClick: () => void;
};

const TEXT_COLORS = [
  { label: '검정', hex: 'var(--color-gray-950)' },
  { label: '회색', hex: 'var(--color-gray-600)' },
  { label: '빨강', hex: 'var(--color-tag-red-500)' },
  { label: '노랑', hex: 'var(--color-tag-yellow-500)' },
  { label: '초록', hex: 'var(--color-tag-green-500)' },
  { label: '파랑', hex: 'var(--color-tag-blue-500)' },
  { label: '보라', hex: 'var(--color-tag-purple-500)' },
];

function ToolbarButton({ active, disabled, label, children, onClick }: ToolbarButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        'flex h-[32px] min-w-[32px] items-center justify-center rounded-[4px] px-[6px] text-[18px] leading-none font-medium transition-colors',
        active
          ? 'bg-gray-200 text-gray-950'
          : 'text-gray-600 hover:bg-gray-100 hover:text-gray-950',
        disabled && 'cursor-not-allowed opacity-40',
      )}
    >
      {children}
    </button>
  );
}

function TextColorDropdown({ editor }: { editor: Editor | null }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);

  const selectedColor =
    (editor?.getAttributes('textStyle').color as string | undefined) ?? TEXT_COLORS[0].hex;

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event: MouseEvent) => {
      if (!rootRef.current) return;
      if (rootRef.current.contains(event.target as Node)) return;

      setOpen(false);
    };

    document.addEventListener('mousedown', handlePointerDown);

    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        aria-label="텍스트 색상 선택"
        aria-expanded={open}
        disabled={!editor}
        onClick={() => setOpen((prev) => !prev)}
        className="flex h-[32px] w-[48px] items-center justify-center gap-[6px] rounded-[4px] text-gray-600 transition-colors hover:bg-gray-100 hover:text-gray-950 disabled:cursor-not-allowed disabled:opacity-40"
      >
        <span
          className="h-[14px] w-[14px] rounded-[3px] border border-gray-300"
          style={{ backgroundColor: selectedColor }}
          aria-hidden="true"
        />

        <DropdownArrowIcon className="h-[5px] w-[10px]" aria-hidden="true" />
      </button>

      {open ? (
        <div className="shadow-floating absolute top-[36px] left-0 z-50 grid w-[116px] grid-cols-4 gap-[6px] rounded-[8px] border border-gray-300 bg-white p-[8px]">
          {TEXT_COLORS.map((option) => {
            const selected = selectedColor.toLowerCase() === option.hex.toLowerCase();

            return (
              <button
                key={option.hex}
                type="button"
                aria-label={`${option.label} 색상`}
                title={option.label}
                onClick={() => {
                  editor?.chain().focus().setColor(option.hex).run();
                  setOpen(false);
                }}
                className={cn(
                  'flex h-[20px] w-[20px] items-center justify-center rounded-[5px] border transition-transform hover:scale-105',
                  selected ? 'border-gray-950' : 'border-gray-300',
                )}
              >
                <span
                  className="h-[14px] w-[14px] rounded-[3px]"
                  style={{ backgroundColor: option.hex }}
                  aria-hidden="true"
                />
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}

function MemoEditorToolbar({ editor }: { editor: Editor | null }) {
  const disabled = !editor;

  const handleSetLink = () => {
    if (!editor) return;

    const previousUrl = editor.getAttributes('link').href as string | undefined;
    const url = window.prompt('링크를 입력해주세요.', previousUrl ?? '');

    if (url === null) return;

    if (url.trim() === '') {
      editor.chain().focus().extendMarkRange('link').unsetLink().run();
      return;
    }

    editor.chain().focus().extendMarkRange('link').setLink({ href: url.trim() }).run();
  };

  return (
    <div className="flex min-h-[56px] shrink-0 flex-wrap items-center gap-2 border-b border-gray-300 px-6 py-2 lg:px-8">
      <ToolbarButton
        label="굵게"
        disabled={disabled}
        active={editor?.isActive('bold')}
        onClick={() => editor?.chain().focus().toggleBold().run()}
      >
        <TextBoldIcon className="h-[16px] w-[12px]" aria-hidden="true" />
      </ToolbarButton>

      <ToolbarButton
        label="기울임"
        disabled={disabled}
        active={editor?.isActive('italic')}
        onClick={() => editor?.chain().focus().toggleItalic().run()}
      >
        <TextItalicIcon className="h-[16px] w-[16px]" aria-hidden="true" />
      </ToolbarButton>

      <ToolbarButton
        label="밑줄"
        disabled={disabled}
        active={editor?.isActive('underline')}
        onClick={() => editor?.chain().focus().toggleUnderline().run()}
      >
        <TextUnderlineIcon className="h-[18px] w-[14px]" aria-hidden="true" />
      </ToolbarButton>

      <ToolbarButton
        label="취소선"
        disabled={disabled}
        active={editor?.isActive('strike')}
        onClick={() => editor?.chain().focus().toggleStrike().run()}
      >
        <TextStrikeIcon className="h-[16px] w-[18px]" aria-hidden="true" />
      </ToolbarButton>

      <TextColorDropdown editor={editor} />

      <ToolbarButton
        label="링크"
        disabled={disabled}
        active={editor?.isActive('link')}
        onClick={handleSetLink}
      >
        <LinkIcon className="h-[18px] w-[18px]" aria-hidden="true" />
      </ToolbarButton>

      <ToolbarButton
        label="왼쪽 정렬"
        disabled={disabled}
        active={editor?.isActive({ textAlign: 'left' })}
        onClick={() => editor?.chain().focus().setTextAlign('left').run()}
      >
        <AlignLeftIcon className="h-[17px] w-[18px]" aria-hidden="true" />
      </ToolbarButton>

      <ToolbarButton
        label="가운데 정렬"
        disabled={disabled}
        active={editor?.isActive({ textAlign: 'center' })}
        onClick={() => editor?.chain().focus().setTextAlign('center').run()}
      >
        <AlignCenterIcon className="h-[17px] w-[16px]" aria-hidden="true" />
      </ToolbarButton>

      <ToolbarButton
        label="오른쪽 정렬"
        disabled={disabled}
        active={editor?.isActive({ textAlign: 'right' })}
        onClick={() => editor?.chain().focus().setTextAlign('right').run()}
      >
        <AlignRightIcon className="h-[17px] w-[18px]" aria-hidden="true" />
      </ToolbarButton>

      <ToolbarButton
        label="양쪽 정렬"
        disabled={disabled}
        active={editor?.isActive({ textAlign: 'justify' })}
        onClick={() => editor?.chain().focus().setTextAlign('justify').run()}
      >
        <AlignJustifyIcon className="h-[17px] w-[18px]" aria-hidden="true" />
      </ToolbarButton>
    </div>
  );
}

export function MemoRichEditor({
  value,
  disabled = false,
  onChange,
  onDirtyChange,
  children,
}: MemoRichEditorProps) {
  const initialDocumentRef = useRef<Editor['state']['doc'] | null>(null);
  const editor = useEditor({
    // 입력한 기호가 목록이나 제목으로 자동 변환되지 않도록 한다.
    enableInputRules: false,
    extensions: [
      StarterKit.configure({
        link: false,
        underline: false,
        // 기존 목록 뒤의 자동 문단 추가를 사용자 변경으로 감지하지 않도록 한다.
        trailingNode: false,
      }),
      Underline,
      TextStyle,
      Color,
      Link.configure({
        openOnClick: false,
        autolink: true,
        linkOnPaste: true,
      }),
      TextAlign.configure({
        types: ['heading', 'paragraph'],
      }),
      Placeholder.configure({
        placeholder: '메모를 입력하세요',
      }),
    ],
    content: value,
    immediatelyRender: false,
    editorProps: {
      attributes: {
        'aria-label': '메모 내용',
        class: cn(
          'memo-rich-editor min-h-[180px] w-full wrap-anywhere outline-none text-[16px] font-medium leading-[24px] text-gray-700',
          '[&_ol]:list-decimal [&_ol]:pl-6 [&_ul]:list-disc [&_ul]:pl-6',
        ),
      },
    },
    onUpdate: ({ editor: currentEditor, transaction }) => {
      // HTML 직렬화 차이 대신 첫 변경 직전의 문서 구조와 비교한다.
      initialDocumentRef.current ??= transaction.before;
      onChange(currentEditor.getHTML());
      onDirtyChange?.(!initialDocumentRef.current.eq(currentEditor.state.doc));
    },
  });

  useEffect(() => {
    // fieldset은 contenteditable 편집기의 입력과 단축키를 비활성화하지 않는다.
    editor?.setEditable(!disabled, false);
  }, [disabled, editor]);

  useEffect(() => {
    if (!editor) return;
    if (editor.getHTML() === value) return;

    editor.commands.setContent(value || '', {
      emitUpdate: false,
    });
  }, [editor, value]);

  return (
    <fieldset disabled={disabled} className="flex min-h-0 min-w-0 flex-1 flex-col">
      <MemoEditorToolbar editor={editor} />

      <div className="min-h-0 flex-1 overflow-y-auto px-6 py-6 [scrollbar-width:none] lg:px-10 lg:py-8 xl:px-[64px] xl:py-[48px] [&::-webkit-scrollbar]:hidden">
        {children}

        <div className="mt-[24px]">
          <EditorContent editor={editor} />
        </div>
      </div>
    </fieldset>
  );
}
