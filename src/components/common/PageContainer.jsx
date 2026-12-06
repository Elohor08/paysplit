export default function PageContainer({ children, className = "" }) {
  return (
    <div className={`mx-auto w-full max-w-[1440px] px-4 py-6 sm:px-9 ${className}`}>{children}</div>
  );
}