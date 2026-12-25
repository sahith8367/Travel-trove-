import { useState, useEffect } from 'react';
import { getInitial } from '../../utils/format.js';

const SIZES = {
  xs: 'h-5 w-5 text-[10px] rounded-full',
  sm: 'h-7 w-7 text-xs rounded-full',
  md: 'h-10 w-10 text-sm rounded-xl',
  lg: 'h-16 w-16 text-2xl rounded-2xl',
};

export default function Avatar({ src, name = '', size = 'sm', className = '' }) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  const sizeCls = SIZES[size] || SIZES.sm;

  if (src && !failed) {
    return (
      <img
        src={src}
        alt={name ? `${name}'s avatar` : 'User avatar'}
        onError={() => setFailed(true)}
        className={`shrink-0 object-cover bg-brand-50 ring-1 ring-slate-200/80 ${sizeCls} ${className}`}
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center bg-gradient-to-br from-brand-500 to-brand-700 font-bold text-white ${sizeCls} ${className}`}
    >
      {getInitial(name)}
    </span>
  );
}
