import { Check, ChevronRight, type LucideIcon } from 'lucide-react';
import {
  createContext, useContext, useEffect, useLayoutEffect, useRef, useState,
  type KeyboardEvent, type ReactNode
} from 'react';
import type { ArtifactType } from '../types';

export type MenuItem = { type: 'separator' } | {
  type?: 'item';
  id: string;
  label: string;
  icon?: LucideIcon;
  /** Tô icon theo màu của loại tài nguyên. */
  tone?: ArtifactType;
  disabled?: boolean;
  /** Có giá trị khi mục là một lựa chọn trong nhóm (menuitemradio). */
  checked?: boolean;
  onSelect?: () => void;
  children?: MenuItem[];
};

/** Id của menu đang mở. Chỉ giữ một id nên không bao giờ có hai menu cùng mở. */
const OpenMenuContext = createContext<[string | null, (id: string | null) => void]>([null, () => {}]);

export function MenuProvider({ children }: { children: ReactNode }) {
  return <OpenMenuContext.Provider value={useState<string | null>(null)}>{children}</OpenMenuContext.Provider>;
}

export const useOpenMenu = () => useContext(OpenMenuContext);

const EDGE = 8;

export function Dropdown({ id, label, items, children, className = '', triggerClassName = '', align = 'left', width = 220 }: {
  id: string;
  label: string;
  items: MenuItem[];
  children: ReactNode;
  className?: string;
  triggerClassName?: string;
  align?: 'left' | 'right';
  width?: number;
}) {
  const [openMenu, setOpenMenu] = useOpenMenu();
  const open = openMenu === id;
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const pointer = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpenMenu(null);
    };
    const key = (event: globalThis.KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setOpenMenu(null);
      trigger.current?.focus();
    };
    document.addEventListener('pointerdown', pointer);
    document.addEventListener('keydown', key);
    return () => {
      document.removeEventListener('pointerdown', pointer);
      document.removeEventListener('keydown', key);
    };
  }, [open, setOpenMenu]);

  // Căn theo nút mở, nhưng kéo menu vào trong nếu nó tràn khỏi màn hình hẹp.
  useLayoutEffect(() => {
    if (!open || !panel.current || !root.current) return;
    const anchor = root.current.getBoundingClientRect();
    const wanted = align === 'right' ? anchor.right - width : anchor.left;
    const viewport = document.documentElement.clientWidth;
    const left = Math.max(EDGE, Math.min(wanted, viewport - width - EDGE));
    panel.current.style.left = `${left - anchor.left}px`;
    const first = panel.current.querySelector<HTMLElement>('[aria-checked="true"]')
      ?? panel.current.querySelector<HTMLElement>('[role^="menuitem"]:not([aria-disabled="true"])');
    first?.focus();
  }, [open, align, width]);

  function select(item: Exclude<MenuItem, { type: 'separator' }>) {
    setOpenMenu(null);
    item.onSelect?.();
    // Chờ React vẽ xong: một card vừa đổi chỗ sẽ bị mất focus.
    requestAnimationFrame(() => trigger.current?.focus({ preventScroll: true }));
  }

  return (
    <div ref={root} className={`relative ${open ? 'z-30' : ''} ${className}`}>
      <button
        ref={trigger} type="button" aria-label={label} aria-haspopup="menu" aria-expanded={open}
        className={triggerClassName}
        onClick={() => setOpenMenu(open ? null : id)}
        onKeyDown={(event) => {
          if (event.key === 'ArrowDown' && !open) {
            event.preventDefault();
            setOpenMenu(id);
          }
        }}
      >
        {children}
      </button>
      {open && (
        <div
          ref={panel} style={{ width }}
          className={`animate-menu absolute top-full z-30 mt-1.5 rounded-[20px] border border-menu-line bg-menu p-2 shadow-menu
            ${align === 'right' ? 'origin-top-right' : 'origin-top-left'}`}
        >
          <MenuList label={label} items={items} onSelect={select} onLeave={() => setOpenMenu(null)} />
        </div>
      )}
    </div>
  );
}

function MenuList({ label, items, onSelect, onLeave, onBack }: {
  label: string;
  items: MenuItem[];
  onSelect: (item: Exclude<MenuItem, { type: 'separator' }>) => void;
  onLeave: () => void;
  /** Chỉ có ở submenu: đóng submenu và trả focus về mục cha. */
  onBack?: () => void;
}) {
  const list = useRef<HTMLUListElement>(null);
  const [submenu, setSubmenu] = useState<{ id: string; focus: boolean } | null>(null);

  function navigate(event: KeyboardEvent) {
    if (event.key === 'Tab') return onLeave();
    if (event.key === 'ArrowLeft' && onBack) {
      event.preventDefault();
      event.stopPropagation();
      return onBack();
    }
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    event.stopPropagation();
    const options = [...list.current!.querySelectorAll<HTMLElement>(':scope > li > [role^="menuitem"]:not([aria-disabled="true"])')];
    const current = options.indexOf(document.activeElement as HTMLElement);
    const next = event.key === 'Home' ? 0
      : event.key === 'End' ? options.length - 1
        : event.key === 'ArrowDown' ? (current + 1) % options.length
          : (current <= 0 ? options.length : current) - 1;
    options[next]?.focus();
    setSubmenu(null);
  }

  return (
    <ul ref={list} role="menu" aria-label={label} onKeyDown={navigate}>
      {items.map((item, index) => {
        if (item.type === 'separator') return <li key={index} role="separator" className="mx-2 my-2 h-px bg-line" />;
        const Icon = item.icon;
        const expanded = submenu?.id === item.id;
        return (
          <li key={item.id} role="none" className="relative" data-type={item.tone}>
            <button
              type="button" tabIndex={-1}
              role={item.checked === undefined ? 'menuitem' : 'menuitemradio'}
              aria-checked={item.checked}
              aria-disabled={item.disabled || undefined}
              aria-haspopup={item.children ? 'menu' : undefined}
              aria-expanded={item.children ? expanded : undefined}
              className={`flex min-h-10 w-full items-center gap-2.5 rounded-xl px-2.5 text-left text-sm focus:bg-soft focus-visible:-outline-offset-2
                aria-expanded:bg-soft aria-disabled:text-disabled`}
              onPointerMove={(event) => {
                if (item.disabled || event.pointerType === 'touch') return;
                // focusVisible: false để rê chuột không hiện viền focus vốn dành cho bàn phím.
                if (document.activeElement !== event.currentTarget) event.currentTarget.focus({ preventScroll: true, focusVisible: false } as FocusOptions);
                if (item.children ? !expanded : submenu) setSubmenu(item.children ? { id: item.id, focus: false } : null);
              }}
              onClick={(event) => {
                if (item.disabled) return;
                // detail === 0 nghĩa là được kích hoạt bằng Enter hoặc phím cách.
                if (item.children) setSubmenu({ id: item.id, focus: event.detail === 0 });
                else onSelect(item);
              }}
              onKeyDown={(event) => {
                if (event.key !== 'ArrowRight' || !item.children) return;
                event.preventDefault();
                setSubmenu({ id: item.id, focus: true });
              }}
            >
              {Icon && <Icon size={18} strokeWidth={1.75} aria-hidden className={`shrink-0 ${item.tone ? 'text-tile-ink' : item.disabled ? '' : 'text-muted'}`} />}
              <span className="grow">{item.label}</span>
              {item.checked && <Check size={16} aria-hidden className="shrink-0" />}
              {item.children && <ChevronRight size={16} aria-hidden className="shrink-0 text-muted" />}
            </button>
            {item.children && expanded && (
              <Submenu
                label={item.label} items={item.children} autoFocus={submenu.focus} onSelect={onSelect} onLeave={onLeave}
                onBack={() => {
                  setSubmenu(null);
                  list.current?.querySelector<HTMLElement>(':scope > li > [aria-expanded="true"]')?.focus();
                }}
              />
            )}
          </li>
        );
      })}
    </ul>
  );
}

const SUBMENU_WIDTH = 200;

function Submenu({ autoFocus, ...list }: Parameters<typeof MenuList>[0] & { autoFocus: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const [side, setSide] = useState<'right' | 'left' | 'inline'>('right');

  // Ưu tiên mở bên phải. Hết chỗ thì lật sang trái, còn trên điện thoại thì xổ ngay bên dưới.
  useLayoutEffect(() => {
    const parent = box.current!.parentElement!.getBoundingClientRect();
    const room = SUBMENU_WIDTH + 20;
    if (parent.right + room <= document.documentElement.clientWidth) setSide('right');
    else setSide(parent.left - room >= 0 ? 'left' : 'inline');
  }, []);

  useLayoutEffect(() => {
    if (autoFocus) box.current?.querySelector<HTMLElement>('[role^="menuitem"]')?.focus();
  }, [autoFocus, side]);

  // Khoảng đệm pl/pr nối liền hai menu để con trỏ đi qua khe hở mà submenu không đóng.
  const place = {
    right: 'absolute -top-[9px] left-full pl-2.5',
    left: 'absolute -top-[9px] right-full pr-2.5',
    inline: 'pl-6'
  }[side];
  return (
    <div ref={box} className={`z-10 ${place}`}>
      <div
        style={side === 'inline' ? undefined : { width: SUBMENU_WIDTH }}
        className={side === 'inline' ? '' : `animate-menu rounded-[20px] border border-menu-line bg-menu p-2 shadow-menu
          ${side === 'right' ? 'origin-top-left' : 'origin-top-right'}`}
      >
        <MenuList {...list} />
      </div>
    </div>
  );
}
