import { useEffect, useRef } from 'react';
import { FileX2, RotateCcw, UploadCloud, X } from 'lucide-react';
import { useDropzone } from 'react-dropzone';
import ReactDiffViewer from 'react-diff-viewer-continued';
import { useAppStore } from '../store/useAppStore';

const API_BASE_URL = 'http://localhost:8000';

const dateFormatter = new Intl.DateTimeFormat('ru-RU', {
  dateStyle: 'medium',
  timeStyle: 'short',
});

const formatSize = (size) => {
  const value = Number(size) || 0;

  if (value >= 1024 * 1024) {
    return `${(value / (1024 * 1024)).toFixed(1)} MB`;
  }

  if (value >= 1024) {
    return `${(value / 1024).toFixed(1)} KB`;
  }

  return `${value} B`;
};

function CompareColumn({
  label,
  placeholder,
  selectedFile,
  selectedDbFileId,
  dbFiles,
  onSelectDbFile,
  onDropLocalFile,
  onClearFile,
}) {
  const dropzone = useDropzone({
    accept: {
      'text/x-python': ['.py'],
    },
    multiple: false,
    onDrop: async (acceptedFiles) => {
      if (acceptedFiles[0]) {
        await onDropLocalFile(acceptedFiles[0]);
      }
    },
  });

  if (selectedFile) {
    return (
      <div className="flex min-h-[600px] flex-col border border-slate-700 bg-slate-900 p-4">
        <div className="flex items-start justify-between gap-3 border-b border-slate-700 pb-4">
          <div>
            <div className="text-xs uppercase tracking-[0.25em] text-slate-500">{label}</div>
            <div className="mt-3 font-mono text-sm text-emerald-400">{selectedFile.name}</div>
            <div className="mt-2 text-sm text-slate-500">
              {selectedFile.source === 'db' ? 'Файл из Профиля' : 'Локальная загрузка'}
            </div>
          </div>
          <button
            type="button"
            onClick={onClearFile}
            className="inline-flex items-center justify-center border border-slate-700 bg-slate-800 p-2 text-slate-400 transition-colors hover:text-slate-200"
            aria-label="Очистить файл"
          >
            <X size={16} />
          </button>
        </div>

        <div className="mt-4 grid gap-3 text-sm text-slate-300">
          <div className="flex items-center justify-between gap-4 border-b border-slate-700 pb-3">
            <span className="text-slate-500">Размер</span>
            <span>{formatSize(selectedFile.size)}</span>
          </div>
          <div className="flex items-center justify-between gap-4 border-b border-slate-700 pb-3">
            <span className="text-slate-500">Дата</span>
            <span>{selectedFile.date ? dateFormatter.format(new Date(selectedFile.date)) : 'Неизвестно'}</span>
          </div>
          <div className="flex items-center justify-between gap-4">
            <span className="text-slate-500">Тип</span>
            <span className="uppercase tracking-[0.2em] text-slate-400">python</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-[600px] flex-col border border-slate-700 bg-slate-900 p-4">
      <label className="text-xs uppercase tracking-[0.25em] text-slate-500">{label}</label>
      <select
        value={selectedDbFileId ?? ''}
        onChange={async (event) => {
          const selectedDbFile = dbFiles.find((file) => String(file.id) === event.target.value);

          if (selectedDbFile) {
            await onSelectDbFile(selectedDbFile);
          }
        }}
        className="mb-4 mt-3 w-full rounded-md border border-slate-700 bg-slate-800 p-2 text-slate-200"
      >
        <option value="">Выберите файл из Профиля...</option>
        {dbFiles.map((file) => (
          <option key={file.id} value={file.id}>
            {file.name}
          </option>
        ))}
      </select>

      <div
        {...dropzone.getRootProps()}
        className="flex min-h-[450px] cursor-pointer items-center justify-center border-2 border-dashed border-slate-600 bg-slate-800/50 transition-colors hover:bg-slate-700/50"
      >
        <input {...dropzone.getInputProps()} />
        <div className="flex flex-col items-center gap-3 text-center text-slate-300">
          <UploadCloud className="text-emerald-500" size={28} />
          <div className="text-sm">ИЛИ перетащите новый файл сюда</div>
          <div className="text-xs text-slate-500">{placeholder}</div>
        </div>
      </div>
    </div>
  );
}

export default function CompareView() {
  const dbFiles = useAppStore((state) => state.dbFiles);
  const fetchDbFiles = useAppStore((state) => state.fetchDbFiles);
  const compareFileLeft = useAppStore((state) => state.compareFileLeft);
  const compareFileRight = useAppStore((state) => state.compareFileRight);
  const similarityScore = useAppStore((state) => state.similarityScore);
  const diffResult = useAppStore((state) => state.diffResult);
  const isComparing = useAppStore((state) => state.isComparing);
  const setCompareFileLeft = useAppStore((state) => state.setCompareFileLeft);
  const setCompareFileRight = useAppStore((state) => state.setCompareFileRight);
  const clearCompare = useAppStore((state) => state.clearCompare);
  const runComparison = useAppStore((state) => state.runComparison);
  const didRequestDbFiles = useRef(false);

  useEffect(() => {
    if (!didRequestDbFiles.current) {
      didRequestDbFiles.current = true;
      fetchDbFiles();
    }
  }, [fetchDbFiles]);

  useEffect(() => {
    if (compareFileLeft && compareFileRight && !diffResult && !isComparing) {
      runComparison();
    }
  }, [compareFileLeft, compareFileRight, diffResult, isComparing, runComparison]);

  const createLocalCompareFile = async (file) => ({
    id: globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(16).slice(2)}`,
    source: 'local',
    name: file.name,
    size: file.size,
    date: new Date().toISOString(),
    file,
    content: await file.text(),
  });

  const createDbCompareFile = async (dbFile) => {
    const response = await fetch(`${API_BASE_URL}/api/v1/files/${dbFile.id}`);

    if (!response.ok) {
      throw new Error('Failed to load file content');
    }

    const data = await response.json();

    return {
      id: data.id,
      dbId: data.id,
      source: 'db',
      name: data.filename,
      size: dbFile.size,
      date: dbFile.date,
      content: data.content,
    };
  };

  const compareContentLeft = compareFileLeft?.content ?? '';
  const compareContentRight = compareFileRight?.content ?? '';

  const showDiff = compareFileLeft && compareFileRight && !isComparing;
  const showLoading = compareFileLeft && compareFileRight && isComparing;
  const showColumns = !compareFileLeft || !compareFileRight;

  return (
    <div className="grid min-h-full grid-rows-[auto_minmax(0,1fr)] gap-6">
      <header className="flex items-center justify-between gap-4 border border-slate-700 bg-slate-900 px-5 py-4">
        <div>
          <div className="text-sm font-semibold uppercase tracking-[0.3em] text-slate-400">Сравнение</div>
          {similarityScore !== null ? (
            <div className="mt-2 text-2xl font-semibold text-emerald-500">
              Сходство: {similarityScore}%
            </div>
          ) : (
            <div className="mt-2 text-sm text-slate-500">Выберите файл из БД или загрузите новый</div>
          )}
        </div>
        <button
          type="button"
          onClick={clearCompare}
          className="inline-flex items-center gap-2 border border-slate-700 bg-slate-800 px-4 py-3 text-sm text-slate-200 transition-colors hover:bg-slate-700"
        >
          <RotateCcw size={16} />
          Очистить
        </button>
      </header>

      <section className="min-h-0">
        {showDiff ? (
          <div className="min-w-0 border border-slate-700 bg-slate-900">
            <ReactDiffViewer
              oldValue={compareContentLeft}
              newValue={compareContentRight}
              splitView
              useDarkTheme={true}
              hideLineNumbers={false}
            />
          </div>
        ) : showLoading ? (
          <div className="flex min-h-[600px] items-center justify-center border border-slate-700 bg-slate-900 text-slate-500">
            Идет сравнение...
          </div>
        ) : showColumns ? (
          <div className="grid min-h-[600px] grid-cols-2 gap-0 bg-slate-900">
            <CompareColumn
              label="Левая колонка"
              placeholder="Загрузите исходный файл"
              selectedFile={compareFileLeft}
              selectedDbFileId={compareFileLeft?.source === 'db' ? compareFileLeft.id : ''}
              dbFiles={dbFiles}
              onSelectDbFile={async (file) => setCompareFileLeft(await createDbCompareFile(file))}
              onDropLocalFile={async (file) => setCompareFileLeft(await createLocalCompareFile(file))}
              onClearFile={() => setCompareFileLeft(null)}
            />
            <CompareColumn
              label="Правая колонка"
              placeholder="Загрузите файл для проверки"
              selectedFile={compareFileRight}
              selectedDbFileId={compareFileRight?.source === 'db' ? compareFileRight.id : ''}
              dbFiles={dbFiles}
              onSelectDbFile={async (file) => setCompareFileRight(await createDbCompareFile(file))}
              onDropLocalFile={async (file) => setCompareFileRight(await createLocalCompareFile(file))}
              onClearFile={() => setCompareFileRight(null)}
            />
          </div>
        ) : null}
      </section>

      {showColumns ? (
        <div className="flex items-center gap-3 border border-slate-700 bg-slate-900 px-5 py-4 text-sm text-slate-500">
          <FileX2 size={16} />
          Поддерживаются выбор из БД и локальная загрузка в каждой колонке
        </div>
      ) : null}
    </div>
  );
}
