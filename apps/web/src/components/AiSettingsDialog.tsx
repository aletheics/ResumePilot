import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Loader2, RefreshCw, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import { ProviderIcon } from '@/components/ProviderIcon';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { api, ApiError } from '@/lib/api';
import {
  PROVIDERS,
  detectProviderId,
  providerName,
  type ProviderId,
  type ProviderPreset,
} from '@/lib/providers';
import type { AiSettingsView } from '@/types/resume';

const FIELD_LABEL_CLASS = 'text-xs font-medium text-muted-foreground';

/**
 * AI 模型配置弹窗。
 * 编辑器里的 AI 助手和 AI 优化页共用同一份实现：
 * 以前助手里的「模型设置…」会跳到 /ai 页面，多一次路由跳转，简历不存在时还会走进「无权访问」，
 * 现在直接在当前页弹出，保存后立刻回调刷新模型状态。
 */
export function AiSettingsDialog({
  open,
  onOpenChange,
  settings,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  settings: AiSettingsView | null;
  onSaved: (next: AiSettingsView) => void;
}) {
  const [providerId, setProviderId] = useState<ProviderId>('deepseek');
  const [draftBaseUrl, setDraftBaseUrl] = useState(PROVIDERS[0]!.baseUrl);
  const [draftModel, setDraftModel] = useState('');
  const [draftApiKey, setDraftApiKey] = useState('');
  const [availableModels, setAvailableModels] = useState<string[]>([]);
  const [fetchingModels, setFetchingModels] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testStatus, setTestStatus] = useState<{ ok: boolean; message: string } | null>(null);
  const [saving, setSaving] = useState(false);

  const modelOptions = useMemo(
    () => Array.from(new Set([...availableModels, ...(draftModel ? [draftModel] : [])])),
    [availableModels, draftModel],
  );

  // 每次打开都按已保存的配置回填，避免上一次未保存的草稿残留
  useEffect(() => {
    if (!open) return;
    const savedBase = settings?.baseUrl || PROVIDERS[0]!.baseUrl;
    const savedModel = settings?.model ?? '';
    const pid = detectProviderId(savedBase);
    const preset = PROVIDERS.find((item) => item.id === pid);
    setProviderId(preset && preset.id !== 'custom' ? preset.id : 'custom');
    setDraftBaseUrl(savedBase);
    setDraftModel(savedModel);
    setDraftApiKey('');
    setAvailableModels(savedModel ? [savedModel] : []);
    setTestStatus(null);
  }, [open, settings?.baseUrl, settings?.model]);

  function chooseProvider(preset: ProviderPreset) {
    setProviderId(preset.id);
    setDraftBaseUrl(preset.baseUrl);
    // 不预设任何模型名：切换厂商后清空模型，等填写 API Key 后从接口获取或手动输入
    setDraftModel('');
    setAvailableModels([]);
    setTestStatus(null);
  }

  async function handleFetchModels() {
    const apiKey = draftApiKey.trim();
    if (!apiKey) {
      toast.error('请先输入 API Key，再获取模型列表');
      return;
    }
    if (!/^https?:\/\//.test(draftBaseUrl.trim())) {
      toast.error('请先填写正确的 Base URL');
      return;
    }
    setFetchingModels(true);
    try {
      // 始终使用用户当前输入的 API Key 拉取，不复用已保存的 Key
      const res = await api.fetchAiModels({ baseUrl: draftBaseUrl.trim(), apiKey });
      if (res.models.length === 0) {
        toast.info('接口返回的模型列表为空，可以手动输入模型名称');
      } else {
        setAvailableModels(res.models);
        if (!res.models.includes(draftModel)) setDraftModel(res.models[0] ?? '');
        try {
          // 缓存模型列表，供编辑器里的模型选择器使用
          localStorage.setItem(
            'resumepilot.ai.models',
            JSON.stringify({ baseUrl: draftBaseUrl.trim(), models: res.models }),
          );
        } catch {
          /* 本地存储不可用时忽略 */
        }
        toast.success(`已获取 ${res.models.length} 个可用模型`);
      }
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : '获取模型列表失败');
    } finally {
      setFetchingModels(false);
    }
  }

  async function handleTestConnection() {
    if (!draftBaseUrl.trim() || !draftModel.trim()) {
      toast.error('请先填写 Base URL 与模型名称');
      return;
    }
    if (!draftApiKey.trim() && !settings?.hasApiKey) {
      toast.error('请先填写 API Key');
      return;
    }
    setTesting(true);
    setTestStatus(null);
    try {
      const res = await api.testAiConnection({
        baseUrl: draftBaseUrl.trim(),
        model: draftModel.trim(),
        apiKey: draftApiKey.trim() || undefined,
      });
      setTestStatus({ ok: true, message: `连接成功，模型回复：${res.reply}` });
      toast.success('连接成功，模型可用');
    } catch (err) {
      const message = err instanceof ApiError ? err.message : '测试失败，请检查配置';
      setTestStatus({ ok: false, message });
      toast.error(message);
    } finally {
      setTesting(false);
    }
  }

  async function handleSave() {
    if (!/^https?:\/\//.test(draftBaseUrl.trim())) {
      toast.error('Base URL 需要以 http:// 或 https:// 开头');
      return;
    }
    if (!draftModel.trim()) {
      toast.error('请选择或填写模型名称');
      return;
    }
    setSaving(true);
    try {
      const saved = await api.saveAiSettings({
        baseUrl: draftBaseUrl.trim(),
        model: draftModel.trim(),
        apiKey: draftApiKey.trim() || undefined,
      });
      setDraftApiKey('');
      onSaved(saved.settings);
      onOpenChange(false);
      toast.success(
        `已保存，当前模型：${providerName(saved.settings.baseUrl)} · ${saved.settings.model}`,
      );
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : '保存 AI 配置失败');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="text-lg">AI 模型设置</DialogTitle>
          <DialogDescription className="text-xs leading-relaxed">
            支持 DeepSeek、通义千问、Kimi、智谱 GLM、MiniMax、豆包/火山方舟、OpenAI 以及任意 OpenAI
            兼容接口。API Key 只保存在你的服务端，不会回传给浏览器明文。
          </DialogDescription>
        </DialogHeader>

        {settings?.shared.enabled ? (
          <div className="rounded-xl border border-primary/20 bg-brand-light px-3.5 py-3 text-[11px] leading-relaxed text-muted-foreground">
            {settings.hasApiKey
              ? `你已配置自己的 Key，AI 功能优先走你的 Key；额度用完时会自动回落到平台共享模型 ${settings.shared.model}。`
              : `不填 Key 也能直接用：本次演示已开启平台共享模型 ${settings.shared.model}，今天还剩 ${settings.shared.remaining} / ${settings.shared.limit} 次。填写自己的 Key 后不受次数限制。`}
          </div>
        ) : null}

        <div className="space-y-4">
          <div>
            <p className="mb-2 text-xs font-medium text-muted-foreground">选择模型厂商</p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {PROVIDERS.map((preset) => {
                const active = providerId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => chooseProvider(preset)}
                    className={`rounded-xl border px-2.5 py-2 text-left transition-colors ${
                      active
                        ? 'border-primary bg-brand-soft text-primary'
                        : 'border-border bg-card text-foreground hover:border-primary/40 hover:bg-secondary/60'
                    }`}
                  >
                    <span className="flex items-center gap-1.5">
                      <span className="flex size-5 shrink-0 items-center justify-center rounded-md bg-secondary">
                        <ProviderIcon provider={preset.id} size={14} color={preset.color} />
                      </span>
                      <span className="min-w-0 truncate text-xs font-semibold">{preset.name}</span>
                    </span>
                    <span className="mt-1 block truncate text-[10px] text-muted-foreground">
                      {preset.hint}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="ai-base-url" className={FIELD_LABEL_CLASS}>
              Base URL
            </Label>
            <Input
              id="ai-base-url"
              value={draftBaseUrl}
              onChange={(event) => {
                setDraftBaseUrl(event.target.value);
                setTestStatus(null);
              }}
              placeholder="https://api.deepseek.com/v1"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="ai-key" className={FIELD_LABEL_CLASS}>
              API Key
            </Label>
            <Input
              id="ai-key"
              type="password"
              autoComplete="off"
              value={draftApiKey}
              onChange={(event) => {
                setDraftApiKey(event.target.value);
                setTestStatus(null);
              }}
              placeholder={
                settings?.hasApiKey ? `已保存（${settings.apiKeyPreview}），留空则不修改` : 'sk-...'
              }
            />
            <p className="text-[11px] leading-relaxed text-muted-foreground">
              Key 仅保存在服务端；填写后可点击下方「从接口获取模型列表」自动拉取可用模型。
            </p>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor="ai-model" className={FIELD_LABEL_CLASS}>
                模型
              </Label>
              <button
                type="button"
                onClick={() => void handleFetchModels()}
                disabled={fetchingModels || !draftApiKey.trim()}
                title={draftApiKey.trim() ? '从 /models 接口获取当前厂商可用模型' : '请先输入 API Key'}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-primary transition-colors hover:text-brand-hover disabled:cursor-not-allowed disabled:opacity-50"
              >
                {fetchingModels ? (
                  <Loader2 className="size-3 animate-spin" />
                ) : (
                  <RefreshCw className="size-3" />
                )}
                {fetchingModels ? '获取中…' : '从接口获取模型列表'}
              </button>
            </div>
            <Input
              id="ai-model"
              list="ai-model-options"
              value={draftModel}
              onChange={(event) => {
                setDraftModel(event.target.value);
                setTestStatus(null);
              }}
              placeholder="输入 API Key 后从接口获取，或手动填写模型名称"
            />
            <datalist id="ai-model-options">
              {modelOptions.map((name) => (
                <option key={name} value={name} />
              ))}
            </datalist>
            {modelOptions.length > 1 ? (
              <div className="flex flex-wrap gap-1.5 pt-0.5">
                {modelOptions.slice(0, 8).map((name) => (
                  <button
                    key={name}
                    type="button"
                    onClick={() => {
                      setDraftModel(name);
                      setTestStatus(null);
                    }}
                    className={`rounded-full border px-2 py-0.5 text-[10.5px] transition-colors ${
                      draftModel === name
                        ? 'border-primary bg-brand-light text-primary'
                        : 'border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground'
                    }`}
                  >
                    {name}
                  </button>
                ))}
              </div>
            ) : null}
          </div>

          {testStatus ? (
            <div
              className={`flex items-start gap-2 rounded-xl border px-3 py-2 text-[11.5px] leading-relaxed ${
                testStatus.ok
                  ? 'border-success/30 bg-mint-light text-success'
                  : 'border-destructive/25 bg-destructive/5 text-destructive'
              }`}
            >
              {testStatus.ok ? (
                <CheckCircle2 className="mt-0.5 size-3.5 shrink-0" />
              ) : (
                <XCircle className="mt-0.5 size-3.5 shrink-0" />
              )}
              <span className="break-all">{testStatus.message}</span>
            </div>
          ) : null}
        </div>

        <DialogFooter className="gap-2 sm:justify-between">
          <Button
            type="button"
            variant="outline"
            onClick={() => void handleTestConnection()}
            disabled={testing || saving}
          >
            {testing ? <Loader2 className="size-4 animate-spin" /> : <CheckCircle2 className="size-4" />}
            {testing ? '测试中…' : '测试连接'}
          </Button>
          <div className="flex gap-2">
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
              取消
            </Button>
            <Button type="button" disabled={saving} onClick={() => void handleSave()}>
              {saving ? '保存中…' : '保存并使用'}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
