import React, { FC, ReactNode } from "react";
import { twMerge } from "tailwind-merge";

interface LabelProps {
  htmlFor?: string;
  children: ReactNode;
  className?: string;
  required?: boolean;
}

const Label: FC<LabelProps> = ({ htmlFor, children, className, required }) => {
  const renderChildren = () => {
    if (typeof children === "string" && /\s*\*\s*$/.test(children)) {
      const base = children.replace(/\s*\*\s*$/, "");
      return (
        <>
          {base}
          <span className="ml-0.5 text-rose-500" aria-hidden="true">
            *
          </span>
        </>
      );
    }
    return (
      <>
        {children}
        {required ? (
          <span className="ml-0.5 text-rose-500" aria-hidden="true">
            *
          </span>
        ) : null}
      </>
    );
  };

  return (
    <label
      htmlFor={htmlFor}
      className={twMerge(
        // Default classes that apply by default
        "mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-400",

        // User-defined className that can override the default margin
        className
      )}
    >
      {renderChildren()}
    </label>
  );
};

export default Label;
