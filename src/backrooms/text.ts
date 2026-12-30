// Every word the 3D place says. There are few on purpose: nothing in it is explained.

/** The camcorder writes this over the rented room, in every language. */
export const HOME_TITLE = 'My very first home';

export type ChannelKind = 'snow' | 'bars' | 'standby' | 'note' | 'photos';

export interface TvChannel {
  code: string;
  kind: ChannelKind;
  title: string;
  lines: readonly string[];
  photo?: number;
}

const VI = {
  title: 'Nơi này đang cố nhớ',
  intro: 'Gần mặt đất nó nhớ sai. Càng xuống sâu càng đúng. Cứ đi theo những viên bi.',
  keys: 'WASD để đi, chuột để nhìn, giữ Shift để đi nhanh, E để dùng, Esc để quay lại đây.',
  touch: 'Kéo để nhìn, giữ nút bên dưới để đi, chạm vào thứ dùng được.',
  go: 'Bước vào',
  resume: 'Đi tiếp',
  leave: 'Về portfolio',
  tape: 'Lớp máy quay cũ',
  volume: 'Âm lượng',
  walk: 'Giữ để đi',
  loading: 'Đang rơi',
  use: { lost: 'Bật tivi', home: 'Bật tivi', bed: 'Nằm xuống' },
  previous: 'Kênh trước',
  next: 'Kênh sau',
  leaveTv: 'Rời tivi',
  channels: {
    lost: [
      { code: 'CH 00', kind: 'snow', title: 'Mất sóng', lines: ['KHÔNG CÓ TÍN HIỆU', 'ĐANG DÒ KÊNH…'] },
      { code: 'CH 03', kind: 'bars', title: 'Vạch màu phát sóng', lines: ['2007 · TP.HCM', '23:58 · TÍN HIỆU THỬ'] },
      { code: 'CH 07', kind: 'note', title: 'Băng ghi cũ', lines: ['Càng lớn lên, càng quên đi thời thơ ấu.', 'Hành lang dài hơn trí nhớ.', 'Thời gian không chừa một ai.'] },
    ],
    home: [
      { code: 'AV 1', kind: 'standby', title: 'Đầu đĩa chờ', lines: ['AV1 · CHỜ ĐĨA', '2007'] },
      { code: 'CH 01', kind: 'note', title: 'Nhật ký 2007', lines: ['Căn trọ đầu tiên.', 'Bố dậy lúc 6 giờ sáng để đi làm, mẹ dậy để đi chợ.', 'Bầu trời, không khí trong trí nhớ mang màu vàng, không chắc là do ký ức phai nhạt, hay là cái vàng của ánh mặt trời đã in đậm trong trí nhớ cả trước sự nhận thức.'] },
      { code: 'CH 02', kind: 'photos', photo: 0, title: 'Gia đình', lines: ['ALBUM · 1/3', 'CHƯA CÓ ẢNH'] },
      { code: 'CH 03', kind: 'photos', photo: 1, title: 'Ba mẹ', lines: ['ALBUM · 2/3', 'CHƯA CÓ ẢNH'] },
      { code: 'CH 04', kind: 'photos', photo: 2, title: 'Bản thân', lines: ['ALBUM · 3/3', 'CHƯA CÓ ẢNH'] },
    ],
  } as Record<'lost' | 'home', readonly TvChannel[]>,
  canvas: 'Cảnh 3D: những căn phòng vàng và một căn trọ còn sáng đèn',
  credits: 'Ghi công',
  inspired: 'Lấy cảm hứng từ The Backrooms (Found Footage) của Kane Pixels.',
};

const EN: typeof VI = {
  title: 'This place is trying to remember',
  intro: 'Near the surface it remembers wrong. The deeper you go, the more it gets right. Follow the marbles.',
  keys: 'WASD to walk, mouse to look, hold Shift to hurry, E to use things, Esc to come back here.',
  touch: 'Drag to look, hold the button below to walk, tap the things you can use.',
  go: 'Step in',
  resume: 'Keep walking',
  leave: 'Back to the portfolio',
  tape: 'Old camcorder look',
  volume: 'Volume',
  walk: 'Hold to walk',
  loading: 'Falling',
  use: { lost: 'Turn on the TV', home: 'Turn on the TV', bed: 'Lie down' },
  previous: 'Previous channel',
  next: 'Next channel',
  leaveTv: 'Leave the TV',
  channels: {
    lost: [
      { code: 'CH 00', kind: 'snow', title: 'No signal', lines: ['NO SIGNAL', 'TUNING…'] },
      { code: 'CH 03', kind: 'bars', title: 'Test card', lines: ['2007 · HCMC', '23:58 · TEST SIGNAL'] },
      { code: 'CH 07', kind: 'note', title: 'Old tape', lines: ['The older I get, the more of childhood slips away.', 'The corridor is longer than memory.', 'Time spares no one.'] },
    ],
    home: [
      { code: 'AV 1', kind: 'standby', title: 'Standby', lines: ['AV1 · NO DISC', '2007'] },
      { code: 'CH 01', kind: 'note', title: '2007 note', lines: ['My very first home.', 'Dad woke at 6 a.m. for work, Mom woke to go to the market.', 'The sky and the air in memory are yellow, and I am not sure if it is memory fading or the gold of sunlight etched in before I even knew how to remember.'] },
      { code: 'CH 02', kind: 'photos', photo: 0, title: 'Family', lines: ['ALBUM · 1/3', 'NO PHOTOS'] },
      { code: 'CH 03', kind: 'photos', photo: 1, title: 'Parents', lines: ['ALBUM · 2/3', 'NO PHOTOS'] },
      { code: 'CH 04', kind: 'photos', photo: 2, title: 'Me', lines: ['ALBUM · 3/3', 'NO PHOTOS'] },
    ],
  },
  canvas: '3D scene: yellow rooms and one rented room with the light still on',
  credits: 'Credits',
  inspired: 'Inspired by The Backrooms (Found Footage) by Kane Pixels.',
};

export const backroomsText = (lang: 'vi' | 'en') => (lang === 'vi' ? VI : EN);
