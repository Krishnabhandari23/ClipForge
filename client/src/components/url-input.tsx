import { ClipboardPaste, Eraser, Search } from "lucide-react";
import { useState } from "react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Card } from "./ui/card";

interface UrlInputProps {
  value: string;
  loading: boolean;
  error?: string;
  onChange: (value: string) => void;
  onAnalyze: () => void;
  onClear: () => void;
}

export const UrlInput = ({ value, loading, error, onChange, onAnalyze, onClear }: UrlInputProps) => {
  const [pastePending, setPastePending] = useState(false);

  const handlePaste = async () => {
    try {
      setPastePending(true);
      const text = await navigator.clipboard.readText();
      onChange(text.trim());
    } finally {
      setPastePending(false);
    }
  };

  return (
    <Card className="p-4 md:p-5">
      <label className="mb-2 block text-sm font-medium text-slate-300">YouTube URL</label>
      <div className="flex flex-col gap-3 md:flex-row">
        <Input
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={(event) => event.key === "Enter" && onAnalyze()}
          placeholder="https://www.youtube.com/watch?v=..."
          className="h-12 flex-1 text-base"
        />
        <div className="flex gap-2">
          <Button variant="secondary" onClick={handlePaste} disabled={loading || pastePending}>
            <ClipboardPaste size={16} className="mr-2" />
            Paste
          </Button>
          <Button variant="outline" onClick={onClear} disabled={loading}>
            <Eraser size={16} className="mr-2" />
            Clear
          </Button>
          <Button onClick={onAnalyze} disabled={loading || !value.trim()}>
            <Search size={16} className="mr-2" />
            {loading ? "Analyzing..." : "Analyze Video"}
          </Button>
        </div>
      </div>
      {error ? <p className="mt-2 text-sm text-rose-400">{error}</p> : null}
    </Card>
  );
};
