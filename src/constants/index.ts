import { Settings, Palette, Database, Lock, Rocket, Mail } from 'lucide-react';
import { GithubLogo, LinkedinLogo } from 'phosphor-react';

const TECH_STACK_CORE = [
  { name: 'JavaScript', slug: 'javascript' },
  { name: 'TypeScript', slug: 'typescript' },
  { name: 'Python', slug: 'python' },
  { name: 'Go', slug: 'go' },
  { name: 'Rust', slug: 'rust' },
  { name: 'C++', slug: 'cplusplus' },
  { name: 'C#', slug: 'dotnet' },
  { name: 'React', slug: 'react' },
  { name: 'Next.js', slug: 'nextdotjs' },
  { name: 'Tauri', slug: 'tauri' },
  { name: 'FastAPI', slug: 'fastapi' },
  { name: 'PHP', slug: 'php' },
  { name: 'Laravel', slug: 'laravel' },
  { name: 'MongoDB', slug: 'mongodb' },
  { name: 'PostgreSQL', slug: 'postgresql' },
  { name: 'SQLite', slug: 'sqlite' },
  { name: 'Redis', slug: 'redis' },
  { name: 'Docker', slug: 'docker' },
  { name: 'Kubernetes', slug: 'kubernetes' },
  { name: 'Terraform', slug: 'terraform' },
  { name: 'Jenkins', slug: 'jenkins' },
  { name: 'GitHub Actions', slug: 'githubactions' },
  { name: 'Prometheus', slug: 'prometheus' },
  { name: 'Grafana', slug: 'grafana' },
  { name: 'Loki', slug: 'grafanaloki' },
  { name: 'Nginx', slug: 'nginx' },
  { name: 'Caddy', slug: 'caddy' },
  { name: 'Linux', slug: 'linux' },
  { name: 'Git', slug: 'git' }
];

const CERTIFICATES_SHARED = [
  { id: 1, title: 'Basic of Cloud Compute', organization: 'Google', year: '2025' },
  { id: 2, title: 'Cloud Computing Fundamental', organization: 'Google', year: '2025' },
  { id: 3, title: 'Getting Started with DevOps on AWS', organization: 'AWS', year: '2025' },
  { id: 4, title: 'AI Boost Bite: Your Personal AI Study Partner', organization: 'Google', year: '2025' },
  { id: 5, title: 'AI Boost Bite: Presentation Script with Gemini', organization: 'Google', year: '2025' },
  { id: 6, title: 'AI Boost Bite: Project Notebooks', organization: 'Google', year: '2025' },
  { id: 7, title: 'Gemini Certified Student', organization: 'Google', year: '2025' },
  { id: 8, title: 'Hackathon Consolation Prize - Open Source Track 2025', organization: 'National IT Club', year: '2025' },
];

export const CONTACT_DATA = {
  email: 'kiettuanvocao2005@gmail.com',
  links: [
    { label: 'GitHub', url: 'https://github.com/omokiet', icon: GithubLogo },
    { label: 'LinkedIn', url: 'https://www.linkedin.com/in/võ-tuấn-kiệt-cao-a00160405/', icon: LinkedinLogo },
    { label: 'Email', url: 'mailto:kiettuanvocao2005@gmail.com', icon: Mail },
  ],
};

export interface ProjectItem {
  id: number;
  title: string;
  category: string;
  subtitle: string;
  description: string;
  image: string;
  tags: string[];
  link: string;
  github: string;
  status: 'completed' | 'in-progress';
  placeholderMeta?: {
    label: string;
    tone: 'steel' | 'amber';
    lines: string[];
  };
}

export const getTranslations = (lang: 'vi' | 'en') => {
  const isVi = lang === 'vi';
  
  return {
    STATIC: {
      systemOnline: isVi ? 'Hệ thống trực tuyến' : 'System Online',
      building: isVi ? 'XÂY DỰNG' : 'BUILDING',
      scalable: isVi ? 'HỆ THỐNG' : 'SCALABLE',
      systems: isVi ? 'MỞ RỘNG.' : 'SYSTEMS.',
      iam: isVi ? 'Tôi là' : 'I am',
      deploymentsBtn: isVi ? 'Dự án' : 'Deployments',
      contactBtn: isVi ? 'Liên hệ' : 'Initialize Contact',
      downloadCvDevops: isVi ? 'CV DevOps' : 'DevOps CV',
      downloadCvBackend: isVi ? 'CV Backend' : 'Backend CV',
      loadingInfra: 'Profile loaded:',
      protocolsOk: 'Stack: Go · Python · TypeScript',
      dbOk: 'Focus: DevOps · Backend · Cloud',
      securityOk: 'Status: Open to Intern / Fresher',
      year: isVi ? 'Năm' : 'Year',
      gpaPrefix: isVi ? 'Điểm trung bình' : 'GPA',
      
      aboutLabel: isVi ? '01 // GIỚI THIỆU' : '01 // ABOUT',
      aboutTitle1: isVi ? 'Đôi nét' : 'A bit',
      aboutTitle2: isVi ? 'tôi.' : 'me.',
      aboutWith: isVi ? 'về' : 'about',
      coreStrengths: isVi ? 'Điểm mạnh' : 'Strengths',
      educationLbl: isVi ? 'Học vấn' : 'Education',
      majorLbl: isVi ? 'Chuyên ngành' : 'Major',
      
      skillsLabel: isVi ? '02 // KỸ NĂNG' : '02 // SKILLS',
      skillsTitle1: isVi ? 'Kỹ năng' : 'Technical',
      skillsTitle2: isVi ? 'Chính.' : 'Skills.',
      
      techLabel: isVi ? '03 // CÔNG NGHỆ' : '03 // TECH STACK',
      techTitle1: isVi ? 'Công nghệ' : 'Tech',
      techTitle2: isVi ? 'Đã dùng.' : 'Stack.',
      techDesc: isVi
        ? 'Các ngôn ngữ, framework và công cụ tôi đã dùng trong dự án cá nhân và trường học.'
        : 'Languages, frameworks, and tools used across personal and university projects.',
      
      projectsLabel: isVi ? '04 // DỰ ÁN' : '04 // PROJECTS',
      projectsTitle1: isVi ? 'Dự án' : 'Selected',
      projectsTitle2: isVi ? 'Thực tế.' : 'Projects.',
      visitSite: isVi ? 'Truy cập Website' : 'Visit Site',
      inProgress: isVi ? 'Đang phát triển' : 'In Progress',
      completed: isVi ? 'Đã hoàn thành' : 'Completed',
      filterAll: isVi ? 'Tất cả' : 'All',
      filterInfraSec: isVi ? 'DevOps & Bảo mật' : 'DevOps & Security',
      filterWebAi: isVi ? 'Web & Hệ thống' : 'Web & Systems',
      
      certLabel: isVi ? '05 // CHỨNG CHỈ' : '05 // CERTIFICATES',
      certTitle1: isVi ? 'Chứng chỉ &' : 'Certificates &',
      certTitle2: isVi ? 'Thành tựu.' : 'Awards.',

      contactLabel: isVi ? '06 // LIÊN HỆ' : '06 // CONTACT',
      contactTitle1: isVi ? 'Kết nối &' : 'Get In',
      contactTitle2: isVi ? 'Hợp tác.' : 'Touch.',
      contactDesc: isVi
        ? 'Sẵn sàng trao đổi về cơ hội thực tập, fresher hoặc dự án liên quan đến DevOps, Cloud và Backend.'
        : 'Open to internship, fresher roles, and collaborations in DevOps, Cloud, and Backend engineering.',
    },
    USER_INFO: {
      name: 'Cao Võ Tuấn Kiệt',
      nickname: 'kietcvt',
      status: isVi ? 'Đang học hỏi...' : 'Learning...',
      headline: isVi ? 'Xin chào, tôi là' : 'Hello, I am',
      gpa: '3.17',
      year: '4',
      passions: 'DevOps | Backend | Cloud | Database',
      full_name: 'Cao Võ Tuấn Kiệt',
      role_desc: isVi
        ? 'Sinh viên năm 4 CNTT | Định hướng DevOps & Backend'
        : 'Final-year IT Student | DevOps & Backend Focus',
      about_text: isVi
        ? 'Sinh viên năm 4 ngành Công nghệ thông tin tại Trường Đại học Sư phạm TP.HCM (2023–2027). Đang học và thực hành xây dựng, triển khai hệ thống thực tế qua các dự án cá nhân và trường học, trọng tâm vào DevOps và Backend.'
        : 'Final-year IT student at Ho Chi Minh City University of Education (2023–2027). Learning and practicing building and deploying real-world services through university and personal projects, focused on DevOps and Backend.',
      about_strengths: isVi
        ? 'Quen tự đọc tài liệu và dựng dịch vụ từ code đến deploy. Quan tâm đến tự động hóa CI/CD, vận hành ổn định và thiết kế cơ sở dữ liệu rõ ràng để giảm lỗi vặt.'
        : 'Comfortable reading docs and taking services from code to deployment. Focused on CI/CD automation, reliable operations, and clean database design to minimize manual errors.',
      education: isVi ? 'Đại học Sư phạm TP.HCM 2023-2027' : 'Ho Chi Minh City University of Education 2023-2027',
      major: 'DevOps / Cloud & Backend Engineering',
      languages: 'Python, Go, Rust, TypeScript, C/C++, SQL',
      cvUrl: '/Porfolio-page/cv-devops.pdf',
      cvBackendUrl: '/Porfolio-page/cv-backend.pdf',
    },
    NAV_LINKS: [
      { label: isVi ? 'Giới thiệu' : 'About', href: '#about' },
      { label: isVi ? 'Kỹ năng' : 'Skills', href: '#skills' },
      { label: isVi ? 'Dự án' : 'Projects', href: '#projects' },
      { label: isVi ? 'Chứng chỉ' : 'Certificates', href: '#certificates'},
    ],
    SKILLS_DATA: [
      {
        id: 1,
        title: 'Backend Development',
        description: isVi 
          ? 'Xây dựng RESTful API với xác thực JWT, tích hợp thanh toán trực tuyến, dùng Redis để caching và tối ưu các truy vấn dữ liệu thường gặp.'
          : 'Build RESTful APIs with JWT authentication, integrate online payments, use Redis for caching, and optimize common database queries.',
        icon: Settings,
        tags: ['FastAPI', 'Go', 'Python', 'PostgreSQL', 'Redis'],
      },
      {
        id: 2,
        title: 'Frontend Development',
        description: isVi
          ? 'Xây dựng giao diện responsive bằng React/Next.js và TypeScript, quản lý trạng thái cơ bản và giữ trải nghiệm tải trang gọn nhẹ.'
          : 'Build responsive interfaces with React/Next.js and TypeScript, manage client state, and keep page loads lightweight.',
        icon: Palette,
        tags: ['React', 'Next.js', 'TypeScript', 'Tailwind CSS', 'Material-UI'],
      },
      {
        id: 3,
        title: 'Database & ORM',
        description: isVi
          ? 'Thiết kế mô hình dữ liệu quan hệ và phi quan hệ, viết truy vấn SQL và quản lý schema/migration thông qua ORM.'
          : 'Design relational and non-relational data models, write SQL queries, and manage schemas/migrations through ORMs.',
        icon: Database,
        tags: ['PostgreSQL', 'MongoDB', 'Redis', 'SQL Server', 'MySQL', 'Neo4J', 'SQLAlchemy'],
      },
      {
        id: 4,
        title: 'Auth & Security Basics',
        description: isVi
          ? 'Áp dụng xác thực JWT/OAuth2, phân quyền theo vai trò (RBAC), bảo vệ endpoint API và kiểm tra các lỗi bảo mật web cơ bản theo OWASP.'
          : 'Apply JWT/OAuth2 authentication, role-based access control (RBAC), API route protection, and basic OWASP web security checks.',
        icon: Lock,
        tags: ['JWT', 'RBAC', 'OAuth2', 'Security'],
      },
      {
        id: 5,
        title: 'DevOps & Infrastructure',
        description: isVi
          ? 'Đóng gói ứng dụng bằng Docker, thiết lập CI/CD cơ bản trên GitHub Actions, cấu hình reverse proxy và theo dõi dịch vụ với Prometheus/Grafana.'
          : 'Containerize apps with Docker, set up CI/CD workflows with GitHub Actions, configure reverse proxies, and monitor services with Prometheus/Grafana.',
        icon: Rocket,
        tags: ['Docker', 'Kubernetes', 'Terraform', 'Jenkins', 'Prometheus', 'Grafana', 'Loki', 'Nginx', 'Git', 'GitHub Actions', 'CI/CD'],
      },
    ],
    TECH_STACK: TECH_STACK_CORE,
    PROJECTS_DATA: [
      {
        id: 1,
        title: 'Uptime Guardian',
        category: 'DevOps / SRE',
        subtitle: 'DISTRIBUTED SYNTHETIC MONITORING',
        description: isVi
          ? 'Nền tảng giám sát phân tán đa vùng với FastAPI, Go probes, Redis Sorted Sets + Lua, RabbitMQ, PostgreSQL phân vùng bảng & BRIN index, Caddy auto-TLS, Prometheus RED metrics và Grafana dashboards, đạt 2.510 RPS và độ phủ kiểm thử 99%.'
          : 'Distributed multi-region synthetic monitoring platform built with FastAPI, Go probes, Redis Sorted Sets + Lua, RabbitMQ, PostgreSQL table partitioning & BRIN index, Caddy auto-TLS, Prometheus RED metrics, and Grafana dashboards, achieving 2,510 RPS and 99% test coverage.',
        image: '/Porfolio-page/ug_dashboard.png',
        tags: ['Go', 'FastAPI', 'Redis', 'PostgreSQL', 'Docker', 'Prometheus'],
        link: '',
        github: 'https://github.com/omokiet/UptimeGuardian',
        status: 'completed'
      },
      {
        id: 2,
        title: 'Zero-Knowledge Password Manager',
        category: 'Security / Desktop',
        subtitle: 'OFFLINE ENCRYPTED VAULT',
        description: isVi
          ? 'Két sắt mật khẩu ngoại tuyến đa nền tảng xây dựng bằng Tauri v2 và lõi Rust, dẫn xuất khóa Argon2id (64 MB RAM), mã hóa cấp trang SQLCipher AES-256-CBC, xóa bộ nhớ RAM tức thời với Zeroize, tích hợp CI/CD matrix trên GitHub Actions cho Windows/macOS/Linux và kiểm thử E2E WebdriverIO.'
          : 'Offline cross-platform desktop vault built with Tauri v2 and a Rust core, featuring Argon2id key derivation (64 MB RAM), SQLCipher AES-256-CBC page-level encryption, Zeroize volatile RAM wiping, automated GitHub Actions CI/CD matrix for Windows/macOS/Linux, and WebdriverIO E2E tests.',
        image: '/Porfolio-page/pm_main_unlocked.png',
        tags: ['Rust', 'Tauri v2', 'React', 'TypeScript', 'SQLCipher'],
        link: 'https://github.com/omokiet/password-manager/releases',
        github: 'https://github.com/omokiet/password-manager',
        status: 'completed'
      },
      {
        id: 3,
        title: 'Vul-Scanner',
        category: 'Security',
        subtitle: 'VULNERABILITY SCANNER',
        description: isVi
          ? 'Công cụ quét bảo mật web: rà soát cổng mạng (port scanning), kiểm tra chứng chỉ SSL/TLS, đánh giá cấu hình header bảo mật, quét thư mục ẩn và tự động tìm kiếm tên miền phụ (subdomain).'
          : 'Web security scanning tool: port scanning, SSL/TLS certificate checking, security header checks, hidden directory scanning, and automated subdomain discovery.',
        image: '/Porfolio-page/Vul-scanner.png',
        tags: ['Python', 'Nmap', 'Docker', 'GitHub Actions'],
        link: 'https://vul-scanner.onrender.com',
        github: 'https://github.com/omokiet/Vul-scanner.git',
        status: 'completed'
      },
      {
        id: 4,
        title: 'HCMUE Youth Portal',
        category: 'Web',
        subtitle: 'HCMUE YOUTH PORTAL',
        description: isVi
          ? 'Hệ thống quản lý hoạt động Đoàn trường Đại học Sư phạm TP.HCM dành riêng cho văn phòng Đoàn/Hội. Hỗ trợ quản lý nghiệp vụ tình nguyện, mượn phòng, báo cáo tổng quan và phân quyền RBAC.'
          : 'Youth Union activity management system for the HCMUE Youth Union/Association Office. Supports managing volunteer days, room borrowing, overview reporting, and RBAC.',
        image: '/Porfolio-page/UI Web Portal.png',
        tags: ['FastAPI', 'React', 'PostgreSQL', 'Docker', 'Nginx'],
        link: 'https://youth.hcmue.edu.vn',
        github: '',
        status: 'completed'
      },
      {
        id: 5,
        title: 'HEMIS HCMUE',
        category: 'Web System',
        subtitle: 'UNIVERSITY HEMIS',
        description: isVi
          ? 'Tham gia thiết kế Hệ thống Cơ sở dữ liệu Giáo dục đại học (HEMIS) cho Đại học Sư phạm TP.HCM gồm 13 phân hệ và 253 bảng PostgreSQL với pipeline ETL mô-đun hóa, giúp giảm 35% độ trễ truy vấn báo cáo.'
          : 'Contributed to designing the Higher Education Management Information System (HEMIS) for HCMUE spanning 13 modules and 253 PostgreSQL tables with a modular ETL pipeline, cutting report query latency by 35%.',
        image: '',
        placeholderMeta: {
          label: 'INTERNAL // NO PREVIEW',
          tone: 'steel',
          lines: isVi
            ? [
                'modules       : 13 phân hệ',
                'tables        : 253 bảng PostgreSQL',
                'etl_pipeline  : mô-đun hóa',
                'report_query  : -35% độ trễ',
                'preview       : hệ thống nội bộ, không khả dụng để preview',
              ]
            : [
                'modules       : 13 modules',
                'tables        : 253 PostgreSQL tables',
                'etl_pipeline  : modularized',
                'report_query  : -35% latency',
                'preview       : internal system, unavailable for preview',
              ],
        },
        tags: ['PostgreSQL', 'FastAPI', 'React', 'ETL'],
        link: '',
        github: '',
        status: 'in-progress'
      },
      {
        id: 6,
        title: 'An Giang Youth Volunteer Management',
        category: 'Web System',
        subtitle: 'VOLUNTEER PORTAL',
        description: isVi
          ? 'Hệ thống Quản lý tình nguyện cho Tỉnh đoàn An Giang gồm 11 phân hệ, phát triển bằng FastAPI, MongoDB (Motor), Celery xử lý tác vụ nền, MinIO (S3 API) lưu trữ media và Redis caching.'
          : 'Volunteer Management System for An Giang Provincial Youth Union spanning 11 modules, built with FastAPI, MongoDB (Motor), Celery background workers, MinIO (S3 API) media storage, and Redis caching.',
        image: '/Porfolio-page/angiang.jpg',
        tags: ['FastAPI', 'MongoDB', 'Celery', 'MinIO', 'Redis'],
        link: '',
        github: '',
        status: 'in-progress'
      },
      {
        id: 7,
        title: 'Legal Chatbot (Nghị định 116)',
        category: 'AI / Chatbot',
        subtitle: 'LEGAL ASSISTANT',
        description: isVi
          ? 'Chatbot hỗ trợ hỏi đáp tự động các thông tin về Nghị định 116 dành cho Sinh viên Sư phạm, giúp tra cứu quyền lợi và nghĩa vụ một cách nhanh chóng và chính xác.'
          : 'Automated Q&A Chatbot providing information about Decree 116 for Education Students, helping to look up rights and obligations quickly and accurately.',
        image: '/Porfolio-page/ChatbotPhapLuat.png',
        tags: ['React', 'FastAPI', 'Nginx', 'Docker', 'MongoDB'],
        link: '',
        github: '',
        status: 'completed'
      },
      {
        id: 8,
        title: 'HCMUE Postgraduate Admission',
        category: 'Web System',
        subtitle: 'ADMISSION REGISTRATION',
        description: isVi
          ? 'Website Đăng ký tuyển sinh Sau đại học cho Đại học Sư phạm Thành phố Hồ Chí Minh. Hệ thống xử lý hồ sơ đăng ký dự thi, thanh toán lệ phí trực tuyến và quản lý quy trình tuyển sinh.'
          : 'Postgraduate Admission Registration Portal for Ho Chi Minh City University of Education. Processes applications, online fee payments, and manages the entire admission workflow.',
        image: '',
        placeholderMeta: {
          label: 'INTERNAL // NO PREVIEW',
          tone: 'steel',
          lines: isVi
            ? [
                'stack         : FastAPI · PostgreSQL · React',
                'workflow      : đăng ký hồ sơ & thanh toán online',
                'preview       : hệ thống nội bộ, không khả dụng để preview',
              ]
            : [
                'stack         : FastAPI · PostgreSQL · React',
                'workflow      : registration & online fee payment',
                'preview       : internal system, unavailable for preview',
              ],
        },
        tags: ['FastAPI', 'PostgreSQL', 'React', 'Docker'],
        link: '',
        github: '',
        status: 'in-progress'
      },
      {
        id: 9,
        title: 'Coffee Manager',
        category: 'Web',
        subtitle: 'COFFEE SHOP MANAGEMENT',
        description: isVi
          ? 'Ứng dụng quản lý quán cà phê: quản lý nhân sự, kho hàng và sản phẩm, xử lý đơn hàng, báo cáo doanh thu và chăm sóc khách hàng.'
          : 'Coffee shop management app: staff management, inventory and product tracking, order processing, revenue reporting, and customer care.',
        image: '',
        placeholderMeta: {
          label: 'SOURCE // GITHUB',
          tone: 'steel',
          lines: isVi
            ? [
                'stack         : FastAPI · React · PostgreSQL',
                'scope         : nhân sự, kho hàng, đơn hàng, báo cáo',
                'preview       : xem mã nguồn tại GitHub bên dưới',
              ]
            : [
                'stack         : FastAPI · React · PostgreSQL',
                'scope         : staff, inventory, orders, reporting',
                'preview       : view source code on GitHub below',
              ],
        },
        tags: ['FastAPI', 'React', 'PostgreSQL'],
        link: '',
        github: 'https://github.com/MrT223/Coffee-Manager.git',
        status: 'completed'
      }
    ] as ProjectItem[],
    CERTIFICATES_DATA: CERTIFICATES_SHARED,
    BACKROOMS: {
      anomalyTag: 'COLLISION // BOUNDARY_WARN',
      heroHint: isVi
        ? 'Cuộn quá đáy trang để xem thử bí mật nhé'
        : 'Scroll past the bottom floor for a surprise',
      anomalyMsg: isVi
        ? 'Phát hiện lỗi va chạm sàn — cuộn xuống thêm ở đáy trang hoặc bấm [NOCLIP]'
        : 'Floor collision unstable — keep scrolling down at bottom or click [NOCLIP]',
      noclipBtn: 'NOCLIP',
      chargeLabel: isVi ? 'ĐỘ LỆCH THỰC TẠI' : 'REALITY DRIFT',
      fallingText: isVi ? 'ĐANG NOCLIP KHỎI THỰC TẠI...' : 'NOCLIPPING OUT OF REALITY...',
      sectorLabel: 'LEVEL 0 // SECTOR DEVOPS',
      recLabel: 'REC',
      controlsHint: isVi
        ? 'WASD di chuyển · Shift chạy · Chuột nhìn · E / Click xem · M âm thanh · ESC tạm dừng'
        : 'WASD move · Shift sprint · Mouse look · E / Click inspect · M mute · ESC pause',
      mobileHint: isVi
        ? 'D-pad di chuyển · Vuốt phải để nhìn · Chạm để xem'
        : 'D-pad move · Drag right to look · Tap to inspect',
      clickToLock: isVi
        ? 'Click vào màn hình để khóa chuột và khám phá Level 0'
        : 'Click anywhere in view to lock cursor and explore Level 0',
      inspectPrefix: isVi ? '[E / CLICK] XEM' : '[E / CLICK] INSPECT',
      pausedTitle: isVi ? 'TẠM DỪNG TÍN HIỆU' : 'SIGNAL PAUSED',
      resumeBtn: isVi ? 'TIẾP TỤC KHÁM PHÁ' : 'RESUME EXPLORATION',
      exitBtn: isVi ? 'QUAY VỀ THỰC TẠI' : 'RETURN TO PORTFOLIO',
      muteLabel: isVi ? 'ÂM THANH' : 'AUDIO',
      unmuteOn: isVi ? 'BẬT' : 'ON',
      muteOff: isVi ? 'TẮT' : 'MUTED',
      closeModal: isVi ? 'ĐÓNG [ESC]' : 'CLOSE [ESC]',
      webglErrorTitle: isVi ? 'MẤT TÍN HIỆU WEBGL' : 'WEBGL SIGNAL LOST',
      webglErrorDesc: isVi
        ? 'Trình duyệt không hỗ trợ hoặc đã mất ngữ cảnh WebGL.'
        : 'WebGL context is unavailable or was lost on this device.',
      zones: {
        about: isVi ? 'HỒ SƠ NHÂN SỰ & CV' : 'PERSONNEL FILE & CV',
        skills: isVi ? 'TỦ HỆ THỐNG & KỸ NĂNG' : 'SYSTEMS & TECH RACK',
        certificates: isVi ? 'BẢNG LƯU TRỮ CHỨNG CHỈ' : 'CERTIFICATES ARCHIVE',
        exit: isVi ? 'CỬA THOÁT HIỂM // LIÊN HỆ' : 'EXIT DOOR // CONTACT',
      },
      deadEndMsg: isVi
        ? 'Tín hiệu nhiễu... Không có lối ra ở đây.'
        : 'Signal interference... Nothing here.',
      flashlightOn: isVi ? 'ĐÈN [F]: BẬT' : 'LIGHT [F]: ON',
      flashlightOff: isVi ? 'ĐÈN [F]: TẮT' : 'LIGHT [F]: OFF',
      radarLabel: isVi ? 'BẢN ĐỒ [TAB]' : 'MAP [TAB]',
      camVhs: 'VHS 1996',
      camAsync: 'ASYNC NIGHT',
      camModes: {
        level0: { vhs: 'VHS 1996', async: 'ASYNC NIGHT' },
        level2: { vhs: 'AMBER TUNNEL', async: 'RED LOCKDOWN' },
        level37: { vhs: 'SUBLIMITY', async: 'DREAMCORE' },
      },
      discoveredLabel: isVi ? 'ĐÃ KHÁM PHÁ' : 'DISCOVERED',
      minimapLegend: isVi ? 'A: Hồ sơ · K: Kỹ năng · P: Dự án · C: Chứng chỉ · X: Thoát' : 'A: About · K: Skills · P: Projects · C: Certs · X: Exit',
      tapesBtn: isVi ? 'BĂNG VHS' : 'TAPES',
      tabDossier: isVi ? 'HỒ SƠ & CV' : 'DOSSIER & CV',
      tabTerminal: 'CRT TERMINAL // SNAKE',
      tabSkills: isVi ? 'KỸ NĂNG & STACK' : 'SKILLS & STACK',
      tabBreaker: isVi ? 'CẦU DAO ĐIỆN' : 'BREAKER PUZZLE',
      breakerTitle: isVi ? 'ĐỒNG BỘ NGUỒN LEVEL 0' : 'LEVEL 0 POWER SYNC',
      breakerDesc: isVi
        ? 'Bật cả 3 công tắc về ONLINE để ổn định đèn nhấp nháy trong hành lang.'
        : 'Align all 3 phase switches to ONLINE to stabilize flickering corridor lights.',
      breakerSolved: isVi
        ? 'NGUỒN ĐIỆN ĐÃ ỔN ĐỊNH — Đèn Level 0 hết nhấp nháy.'
        : 'POWER STABILIZED — Level 0 fluorescent lights are now steady.',
      levels: {
        level0: isVi ? 'LEVEL 0 · ĐẠI SẢNH' : 'LEVEL 0 · THE LOBBY',
        level2: isVi ? 'LEVEL 2 · ĐƯỜNG ỐNG' : 'LEVEL 2 · PIPE DREAMS',
        level37: isVi ? 'LEVEL 37 · HỒ BƠI' : 'LEVEL 37 · POOLROOMS',
      },
      portalPrefix: isVi ? 'CỔNG DỊCH CHUYỂN →' : 'THRESHOLD PORTAL →',
      tapePickupPrefix: isVi ? 'NHẶT BĂNG' : 'PICK UP TAPE',
      sreZoneTitle: isVi ? 'TRẠM GIÁM SÁT SRE (LEVEL 2)' : 'SRE TELEMETRY CONSOLE (LEVEL 2)',
      poolZoneTitle: isVi ? 'ĐÀI LƯU TRỮ POOLROOMS (LEVEL 37)' : 'POOLROOMS ARCHIVE PEDESTAL (LEVEL 37)',
      arcadeZones: {
        snake: 'A-SYNC ARCADE // SNAKE.EXE',
        pong: 'A-SYNC ARCADE // KV31 PONG',
        breakout: 'POOLROOMS ARCADE // BREAKOUT',
      },
      breakerZoneTitle: isVi ? 'TỦ CẦU DAO ĐIỆN A-SYNC' : 'A-SYNC BREAKER PANEL',
      retroTvTitle: isVi ? 'TIVI RETRO KV31 // ĐÀI NHẠC' : 'KV31 RETRO CRT // MUSIC TV',
      loreWallTitle: isVi ? 'HỒ SƠ BACKROOMS & KANE PIXELS' : 'BACKROOMS & KANE PIXELS ARCHIVE',
      tabTvJukebox: isVi ? 'TIVI CRT // CHỌN BÀI' : 'CRT TV // CHANNELS',
      tabLoreArchive: isVi ? 'TÂM SỰ & LỊCH SỬ KV31' : 'TRIBUTE & KV31 LORE',
      tvChannelsLabel: isVi ? 'DANH SÁCH KÊNH (KANE PARSONS · THE CARETAKER)' : 'CHANNELS (KANE PARSONS · THE CARETAKER)',
      tvPersistHint: isVi
        ? 'Nhạc vẫn chạy nền khi bạn đóng Tivi để dạo Level 0 / 2 / 37 (bấm [R] để bật/tắt nhanh).'
        : 'Music keeps playing across Level 0 / 2 / 37 after closing the TV (press [R] anytime).',
      loreTabPersonal: isVi ? 'TÂM SỰ CÁ NHÂN' : 'PERSONAL NOTE',
      loreTabHistory: isVi ? 'LỊCH SỬ 2019–2026' : 'ORIGIN 2019–2026',
      loreTabKv31: isVi ? 'BIÊN NIÊN A-SYNC / KV31' : 'A-SYNC / KV31 TIMELINE',
      lorePersonalHeading: isVi
        ? 'VÌ SAO MÌNH YÊU BACKROOMS & KANE PIXELS'
        : 'WHY I LOVE THE BACKROOMS & KANE PIXELS',
      lorePersonalBody: isVi
        ? 'Mình mê cái cảm giác kỳ lạ của không gian ngưỡng (liminal space) — những hành lang đèn huỳnh quang rè 60Hz kéo dài vô tận, hay những hồ bơi gạch trắng ngập nắng yên tĩnh như một giấc mơ hồi nhỏ từng đi lạc vào.\n\nKhi Kane Parsons (Kane Pixels) biến bức ảnh 4chan năm 2019 thành vũ trụ khoa học viễn tưởng A-Sync & cỗ máy KV31 mang màu sắc băng VHS thập niên 90, kết hợp cùng tiếng nhạc khiêu vũ mục rữa đầy hoài niệm của The Caretaker, Backrooms không còn là hù dọa rẻ tiền mà trở thành nghệ thuật kể chuyện bằng không gian.\n\nLà dân Backend / DevOps vốn quen làm việc với những hệ thống ngầm chạy phía sau màn hình, mình muốn giấu một góc Backrooms ngay dưới đáy portfolio — nơi bất kỳ ai tò mò cuộn quá giới hạn đều có thể noclip vào, bật một bản nhạc cũ và đi dạo.'
        : 'I have always been drawn to the quiet uncanniness of liminal spaces — endless corridors humming at 60Hz and sunlit tiled pools that feel like half-remembered childhood dreams.\n\nWhen Kane Parsons (Kane Pixels) reimagined the 2019 4chan photo into the grounded 1990s VHS sci-fi of A-Sync Research and the KV31 magnetic threshold — paired with The Caretaker’s decaying ballroom memories — The Backrooms became pure environmental storytelling rather than cheap jumpscares.\n\nAs a Backend & DevOps engineer who spends every day building hidden systems beneath the surface, hiding a noclip threshold beneath the floor of a serious portfolio felt like the most personal tribute I could build.',
      loreHistoryItems: [
        {
          year: '12 / 05 / 2019',
          title: isVi ? 'Bức ảnh gốc trên 4chan /x/' : 'Original 4chan /x/ Thread',
          body: isVi
            ? 'Bức ảnh căn phòng thảm ẩm màu vàng chụp tại HobbyTown (Oshkosh, Wisconsin) kèm đoạn văn "noclip out of reality" khai sinh khái niệm The Backrooms.'
            : 'The mono-yellow damp carpet photo from HobbyTown (Oshkosh, Wisconsin) paired with the "noclip out of reality" caption birthed The Backrooms.',
        },
        {
          year: '2020 – 2021',
          title: isVi ? 'Kỷ nguyên Cộng đồng & Poolrooms' : 'Wikis & Jared Pike Poolrooms',
          body: isVi
            ? 'Cộng đồng mở rộng hàng trăm tầng như Level 2 (Pipe Dreams) và họa sĩ Jared Pike sáng tạo loạt ảnh 3D Poolrooms (Sublimity) ngập ánh sáng thiên thanh.'
            : 'Community lore expanded into industrial tunnels like Level 2 (Pipe Dreams), while digital artist Jared Pike created the iconic sunlit Poolrooms.',
        },
        {
          year: '07 / 01 / 2022',
          title: isVi ? 'Cú nổ Kane Pixels (Found Footage)' : 'Kane Pixels Viral Revolution',
          body: isVi
            ? 'Kane Parsons (16 tuổi) phát hành The Backrooms (Found Footage) bằng Blender với góc nhìn máy quay VHS cực kỳ chân thực, thổi hồn sci-fi A-Sync.'
            : 'At age 16, Kane Parsons released Found Footage using Blender photorealistic VHS rendering, grounding the mythos in A-Sync Research sci-fi.',
        },
        {
          year: '2023 – 2026',
          title: isVi ? 'The Caretaker & Phim điện ảnh A24' : 'The Caretaker & A24 Feature',
          body: isVi
            ? 'Nhạc của Leyland James Kirby (EATEOT) trở thành linh hồn liminal space, còn dự án điện ảnh Backrooms do A24 & Kane Parsons đạo diễn bước vào sản xuất.'
            : 'The Caretaker’s hauntological loops became the unofficial anthem of liminal spaces, while Kane Parsons signed to direct the official A24 feature.',
        },
      ],
      loreKv31Timeline: [
        {
          date: '1988 – 17/10/1989',
          episode: 'First Contact · KV31',
          summary: isVi
            ? 'Viện A-Sync kích hoạt hệ thống từ trường KV31 nhằm giải quyết khủng hoảng nhà ở & lưu trữ — lần thử thứ 3 trùng trận động đất Loma Prieta mở ra cánh cổng đầu tiên.'
            : 'A-Sync activates the KV31 magnetic distortion system for spatial storage; the third test coincides with the 1989 Loma Prieta earthquake, breaching the Complex.',
        },
        {
          date: '1990',
          episode: 'Threshold · Pitfalls',
          summary: isVi
            ? 'A-Sync mở rộng cổng vào Level 0, phát hiện bất thường thời gian (du hành tới 1996) và các khu vực biến dạng kiến trúc chết người.'
            : 'Researchers stabilize the Threshold, encounter temporal displacement leaps into 1996, and map unstable residential anomalies.',
        },
        {
          date: '1991 – 1995',
          episode: 'Found Footage #1–#3',
          summary: isVi
            ? 'Nhiều thường dân vô tình noclip khỏi thực tại vào Complex, ghi lại những cuộn băng VHS lạc thời gian qua các tầng hành lang, đường ống và thực thể Still Life.'
            : 'Civilians unexpectedly noclip into the Complex across decades, leaving behind recovered VHS camcorder tapes documenting the Complex and Still Life.',
        },
      ],
      tapeLogs: {
        'tape-01': {
          title: 'TAPE-01 // LOBBY INIT',
          body: isVi
            ? 'Nhật ký ASYNC: Toàn bộ hành lang Level 0 được vẽ bằng HTML5 Canvas + Bump Map, không tải ảnh tường từ ngoài.'
            : 'ASYNC Log: All Level 0 wallpaper, carpet, and acoustic ceilings are generated procedurally on canvas with bump maps.',
        },
        'tape-02': {
          title: 'TAPE-02 // COLLISION MATH',
          body: isVi
            ? 'Ghi chú kỹ thuật: Va chạm dùng lưới 2D Circle-vs-AABB (~70 dòng TS) thay cho physics engine WASM nặng hàng MB.'
            : 'Tech Note: Collision runs on a 70-line 2D Circle-vs-AABB tile solver instead of a multi-megabyte WASM physics engine.',
        },
        'tape-03': {
          title: 'TAPE-03 // PIPE DREAMS',
          body: isVi
            ? 'Nhật ký DevOps: Level 2 lấy cảm hứng từ hệ thống giám sát phân tán Uptime Guardian và hạ tầng container.'
            : 'DevOps Log: Level 2 maintenance tunnels mirror distributed monitoring pipelines and containerized service meshes.',
        },
        'tape-04': {
          title: 'TAPE-04 // SUBLIMITY',
          body: isVi
            ? 'Cảm ơn đã khám phá hết Backrooms! Bạn vừa đi qua cả 3 tầng của portfolio sandbox này.'
            : 'Thanks for exploring every floor! You reached the end of the multi-level Backrooms portfolio sandbox.',
        },
      },
    },
  };
};
