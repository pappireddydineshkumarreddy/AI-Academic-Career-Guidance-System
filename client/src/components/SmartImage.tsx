import { useEffect, useState } from 'react';

interface SmartImageProps {
  src: string;
  alt: string;
  fallbackSrc?: string;
  aspectClass?: string;
  imgClassName?: string;
  className?: string;
  width?: number;
  height?: number;
  eager?: boolean;
}

export default function SmartImage({
  src,
  alt,
  fallbackSrc = '/images/placeholders/campus-placeholder.webp',
  aspectClass = 'aspect-[16/9]',
  imgClassName = 'object-cover',
  className = '',
  width = 800,
  height = 450,
  eager = false
}: SmartImageProps) {
  const [imgSrc, setImgSrc] = useState(src || fallbackSrc);
  const [failedPrimary, setFailedPrimary] = useState(false);

  useEffect(() => {
    setImgSrc(src || fallbackSrc);
    setFailedPrimary(false);
  }, [src, fallbackSrc]);

  return (
    <div className={`relative overflow-hidden bg-[#070b20] ${aspectClass} ${className}`}>
      <img
        src={imgSrc}
        alt={alt}
        width={width}
        height={height}
        loading={eager ? 'eager' : 'lazy'}
        decoding="async"
        onError={() => {
          if (!failedPrimary && imgSrc !== fallbackSrc) {
            setFailedPrimary(true);
            setImgSrc(fallbackSrc);
          }
        }}
        className={`w-full h-full ${imgClassName} transition-opacity duration-300`}
      />
    </div>
  );
}
