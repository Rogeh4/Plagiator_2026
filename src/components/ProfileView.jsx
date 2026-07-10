import { FolderOpen, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import FileUploader from './FileUploader';
import WorkspacePanel from './workspace/WorkspacePanel';
import { useAppStore } from '../store/useAppStore';

const dateFormatter = new Intl.DateTimeFormat('ru-RU', {
  dateStyle: 'medium',
  timeStyle: 'short',
});

const sizeFormatter = new Intl.NumberFormat('ru-RU', {
  style: 'unit',
  unit: 'byte',
  unitDisplay: 'narrow',
});

export default function ProfileView() {
  const dbFiles = useAppStore((state) => state.dbFiles);
  const fetchDbFiles = useAppStore((state) => state.fetchDbFiles);
  const deleteDbFile = useAppStore((state) => state.deleteDbFile);
  const [isUploading, setIsUploading] = useState(false);

  useEffect(() => {
    fetchDbFiles();
  }, [fetchDbFiles]);

  const handleDelete = async (fileId) => {
    await deleteDbFile(fileId);
  };

  return (
    <div className="grid min-h-full grid-rows-[auto_minmax(0,1fr)] gap-6">
      <WorkspacePanel
        title="Файлы профиля"
        description="Загрузка python-файлов через drag-and-drop или диалог выбора"
      >
        <FileUploader onUploadStart={() => setIsUploading(true)} onUploadEnd={() => setIsUploading(false)} />
      </WorkspacePanel>

      <WorkspacePanel
        title="Загруженные файлы"
        description="Локальный список файлов хранится в Zustand"
      >
        <div className="min-h-0 overflow-hidden border border-slate-700 bg-slate-900">
          <div className="overflow-auto">
            <table className="w-full border-collapse text-left">
              <thead className="sticky top-0 bg-slate-900">
                <tr className="border-b border-slate-700 text-xs uppercase tracking-[0.25em] text-slate-500">
                  <th className="px-4 py-3 font-medium">Имя файла</th>
                  <th className="px-4 py-3 font-medium">Размер</th>
                  <th className="px-4 py-3 font-medium">Дата загрузки</th>
                  <th className="px-4 py-3 font-medium">Действия</th>
                </tr>
              </thead>
              <tbody>
                {dbFiles.length === 0 ? (
                  <tr>
                    <td className="px-4 py-12" colSpan={4}>
                      <div className="flex flex-col items-center justify-center gap-3 text-center text-slate-500">
                        <FolderOpen className="text-slate-600" size={28} />
                        <div className="text-sm">Нет загруженных файлов</div>
                      </div>
                    </td>
                  </tr>
                ) : (
                  dbFiles.map((file) => (
                    <tr key={file.id} className="border-b border-slate-700 last:border-b-0">
                      <td className="px-4 py-4 font-mono text-sm text-emerald-400">{file.name}</td>
                      <td className="px-4 py-4 text-sm text-slate-300">
                        {file.size ? sizeFormatter.format(file.size) : '—'}
                      </td>
                      <td className="px-4 py-4 text-sm text-slate-300">
                        {file.date ? dateFormatter.format(new Date(file.date)) : '—'}
                      </td>
                      <td className="px-4 py-4">
                        <button
                          type="button"
                          onClick={() => handleDelete(file.id)}
                          className="inline-flex items-center gap-2 text-red-400 transition-colors hover:text-red-300"
                        >
                          <Trash2 size={16} />
                          <span className="text-sm">Удалить</span>
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          {isUploading ? (
            <div className="border-t border-slate-700 px-4 py-3 text-sm text-slate-500">Загрузка...</div>
          ) : null}
        </div>
      </WorkspacePanel>
    </div>
  );
}
