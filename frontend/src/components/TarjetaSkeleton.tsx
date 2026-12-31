function TarjetaSkeleton() {
  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5 animate-pulse">
      <div className="flex items-start justify-between mb-3">
        <div>
          <div className="h-5 bg-gray-200 rounded w-3/4 mb-2"></div>
          <div className="h-4 bg-gray-200 rounded w-1/2"></div>
        </div>
        <div className="h-5 bg-gray-200 rounded w-20"></div>
      </div>
      <div className="h-10 bg-gray-200 rounded w-1/3 mb-2"></div>
      <div className="flex items-center gap-2 h-4">
        <div className="h-4 bg-gray-200 rounded w-16"></div>
        <div className="w-1 bg-gray-200 rounded"></div>
        <div className="h-4 bg-gray-200 rounded w-20"></div>
      </div>
      <div className="mt-3 h-8 bg-gray-200 rounded w-full"></div>
    </div>
  );
}

export default TarjetaSkeleton;