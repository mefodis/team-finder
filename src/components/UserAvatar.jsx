import { useState } from 'react';

export default function UserAvatar({ src, name = 'Игрок', className = '', fallback = '/strogo.jpg' }) {
  const [currentSrc, setCurrentSrc] = useState(src || fallback);

  return (
    <img
      src={currentSrc}
      alt={name}
      className={className}
      onError={() => {
        if (currentSrc !== fallback) {
          setCurrentSrc(fallback);
        }
      }}
    />
  );
}
