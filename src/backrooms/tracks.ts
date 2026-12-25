import type { ScreenId } from './place-data';

export interface Track {
  title: string;
  artist: string;
  youtubeId: string;
}

// The lost television plays what the owner of this place listens to now. The one at home plays the songs they picked for that room.
export const TRACKS: Record<ScreenId, readonly Track[]> = {
  lost: [
    { title: 'Handprint', artist: 'Kane Parsons', youtubeId: 'SInQ2F3QEy8' },
    { title: 'Old Home (Not Yet Built)', artist: 'Kane Parsons', youtubeId: 'Uo0xZ6eVazs' },
    { title: 'Still Life', artist: 'Kane Parsons', youtubeId: 'CxDjUTcaCDo' },
    { title: 'All that follows is true', artist: 'The Caretaker', youtubeId: 'g9U1BQoSDzw' },
    { title: 'All you are going to want to do is get back there', artist: 'The Caretaker', youtubeId: 'sxKeP_AD9L4' },
    { title: 'Back there Benjamin', artist: 'The Caretaker', youtubeId: '6EA_-oFqMM8' },
    { title: 'Drifting time misplaced', artist: 'The Caretaker', youtubeId: '-O5eqmvDTxI' },
    { title: 'Camaraderie at arms length', artist: 'The Caretaker', youtubeId: 'c8YNTtlOtC8' },
  ],
  home: [
    { title: 'Chuyện hoa sim', artist: 'Đan Nguyên', youtubeId: 'T7WjXf5k7Mg' },
    { title: 'Túy ca', artist: 'Đan Nguyên', youtubeId: 'QAAcn777b1A' },
    { title: 'Linh hồn tượng đá', artist: 'Đan Nguyên', youtubeId: '51RBrQBjIyo' },
  ],
};
