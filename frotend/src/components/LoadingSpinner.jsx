
export default function LoadingSpinner({ size = 'md', className = '' }) {
  const sizeMap = {
    sm: 'w-1.5 h-8',
    md: 'w-1.5 h-11',
    lg: 'w-2 h-14',
  };

  const barSize = sizeMap[size] ?? sizeMap.md;

  return (
    <>
      <style>{`
        @keyframes afya-wave {
          0%, 100% {
            transform: scaleY(0.35);
            opacity: 0.45;
          }
          25% {
            transform: scaleY(0.8);
            opacity: 0.75;
          }
          50% {
            transform: scaleY(1);
            opacity: 1;
          }
          75% {
            transform: scaleY(0.8);
            opacity: 0.75;
          }
        }

        .animate-afya-wave {
          animation: afya-wave 0.85s ease-in-out infinite;
          transform-origin: center;
          will-change: transform, opacity;
        }
      `}</style>

      <div
        role="status"
        aria-label="Loading"
        className={`flex items-center justify-center gap-1 ${className}`}
      >
        {[0, 1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className={`bg-[#1B7A5E] rounded-full ${barSize} animate-afya-wave`}
            style={{
              animationDelay: `${i * 0.12}s`,
            }}
          />
        ))}
      </div>
    </>
  );
}
