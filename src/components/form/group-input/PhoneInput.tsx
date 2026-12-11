import React, { useState } from "react";
import { Select2 } from "@/components/ui/Select2";

interface CountryCode {
  code: string;
  label: string;
}

interface PhoneInputProps {
  countries: CountryCode[];
  placeholder?: string;
  onChange?: (phoneNumber: string) => void;
  selectPosition?: "start" | "end"; // New prop for dropdown position
}

const PhoneInput: React.FC<PhoneInputProps> = ({
  countries,
  placeholder = "+1 (555) 000-0000",
  onChange,
  selectPosition = "start",
}) => {
  const [selectedCountry, setSelectedCountry] = useState<string>("US");
  const [phoneNumber, setPhoneNumber] = useState<string>("+1");

  const countryCodes: Record<string, string> = countries.reduce(
    (acc, { code, label }) => ({ ...acc, [code]: label }),
    {}
  );

  const handleCountryChange = (newCountry: string) => {
    setSelectedCountry(newCountry);
    setPhoneNumber(countryCodes[newCountry] || "");
    if (onChange) {
      onChange(countryCodes[newCountry] || "");
    }
  };

  const handlePhoneNumberChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newPhoneNumber = e.target.value;
    setPhoneNumber(newPhoneNumber);
    if (onChange) {
      onChange(newPhoneNumber);
    }
  };

  const countryOptions = countries.map((c) => ({
    value: c.code,
    label: `${c.code} (${c.label})`,
  }));

  return (
    <div className="relative flex">
      {/* Dropdown position: Start */}
      {selectPosition === "start" && (
        <div className="absolute left-0 top-0 z-10 w-[95px]">
          <Select2
            value={selectedCountry}
            onValueChange={handleCountryChange}
            options={countryOptions}
            renderTrigger={(selected: any) => (
              <span className="font-semibold text-xs text-gray-700 dark:text-gray-300">
                {selected?.value || selectedCountry}
              </span>
            )}
            className="h-11 rounded-r-none border-0 border-r border-gray-200 bg-transparent px-2.5 py-0 focus:border-brand-300 focus:outline-hidden dark:border-gray-800"
            dropdownClassName="w-56"
          />
        </div>
      )}

      {/* Input field */}
      <input
        type="tel"
        value={phoneNumber}
        onChange={handlePhoneNumberChange}
        placeholder={placeholder}
        className={`dark:bg-dark-900 h-11 w-full ${
          selectPosition === "start" ? "pl-[104px]" : "pr-[104px]"
        } rounded-lg border border-gray-300 bg-transparent py-3 px-4 text-sm text-gray-800 shadow-theme-xs placeholder:text-gray-400 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800`}
      />

      {/* Dropdown position: End */}
      {selectPosition === "end" && (
        <div className="absolute right-0 top-0 z-10 w-[95px]">
          <Select2
            value={selectedCountry}
            onValueChange={handleCountryChange}
            options={countryOptions}
            renderTrigger={(selected: any) => (
              <span className="font-semibold text-xs text-gray-700 dark:text-gray-300">
                {selected?.value || selectedCountry}
              </span>
            )}
            className="h-11 rounded-l-none border-0 border-l border-gray-200 bg-transparent px-2.5 py-0 focus:border-brand-300 focus:outline-hidden dark:border-gray-800"
            dropdownClassName="right-0 left-auto w-56"
          />
        </div>
      )}
    </div>
  );
};

export default PhoneInput;
