from flask import Flask, request, send_file, jsonify, abort
from flask_cors import CORS
import PyPDF2
import fitz  # PyMuPDF
from PIL import Image
import io
import os
import uuid
from werkzeug.utils import secure_filename
import zipfile
import tempfile

app = Flask(__name__)
CORS(app)

# Configuration
app.config['MAX_CONTENT_LENGTH'] = 50 * 1024 * 1024  # 50MB max file size
app.config['UPLOAD_FOLDER'] = 'uploads'
ALLOWED_EXTENSIONS = {'pdf'}

# Create upload directory
os.makedirs(app.config['UPLOAD_FOLDER'], exist_ok=True)

def allowed_file(filename):
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS

def generate_unique_filename(filename):
    """Generate unique filename to avoid conflicts"""
    name, ext = os.path.splitext(secure_filename(filename))
    unique_id = str(uuid.uuid4())[:8]
    return f"{name}_{unique_id}{ext}"

@app.route('/')
def health_check():
    return jsonify({"status": "PDF Processor API is running!"})

@app.route('/merge-pdf', methods=['POST'])
def merge_pdfs():
    try:
        if 'files' not in request.files:
            return jsonify({'error': 'No files provided'}), 400
        
        files = request.files.getlist('files')
        
        if len(files) < 2:
            return jsonify({'error': 'At least 2 PDF files required for merging'}), 400
        
        # Validate all files
        for file in files:
            if not file or not allowed_file(file.filename):
                return jsonify({'error': 'All files must be PDF format'}), 400
        
        merger = PyPDF2.PdfMerger()
        
        # Add each PDF to merger
        for file in files:
            file.seek(0)  # Reset file pointer
            merger.append(file)
        
        # Create output file
        output = io.BytesIO()
        merger.write(output)
        merger.close()
        output.seek(0)
        
        return send_file(
            output,
            as_attachment=True,
            download_name='merged_document.pdf',
            mimetype='application/pdf'
        )
        
    except Exception as e:
        return jsonify({'error': f'Error merging PDFs: {str(e)}'}), 500

@app.route('/split-pdf', methods=['POST'])
def split_pdf():
    try:
        if 'file' not in request.files:
            return jsonify({'error': 'No file provided'}), 400
        
        file = request.files['file']
        
        if not file or not allowed_file(file.filename):
            return jsonify({'error': 'File must be PDF format'}), 400
        
        # Read PDF
        file.seek(0)
        reader = PyPDF2.PdfReader(file)
        
        if len(reader.pages) < 2:
            return jsonify({'error': 'PDF must have at least 2 pages to split'}), 400
        
        # Create zip file for multiple page outputs
        zip_buffer = io.BytesIO()
        
        with zipfile.ZipFile(zip_buffer, 'w', zipfile.ZIP_DEFLATED) as zip_file:
            for page_num, page in enumerate(reader.pages, 1):
                writer = PyPDF2.PdfWriter()
                writer.add_page(page)
                
                page_buffer = io.BytesIO()
                writer.write(page_buffer)
                page_buffer.seek(0)
                
                zip_file.writestr(f'page_{page_num}.pdf', page_buffer.getvalue())
        
        zip_buffer.seek(0)
        
        return send_file(
            zip_buffer,
            as_attachment=True,
            download_name='split_pages.zip',
            mimetype='application/zip'
        )
        
    except Exception as e:
        return jsonify({'error': f'Error splitting PDF: {str(e)}'}), 500

@app.route('/compress-pdf', methods=['POST'])
def compress_pdf():
    try:
        if 'file' not in request.files:
            return jsonify({'error': 'No file provided'}), 400
        
        file = request.files['file']
        
        if not file or not allowed_file(file.filename):
            return jsonify({'error': 'File must be PDF format'}), 400
        
        # Save uploaded file temporarily
        temp_input = tempfile.NamedTemporaryFile(delete=False, suffix='.pdf')
        file.save(temp_input.name)
        temp_input.close()
        
        # Open with PyMuPDF for compression
        doc = fitz.open(temp_input.name)
        
        # Create compressed output
        output_buffer = io.BytesIO()
        doc.save(output_buffer, garbage=4, deflate=True, clean=True)
        doc.close()
        
        # Cleanup temp file
        os.unlink(temp_input.name)
        
        output_buffer.seek(0)
        
        return send_file(
            output_buffer,
            as_attachment=True,
            download_name='compressed_document.pdf',
            mimetype='application/pdf'
        )
        
    except Exception as e:
        return jsonify({'error': f'Error compressing PDF: {str(e)}'}), 500

@app.route('/pdf-to-images', methods=['POST'])
def pdf_to_images():
    try:
        if 'file' not in request.files:
            return jsonify({'error': 'No file provided'}), 400
        
        file = request.files['file']
        
        if not file or not allowed_file(file.filename):
            return jsonify({'error': 'File must be PDF format'}), 400
        
        # Save uploaded file temporarily
        temp_input = tempfile.NamedTemporaryFile(delete=False, suffix='.pdf')
        file.save(temp_input.name)
        temp_input.close()
        
        # Convert PDF to images
        doc = fitz.open(temp_input.name)
        zip_buffer = io.BytesIO()
        
        with zipfile.ZipFile(zip_buffer, 'w', zipfile.ZIP_DEFLATED) as zip_file:
            for page_num in range(doc.page_count):
                page = doc[page_num]
                pix = page.get_pixmap(matrix=fitz.Matrix(2, 2))  # 2x scaling for better quality
                img_data = pix.tobytes("png")
                zip_file.writestr(f'page_{page_num + 1}.png', img_data)
        
        doc.close()
        os.unlink(temp_input.name)
        
        zip_buffer.seek(0)
        
        return send_file(
            zip_buffer,
            as_attachment=True,
            download_name='pdf_images.zip',
            mimetype='application/zip'
        )
        
    except Exception as e:
        return jsonify({'error': f'Error converting PDF to images: {str(e)}'}), 500

if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=5000)
