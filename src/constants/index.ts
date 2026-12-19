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
      loadingInfra: 'Loading infrastructure...',
      protocolsOk: 'Core protocols established',
      dbOk: 'Database clusters connected',
      securityOk: 'Security layers active',
      year: isVi ? 'Năm' : 'Year',
      gpaPrefix: isVi ? 'Điểm trung bình' : 'GPA',
      
      aboutLabel: isVi ? '01 // GIỚI THIỆU' : '01 // THE ARCHITECT',
      aboutTitle1: isVi ? 'Tư duy Kỹ thuật' : 'Engineering',
      aboutTitle2: isVi ? 'chuẩn xác.' : 'precision.',
      aboutWith: isVi ? 'với' : 'with',
      coreStrengths: isVi ? 'Điểm mạnh cốt lõi' : 'Core Strengths',
      educationLbl: isVi ? 'Học vấn' : 'Education',
      majorLbl: isVi ? 'Chuyên ngành' : 'Major',
      
      skillsLabel: isVi ? '02 // KỸ NĂNG' : '02 // COMPETENCIES',
      skillsTitle1: isVi ? 'Năng lực' : 'Technical',
      skillsTitle2: isVi ? 'Chuyên môn.' : 'Capabilities.',
      
      techLabel: isVi ? '03 // CÔNG NGHỆ' : '03 // ECOSYSTEM',
      techTitle1: isVi ? 'Công nghệ' : 'The',
      techTitle2: isVi ? 'Cốt lõi.' : 'Stack.',
      techDesc: isVi ? 'Hệ sinh thái công cụ & framework hiện đại được thiết kế cho quy mô và hiệu suất cao.' : 'An ecosystem of modern tools and frameworks engineered for scale and performance.',
      
      projectsLabel: isVi ? '04 // DỰ ÁN' : '04 // PROJECTS',
      projectsTitle1: isVi ? 'Sản phẩm' : 'Participated',
      projectsTitle2: isVi ? 'Thực tế.' : 'Projects.',
      visitSite: isVi ? 'Truy cập Website' : 'Visit Site',
      inProgress: isVi ? 'Đang phát triển' : 'In Progress',
      completed: isVi ? 'Đã hoàn thành' : 'Completed',
      filterAll: isVi ? 'Tất cả' : 'All',
      filterInfraSec: isVi ? 'DevOps & Bảo mật' : 'DevOps & Security',
      filterWebAi: isVi ? 'Web & Hệ thống' : 'Web & Systems',
      
      certLabel: isVi ? '05 // CHỨNG CHỈ' : '05 // ACCOLADES',
      certTitle1: isVi ? 'Chứng chỉ &' : 'Continuous',
      certTitle2: isVi ? 'Thành tựu.' : 'Validation.',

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
      passions: 'DevOps | Cloud | Security | Database',
      full_name: 'Cao Võ Tuấn Kiệt',
      role_desc: isVi
        ? 'Sinh viên năm 4 | Kỹ sư DevOps & Backend'
        : 'Senior Student | DevOps & Backend Engineer',
      about_text: isVi
        ? 'Hiện là sinh viên năm 4 chuyên ngành Công nghệ thông tin tại Trường Đại học Sư phạm TP.HCM (2023–2027) và Kỹ sư phần mềm tại Tổ Hệ thống Thông tin & Văn phòng Đoàn – Hội HCMUE (10/2024 – Hiện tại). Trực tiếp triển khai và vận hành HCMUE Youth Portal (99.8% uptime) cùng các hệ thống phân tán và bảo mật.'
        : 'Currently a senior majoring in Information Technology at Ho Chi Minh City University of Education (2023–2027) and Software Engineer at Information Systems & Youth Union Office – HCMUE (10/2024 – Present). Deployed and operate the HCMUE Youth Portal (99.8% uptime) alongside distributed and security-focused systems.',
      about_strengths: isVi
        ? 'Có khả năng tự học tốt, tư duy logic nhạy bén và sự tỉ mỉ trong việc thiết kế hạ tầng. Tôi yêu thích Công nghệ, đặc biệt là về bảo mật và tự động hóa, tôi luôn tìm cách để có thể đảm bảo được 2 vấn đề này trong các dự án của mình.'
        : 'Strong self-learning ability, sharp logical thinking, and meticulousness in infrastructure design. I love Technology, especially security and automation, and always strive to ensure these two aspects in my projects.',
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
        title: 'Backend Engineering',
        description: isVi 
          ? 'Xây dựng hệ thống RESTful API hiệu năng cao với xác thực JWT, tích hợp cổng thanh toán trực tuyến, quản lý bộ nhớ đệm (caching) và tối ưu hóa hiệu suất truy vấn dữ liệu phức tạp.'
          : 'Build high-performance RESTful APIs with JWT authentication, integrate online payment gateways, manage caching, and optimize complex data query performance.',
        icon: Settings,
        tags: ['NextJS', 'FastAPI', 'Node.js', 'PostgreSQL', 'Python'],
      },
      {
        id: 2,
        title: 'Frontend Development',
        description: isVi
          ? 'Phát triển giao diện người dùng (UI/UX) hiện đại, tương thích hoàn hảo trên đa thiết bị, quản lý trạng thái ứng dụng đồng bộ và tối ưu hóa tốc độ tải trang phía Client-side.'
          : 'Develop modern user interfaces (UI/UX), perfectly compatible across devices, manage synchronized application state, and optimize client-side page load speed.',
        icon: Palette,
        tags: ['React', 'Next.js', 'TypeScript', 'Tailwind CSS', 'Material-UI'],
      },
      {
        id: 3,
        title: 'Database & ORM',
        description: isVi
          ? 'Thiết kế và chuẩn hóa mô hình dữ liệu quan hệ và phi quan hệ, viết các truy vấn SQL tối ưu và quản lý cấu trúc schema linh hoạt thông qua các thư viện ORM mạnh mẽ.'
          : 'Design and normalize relational and non-relational data models, write optimized SQL queries, and manage flexible schema structures through powerful ORM libraries.',
        icon: Database,
        tags: ['PostgreSQL', 'MongoDB', 'Redis', 'SQL Server', 'MySQL','Neo4J','SQLAlchemy'],
      },
      {
        id: 4,
        title: 'Auth & Security',
        description: isVi
          ? 'Triển khai hệ thống xác thực bảo mật đa tầng, quản lý phân quyền người dùng chi tiết (RBAC), bảo vệ định tuyến API và áp dụng các tiêu chuẩn bảo mật Web OWASP.'
          : 'Implement multi-layer secure authentication systems, manage detailed role-based access control (RBAC), protect API routing, and apply OWASP Web security standards.',
        icon: Lock,
        tags: ['JWT', 'RBAC', 'OAuth2', 'Security'],
      },
      {
        id: 5,
        title: 'DevOps & Tools',
        description: isVi
          ? 'Đóng gói ứng dụng bằng Docker, thiết lập quy trình tự động hóa triển khai, quản lý hạ tầng mã nguồn chuyên nghiệp và tối ưu hóa quy trình release sản phẩm.'
          : 'Containerize applications with Docker, set up automated deployment pipelines, professionally manage source code infrastructure, and optimize the product release process.',
        icon: Rocket,
        tags: ['Docker', 'Kubernetes', 'Jenkins', 'Prometheus', 'Grafana', 'Loki', 'Nginx', 'Git', 'GitHub Actions', 'CI/CD'],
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
          ? 'Hệ thống quét lỗ hổng bảo mật toàn diện: rà soát cổng mạng (port scanning), kiểm tra chứng chỉ SSL/TLS, đánh giá cấu hình header bảo mật, quét thư mục ẩn và tự động tìm kiếm tên miền phụ (subdomain) cho website.'
          : 'Comprehensive security vulnerability scanning system: port scanning, SSL/TLS certificate checking, security header configuration assessment, hidden directory scanning, and automated subdomain discovery for websites.',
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
          ? 'Giải pháp quản lý hoạt động Đoàn trường Đại học Sư phạm TP.HCM dành riêng cho văn phòng Đoàn/Hội. Hệ thống hỗ trợ quản lý các nghiệp vụ tình nguyện, mượn phòng, báo cáo tổng quan và phân quyền RBAC.'
          : 'Youth Union activity management solution specifically for the Youth Union/Association Office. Supports managing volunteer days, room borrowing, integrated overview reporting, and RBAC.',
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
          ? 'Đồng kiến trúc Hệ thống Cơ sở dữ liệu Giáo dục đại học (HEMIS) cho Đại học Sư phạm TP.HCM gồm 13 phân hệ và 253 bảng PostgreSQL với pipeline ETL mô-đun hóa, giúp giảm 35% độ trễ truy vấn báo cáo.'
          : 'Co-architected the Higher Education Management Information System (HEMIS) for HCMUE spanning 13 modules and 253 PostgreSQL tables with a modular ETL pipeline, cutting report query latency by 35%.',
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
          ? 'Giải pháp quản lý quán cà phê hiện đại: điều hành nhân sự, kiểm soát kho hàng và sản phẩm, xử lý đơn hàng thời gian thực, tích hợp hệ thống báo cáo doanh thu và chăm sóc khách hàng.'
          : 'Modern coffee shop management solution: human resources operation, inventory and product control, real-time order processing, integrated revenue reporting, and customer care system.',
        image: 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?q=80&w=2070&auto=format&fit=crop',
        tags: ['FastAPI', 'React', 'PostgreSQL'],
        link: '',
        github: 'https://github.com/MrT223/Coffee-Manager.git',
        status: 'completed'
      }
    ] as ProjectItem[],
    CERTIFICATES_DATA: CERTIFICATES_SHARED
  };
};
