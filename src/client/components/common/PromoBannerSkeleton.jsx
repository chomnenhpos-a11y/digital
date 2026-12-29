export default function PromoBannerSkeleton() {
  return (
    <div className="relative h-[200px] sm:h-[240px] md:h-[280px] lg:h-[320px] w-full overflow-hidden rounded-xl bg-gray-200 p-4 sm:p-6 md:p-10 flex flex-col justify-center animate-pulse">
      <div className="h-5 w-24 rounded bg-gray-300 mb-3" />

      <div className="h-7 sm:h-8 w-3/4 rounded bg-gray-300" />

      <div className="mt-2 sm:mt-3 space-y-2 max-w-md">
        <div className="h-3.5 sm:h-4 w-full rounded bg-gray-300" />
        <div className="h-3.5 sm:h-4 w-5/6 rounded bg-gray-300" />
      </div>

      <div className="mt-4 sm:mt-6 h-9 sm:h-10 w-28 sm:w-32 rounded bg-gray-300" />
    </div>
  );
}
