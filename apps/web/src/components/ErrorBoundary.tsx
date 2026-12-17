import { Component, type ErrorInfo, type ReactNode } from 'react';
import { RefreshCw, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';

/**
 * 全局兜底：任何一处渲染异常都不该让页面变成白屏。
 * 错误只记录到控制台，不向用户抛出技术细节；提供刷新和回首页两个出口。
 */
export class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state: { error: Error | null } = { error: null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[resumepilot] 页面渲染出错', error, info.componentStack);
  }

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;

    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background px-6 text-center">
        <div className="max-w-md space-y-2">
          <h1 className="text-lg font-semibold text-foreground">这个页面出了点问题</h1>
          <p className="text-sm leading-relaxed text-muted-foreground">
            你的简历数据已经保存在服务端，刷新后通常就能恢复。如果反复出现，可以先回到首页，或者把浏览器控制台的报错发给开发者。
          </p>
        </div>
        <div className="flex flex-wrap justify-center gap-2">
          <Button
            onClick={() => {
              this.setState({ error: null });
              window.location.reload();
            }}
          >
            <RefreshCw className="size-4" />
            刷新页面
          </Button>
          <Button variant="outline" onClick={() => window.location.assign('/')}>
            <RotateCcw className="size-4" />
            回到首页
          </Button>
        </div>
      </div>
    );
  }
}
