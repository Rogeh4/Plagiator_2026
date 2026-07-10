import { UploadCloud } from 'lucide-react';
import { useDropzone } from 'react-dropzone';
import { useAppStore } from '../store/useAppStore';

export default function FileUploader({ onUploadStart, onUploadEnd }) {
  const uploadDbFile = useAppStore((state) => state.uploadDbFile);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    accept: {
      'text/x-python': ['.py'],
    },
    multiple: true,
    onDrop: async (acceptedFiles) => {
      if (acceptedFiles.length === 0) {
        console.info('FileUploader: no accepted files');
        return;
      }

      console.info('FileUploader: drop', acceptedFiles.map((file) => file.name));
      onUploadStart?.();

      try {
        for (const file of acceptedFiles) {
          await uploadDbFile(file);
        }
        console.info('FileUploader: upload complete');
      } catch (error) {
        console.error('FileUploader: upload failed', error);
      } finally {
        onUploadEnd?.();
      }
    },
  });

  return (
    <div
      {...getRootProps()}
      className="flex w-full cursor-pointer items-center justify-center gap-4 border-2 border-dashed border-slate-600 bg-slate-800/50 px-6 py-8 text-left transition-colors hover:bg-slate-700/50"
    >
      <input {...getInputProps()} />
      <UploadCloud className="shrink-0 text-emerald-500" size={28} />
      <div className="min-w-0">
        <div className="text-sm font-medium text-slate-200">
          {isDragActive
            ? 'Отпустите python-файлы для загрузки'
            : 'Перетащите python-файлы сюда или нажмите для выбора'}
        </div>
      </div>
    </div>
  );
}