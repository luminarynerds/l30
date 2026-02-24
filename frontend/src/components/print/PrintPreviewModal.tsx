import React from 'react';

interface PrintPreviewModalProps {
  onClose: () => void;
  formData: any;
}

export default function PrintPreviewModal({ onClose, formData }: PrintPreviewModalProps) {
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg max-w-2xl w-full mx-4 p-6">
        <h2 className="text-2xl font-bold mb-4">Print Preview</h2>

        <div className="grid grid-cols-2 gap-6 mb-6">
          <div className="bg-earth-50 p-4 rounded-lg">
            <h3 className="font-semibold mb-3">Job Details</h3>
            <div className="space-y-2 text-sm">
              <p><span className="text-earth-600">Name:</span> {formData.job_name}</p>
              <p><span className="text-earth-600">Pages:</span> {formData.pages}</p>
              <p><span className="text-earth-600">Copies:</span> {formData.copies}</p>
              <p><span className="text-earth-600">Total Pages:</span> {formData.pages * formData.copies}</p>
              <p><span className="text-earth-600">Color:</span> {formData.color_mode === 'color' ? 'Color' : 'Black & White'}</p>
              <p><span className="text-earth-600">Sides:</span> {formData.double_sided ? 'Double-sided' : 'Single-sided'}</p>
            </div>
          </div>

          <div className="bg-blue-50 border border-blue-200 p-4 rounded-lg">
            <h3 className="font-semibold mb-3">Preview Document</h3>
            <div className="bg-white border-2 border-dashed border-earth-300 rounded h-64 flex items-center justify-center text-earth-600">
              <div className="text-center">
                <p className="text-3xl mb-2">📄</p>
                <p>Document Preview</p>
                <p className="text-sm mt-2">Upload file to see preview</p>
              </div>
            </div>
          </div>
        </div>

        <div className="flex gap-4">
          <button
            onClick={onClose}
            className="flex-1 px-4 py-2 border border-earth-300 rounded-lg text-earth-700 hover:bg-earth-50"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
