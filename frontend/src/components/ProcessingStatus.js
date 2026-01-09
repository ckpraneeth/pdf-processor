import React from 'react';

const ProcessingStatus = ({ processing, status, error }) => {
  if (!processing && !error && !status) return null;

  return (
    <div style={{
      margin: '1rem 0',
      padding: '1rem',
      borderRadius: '8px',
      textAlign: 'center',
      fontSize: '1.1rem',
      fontWeight: '500',
      ...(processing && {
        background: '#e3f2fd',
        color: '#1565c0',
        border: '1px solid #bbdefb'
      }),
      ...(error && {
        background: '#ffebee',
        color: '#c62828',
        border: '1px solid #ffcdd2'
      })
    }}>
      {processing && (
        <div>
          <div style={{
            display: 'inline-block',
            width: '20px',
            height: '20px',
            border: '2px solid #bbdefb',
            borderTop: '2px solid #1565c0',
            borderRadius: '50%',
            animation: 'spin 1s linear infinite',
            marginRight: '10px'
          }}></div>
          {status}
        </div>
      )}
      
      {error && (
        <div>
          ❌ {error}
        </div>
      )}
      
      <style jsx>{`
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
};

export default ProcessingStatus;
