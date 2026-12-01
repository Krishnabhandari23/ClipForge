import { VideoInfoResponse } from "@clipforge/shared";
import { Badge } from "./ui/badge";
import { Card } from "./ui/card";
import { formatClock } from "../lib/utils";

interface Props {
  video: VideoInfoResponse;
}

export const VideoMetadataCard = ({ video }: Props) => {
  return (
    <Card className="overflow-hidden">
      <div className="grid gap-4 md:grid-cols-[320px_1fr]">
        <div className="aspect-video bg-slate-950">
          {video.thumbnail ? <img src={video.thumbnail} alt={video.title} className="h-full w-full object-cover" /> : null}
        </div>
        <div className="p-4">
          <h2 className="line-clamp-2 text-xl font-semibold">{video.title}</h2>
          <p className="mt-1 text-sm text-slate-400">Video ID: {video.videoId}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Badge>Duration: {formatClock(video.duration, false)}</Badge>
            {video.fps ? <Badge>FPS: {video.fps}</Badge> : null}
            <Badge>{video.formats.length} formats</Badge>
          </div>
          <div className="mt-4">
            <p className="mb-2 text-sm text-slate-400">Available qualities</p>
            <div className="flex flex-wrap gap-2">
              {video.availableQualities.map((quality) => (
                <Badge key={quality}>{quality.toUpperCase()}</Badge>
              ))}
            </div>
          </div>
        </div>
      </div>
    </Card>
  );
};
