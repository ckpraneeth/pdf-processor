import React, { useState } from 'react';
import FileUpload from './components/FileUpload';
import ProcessingStatus from './components/ProcessingStatus';
import './App.css';

function App() {
  const [processing, setProcessing] = useState(false);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');

  const clearMessages = () => {
    setError('');
    setStatus('');
  };

  const handleProcessingStart = (message) => {
    setProcessing(true);
    setStatus(message);
    setError('');
  };

  const handleProcessingEnd = () => {
    setProcessing(false);
    setStatus('');
  };

  const handleError = (errorMessage) => {
    setProcessing(false);
    setError(errorMessage);
    setStatus('');
  };

  return (
    <div className="App">
      <header className="app-header">
        <h1>🔄 PDF Processor</h1>
        <p>Merge, Split, Compress & Convert your PDF files instantly</p>
      </header>

      <main className="app-main">
        <FileUpload 
          onProcessingStart={handleProcessingStart}
          onProcessingEnd={handleProcessingEnd}
          onError={handleError}
          clearMessages={clearMessages}
        />
        
        <ProcessingStatus 
          processing={processing}
          status={status}
          error={error}
        />
      </main>

      <footer className="app-footer">
        <p>Built with React & Flask | Secure client-side processing</p>
      </footer>
    </div>
  );
}

export default App;
