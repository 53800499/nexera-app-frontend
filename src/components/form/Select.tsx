import React from "react";
import { Select2, Select2Option, Select2Props } from "@/components/ui/Select2";

export interface Option {
  value: string;
  label: string;
}

export interface SelectProps {
  options?: Option[] | Select2Option[];
  placeholder?: string;
  onChange?: (value: string) => void;
  className?: string;
  defaultValue?: string;
  value?: string;
  disabled?: boolean;
  required?: boolean;
  name?: string;
  id?: string;
  children?: React.ReactNode;
}

export const Select: React.FC<SelectProps> = ({
  options,
  placeholder = "Select an option",
  onChange,
  className = "",
  defaultValue = "",
  value,
  children,
  ...rest
}) => {
  return (
    <Select2
      options={options as Select2Option[]}
      placeholder={placeholder}
      defaultValue={defaultValue}
      value={value}
      className={className}
      onValueChange={onChange}
      onChange={(e: any) => {
        if (onChange) {
          onChange(e?.target?.value ?? String(e));
        }
      }}
      {...rest}
    >
      {children}
    </Select2>
  );
};

export { Select2 };
export type { Select2Option, Select2Props };
export default Select;
