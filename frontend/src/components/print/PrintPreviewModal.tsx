import React, { useEffect, useState } from 'react';
import { useTranslation } from '@/i18n'

interface PrintPreviewModalProps {
  onClose: () => void;
  formData: any;
  file?: File | null;
}

export default function PrintPreviewModal({ onClose, formData, file }: PrintPreviewModalProps) {
  const { t } = useTranslation()
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const isPdf = file?.type === 'application/pdf' || file?.name?.endsWith('.pdf');
  const isImage = file?.type?.startsWith('image/');

  useEffect(() => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white dark:bg-earth-800 rounded-lg max-w-3xl w-full mx-4 p-6 max-h-[90vh] overflow-y-auto">
        <h2 className="text-2xl font-bold mb-4 text-earth-900 dark:text-earth-50">Print Preview</h2>

        <div className="grid grid-cols-2 gap-6 mb-6">
          <div className="bg-earth-50 dark:bg-earth-900 p-4 rounded-lg">
            <h3 className="font-semibold mb-3 text-earth-900 dark:text-earth-50">Job Details</h3>
            <div className="space-y-2 text-sm">
              <p><span className="text-earth-600 dark:text-earth-300">Name:</span> {formData.job_name}</p>
              <p><span className="text-earth-600 dark:text-earth-300">Pages:</span> {formData.pages}</p>
              <p><span className="text-earth-600 dark:text-earth-300">Copies:</span> {formData.copies}</p>
              <p><span className="text-earth-600 dark:text-earth-300">Total Pages:</span> {formData.pages * formData.copies}</p>
              <p><span className="text-earth-600 dark:text-earth-300">Color:</span> {formData.color_mode === 'color' ? 'Color' : 'Black & White'}</p>
              <p><span className="text-earth-600 dark:text-earth-300">Sides:</span> {formData.double_sided ? 'Double-sided' : 'Single-sided'}</p>
              {file && (
                <p><span className="text-earth-600 dark:text-earth-300">File Size:</span> {(file.size / (1024 * 1024)).toFixed(1)} MB</p>
              )}
            </div>
          </div>

          <div className="bg-earth-50 dark:bg-earth-800/20 border border-earth-200 dark:border-earth-700 p-4 rounded-lg">
            <h3 className="font-semibold mb-3 text-earth-900 dark:text-earth-50">Document Preview</h3>
            <div className="rounded overflow-hidden" style={{ minHeight: '16rem' }}>
              {previewUrl && isPdf ? (
                <iframe
                  src={previewUrl}
                  className="w-full border-0"
                  style={{ height: '24rem' }}
                  title="PDF Preview"
                />
              ) : previewUrl && isImage ? (
                <img
                  src={previewUrl}
                  alt="Document preview"
                  className="max-w-full max-h-96 mx-auto object-contain"
                />
              ) : (
                <div className="bg-white dark:bg-earth-800 border-2 border-dashed border-earth-300 dark:border-earth-500 rounded h-64 flex items-center justify-center text-earth-600 dark:text-earth-300">
                  <div className="text-center">
                    <p className="text-3xl mb-2">📄</p>
                    <p>{t('components.print.printPreview.noFileToPreview')}</p>
                    <p className="text-sm mt-2">{t('components.print.printPreview.uploadAPdfOrImage')}</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="flex gap-4">
          <button
            onClick={onClose}
            className="flex-1 px-4 py-2 border border-earth-300 dark:border-earth-500 rounded-lg text-earth-700 dark:text-earth-200 hover:bg-earth-50 dark:hover:bg-earth-700"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
