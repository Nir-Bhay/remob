
import React, { useState, useCallback, useRef } from 'react';
import { removeBackground } from './services/geminiService';
import { fileToBase64 } from './utils/fileUtils';
import { UploadIcon, DownloadIcon, SparklesIcon, XCircleIcon } from './components/Icons';

// Define components outside the main App component to avoid re-creation on re-renders.

const Spinner: React.FC = () => (
  <div className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center rounded-lg">
    <div className="w-16 h-16 border-4 border-dashed rounded-full animate-spin border-violet-400"></div>
  </div>
);

interface ImageViewerProps {
  title: string;
  imageUrl: string;
}

const ImageViewer: React.FC<ImageViewerProps> = ({ title, imageUrl }) => (
  <div className="bg-gray-800 p-4 rounded-lg shadow-lg w-full flex flex-col items-center">
    <h3 className="text-lg font-semibold text-gray-300 mb-4">{title}</h3>
    <div className="w-full aspect-square rounded-md overflow-hidden bg-gray-700/50 flex items-center justify-center">
        <img src={imageUrl} alt={title} className="max-w-full max-h-full object-contain" />
    </div>
  </div>
);

interface ActionButtonProps {
    onClick: () => void;
    disabled?: boolean;
    children: React.ReactNode;
    className?: string;
}

const ActionButton: React.FC<ActionButtonProps> = ({ onClick, disabled, children, className = '' }) => (
    <button
        onClick={onClick}
        disabled={disabled}
        className={`inline-flex items-center justify-center gap-2 px-6 py-3 font-semibold text-white rounded-lg shadow-md transition-all duration-300 ease-in-out focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-gray-900 ${
            disabled
                ? 'bg-gray-600 cursor-not-allowed'
                : 'bg-violet-600 hover:bg-violet-700 focus:ring-violet-500'
        } ${className}`}
    >
        {children}
    </button>
);


export default function App() {
  const [originalImageFile, setOriginalImageFile] = useState<File | null>(null);
  const [originalImageUrl, setOriginalImageUrl] = useState<string | null>(null);
  const [processedImageUrl, setProcessedImageUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const cleanupUrls = useCallback(() => {
    if (originalImageUrl) {
      URL.revokeObjectURL(originalImageUrl);
    }
  }, [originalImageUrl]);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      cleanupUrls();
      setOriginalImageFile(file);
      setOriginalImageUrl(URL.createObjectURL(file));
      setProcessedImageUrl(null);
      setError(null);
    }
  };

  const handleRemoveBackground = async () => {
    if (!originalImageFile) return;

    setIsLoading(true);
    setError(null);
    setProcessedImageUrl(null);

    try {
      const { base64, mimeType } = await fileToBase64(originalImageFile);
      const resultBase64 = await removeBackground(base64, mimeType);
      setProcessedImageUrl(`data:image/png;base64,${resultBase64}`);
    } catch (err) {
      console.error(err);
      setError(err instanceof Error ? err.message : 'An unknown error occurred.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDownload = () => {
    if (!processedImageUrl) return;
    const link = document.createElement('a');
    link.href = processedImageUrl;
    link.download = 'background-removed.png';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };
  
  const resetState = () => {
      cleanupUrls();
      setOriginalImageFile(null);
      setOriginalImageUrl(null);
      setProcessedImageUrl(null);
      setError(null);
      setIsLoading(false);
      if (fileInputRef.current) {
          fileInputRef.current.value = '';
      }
  };

  return (
    <div className="min-h-screen bg-gray-900 text-white flex flex-col items-center p-4 sm:p-6 md:p-8">
      <div className="w-full max-w-5xl mx-auto">
        <header className="text-center mb-8">
          <h1 className="text-4xl sm:text-5xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-600">
            AI Background Remover
          </h1>
          <p className="mt-2 text-lg text-gray-400">
            Upload an image and let AI magically remove the background for you.
          </p>
        </header>

        <main className="bg-gray-900/50 backdrop-blur-sm p-6 rounded-2xl shadow-2xl border border-gray-700">
          {!originalImageUrl ? (
            <div
              className="border-2 border-dashed border-gray-600 rounded-xl p-12 text-center cursor-pointer hover:border-violet-400 hover:bg-gray-800/50 transition-all duration-300"
              onClick={() => fileInputRef.current?.click()}
            >
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileChange}
                accept="image/png, image/jpeg, image/webp"
                className="hidden"
              />
              <div className="flex flex-col items-center justify-center text-gray-400">
                <UploadIcon className="w-12 h-12 mb-4" />
                <p className="text-xl font-semibold">Click to upload an image</p>
                <p className="text-sm">or drag and drop it here</p>
                <p className="text-xs mt-2">(PNG, JPG, WEBP)</p>
              </div>
            </div>
          ) : (
            <div>
              {error && (
                <div className="bg-red-900/50 border border-red-700 text-red-300 px-4 py-3 rounded-lg mb-6 flex items-center gap-3">
                  <XCircleIcon className="w-5 h-5"/>
                  <span className="font-medium">{error}</span>
                </div>
              )}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <ImageViewer title="Original" imageUrl={originalImageUrl} />
                <div className="relative">
                  {processedImageUrl ? (
                    <ImageViewer title="Background Removed" imageUrl={processedImageUrl} />
                  ) : (
                    <div className="bg-gray-800 p-4 rounded-lg shadow-lg w-full flex flex-col items-center">
                        <h3 className="text-lg font-semibold text-gray-300 mb-4">Result</h3>
                        <div style={{ backgroundImage: `url("data:image/svg+xml,%3csvg width='100%25' height='100%25' xmlns='http://www.w3.org/2000/svg'%3e%3crect width='100%25' height='100%25' fill='none' rx='6' ry='6' stroke='%234B5563FF' stroke-width='2' stroke-dasharray='6%2c 12' stroke-dashoffset='0' stroke-linecap='square'/%3e%3c/svg%3e")`}} className="w-full aspect-square rounded-md flex items-center justify-center text-gray-500">
                            AI magic happens here
                        </div>
                    </div>
                  )}
                  {isLoading && <Spinner />}
                </div>
              </div>

              <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-4">
                 <ActionButton
                    onClick={handleRemoveBackground}
                    disabled={isLoading}
                >
                    <SparklesIcon className="w-5 h-5"/>
                    {isLoading ? 'Processing...' : 'Remove Background'}
                </ActionButton>
                {processedImageUrl && (
                    <ActionButton
                        onClick={handleDownload}
                        disabled={isLoading}
                    >
                        <DownloadIcon className="w-5 h-5"/>
                        Download PNG
                    </ActionButton>
                )}
                 <button onClick={resetState} className="text-gray-400 hover:text-white transition-colors">
                    Start Over
                 </button>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
