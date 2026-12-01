import { Github, Scissors, Sparkles } from "lucide-react";
import { Badge } from "./ui/badge";

export const Header = () => {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-800 bg-black/40 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-accent/20 p-2 text-accent">
            <Scissors size={18} />
          </div>
          <div>
            <p className="text-sm text-slate-400">YouTube Clipper</p>
            <h1 className="text-lg font-semibold">ClipForge</h1>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <a className="text-sm text-slate-300 hover:text-white" href="#how-it-works">
            How it works
          </a>
          <Badge>MP4 · MKV · WebM</Badge>
          <a className="text-slate-400 hover:text-white" href="#" aria-label="GitHub">
            <Github size={16} />
          </a>
          <Sparkles size={16} className="text-accent" />
        </div>
      </div>
    </header>
  );
};
