import { SearchIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export const SearchInput = ({
  initialValue,
  placeholder,
  onSubmit,
  maxLength,
}: {
  initialValue: string;
  placeholder: string;
  onSubmit: (value: string) => void;
  maxLength?: number;
}) => {
  const [inputValue, setInputValue] = useState(initialValue);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setInputValue(initialValue);
  }, [initialValue]);

  const handleSubmit = () => onSubmit(inputValue.trim());

  return (
    <div className="flex gap-2">
      <Input
        type="search"
        ref={inputRef}
        className="h-12 text-base"
        placeholder={placeholder}
        value={inputValue}
        onChange={(e) => setInputValue(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && handleSubmit()}
        maxLength={maxLength}
        autoFocus
      />

      <Button onClick={handleSubmit} className="h-12 px-4 sm:px-6">
        <SearchIcon className="size-4 sm:mr-2" />

        <span className="max-sm:sr-only">Search</span>
      </Button>
    </div>
  );
};
