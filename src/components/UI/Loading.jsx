export default function Loading() {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-950/80 backdrop-blur-sm">
      <div className="flex flex-col items-center gap-4 animate-fade-in">
        <div className="relative">
          <div className="w-16 h-16 border-4 border-primary-200 dark:border-primary-900 rounded-full" />
          <div className="absolute top-0 left-0 w-16 h-16 border-4 border-transparent border-t-primary-500 rounded-full animate-spin" />
        </div>
        <p className="text-white font-medium text-lg">Carregando...</p>
      </div>
    </div>
  );
}

export function LoadingInline() {
  return (
    <div className="flex items-center justify-center py-12">
      <div className="relative">
        <div className="w-10 h-10 border-4 border-primary-200 dark:border-primary-800 rounded-full" />
        <div className="absolute top-0 left-0 w-10 h-10 border-4 border-transparent border-t-primary-500 rounded-full animate-spin" />
      </div>
    </div>
  );
}
