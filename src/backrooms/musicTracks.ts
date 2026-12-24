/**
 * 100x Cut Seam: set to `false` to disable the Retro CRT TV Jukebox & HUD Mini-Radio.
 */
export const ENABLE_RETRO_RADIO = true;

export interface MusicTrack {
  id: string;
  channel: string;
  title: string;
  artist: string;
  album: string;
  year: string;
  youtubeId: string;
  localFile: string;
  noteVi: string;
  noteEn: string;
}

export const BACKROOMS_MUSIC_TRACKS: readonly MusicTrack[] = [
  {
    id: 'handprint',
    channel: 'CH 01',
    title: 'Handprint',
    artist: 'Kane Parsons',
    album: 'The Backrooms OST',
    year: '2026',
    youtubeId: 'SInQ2F3QEy8',
    localFile: 'handprint.mp3',
    noteVi: 'Giai điệu tổng hợp đầy ám ảnh về dấu vết ký ức còn sót lại trong Complex.',
    noteEn: 'Haunting synth motif echoing lingering human traces left inside the Complex.',
  },
  {
    id: 'old-home',
    channel: 'CH 02',
    title: 'Old Home (Not Yet Built)',
    artist: 'Kane Parsons',
    album: 'The Backrooms OST',
    year: '2026',
    youtubeId: 'Uo0xZ6eVazs',
    localFile: 'old-home-not-yet-built.mp3',
    noteVi: 'Không gian kiến trúc chưa từng được xây dựng nhưng lại gợi cảm giác thân quen kỳ lạ.',
    noteEn: 'Uncanny architectural nostalgia for homes never quite finished in reality.',
  },
  {
    id: 'still-life',
    channel: 'CH 03',
    title: 'Still Life',
    artist: 'Kane Parsons',
    album: 'Found Footage #3 / OST',
    year: '2024',
    youtubeId: 'CxDjUTcaCDo',
    localFile: 'still-life.mp3',
    noteVi: 'Chủ đề âm nhạc gắn liền với thực thể Still Life trong Found Footage #3.',
    noteEn: 'Signature eerie theme tied to the Still Life sequence in Found Footage #3.',
  },
  {
    id: 'all-that-follows',
    channel: 'CH 04',
    title: 'All that follows is true',
    artist: 'The Caretaker',
    album: 'EATEOT · Stage 1 (B1)',
    year: '2016',
    youtubeId: 'g9U1BQoSDzw',
    localFile: 'all-that-follows-is-true.mp3',
    noteVi: 'Bản B1 mở đầu khúc hồi ức ballroom thập niên 1930 trước khi ký ức bắt đầu phai nhòa.',
    noteEn: 'Stage 1 B1 — warm 1930s ballroom nostalgia before memory begins to slip.',
  },
  {
    id: 'get-back-there',
    channel: 'CH 05',
    title: 'All you are going to want to do is get back there',
    artist: 'The Caretaker',
    album: 'An Empty Bliss Beyond This World',
    year: '2011',
    youtubeId: 'sxKeP_AD9L4',
    localFile: 'all-you-are-going-to-want-to-do-is-get-back-there.mp3',
    noteVi: 'Bản nhạc biểu tượng thường gắn liền với những bức ảnh liminal space đầu tiên.',
    noteEn: 'Iconic hauntological loop synonymous with the earliest liminal Backrooms lore.',
  },
  {
    id: 'back-there-benjamin',
    channel: 'CH 06',
    title: 'Back there Benjamin',
    artist: 'The Caretaker',
    album: 'EATEOT · Stage 3 (E1)',
    year: '2017',
    youtubeId: '6EA_-oFqMM8',
    localFile: 'back-there-benjamin.mp3',
    noteVi: 'Giai điệu lặp xoáy méo nhẹ của Stage 3 khi ranh giới thực tại và ký ức chồng chéo.',
    noteEn: 'Stage 3 E1 — warped, looping ballroom fragments as reality blurs with recall.',
  },
  {
    id: 'drifting-time',
    channel: 'CH 07',
    title: 'Drifting time misplaced',
    artist: 'The Caretaker',
    album: 'EATEOT · Stage 3 (F2)',
    year: '2017',
    youtubeId: '-O5eqmvDTxI',
    localFile: 'drifting-time-misplaced.mp3',
    noteVi: 'Thời gian trôi lạc nhịp giữa những căn phòng vàng vô tận không có đồng hồ.',
    noteEn: 'Stage 3 F2 — time unmoored inside endless clockless yellow corridors.',
  },
  {
    id: 'camaraderie',
    channel: 'CH 08',
    title: 'Camaraderie at arms length',
    artist: 'The Caretaker',
    album: 'An Empty Bliss Beyond This World',
    year: '2011',
    youtubeId: 'c8YNTtlOtC8',
    localFile: 'camaraderie-at-arms-length.mp3',
    noteVi: 'Khúc ca chậm rãi đầy u hoài khép lại chuyến hành trình qua 3 tầng Complex.',
    noteEn: 'Wistful, distant ballroom echo closing out the 3-level Complex exploration.',
  },
];
