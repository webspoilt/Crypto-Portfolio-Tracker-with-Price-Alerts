import React from 'react';
import clsx from 'clsx';

const LoadingSpinner = ({ size = 'md', className = '' }) => {
  const sizeClasses = {
    sm: 'w-4 h-4 border-2',
    md: 'w-8 h-8 border-3',
    lg: 'w-12 h-12 border-4',
    xl: 'w-16 h-16 border-4',
  };

  return (
    <div className={clsx('flex items-center justify-center', className)}>
      <div
        className={clsx(
          'animate-spin rounded-full border-t-transparent border-blue-500',
          sizeClasses[size] || sizeClasses.md
        )}
        role="status"
        aria-label="Loading"
      />
    </div>
  );
};

export default LoadingSpinner;
