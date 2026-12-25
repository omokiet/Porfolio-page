// Every word the 3D place says. There are few on purpose: nothing in it is explained.

/** The camcorder writes this over the rented room, in every language. */
export const HOME_TITLE = 'My first ever home';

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
  previous: 'Bài trước',
  next: 'Bài sau',
  leaveTv: 'Rời tivi',
  noSignal: 'Không bắt được YouTube, nên tivi không có đài.',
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
  previous: 'Previous',
  next: 'Next',
  leaveTv: 'Leave the TV',
  noSignal: 'YouTube is out of reach, so nothing is on.',
  canvas: '3D scene: yellow rooms and one rented room with the light still on',
  credits: 'Credits',
  inspired: 'Inspired by The Backrooms (Found Footage) by Kane Pixels.',
};

export const backroomsText = (lang: 'vi' | 'en') => (lang === 'vi' ? VI : EN);
