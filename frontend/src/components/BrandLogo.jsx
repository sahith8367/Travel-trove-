export default function BrandLogo({ size = 'md', className = '' }) {
  const sizeCls = {
    sm: 'text-[15px] tracking-[0.14em]',
    md: 'text-[17px] tracking-[0.15em]',
    lg: 'text-[22px] tracking-[0.16em]',
  }[size] || 'text-[17px] tracking-[0.15em]';

  return (
    <span
      className={`inline-flex items-baseline leading-none uppercase select-none ${sizeCls} ${className}`}
    >
      <span className="font-extrabold text-brand-900">Travel</span>
      <span className="font-normal text-brand-600">Trove</span>
      <span className="ml-[1px] font-extrabold text-accent-500" aria-hidden="true">.</span>
    </span>
  );
}
