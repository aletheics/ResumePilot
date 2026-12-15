import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Briefcase,
  ClipboardList,
  CornerDownLeft,
  FileText,
  Home,
  Plus,
  Search,
  Sparkles,
  Target,
  Trash2,
  User,
} from 'lucide-react';
import { toast } from 'sonner';
import { api, ApiError } from '@/lib/api';
import { cn } from '@/lib/utils';
import type { ResumeSummary } from '@/types/resume';

type PaletteItem = {
  id: string;
  group: '快捷入口' | '我的简历' | '操作';
  label: string;
  hint?: string;
  icon: ReactNode;
  run: () => void | Promise<void>;
};

const DESTINATIONS: Array<{
  to: string;
  label: string;
  hint: string;
  icon: ReactNode;
}> = [
  { to: '/', label: '首页', hint: '工作台概览', icon: <Home className="size-4" /> },
  { to: '/resumes', label: '简历管理', hint: '查看、复制、删除简历', icon: <FileText className="size-4" /> },
  { to: '/ai', label: 'AI 工具', hint: '选择简历开始 AI 优化', icon: <Sparkles className="size-4" /> },
  { to: '/applications', label: '投递管理', hint: '跟踪每一份求职投递', icon: <ClipboardList className="size-4" /> },
  { to: '/internships', label: '实习机会', hint: '浏览与搜索实习岗位', icon: <Briefcase className="size-4" /> },
  { to: '/career', label: '职业规划', hint: '成长路径与能力分析', icon: <Target className="size-4" /> },
  { to: '/trash', label: '回收站', hint: '恢复或彻底删除简历', icon: <Trash2 className="size-4" /> },
  { to: '/profile', label: '个人中心', hint: '账号与 AI 接口配置', icon: <User className="size-4" /> },
];

export function CommandPalette({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const [resumes, setResumes] = useState<ResumeSummary[]>([]);

  useEffect(() => {
    if (!open) return;
    setQuery('');
    setActiveIndex(0);
    window.setTimeout(() => inputRef.current?.focus(), 20);
    api
      .listResumes()
      .then((result) => setResumes(result.items))
      .catch(() => setResumes([]));
  }, [open]);

  const items = useMemo<PaletteItem[]>(() => {
    const close = () => onOpenChange(false);
    const list: PaletteItem[] = [];

    for (const dest of DESTINATIONS) {
      list.push({
        id: `nav-${dest.to}`,
        group: '快捷入口',
        label: dest.label,
        hint: dest.hint,
        icon: dest.icon,
        run: () => {
          close();
          navigate(dest.to);
        },
      });
    }

    list.push({
      id: 'action-create',
      group: '操作',
      label: '新建简历',
      hint: '创建一份空白简历并进入编辑器',
      icon: <Plus className="size-4" />,
      run: async () => {
        close();
        try {
          const result = await api.createResume({ title: '我的简历' });
          navigate(`/resumes/${result.resume.id}/edit`);
        } catch (err) {
          toast.error(err instanceof ApiError ? err.message : '创建简历失败');
        }
      },
    });

    for (const resume of resumes) {
      list.push({
        id: `resume-${resume.id}`,
        group: '我的简历',
        label: resume.title,
        hint: resume.targetJob ? `目标岗位：${resume.targetJob}` : '编辑简历',
        icon: <FileText className="size-4" />,
        run: () => {
          close();
          navigate(`/resumes/${resume.id}/edit`);
        },
      });
    }

    const q = query.trim().toLowerCase();
    if (!q) return list;
    return list.filter((item) =>
      `${item.label} ${item.hint ?? ''} ${item.group}`.toLowerCase().includes(q),
    );
  }, [navigate, onOpenChange, query, resumes]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  if (!open) return null;

  function runItem(item: PaletteItem | undefined) {
    if (!item) return;
    void item.run();
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    if (event.key === 'Escape') {
      event.preventDefault();
      onOpenChange(false);
      return;
    }
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActiveIndex((index) => (items.length === 0 ? 0 : (index + 1) % items.length));
      return;
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveIndex((index) =>
        items.length === 0 ? 0 : (index - 1 + items.length) % items.length,
      );
      return;
    }
    if (event.key === 'Enter') {
      event.preventDefault();
      runItem(items[activeIndex]);
    }
  }

  let lastGroup = '';

  return (
    <div
      className="fixed inset-0 z-[80] flex items-start justify-center bg-ink/30 p-4 pt-[12vh] backdrop-blur-[2px]"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onOpenChange(false);
      }}
      onKeyDown={handleKeyDown}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="命令面板"
        className="w-full max-w-lg overflow-hidden rounded-2xl border border-border bg-card shadow-panel"
      >
        <div className="flex items-center gap-2.5 border-b border-border px-4">
          <Search className="size-4 shrink-0 text-muted-foreground" />
          <input
            ref={inputRef}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="搜索页面、简历或操作…"
            aria-label="搜索页面、简历或操作"
            className="h-12 w-full bg-transparent text-sm text-foreground outline-none placeholder:text-placeholder"
          />
          <kbd className="shrink-0 rounded-md border border-border bg-secondary px-1.5 py-0.5 text-[10px] text-muted-foreground">
            Esc
          </kbd>
        </div>

        <div className="scrollbar-none max-h-[360px] overflow-y-auto p-2">
          {items.length === 0 ? (
            <p className="px-3 py-8 text-center text-xs text-muted-foreground">
              没有找到匹配的结果，换个关键词试试
            </p>
          ) : (
            items.map((item, index) => {
              const showGroup = item.group !== lastGroup;
              lastGroup = item.group;
              const active = index === activeIndex;
              return (
                <div key={item.id}>
                  {showGroup ? (
                    <p className="px-3 pt-2.5 pb-1 text-[11px] font-medium text-muted-foreground">
                      {item.group}
                    </p>
                  ) : null}
                  <button
                    type="button"
                    onMouseEnter={() => setActiveIndex(index)}
                    onClick={() => runItem(item)}
                    className={cn(
                      'flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm transition-colors',
                      active ? 'bg-brand-soft text-primary' : 'text-foreground hover:bg-secondary',
                    )}
                  >
                    <span className={cn('shrink-0', active ? 'text-primary' : 'text-muted-foreground')}>
                      {item.icon}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">{item.label}</span>
                      {item.hint ? (
                        <span className="block truncate text-[11px] text-muted-foreground">
                          {item.hint}
                        </span>
                      ) : null}
                    </span>
                    {active ? <CornerDownLeft className="size-3.5 shrink-0 text-primary/70" /> : null}
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
