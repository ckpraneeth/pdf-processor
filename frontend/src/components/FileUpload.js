import React, { useState, useRef } from 'react';
import axios from 'axios';
import './FileUpload.css';

const FileUpload = ({ onProcessingStart, onProcessingEnd, onError, clearMessages }) => {
  const [files, setFiles] = useState([]);
  const [isDragActive, setIsDragActive] = useState(false);
  const fileInputRef = useRef(null);

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setIsDragActive(true);
    } else if (e.type === 'dragleave') {
      setIsDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(false);
    
    const droppedFiles = [...e.dataTransfer.files];
    const pdfFiles = droppedFiles.filter(file => file.type === 'application/pdf');
    
    if (pdfFiles.length !== droppedFiles.length) {
      onError('Only PDF files are allowed');
      return;
    }
    
    setFiles(pdfFiles);
    clearMessages();
  };

  const handleFileSelect = (e) => {
    const selectedFiles = [...e.target.files];
    setFiles(selectedFiles);
    clearMessages();
  };

  const removeFile = (index) => {
    const newFiles = files.filter((_, i) => i !== index);
    setFiles(newFiles);
  };

  const downloadFile = (blob, filename) => {
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  };

  const handleOperation = async (operation) => {
    if (files.length === 0) {
      onError('Please select at least one PDF file');
      return;
    }

    if (operation === 'merge' && files.length < 2) {
      onError('Please select at least 2 PDF files for merging');
      return;
    }

    if (operation !== 'merge' && files.length !== 1) {
      onError(`Please select exactly one PDF file for ${operation}`);
      return;
    }

    const formData = new FormData();
    
    if (operation === 'merge') {
      files.forEach(file => formData.append('files', file));
      onProcessingStart('Merging PDF files...');
    } else {
      formData.append('file', files[0]);
      onProcessingStart(`Processing PDF file...`);
    }

    try {
      const endpoints = {
        merge: '/merge-pdf',
        split: '/split-pdf',
        compress: '/compress-pdf',
        convert: '/pdf-to-images'
      };

      const response = await axios.post(endpoints[operation], formData, {
        responseType: 'blob',
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      const filename = {
        merge: 'merged_document.pdf',
        split: 'split_pages.zip',
        compress: 'compressed_document.pdf',
        convert: 'pdf_images.zip'
      };

      downloadFile(response.data, filename[operation]);
      onProcessingEnd();
      
    } catch (error) {
      if (error.response && error.response.data) {
        const reader = new FileReader();
        reader.onload = () => {
          try {
            const errorData = JSON.parse(reader.result);
            onError(errorData.error || 'Processing failed');
          } catch {
            onError('Processing failed. Please try again.');
          }
        };
        reader.readAsText(error.response.data);
      } else {
        onError('Network error. Please check your connection.');
      }
    }
  };

  return (
    <div className="file-upload-container">
      <div 
        className={`drop-zone ${isDragActive ? 'drag-active' : ''}`}
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
      >
        <div className="drop-zone-content">
          <div className="upload-icon">📄</div>
          <h3>Drop PDF files here or click to select</h3>
          <p>Support for multiple files • Maximum 50MB per file</p>
        </div>
        
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf"
          multiple
          onChange={handleFileSelect}
          style={{ display: 'none' }}
        />
      </div>

      {files.length > 0 && (
        <div className="selected-files">
          <h4>Selected Files ({files.length})</h4>
          <div className="file-list">
            {files.map((file, index) => (
              <div key={index} className="file-item">
                <div className="file-info">
                  <span className="file-name">{file.name}</span>
                  <span className="file-size">{(file.size / 1024 / 1024).toFixed(2)} MB</span>
                </div>
                <button 
                  className="remove-file"
                  onClick={() => removeFile(index)}
                  title="Remove file"
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {files.length > 0 && (
        <div className="operations">
          <h4>Choose Operation</h4>
          <div className="operation-buttons">
            <button 
              className="operation-btn merge-btn"
              onClick={() => handleOperation('merge')}
              disabled={files.length < 2}
              title="Combine multiple PDFs into one"
            >
              🔗 Merge PDFs
            </button>
            
            <button 
              className="operation-btn split-btn"
              onClick={() => handleOperation('split')}
              disabled={files.length !== 1}
              title="Split PDF into individual pages"
            >
              ✂️ Split PDF
            </button>
            
            <button 
              className="operation-btn compress-btn"
              onClick={() => handleOperation('compress')}
              disabled={files.length !== 1}
              title="Reduce PDF file size"
            >
              🗜️ Compress PDF
            </button>
            
            <button 
              className="operation-btn convert-btn"
              onClick={() => handleOperation('convert')}
              disabled={files.length !== 1}
              title="Convert PDF pages to images"
            >
              🖼️ To Images
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default FileUpload;


