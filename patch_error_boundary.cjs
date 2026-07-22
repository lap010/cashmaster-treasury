const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf-8');

const errorBoundaryCode = `
import React, { Component, ErrorInfo, ReactNode } from "react";

class ErrorBoundary extends Component<{ children: ReactNode }, { hasError: boolean, error: Error | null }> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("Uncaught error:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-rose-50 flex items-center justify-center p-4" dir="rtl">
          <div className="bg-white p-8 rounded-xl shadow-lg max-w-lg w-full text-center">
            <h1 className="text-2xl font-bold text-rose-600 mb-4">حدث خطأ غير متوقع</h1>
            <p className="text-slate-600 mb-4">نعتذر، لقد واجه النظام خطأ أثناء التشغيل.</p>
            <pre className="bg-slate-100 p-4 rounded text-left text-xs text-rose-500 overflow-auto max-h-40 mb-4">
              {this.state.error?.toString()}
            </pre>
            <button
              onClick={() => window.location.reload()}
              className="bg-rose-600 text-white px-6 py-2 rounded-lg font-bold hover:bg-rose-700"
            >
              إعادة تحميل الصفحة
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
`;

// Insert the ErrorBoundary class after imports
const lastImportIdx = code.lastIndexOf('import ');
const endOfLastImport = code.indexOf('\n', lastImportIdx) + 1;

code = code.slice(0, endOfLastImport) + errorBoundaryCode + code.slice(endOfLastImport);

// Wrap App content with ErrorBoundary
code = code.replace(
  'return (\\n    <GoogleOAuthProvider clientId={CLIENT_ID}>\\n      <MainApp />\\n    </GoogleOAuthProvider>\\n  );',
  'return (\\n    <ErrorBoundary>\\n      <GoogleOAuthProvider clientId={CLIENT_ID}>\\n        <MainApp />\\n      </GoogleOAuthProvider>\\n    </ErrorBoundary>\\n  );'
);

// If the regex replacement didn't work due to formatting differences, do a simpler replace
if (!code.includes('<ErrorBoundary>')) {
  code = code.replace(
    '<GoogleOAuthProvider clientId={CLIENT_ID}>',
    '<ErrorBoundary>\\n    <GoogleOAuthProvider clientId={CLIENT_ID}>'
  );
  code = code.replace(
    '</GoogleOAuthProvider>',
    '</GoogleOAuthProvider>\\n    </ErrorBoundary>'
  );
}

fs.writeFileSync('src/App.tsx', code);
