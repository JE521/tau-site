/* /music — track listing + custom hardware-styled player.
 *
 * Tracks come from src/lib/tracks.ts, which merges public/music/ (the actual
 * files) with src/data/tracks.json (titles + release dates). Drop a file
 * into public/music/ and it appears here at the bottom; add an entry in
 * tracks.json to give it a custom title and pin its order.
 */

import { PageHeader } from "@/components/PageHeader";
import { SoonCard } from "@/components/SoonCard";
import { MusicPlayer } from "@/components/MusicPlayer";
import { listTracks } from "@/lib/tracks";

export const metadata = { title: "/music — τ" };

export default function Music() {
  const tracks = listTracks();

  return (
    <>
      <PageHeader
        path="~/music"
        title="beets i made."
        blurb="all made with studio one 4 artist."
      />

      {tracks.length === 0 ? (
        <SoonCard editPath="public/music/">
          <p>
            no tracks yet. drop MP3 / OGG / WAV / FLAC / M4A files into{" "}
            <span className="text-purple">public/music/</span> and run{" "}
            <span className="text-purple">pnpm build</span>.
          </p>
        </SoonCard>
      ) : (
        <MusicPlayer tracks={tracks} />
      )}
    </>
  );
}
