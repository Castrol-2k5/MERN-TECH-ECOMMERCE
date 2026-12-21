import React from 'react';
import { AlertTriangle, RefreshCw, Home, WifiOff } from 'lucide-react';

const isNetworkOrChunkError = (error) => {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return true;
  const msg = String(error?.message || error || '');
  return /Failed to fetch dynamically imported module|Importing a module script failed|Loading chunk|Loading CSS chunk|NetworkError|Failed to fetch/i.test(msg);
};

export class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null, errorInfo: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('[TechOne ErrorBoundary] Bắt được lỗi unhandled trong component tree:', error, errorInfo);
    this.setState({ errorInfo });
  }

  handleReload = () => {
    window.location.reload();
  };

  handleGoHome = () => {
    window.location.href = '/';
  };

  render() {
    if (this.state.hasError) {
      const isOfflineError = isNetworkOrChunkError(this.state.error);
      return (
        <div className="min-h-[400px] flex items-center justify-center p-6 font-sans">
          <div
            className={`max-w-md w-full p-6 bg-slate-900 rounded-2xl shadow-2xl text-center space-y-4 border ${
              isOfflineError ? 'border-amber-500/30' : 'border-rose-500/30'
            }`}
          >
            <div
              className={`w-12 h-12 mx-auto rounded-2xl flex items-center justify-center border ${
                isOfflineError
                  ? 'bg-amber-500/10 border-amber-500/20 text-amber-400'
                  : 'bg-rose-500/10 border-rose-500/20 text-rose-400'
              }`}
            >
              {isOfflineError ? <WifiOff className="w-6 h-6" /> : <AlertTriangle className="w-6 h-6" />}
            </div>

            <div>
              <h2 className="text-base font-bold text-slate-100">
                {isOfflineError ? 'Mất kết nối mạng' : 'Đã xảy ra sự cố hiển thị'}
              </h2>
              <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
                {isOfflineError
                  ? 'Không thể tải trang do kết nối Internet bị gián đoạn. Vui lòng kiểm tra lại mạng rồi nhấn Thử lại.'
                  : 'Giao diện gặp lỗi không mong muốn. Vui lòng thử tải lại trang hoặc quay về trang chủ.'}
              </p>
            </div>

            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={this.handleReload}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all shadow-md cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>{isOfflineError ? 'Thử lại' : 'Tải lại trang'}</span>
              </button>
              <button
                type="button"
                onClick={this.handleGoHome}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer border border-slate-700"
              >
                <Home className="w-3.5 h-3.5" />
                <span>Về trang chủ</span>
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
