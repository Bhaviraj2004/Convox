import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown } from 'lucide-react';

interface SelectProps extends Omit<React.SelectHTMLAttributes<HTMLSelectElement>, 'onChange'> {
  value?: string;
  defaultValue?: string;
  onChange?: (e: any) => void;
  children: React.ReactNode;
}

export const Select: React.FC<SelectProps> = ({ value, defaultValue, onChange, className, children, ...props }) => {
  const [internalValue, setInternalValue] = useState(value !== undefined ? value : defaultValue);
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Sync internal state with prop value if controlled
  useEffect(() => {
    if (value !== undefined) {
      setInternalValue(value);
    }
  }, [value]);

  // Parse options from children
  const options: { value: string; label: string }[] = [];
  React.Children.forEach(children, (child) => {
    if (React.isValidElement(child) && child.type === 'option') {
      const el = child as any;
      options.push({
        value: el.props.value !== undefined ? el.props.value : el.props.children,
        label: el.props.children,
      });
    }
  });

  const selectedOption = options.find((opt) => opt.value === internalValue) || options[0];

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelect = (newValue: string) => {
    setInternalValue(newValue);
    if (onChange) {
      onChange({ target: { value: newValue } });
    }
    setIsOpen(false);
  };

  return (
    <div className="custom-select-container" ref={containerRef}>
      <div 
        className={`custom-select-trigger ${className || ''}`}
        onClick={() => setIsOpen(!isOpen)}
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            setIsOpen(!isOpen);
            e.preventDefault();
          }
        }}
      >
        <span>{selectedOption?.label}</span>
        <ChevronDown size={16} className={`custom-select-icon ${isOpen ? 'open' : ''}`} />
      </div>
      
      {isOpen && (
        <div className="custom-select-dropdown animate-fade-in">
          {options.map((opt) => (
            <div
              key={opt.value}
              className={`custom-select-option ${opt.value === internalValue ? 'selected' : ''}`}
              onClick={() => handleSelect(opt.value)}
            >
              {opt.label}
            </div>
          ))}
        </div>
      )}
      
      {/* Hidden native select for form submission compatibility if needed */}
      <select value={internalValue} onChange={(e) => handleSelect(e.target.value)} style={{ display: 'none' }} {...props}>
        {children}
      </select>
    </div>
  );
};
