// Every word and link of the page. What the 3D place says lives in src/backrooms/text.ts.

const file = (name: string) => import.meta.env.BASE_URL + name;

export const NAME = 'Cao Võ Tuấn Kiệt';
export const LINKS = {
  email: 'kiettuanvocao2005@gmail.com',
  github: 'https://github.com/omokiet',
  linkedin: 'https://www.linkedin.com/in/võ-tuấn-kiệt-cao-a00160405/',
  cvDevops: file('cv-devops.pdf'),
  cvBackend: file('cv-backend.pdf'),
};

export interface Project {
  /** Also its anchor on the page. */
  id: string;
  title: string;
  vi: string;
  en: string;
  tools: string;
  ongoing?: true;
  /** A screenshot, 16:10. A project without one becomes a line of text under the pictures. */
  picture?: { src: string; vi: string; en: string };
  source?: string;
  download?: string;
}

export interface Paper {
  label: string;
  text: string;
  picture?: { src: string; alt: string; width: number; height: number };
}

/** Most important first: the first is hung largest, the next two smaller, the rest smaller still. */
export const PROJECTS: Project[] = [
  {
    id: 'uptime-guardian',
    title: 'Uptime Guardian',
    vi: 'Canh các dịch vụ web từ nhiều vùng cùng lúc, có thứ gì sập thì nhắn qua Telegram và không nhắn trùng. Lịch kiểm tra nằm trong Redis thay vì quét bảng dữ liệu. Có 171 bài kiểm thử, phủ 90% mã.',
    en: 'Watches web services from several regions at once and sends a Telegram message when one goes down, without repeating itself. Checks are scheduled in Redis instead of by scanning tables. It has 171 tests that cover 90% of the code.',
    tools: 'FastAPI, Redis, RabbitMQ, PostgreSQL, Prometheus, Docker',
    picture: { src: file('projects/uptime-guardian.webp'), vi: 'Bảng theo dõi của Uptime Guardian: bốn dịch vụ đang chạy, một dịch vụ đang sập', en: 'The Uptime Guardian dashboard: four services up, one down' },
    source: 'https://github.com/omokiet/Uptime-Guardian',
  },
  {
    id: 'password-manager',
    title: 'Zero-Knowledge Password Manager',
    vi: 'Két mật khẩu chạy ngay trên máy, có bản cho Windows, macOS và Linux. Mật khẩu chủ không được lưu ở đâu cả. Lõi viết bằng Rust, khóa dẫn xuất bằng Argon2id, dữ liệu mã hóa từng trang.',
    en: 'A password vault that runs on your own machine, on Windows, macOS and Linux. The master password is never stored anywhere. The core is written in Rust, with Argon2id key derivation and page-level encryption.',
    tools: 'Rust, Tauri v2, SQLCipher, React, TypeScript',
    picture: { src: file('projects/password-manager.webp'), vi: 'Màn hình mở khóa của trình quản lý mật khẩu', en: 'The unlock screen of the password manager' },
    source: 'https://github.com/omokiet/password-manager',
    download: 'https://github.com/omokiet/password-manager/releases',
  },
  {
    id: 'vul-scanner',
    title: 'Vul-Scanner',
    vi: 'Rà một trang web tìm chỗ hở: cổng đang mở, chứng chỉ SSL, header bảo mật, thư mục ẩn và tên miền phụ.',
    en: 'Looks a website over for weak spots: open ports, SSL certificates, security headers, hidden directories and subdomains.',
    tools: 'FastAPI, React, Docker, GitHub Actions',
    picture: { src: file('projects/vul-scanner.webp'), vi: 'Vul-Scanner báo hai cổng đang mở trên scanme.nmap.org', en: 'Vul-Scanner reporting two open ports on scanme.nmap.org' },
    source: 'https://github.com/omokiet/Vul-scanner',
  },
  {
    id: 'youth-portal',
    title: 'HCMUE Youth Portal',
    vi: 'Cổng quản lý hoạt động Đoàn - Hội của Trường Đại học Sư phạm TP.HCM: ngày tình nguyện, mượn phòng, báo cáo và phân quyền. Tôi làm cùng một nhóm sinh viên.',
    en: 'A portal for the Youth Union and Student Association of HCMC University of Education: volunteer days, room bookings, reports and permissions. I built it with a student team.',
    tools: 'Next.js, Express, PostgreSQL, Docker',
    picture: { src: file('projects/youth-portal.webp'), vi: 'Trang tin của HCMUE Youth Portal', en: 'The news page of the HCMUE Youth Portal' },
  },
  {
    id: 'legal-chatbot',
    title: 'Legal Chatbot (Nghị định 116)',
    vi: 'Trả lời sinh viên sư phạm về quyền lợi và nghĩa vụ theo Nghị định 116.',
    en: 'Answers student teachers about their rights and obligations under Decree 116.',
    tools: 'React, FastAPI, MongoDB, Docker, Nginx',
    picture: { src: file('projects/legal-chatbot.webp'), vi: 'Màn hình chào của chatbot với bốn câu hỏi gợi ý', en: 'The welcome screen of the chatbot with four suggested questions' },
  },
  {
    id: 'hemis',
    title: 'HEMIS HCMUE',
    vi: 'Kho dữ liệu giáo dục đại học của trường, 13 phân hệ và 253 bảng, làm trong kỳ thực tập ở Phòng Công nghệ Thông tin. Tôi tạo 55 bảng, viết và sửa 148 hàm PL/pgSQL.',
    en: 'The university\'s higher education data warehouse, 13 modules and 253 tables, from my internship at its IT office. I created 55 tables and wrote or revised 148 PL/pgSQL functions.',
    tools: 'PostgreSQL, PL/pgSQL, FastAPI, React',
  },
  {
    id: 'an-giang',
    title: 'An Giang Youth Volunteer Management',
    vi: 'Quản lý tình nguyện cho Tỉnh đoàn An Giang, 11 phân hệ. Tôi làm theo hợp đồng tự do.',
    en: 'Volunteer management for the An Giang Provincial Youth Union, 11 modules. A freelance contract.',
    tools: 'FastAPI, MongoDB, Celery, MinIO, Redis',
  },
  {
    id: 'postgraduate-admission',
    title: 'HCMUE Postgraduate Admission',
    vi: 'Đăng ký tuyển sinh sau đại học: nộp hồ sơ, đóng lệ phí trực tuyến, theo dõi xét tuyển.',
    en: 'Postgraduate admission: applications, online fee payment and the review that follows.',
    tools: 'FastAPI, PostgreSQL, React, Docker',
    ongoing: true,
  },
  {
    id: 'coffee-manager',
    title: 'Coffee Manager',
    vi: 'Quản lý quán cà phê: nhân sự, kho, đơn hàng và doanh thu.',
    en: 'Runs a coffee shop: staff, stock, orders and revenue.',
    tools: 'FastAPI, React, PostgreSQL, Docker, AWS EC2',
    source: 'https://github.com/MrT223/Coffee-Manager',
  },
];

export const TOOLS = [
  { vi: 'Ngôn ngữ', en: 'Languages', list: 'Python, TypeScript, JavaScript, SQL, Rust' },
  { vi: 'Đã học cơ bản', en: 'Basics only', list: 'C++, C#, PHP (Laravel)' },
  { vi: 'Backend', en: 'Backend', list: 'FastAPI, Node.js, Express, JWT, OAuth2, RBAC' },
  { vi: 'Dữ liệu', en: 'Data', list: 'PostgreSQL, MongoDB, Redis, SQLite, MySQL, SQL Server, Neo4j' },
  { vi: 'Giao diện', en: 'Interface', list: 'React, Next.js, Tauri, Tailwind CSS' },
  { vi: 'Triển khai', en: 'Deployment', list: 'Docker, Terraform, AWS, GitHub Actions, Nginx, Caddy, Linux' },
  { vi: 'Giám sát', en: 'Monitoring', list: 'Prometheus, Grafana, Loki' },
];

const VI = {
  nav: { label: 'Chính', projects: 'Dự án', about: 'Giới thiệu', contact: 'Liên hệ', other: 'English' },
  intro: 'Sinh viên năm 4 Công nghệ thông tin ở TP.HCM. Tôi dựng dịch vụ từ dòng code đầu tiên tới lúc chạy thật, và đang tìm chỗ thực tập hoặc fresher về DevOps, Backend.',
  see: 'Xem dự án',
  cvDevops: 'CV DevOps',
  cvBackend: 'CV Backend',
  write: 'Viết email',
  teaser: 'Trang này càng cuộn xuống càng lùi về trước. Dưới cùng là căn nhà đầu tiên của tôi.',
  source: 'Mã nguồn',
  download: 'Tải về',
  ongoing: 'đang làm',
  about: [
    'Tôi học ở Trường Đại học Sư phạm TP.HCM từ năm 2023. Cuối năm 2025 tôi thực tập 12 tuần ở Phòng Công nghệ Thông tin của trường, làm kho dữ liệu HEMIS, và viết tính năng cho HCMUE Youth Portal cùng một nhóm sinh viên. Giữa năm 2026 tôi làm backend tự do cho hệ thống tình nguyện của Tỉnh đoàn An Giang.',
    'Tôi quen tự đọc tài liệu, thích tự động hóa phần triển khai và giữ cơ sở dữ liệu gọn để bớt lỗi vặt.',
  ],
  papers: [
    { label: 'Học vấn', text: 'Công nghệ thông tin, Đại học Sư phạm TP.HCM, 2023-2027. Điểm trung bình 3,17/4.' },
    {
      label: 'Giải thưởng',
      text: 'Giải khuyến khích khối Phần mềm nguồn mở, Olympic Tin học Sinh viên Việt Nam 2025.',
      picture: {
        src: file('certs/olp-open-source-2025.webp'),
        alt: 'Chứng nhận Giải khuyến khích khối Phần mềm nguồn mở, Olympic Tin học Sinh viên Việt Nam 2025',
        width: 1600,
        height: 1132,
      },
    },
    { label: 'Tiếng Anh', text: 'B2, có Cambridge B2 First và VSTEP.' },
    { label: 'Chứng chỉ', text: 'Getting Started with DevOps on AWS. Của Google: Cloud Computing Fundamental, Basic of Cloud Compute, Gemini Certified Student và ba khóa AI Boost Bite. Tất cả trong năm 2025.' },
  ] as Paper[],
  contact: 'Có chỗ thực tập, fresher hay dự án về DevOps, Cloud, Backend thì viết cho tôi.',
  BACKROOMS: {
    floor: 'Sàn nhà kết thúc ở đây',
    below: 'Bên dưới còn một căn phòng.',
    fall: 'Rơi xuống',
    falling: 'Đang rơi…',
    failedTitle: 'Mất tín hiệu',
    failed: 'Không tải được cảnh 3D, hoặc trình duyệt này không vẽ được WebGL.',
    leave: 'Về portfolio',
  },
};

const EN: typeof VI = {
  nav: { label: 'Main', projects: 'Projects', about: 'About', contact: 'Contact', other: 'Tiếng Việt' },
  intro: 'Final-year IT student in Ho Chi Minh City. I take services from the first line of code to a real deployment, and I am looking for an internship or fresher role in DevOps or backend.',
  see: 'See the projects',
  cvDevops: 'DevOps CV',
  cvBackend: 'Backend CV',
  write: 'Email me',
  teaser: 'The further down you scroll, the further back this page goes. At the bottom is my very first home.',
  source: 'Source code',
  download: 'Download',
  ongoing: 'in progress',
  about: [
    'I have studied IT at Ho Chi Minh City University of Education since 2023. In late 2025 I did a 12-week internship at its IT office, working on the HEMIS data warehouse, and wrote features for the HCMUE Youth Portal with a student team. In mid-2026 I did freelance backend work on a volunteer management system for the An Giang Provincial Youth Union.',
    'I am used to learning from documentation, I like automating deployments, and I keep databases tidy so fewer small mistakes get through.',
  ],
  papers: [
    { label: 'Education', text: 'Information Technology, Ho Chi Minh City University of Education, 2023-2027. GPA 3.17/4.' },
    {
      label: 'Award',
      text: 'Consolation prize, Open Source track, Vietnam Collegiate Informatics Olympiad 2025.',
      picture: {
        src: file('certs/olp-open-source-2025.webp'),
        alt: 'Certificate of Consolation Prize, Open Source track, Vietnam Collegiate Informatics Olympiad 2025',
        width: 1600,
        height: 1132,
      },
    },
    { label: 'English', text: 'B2, with Cambridge B2 First and VSTEP.' },
    { label: 'Certificates', text: 'Getting Started with DevOps on AWS. From Google: Cloud Computing Fundamental, Basic of Cloud Compute, Gemini Certified Student and three AI Boost Bites. All in 2025.' },
  ],
  contact: 'If you have an internship, a fresher role or a project in DevOps, cloud or backend, write to me.',
  BACKROOMS: {
    floor: 'The floor ends here',
    below: 'There is one more room below.',
    fall: 'Fall through',
    falling: 'Falling…',
    failedTitle: 'Signal lost',
    failed: 'The 3D place could not be loaded, or this browser cannot draw WebGL.',
    leave: 'Back to the portfolio',
  },
};

export const getTranslations = (lang: 'vi' | 'en') => (lang === 'vi' ? VI : EN);
