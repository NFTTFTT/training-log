import { Component, type ErrorInfo, type ReactNode } from 'react';
import { navigate } from '../router';

interface State { error: Error | null }

/** 某个画面出错时不白屏：说明一下，并给出去“备份和恢复”和回主菜单的路 */
export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error(error, info.componentStack);
  }

  private go(route: 'home' | 'backup') {
    navigate({ name: route });
    this.setState({ error: null });
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="crash" role="alert">
        <h1>这个画面出错了</h1>
        <p>记录还在平板上。可以先回主菜单；如果一直出错，可以去“备份和恢复”导出一份，或者用以前的备份恢复。</p>
        <div className="crash-actions">
          <button type="button" onClick={() => this.go('home')}>回主菜单</button>
          <button type="button" onClick={() => this.go('backup')}>去备份和恢复</button>
        </div>
      </div>
    );
  }
}
